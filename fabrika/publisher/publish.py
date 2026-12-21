"""Poll only the Fabrika design branches. Use the installed builder and pinned evidence.
A branch contributes text under fabrika/src, never build hooks or server programs.
"""
import datetime as dt
import hashlib, io, json, os, re, shutil, subprocess as sp, sys, tarfile, tempfile
from pathlib import Path
ROOT=Path.home()/'.local/share/fabrika-publisher'
os.environ['GIT_TERMINAL_PROMPT']='0'
REMOTE='/srv/apps/fabrika/www'
def run(*args,**kw):
    return sp.run(args,**kw,check=True,stdout=sp.PIPE,timeout=55).stdout
def git(*args):
    return run('git','--git-dir=mirror.git',*args)
def channel(branch):
    if branch=='fabrika-run8':return 'ata'
    if branch=='fabrika-irem':return 'irem'
    if re.fullmatch('fabrika-lab-[a-z0-9][a-z0-9-]{0,27}',branch):return branch[8:]
    return None
def build(sha):
    with tempfile.TemporaryDirectory(dir=ROOT) as td:
        tmp=Path(td)/'source'
        shutil.copytree(ROOT/'seed',tmp)
        src=tmp/'fabrika/src'
        src.mkdir()
        size=0
        for record in git('ls-tree','-z','-l',sha+':fabrika/src').split(b'\0'):
            if not record:continue
            desc,name=record.decode().split('\t',1)
            if not re.fullmatch(r'(?:page\.html|style\.css|[a-zA-Z0-9_-]+\.js)',name):continue
            mode,kind,blob,length=desc.split()
            size+=int(length)
            if mode not in ('100644','100755') or kind!='blob' or size>3_500_000:raise ValueError('invalid source')
            source=git('cat-file','blob',blob)
            source.decode('utf-8')
            (src/name).write_bytes(source)
        page=(src/'page.html').read_text()
        for token in ['%FONT%','%STYLE%','%BUILD%','%DATA%','%JS%','id="app"','id="modes"']:
            if token not in page:raise ValueError('missing '+token)
        run(sys.executable,'-I',str(tmp/'fabrika/build.py'))
        html=(tmp/'fabrika/out/index.html').read_bytes()
        scripts=re.findall(rb'<script>(.*?)</script>',html,re.S)
        if len(scripts)!=1 or not all(k in scripts[0] for k in (b'function start(',b'function drawFloor(',b'function refresh(',b'function showVersions(')):
            raise ValueError('incomplete application')
        # Syntax check only. Never execute a fetched program on the publisher.
        run('node','--check','-',input=scripts[0],stderr=sp.DEVNULL)
        ver=re.search(br'name="build" content="([a-f0-9]{10})"',html)[1].decode()
        return ver,html
def entry(sha,key,version):
    msg=git('show','-s','--format=%B',sha).decode('utf-8','replace').strip().splitlines()
    title='Updated '+key+' view'
    body=[]
    if msg and msg[0].lower().startswith('fabrika: '):
        title=msg[0][9:].strip()[:130] or title
        body=[s[2:].strip()[:170] for s in msg[1:] if s.startswith('- ')][:4]
    return dict(sha=sha,build=version,at=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),title=title,changes=body)
