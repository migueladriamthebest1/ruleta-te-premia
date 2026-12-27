// La chica con el uniforme de Los Andes: polo azul con vivos lima y logo.
import * as T from './lib/three.module.min.js';
import {C,LOW,mat,mesh,lathe,box,taper} from './prizes.js';
const SK='#ffc9a1',V=(x,y,z)=>new T.Vector3(x,y,z);
function face(kind,mouth){ // ojos: 0 abiertos, 1 parpadeo, 2 felices. boca: 0 sonrisa, 1 a 3 hablando, 4 risa
  const c=document.createElement('canvas');const Z=LOW?512:768;c.width=c.height=Z;const g=c.getContext('2d');g.scale(Z/1024,Z/1024);
  g.fillStyle=SK;g.fillRect(0,0,1024,1024);
  for(const x of[270,754]){const r=g.createRadialGradient(x,650,0,x,650,125);r.addColorStop(0,'rgba(245,110,100,.42)');r.addColorStop(1,'rgba(238,104,92,0)');g.fillStyle=r;g.fillRect(x-130,520,260,260)}
  g.lineCap=g.lineJoin='round';
  for(const s of[-1,1]){g.save();g.translate(512+s*152,520);g.scale(s*1.2,1.2);
    if(kind===0){
      g.save();g.beginPath();g.ellipse(0,0,74,88,0,0,7);g.fillStyle='#fff';g.fill();g.clip();
      g.translate(-6,6);const r=g.createRadialGradient(0,18,8,0,0,62);r.addColorStop(0,'#b8702f');r.addColorStop(.75,'#6d3714');r.addColorStop(1,'#35180a');g.fillStyle=r;g.beginPath();g.arc(0,0,62,0,7);g.fill();g.fillStyle='#170a05';g.beginPath();g.arc(0,0,31,0,7);g.fill();
      g.scale(s,1);g.fillStyle='#fff';g.beginPath();g.arc(-20,-24,18,0,7);g.arc(22,24,9,0,7);g.fill();g.restore();
      const sh=g.createLinearGradient(0,-90,0,-30);sh.addColorStop(0,'rgba(90,40,30,.45)');sh.addColorStop(1,'rgba(90,40,30,0)');g.save();g.beginPath();g.ellipse(0,0,74,88,0,0,7);g.clip();g.fillStyle=sh;g.fillRect(-80,-90,160,70);g.restore();
      g.strokeStyle='#2a130b';g.lineWidth=17;g.beginPath();g.ellipse(0,0,77,90,0,Math.PI*1.04,Math.PI*1.93);g.stroke();
      g.lineWidth=11;for(const[a,b,d,e]of[[70,-38,104,-62],[56,-62,86,-94],[34,-80,54,-116]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+d)/2+6,(b+e)/2+8,d,e);g.stroke()}
    }else{g.strokeStyle='#2a130b';g.lineWidth=18;g.beginPath();if(kind===1){g.moveTo(-72,8);g.quadraticCurveTo(0,52,76,4)}else{g.moveTo(-70,28);g.quadraticCurveTo(0,-72,74,24)}g.stroke();g.lineWidth=11;for(const[a,b,d,e]of kind===1?[[72,8,102,-6],[52,22,80,26]]:[[72,22,104,8],[60,0,88,-22]]){g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke()}}
    g.strokeStyle='#4a2415';g.lineWidth=20;g.beginPath();const u=kind===2?-24:0;g.moveTo(-56,-122+u);g.quadraticCurveTo(4,-156+u,70,-116+u);g.stroke();g.restore()}
  g.strokeStyle='rgba(188,98,70,.75)';g.lineWidth=11;g.beginPath();g.moveTo(490,628);g.quadraticCurveTo(512,646,534,628);g.stroke();
  const talk=mouth>0&&mouth<4,w=[100,62,72,80,112][mouth],h=[92,46,92,140,135][mouth],mp=()=>{if(talk){const cy=728+h*.22;g.beginPath();g.moveTo(512-w,cy-6);g.bezierCurveTo(512-w*.7,cy-h*.42,512+w*.7,cy-h*.42,512+w,cy-6);g.bezierCurveTo(512+w*.85,cy+h*.72,512-w*.85,cy+h*.72,512-w,cy-6);g.closePath();return}g.beginPath();g.moveTo(512-w,712);g.quadraticCurveTo(512,742,512+w,712);g.bezierCurveTo(512+w*.75,712+h,512-w*.75,712+h,512-w,712);g.closePath()};mp();g.fillStyle='#8c1f2b';g.fill();g.save();g.clip();g.fillStyle='#fff';if(!talk)g.fillRect(400,690,224,mouth===4?62:56);else if(mouth>1)g.fillRect(400,660,224,728+h*.22-h*.42-660+(mouth===3?34:28));g.fillStyle='#f0707a';g.beginPath();g.ellipse(512,talk?728+h*.72:712+h*.86,talk?w*.6:62,talk?h*.2:26,0,0,7);g.fill();g.restore();mp();g.strokeStyle='#d4525c';g.lineWidth=13;g.stroke();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export function makeGirl(tex){
  const g=new T.Group,skin=mat(SK,{roughness:.55,clearcoat:.12}),polo=mat(C.azul,{roughness:.62,clearcoat:.05}),lima=mat(C.lima,{roughness:.5}),pant=mat(0x0a1f52,{roughness:.7,clearcoat:0}),pelo=mat(0x3b1c10,{roughness:.48,clearcoat:.25}),bl=mat(0xffffff);
  // piernas y tenis
  for(const s of[-1,1]){const l=mesh(lathe([[.085,.1],[.1,.3],[.115,.55],[.145,.85],[.15,.98]]),pant,s*.13,0,0,g);l.scale.z=1.05;const z=new T.Group;mesh(box(.2,.13,.36,.06),bl,0,.085,.05,z);mesh(box(.205,.045,.37,.02),lima,0,.024,.05,z);mesh(box(.1,.03,.13,.012),mat(C.azul),0,.15,.08,z);z.position.x=s*.135;z.rotation.y=s*.16;g.add(z)}
  const torso=new T.Group;torso.position.y=.95;g.add(torso);
  const sh=(m,o=0)=>{const b=mesh(lathe([[.285+o,-.07],[.28+o,.02],[.222+o,.27],[.262+o,.5],[.285+o,.62],[.23+o,.74],[.11+o,.8]]),m,0,0,0,torso);b.scale.z=.76;return b};sh(polo);
  const hem=mesh(new T.TorusGeometry(.284,.014,10,60),lima,0,-.065,0,torso);hem.rotation.x=Math.PI/2;hem.scale.y=.76;
  mesh(new T.CylinderGeometry(.095,.11,.2,24),skin,0,.84,0,torso);
  // cuello del polo
  const col=mesh(new T.TorusGeometry(.128,.024,14,40),lima,0,.79,.005,torso);col.rotation.x=Math.PI/2-.18;col.scale.set(1,.9,1.1);
  for(const s of[-1,1]){const k=mesh(box(.12,.11,.022,.01),lima,s*.062,.735,.182,torso);k.rotation.set(-.5,s*.3,s*.6)}
  mesh(box(.05,.19,.02,.008),lima,0,.6,.216,torso).rotation.x=-.1;for(const y of[.55,.63])mesh(new T.SphereGeometry(.009,10,8),bl,0,y,y>.6?.225:.233,torso);
  const lw=.21,lh=lw/tex.white.ratio,lq=new T.PlaneGeometry(lw,lh,14,6),lp=lq.attributes.position; // logo pegado a la curva del polo
  for(let i=0;i<lp.count;i++){const x=lp.getX(i)+.135,y=lp.getY(i)+.47,r=.222+(y-.27)*.174;lp.setXYZ(i,x,y,.76*Math.sqrt(r*r-x*x)+.009)}lq.computeVertexNormals();
  torso.add(new T.Mesh(lq,new T.MeshStandardMaterial({map:tex.white,transparent:true,roughness:.6})));
  // cabeza
  const head=new T.Group;head.position.set(0,.96,.01);torso.add(head);
  const F=[0,1,2].map(k=>[0,1,2,3,4].map(m=>m===4&&k<2?null:face(k,m))),fm=mat(0xffffff,{map:F[0][0],roughness:.5,clearcoat:.15});
  const hg=new T.SphereGeometry(1,LOW?64:96,LOW?48:72),P=hg.attributes.position,U=hg.attributes.uv,cy=.36;
  for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const j=y<0?1-.2*y*y*(1+.5*Math.max(z,0)):1;const X=x*.4*j,Y=y*.435,Z=z*.385*(y<0?1-.06*y*y:1);U.setXY(i,z>-.1?X/.9+.5:.5,z>-.1?Y/.9+.5:.98);P.setXYZ(i,X,Y,Z)}hg.computeVertexNormals();
  mesh(hg,fm,0,cy,0,head);mesh(new T.SphereGeometry(.036,20,16),skin,0,cy-.075,.395,head).scale.set(1,.85,.8);
  for(const s of[-1,1]){mesh(new T.SphereGeometry(.075,20,16),skin,s*.395,cy-.04,-.01,head).scale.set(.5,1,.8);mesh(new T.SphereGeometry(.022,14,12),mat(C.sol,{metalness:.8,roughness:.25}),s*.415,cy-.125,.02,head)}
  // cabello: casco con línea de nacimiento, mechones y cola de caballo
  const cg=new T.SphereGeometry(1,120,90),Q=cg.attributes.position,ss=T.MathUtils.smoothstep;
  for(let i=0;i<Q.count;i++){const x=Q.getX(i),y=Q.getY(i),z=Q.getZ(i);const line=.5+.16*Math.cos((x-.22)*3)-.95*Math.max(0,Math.abs(x)-.62)*2.4;const fr=ss(z,-.12,.1)*(1-ss(y,line-.09,line+.09));const nk=1-ss(y,-.75,-.4);const k=1.115+.012*Math.sin(Math.atan2(x-.2,z+.4)*22)*ss(y,-.2,.6)-.2*Math.max(fr,nk);Q.setXYZ(i,x*.4*k,y*.435*k,z*.4*k-.012)}cg.computeVertexNormals();mesh(cg,pelo,0,cy,0,head);
  const L=(p,r,f=.6)=>mesh(taper(p,r,44,14,f),pelo,0,cy,0,head),lf=m=>u=>m*Math.pow(Math.sin(Math.PI*Math.min(.97,u*.86+.12)),.7);
  L([[.1,.43,.2],[-.08,.36,.37],[-.27,.2,.36],[-.4,-.04,.2],[-.42,-.2,.1]],lf(.075));L([[.1,.44,.17],[-.12,.4,.31],[-.31,.26,.28],[-.42,.04,.12]],lf(.08));
  L([[.09,.43,.2],[.22,.36,.34],[.35,.18,.3],[.42,-.05,.16],[.425,-.24,.09]],lf(.088));
  const tail=new T.Group;tail.position.set(0,cy+.3,-.36);head.add(tail);
  const tl=(p,m)=>mesh(taper(p,u=>m*Math.pow(Math.sin(Math.PI*Math.min(.985,u*.8+.18)),.75),50,18),pelo,0,0,0,tail);
  tl([[0,0,0],[-.2,.1,-.14],[-.46,-.08,-.16],[-.55,-.42,-.1],[-.44,-.76,-.04]],.135);tl([[0,0,0],[-.18,.04,-.16],[-.38,-.16,-.18],[-.45,-.5,-.14],[-.56,-.78,-.1]],.11);
  const li=mesh(new T.TorusGeometry(.075,.032,12,28),lima,-.05,.03,-.03,tail);li.rotation.y=.9;
  // brazos con cinemática inversa
  const L1=.36,L2=.36;
  function arm(s){const S=V(s*.265,.655,0),up=new T.Group,lo=new T.Group,ha=new T.Group;torso.add(up,lo);lo.add(ha);
    mesh(new T.SphereGeometry(.105,24,18),polo,0,0,0,up);mesh(lathe([[.105,0],[.112,-.1],[.118,-.22]]),polo,0,0,0,up);const r=mesh(new T.TorusGeometry(.112,.016,10,36),lima,0,-.215,0,up);r.rotation.x=Math.PI/2;
    mesh(lathe([[.066,-.1],[.063,-.25],[.056,-L1]]),skin,0,0,0,up);mesh(new T.SphereGeometry(.0575,20,16),skin,0,0,0,lo);mesh(lathe([[.056,0],[.057,-.1],[.042,-L2]]),skin,0,0,0,lo);
    ha.position.y=-L2;mesh(new T.SphereGeometry(.062,20,16),skin,0,-.045,0,ha).scale.set(1,1.1,.62);
    for(let i=0;i<4;i++){const f=mesh(new T.CapsuleGeometry(.0165,.07-(i%3?0:.014),6,10),skin,(i-1.5)*.031,-.125,0,ha);f.rotation.z=(i-1.5)*.13}
    const th=mesh(new T.CapsuleGeometry(.018,.05,6,10),skin,-s*.066,-.06,.014,ha);th.rotation.z=-s*.75;
    if(s<0){const w=mesh(new T.TorusGeometry(.047,.012,10,28),bl,0,-L2+.035,0,lo);w.rotation.x=Math.PI/2}
    const D=V(0,-1,0),d=V(),e=V(),p=V(),a=V();
    return(t,pole)=>{d.copy(t).sub(S);let l=Math.min(d.length(),(L1+L2)*.995);d.normalize();const x=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(0,L1*L1-x*x));p.copy(pole);p.addScaledVector(d,-p.dot(d)).normalize();e.copy(S).addScaledVector(d,x).addScaledVector(p,h);up.position.copy(S);up.quaternion.setFromUnitVectors(D,a.copy(e).sub(S).normalize());lo.position.copy(e);lo.quaternion.setFromUnitVectors(D,a.copy(S).addScaledVector(d,l).sub(e).normalize());ha.userData.r=1}}
  return{g,torso,head,tail,faces:F.flat().filter(Boolean),face:(i,m)=>{const t=F[i][m]||F[i][0];if(fm.map!==t)fm.map=t},L:arm(-1),R:arm(1)}}
