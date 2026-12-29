"""Acorta los silencios largos que quedaron en medio de las frases extra (voz/mas.mp3)."""
import json,os,subprocess,sys,time,numpy as np
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,R+'/herramientas');V=R+'/voz/';SR=32000;MAX=.34
ix=json.load(open(V+'indice.json'));b=open(V+'mas.mp3','rb').read();n=bytearray();c=0
for k,v in sorted([(k,v) for k,v in ix.items() if isinstance(v,list) and v[0]=='mas'],key=lambda q:q[1][1]):
    m=b[v[1]:v[1]+v[2]];x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','1','-ar',str(SR),'-f','f32le','-'],input=m,capture_output=True,check=True).stdout,np.float32)
    h=SR//100;e=np.array([np.sqrt((x[i:i+h]**2).mean()) for i in range(0,len(x)-h,h)]);on=e>max(.006,e.max()*.03);i=np.where(on)[0];q=[];p=0;a=None
    for t in range(i[0],i[-1]+1):
        if not on[t] and a is None:a=t
        if on[t] and a is not None:
            if (t-a)*.01>MAX+.08:q.append((a,t))
            a=None
    if q:
        o=[];p=0
        for a,t in q:
            w=int(MAX*SR/2);s1=x[p:a*h+w].copy();f=SR//100;s1[-f:]*=np.linspace(1,0,f);o.append(s1);p=t*h-w
        r=x[p:].copy();r[:f]*=np.linspace(0,1,f);o.append(r);y=np.concatenate(o);m=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','56k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=y.tobytes(),capture_output=True,check=True).stdout;c+=1;print(k,round(len(x)/SR,2),'->',round(len(y)/SR,2))
    ix[k]=['mas',len(n),len(m)];n+=m
if c:open(V+'mas.mp3','wb').write(n);ix['_v']=str(int(time.time()));json.dump(ix,open(V+'indice.json','w'),separators=(',',':'))
print(c,'frases acortadas')