def split_page(html,head):
    """Project a marked portable replay to a hosted page and immutable hunks."""
    begin,end=b'/*TRACE_HUNKS_BEGIN*/',b'/*TRACE_HUNKS_END*/'
    if begin not in html and end not in html:return html,{}
    if html.count(begin)!=1 or html.count(end)!=1 or html.index(begin)>html.index(end):
        raise ValueError('invalid trace markers')
    prefix,block=html.split(begin)
    block,suffix=block.split(end)
    def unique(pairs):
        obj=dict(pairs)
        if len(obj)!=len(pairs):raise ValueError('duplicate trace key')
        return obj
    index=json.loads(block.decode(),object_pairs_hook=unique)
    if not isinstance(index,dict) or not index:raise ValueError('invalid trace index')
    assets={}
    for sha,files in index.items():
        if not re.fullmatch('[0-9a-f]{40}',sha) or not isinstance(files,dict) or not files:
            raise ValueError('invalid trace commit')
        for path,hunks in files.items():
            if not path or not isinstance(hunks,list) or not hunks:raise ValueError('invalid trace file')
            for h in hunks:
                if not (isinstance(h,list) and len(h)==3 and all(type(n) is int and n>=0 for n in h[:2])
                        and isinstance(h[2],list) and h[2]
                        and all(isinstance(line,str) and line.startswith((' ','+','-')) for line in h[2])):
                    raise ValueError('invalid hunk')
            data=json.dumps(hunks,ensure_ascii=False,separators=(',',':')).encode()
            digest=hashlib.sha256(data).hexdigest()
            files[path]=digest
            assets[digest]=data
    # Keys are data inside the script tag, including when supplied by a lab branch.
    body=json.dumps(index,separators=(',',':')).replace('<',r'\u003c').encode()
    web=prefix+begin+body+end+suffix
    link=b'href="${esc(location.pathname+location.search)}" download="Fabrika.html"'
    if web.count(link)!=1:raise ValueError('missing portable replay link')
    return web.replace(link,f'href="/offline/{head}.html" download="Fabrika.html"'.encode()),assets

def send(key,head,meta,html):
    web,assets=split_page(html,head)
    files={'page':web,'info':meta}
    if assets:
        files.update({digest+'.json':data for digest,data in assets.items()})
        files['portable']=html
    sums=''.join(f'{hashlib.sha256(data).hexdigest()}  {name}\n' for name,data in files.items())
    files['checksums']=sums.encode()
    stream=io.BytesIO()
    with tarfile.open(fileobj=stream,mode='w') as tar:
        for name,body in files.items():
            item=tarfile.TarInfo(name)
            item.size=len(body);item.mode=0o600
            tar.addfile(item,io.BytesIO(body))
    # Names in this tar are fixed or locally computed hex digests. Publish the
    # manifest last so every visible revision has all its dependencies.
    target=f"""set -eu
cd {REMOTE}
dir=$(mktemp -d ./stage.XXXXXXXX)
trap 'rm -f "$dir/page" "$dir/info" "$dir/portable" "$dir/checksums" "$dir"/*.json; rmdir "$dir"' EXIT
tar -xf - -C "$dir"
(cd "$dir" && sha256sum -c --status checksums)
if [ -f "$dir/portable" ]; then
  mkdir -p diffs offline
  mv "$dir"/*.json diffs/
  mv "$dir/portable" offline/{head}.html
fi
mv "$dir/page" builds/{head}.html
mv "$dir/info" channels/{key}.json
"""
    run('ssh','-oBatchMode=yes','-oConnectTimeout=8','services-1',target,input=stream.getvalue())
def main():
    os.chdir(ROOT)
    refs={}
    for line in git('ls-remote','--heads','origin','refs/heads/fabrika-*').decode().splitlines():
        sha,ref=line.split();branch=ref.split('/',2)[-1]
        key=channel(branch)
        if key and re.fullmatch('[a-f0-9]{40}',sha):refs[key]=(sha,branch)
    dirty=[]
    for key,(sha,branch) in refs.items():
        cache=ROOT/'state'/(key+'.json')
        prev=json.loads(cache.read_text()) if cache.exists() else []
        if not prev or prev[0]['sha']!=sha:dirty.append((key,sha,branch,cache,prev))
    if not dirty:return
    git('fetch','-q','--depth=2','--no-tags','origin','+refs/heads/fabrika-*:refs/remotes/origin/fabrika-*')
    errors=0
    for key,sha,branch,cache,prev in dirty:
        try:
            actual=git('rev-parse','refs/remotes/origin/'+branch).decode().strip()
            if actual!=sha:continue
            ver,html=build(sha)
            entries=([entry(sha,key,ver)]+[e for e in prev if e['sha']!=sha])[:12]
            meta=json.dumps(entries,ensure_ascii=False).encode()
            send(key,sha,meta,html)
            tmp=cache.with_suffix('.new')
            tmp.write_bytes(meta);tmp.replace(cache)
            print('Published',key,sha[:9],ver,flush=True)
        except Exception as err:
            print('Kept previous build for',key,sha[:9],type(err).__name__,str(err)[:160],file=sys.stderr);errors+=1
    if errors:sys.exit(1)
if __name__=='__main__':main()
