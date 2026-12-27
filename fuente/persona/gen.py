import sys,json,base64,os,mimetypes
from playwright.sync_api import sync_playwright
B='/home/claude/ext/vrm-avatar-maker/'
R0=json.load(open('/home/claude/r/real/receta.json'));V=json.loads(sys.argv[1])
mimetypes.add_type('text/javascript','.js');mimetypes.add_type('application/wasm','.wasm')
def route(r):
    u=r.request.url.split('x.test/')[1].split('?')[0].split('#')[0];p=B+u
    if p.endswith('/'):p+='index.html'
    r.fulfill(body=open(p,'rb').read(),content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream') if os.path.exists(p) else r.fulfill(status=404)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    p=b.new_page(viewport={'width':900,'height':700});p.on('pageerror',lambda e:print('E',e));p.route('**/*',route);p.goto('https://x.test/web/editor/')
    p.wait_for_function('window.avatarEditor',timeout=120000)
    for n,ch in V.items():
        R=json.loads(json.dumps(R0))
        for k,v in ch.items():
            if isinstance(v,dict):R[k].update(v)
            else:R[k]=v
        s=p.evaluate("""async r=>{const A=avatarEditor;await A.applyRecipe(r);await new Promise(x=>setTimeout(x,3000));const v=await A.exportVRM();const u=new Uint8Array(v.buffer||v.vrm||v);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return [btoa(s),Object.keys(v).slice(0,9).join()]}""",R)
        d=base64.b64decode(s[0]);print(len(d),d[:4],s[1][:80]);open('/home/claude/r/real/'+n+'.glb','wb').write(d)
