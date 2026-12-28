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
  caramanola:G(g=>{mesh(lathe([[0,-.6],[.24,-.6],[.27,-.55],[.27,-.2],[.245,-.08],[.27,.05],[.27,.18],[.2,.31],[.17,.34]]),azul,0,0,0,g);mesh(hard([[.2,.29],[.21,.31],[.21,.42],[.18,.45],[.08,.47],[.075,.58],[.1,.6],[.1,.66],[0,.67]]),negro,0,0,0,g);wrap(.272,.4,W,-.36,g)}),
  alcancia:G(g=>lata(g,.37,1.036,tex.alc1)),
  alcancia2:G(g=>lata(g,.30,1.38,tex.alc2)),
  mug:G(g=>{mesh(hard([[0,-.42],[.36,-.42],[.4,-.39],[.42,.42],[.405,.44],[.385,.42],[.365,-.34],[0,-.36]]),blanco,0,0,0,g);const h=mesh(new T.TorusGeometry(.24,.055,18,40,Math.PI*1.12),blanco,.39,.02,0,g);h.rotation.z=-Math.PI*.56;wrap(.415,.6,K,.02,g)}),
  neceser:G(g=>{const tela=mat(C.azul,{roughness:.75,clearcoat:0});mesh(box(1.25,.72,.42,.16),tela,0,0,0,g);const z=mesh(new T.TorusGeometry(.3,.012,8,60),negro,0,0,0,g);z.visible=false;mesh(box(1.12,.03,.03,.012),negro,0,.355,.06,g);mesh(box(.05,.2,.03,.012),acero,-.52,.26,.17,g).rotation.z=-.25;flat(.72,W,0,-.02,.222,g)}),
  paraguas:G(g=>{const u=new T.Group;const N=8,S=12,pos=[],ix=[];for(let i=0;i<=S;i++)for(let j=0;j<=N*6;j++){const a=j/(N*6)*Math.PI*2,k=Math.abs(Math.sin(a*N/2)),u0=i/S*1.25,r=.78*Math.sin(u0)*(1-.055*k*(i/S)**2);pos.push(Math.sin(a)*r,.62*Math.cos(u0)-.12+.03*k*(i/S)**3,Math.cos(a)*r)}
    for(let i=0;i<S;i++)for(let j=0;j<N*6;j++){const a=i*(N*6+1)+j,b=a+N*6+1;ix.push(a,b,a+1,b,b+1,a+1)}
    const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setIndex(ix);q.computeVertexNormals();mesh(q,mat(C.azul,{side:T.DoubleSide,roughness:.6}),0,0,0,u);
    mesh(new T.CylinderGeometry(.018,.018,1.3,12),acero,0,-.12,0,u);mesh(new T.CylinderGeometry(.03,.012,.12,12),negro,0,.56,0,u);mesh(taper([[0,-.7,0],[0,-.8,0],[.07,-.87,0],[.14,-.8,0]],()=>.033),negro,0,0,0,u);
    {const dg=new T.PlaneGeometry(1,1,16,10),P=dg.attributes.position;for(let i=0;i<P.count;i++){const e=.74-P.getY(i)*.3,a=P.getX(i)*.98,r=.79*Math.sin(e)*(1-.055*Math.abs(Math.sin(a*N/2))*(e/1.25)**2);P.setXYZ(i,Math.sin(a)*r,.628*Math.cos(e)-.112,Math.cos(a)*r)}dg.computeVertexNormals();u.add(new T.Mesh(dg,dm(W)))}u.rotation.set(.62,0,-.22);g.add(u)}),
  lapicero:G(g=>{const u=new T.Group;mesh(hard([[0,-.78],[.018,-.77],[.03,-.7]]),acero,0,0,0,u);mesh(hard([[.03,-.7],[.075,-.52],[.085,-.35]]),azul,0,0,0,u);mesh(hard([[.085,-.35],[.09,0],[.085,.45]]),blanco,0,0,0,u);mesh(hard([[.085,.45],[.085,.66],[.06,.7],[.045,.7],[.045,.78],[0,.79]]),azul,0,0,0,u);mesh(box(.045,.5,.03,.012),azul,0,.42,.125,u);
    const d=new T.Mesh(new T.PlaneGeometry(.4,.4/K.ratio),dm(K));d.position.set(0,-.08,.093);d.rotation.z=Math.PI/2;u.add(d);u.rotation.z=-.7;g.add(u)}),
  muestras:G(g=>{const foil=mat(0xf1f4f9,{metalness:.35,roughness:.35});[[-.24,-.04,-.05,.16],[.22,.03,.06,-.14]].forEach(([x,y,z,r])=>{const s=new T.Group;mesh(box(.62,.8,.05,.024),foil,0,0,0,s);mesh(box(.5,.6,.1,.045),foil,0,0,0,s);flat(.42,tex.mark,0,0,.054,s);s.position.set(x,y,z);s.rotation.z=r;g.add(s)})}),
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
