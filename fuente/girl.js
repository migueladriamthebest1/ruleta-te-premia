// La chica con el uniforme de Los Andes: polo azul con vivos lima y logo.
import * as T from './lib/three.module.min.js';
import {C,LOW,mat,mesh,lathe,box,taper} from './prizes.js';
import {relieve} from './cine.js';
const SK='#ffd6b4',V=(x,y,z)=>new T.Vector3(x,y,z);
function face(kind,mouth){ // ojos: 0 abiertos, 1 parpadeo, 2 felices. boca: 0 sonrisa, 1 a 3 hablando, 4 risa
  const c=document.createElement('canvas');const Z=768;c.width=c.height=Z;const g=c.getContext('2d');g.scale(Z/1024,Z/1024);
  const rad=(x,y,r,col,al,ex=1)=>{g.save();g.translate(x,y);g.scale(1,ex);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${col},${al})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);g.restore()};
  g.fillStyle=SK;g.fillRect(0,0,1024,1024);g.lineCap=g.lineJoin='round';
  // piel: rubor, sombras suaves y pecas
  for(const s of[-1,1]){rad(512+s*232,668,150,'236,92,84',.34);rad(512+s*150,512,150,'176,84,58',.24,.85);rad(512+s*352,720,150,'170,86,56',.28,1.6);rad(512+s*46,560,60,'168,78,52',.2,1.9)}
  rad(512,905,210,'172,84,58',.3,.5);rad(512,300,330,'150,72,46',.22,.42);rad(512,470,70,'255,236,214',.35,1.7);rad(512,836,70,'255,232,212',.28,.7);
  for(let i=0;i<26;i++){const x=512+(i%2?1:-1)*(95+(i*47)%170),y=628+(i*31)%66;g.fillStyle='rgba(166,92,58,.26)';g.beginPath();g.arc(x,y,2.4+(i%3)*.8,0,7);g.fill()}
  const alza=kind===2?-22:0;
  for(const s of[-1,1]){g.save();g.translate(512+s*150,532);g.scale(s*1.2,1.2);
    if(kind===0){
      const ojo=()=>{g.beginPath();g.moveTo(-76,14);g.bezierCurveTo(-60,-62,34,-86,80,-12);g.bezierCurveTo(74,44,30,72,-8,70);g.bezierCurveTo(-46,66,-70,44,-76,14);g.closePath()};
      g.save();ojo();g.fillStyle='#fbf6f2';g.fill();g.clip();rad(-74,14,34,'222,120,110',.5);
      g.translate(-2,-2);let r=g.createRadialGradient(0,16,6,0,0,61);r.addColorStop(0,'#c98440');r.addColorStop(.55,'#8a4a1f');r.addColorStop(.86,'#4d230d');r.addColorStop(1,'#1f0d05');g.fillStyle=r;g.beginPath();g.arc(0,0,60,0,7);g.fill();
      for(let i=0;i<60;i++){const a=i*.1047;g.strokeStyle=i%2?'rgba(240,176,104,.3)':'rgba(40,16,6,.3)';g.lineWidth=1.8;g.beginPath();g.moveTo(Math.cos(a)*27,Math.sin(a)*27);g.lineTo(Math.cos(a+.04)*(48+i%5*2),Math.sin(a+.04)*(48+i%5*2));g.stroke()}
      g.fillStyle='#0b0503';g.beginPath();g.arc(0,0,27,0,7);g.fill();g.scale(s,1);g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.ellipse(-18,-24,12,15,-.4,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(19,23,6.5,0,7);g.fill();g.restore();
      g.save();ojo();g.clip();r=g.createLinearGradient(0,-72,0,0);r.addColorStop(0,'rgba(60,22,14,.62)');r.addColorStop(1,'rgba(60,22,14,0)');g.fillStyle=r;g.fillRect(-90,-90,180,100);g.restore();
      // párpado, pliegue y pestañas con punta
      g.strokeStyle='rgba(150,74,52,.55)';g.lineWidth=5;g.beginPath();g.moveTo(-66,-26);g.bezierCurveTo(-40,-88,42,-104,86,-36);g.stroke();
      g.strokeStyle='rgba(150,70,52,.4)';g.lineWidth=4;g.beginPath();g.moveTo(-62,48);g.bezierCurveTo(-30,82,44,78,76,20);g.stroke();
      g.fillStyle='#1c0c07';g.beginPath();g.moveTo(-78,16);g.bezierCurveTo(-62,-66,34,-92,82,-16);g.lineTo(100,-34);g.bezierCurveTo(92,-14,86,-4,79,-6);g.bezierCurveTo(32,-74,-52,-50,-78,16);g.fill();
      for(const[x,y,dx,dy,w]of[[88,-20,24,-20,7],[76,-38,24,-28,7],[60,-54,20,-32,7],[42,-66,14,-31,6],[22,-72,7,-28,6],[2,-71,1,-24,5],[-18,-65,-5,-20,5]]){g.beginPath();g.moveTo(x-w,y+3);g.quadraticCurveTo(x+dx*.35,y+dy*.55,x+dx,y+dy);g.quadraticCurveTo(x+dx*.6+w*.5,y+dy*.4,x+w,y+5);g.fill()}
      for(let i=0;i<5;i++){const x=-20+i*20,y=70-Math.abs(i-1.5)*4;g.strokeStyle='rgba(50,22,12,.5)';g.lineWidth=2.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+4,y+9);g.stroke()}
    }else{const arr=kind===2;g.fillStyle='#1c0c07';g.beginPath();if(arr){g.moveTo(-74,30);g.quadraticCurveTo(0,-70,78,24);g.quadraticCurveTo(2,-50,-74,30)}else{g.moveTo(-76,8);g.quadraticCurveTo(0,58,80,2);g.quadraticCurveTo(2,42,-76,8)}g.fill();g.strokeStyle='#1c0c07';g.lineWidth=arr?9:7;g.beginPath();if(arr){g.moveTo(-72,28);g.quadraticCurveTo(0,-62,76,23)}else{g.moveTo(-74,9);g.quadraticCurveTo(0,52,78,3)}g.stroke();
      g.lineWidth=6;for(const[x,y,dx,dy]of arr?[[74,20,24,-8],[60,4,22,-16],[42,-10,16,-20]]:[[74,6,24,4],[58,18,20,14],[38,26,12,18]]){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.6,y+dy*.3,x+dx,y+dy);g.stroke()}
      g.strokeStyle='rgba(150,74,52,.5)';g.lineWidth=5;g.beginPath();if(arr){g.moveTo(-58,52);g.quadraticCurveTo(2,70,64,46)}else{g.moveTo(-64,-24);g.bezierCurveTo(-34,-66,44,-70,80,-26)}g.stroke()}
    // ceja: forma llena y pelos finos
    g.translate(0,alza);g.fillStyle='rgba(58,28,15,.86)';g.beginPath();g.moveTo(-66,-112);g.bezierCurveTo(-30,-146,40,-152,92,-104);g.bezierCurveTo(44,-130,-20,-128,-62,-96);g.closePath();g.fill();g.strokeStyle='rgba(40,18,9,.6)';g.lineWidth=2.4;for(let i=0;i<22;i++){const f=i/21,x=-62+f*140,y=-106-32*Math.sin(f*2.6);g.beginPath();g.moveTo(x,y+9);g.lineTo(x+9+f*5,y-5+f*7);g.stroke()}
    g.restore()}
  // nariz y labios
  g.strokeStyle='rgba(166,80,54,.2)';g.lineWidth=8;for(const s of[-1,1]){g.beginPath();g.moveTo(512+s*36,628);g.quadraticCurveTo(512+s*44,650,512+s*22,653);g.stroke()}rad(512,664,44,'150,66,44',.35,.45);
  const talk=mouth>0&&mouth<4,w=[92,58,68,76,112][mouth],h=[0,30,72,116,128][mouth],cy=talk?742:728,sube=talk?4:20;
  const boca=()=>{g.beginPath();g.moveTo(512-w,cy-sube*.4);g.quadraticCurveTo(512,cy+(mouth===4?16:mouth===0?20:-h*.2),512+w,cy-sube*.4);g.bezierCurveTo(512+w*.72,cy+Math.max(h,24)*.98,512-w*.72,cy+Math.max(h,24)*.98,512-w,cy-sube*.4);g.closePath()};
  const hb=mouth===0?0:Math.max(h,24)*.74; // borde inferior de la abertura
  // labio inferior y superior
  let lb=g.createLinearGradient(0,cy-26,0,cy+hb+34);lb.addColorStop(0,'#c65a58');lb.addColorStop(1,'#e08078');g.fillStyle=lb;
  g.beginPath();g.moveTo(512-w-10,cy-sube*.45);g.bezierCurveTo(512-w*.5,cy-22+(mouth===4?14:0),512-20,cy-30+(mouth===4?22:mouth===0?14:0),512,cy-20+(mouth===4?22:mouth===0?14:0));g.bezierCurveTo(512+20,cy-30+(mouth===4?22:mouth===0?14:0),512+w*.5,cy-22+(mouth===4?14:0),512+w+10,cy-sube*.45);g.bezierCurveTo(512+w*.74,cy+hb+(mouth===0?52:42),512-w*.74,cy+hb+(mouth===0?52:42),512-w-10,cy-sube*.45);g.fill();
  if(mouth===0){g.strokeStyle='#7c2a2c';g.lineWidth=6;g.beginPath();g.moveTo(512-w-6,cy-sube*.5);g.quadraticCurveTo(512,cy+30,512+w+6,cy-sube*.5);g.stroke()}
  else{boca();g.fillStyle='#5a1218';g.fill();g.save();g.clip();g.fillStyle='#fdf8f2';g.beginPath();g.ellipse(512,cy+(mouth===4?6:-h*.1),w*.92,mouth===1?9:mouth===4?38:24,0,0,7);g.fill();g.strokeStyle='rgba(150,110,100,.22)';g.lineWidth=2;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(512+i*w*.24,cy-20);g.lineTo(512+i*w*.24,cy+30);g.stroke()}if(mouth>1){g.fillStyle='#d8646a';g.beginPath();g.ellipse(512,cy+hb,w*.6,h*.24,0,0,7);g.fill()}g.restore()}
  g.fillStyle='rgba(255,235,228,.42)';g.beginPath();g.ellipse(512,cy+hb+(mouth===0?27:17),w*.34,5.5,0,0,7);g.fill();
  for(const s of[-1,1])rad(512+s*(w+16),cy-sube*.4,22,'160,76,52',.4);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export function makeGirl(tex){
  const g=new T.Group,skin=mat(SK,{roughness:.5,clearcoat:.12}),pique=relieve(64,(x,y)=>{const a=(x*4)%1-.5,b=(y*4+(Math.floor(x*4)%2)*.5)%1-.5;return Math.max(0,1-(a*a+b*b)*5)},1.1,22,9),hebra=(()=>{const r=[...Array(64)].map((_,i)=>.5+.5*Math.sin(i*2.4)*Math.sin(i*.9+1));return relieve(64,(x,y)=>r[Math.floor(y*64)%64]+.15*Math.sin(x*40),.75,1,2)})(),hebraC=(()=>{const h=hebra.clone();h.repeat.set(5,1);h.rotation=Math.PI/2;h.needsUpdate=true;return h})(),polo=mat(C.azul,{roughness:.74,clearcoat:0,normalMap:pique,normalScale:new T.Vector2(.55,.55)}),lima=mat(C.lima,{roughness:.5}),pant=mat(0x0a1f52,{roughness:.7,clearcoat:0}),pelo=mat(0x43200f,{roughness:.4,clearcoat:.2,normalMap:hebra,normalScale:new T.Vector2(.8,.8)}),casco=mat(0x43200f,{roughness:.42,clearcoat:.2,normalMap:hebraC,normalScale:new T.Vector2(.6,.6)}),bl=mat(0xffffff);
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
  for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const j=y<0?1-(.3*y*y+.1*Math.max(0,-y-.45))*(1+.35*Math.max(z,0)):1;const X=x*.4*j,Y=y*.435,Z=z*.385*(y<0?1-.06*y*y:1);U.setXY(i,z>-.1?X/.9+.5:.5,z>-.1?Y/.9+.5:.98);P.setXYZ(i,X,Y,Z)}hg.computeVertexNormals();
  mesh(hg,fm,0,cy,0,head);mesh(new T.SphereGeometry(.034,24,18),skin,0,cy-.078,.383,head).scale.set(1,.8,.85);
  for(const s of[-1,1]){mesh(new T.SphereGeometry(.075,20,16),skin,s*.395,cy-.04,-.01,head).scale.set(.5,1,.8);mesh(new T.SphereGeometry(.022,14,12),mat(C.sol,{metalness:.8,roughness:.25}),s*.415,cy-.125,.02,head)}
  // brillo húmedo de los ojos: solo suma reflejos
  const brillo=[];for(const s of[-1,1]){const o=new T.Mesh(new T.SphereGeometry(1,28,20),new T.MeshStandardMaterial({color:0,roughness:.06,metalness:0,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));o.scale.set(.076,.072,.03);o.position.set(s*.132,cy-.02,.357);o.rotation.y=s*.36;head.add(o);brillo.push(o)}
  // cabello: casco con línea de nacimiento, mechones y cola de caballo
  const cg=new T.SphereGeometry(1,120,90),Q=cg.attributes.position,ss=T.MathUtils.smoothstep;
  for(let i=0;i<Q.count;i++){const x=Q.getX(i),y=Q.getY(i),z=Q.getZ(i);const line=.5+.16*Math.cos((x-.22)*3)-.95*Math.max(0,Math.abs(x)-.62)*2.4;const fr=ss(z,-.12,.1)*(1-ss(y,line-.09,line+.09));const nk=1-ss(y,-.75,-.4);const k=1.115+.012*Math.sin(Math.atan2(x-.2,z+.4)*22)*ss(y,-.2,.6)-.2*Math.max(fr,nk);Q.setXYZ(i,x*.4*k,y*.435*k,z*.4*k-.012)}cg.computeVertexNormals();mesh(cg,casco,0,cy,0,head);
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
  return{g,torso,head,tail,faces:F.flat().filter(Boolean),face:(i,m)=>{const t=F[i][m]||F[i][0];if(fm.map!==t)fm.map=t;brillo.forEach(o=>o.visible=i===0)},L:arm(-1),R:arm(1)}}
