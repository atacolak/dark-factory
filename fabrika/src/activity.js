// The public record has tool boundaries, posts and Git commits, not a
// keystroke stream. Surface each only when its own timestamp is reached.
function activity(r){
  return `<section id="activity" data-role="${r}" data-pin="activity-${r}">
    <div><b>${roles[r].name} activity</b><button class="resumeFeed" hidden>Latest ↓</button></div>
    <div class="feedStream" tabindex="0" role="region" aria-label="Recorded activity"></div>
    <p class="feedWait">Waiting for the first recorded action.</p>
  </section>`;
}

function postExcerpt(e,post){
  const lines=post.text.split('\n').slice(1).map(l=>l.trim()).filter(l=>l&&!/^(@|part \d+\/\d+|Objective: yes)/i.test(l));
  const focus={OPEN:/^# Exposure/,BUILD:/^Switch:/,FAIL:/^Allowed:/,PASS:/^Latency at max volume:/,
    ACCEPT:/^Acceptance:/,CLOSE:/^Reason:/,HANDOFF:/^HANDOFF/,NUDGED:/^Awaited:/,
    CONTRACT:/^(Objective:|Interface:|A1:|B1:|C1:|D1:)/}[e.k];
  const line=((focus&&lines.find(s=>focus.test(s)))||lines[0]||post.text.split('\n')[0]).replace(/^# +/,'');
  return line.length>180?line.slice(0,177).trimEnd()+'…':line;
}

function feedItems(r){
  const entries=callTimes[r].map(row=>({at:row[0],row}));
  for(const e of log){
    if(e.r!==r)continue;
    const post=taskPosts.get(e);
    if(post)entries.push({at:Math.round(sec(post.at)*1e6)/1000,e,post});
    else if(e.files)entries.push({at:e.time*1000,e});
  }
  return entries.sort((a,b)=>a.at-b.at);
}
function activityTime(ms){
  return `<time>${stamp(ms/1000)}</time>`;
}
function eventLine({at,e,post}){
  if(post){
    const subject=e.k==='OPEN'?'Assignment':outcome(e);
    return `<button class="feedLetter" data-letter="${e.i}" data-pin="spoken-${e.i}">
      <span>${activityTime(at)}<strong>${esc(subject)}</strong><i>↗</i></span>
      <span>${esc(postExcerpt(e,post))}</span></button>`;
  }
  const primary=e.files.findIndex(f=>traceHunks[e.full]?.[f[2]]);
  const change=primary<0?'':`<button data-patch="${e.i}.${primary}" aria-expanded="false" class="feedFile" title="${esc(e.files[primary][2])}">${esc(e.files[primary][2].split('/').pop())}  +${e.files[primary][0]} −${e.files[primary][1]} ↗</button>`;
  return `<div class="feedCommit"><span>${activityTime(at)}<strong>Commit</strong><code>${esc(e.h)}</code></span>
    <span>${esc(e.d)}</span>${change}</div>`;
}
function activityDuration(ms){
  return ms<1000?ms+' ms':ms<60000?(ms/1000).toFixed(1)+' s':elapsed(ms/1000);
}
function toolEntry(item){
  const {row:[start,tool,end,error,action]}=item;
  const status=item.done?error?'Error':activityDuration(end-start):clock>=last?'No result':'Running';
  return `<details data-call="${item.id}"><summary class="feedCall${item.done?(error?' fault':''):' activeCall'}">${activityTime(start)}
    <span>${toolActions[item.done?action:tool]}</span><code>${status}</code></summary></details>`;
}
function showCall(f,details){
  const item=f.items[+details.dataset.call];
  if(!item?.row||!details.open||details.childElementCount>1)return;
  const [start,tool,end,error,,hint]=item.row;
  const status=item.done?error?'Error':'Completed':clock>=last?'No result':'Running';
  const exact=ms=>stamp(ms/1000)+'.'+String(ms%1000).padStart(3,'0');
  const info=item.done&&hint?callHints[hint]:'';
  details.insertAdjacentHTML('beforeend',`<div class="recordedCall">
    <div><strong>${callTools[tool]}</strong><span>${status}</span></div>
    ${info?`<code>${esc(info)}</code>`:''}
    <div>Start <time>${exact(start)}</time></div>
    ${item.done?`<div>Result <time>${exact(end)}</time></div>`:''}
    <button data-call-start="${item.id}">Jump to start ↗</button>
  </div>`);
}
function jumpToCall(f,id){
  const item=f.items[id];
  if(!item?.row)return;
  pause();closeLetter();dismissParcel();seat=f.r;
  const i=idx;
  seek(item.at/1000);
  if(i===idx)render();
  keep();
  const details=f.stream.querySelector('[data-call="'+id+'"]');
  if(!details)return;
  details.open=true;showCall(f,details);
  f.stream.scrollTop=f.stream.scrollHeight;
  details.firstElementChild.focus({preventScroll:true});
}
const feedGlows=new Set();
function glowActivity(row){
  row.feedGlow?.cancel();
  row.feedGlow=row.animate([
    {backgroundColor:'transparent'},
    {backgroundColor:'color-mix(in srgb, var(--accent) 20%, transparent)',offset:.13},
    {backgroundColor:'transparent'}
  ],{id:'activity-glow',duration:1350,easing:'ease-out'});
  const anim=row.feedGlow;
  feedGlows.add(anim);
  anim.onfinish=anim.oncancel=()=>feedGlows.delete(anim);
}
// Keep consecutive, completed operations compact, with every time available.
function groupedFeed(entries){
  const groups=[];
  for(const item of entries){
    if(!item.row){groups.push({key:'m'+item.e.i,html:item.html??=eventLine(item)});continue}
    const [start,tool,end,error,action]=item.row;
    const prev=groups.at(-1);
    if(item.done&&!error&&prev?.action===action&&start-prev.tail<20000){
      prev.items.push(item);prev.tail=start;
    }else groups.push({key:'c'+item.id,items:[item],tail:start,action:item.done&&!error?action:-1});
  }
  return groups;
}
function groupHTML(g){
  if(!g.items)return g.html;
  if(g.items.length===1)return toolEntry(g.items[0]);
  return `<details><summary>${activityTime(g.items[0].at)}<span>${toolActions[g.action]}</span>
    <code>×${g.items.length} ▾</code></summary>${g.items.map(toolEntry).join('')}</details>`;
}

let feed;
function refreshActivity(){
  if(typeof scrubbing!=='undefined'&&scrubbing)return;
  const area=$('activity');
  if(!area||area.parentElement.closest('[hidden]'))return;
  const r=parcel?(parcel.job?parcel.to:parcel.from):+area.dataset.role;
  const reset=!feed||r!==feed.r;
  if(reset)feed={r,items:feedItems(r),time:-1,next:0,index:-1,follow:true,scroll:0};
  const f=feed,now=Math.floor(clock*1000+1e-6),attach=f.area!==area;
  if(attach){
    f.area=area;
    area.dataset.pin='activity-'+r;
    area.querySelector('b').textContent=roles[r].name+' activity';
    f.latest=area.querySelector('.resumeFeed');
    const container=area.querySelector('.feedStream');
    if(f.stream)container.replaceWith(f.stream);
    else {
      f.stream=container;
      f.stream.addEventListener('toggle',ev=>{
        const item=ev.target;
        if(!item.open||!f.stream.contains(item))return;
        if(item.hasAttribute('data-call'))showCall(f,item);
        const bottom=item.getBoundingClientRect().bottom-f.stream.getBoundingClientRect().bottom;
        if(bottom>0&&item.offsetHeight<=f.stream.clientHeight)f.stream.scrollTop+=bottom;
      },true);
      f.stream.onkeydown=ev=>{
        if(ev.key===' '&&ev.target.closest('summary'))ev.stopPropagation();
      };
      f.stream.onclick=ev=>{
        const jump=ev.target.closest('[data-call-start]');
        if(jump)jumpToCall(f,+jump.dataset.callStart);
      };
    }
    f.latest.onclick=()=>{f.follow=true;f.latest.hidden=true;f.stream.scrollTop=f.stream.scrollHeight};
    f.stream.onscroll=()=>{
      if(!f.stream.clientHeight)return;
      f.scroll=f.stream.scrollTop;
      if(f.animating)return;
      f.follow=f.stream.scrollHeight-f.stream.clientHeight-f.scroll<8;
      f.latest.hidden=f.follow;
    };
    f.stream.onwheel=f.stream.onpointerdown=()=>{f.animating=false;f.stream.scrollTo({top:f.stream.scrollTop,behavior:'instant'})};
    f.latest.hidden=f.follow;
  }
  if(f.index===idx&&now>=f.time&&now<f.next){
    if(attach){
      f.stream.scrollTop=f.follow?f.stream.scrollHeight:f.scroll;
    }
    return;
  }
  const forward=now>=f.time;
  const warm=!reset&&now>f.time&&!!run&&motionOK();
  f.time=now;f.index=idx;f.next=now>=last*1000?Infinity:last*1000;
  if(!run||!forward){for(const a of feedGlows)a.cancel();feedGlows.clear()}
  const visible=[];
  for(const [id,item] of f.items.entries()){
    if(item.at>now){f.next=Math.min(f.next,item.at);break}
    if(item.e&&!known(item.e))continue;
    if(item.row){
      const end=item.row[2];
      item.id=id;item.done=!!end&&end<=now;
      if(end>now)f.next=Math.min(f.next,end);
    }
    visible.push(item);
  }
  const stream=f.stream,groups=groupedFeed(visible);
  if(!groups.length){
    f.count=0;f.follow=true;f.latest.hidden=true;
    stream.replaceChildren();return;
  }
  const appended=visible.length>(f.count||0);
  f.count=visible.length;
  // Reconcile in place. Preserve disclosures and keyboard focus on older rows.
  const animate=warm&&appended&&f.follow;
  const previousTop=attach?f.scroll:stream.scrollTop;
  const expanded=new Set([...stream.querySelectorAll('[data-call][open]')].map(d=>d.dataset.call));
  for(const [i,g] of groups.entries()){
    let row=stream.children[i];
    if(!row){row=document.createElement('div');stream.append(row)}
    const version=g.items?(g.items[0].done?g.items.length:clock>=last?-1:0):null;
    if(row.feedKey===g.key&&row.feedVersion===version)continue;
    const wasGroupOpen=row.feedKey===g.key&&row.firstElementChild?.matches('details[open]:not([data-call])');
    row.feedKey=g.key;row.feedVersion=version;row.innerHTML=groupHTML(g);
    if(wasGroupOpen)row.firstElementChild.open=true;
    if(expanded.size&&g.items)for(const d of row.querySelectorAll('[data-call]')){
      if(!expanded.has(d.dataset.call))continue;
      if(d.parentElement.tagName==='DETAILS')d.parentElement.open=true;
      d.open=true;showCall(f,d);
    }
    if(warm)glowActivity(row);
  }
  while(stream.children.length>groups.length)stream.lastElementChild.remove();
  if(!forward){f.follow=true;f.latest.hidden=true}
  if(attach||!f.follow)stream.scrollTop=previousTop;
  if(f.follow){
    f.animating=animate;
    stream.scrollTo({top:stream.scrollHeight,behavior:animate?'smooth':'instant'});
    clearTimeout(f.timer);
    if(animate)f.timer=setTimeout(()=>{f.animating=false},480);
  }
}
