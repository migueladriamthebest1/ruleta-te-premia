import * as T from './lib/three.module.min.js';
import {RoomEnvironment} from './lib/RoomEnvironment.js';
import {C,LOW,mat,mesh,box,makePrizes,gift} from './prizes.js';
import {makeGirl} from './girl.js';
import {Muxer,ArrayBufferTarget} from './lib/mp4-muxer.mjs';
const $=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z),cl=T.MathUtils.clamp,mix=T.MathUtils.lerp,sm=(t,a,b)=>T.MathUtils.smoothstep(t,a,b),TAU=Math.PI*2;
const back=u=>{u=cl(u,0,1);const c=1.9;return 1+(c+1)*(u-1)**3+c*(u-1)**2};

// ---------- Premios: cambia aquí nombres y grupos ----------
const ITEMS={
  muestras:{n:'Muestras en sachet',m:'unas muestras en sachet',k:'inst'},
  lapicero:{n:'Lapicero',m:'un lapicero',k:'inst'},
  obsequio:{n:'Obsequio sorpresa',m:'un obsequio sorpresa',k:'inst'},
  termo:{n:'Termo',m:'un termo',k:'esp'},
  caramanola:{n:'Caramañola',m:'una caramañola',k:'esp'},
  mug:{n:'Mug',m:'un mug',k:'esp'},
  neceser:{n:'Neceser',m:'un neceser',k:'esp'},
  paraguas:{n:'Paraguas',m:'un paraguas',k:'esp'},
  domicilio:{n:'Domicilio gratis',m:'el domicilio gratis',k:'dom'},
  mayor:{n:'Premio mayor',m:'el premio mayor',k:'may'}};
const KIND={inst:'Premio instantáneo',esp:'Premio especial',dom:'¡Te sale gratis!',may:'¡El más grande!'};
// Casillas en grados, en sentido del reloj desde arriba. El tamaño de la casilla es su probabilidad.
const SL=[[3,23,'dom'],[23,41,'may'],[41,57,'dom'],[57,94,'inst'],[94,137,'esp'],[137,183,'inst'],[183,227,'esp'],[227,274,'inst'],[274,317,'esp'],[317,363,'inst']];
const slice=a=>{a=((a%360)+360)%360;return SL.findIndex(s=>(a>=s[0]&&a<s[1])||(a+360>=s[0]&&a+360<s[1]))};

// ---------- Tiempos de la animación (segundos) ----------
let T0=2,TW=9.55,END=15.2;const DUR=7.2; // T0, TW y END se ajustan a lo que dura la voz
const plan=(a,b)=>{T0=Math.max(2,a);TW=T0+DUR+.35;END=TW+Math.max(5.6,b)};
const AC=.13,EX=2.3,KK=1/(AC/2+(1-AC)/(EX+1));
const prog=u=>u<=0?0:u>=1?1:u<AC?KK*u*u/(2*AC):KK*AC/2+KK*(1-AC)/(EX+1)*(1-Math.pow(1-(u-AC)/(1-AC),EX+1));

const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),c);return c};
const tx=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.ratio=c.width/c.height;return t};
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};

