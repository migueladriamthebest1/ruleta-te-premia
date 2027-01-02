// Premios en 3D. Cada modelo mide cerca de 1 unidad de alto y queda centrado.
import * as T from './lib/three.module.min.js';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';
export const C={azul:0x0b3fb5,noche:0x08256e,lima:0x9ed400,sol:0xffc800,cel:0x12a0f0};
export const LOW=matchMedia('(pointer:coarse)').matches; // en celular: materiales y sombras más livianos
export const mat=(color,o={})=>{if(!LOW)return new T.MeshPhysicalMaterial({color,roughness:.42,clearcoat:.35,clearcoatRoughness:.3,...o});const{clearcoat:c=.35,clearcoatRoughness,...r}=o;return new T.MeshStandardMaterial({color,roughness:.42,...r,roughness:Math.max(.12,(r.roughness??.42)-.12*c)})};
export const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};
export const lathe=(pts,seg=48)=>pts[0][1]>pts[pts.length-1][1]?lathe([...pts].reverse(),seg):new T.LatheGeometry(new T.SplineCurve(pts.map(p=>new T.Vector2(...p))).getPoints(60),seg);
const hard=(pts,seg=48)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),seg);
export const box=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,5,r);
export const taper=(pts,r,seg=40,rad=14,flat=1)=>{ // tubo con grosor variable
  const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(c,seg,1,rad),P=g.attributes.position,v=new T.Vector3;
  for(let i=0;i<=seg;i++){const u=i/seg,o=c.getPointAt(u),k=Math.max(r(u),.001);for(let j=0;j<=rad;j++){const n=i*(rad+1)+j;v.fromBufferAttribute(P,n).sub(o);v.multiplyScalar(k);v.z*=flat;v.add(o);P.setXYZ(n,v.x,v.y,v.z)}}
  g.computeVertexNormals();return g};
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};
// impermeable transparente con pliegues: una campana del cuello a las rodillas y una capucha. Lo usan el premio (en miniatura) y la muñequita cuando se lo pone.
export const plastico=()=>new T.MeshPhysicalMaterial({color:0x1a90ea,roughness:.14,transparent:true,opacity:.54,side:T.DoubleSide,depthWrite:false,clearcoat:LOW?0:1,emissive:0x0a4f86,emissiveIntensity:.25});
const malla2=(n,m,f)=>{const p=[],x=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)p.push(...f(i/n*Math.PI*2,j/m));for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;x.push(a,b,a+1,b,b+1,a+1)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);g.computeVertexNormals();return g};
const ent=(v,K)=>{for(let i=1;i<K.length;i++)if(v<=K[i][0]){const[a,A]=K[i-1],[b,B]=K[i],u=(v-a)/(b-a);return A+(B-A)*u*u*(3-2*u)}return K[K.length-1][1]};
export const capa=()=>malla2(120,34,(a,v)=>{const pl=1+(.035*Math.sin(a*9+.6)+.022*Math.sin(a*17+2+v*3))*Math.min(1,v*2.2),rx=ent(v,[[0,.20],[.16,.37],[.5,.60],[1,.70]])*pl,rz=ent(v,[[0,.20],[.16,.27],[.5,.43],[1,.50]])*pl;return[Math.sin(a)*rx,.90-1.05*v-.015*Math.sin(a*9)*v,Math.cos(a)*rz+.02]});
export const capucha=(r=.40)=>malla2(64,22,(a,v)=>{const t=.98+v*2.15,q=r*(1+.022*Math.sin(a*7+v*2)*Math.sin(v*3)+(v<.06?.03:0)),s=Math.sin(t),y=Math.cos(a)*s;return[Math.sin(a)*s*q*(1+.06*Math.max(0,-y)),y*q*(y<0?1.16:1.03),Math.cos(t)*q*(1+.08*Math.max(0,-y))+.01]});
export function makePrizes(tex){
  const dm=t=>new T.MeshStandardMaterial({map:t,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2});
  const wrap=(r,w,t,y,p,h)=>{h=h||w/t.ratio;const a=w/r,o=new T.Mesh(new T.CylinderGeometry(r*1.012,r*1.012,h,28,1,true,-a/2,a),dm(t));o.position.y=y;p.add(o);return o};
  const flat=(w,t,x,y,z,p)=>{const o=new T.Mesh(new T.PlaneGeometry(w,w/t.ratio),dm(t));o.position.set(x,y,z);p.add(o);return o};
  const W=tex.white,K=tex.color,azul=mat(C.azul,{metalness:.25,roughness:.3}),blanco=mat(0xffffff,{roughness:.25}),negro=mat(0x15181f),acero=mat(0xd9dee6,{metalness:1,roughness:.22}),oro=mat(0xffc400,{metalness:.35,roughness:.2,clearcoat:1,emissive:0x5a3800,emissiveIntensity:.5});
  // alcancía de lata: etiqueta de la foto real, aros metálicos y tapa con ranura
  const lata=(g,r,h,t)=>{const y=h/2,e=new T.Mesh(new T.CylinderGeometry(r,r,h,72,1,true,-Math.PI/2),new T.MeshStandardMaterial({map:t,roughness:.38}));e.castShadow=e.receiveShadow=true;g.add(e);const s=r*.03;
    mesh(hard([[r*.93,y-r*.07],[r*.93,y+s],[r*.96,y+s*1.6],[r*1.0,y+s*1.6],[r*1.025,y+s],[r*1.025,y-s*1.2],[r*1.0,y-s*1.8]]),acero,0,0,0,g);mesh(hard([[0,-y-s*.6],[r*.95,-y-s*.6],[r*1.02,-y-s],[r*1.025,-y+s*.8],[r*1.0,-y+s*1.4]]),acero,0,0,0,g);
    mesh(new T.CylinderGeometry(r*.94,r*.94,.01,64),acero,0,y-r*.06,0,g);mesh(new T.TorusGeometry(r*.72,.006,8,64),acero,0,y-r*.045,0,g).rotation.x=Math.PI/2;mesh(box(r*.72,.012,r*.075,.005),negro,0,y-r*.043,0,g)};
  const G=f=>{const g=new T.Group;f(g);g.visible=false;return g};
  return {
  termo:G(g=>{mesh(hard([[0,-.62],[.2,-.62],[.225,-.59],[.235,-.2],[.24,.3],[.235,.34],[0,.34]]),azul,0,0,0,g);mesh(hard([[.236,.34],[.236,.37],[.215,.56],[.19,.62],[0,.63]]),acero,0,0,0,g);wrap(.24,.36,W,0,g)}),
  termo2:G(g=>{mesh(lathe([[0,-.6],[.24,-.6],[.27,-.55],[.27,-.2],[.245,-.08],[.27,.05],[.27,.18],[.2,.31],[.17,.34]]),azul,0,0,0,g);mesh(hard([[.2,.29],[.21,.31],[.21,.42],[.18,.45],[.08,.47],[.075,.58],[.1,.6],[.1,.66],[0,.67]]),negro,0,0,0,g);wrap(.272,.4,W,-.36,g)}),
  alcancia:G(g=>lata(g,.37,1.036,tex.alc1)),
  alcancia2:G(g=>lata(g,.30,1.38,tex.alc2)),
  mug:G(g=>{mesh(hard([[0,-.42],[.36,-.42],[.4,-.39],[.42,.42],[.405,.44],[.385,.42],[.365,-.34],[0,-.36]]),blanco,0,0,0,g);const h=mesh(new T.TorusGeometry(.24,.055,18,40,Math.PI*1.12),blanco,.39,.02,0,g);h.rotation.z=-Math.PI*.56;wrap(.415,.6,K,.02,g)}),
  cartuchera:G(g=>{const tela=mat(C.azul,{roughness:.75,clearcoat:0});mesh(box(1.25,.72,.42,.16),tela,0,0,0,g);const z=mesh(new T.TorusGeometry(.3,.012,8,60),negro,0,0,0,g);z.visible=false;mesh(box(1.12,.03,.03,.012),negro,0,.355,.06,g);mesh(box(.05,.2,.03,.012),acero,-.52,.26,.17,g).rotation.z=-.25;flat(.72,W,0,-.02,.222,g)}),
  paraguas:G(g=>{const u=new T.Group;const N=8,S=12,pos=[],ix=[];for(let i=0;i<=S;i++)for(let j=0;j<=N*6;j++){const a=j/(N*6)*Math.PI*2,k=Math.abs(Math.sin(a*N/2)),u0=i/S*1.25,r=.78*Math.sin(u0)*(1-.055*k*(i/S)**2);pos.push(Math.sin(a)*r,.62*Math.cos(u0)-.12+.03*k*(i/S)**3,Math.cos(a)*r)}
    for(let i=0;i<S;i++)for(let j=0;j<N*6;j++){const a=i*(N*6+1)+j,b=a+N*6+1;ix.push(a,b,a+1,b,b+1,a+1)}
    const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setIndex(ix);q.computeVertexNormals();mesh(q,mat(C.azul,{side:T.DoubleSide,roughness:.6}),0,0,0,u);
    mesh(new T.CylinderGeometry(.018,.018,1.3,12),acero,0,-.12,0,u);mesh(new T.CylinderGeometry(.03,.012,.12,12),negro,0,.56,0,u);mesh(taper([[0,-.7,0],[0,-.8,0],[.07,-.87,0],[.14,-.8,0]],()=>.033),negro,0,0,0,u);
    {const dg=new T.PlaneGeometry(1,1,16,10),P=dg.attributes.position;for(let i=0;i<P.count;i++){const e=.74-P.getY(i)*.3,a=P.getX(i)*.98,r=.79*Math.sin(e)*(1-.055*Math.abs(Math.sin(a*N/2))*(e/1.25)**2);P.setXYZ(i,Math.sin(a)*r,.628*Math.cos(e)-.112,Math.cos(a)*r)}dg.computeVertexNormals();u.add(new T.Mesh(dg,dm(W)))}u.rotation.set(.62,0,-.22);g.add(u)}),
  lapicero:G(g=>{const u=new T.Group;mesh(hard([[0,-.78],[.018,-.77],[.03,-.7]]),acero,0,0,0,u);mesh(hard([[.03,-.7],[.075,-.52],[.085,-.35]]),azul,0,0,0,u);mesh(hard([[.085,-.35],[.09,0],[.085,.45]]),blanco,0,0,0,u);mesh(hard([[.085,.45],[.085,.66],[.06,.7],[.045,.7],[.045,.78],[0,.79]]),azul,0,0,0,u);mesh(box(.045,.5,.03,.012),azul,0,.42,.125,u);
    const d=new T.Mesh(new T.PlaneGeometry(.4,.4/K.ratio),dm(K));d.position.set(0,-.08,.093);d.rotation.z=Math.PI/2;u.add(d);u.rotation.z=-.7;g.add(u)}),
  muestras:G(g=>{const foil=mat(0xf1f4f9,{metalness:.35,roughness:.35});[[-.24,-.04,-.05,.16],[.22,.03,.06,-.14]].forEach(([x,y,z,r])=>{const s=new T.Group;mesh(box(.62,.8,.05,.024),foil,0,0,0,s);mesh(box(.5,.6,.1,.045),foil,0,0,0,s);flat(.42,tex.mark,0,0,.054,s);s.position.set(x,y,z);s.rotation.z=r;g.add(s)})}),
  // gorra azul de malla con el bordado de la foto real
  gorra:G(g=>{const u=new T.Group,malla=new T.CanvasTexture(lienzo(64,64,c=>{c.fillStyle='#777';c.fillRect(0,0,64,64);for(let i=0;i<4;i++)for(let j=0;j<4;j++){c.fillStyle='#111';c.beginPath();c.ellipse((i+.25+(j%2)*.5)*16,(j+.5)*16,5,4,0,0,7);c.fill()}}));malla.wrapS=malla.wrapT=T.RepeatWrapping;malla.repeat.set(34,14);
    const tela=new T.MeshStandardMaterial({color:0x28405f,roughness:.82,bumpMap:malla,bumpScale:.8,side:T.DoubleSide}),oscuro=new T.MeshStandardMaterial({color:0x182a42,roughness:.9});
    const copa=(a,t,k=1)=>{const s=Math.pow(Math.sin(t*Math.PI/2),.80),f=Math.cos(a),c=((a/(Math.PI/3))%1+1)%1,d=Math.min(c,1-c),surco=1-.012*Math.exp(-((d/.022)**2))*Math.min(1,t*3),r=k*surco;return[Math.sin(a)*.50*s*r,(.60*Math.pow(Math.cos(t*Math.PI/2),.86)+.045*Math.max(f,0)*Math.sin(t*Math.PI))*k,f*(.60+.03*Math.max(f,0)*Math.sin(t*Math.PI))*s*r]};
    const sup=(f,n,m)=>{const p=[],q=[],x=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){p.push(...f(i/n,j/m));q.push(i/n,1-j/m)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;x.push(a,b,a+1,b,b+1,a+1)}const o=new T.BufferGeometry;o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.setAttribute('uv',new T.Float32BufferAttribute(q,2));o.setIndex(x);o.computeVertexNormals();return o};
    mesh(sup((x,y)=>copa(Math.PI+x*Math.PI*2,y),168,30),tela,0,0,0,u);mesh(new T.SphereGeometry(.035,16,10),tela,0,.603,0,u).scale.y=.6;
    // visera curva con grosor y costuras
    const A=1.28,vis=(a,s,h)=>{const e=Math.pow(Math.max(Math.cos(a/A*Math.PI/2),0),.62)*.46,x=Math.sin(a)*(.50+s*e*.42),z=Math.cos(a)*(.60)+s*e*1.02;return[x,-s*(.01+.05*s)-s*.30*x*x*1.6+h,z]};
    mesh(sup((x,y)=>{const q=y*2;return q<=1?vis((x*2-1)*A,q,.012):vis((x*2-1)*A,2-q,-.014)},60,28),tela,0,0,0,u);for(const s of[.35,.58,.8])mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:30},(_,i)=>new T.Vector3(...vis((i/29*2-1)*A*.93,s,.0135)))),60,.0022,5),oscuro,0,0,0,u);
    for(const k of[-1,1])for(const f of[Math.PI/6,Math.PI/2,Math.PI*5/6])mesh(new T.TorusGeometry(.014,.006,8,18),oscuro,...copa(k*f,.52,1.004),u).lookAt(...copa(k*f,.52,3));
    const t=tex.gorra,w=1.26,al=w*.50/t.ratio/.62,lo=new T.Mesh(sup((x,y)=>copa((x-.5)*w*1.18,.42+y*al*.80,1.012),40,20),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.6,bumpMap:t,bumpScale:1.5,polygonOffset:true,polygonOffsetFactor:-2}));u.add(lo);u.position.set(0,-.22,-.12);u.rotation.x=.02;g.add(u)}),
  // subrayador triangular de tres puntas
  subrayador:G(g=>{const R=.36,s=new T.Shape,P=[0,1,2].map(i=>{const a=Math.PI/2+i*Math.PI*2/3;return[Math.cos(a)*.66,Math.sin(a)*.66]}),r=.13;P.forEach(([x,y],i)=>{const a=Math.PI/2+i*Math.PI*2/3,cx=x-Math.cos(a)*r,cy=y-Math.sin(a)*r;s.absarc(cx,cy,r,a-Math.PI/3,a+Math.PI/3)});s.closePath();
    const G2=new T.ExtrudeGeometry(s,{depth:.10,bevelSize:.045,bevelThickness:.05,bevelSegments:8,curveSegments:16}),p=G2.attributes.position,q=G2.attributes.uv;for(let i=0;i<p.count;i++)q.setXY(i,(p.getX(i)+.8)/1.6,(p.getY(i)+.8)/1.6);
    const n=1024,m=new T.CanvasTexture(lienzo(n,n,c=>{c.fillStyle='#e6cdb8';c.fillRect(0,0,n,n);let z=7;const R=()=>(z=(z*16807)%2147483647)/2147483647;for(let i=0;i<5200;i++){c.fillStyle=['rgba(110,80,70,.55)','rgba(150,115,100,.5)','rgba(90,60,70,.45)'][i%3];c.beginPath();c.arc(R()*n,R()*n,.8+R()*1.9,0,7);c.fill()}['#f4e21c','#ff3fa4','#2fe34f'].forEach((k,i)=>{const a=Math.PI/2+i*Math.PI*2/3;c.save();c.translate(n/2,n/2);c.rotate(-a);c.fillStyle='rgba(70,45,40,.55)';c.fillRect(.36*n/1.6-2,-n,18,2*n);c.fillStyle=k;c.fillRect(.36*n/1.6,-n,14,2*n);c.restore()})}));m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;
    const u=new T.Group;mesh(G2,new T.MeshPhysicalMaterial({map:m,roughness:.34,clearcoat:LOW?0:.5,clearcoatRoughness:.25}),0,0,-.05,u);flat(.62,tex.subrayador,0,-.06,.1025,u);u.position.y=.06;u.rotation.z=.06;g.add(u)}),
  // limpiagafas: frasco azul con tapa de aspas
  limpiagafas:G(g=>{const u=new T.Group,az=mat(0x0a1d63,{roughness:.2,clearcoat:.9}),h=1.12,r=.25;mesh(hard([[0,-h/2],[r-.02,-h/2],[r,-h/2+.02],[r,h/2-.015],[r-.012,h/2],[r-.03,h/2+.002]],72),az,0,0,0,u);
    mesh(new T.CylinderGeometry(r-.02,r-.02,.01,64),mat(0x8f97a8,{roughness:.95,clearcoat:0}),0,h/2-.045,0,u);
    const s=new T.Shape;s.absarc(0,0,r-.018,0,7);for(let i=0;i<8;i++){const o=new T.Path,b=i*Math.PI/4,pt=(q,a)=>[Math.cos(b+a)*q,Math.sin(b+a)*q],N=10;for(let k=0;k<=N;k++){const v=k/N,q=.055+v*.155;o[k?'lineTo':'moveTo'](...pt(q,v*v*.75))}for(let k=N;k>=0;k--){const v=k/N,q=.055+v*.155;o.lineTo(...pt(q,v*v*.75+.05+.42*v*(1.15-.35*v)))}s.holes.push(o)}
    mesh(new T.ExtrudeGeometry(s,{depth:.022,bevelEnabled:false,curveSegments:40}),mat(0x14226e,{roughness:.4}),0,h/2-.018,0,u).rotation.x=-Math.PI/2;
    mesh(hard([[r-.03,-h/2],[r-.03,-h/2-.05],[r-.004,-h/2-.06],[r-.004,-h/2-.19],[r-.03,-h/2-.21],[0,-h/2-.21]],64),new T.MeshPhysicalMaterial({color:0x1238c8,roughness:.12,transparent:true,opacity:.86,clearcoat:LOW?0:1}),0,0,0,u);
    const t=tex.limpiagafas,al=.92,an=al/t.ratio/r*1.02,lo=(()=>{const n=14,q=new T.CylinderGeometry(r*1.006,r*1.006,al,32,1,true,-an/2,an),v=q.attributes.uv;for(let i=0;i<v.count;i++)v.setXY(i,v.getY(i),1-v.getX(i));return new T.Mesh(q,dm(t))})();u.add(lo);u.position.y=.08;u.rotation.set(.30,0,-.62);const w=new T.Group;w.add(u);g.add(w)}),
  // impermeable de bolsillo: bolita con llavero y, detrás, el impermeable abierto
  poncho:G(g=>{const u=new T.Group,br=mat(C.azul,{roughness:.22,clearcoat:.9}),ng=mat(0x14161c,{roughness:.4}),r=.36;const mit=(a,b)=>{const q=new T.Group;mesh(new T.SphereGeometry(r,48,24,0,Math.PI*2,a,b),br,0,0,0,q);return q},tapa=mit(0,Math.PI/2),base=mit(Math.PI/2,Math.PI/2);mesh(new T.TorusGeometry(r*1.002,.010,10,64),mat(0x08318f),0,0,0,base).rotation.x=Math.PI/2;
    mesh(new T.CylinderGeometry(.045,.06,.05,20),br,0,r+.01,0,tapa);mesh(new T.TorusGeometry(.055,.012,10,28),acero,0,r+.075,0,tapa);
    const mq=new T.Group;mesh(taper([[0,0,0],[-.055,.06,0],[-.05,.30,0],[.01,.37,0],[.075,.31,0],[.065,.08,0],[.02,.01,0]],()=>.019,60,10),ng,0,0,0,mq);mesh(new T.CylinderGeometry(.03,.03,.06,16),ng,0,-.01,0,mq);mq.position.set(.02,r+.13,0);mq.rotation.z=-.35;tapa.add(mq);
    {const w=.44,h=w/W.ratio,q=new T.PlaneGeometry(w,h,16,8),P=q.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i)-.02;P.setXYZ(i,x,y,Math.sqrt(Math.max(0,r*r*1.016-x*x-y*y)))}q.computeVertexNormals();const o=new T.Mesh(q,dm(W));base.add(o)}
    u.add(tapa,base);const mini=new T.Group,pl=plastico();mesh(capa(),pl,0,0,0,mini).castShadow=false;const cp=mesh(capucha(.27),pl,0,1.12,0,mini);cp.castShadow=false;mini.scale.setScalar(.88);mini.position.set(-.24,-.30,-.42);g.add(mini);u.position.set(.26,-.26,.16);g.add(u);g.userData={bola:u,tapa,mini}}),
  obsequio:G(g=>gift(g,.8)),
  domicilio:G(g=>{const u=new T.Group,lima=mat(C.lima),wheel=x=>{const w=mesh(new T.TorusGeometry(.17,.06,16,36),negro,x,-.4,0,u);mesh(new T.CylinderGeometry(.1,.1,.07,24),acero,x,-.4,0,u).rotation.x=Math.PI/2;return w};wheel(-.48);wheel(.5);
    mesh(box(.62,.12,.3,.055),azul,0,-.3,0,u);mesh(box(.56,.36,.32,.13),azul,-.36,-.12,0,u);mesh(box(.44,.1,.28,.045),negro,-.26,.1,0,u);const f=mesh(box(.12,.62,.34,.055),azul,.36,-.02,0,u);f.rotation.z=.25;mesh(box(.34,.1,.2,.045),azul,.5,-.2,0,u);mesh(new T.CylinderGeometry(.025,.025,.42,10),acero,.27,.32,0,u).rotation.x=Math.PI/2;mesh(new T.SphereGeometry(.075,20,16),new T.MeshStandardMaterial({color:0xfff6c8,emissive:0xffe27a,emissiveIntensity:.8}),.42,.2,0,u);
    mesh(box(.5,.46,.46,.05),blanco,-.48,.4,0,u);mesh(box(.52,.07,.48,.03),lima,-.48,.62,0,u);flat(.4,K,-.48,.38,.234,u);g.add(u)}),
  mayor:G(g=>{mesh(lathe([[.05,-.3],[.08,-.2],[.26,-.05],[.36,.2],[.38,.5],[.4,.52],[.36,.5],[.3,.2],[0,.05]]),oro,0,0,0,g);mesh(hard([[0,-.62],[.3,-.62],[.3,-.5],[.24,-.48],[.1,-.42],[.055,-.3]]),oro,0,0,0,g);mesh(hard([[0,-.76],[.34,-.76],[.34,-.62],[0,-.62]]),azul,0,0,0,g);for(const s of[-1,1])mesh(taper([[s*.35,.4,0],[s*.58,.38,0],[s*.52,.08,0],[s*.27,-.02,0]],()=>.032),oro,0,0,0,g);
    const s=new T.Shape;for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?.075:.17;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}mesh(new T.ExtrudeGeometry(s,{depth:.03,bevelSize:.01,bevelThickness:.01}),azul,0,.24,.36,g)})
  }}
