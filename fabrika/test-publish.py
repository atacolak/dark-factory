"""Run after build.py. Tests use the same reviewed hunks as the public player."""
import gzip
import hashlib
import http.client
import json
from pathlib import Path
import tempfile
from threading import Thread
import unittest
import server
from publisher.publish import split_page

SHA='0'*40
STATE='4887f1b4c53ff1e05d52abe59a0c145e5df75ee61b91f5bc628f7a35b1c43477'
START,END=b'/*TRACE_HUNKS_BEGIN*/',b'/*TRACE_HUNKS_END*/'

class Projection(unittest.TestCase):
    def test_markers(self):
        self.assertEqual(split_page(b'old page',SHA),(b'old page',{}))
        suffix=b'href="${esc(location.pathname+location.search)}" download="Fabrika.html"'
        for data in [START,END,END+START,START+END+END,START+START+END,START+b'null'+END,
                     START+b'{}'+END,START+b'{"bad":{}}'+END,START+b'{"x":1,"x":2}'+END,
                     START+b'{"'+SHA.encode()+b'":{"a":[[1,0,[false]]]}}'+END]:
            with self.assertRaises(ValueError):split_page(data+suffix,SHA)

    def test_assets(self):
        portable=Path('out/index.html').read_bytes()
        web,assets=split_page(portable,SHA)
        def index(body):return json.loads(body.split(START)[1].split(END)[0])
        full,small=index(portable),index(web)
        self.assertEqual((len(small),sum(map(len,small.values())),len(assets)),(52,136,104))
        self.assertIn(('/offline/'+SHA+'.html').encode(),web)
        self.assertEqual(len(assets[STATE]),26368)
        for commit,files in full.items():
            for path,lines in files.items():
                digest=small[commit][path]
                self.assertEqual(hashlib.sha256(assets[digest]).hexdigest(),digest)
                self.assertEqual(json.loads(assets[digest]),lines)
        print('gzip -6',len(gzip.compress(portable,6)),len(gzip.compress(web,6)))
        with tempfile.TemporaryDirectory() as root:
            home=server.HOME
            server.HOME=Path(root)
            self.addCleanup(setattr,server,'HOME',home)
            for path,data in [('diffs/'+STATE+'.json',assets[STATE]),('offline/'+SHA+'.html',portable)]:
                f=server.HOME/'www'/path
                f.parent.mkdir(parents=True)
                f.write_bytes(data)
            with server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as host:
                Thread(target=host.serve_forever,daemon=True).start()
                try:
                    def fetch(path,verb='GET'):
                        conn=http.client.HTTPConnection(*host.server_address,timeout=4)
                        conn.request(verb,path)
                        res=conn.getresponse()
                        body=res.read()
                        conn.close()
                        return res.status,res.headers,body
                    path='/diff/'+STATE+'.json'
                    code,h,body=fetch(path)
                    self.assertEqual((code,body),(200,assets[STATE]))
                    self.assertIn('immutable',h['Cache-Control'])
                    self.assertEqual(fetch(path,'HEAD')[2],b'')
                    code,h,body=fetch('/offline/'+SHA+'.html')
                    self.assertEqual((code,body,h['Cache-Control']),(200,portable,'no-store'))
                    for key in [STATE.upper(),STATE[:-1],'f'*64,'invalid']:
                        self.assertEqual(fetch('/diff/'+key+'.json')[0],404)
                    self.assertEqual(fetch('/notes')[0],403)
                finally:host.shutdown()

if __name__=='__main__':unittest.main()