async function boot(){
  const img=new Image;img.src=self.LOGO||'logo.png';
  await new Promise((ok,no)=>{if(img.complete&&img.width)ok();img.onload=ok;img.onerror=()=>no(Error('logo'))});
  // si una letra tarda, se sigue sin ella
  await Promise.race([Promise.all(['60px Anton','900 60px Mont','italic 900 60px Mont'].map(f=>document.fonts.load(f,'Áñ').catch(()=>{}))),new Promise(r=>setTimeout(r,6000))]);
  const white=cv(img.width,img.height,g=>{g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,9999,9999)});
  const tex={color:tx(cv(img.width,img.height,g=>g.drawImage(img,0,0))),white:tx(white),mark:tx(cv(550,390,g=>g.drawImage(img,0,0,550,390,0,0,550,390)))};
  const hi=!LOW,W=hi?1080:720,H=W*16/9;
  const R=new T.WebGLRenderer({antialias:true,powerPreference:LOW?'default':'high-performance'});R.setPixelRatio(1);R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=LOW?T.PCFShadowMap:T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.02;R.autoClear=false;
  const S=new T.Scene,cam=new T.PerspectiveCamera(30,9/16,.5,60);
  const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment,.03).texture;S.environmentIntensity=.55;
  const sun=new T.DirectionalLight(0xfff4e2,2.5);sun.position.set(-3.5,8.5,8);sun.target.position.set(0,2,0);sun.castShadow=true;sun.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048);Object.assign(sun.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:2,far:20});sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=5;S.add(sun,sun.target,new T.HemisphereLight(0xffffff,0x9fc8ff,.75));

  // Fondo con las ondas de la marca
  const bg=cv(1080,1920,g=>{const r=g.createRadialGradient(540,900,80,540,900,1150);r.addColorStop(0,'#ffffff');r.addColorStop(.55,'#dcefff');r.addColorStop(1,'#8fcbff');g.fillStyle=r;g.fillRect(0,0,1080,1920);
    g.save();g.translate(540,860);g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<18;i++){g.rotate(TAU/18);g.beginPath();g.moveTo(0,0);g.lineTo(-95,-1500);g.lineTo(95,-1500);g.fill()}g.restore();
    const w=(c0,c1,f)=>{const q=g.createLinearGradient(0,0,1080,1920);q.addColorStop(0,c0);q.addColorStop(1,c1);g.fillStyle=q;g.beginPath();f();g.fill()};
    w('#ffd84a','#f5b300',()=>{g.moveTo(0,1330);g.bezierCurveTo(260,1500,760,1500,1080,1260);g.lineTo(1080,1920);g.lineTo(0,1920)});
    w('#19a3ff','#0a45c4',()=>{g.moveTo(0,1370);g.bezierCurveTo(280,1545,780,1545,1080,1310);g.lineTo(1080,1920);g.lineTo(0,1920)})});
  const bp=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tx(bg),toneMapped:false,depthWrite:false}));bp.scale.set(8.2,8.2*16/9,1);bp.position.set(0,3.2,-4.5);bp.renderOrder=-1;S.add(bp);

  // Tarima
  const pod=new T.Group;S.add(pod);const cyl=(r1,r2,h,m,y)=>mesh(new T.CylinderGeometry(r1,r2,h,96),m,0,y,.45,pod);cyl(2.05,2.1,.2,mat(C.azul),-.1);cyl(2.2,2.25,.2,mat(0xffffff,{roughness:.25}),-.3);cyl(2.115,2.115,.045,mat(C.sol),-.195);cyl(1.95,1.95,.02,mat(0x1c62e0,{roughness:.22,clearcoat:.8}),.002);

  // ---------- Ruleta ----------
  const RR=1.62,WC=V(.06,3.62,0),stand=new T.Group;S.add(stand);
  {const sh=new T.Shape;sh.moveTo(-.62,0);sh.lineTo(.62,0);sh.lineTo(.3,3.6);sh.lineTo(-.3,3.6);const m=mesh(new T.ExtrudeGeometry(sh,{depth:.3,bevelSize:.05,bevelThickness:.05,bevelSegments:5}),mat(0x0d63d8,{roughness:.28,clearcoat:.8}),.06,.1,-.62,stand);mesh(box(1.7,.26,.9,.12),mat(C.azul,{clearcoat:.8}),.06,.12,-.45,stand)}
  const wheel=new T.Group;wheel.position.copy(WC);S.add(wheel);
  const q=LOW?1536:2048,h=q/2,r0=h*.985; // la cara pintada: centro a borde lima
  const faceC=cv(q,q,g=>{g.translate(h,h);
    const rim=h*.985,inn=h*.842;let k=g.createRadialGradient(0,0,inn,0,0,rim);k.addColorStop(0,'#9ed60a');k.addColorStop(.12,'#6fae12');k.addColorStop(.5,'#8ccb16');k.addColorStop(.9,'#a9e01c');k.addColorStop(1,'#d2f53a');g.fillStyle=k;g.beginPath();g.arc(0,0,rim,0,TAU);g.fill();
    for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2);g.fillStyle='#cdf02c';g.beginPath();g.moveTo(0,-h*.955);g.lineTo(-62,-inn+8);g.lineTo(62,-inn+8);g.fill();g.restore()}
    g.font=`${h*.082}px Anton`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    const word='PIDE · GIRA · GANA',ws=[...word].map(c=>g.measureText(c).width+3),tot=ws.reduce((a,b)=>a+b),rad=h*.913;
    for(let n=0;n<4;n++){let a=(45+n*90)*Math.PI/180-tot/rad/2;[...word].forEach((c,i)=>{a+=ws[i]/rad/2;g.save();g.rotate(a);g.translate(0,-rad);g.lineWidth=15;g.strokeStyle='#fff';g.strokeText(c,0,0);g.restore();a+=ws[i]/rad/2});a=(45+n*90)*Math.PI/180-tot/rad/2;[...word].forEach((c,i)=>{a+=ws[i]/rad/2;g.save();g.rotate(a);g.translate(0,-rad);g.fillStyle='#241a9c';g.fillText(c,0,0);g.restore();a+=ws[i]/rad/2})}
    g.fillStyle='#fff';g.beginPath();g.arc(0,0,inn,0,TAU);g.fill();const ri=inn-16;
    for(const[a,b,t]of SL){const blue=t==='dom'||t==='esp',A=(a-90)*Math.PI/180,B=(b-90)*Math.PI/180,p=g.createRadialGradient(0,0,h*.2,0,0,ri);if(blue){p.addColorStop(0,'#1668ea');p.addColorStop(.7,'#0b43c4');p.addColorStop(1,'#08309c')}else{p.addColorStop(0,'#ffffff');p.addColorStop(.75,'#f1f4fb');p.addColorStop(1,'#cfd6e6')}
      g.fillStyle=p;g.beginPath();g.moveTo(0,0);g.arc(0,0,ri,A,B);g.fill();g.save();g.rotate((A+B)/2);g.fillStyle=blue?'#fff':'#0b2f94';const cx=h*.555;
      const L=(s,z,y,mw)=>{g.font=`${z}px Anton`;g.fillText(s,cx,y,mw)};
      if(t==='dom'){g.translate(h*.04,0);L('DOMICILIO',h*.074,-h*.04);L('GRATIS',h*.074,h*.044)}else if(t==='may'){g.translate(h*.035,0);L('PREMIO MAYOR',h*.082,3)}else{L(t==='esp'?'PREMIO ESPECIAL':'PREMIO INSTANTÁNEO',t==='esp'?h*.112:h*.1,-h*.04,h*.52);L(t==='esp'?'TERMOS · CARAMAÑOLAS · NECESERES':'MUESTRAS · LAPICEROS · OBSEQUIOS',h*.052,h*.06,h*.5)}
      g.restore()}
    g.strokeStyle='rgba(10,30,90,.28)';g.lineWidth=10;g.beginPath();g.arc(0,0,ri-3,0,TAU);g.stroke()});
  const ft=tx(faceC);ft.anisotropy=LOW?8:16;
  const lb=mat(0x8fce12,{roughness:.25,clearcoat:.9});
  const drum=mesh(new T.CylinderGeometry(RR,RR,.2,128),lb,0,0,0,wheel);drum.rotation.x=Math.PI/2;
  const fa=mesh(new T.CircleGeometry(RR*1.0/.985,128),mat(0xffffff,{map:ft,roughness:.32,clearcoat:.6,clearcoatRoughness:.15}),0,0,.102,wheel);fa.castShadow=false;
  const edge=mesh(new T.TorusGeometry(RR+.005,.045,20,160),mat(0xb8ec1e,{roughness:.2,clearcoat:1}),0,0,.09,wheel);mesh(new T.TorusGeometry(RR*.852,.022,14,160),mat(0xffffff,{roughness:.2}),0,0,.11,wheel);
  const bulbs=[];for(let i=0;i<16;i++){const a=(i+.5)/16*TAU; if(i%4===0||i%4===3){}const m=new T.MeshStandardMaterial({color:0xfff3b0,emissive:0xffc21a,emissiveIntensity:1,roughness:.3});const d=[14,76][i%2]+Math.floor(i/2)*45;if(i>=8)break;const A=([17,73][i%2]+Math.floor(i/2)*90)*Math.PI/180;mesh(new T.SphereGeometry(.058,20,16),m,Math.sin(A)*RR*.925,Math.cos(A)*RR*.925,.115,wheel).castShadow=false;bulbs.push(m)}
  for(const s of SL){const a=s[0]*Math.PI/180;const p=mesh(new T.CylinderGeometry(.022,.022,.09,14),mat(0xe8edf5,{metalness:1,roughness:.2}),Math.sin(a)*RR*.852,Math.cos(a)*RR*.852,.15,wheel);p.rotation.x=Math.PI/2}
  mesh(new T.CylinderGeometry(.45,.47,.12,72),lb,0,0,.14,wheel).rotation.x=Math.PI/2;
  const hub=tx(cv(768,768,g=>{g.fillStyle='#fff';g.fillRect(0,0,768,768);g.strokeStyle='#0b2f94';g.lineWidth=9;g.beginPath();g.arc(384,384,366,0,TAU);g.stroke();g.drawImage(img,84,262,600,600*img.height/img.width)}));
  mesh(new T.CylinderGeometry(.395,.41,.05,72),mat(0xffffff,{roughness:.25}),0,0,.215,wheel).rotation.x=Math.PI/2;const hubF=new T.Mesh(new T.CircleGeometry(.393,72),mat(0xffffff,{map:hub,roughness:.3,clearcoat:.6}));hubF.position.copy(WC).z=.242;S.add(hubF);
  // Flecha
  const ptr=new T.Group;ptr.position.set(WC.x+RR+.17,WC.y,.27);S.add(ptr);{const s=new T.Shape;s.moveTo(-.47,0);s.lineTo(-.2,.085);s.lineTo(.13,.085);s.lineTo(.13,-.085);s.lineTo(-.2,-.085);mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelSize:.02,bevelThickness:.02,bevelSegments:4}),mat(0x1184f5,{roughness:.2,clearcoat:1}),0,0,-.02,ptr);const p=mesh(new T.CylinderGeometry(.045,.045,.5,20),mat(C.noche),.07,0,-.18,ptr);p.rotation.x=Math.PI/2;const b=mesh(box(.12,.12,.2,.03),mat(C.azul),.07,0,-.42,ptr);mesh(box(1.7,.12,.12,.04),mat(C.azul),-.75,0,-.5,ptr)}

  // ---------- Chica, regalo y premios ----------
  const G=makeGirl(tex);G.g.position.set(-1.02,.01,.72);G.g.scale.setScalar(1.12);S.add(G.g);
  const BX=V(.98,0,1.45),bx=new T.Group,lid=new T.Group;bx.position.copy(BX);S.add(bx);mesh(new T.CylinderGeometry(.5,.54,.16,64),mat(0xffffff,{roughness:.2}),0,.09,0,bx);mesh(new T.CylinderGeometry(.505,.505,.04,64),mat(C.sol),0,.15,0,bx);const gb=new T.Group;gb.position.y=.5;bx.add(gb);gift(gb,.72,lid);gb.add(lid);
  const PZ=makePrizes(tex),hold=new T.Group;S.add(hold);for(const k in PZ)hold.add(PZ[k]);
  const ray=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,map:tx(cv(512,512,g=>{g.translate(256,256);for(let i=0;i<14;i++){g.rotate(TAU/14);const l=g.createLinearGradient(0,0,0,-250);l.addColorStop(0,'rgba(255,214,40,1)');l.addColorStop(.5,'rgba(255,220,70,.75)');l.addColorStop(1,'rgba(255,230,120,0)');g.fillStyle=l;g.beginPath();g.moveTo(0,0);g.lineTo(-34,-250);g.lineTo(34,-250);g.fill()}const c=g.createRadialGradient(0,0,0,0,0,150);c.addColorStop(0,'rgba(255,255,255,1)');c.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=c;g.fillRect(-256,-256,512,512)}))}));ray.visible=false;S.add(ray);

  // Confeti
  const NC=300,cf=new T.InstancedMesh(new T.PlaneGeometry(.085,.05),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.4}),NC),cd=[];cf.frustumCulled=false;cf.visible=false;S.add(cf);
  {const cs=[0xffc800,0x0b4fe0,0x9ed400,0xffffff,0x19a8ff].map(c=>new T.Color(c));let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<NC;i++){const side=i%2?1:-1;cd.push({p:V(side*2.1,1.2+rnd()*.6,1+rnd()*1.2),v:V(-side*(.5+rnd()*2.6),5+rnd()*4.2,rnd()*1.6-.5),r:V(rnd()*9,rnd()*9,rnd()*9),d:rnd()*.5+(i%5===0?1.6:0),f:1+rnd()*.6,w:rnd()*TAU});cf.setColorAt(i,cs[i%5])}}
  const M=new T.Object3D;
  function confetti(t){cf.visible=t>0&&t<6;if(!cf.visible)return;for(let i=0;i<NC;i++){const c=cd[i],u=t-c.d;if(u<0){M.scale.setScalar(0)}else{const k=1.7,e=(1-Math.exp(-k*u))/k,g=c.f*1.25;M.position.set(c.p.x+c.v.x*e+.12*Math.sin(u*3+c.w),c.p.y+(c.v.y+g/k*2)*e-g*u*1.35,c.p.z+c.v.z*e);M.rotation.set(c.r.x+u*5,c.r.y+u*3.4,c.r.z);M.scale.setScalar(1)}M.updateMatrix();cf.setMatrixAt(i,M.matrix)}cf.instanceMatrix.needsUpdate=true}

  // ---------- Textos dentro de la imagen, para que salgan en el video ----------
  const HS=new T.Scene,HC=new T.OrthographicCamera(-540,540,960,-960,-10,10);
  const plate=(w,h,y)=>{const c=cv(w,h,()=>{}),t=tx(c),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthTest:false}));o.position.y=y;HS.add(o);return{o,draw:f=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';f(g);t.needsUpdate=true}}};
  const pill=(g,x,y,w,h,c0,c1,sk)=>{const s=Math.tan(sk*Math.PI/180);g.save();g.transform(1,0,-s,1,s*(y+h/2),0);g.shadowColor='rgba(6,37,111,.35)';g.shadowBlur=18;g.shadowOffsetY=8;rr(g,x,y,w,h,34);g.fillStyle='#fff';g.fill();g.shadowColor='transparent';const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,c0);l.addColorStop(1,c1);rr(g,x+8,y+8,w-16,h-16,27);g.fillStyle=l;g.fill();g.restore()};
  const fit=(g,s,f,z,mw)=>{do g.font=f.replace('$',z);while(g.measureText(s).width>mw&&(z-=2)>20)};
  const top=plate(1040,410,750);top.draw(g=>{const w=330;g.drawImage(img,520-w/2,6,w,w*img.height/img.width);pill(g,200,146,640,128,'#1560e8','#0a34a8',9);pill(g,130,258,780,142,'#ffe04a','#ffbf00',9);g.font='italic 900 82px Mont';g.fillStyle='#fff';g.fillText('LA RULETA',520,213);g.font='italic 900 98px Mont';g.fillStyle='#0a2c8f';g.fillText('TE PREMIA',520,332)});
  const say=plate(1000,220,-800),win=plate(1040,420,-715);
  const setSay=s=>say.draw(g=>{pill(g,40,36,920,150,'#1560e8','#0a34a8',9);fit(g,s,'italic 900 $px Mont',60,800);g.fillStyle='#fff';g.fillText(s,500,113)});
  const setWin=(w,n)=>win.draw(g=>{pill(g,50,128,940,200,'#ffe04a','#ffbf00',9);const a=n?`¡GANASTE, ${n.toUpperCase()}!`:'¡GANASTE!';pill(g,130,20,780,132,'#1560e8','#0a34a8',9);fit(g,a,'italic 900 $px Mont',66,660);g.fillStyle='#fff';g.fillText(a,520,88);const p=w.n.toUpperCase();fit(g,p,'italic 900 $px Mont',98,830);g.fillStyle='#0a2c8f';g.fillText(p,520,234);pill(g,290,310,460,88,'#a9e01c','#86c40a',9);g.font='italic 900 34px Mont';g.fillStyle='#08256e';g.fillText(KIND[w.k],520,355)});

  // ---------- Estado y fotograma ----------
  let busy=false,run=null,base=.35,lastS=-1,kick=0,tick=()=>{};
  const pose=(a,b,k)=>a.clone().lerp(b,cl(k,0,1)),hL=V(-.4,.12,.12),hR=V(.4,.12,.12),pL=V(-1,-.2,-.5),pR=V(1,-.2,-.5),v1=V(),v2=V(),look=V();
  const speaking=t=>SEG.some(s=>t>=s.at&&t<s.at+s.d),mouth=t=>{const s=SEG.find(s=>t>=s.at&&t<s.at+s.d);if(!s)return 0;const x=(t-s.at)*50,i=Math.floor(x);return mix(s.env[i]||0,s.env[i+1]||0,x-i)};
  function frame(now){
    const t=run?now-run.t0:-1,on=!!run,wt=on?t-TW:-1;
    // giro
    const u=on?cl((t-T0)/DUR,0,1):0,ang=on?run.a0+run.tot*prog(u):base;wheel.rotation.z=ang;
    const vel=on&&u>0&&u<1?(prog(u)-prog(u-.004))*run.tot/.004/DUR:0;hubF.rotation.z=0;
    const sl=slice(90+ang*180/Math.PI);if(sl!==lastS){if(on&&u>0&&u<1){kick=now;if(!busy)tick(vel)}lastS=sl}
    const kd=now-kick;ptr.rotation.z=on&&u>0&&vel>9?-.16+.07*Math.sin(now*50):-.34*Math.exp(-kd*13)*Math.cos(kd*34);
    bulbs.forEach((b,i)=>{const s=wt>0?(Math.floor(now*7)+i)%2:on?(Math.floor(now*10)-i)%4===0:.5+.5*Math.sin(now*2.2+i*1.6);b.emissiveIntensity=.7+2.2*s});
    // chica
    const ex=on?sm(t,T0+.9,T0+DUR)*(wt<0?1:0):0,w=wt>0?sm(wt,0,.35):0,hop=wt>0?Math.abs(Math.sin(cl(wt,0,2.1)/.7*Math.PI))*.26*(1-sm(wt,1.9,2.1)):0;
    const reach=on?sm(t,T0-.95,T0-.25):0,rel=on?sm(t,T0+.42,T0+1.0):0;
    G.g.position.y=.01+hop+ex*.03*Math.abs(Math.sin(now*7));
    G.g.rotation.y=on?mix(mix(.12,.42,reach),.38,rel)*(1-w)+.22*w:.14+.04*Math.sin(now*.9);
    G.torso.rotation.set(0,0,on?(-.1*reach*(1-rel)-.12*sm(t,T0,T0+.4)*(1-rel))*(1-w):.022*Math.sin(now*1.7));G.torso.scale.y=1+.008*Math.sin(now*2.4);
    G.g.updateMatrixWorld(true);
    const gA=238*Math.PI/180+Math.min(ang-(on?run.a0:0),.6);v1.set(WC.x+Math.cos(gA)*(RR+.02),WC.y+Math.sin(gA)*(RR-.02),.2);G.torso.worldToLocal(v1);
    const wave=V(.5+.1*Math.sin(now*6.5),.98,.24),ch=.03*Math.sin(now*9)*ex,clR=V(.07,.52+ch,.36),clL=V(-.07,.52+ch,.36);
    let r=on?wave:wave,l=hL;
    if(on){r=pose(wave,v1,reach);r=pose(r,clR,rel);l=pose(hL,clL,rel)}
    if(wt>0){const p=sm(wt,2.0,2.5),up=.06*Math.sin(now*11);r=pose(r,pose(V(.42,1.28+up,.1),V(.74,.62,.36),p),w);l=pose(l,pose(V(-.42,1.28-up,.1),hL,p),w)}
    G.R(r,pR);G.L(l,pL);
    const idleT=on?0:.1*Math.sin(now*.8);G.head.rotation.set(on?mix(0,-.2,reach)*(1-w):0,on?mix(0,mix(.12,.3,rel),reach)*(1-w)+.12*w*sm(wt,2,2.6):idleT,-.05+(wt>0?.07*Math.sin(now*5.2):.035*Math.sin(now*1.3)));
    G.tail.rotation.set(0,.12*Math.sin(now*2.1),.1*Math.sin(now*2.1+1)+(hop?-hop*1.3:0)+ex*.09*Math.sin(now*14));
    const lv=on?mouth(t):0;G.head.rotation.x+=.045*lv*Math.sin(now*9);G.head.position.y=.96+.008*lv;const talk=on&&speaking(t),eyes=wt>0&&wt<3.2?2:(now%3.4<.12&&!(on&&(Math.abs(t-T0)<1||t>TW-1.2)))?1:0;G.face(eyes,talk?(lv<.12?1:lv<.38?2:3)*(lv>.03?1:0):eyes===2?4:0);
    // premio
    const open=wt>0?back((wt-.25)/.5):0;lid.position.set(.62*open,wt>0?Math.sin(cl((wt-.25)/.7,0,1)*Math.PI)*.75-.52*sm(wt,.55,.95):0,-.35*open);lid.rotation.z=-1.9*sm(wt,.25,.95);
    if(!on||wt<=0){lid.rotation.z=0}gb.rotation.z=on&&u>.55&&wt<0?.035*Math.sin(now*38)*u:0;gb.scale.y=1+(on&&wt<0?.02*Math.sin(now*12)*u:0);
    const pu=wt>0?back((wt-.45)/.75):0;for(const k in PZ)PZ[k].visible=pu>0&&run.win.id===k;
    hold.position.set(BX.x-.3*pu,mix(.6,1.62,pu)+.05*Math.sin(now*2.2)*sm(wt,1.2,1.8),BX.z+.25*pu);hold.scale.setScalar(Math.max(.001,.92*pu));hold.rotation.y=wt>0?-7*(1-sm(wt,.4,1.9))**2+.42*Math.sin(now*1.3)*sm(wt,1.9,2.6):0;
    ray.visible=pu>0;ray.position.copy(hold.position).z-=.75;ray.scale.setScalar(Math.max(.01,pu*.98));ray.rotation.z=now*.5;
    confetti(wt);
    // cámara
    const z1=on?sm(t,T0+.8,T0+DUR*.8)*(1-sm(wt,.1,.9)):0,z2=wt>0?sm(wt,.5,1.7):0,sw=on?0:1;
    cam.position.set(mix(.12*Math.sin(now*.45)*sw,.4,z1)-.1*z2,mix(3.35,3.75,z1)-.75*z2,mix(14.7,11.7,z1)-2.6*z2);look.set(mix(0,.2,z1)-.12*z2,mix(3.2,3.6,z1)-.78*z2,0);cam.lookAt(look);
    // textos
    const tp=on?1-.0*z1:1;top.o.visible=wt<1.6;const ty=z1*330;top.o.position.y=750+ty*.0;top.o.scale.setScalar(Math.max(.001,.93*(1-.12*z1)*(1-z2)));top.o.position.y+=16+30*z1+260*z2;
    const si=on?back((t-.1)/.45)*(1-sm(t,T0+.3,T0+.6)):0;say.o.visible=si>.01;say.o.scale.setScalar(Math.max(.01,si));
    const wi=wt>0?back((wt-.7)/.5):0;win.o.visible=wi>.01;win.o.scale.setScalar(Math.max(.01,wi)*(1+.012*Math.sin(now*5)));
    R.clear();R.render(S,cam);R.clearDepth();R.render(HS,HC)}

  // ---------- Sonido ----------
  let ac,out,mus,vox,recD;
  function audio(){if(ac){ac.resume();return}const A=self.AudioContext||self.webkitAudioContext;if(!A)return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{} // en iPhone suena aunque esté en silencio
    ac=new A;out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.75;out.connect(g);g.connect(ac.destination);mus=ac.createGain();mus.connect(out);vox=ac.createGain();vox.gain.value=1.5;vox.connect(g);recD=ac.createMediaStreamDestination();g.connect(recD);ac.resume()}
  // Voz: frases grabadas en voz/*.mp3; el índice dice dónde empieza y cuánto ocupa cada una
  let VI=null,SEG=[];const packs={};
  const nk=s=>s.normalize('NFD').toLowerCase().replace(/[^a-z ]/g,'').trim(),pack=p=>packs[p]||=(p==='base'&&self.VOZ?Promise.resolve(Uint8Array.from(atob(self.VOZ),c=>c.charCodeAt(0)).buffer):fetch(`voz/${p}.mp3?v=${VI&&VI._v||''}`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})).catch(()=>{delete packs[p];return null});
  const nameKey=s=>{if(!VI)return'';const w=nk(s).split(/ +/).filter(x=>!['don','dona','sr','sra','senor','senora','senorita'].includes(x));return w[0]&&VI[w[0]+'1']?w[0]:''};
  async function clip(k){const i=VI&&VI[k];if(!i||!ac)return null;const b=await pack(i[0]);if(!b)return null;const a=await ac.decodeAudioData(b.slice(i[1],i[1]+i[2])),d=a.getChannelData(0),n=Math.floor(a.sampleRate/50),env=[];for(let j=0;j<d.length;j+=n){let s=0;for(let q=j;q<Math.min(d.length,j+n);q++)s+=d[q]*d[q];env.push(Math.sqrt(s/n))}const mx=Math.max(...env,.001);return{a,env:env.map(x=>x/mx),d:a.duration}}
  async function lines(name,id){try{let n=nameKey(name);if(n&&!await Promise.race([pack(VI[n+'1'][0]),new Promise(r=>setTimeout(r,2500))]))n='';const c=await Promise.all([n?n+'1':'_hola','_gracias','_gira',n&&VI[n+'2']?n+'2':'_felic','_p-'+id,'_fin'].map(clip));if(c.some(x=>!x))return null;return c}catch{return null}}
  const layout=c=>{SEG=[];if(!c){plan(2,5.6);return}const put=(x,at)=>{SEG.push({...x,at});return at+x.d};let e=put(c[0],.35);e=put(c[1],e+.1);const t0=e+.2;let w=.2+c[3].d+.12;const wp=w;w+=c[4].d+.35;const wf=w;w+=c[5].d;plan(t0,w+.9);put(c[2],T0+1.9);put(c[3],TW+.2);put(c[4],TW+wp);put(c[5],TW+wf)};
  const speak=o=>{for(const s of SEG){const b=ac.createBufferSource();b.buffer=s.a;b.connect(vox);b.start(o+s.at);mus.gain.setTargetAtTime(.3,o+s.at-.08,.05);mus.gain.setTargetAtTime(1,o+s.at+s.d,.12)}};
  const note=(f,at,d,v=.15,type='triangle',f2)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,at+d);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.008);g.gain.exponentialRampToValueAtTime(.0008,at+d);o.connect(g).connect(mus);o.start(at);o.stop(at+d+.02)};
  let nb;const noise=(at,d,v,f0,f1)=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.frequency.setValueAtTime(f0,at);b.frequency.exponentialRampToValueAtTime(f1,at+d);g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0008,at+d);s.connect(b).connect(g).connect(mus);s.start(at);s.stop(at+d)};
  const midi=n=>440*2**((n-69)/12);
  function score(o){const b=60/126,ch=[[60,64,67],[57,60,64],[65,69,72],[67,71,74]];
    const bar=(s,n,v)=>{for(let i=0;i<n;i++){const at=s+i*b/2,c=ch[Math.floor(i/8)%4];if(i%2===0){note(midi(c[0]-24),at,.3,.2*v,'triangle');note(120,at,.12,.3*v,'sine',45)}else noise(at,.05,.07*v,7000,9000);note(midi(c[[0,1,2,1,2,0,1,2][i%8]]+12),at,.22,.07*v,'square')}};
    bar(o,Math.floor((T0+DUR)/(b/2)),.55);noise(o+T0-.05,.7,.5,300,3200);
    for(let i=0;i<26;i++)noise(o+T0+DUR-1.6+i*.0615,.05,.05+.008*i,1800,1500);
    const w=o+TW;[[67,0],[72,.12],[76,.24],[79,.36],[84,.52]].forEach(([n,d])=>{note(midi(n),w+d,d>.5?.9:.22,.17,'sawtooth');note(midi(n-12),w+d,.4,.14,'square')});noise(w,.9,.4,5000,900);noise(w+.5,1.2,.3,8000,3000);for(let i=0;i<10;i++)note(midi(84+[0,4,7,12,16][i%5]),w+.8+i*.07,.35,.05,'sine');bar(w+1.05,Math.floor((END-TW-1.4)/(b/2)),.6)}
  const tac=(v,at)=>note(v>8?1500:1900,at,.035,v>8?.1:.2,'square',700);tick=v=>{if(ac)tac(v,ac.currentTime)};

  // ---------- Interfaz ----------
  let copiado=false,stock={},dl=null,file=null,msg='';try{stock=JSON.parse(localStorage.getItem('ruleta-stock')||'{}')}catch{}
  const opt=k=>Object.keys(ITEMS).filter(i=>ITEMS[i].k===k&&stock[i]!==false);
  $('stock').innerHTML=Object.entries(ITEMS).filter(([,v])=>v.k==='inst'||v.k==='esp').map(([i,v])=>`<label for="s-${i}"><input type="checkbox" id="s-${i}" ${stock[i]===false?'':'checked'}>${v.n}</label>`).join('');
  $('stock').addEventListener('change',e=>{const i=e.target.id.slice(2);stock[i]=e.target.checked;if(!opt(ITEMS[i].k).length){stock[i]=true;e.target.checked=true}try{localStorage.setItem('ruleta-stock',JSON.stringify(stock))}catch{}});
  const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32;
  function pick(){let a;do a=rnd()*360;while(SL.some(s=>{const d=Math.abs(((a-s[0]+540)%360)-180);return d<1.2}));const o=opt(SL[slice(a)][2]);return{a,id:o[Math.floor(rnd()*o.length)]}}
  function begin(now,name,p){const it={id:p.id,...ITEMS[p.id]},a0=base%TAU,want=(p.a-90)*Math.PI/180;let tot=want-a0;tot=((tot%TAU)+TAU)%TAU+TAU*6;setSay(name?`¡Vamos a girar, ${name}!`:'¡Vamos a girar!');setWin(it,name);run={t0:now,a0,tot,win:it,name};lastS=slice(90+a0*180/Math.PI)}
  function record(){file=null;if(!self.MediaRecorder||!R.domElement.captureStream)return;const ty=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!ty)return;try{const st=R.domElement.captureStream(30);if(recD)recD.stream.getAudioTracks().forEach(a=>st.addTrack(a));const r=new MediaRecorder(st,{mimeType:ty,videoBitsPerSecond:12e6}),ck=[];r.ondataavailable=e=>e.data.size&&ck.push(e.data);r.onstop=()=>{file=new Blob(ck,{type:ty});file.ext=ty.includes('mp4')?'mp4':'webm';if(dl)$('save').hidden=false};r.start(1000);return r}catch{}}
  let rec=null;
  // ---------- Video en alta calidad ----------
  // Al terminar el giro se dibuja otra vez cuadro por cuadro a 1080x1920: no depende de la velocidad del celular.
  // Si el celular no puede codificar así, se usa la grabación en vivo (record).
  let hq=null,turno=0,armando=null;
  const buscaHQ=async()=>{if(!self.VideoEncoder||!self.AudioEncoder||!self.OfflineAudioContext)return null;
    const A=[{codec:'mp4a.40.2',mux:'aac'}],V=[{codec:'avc1.640028',mux:'avc'},{codec:'avc1.4d0028',mux:'avc'},{codec:'avc1.42e028',mux:'avc'}];if(self.__codecs){A.push(self.__codecs.a);V.push(self.__codecs.v)}
    let a,v;for(const x of A){const c={codec:x.codec,sampleRate:48000,numberOfChannels:1,bitrate:160000};if((await AudioEncoder.isConfigSupported(c).catch(()=>({}))).supported){a={c,mux:x.mux};break}}
    if(!a)return null;for(const x of V){const c={codec:x.codec,width:1080,height:1920,framerate:30,bitrate:14e6,latencyMode:'quality',...(x.mux==='avc'?{avc:{format:'avc'}}:{})};if((await VideoEncoder.isConfigSupported(c).catch(()=>({}))).supported){v={c,mux:x.mux};break}}
    return v?{a,v}:null};
  async function sonido(r){ // la misma música y voz, calculadas aparte
    const o=new OfflineAudioContext(1,Math.ceil(END*48000),48000),viejo=[ac,out,mus,vox];
    try{ac=o;out=o.createDynamicsCompressor();const g=o.createGain();g.gain.value=.75;out.connect(g);g.connect(o.destination);mus=o.createGain();mus.connect(out);vox=o.createGain();vox.gain.value=1.5;vox.connect(g);score(.02);speak(.02);
      let s=slice(90+r.a0*180/Math.PI);for(let i=1;i<DUR*60;i++){const u=i/60/DUR,n=slice(90+(r.a0+r.tot*prog(u))*180/Math.PI);if(n!==s){s=n;tac((prog(u)-prog(u-.004))*r.tot/.004/DUR,T0+i/60+.02)}}
    }finally{[ac,out,mus,vox]=viejo}return (await o.startRendering()).getChannelData(0)}
  async function armar(r,w,h,yo,avance){
    let mal=null;const fin=END,target=new ArrayBufferTarget,mx=new Muxer({target,fastStart:'in-memory',firstTimestampBehavior:'offset',video:{codec:hq.v.mux,width:w,height:h,frameRate:30},audio:{codec:hq.a.mux,numberOfChannels:1,sampleRate:48000}});
    const ve=new VideoEncoder({output:(c,m)=>mx.addVideoChunk(c,m),error:e=>mal=e}),ae=new AudioEncoder({output:(c,m)=>mx.addAudioChunk(c,m),error:e=>mal=e});
    const pausa=()=>new Promise(q=>setTimeout(q,0)),sz=R.getSize(new T.Vector2),som=sun.castShadow,ms=sun.shadow.mapSize.x,mapa=n=>{if(sun.shadow.mapSize.x!==n){sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null}};
    try{const pcm=await sonido(r);ae.configure(hq.a.c);for(let i=0;i<pcm.length;i+=4800){const d=pcm.slice(i,i+4800),a=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:d.length,numberOfChannels:1,timestamp:Math.round(i/48000*1e6),data:d});ae.encode(a);a.close()}
      ve.configure({...hq.v.c,width:w,height:h,bitrate:w<1000?9e6:14e6});R.setSize(w,h,false);sun.castShadow=true;mapa(2048);lastS=slice(90+r.a0*180/Math.PI);kick=0;const N=Math.floor(fin*30);
      for(let i=0;i<N;i++){if(mal)throw mal;if(yo!==turno)return null;frame(r.t0+i/30);const f=new VideoFrame(R.domElement,{timestamp:Math.round(i*1e6/30),duration:33333});ve.encode(f,{keyFrame:i%60===0});f.close();while(ve.encodeQueueSize>4&&!mal)await new Promise(q=>setTimeout(q,4));if(i%3===0){avance(i/N);await pausa()}}
      await ve.flush();await ae.flush();if(mal)throw mal;mx.finalize();const b=new Blob([target.buffer],{type:'video/mp4'});b.ext='mp4';return b
    }finally{for(const e of[ve,ae])if(e.state!=='closed')e.close();R.setSize(sz.x,sz.y,false);sun.castShadow=som;mapa(ms)}}
  async function videoHQ(){const r=run,yo=++turno,c=R.domElement;let luz=null;
    // mientras se arma, queda a la vista la última imagen
    frame(r.t0+END-.05);const foto=cv(c.width,c.height,g=>g.drawImage(c,0,0));foto.id='foto';$('stage').append(foto);const av=document.createElement('div');av.id='avance';av.innerHTML='<b></b><i></i>';$('stage').append(av);busy=true;
    const avance=p=>{av.firstChild.textContent=`Preparando el video en alta calidad: ${Math.round(p*100)} %`;av.lastChild.style.width=p*100+'%'};avance(0);$('note').textContent='Espera a que termine. Si giras de nuevo, este video se pierde.';
    try{luz=await navigator.wakeLock?.request('screen')}catch{}
    let b=null;try{for(const[w,h]of[[1080,1920],[720,1280]]){try{b=await armar(r,w,h,yo,avance);break}catch(e){console.warn('video',w,e)}}}finally{busy=false;foto.remove();av.remove();luz?.release?.().catch(()=>{})}
    if(yo!==turno)return;if(b){file=b;if(dl){$('save').hidden=false;if(LOW)$('save').scrollIntoView({block:'center',behavior:'smooth'})}$('note').textContent=LOW?'Video listo. Toca el botón y elige WhatsApp y el cliente.':'Video listo en alta calidad.'}else{hq=null;$('note').textContent='No se pudo armar el video en alta calidad. El próximo giro se grabará en vivo.'}}
  $('f').addEventListener('submit',async e=>{e.preventDefault();if(run&&!run.done)return;if(run)base=run.a0+run.tot;const name=$('nom').value.trim();$('go').disabled=true;$('go').textContent='Girando…';$('res').hidden=true;$('save').hidden=true;$('note').textContent='';turno++;file=null;try{audio()}catch{}const p=pick(),cl=await Promise.race([lines(name,p.id),new Promise(r=>setTimeout(r,6000,null))]);await armando;layout(cl);rec=hq?null:record();const lag=rec?.12:0;if(ac){score(ac.currentTime+lag+.02);speak(ac.currentTime+lag+.02)}begin(clock()+lag,name,p);if(matchMedia('(max-width:760px)').matches){$('nom').blur();$('stage').scrollIntoView({block:'start',behavior:'smooth'})}});
  function finish(){run.done=true;if(hq)armando=videoHQ();const w=run.win;msg=`¡Felicitaciones${run.name?', '+run.name:''}! Por tu domicilio con Droguerías Los Andes giraste La Ruleta Te Premia y ganaste ${w.m}.`;$('msg').textContent=msg;$('res').hidden=false;$('go').disabled=false;$('go').textContent='Girar para otro cliente';$('nom').value='';$('voz').textContent=''}
  $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(msg);$('note').textContent='Mensaje copiado.'}catch{$('note').textContent='No se pudo copiar. Selecciona el texto y cópialo.'}});
  $('save').addEventListener('click',async()=>{if(!file||!dl)return;const n=(run.name||'cliente').normalize('NFD').replace(/[^a-zA-Z0-9 ]/g,'').trim().replace(/ +/g,'-').toLowerCase()||'cliente';try{await dl.save({filename:`ruleta-${n}.${file.ext}`,data:file});$('note').textContent=LOW?(copiado?'La felicitación quedó copiada: puedes pegarla en el chat.':'Video enviado al menú de compartir.'):'Video guardado.'}catch(e){$('note').textContent=e?.code==='declined'?'No se guardó el video.':'Aquí no se pudo guardar el video. Abre la ruleta en el navegador del computador.'}});
  // Fuera de Claude (app instalada): en celular abre el menú de compartir, por ejemplo WhatsApp; en computador descarga
  if(!self.claude){const can=LOW&&navigator.canShare&&navigator.canShare({files:[new File(['x'],'a.mp4',{type:'video/mp4'})]});if(can)$('save').textContent='Enviar por WhatsApp';dl={save:async({filename,data})=>{const type=data.type.split(';')[0];if(can){try{copiado=false;navigator.clipboard?.writeText(msg).then(()=>{copiado=true}).catch(()=>{})}catch{} // la felicitación queda lista para pegar
    try{await navigator.share({files:[new File([data],filename,{type})]});return}catch(e){if(e.name==='AbortError')throw{code:'declined'}}}const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}}}
  self.claude?.use?.('downloads').then(d=>{dl=d;if(d&&file)$('save').hidden=false}).catch(()=>{});
  self.claude?.hot?.snapshot?.(()=>({nom:$('nom').value}));const back0=d=>{if(d?.nom)$('nom').value=d.nom};self.claude?.hot?.ready?self.claude.hot.ready(back0):back0(self.claude?.hot?.data);

  (self.VOZI?Promise.resolve(self.VOZI):fetch('voz/indice.json',{cache:'no-cache'}).then(r=>r.json())).then(j=>{VI=j;pack('base')}).catch(()=>{});
  $('nom').addEventListener('input',()=>{const v=$('nom').value,k=nameKey(v);if(k)pack(VI[k+'1'][0]);$('voz').textContent=nk(v).length>2&&VI?(k?'La chica dirá su nombre.':'La chica saludará sin decir el nombre.'):''});
  const clock=()=>performance.now()/1000;
  G.faces.forEach(t=>R.initTexture(t));$('load').remove();$('stage').append(R.domElement);R.domElement.setAttribute('role','img');R.domElement.setAttribute('aria-label','Ruleta de premios en 3D con una chica de Droguerías Los Andes');$('go').disabled=false;
  if(self.__test){self.__api={videoHQ:()=>videoHQ(),score:o=>score(o),speak:o=>speak(o),layout,lines,audio,SEGS:()=>SEG,times:()=>[T0,TW,END],frame,begin,ITEMS,SL,slice,pick,T0,DUR,TW,END};return}
  R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();self.falla?.('memoria')});
  // si el celular va lento, baja sombras y luego tamaño
  buscaHQ().then(x=>{hq=x;self.__hq=x}).catch(()=>{});
  let ft0=0,fn=0,lvl=0;const pace=n=>{if(run&&!run.done||lvl>1){fn=0;return}if(!fn){ft0=n}if(++fn>35){const f=(fn-1)/(n-ft0);fn=0;if(f<24){lvl++;if(lvl===1){sun.castShadow=false}else if(LOW)R.setSize(540,960,false)}else if(f>27)lvl=2}};
  R.setAnimationLoop(()=>{const n=clock();if(document.hidden||busy){fn=0;return}pace(n);frame(n);if(run&&!run.done){const t=n-run.t0;if(t>TW+2.2&&!run.shown){run.shown=true}if(t>END){if(rec&&rec.state!=='inactive')rec.stop();finish()}}})}
boot().then(()=>{self.lista=true}).catch(e=>{console.error(e);self.falla?.(String(e&&e.message||e).slice(0,90))});