export function gift(g,s=1,lid){ // caja blanca con lazo amarillo y cinta azul
  const b=mat(0xffffff,{roughness:.3}),y=mat(C.sol,{roughness:.25}),a=mat(C.azul,{roughness:.3}),t=lid||g;
  mesh(box(s,.72*s,s,.03*s),b,0,-.1*s,0,g);mesh(box(.17*s,.725*s,1.012*s,.01*s),y,-.12*s,-.1*s,0,g);mesh(box(.1*s,.725*s,1.012*s,.01*s),a,.12*s,-.1*s,0,g);mesh(box(1.012*s,.725*s,.17*s,.01*s),y,0,-.1*s,0,g);
  mesh(box(1.08*s,.16*s,1.08*s,.03*s),b,0,.33*s,0,t);mesh(box(.17*s,.166*s,1.09*s,.01*s),y,-.12*s,.33*s,0,t);mesh(box(.1*s,.166*s,1.09*s,.01*s),a,.12*s,.33*s,0,t);mesh(box(1.09*s,.166*s,.17*s,.01*s),y,0,.33*s,0,t);
  for(const k of[-1,1]){mesh(taper([[0,.42*s,0],[k*.2*s,.66*s,0],[k*.42*s,.62*s,0],[k*.34*s,.46*s,0],[0,.42*s,0]],u=>.03*s+.045*s*Math.sin(u*Math.PI),50,14,2.1),y,0,0,0,t)}
  mesh(new T.SphereGeometry(.075*s,20,16),y,0,.45*s,0,t);return g}
