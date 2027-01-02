import * as T from './lib/three.module.min.js';
import {C,LOW,mat,mesh,box,makePrizes,gift} from './prizes.js';
import {makeGirl,PERSONAJES} from './girl.js';
import {accesorios} from './props.js';
import {drogueria,cargaTienda,chispas,camaras,lente,ajuste,VARIA} from './cine.js';
const $=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z),cl=T.MathUtils.clamp,mix=T.MathUtils.lerp,sm=(t,a,b)=>T.MathUtils.smoothstep(t,a,b),TAU=Math.PI*2;
const back=u=>{u=cl(u,0,1);const c=1.9;return 1+(c+1)*(u-1)**3+c*(u-1)**2};

// ---------- Premios: cambia aquí nombres y grupos ----------
const ITEMS={
  muestras:{n:'Muestras en sachet',m:'unas muestras en sachet',k:'inst'},
  lapicero:{n:'Lapicero',m:'un lapicero',k:'inst'},
  obsequio:{n:'Obsequio sorpresa',m:'un obsequio sorpresa',k:'inst'},
  alcancia:{n:'Alcancía',m:'una alcancía',k:'inst'},
  termo:{n:'Termo',m:'un termo',k:'esp'},
  termo2:{n:'Termo',m:'un termo',k:'esp',voz:'termo',lista:'Termo deportivo (tapa negra)'},
  alcancia2:{n:'Alcancía grande',m:'una alcancía grande',k:'esp'},
  mug:{n:'Mug',m:'un mug',k:'esp'},
  cartuchera:{n:'Cartuchera',m:'una cartuchera',k:'esp'},
  paraguas:{n:'Paraguas',m:'un paraguas',k:'esp'},
  gorra:{n:'Gorra Electrolit',m:'una gorra de Electrolit',k:'esp'},
  subrayador:{n:'Subrayador Sunday’s',m:'un subrayador de Sunday’s',k:'esp'},
  limpiagafas:{n:'Limpiagafas Siegfried',m:'un limpiagafas de Siegfried',k:'esp'},
  poncho:{n:'Impermeable de bolsillo',m:'un impermeable de bolsillo',k:'esp'},
  domicilio:{n:'Domicilio gratis',m:'el domicilio gratis',k:'dom'},
  mayor:{n:'Premio mayor',m:'el premio mayor',k:'may'}};
const KIND={inst:'Premio instantáneo',esp:'Premio especial',dom:'¡Te sale gratis!',may:'¡El más grande!'};
// Casillas en grados, en sentido del reloj desde arriba. Son fijas: siempre se ven iguales.
const SL=[[3,23,'dom'],[23,41,'may'],[41,57,'dom'],[57,94,'inst'],[94,137,'esp'],[137,183,'inst'],[183,227,'esp'],[227,274,'inst'],[274,317,'esp'],[317,363,'inst']];
// Probabilidades (en %) según el valor del pedido. El primer nivel marca el pedido mínimo para girar. Cada nivel debe sumar 100.
// Especial y domicilio son siempre los de la ruleta física (tamaño de las casillas). Desde $80.000 todo es como en persona; por debajo, el premio mayor baja y esa diferencia pasa a premio instantáneo.
const NIVELES=[
  {desde:40000,p:{inst:53.4,dom:10,  esp:36.1,may:.5}},
  {desde:80000,p:{inst:48.9,dom:10,  esp:36.1,may:5}}];
let nivel=0;
const slice=a=>{a=((a%360)+360)%360;return SL.findIndex(s=>(a>=s[0]&&a<s[1])||(a+360>=s[0]&&a+360<s[1]))};

// ---------- Tiempos de la animación (segundos) ----------
let T0=2,TW=9.55,END=15.2,DUR=7.2; // T0, TW y END se ajustan a lo que dura la voz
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
  const foto=f=>new Promise((ok,no)=>new T.TextureLoader().load('tex/'+f,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=T.RepeatWrapping;ok(t)},0,()=>no(Error('textura '+f)))),[alc1,alc2,...marcas]=await Promise.all(['alcancia.jpg','alcancia2.jpg','electrolit.webp','sundays.webp','siegfried.webp'].map(foto));marcas.forEach(t=>{t.wrapS=T.ClampToEdgeWrapping;t.ratio=t.image.width/t.image.height});
  const tex={alc1,alc2,gorra:marcas[0],subrayador:marcas[1],limpiagafas:marcas[2],color:tx(cv(img.width,img.height,g=>g.drawImage(img,0,0))),white:tx(white),mark:tx(cv(550,390,g=>g.drawImage(img,0,0,550,390,0,0,550,390)))};
  const CUAL=(self.MUNECA||(()=>{try{return new URLSearchParams(location.search).get('m')}catch{}})()||'mini'),PJ=PERSONAJES[CUAL]||PERSONAJES.mini;
  const DT=await cargaTienda();const hi=!LOW,W=hi?1080:720,H=W*16/9;
  const R=new T.WebGLRenderer({antialias:false,powerPreference:LOW?'default':'high-performance'});R.setPixelRatio(1);R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=LOW?T.PCFShadowMap:T.PCFSoftShadowMap;R.autoClear=false;
  const S=new T.Scene,cam=new T.PerspectiveCamera(30,9/16,.5,60);
  const sun=new T.DirectionalLight(0xfffaf3,2.35);sun.position.set(-3.2,7.5,8);sun.target.position.set(0,2,0);sun.castShadow=true;sun.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048);Object.assign(sun.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:2,far:20});sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=5;S.add(sun,sun.target,new T.HemisphereLight(0xf4f8ff,0xc9c6c4,.55));
  const tienda=drogueria(S,R,DT),plano=camaras(cam,PJ),filma=lente(R,S,cam);
  // contraluces: separan a la chica y la ruleta del fondo
  for(const[c,k,x,y,z]of[[0xdcecff,1.5,4.5,6,-4.5],[0xfff0df,1.3,-5.5,5,-4]]){const l=new T.DirectionalLight(c,k);l.position.set(x,y,z);S.add(l)}

  // Tarima
  const pod=new T.Group;S.add(pod);const cyl=(r1,r2,h,m,y)=>mesh(new T.CylinderGeometry(r1,r2,h,96),m,0,y,.45,pod);cyl(1.98,2.0,.12,mat(C.azul),-.06);cyl(2.12,2.14,.12,mat(0xffffff,{roughness:.25}),-.18);cyl(2.03,2.03,.03,mat(C.sol),-.115);cyl(1.90,1.90,.02,mat(0x1c62e0,{roughness:.22,clearcoat:.8}),.002);

  // ---------- Ruleta ----------
  const KR=.71,WC=V(.42,2.45,0),RG=1.62*KR,RT=new T.Group;RT.scale.setScalar(KR);RT.position.set(.42-.06*KR,2.45-3.62*KR,0);S.add(RT);const RW=RG,RR=1.62,WL=V(.06,3.62,0),stand=new T.Group;RT.add(stand);
  {const sh=new T.Shape;sh.moveTo(-.62,0);sh.lineTo(.62,0);sh.lineTo(.3,3.6);sh.lineTo(-.3,3.6);const m=mesh(new T.ExtrudeGeometry(sh,{depth:.3,bevelSize:.05,bevelThickness:.05,bevelSegments:5}),mat(0x0a2f86,{roughness:.3,metalness:.55,clearcoat:.8}),.06,.1,-.62,stand);mesh(box(1.7,.26,.9,.12),mat(C.azul,{clearcoat:.8}),.06,.12,-.45,stand)}
  const wheel=new T.Group;wheel.position.copy(WL);RT.add(wheel);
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
      if(t==='dom'){g.translate(h*.04,0);L('DOMICILIO',h*.074,-h*.04);L('GRATIS',h*.074,h*.044)}else if(t==='may'){g.translate(h*.035,0);L('PREMIO MAYOR',h*.082,3)}else{L(t==='esp'?'PREMIO ESPECIAL':'PREMIO INSTANTÁNEO',t==='esp'?h*.112:h*.1,-h*.04,h*.52);L(t==='esp'?'TERMOS · CARTUCHERAS':'MUESTRAS · LAPICEROS · OBSEQUIOS',h*.052,h*.06,h*.5)}
      g.restore()}
    g.strokeStyle='rgba(10,30,90,.28)';g.lineWidth=10;g.beginPath();g.arc(0,0,ri-3,0,TAU);g.stroke()});
  const ft=tx(faceC);ft.anisotropy=LOW?8:16;
  const lb=mat(0x8fce12,{roughness:.25,clearcoat:.9});
  const drum=mesh(new T.CylinderGeometry(RR,RR,.2,128),lb,0,0,0,wheel);drum.rotation.x=Math.PI/2;
  const fa=mesh(new T.CircleGeometry(RR*1.0/.985,128),mat(0xe4e6ec,{map:ft,roughness:.32,clearcoat:.6,clearcoatRoughness:.15}),0,0,.102,wheel);fa.castShadow=false;
  // borrón de movimiento: la cara se muestrea a lo largo del giro
  const barrido={value:0};fa.material.onBeforeCompile=m=>{m.uniforms.barrido=barrido;m.fragmentShader='uniform float barrido;\n'+m.fragmentShader.replace('#include <map_fragment>',`{vec4 a=vec4(0.);vec2 o=vMapUv-.5;for(int i=0;i<${LOW?9:15};i++){float g=barrido*(float(i)/${LOW?8:14}.-.5),c=cos(g),s=sin(g);a+=texture2D(map,vec2(o.x*c-o.y*s,o.x*s+o.y*c)+.5);}diffuseColor*=a/${LOW?9:15}.;}`)};
  const edge=mesh(new T.TorusGeometry(RR+.005,.045,20,160),mat(0xb8ec1e,{roughness:.2,clearcoat:1}),0,0,.09,wheel);mesh(new T.TorusGeometry(RR*.852,.022,14,160),mat(0xffffff,{roughness:.2}),0,0,.11,wheel);
  const bulbs=[];for(let i=0;i<16;i++){const a=(i+.5)/16*TAU; if(i%4===0||i%4===3){}const m=new T.MeshStandardMaterial({color:0xfff3b0,emissive:0xffc21a,emissiveIntensity:1,roughness:.3});const d=[14,76][i%2]+Math.floor(i/2)*45;if(i>=8)break;const A=([17,73][i%2]+Math.floor(i/2)*90)*Math.PI/180;mesh(new T.SphereGeometry(.058,20,16),m,Math.sin(A)*RR*.925,Math.cos(A)*RR*.925,.115,wheel).castShadow=false;bulbs.push(m)}
  for(const s of SL){const a=s[0]*Math.PI/180;const p=mesh(new T.CylinderGeometry(.022,.022,.09,14),mat(0xe8edf5,{metalness:1,roughness:.2}),Math.sin(a)*RR*.852,Math.cos(a)*RR*.852,.15,wheel);p.rotation.x=Math.PI/2}
  mesh(new T.CylinderGeometry(.45,.47,.12,72),lb,0,0,.14,wheel).rotation.x=Math.PI/2;
  const hub=tx(cv(768,768,g=>{g.fillStyle='#fff';g.fillRect(0,0,768,768);g.strokeStyle='#0b2f94';g.lineWidth=9;g.beginPath();g.arc(384,384,366,0,TAU);g.stroke();g.drawImage(img,84,262,600,600*img.height/img.width)}));
  mesh(new T.CylinderGeometry(.395,.41,.05,72),mat(0xffffff,{roughness:.25}),0,0,.215,wheel).rotation.x=Math.PI/2;const hubF=new T.Mesh(new T.CircleGeometry(.393,72),mat(0xe4e6ec,{map:hub,roughness:.3,clearcoat:.6}));hubF.position.copy(WL).z=.242;RT.add(hubF);
  // Flecha
  const ptr=new T.Group;ptr.position.set(WL.x+RR+.17,WL.y,.27);RT.add(ptr);{const s=new T.Shape;s.moveTo(-.47,0);s.lineTo(-.2,.085);s.lineTo(.13,.085);s.lineTo(.13,-.085);s.lineTo(-.2,-.085);mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelSize:.02,bevelThickness:.02,bevelSegments:4}),mat(0x1184f5,{roughness:.2,clearcoat:1}),0,0,-.02,ptr);const p=mesh(new T.CylinderGeometry(.045,.045,.5,20),mat(C.noche),.07,0,-.18,ptr);p.rotation.x=Math.PI/2;const b=mesh(box(.12,.12,.2,.03),mat(C.azul),.07,0,-.42,ptr);mesh(box(1.7,.12,.12,.04),mat(C.azul),-.75,0,-.5,ptr)}

  const salta=chispas(S,V(WC.x+RW*.86,WC.y,.22));

  // ---------- Chica, regalo y premios ----------
  const G=await makeGirl(tex,PERSONAJES[CUAL]?CUAL:'mini');G.g.position.set(PJ.x,.01,.58);G.g.scale.setScalar(1.13*PJ.f);S.add(G.g);
  if(PJ.banco){const b=new T.Group;b.position.set(PJ.x,0,.62);S.add(b);const h=PJ.banco;mesh(new T.CylinderGeometry(.46,.50,h-.06,72),mat(0xffffff,{roughness:.28,clearcoat:.5}),0,(h-.06)/2,0,b);mesh(new T.CylinderGeometry(.50,.50,.06,72),mat(C.azul,{roughness:.3,clearcoat:.8}),0,h-.03,0,b);mesh(new T.CylinderGeometry(.475,.482,.10,72),mat(C.sol,{roughness:.3}),0,h*.45,0,b)}
  const AC=accesorios(G,S);
  const BX=V(.95,0,1.32),bx=new T.Group,lid=new T.Group;bx.position.copy(BX);S.add(bx);mesh(new T.CylinderGeometry(.5,.54,.16,64),mat(0xffffff,{roughness:.2}),0,.09,0,bx);mesh(new T.CylinderGeometry(.505,.505,.04,64),mat(C.sol),0,.15,0,bx);const gb=new T.Group;gb.position.y=.5;bx.add(gb);gift(gb,.72,lid);gb.add(lid);
  const PZ=makePrizes(tex),hold=new T.Group;S.add(hold);for(const k in PZ)hold.add(PZ[k]);
  const ray=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.3,map:tx(cv(512,512,g=>{g.translate(256,256);for(let i=0;i<14;i++){g.rotate(TAU/14);const l=g.createLinearGradient(0,0,0,-250);l.addColorStop(0,'rgba(255,214,40,1)');l.addColorStop(.5,'rgba(255,220,70,.75)');l.addColorStop(1,'rgba(255,230,120,0)');g.fillStyle=l;g.beginPath();g.moveTo(0,0);g.lineTo(-34,-250);g.lineTo(34,-250);g.fill()}const c=g.createRadialGradient(0,0,0,0,0,150);c.addColorStop(0,'rgba(255,255,255,1)');c.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=c;g.fillRect(-256,-256,512,512)}))}));ray.visible=false;S.add(ray);

  // Confeti
  const NC=300,cf=new T.InstancedMesh(new T.PlaneGeometry(.085,.05),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.22,metalness:.55}),NC),cd=[];cf.frustumCulled=false;cf.visible=false;S.add(cf);
  {const cs=[0xffc800,0x0b4fe0,0x9ed400,0xffffff,0x19a8ff].map(c=>new T.Color(c));let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<NC;i++){const side=i%2?1:-1;cd.push({p:V(side*2.1,1.2+rnd()*.6,1+rnd()*1.2),v:V(-side*(.5+rnd()*2.6),5+rnd()*4.2,rnd()*1.6-.5),r:V(rnd()*9,rnd()*9,rnd()*9),d:rnd()*.5+(i%5===0?1.6:0),f:1+rnd()*.6,w:rnd()*TAU});cf.setColorAt(i,cs[i%5])}}
  const M=new T.Object3D;
  function confetti(t,tipo=0){cf.visible=t>0&&t<6;if(!cf.visible)return;for(let i=0;i<NC;i++){const c=cd[i],u=t-c.d;if(u<0){M.scale.setScalar(0)}else{const k=1.7,e=(1-Math.exp(-k*u))/k,g=c.f*1.25,h1=(i*.6180339)%1,h2=(i*.4142135)%1;if(tipo===1)M.position.set((h1-.5)*7+.25*Math.sin(u*2.2+c.w),7.4+h2*2.6-u*(2.0+h1*1.1),(h2-.35)*4.2+.2*Math.cos(u*1.8+c.w));else if(tipo===2){const d=i%2?1:-1;M.position.set(d*(3.6-(2.6+4.2*h1)*e*.75)+.10*Math.sin(u*3+c.w),.6+(5.2+4.6*h2)*e-g*u*1.5,1.1+(h1-.4)*2.2*e)}else M.position.set(c.p.x+c.v.x*e+.12*Math.sin(u*3+c.w),c.p.y+(c.v.y+g/k*2)*e-g*u*1.35,c.p.z+c.v.z*e);M.rotation.set(c.r.x+u*5,c.r.y+u*3.4,c.r.z);M.scale.setScalar(1)}M.updateMatrix();cf.setMatrixAt(i,M.matrix)}cf.instanceMatrix.needsUpdate=true}

  // ---------- Textos dentro de la imagen, para que salgan en el video ----------
  const HS=new T.Scene,HC=new T.OrthographicCamera(-540,540,960,-960,-10,10);
  const plate=(w,h,y)=>{const c=cv(w,h,()=>{}),t=tx(c),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthTest:false}));o.position.y=y;HS.add(o);return{o,draw:f=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';f(g);t.needsUpdate=true}}};
  const pill=(g,x,y,w,h,c0,c1,sk)=>{const s=Math.tan(sk*Math.PI/180);g.save();g.transform(1,0,-s,1,s*(y+h/2),0);g.shadowColor='rgba(6,37,111,.35)';g.shadowBlur=18;g.shadowOffsetY=8;rr(g,x,y,w,h,34);g.fillStyle='#fff';g.fill();g.shadowColor='transparent';const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,c0);l.addColorStop(1,c1);rr(g,x+8,y+8,w-16,h-16,27);g.fillStyle=l;g.fill();g.restore()};
  const fit=(g,s,f,z,mw)=>{do g.font=f.replace('$',z);while(g.measureText(s).width>mw&&(z-=2)>20)};
  const top=plate(1040,410,750);top.draw(g=>{const w=330;g.shadowColor='rgba(255,255,255,.95)';g.shadowBlur=22;g.drawImage(img,520-w/2,6,w,w*img.height/img.width);g.drawImage(img,520-w/2,6,w,w*img.height/img.width);g.shadowColor='transparent';pill(g,200,146,640,128,'#1560e8','#0a34a8',9);pill(g,130,258,780,142,'#ffe04a','#ffbf00',9);g.font='italic 900 82px Mont';g.fillStyle='#fff';g.fillText('LA RULETA',520,213);g.font='italic 900 98px Mont';g.fillStyle='#0a2c8f';g.fillText('TE PREMIA',520,332)});
  const say=plate(1000,220,-800),win=plate(1040,420,-715);
  const setSay=s=>say.draw(g=>{pill(g,40,36,920,150,'#1560e8','#0a34a8',9);fit(g,s,'italic 900 $px Mont',60,800);g.fillStyle='#fff';g.fillText(s,500,113)});
  const setWin=(w,n)=>win.draw(g=>{pill(g,50,128,940,200,'#ffe04a','#ffbf00',9);const a=n?`¡GANASTE, ${n.toUpperCase()}!`:'¡GANASTE!';pill(g,130,20,780,132,'#1560e8','#0a34a8',9);fit(g,a,'italic 900 $px Mont',66,660);g.fillStyle='#fff';g.fillText(a,520,88);const p=w.n.toUpperCase();fit(g,p,'italic 900 $px Mont',98,830);g.fillStyle='#0a2c8f';g.fillText(p,520,234);pill(g,290,310,460,88,'#a9e01c','#86c40a',9);g.font='italic 900 34px Mont';g.fillStyle='#08256e';g.fillText(KIND[w.k],520,355)});

  // ---------- Estado y fotograma ----------
  let busy=false,run=null,base=.35,lastS=-1,kick=0,tick=()=>{};
  const pose=(a,b,k)=>a.clone().lerp(b,cl(k,0,1)),hL=V(-.375,.135,.10),pL=V(-.35,-.1,-1),pR=V(.45,-1,-.30),mira=V(),pal=V(),pa2=V(),v1=V(),v2=V(),look=V();
  // ---------- Gestos ----------
  // Un gesto = [mano derecha xyz, mano izquierda xyz, palma derecha xyz, palma izquierda xyz, dedos d/i, apertura d/i, salto, ladeo, giro del torso, cabeza xyz]
  const ges=(r,l,pr,pl,c=[.07,.30],a=[.55,.35],k=[0,0,0,0,0,0],m=[0,0])=>[...r,...l,...pr,...pl,...c,...a,...k,...m,0,0,1,0,0,0,0,0,0,0,0,0,0],mez=(A,B,k)=>{for(let i=0;i<37;i++)A[i]+=(B[i]-A[i])*k},S_=Math.sin,LADO=[-.375,.135,.10],FR=[-.1,.05,1],FL=[.1,.05,1],MU=[1,0,-.15];
  // cuerpo entero: dx cadera a un lado · b baja (dobla rodillas) · e estira o aplasta · d, i: pies [x,y,z] (d es el de la derecha de la pantalla) · lad, gir: ladeo y giro de cadera · gy: giro de todo el cuerpo · pit: se inclina hacia delante
  const con=(g,{dx=0,b=0,e=1,d=[0,0,0],i=[0,0,0],lad=0,gir=0,gy=0,pit=0})=>{g[24]=dx;g[25]=b;g[26]=e;for(let k=0;k<3;k++){g[27+k]=d[k];g[30+k]=i[k]}g[33]=lad;g[34]=gir;g[35]=gy;g[36]=pit;return g},PI=Math.PI,pa=x=>x*x*(3-2*x),
    golpe_=b=>.5+.5*Math.cos(2*PI*b), // 1 justo en el golpe del ritmo
    pasos=(b,P,n=1)=>{const q=b/n,i=Math.floor(q),L=P.length,f=pa(cl((q-i)/.38,0,1)),A=P[((i-1)%L+L)%L].slice();mez(A,P[(i%L+L)%L],f);return A}, // cambia de pose en cada golpe, rápido y con pausa
    zap=b=>{const q=((b%2)+2)%2,u=Math.sin(PI*(q%1));return q<1?{d:[0,.075*u,.03*u],dx:-.022*u}:{i:[0,.075*u,.03*u],dx:.022*u}}; // pisa con un pie y luego con el otro
  const PRESENTA=ges([.62,.60,.34],LADO,[-.2,1,.35],MU,[.12,.30],[.55,.35]),TIRA=ges([.50,.30,.44],LADO,[.80,-.45,-.45],MU,[.80,.30],[.15,.35]),PECHO=n=>ges([.13,.60+.006*S_(n*2),.36],LADO,[0,0,-1],MU,[.10,.30],[.35,.35],[0,0,0,.05+.03*S_(n*2.2),0,.03]);
  const SALUDO=[n=>ges([.47+.05*S_(n*6.5),.93,.30],LADO,FR,MU), // una mano
    n=>ges([.47+.05*S_(n*7),.91,.30],[-.47+.05*S_(n*7),.91,.30],FR,FL,[.07,.07],[.55,.55],[.012*Math.abs(S_(n*7)),.02*S_(n*3.5),0,0,0,0]), // las dos manos
    (n,t)=>{const b=ges([.09,.76,.42],LADO,[-.15,.1,-1],MU,[.12,.30],[.15,.35],[0,0,0,.05,0,0]);mez(b,ges([.30,.76,.62],LADO,[-.1,.95,.35],MU,[.05,.30],[.3,.35],[0,-.03,0,-.05,0,.05]),sm(t,.55,.95));mez(b,PECHO(n),sm(t,1.35,1.9));return b}, // manda un beso y se lleva la mano al pecho
    PECHO,
    n=>ges([.50,.47+.02*S_(n*2.4),.42],[-.50,.47+.02*S_(n*2.4+.6),.42],[-.25,1,.35],[.25,1,.35],[.12,.12],[.4,.4],[0,.015*S_(n*2),0,0,0,0]), // brazos abiertos
    (n,t)=>{const b=PECHO(n);mez(b,ges([.27,.60+.01*S_(n*3),.56],LADO,[-.15,1,.25],MU,[.10,.30],[.45,.35],[0,0,0,.06,0,0]),sm(t,.9,1.5));return b}, // la mano va del pecho hacia el cliente
    n=>ges([.46+.05*S_(n*6.5),.91,.30],CAD,FR,CP,[.07,.45],[.55,.3],[0,.03,0,0,0,.03]), // saluda con la otra mano en la cintura
    n=>ges([.375,.135,.10],[-.46-.05*S_(n*6.5),.91,.30],[-1,0,-.15],FL,[.30,.07],[.35,.55],[0,-.02,0,0,0,-.03]), // con la otra mano
    (n,t)=>{const b=ges([.20,.62,.40],LADO,[-.2,.4,-1],MU);mez(b,ges([.64,.72+.015*S_(n*2),.30],LADO,[-.2,1,.35],MU,[.10,.30],[.5,.35],[0,-.03,.10,0,.10,0]),sm(t,.35,1.0));mez(b,ges([.47+.05*S_(n*6.5),.91,.30],LADO,FR,MU),sm(t,1.9,2.4));return b}, // muestra la ruleta y saluda
    (n,t)=>{const b=ges([.09,.62,.36],[-.09,.60,.36],[0,0,-1],[0,0,-1],[.1,.1],[.3,.3],[0,0,0,.08,0,0]);mez(b,ges([.52,.52+.02*S_(n*2.4),.40],[-.52,.52+.02*S_(n*2.4+.6),.40],[-.25,1,.35],[.25,1,.35],[.12,.12],[.45,.45]),sm(t,.8,1.5));return b}, // del corazón a los brazos abiertos
    n=>ges([.34,.52+.02*S_(n*5),.52],CAD,[-1,.2,0],CP,[.95,.45],[.05,.3],[0,.02*S_(n*2.5),0,.04*S_(n*5),0,.05],[-1,0]), // pulgar arriba
    n=>ges([.40,.90+.012*S_(n*5),.36],CAD,[-.1,.05,1],CP,[.5,.45],[.3,.3],[0,.025*S_(n*2.5),0,0,0,.08],[2,0]), // victoria
    (n,t)=>{const b=ges([.60,.80+.012*S_(n*4),.24],LADO,[-.2,-.6,.7],MU,[.6,.3],[.2,.35],[0,-.02,.08,0,.18,0],[1,0]);mez(b,ges([.26,.62,.60],LADO,[-.1,1,.25],MU,[.12,.3],[.45,.35],[0,0,0,.05,0,0]),sm(t,1.15,1.75));return b}, // señala la ruleta y luego invita al cliente
    (n,t)=>{const b=ges([.30,1.02,.34],CAD,[-.35,-.35,-1],CP,[.05,.45],[.1,.3],[0,0,0,.03,0,.05]);mez(b,ges([.50+.05*S_(n*6.5),.93,.32],CAD,FR,CP,[.07,.45],[.55,.3]),sm(t,.75,1.2));return b}, // saludo desde la frente
    (n,t)=>{const k=sm(t,.2,.6)*(1-sm(t,1.1,1.6)),b=ges([.12,.60,.37],[-.30,.30,.30],[0,0,-1],[.5,-.2,-1],[.10,.30],[.35,.35],[-.02*k,0,0,.05+.24*k,0,0]);mez(b,ges([.47+.05*S_(n*6.5),.92,.30],LADO,FR,MU),sm(t,1.4,1.9));return b}, // venia y luego saluda
    n=>{const c=.5+.5*S_(n*7);return ges([.33,.70+.03*c,.58-.06*c],CAD,[-.2,.75,-.65],CP,[.10+.45*c,.45],[.3,.3],[0,-.02,.05,.04,0,.05])}, // ven, ven, con la mano
    (n,t)=>{const c=Math.exp(-((((t%1.3)-.55)/.13)**2)),b=ges([.27,.84,.46+.15*c],CAD,[-.05,.1,1],CP,[.05,.45],[.45,.3],[.03*c,0,-.06*c,.02,0,.04]);return b}, // ¡choca esos cinco!
    n=>{const c=S_(n*6);return ges([.46,.90+.08*c,.30],[-.46,.90-.08*c,.30],FR,FL,[.07,.07],[.6,.6],[.015*Math.abs(c),.06*c,.06*c,0,0,-.06*c])}, // saluda bailando, una mano y la otra
    // --- con cuerpo entero y accesorios ---
    (n,t,B)=>{const u=sm(t,2.5,2.95),c=.012*S_(n*3),k=golpe_(B),b=con(ges([.20,.60+c,.42],[-.20,.60+c,.42],[-1,.25,.1],[1,.25,.1],[.28,.28],[.4,.4],[0,.03*S_(PI*B),0,.05,0,.05*S_(PI*B)]),{b:.018*k,dx:.018*S_(PI*B)});mez(b,con(ges([.28,.66,.68],[-.28,.66,.68],[-.3,1,.3],[.3,1,.3],[.10,.10],[.45,.45],[0,0,0,-.05,0,0]),{b:.045,e:.985,pit:.14}),u);mez(b,con(ges([.52,.56+c,.40],[-.52,.56+c,.40],[-.25,1,.35],[.25,1,.35],[.12,.12],[.45,.45],[0,.03*S_(PI*B),0,0,0,0]),{b:.018*k}),sm(t,3.4,3.9));return b}, // abraza un corazón y se lo lanza al cliente
    (n,t,B)=>{const a=n*5.2,k=golpe_(B),b=con(ges([.43+.09*Math.cos(a),.84+.09*S_(a),.40],CAD,[-.75,-.2,-.5],CP,[.82,.45],[.1,.3],[0,-.03,.05,0,.08,.03]),{b:.016*k,dx:-.015});const g=con(ges([.52,.90+.012*S_(n*9),.30],CAD,[-.25,-.1,-1],CP,[.82,.45],[.1,.3],[0,.05,.14,0,.20,-.03]),{b:.05,e:.985,dx:.03,i:[-.02,.03,0]});mez(b,con(ges([.40,1.02,.28],CAD,[-1,0,.1],CP,[.82,.45],[.1,.3],[0,-.06,-.14,-.03,-.05,0]),{b:.0,e:1.025,dx:-.03}),sm(t,1.9,2.25));mez(b,g,sm(t,2.38,2.56));return b}, // varita mágica: círculos y ¡zas! a la ruleta
    (n,t,B)=>{const k=golpe_(B),s=S_(PI*B);return con(ges([.25,.84,.56],[-.50,.86+.10*s,.30],[-1,.1,-.3],FL,[.72,.07],[.2,.6],[0,.035*s,.05*s,-.03,.02,.03*s]),{b:.022*k,dx:.022*s,pit:-.05,...zap(B)})}, // anuncia con el megáfono
    (n,t,B)=>{const u=sm(t,.75,1.25)*(1-sm(t,2.0,2.45)),b=ges([.44,.52,.34],[-.44,.52,.34],[-.2,.9,.4],[.2,.9,.4],[.12,.12],[.45,.45]);con(b,{b:.01,e:1+.02*sm(t,.4,.75)*(1-u)});mez(b,con(ges([.62,.34,.16],[-.62,.34,.16],[-.1,.5,.9],[.1,.5,.9],[.12,.12],[.5,.5],[0,0,0,.22,0,0]),{b:.085,e:.97,pit:.30,i:[.03,.02,-.07]}),u);mez(b,con(ges([.47+.05*S_(n*6.5),.93,.30],CAD,FR,CP,[.07,.45],[.55,.3],[0,.02*S_(PI*B),0,0,0,.05]),{b:.014*golpe_(B),dx:.014*S_(PI*B)}),sm(t,2.5,2.95));return b}, // venia de artista y saludo
    (n,t,B)=>{const pr=sm(t,.55,.85)*(1-sm(t,.9,1.05)),gi=t<1.95?2*PI*pa(cl((t-.92)/.85,0,1)):0,en=sm(t,.85,1.0)*(1-sm(t,1.6,1.8)),b=con(ges([.40,.50,.38],[-.40,.50,.38],[-.3,.9,.3],[.3,.9,.3],[.15,.15],[.4,.4]),{});mez(b,con(ges([.46,.44,.10],[-.10,.52,.42],[-1,0,0],[1,0,0],[.3,.3],[.3,.3],[0,0,-.22,0,-.1,0]),{b:.07,e:.97}),pr);mez(b,con(ges([.13,.66,.40],[-.13,.62,.40],[0,0,-1],[0,0,-1],[.3,.3],[.3,.3]),{e:1.03,i:[.03,.07,.02]}),en);const f=sm(t,1.66,1.86);mez(b,con(ges([.52,1.04,.22],[-.52,.50,.34],[-.1,.3,1],[.2,1,.3],[.07,.10],[.65,.5],[0,-.04,.06,-.04,0,.05]),{b:.035*Math.exp(-Math.max(0,t-1.8)*3),e:1-.035*Math.exp(-Math.max(0,t-1.8)*6),d:[.05,0,.04],dx:-.02}),f);mez(b,con(ges([.47+.05*S_(n*6.5),.92,.30],CAD,FR,CP,[.07,.45],[.55,.3],[0,.03*S_(PI*B),0,0,0,.05*S_(PI*B)]),{b:.016*golpe_(B),dx:.018*S_(PI*B)}),sm(t,3.0,3.5));b[35]=gi;return b}, // pirueta y ¡tachán!
    (n,t,B)=>{const c=Math.max(0,S_((t-.9)*13))*(t>.9&&t<1.87?1:0),b=con(ges([.24,.80,.50+.17*c],CAD,[-.9,.1,-.4],CP,[.85,.45],[.1,.3],[0,-.03,-.05,.10,0,.08]),{b:.03,pit:.20});mez(b,con(ges([.33,.94,.40],CAD,[-.9,.1,.3],CP,[.10,.45],[.3,.3],[0,-.10,-.10,.02,.05,-.14]),{b:.02,pit:.06,dx:.03}),sm(t,1.95,2.3)*(1-sm(t,2.9,3.2)));mez(b,con(ges([.47+.05*S_(n*7),.92,.30],[-.47-.05*S_(n*7),.92,.30],FR,FL,[.07,.07],[.55,.55],[0,.03*S_(PI*B),0,0,0,0]),{b:.02*golpe_(B),...zap(B)}),sm(t,3.0,3.4));return b}]; // ¡toc, toc! golpea la pantalla, escucha y saluda
  const CAD=[-.335,.24,.13],CP=[.75,-.15,-.6],CADr=[.335,.24,.13],CPr=[-.75,-.15,-.6];
  const ESPERA=[(n,e)=>{const c=.02*S_(n*9)*e;return ges([.105,.60+c,.36],[-.105,.585+c,.35],[-1,.25,.1],[1,.25,.1],[.17,.18],[.15,.35],[e*.03*Math.abs(S_(n*7)),0,0,0,0,0])}, // manos juntas
    (n,e)=>{const c=.012*S_(n*13)*e;return ges([.10,.70+c,.33],[-.10,.69+c,.33],[-1,.1,-.3],[1,.1,-.3],[.95,.95],[.05,.05],[e*.035*Math.abs(S_(n*8)),.02*S_(n*4),0,.04,0,0])}, // puños apretados de nervios
    (n,e)=>{const d=.075+.085*Math.abs(S_(n*8.5));return ges([d,.60,.38],[-d,.60,.38],[-1,.15,.05],[1,.15,.05],[.06,.06],[.2,.2],[e*.025*Math.abs(S_(n*8.5)),.025*S_(n*4.2),0,0,0,0])}, // aplaude
    (n,e)=>{const c=S_(n*6);return ges([.33+.03*c,.52+.11*c,.36],[-.33+.03*c,.52-.11*c,.36],[-1,0,-.1],[1,0,-.1],[.8,.8],[.1,.1],[e*.03*Math.abs(c),.075*c,.10*c,0,0,-.05*c])}, // baila
    (n,e)=>{const c=.015*S_(n*7)*e;return ges([.034,.72+c,.36],[-.034,.72+c,.36],[-1,.05,0],[1,.05,0],[.05,.05],[.05,.05],[e*.02*Math.abs(S_(n*7)),.015*S_(n*3),0,.05,0,0])}, // palmas juntas, pidiendo suerte
    (n,e)=>ges([.12,.80+.008*S_(n*5),.34],CAD,[-.5,.35,-.8],CP,[.62,.45],[.15,.3],[0,.02*S_(n*3),0,.03,0,.05]), // mano en el mentón
    (n,e)=>{const c=S_(n*7.5);return ges([.31,.62+.09*c*(.4+.6*e),.36],CAD,[-1,0,-.1],CP,[.95,.45],[.05,.3],[e*.025*Math.abs(c),-.02*c,.04*c,0,0,0])}, // anima con el puño
    (n,e)=>{const c=S_(n*4.6);return ges(CADr,CAD,CPr,CP,[.45,.45],[.3,.3],[e*.015*Math.abs(c),.05*c,.05*c,0,0,-.04*c])}, // manos en la cintura
    (n,e)=>{const c=.01*S_(n*9)*e;return ges([.105,.69+c,.38],[-.105,.68+c,.38],[-.35,.2,-1],[.35,.2,-1],[.16,.16],[.15,.15],[e*.03*Math.abs(S_(n*8)),.02*S_(n*4),0,.05,0,0])}, // manos cerca de la boca, emocionada
    (n,e)=>{const c=S_(n*7);return ges([.42,.72+.07*c,.34],[-.42,.72-.07*c,.34],[-.15,.1,1],[.15,.1,1],[.08,.08],[.75,.75],[e*.02*Math.abs(c),.05*c,.05*c,0,0,-.04*c])}, // manos abiertas que bailan
    (n,e)=>{const c=S_(n*6.5);return ges([.37,.86+.05*c,.34],[-.37,.86-.05*c,.34],[-.6,0,1],[.6,0,1],[.7,.7],[.1,.1],[e*.02*Math.abs(c),.03*c,.05*c,0,0,-.05*c],[1,1])}, // índices arriba, contando
    (n,e)=>{const k=.4+.6*e;return ges([.20,.52+.05*S_(n*19)*k,.50],[-.20,.52-.05*S_(n*19)*k,.50],[-.15,-1,.1],[.15,-1,.1],[.25,.25],[.3,.3],[0,.01*S_(n*19),0,.05,0,.03*S_(n*3)])}, // redoble de tambor
    (n,e)=>ges([.11,.60+.006*S_(n*4),.36],[-.33,.66+.05*Math.abs(S_(n*6))*e,.38],[0,0,-1],[1,0,.1],[.10,.95],[.3,.05],[0,.02*S_(n*3),.03*S_(n*3),0,0,.04]), // mano al corazón y puño que anima
    (n,e)=>ges([.31,1.00+.008*S_(n*4),.36],CAD,[-.25,-.95,-.3],CP,[.12,.45],[.1,.3],[0,.04*S_(n*2.2),.05*S_(n*2.2),.02,.05*S_(n*2.2),0]), // mira a lo lejos con la mano de visera
    (n,e)=>{const c=S_(n*6.5),d=Math.cos(n*6.5);return ges([.30,.55+.09*d,.43+.09*c],[-.30,.55-.09*d,.43-.09*c],[-1,0,-.1],[1,0,-.1],[.75,.75],[.1,.1],[e*.03*Math.abs(c),.03*c,.06*d,0,0,-.03*c])}, // trencito con los brazos
    (n,e)=>{const c=Math.abs(S_(n*8)),q=S_(n*2);return ges([.075+.08*c+.14*q,.66+.05*Math.abs(q),.39],[-.075-.08*c+.14*q,.66+.05*Math.abs(q),.39],[-1,.12,.05],[1,.12,.05],[.06,.06],[.2,.2],[e*.02*c,.06*q,.09*q,0,.06*q,-.05*q])}, // palmas a un lado y al otro
    (n,e)=>{const c=Math.abs(S_(n*7.5));return ges([.58,.72+.03*c,.32],CAD,[-.2,-.6,.7],CP,[.6,.45],[.2,.3],[e*.045*c,-.02,.08,0,.10,0],[1,0])}, // señala la ruleta y brinca
    (n,e)=>{const c=.5+.5*S_(n*5.5);return ges([.34,.48+.18*c,.44],[-.34,.48+.18*c,.44],[-.2,1,.2],[.2,1,.2],[.12,.12],[.45,.45],[e*.025*c,0,0,-.05*c,0,0])}, // sube las manos: ¡vamos, vamos!
    // --- con cuerpo entero, accesorios y al ritmo de la canción (B cuenta los golpes) ---
    (n,e,B)=>{const c=Math.cos(2*PI*B),s=S_(PI*B);return con(ges([.34+.03*s,.70+.085*c,.40],[-.34+.03*s,.70-.085*c,.40],[-1,-.1,-.1],[1,-.1,-.1],[.9,.9],[.1,.1],[0,.05*s,.10*s,0,-.05*s,-.07*s]),{b:.026*golpe_(B),lad:-.10*s,...zap(B),dx:.045*s})}, // maracas
    (n,e,B)=>{const k=golpe_(B),Q_=(r,l,pr,pl,z,o)=>con(ges(r,l,pr,pl,[.9,.9],[.1,.1],z),o);const b=pasos(B,[Q_([.44,1.10,.20],[-.44,1.10,.20],FR,FL,[0,0,0,-.05,0,0],{e:1.02}),Q_([.13,.60,.44],[-.13,.60,.44],[0,0,-1],[0,0,-1],[0,0,0,.05,0,0],{b:.06,e:.985}),Q_([.56,1.02,.20],CAD,FR,CP,[0,-.07,.05,0,.05,-.08],{dx:-.035,d:[.04,.05,.05]}),Q_(CADr,[-.56,1.02,.20],CPr,FL,[0,.07,-.05,0,-.05,.08],{dx:.035,i:[-.04,.05,.05]})]);b[0]+=.012*S_(n*31);b[3]-=.012*S_(n*29);b[25]+=.016*k;return b}, // porrista con pompones
    (n,e,B)=>{const a=Math.pow(Math.abs(Math.cos(PI*B)),1.6),c=Math.pow(Math.abs(S_(PI*B)),1.6),s=S_(PI*B*.5);return con(ges([.20,.60+.13*(1-a),.50],[-.20,.60+.13*(1-c),.50],[-.25,-1,.0],[.25,-1,.0],[.85,.85],[.1,.1],[0,.03*s,.05*s,.06,0,-.06*s]),{b:.022*golpe_(B*2),...zap(B),dx:.02*s})}, // toca el tambor
    (n,e,B)=>{const s=S_(PI*B*.5),k=golpe_(B);return con(ges([.10,.80+.006*s,.47],[-.50,.72+.16*Math.max(0,s),.34],[-1,.1,-.2],[.25,.75,.6],[.85,.14],[.1,.5],[0,.05*s,.09*s,-.03,-.03*s,-.07*s]),{b:.026*k,dx:.035*s,lad:-.06*s,...(s>0?{i:[0,.03*s,0]}:{d:[0,-.03*s,0]}),pit:-.02})}, // canta con el micrófono
    (n,e,B)=>{const q=((B%4)+4)%4,l=q<2?1:-1,u=S_(PI*(q%2)/2),p=Math.pow(Math.abs(S_(PI*B/2+PI/4*0)),.6),ab=.06+.30*Math.abs(Math.cos(PI*B));return con(ges([ab+.06*l*u,.66+.10*(1-Math.abs(Math.cos(PI*B))),.42],[-ab+.06*l*u,.66+.10*(1-Math.abs(Math.cos(PI*B))),.42],[-1,.12,.05],[1,.12,.05],[.07,.07],[.3,.3],[0,-.04*l*u,.10*l*u,0,.05*l*u,-.06*l*u]),{dx:.055*l*u,b:.03*golpe_(B),lad:.07*l*u,...(l>0?{d:[.045*u,0,.01],i:[.03*u,.05*S_(PI*u),0]}:{i:[-.045*u,0,.01],d:[-.03*u,.05*S_(PI*u),0]})})}, // paso a un lado y al otro con palmas
    (n,e,B)=>{const q=((B%4)+4)%4,f=pa(cl((q-2.6)/.4,0,1))*(1-pa(cl((q-3.5)/.5,0,1))),a=PI*B,b=con(ges([.44+.09*Math.cos(a),.88+.10*S_(a),.40],[-.48,.70+.05*S_(n*3),.36],[-.75,-.2,-.5],[.3,-.2,1],[.82,.12],[.1,.7],[0,-.04,-.03,0,.05,.03]),{b:.02*golpe_(B),dx:-.02,e:1.01});mez(b,con(ges([.53,.92,.30],[-.50,.46,.24],[-.25,-.1,-1],[.3,-.3,1],[.82,.10],[.1,.8],[0,.07,.16,0,.18,-.04]),{b:.06,e:.975,dx:.045,i:[-.03,.035,-.02]}),f);return b}]; // hechizo a la ruleta con la varita
  const brinco=(w,h=.26)=>Math.abs(S_(cl(w,0,2.8)/.7*Math.PI))*h;
  const FESTEJO=[(n,w)=>{const u=.06*S_(n*11);return ges([.36,1.20+u,.08],[-.36,1.20-u,.08],[-.1,.05,1],[.15,.1,1],[.07,.18],[.55,.35],[brinco(w),0,0,0,0,0])}, // salta con los brazos arriba
    (n,w)=>ges([.24,1.24,.10],[-.46,.46,.24],[-.1,.05,1],[.3,1,.2],[.07,.1],[.55,.4],[.05*Math.abs(S_(n*6)),0,0,-.05,0,0]), // da una vuelta
    (n,w)=>{const c=Math.abs(S_(n*7.5));return ges([.33,.92+.26*c,.24],[-.27,.52-.05*c,.34],[-.9,0,.4],[1,0,0],[.97,.97],[.05,.05],[.10*c,-.03,.10,0,0,0])}, // puño al aire
    (n,w)=>{const d=.07+.12*Math.abs(S_(n*9));return ges([d,.80,.40],[-d,.80,.40],[-1,.15,.05],[1,.15,.05],[.06,.06],[.2,.2],[brinco(w,.13),0,0,-.04,0,0])}, // aplaude saltando
    (n,w)=>{const c=S_(n*7);return ges([.36+.11*c,1.16,.12],[-.36+.11*c,1.16,.12],[-.1,.05,1],[.1,.05,1],[.1,.1],[.5,.5],[.05*Math.abs(c),.11*c,0,0,0,-.08*c])}, // baila con los brazos arriba
    (n,w)=>{const c=S_(n*10);return ges([.52,.98+.05*c,.26],[-.52,.98-.05*c,.26],[-.1,.1,1],[.1,.1,1],[.06,.06],[.85,.85],[brinco(w,.12),.03*S_(n*5),0,-.05,0,0])}, // manos abiertas a los lados
    (n,w)=>{const c=.5+.5*S_(n*7.5);return ges([.29,.58+.42*c,.34],[-.29,.58+.42*c,.34],[-1,0,.1],[1,0,.1],[.96,.96],[.05,.05],[.10*c,0,0,.06*(1-c),0,0])}, // los dos puños: ¡sí!
    (n,w)=>{const c=Math.pow(Math.abs(S_(n*3.4)),.7);return ges([.055+.42*c,.72+.16*c,.40-.08*c],[-.055-.42*c,.72+.16*c,.40-.08*c],[-1,.2,.3],[1,.2,.3],[.07,.07],[.3,.3],[.05*c,0,0,-.04,0,0])}, // aplauso grande con brazos abiertos
    (n,w)=>ges([.40+.05*S_(n*9),1.18,.14],CAD,[-.1,.05,1],CP,[.07,.45],[.55,.3],[brinco(w,.2),-.03,.08*S_(n*4),0,0,.04]), // salta con un brazo arriba
    (n,w)=>{const b=ges([.105,.70,.39],[-.105,.69,.39],[-.35,.2,-1],[.35,.2,-1],[.14,.14],[.2,.2],[0,0,0,.05,0,0]),u=.05*S_(n*10);mez(b,ges([.40,1.16+u,.12],[-.40,1.16-u,.12],[-.1,.05,1],[.1,.05,1],[.07,.07],[.6,.6],[brinco(Math.max(0,w-.7),.22),0,0,-.04,0,0]),sm(w,.6,.95));return b}, // sorpresa y brazos arriba
    (n,w)=>{const c=S_(n*7);return ges([.34,.54+.05*c,.50],[-.34,.54-.05*c,.50],[-1,.2,0],[1,.2,0],[.95,.95],[.05,.05],[brinco(w,.12),.03*c,.05*c,0,0,-.05*c],[-1,-1])}, // dos pulgares arriba
    (n,w)=>{const c=.5+.5*S_(n*8);return ges([.42,.92+.20*c,.24],[-.42,.92+.20*c,.24],[.1,.75,.6],[-.1,.75,.6],[.06,.06],[.4,.4],[.07*c,0,0,-.04*c,0,0])}, // sube el techo con las palmas
    (n,w)=>{const c=.5+.5*S_(n*5);return ges([mix(.40,.44,c),mix(.36,1.14,c),mix(.40,.22,c)],[-mix(.44,.40,c),mix(1.14,.36,c),mix(.22,.40,c)],[-.3,-.2,1],[.3,-.2,1],[.7,.7],[.1,.1],[.05*Math.abs(S_(n*5)),.07*(c-.5),.16*(c-.5),0,0,-.10*(c-.5)],[1,1])}, // disco: señala arriba con un brazo y con el otro
    (n,w)=>{const c=Math.abs(S_(n*5.2)),q=S_(n*2.6);return ges([.05+.13*c+.12*q,.80,.40],[-.05-.13*c+.12*q,.80,.40],[-1,.05,.05],[1,.05,.05],[.06,.06],[.1,.1],[.035*(1-c),-.07*q,.10*q,0,.05*q,-.05*q])}, // aplaude de lado a lado
    (n,w)=>{const c=S_(n*6),d=S_(n*6-1.5);return ges([.42,1.02+.13*c,.20],[-.42,1.02+.13*d,.20],[-.1,.1,1],[.1,.1,1],[.10,.10],[.5,.5],[.04*Math.abs(c),.06*(c-d),.05*c,-.03,0,-.05*(c-d)])}, // la ola
    (n,w)=>{const c=Math.cos(n*9),d=S_(n*9);return ges([.40+.09*c,1.06+.11*d,.20],CAD,[-.4,0,1],CP,[.96,.45],[.05,.3],[brinco(w,.14),-.04,.08*c,0,0,.05])}, // remolino con el puño
    (n,w)=>{const c=.5-.5*Math.cos(n*4.2);return ges([.10+.34*c,.64+.05*c,.37+.16*c],[-.10-.34*c,.64+.05*c,.37+.16*c],[-.1,.35+.65*c,-1+1.2*c],[.1,.35+.65*c,-1+1.2*c],[.10,.10],[.4,.4],[.03*c,0,0,.05*(1-c),0,0])}, // del corazón para ti
    (n,w)=>{const c=S_(n*8.5);return ges(CADr,CAD,CPr,CP,[.45,.45],[.3,.3],[.05*Math.abs(c),.09*c,.10*c,0,0,-.08*c])}, // menea la cadera
    // --- con cuerpo entero y accesorios ---
    (n,w,B)=>{const u=(w/.78)%1,ai=w<3?S_(PI*cl((u-.22)/.62,0,1)):0,ca=w<3?golpe_(u):0;return con(ges([.46+.02*S_(n*37),mix(.66,1.14,ai)+.03*S_(n*33),mix(.38,.18,ai)],[-.46+.02*S_(n*35),mix(.66,1.14,ai)+.03*S_(n*31),mix(.38,.18,ai)],FR,FL,[.9,.9],[.1,.1],[.30*ai,0,0,-.06*ai,0,0]),{b:.075*ca,e:1+.035*ai-.045*ca,d:[.085*ai,.02*ai,0],i:[-.085*ai,.02*ai,0]})}, // pompones y salto abierto
    (n,w,B)=>{const gi=w<.95?2*PI*pa(cl((w-.12)/.72,0,1)):0,k=golpe_(B),s=S_(PI*B),b=con(ges([.20,.62,.42],[-.20,.60,.42],[0,0,-1],[0,0,-1],[.4,.4],[.3,.3]),{e:1.02,i:[.02,.06,.02]});mez(b,con(ges([.36,.70+.03*k,.54],[-.36,.70+.03*k,.54],[-1,.1,0],[1,.1,0],[.9,.9],[.1,.1],[0,.05*s,.06*s,.06*k-.05,0,-.06*s],[1,1]),{b:.024*k,dx:.03*s,pit:-.07,d:[.03,0,.03]}),sm(w,.80,1.02));b[35]=gi;return b}, // gira, le caen las gafas y queda con toda la actitud
    (n,w,B)=>{const ba=w<.34?S_(PI*cl(w/.34,0,1)):0,ai=S_(PI*cl((w-.30)/.72,0,1)),ca=w>.96?sm(w,.96,1.07)*Math.exp(-Math.max(0,w-1.07)*6):0,k=golpe_(B),b=con(ges([.50,mix(.40,1.10,ai),mix(.10,.16,ai)],[-.50,mix(.40,1.10,ai),mix(.10,.16,ai)],FR,FL,[.07,.07],[.8,.8],[.50*ai,0,0,-.10*ai+.08*ba,0,0]),{b:.10*ba+.09*ca,e:1+.05*ai-.05*ba-.06*ca,d:[.10*ai+.03*sm(w,.7,1.1),.03*ai,0],i:[-.10*ai-.03*sm(w,.7,1.1),.03*ai,0]});mez(b,con(ges([.34,1.14+.06*k,.26],[-.34,.50+.04*k,.36],[-.9,0,.4],[1,0,0],[.96,.96],[.05,.05],[.03*(1-k),-.04,.08,-.05,0,.04]),{b:.03*k,d:[.03,0,0],i:[-.03,0,0]}),sm(w,1.15,1.45));return b}, // salto de estrella, cae y celebra
    (n,w,B)=>{const s=S_(PI*B),k=golpe_(B*2),q=sm(w,1.7,2.0);const b=con(ges([.50,.80+.10*s,.28],[-.50,.80-.10*s,.28],[-.1,.6,.8],[.1,.6,.8],[.10,.10],[.5,.5],[0,.05*s,.10*s,0,0,-.06*s]),{b:.02*k,lad:-.10*s,...zap(B*2),dx:.03*s,gy:.25*S_(PI*B*.5)});mez(b,con(ges([.44,1.16,.26],CAD,[-.9,-.2,-.2],CP,[.35,.45],[.3,.3],[0,-.05,.05,.07*S_(n*4),0,.10]),{b:.03,i:[-.02,.03,0],dx:-.02}),q);return b}, // baila con sombrero y saluda con él
    (n,w,B)=>{const q=(w/.95)%2,f0=q%1,l0=q<1,be=[.10,.84,.47],ti=[.44,.88,.62],re=[.30,.56,.42],lado=(l,f)=>{const u=sm(f,.10,.30),v=sm(f,.38,.62),x=be.map((a,i)=>mix(mix(re[i],a,u),ti[i],v)),H=l?ges(x,CAD,[-.1,mix(.1,.95,v),mix(-1,.35,v)],CP,[.10,.45],[.3,.3],[0,-.04,.06*v,.05*u-.07*v,.08*v,.05]):ges(CADr,[-x[0],x[1],x[2]],CPr,[.1,mix(.1,.95,v),mix(-1,.35,v)],[.45,.10],[.3,.3],[0,.04,-.06*v,.05*u-.07*v,-.08*v,-.05]);return con(H,{b:.03*u*(1-v)+.012,e:1+.015*v,dx:(l?-.02:.02),pit:.08*v,...(l?{d:[0,.02*v,0]}:{i:[0,.02*v,0]})})};if(w<.95)return lado(1,f0);const H=lado(!l0,1);mez(H,lado(l0,f0),sm(f0,0,.34));return H}, // besos con corazones a un lado y al otro
    (n,w,B)=>{const c=Math.cos(2*PI*B),s=S_(PI*B*.5);return con(ges([.46+.03*s,.82+.10*c,.44],[-.46+.03*s,.82-.10*c,.44],[-1,-.1,-.1],[1,-.1,-.1],[.9,.9],[.1,.1],[.05*Math.abs(S_(PI*B)),.05*s,.08*s,-.03,0,-.05*s]),{b:.03*golpe_(B),lad:-.10*s,gy:.45*S_(PI*B*.5),d:[0,.05*Math.max(0,S_(PI*B)),0],i:[0,.05*Math.max(0,-S_(PI*B)),0]})}]; // fiesta de maracas
  // qué accesorio lleva cada movimiento
  const ACS={2:'besos',18:'corazon',19:'varita',20:'megafono'},ACE={11:'tambor',18:'maraca',19:'pompon',20:'tambor',21:'mic',23:'varita'},ACF={18:'pompon',19:'gafas',21:'sombrero',22:'besos',23:'maraca'};
  // el golpe de la música en cada instante: sigue la canción que suena
  const ritmo=t=>{const f=(L,s)=>{const n=L.length;if(s<=L[0])return(s-L[0])/(L[1]-L[0]);if(s>=L[n-1])return n-1+(s-L[n-1])/(L[n-1]-L[n-2]);let a=0,b=n-1;while(b-a>1){const m=a+b>>1;L[m]<=s?a=m:b=m}return a+(s-L[a])/(L[b]-L[a])},q=song;if(!q?.s.B)return t*2.1;return q.m?.B&&t>TW+.1?f(q.m.B,t-TW-.1+q.m.h0):f(q.s.B,t-T0+q.s.h0)};
  // remate: cómo presenta el premio al final
  const CIERRE=[n=>PRESENTA,
    n=>ges([.35,.52+.01*S_(n*4),.52],CAD,[-1,.2,0],CP,[.95,.45],[.05,.3],[0,0,0,.03,0,.04],[-1,0]), // pulgar arriba
    n=>ges([.60,.44+.01*S_(n*3),.44],CAD,[-.3,-.9,.1],CP,[.6,.45],[.1,.3],[0,-.02,.06,.03,0,0],[1,0]), // lo señala
    n=>ges([.62,.56+.01*S_(n*3),.36],[-.20,.50+.01*S_(n*3),.50],[-.2,1,.3],[.2,1,.2],[.10,.10],[.5,.5],[0,-.03,.07,0,0,-.03]), // las dos manos
    n=>ges([.62,.58,.34],[-.47-.05*S_(n*6.5),.91,.30],[-.2,1,.35],FL,[.12,.07],[.55,.55],[0,-.02,.04,0,0,-.05]), // muestra el premio y dice chao con la otra
    (n,t,B)=>{const b=PRESENTA.slice(),k=.5+.5*S_(n*1.5);mez(b,ges([.13,.60,.36],LADO,[0,0,-1],MU,[.10,.30],[.35,.35],[0,0,0,.06,0,.04]),pa(cl(k*2-.5,0,1)));return b}, // del corazón al premio
    (n,t,B)=>{const c=Math.pow(Math.abs(S_(PI*B)),.7);return ges([.07+.14*c,.66,.44],[-.07-.14*c,.66,.44],[-1,.12,.05],[1,.12,.05],[.06,.06],[.2,.2],[0,0,0,0,0,.05*S_(PI*B*.5)])}]; // aplaude al ritmo
  // reacciones de la cara: [sonrisa, cejas, aa, ee, ih, oh, ou, aprieta, párpado, cabeza x, y, z, mira al cliente]
  const REAC=[n=>[0,0,0,0,0,0,0,0,0,0,0,0,0],
    n=>[-.55,.25,0,.05,0,0,0,.55,0,.02,.05*S_(n*5),0,0], // nervios: aprieta los labios
    n=>[-.55,.50,.06,0,0,.60,.10,0,-.05,-.03,0,0,0], // asombro
    n=>[-.30,-.30,0,0,.05,0,0,.18,.24,.07,0,.03*S_(n*1.5),0], // concentrada
    n=>[.05,.25,.16,.42,0,0,0,0,.08,0,0,.05*S_(n*4),0], // sonrisa grande de emoción
    n=>[-.55,.30,0,0,0,.08,.62,0,0,-.02,0,.07*S_(n*2.4),0], // ¡uuuh!
    n=>[.05,.15,0,.12,0,0,0,0,.05,0,-.22,.05,1]], // mira al cliente con complicidad
   GOZO=[(n,w)=>[0,0,0,0,0,0,0,0,0,0,0,0,0],
    (n,w)=>[.05,.05,.16+.16*Math.abs(S_(n*9)),.10,0,0,0,0,.26,-.05,0,.03*S_(n*9),0], // risa
    (n,w)=>{const k=1-sm(w,.75,1.15);return[-.6*k,.55*k,.05*k,-.4*k,0,.75*k,.05*k,0,-.05*k,-.05*k,0,0,0]}, // sorpresa y luego sonríe
    (n,w)=>{const k=sm(w,.3,.5)*(1-sm(w,1.3,1.5));return[.08,.1,.05,.05,0,0,0,0,.72*k,-.06*k,0,.05*S_(n*4),0]}, // cierra los ojos de felicidad
    (n,w)=>[0,.1,.05,.05,0,0,0,0,0,.07*S_(n*9),0,0,1], // dice que sí con la cabeza
    (n,w)=>[.05,.1,.04,.05,0,0,0,0,.1,0,.08*S_(n*4),.10*S_(n*4),0], // cabeza de lado a lado
    (n,w)=>[.05,.2,.26,.34,0,0,0,0,.06,-.07,0,0,0]]; // grita de alegría
  // ---------- Variedad ----------
  let ULT={};try{ULT=JSON.parse(localStorage.getItem('ruleta-ultima'))||{}}catch{}
  const varia=()=>{const o={};for(const k in VARIA){const n=VARIA[k];let i=Math.floor(rnd()*n);if(i===ULT[k])i=(i+1+Math.floor(rnd()*(n-1)))%n;o[k]=i}
    // los movimientos con accesorios y cuerpo entero salen la mitad de las veces, y ahí la cámara abre para que se vean
    for(const k of['saludo','espera','festejo'])if(rnd()<.35)o[k]=18+Math.floor(rnd()*6);if(ULT.saludo===o.saludo)o.saludo=(o.saludo+1)%24;if(ULT.espera===o.espera)o.espera=(o.espera+1)%24;if(ULT.festejo===o.festejo)o.festejo=(o.festejo+1)%24;if(o.espera===19&&o.festejo===18||o.espera===18&&o.festejo===23)o.festejo=20;
    const ab=k=>VARIA[k]-3+Math.floor(rnd()*3);if(o.saludo>=18)o.saluda=ab('saluda');if(o.espera>=18){o.emocion=ab('emocion');o.nervio=ab('nervio')}if(o.festejo>=18){o.fiesta=ab('fiesta');o.final=rnd()<.5?1:4}
    // al final ella usa el premio tres de cada cuatro veces; no cuando ya quedó con gafas o sombrero
    o.usa=o.festejo!==19&&o.festejo!==21&&rnd()<.75?1:0;ULT=o;try{localStorage.setItem('ruleta-ultima',JSON.stringify(o))}catch{}return o};
  // ---------- Labios ----------
  // Cada letra tiene su forma de boca: [abre, estira, redondea]. Se reparten sobre la parte sonora de la voz.
  const BOCA={a:[.92,.25,0],e:[.55,.55,0],i:[.28,.85,0],o:[.60,0,.85],u:[.28,0,1],m:[0,.1,0],b:[0,.1,0],p:[0,.1,0],f:[.10,.3,0],v:[.04,.2,0],s:[.16,.5,0],z:[.16,.5,0],c:[.22,.3,0],t:[.20,.35,0],d:[.24,.3,0],n:[.22,.3,0],'ñ':[.22,.5,0],l:[.32,.3,0],r:[.28,.25,0],j:[.36,.2,0],g:[.32,.15,.1],k:[.30,.2,0],q:[.3,.2,0],x:[.24,.4,0],y:[.22,.6,0],w:[.24,0,.9]};
  const TX={_hola:'hola',_gracias:'gracias por tu pedido, vamos a girar la ruleta',_gira:'gira, gira, gira, que sera',_felic:'felicitaciones',_fin:'gracias por preferir droguerias los andes','_p-muestras':'te ganaste unas muestras','_p-lapicero':'te ganaste un lapicero','_p-obsequio':'te ganaste un obsequio sorpresa','_p-termo':'te ganaste un termo','_p-cartuchera':'te ganaste una cartuchera','_p-gorra':'te ganaste una gorra de electrolit','_p-subrayador':'te ganaste un subrayador de sandeis','_p-limpiagafas':'te ganaste un limpiagafas de sigfrid','_p-caramanola':'te ganaste una caramañola','_p-alcancia':'te ganaste una alcancia','_p-alcancia2':'te ganaste una alcancia grande','_p-mug':'te ganaste un mug','_p-neceser':'te ganaste un neceser','_p-paraguas':'te ganaste un paraguas','_p-domicilio':'tu domicilio te sale gratis','_p-mayor':'el premio mayor es tuyo'};
  const EQ={a:'a',e:'e',i:'i',o:'o',u:'u',m:'m',b:'m',p:'m',v:'m',f:'f',s:'s',z:'s',c:'s',j:'k',g:'k',k:'k',q:'k',y:'c',w:'u'};
  function labios(k,env){const L=[],s=(TX[k]||(k.endsWith('2')?'felicitaciones ':'hola ')+k.slice(0,-1)).replace(/g([ei])/g,'j$1').replace(/([qg])u(?=[ei])/g,'$1').replace(/ch|ll/g,'y').replace(/rr/g,'r').replace(/h/g,'');
    // las comas son pausas: cada trozo del texto cae en su trozo sonoro si el audio las tiene
    const on=env.map((v,i)=>Math.max(v,env[i-1]||0,env[i+1]||0)>.06),Z=[];let a=-1,c=0;for(let i=0;i<=on.length;i++){if(on[i]){if(a<0)a=i;c=0}else if(a>=0&&(++c>5||i===on.length)){Z.push([a,i-c+1]);a=-1;c=0}}
    const tr=s.split(',').map(x=>[...x].filter(q=>BOCA[q])),peso=q=>'aeiou'.includes(q)?1.55:.8,K=[],reparte=(l,zs)=>{const tot=zs.reduce((n,z)=>n+z[1]-z[0],0),sum=l.reduce((n,q)=>n+peso(q),0);let w=0;for(const q of l){let m=(w+peso(q)/2)/sum*tot;w+=peso(q);for(const z of zs){const d=z[1]-z[0];if(m<=d){{const c=(z[0]+m)*2,e=peso(q)/sum*tot;K.push([EQ[q]||'t',c-e,c+e])};break}m-=d}}};
    if(!Z.length)return K;if(tr.length>1&&Z.length>=tr.length){ // corta en los silencios más largos
      const h=Z.slice(1).map((z,i)=>[z[0]-Z[i][1],i+1]).sort((x,y)=>y[0]-x[0]).slice(0,tr.length-1).map(x=>x[1]).sort((x,y)=>x-y);let q=0;tr.forEach((l,i)=>{const f=h[i]??Z.length;reparte(l,Z.slice(q,f));q=f})}else reparte(tr.flat(),Z);return K}
  // Forma de los labios por sonido: [aa, ee, ih, oh, ou, aprieta, mandíbula, efe (labio bajo los dientes), lengua arriba]
  const LB={a:[1.0,.10,0,0,0,0,.35,0,0],e:[.16,.95,.10,0,0,0,.15,0,.05],i:[0,.18,1.0,0,0,0,0,0,.12],o:[.06,0,0,1.05,.12,0,.15,0,0],u:[0,0,0,.12,1.05,0,0,0,0],m:[0,0,0,0,.06,1.0,0,0,0],f:[0,0,.10,0,0,0,0,1.0,0],t:[.10,.22,.36,0,0,0,.05,0,1.0],s:[0,.12,.80,0,0,0,0,0,.35],c:[.04,.06,.16,.18,.55,0,.05,0,.45],k:[.40,.18,.10,0,0,0,.20,0,0]};
  const F13=new Array(13).fill(0),bk=[0,0,0,0,0],F3=new Array(9).fill(0);function forma(t){F3.fill(0);const s=SEG.find(s=>t>=s.at-.08&&t<s.at+s.d+.10);if(!s||!s.K)return F3;const x=(t-s.at+.02)*100,R_=5;let ci=0,cf=0;
    for(const[q,a,b]of s.K){if(b<x-R_||a>x+R_)continue;const f=u=>{u=cl(u/R_,-1,1);return .5+.5*(u+Math.sin(Math.PI*u)/Math.PI)},w=f(b-x)-f(a-x),L=LB[q];for(let i=0;i<9;i++)F3[i]+=w*L[i];
      if(q==='m'||q==='f'){const c=(a+b)/2,h=Math.max(1.4,(b-a)/2-1.4),k=cl(1-(Math.abs(x-c)-h)/2.6,0,1);if(q==='m')ci=Math.max(ci,k);else cf=Math.max(cf,k)}} // en m, b, p los labios sí se cierran; en f, v el labio toca los dientes
    // la voz fuerte abre más la boca
    const E=s.env,j=Math.max(0,Math.floor(x/2)),so=Math.max(E[j]||0,E[j-1]||0,E[j+1]||0),v=.72+.42*Math.min(1,so*1.35);for(const i of[0,1,2,3,4,6])F3[i]*=v*(1-ci)*(1-.85*cf);F3[8]*=1-ci;F3[5]=ci;F3[7]=Math.max(F3[7]*.5,cf)*(1-ci);return F3}
  const speaking=t=>SEG.some(s=>t>=s.at&&t<s.at+s.d),mouth=t=>{const s=SEG.find(s=>t>=s.at&&t<s.at+s.d);if(!s)return 0;const x=(t-s.at)*50,i=Math.floor(x);return mix(s.env[i]||0,s.env[i+1]||0,x-i)};
  // ---------- Ella usa el premio ----------
  // g: postura · p: lugar del premio · en: 'd','i' mano derecha o izquierda de la pantalla, 't' tronco, 'c' cabeza · r: giro · s: tamaño
  const CIL=(y,x=.40,z=.46)=>ges([x,y,z],CAD,[-1,.05,-.1],CP,[.55,.45],[.35,.3],[0,-.02,.03,0,.05,.04]),DOS=(x,y,z,a,f=0)=>ges([x+a,y,z],[x-a,y,z],[-1,.15,0],[1,.15,0],[.14,.14],[.35,.35],[0,0,f,.05,f,0]),ANCHO=['poncho','paraguas'];
  const traga=(tam,lado,sube,inc)=>(u,n,B)=>{const a=sm(u,.85,1.15)*(1-sm(u,1.75,2.0)),f=sm(u,2.0,2.35),s=.008*S_(n*3),g=CIL(.72+s,.40,.46);mez(g,con(ges([.20,sube,.64],CAD,[-1,.0,-.25],CP,[.55,.45],[.35,.3],[0,0,.03,-.16,.05,0]),{e:1.01}),a);mez(g,con(ges([.50,.88+.02*golpe_(B),.40],CAD,[-1,.05,-.1],CP,[.55,.45],[.35,.3],[0,-.05,.05,-.02,.08,.09]),{b:.02*golpe_(B),dx:-.02}),f);return{g,en:'d',p:[mix(lado,-.21,a),mix(.05,.06,a),mix(.03,.09,a)],r:[-inc*a,mix(0,.10,a),-.05],s:tam,cierra:sm(u,1.0,1.15)*(1-sm(u,1.85,2.0))}};
  const pinta=(C_,tr_,tam,r,o)=>(u,n,B)=>{const k=cl((u-.72)/1.35,0,1),q=C_(k),f=sm(u,2.15,2.5),v=V(0,o,0).applyEuler(new T.Euler(...r)),h=V(0,o*.42,0).applyEuler(new T.Euler(...r)),g=ges([q.x+h.x+.03,q.y+h.y,q.z+h.z-.04],CAD,[-.9,-.1,-.4],CP,[.75,.45],[.15,.3],[0,-.02,.04,.03,.10,.05]);mez(g,con(ges([.58,.48,.42],[-.52,.66+.03*golpe_(B),.38],[-.7,.2,-.4],[.25,.9,.4],[.75,.10],[.15,.5],[0,0,0,0,.10,-.06]),{b:.02*golpe_(B)}),f);const c=V(q.x+v.x,q.y+v.y,q.z+v.z).lerp(V(.60,.56,.52),f);return{g,en:'t',p:[c.x,c.y,c.z],r,s:tam,recto:1,trazo:[tr_,k*(u>.72?1:0)]}};
  const mete=(tam,y,top)=>(u,n,B)=>{const d=.5+.5*Math.cos((u-.85)/.36*2*PI),a=sm(u,.5,.8)*(1-sm(u,2.25,2.5)),f=1-a,sh=f*.03*S_(n*16)*sm(u,2.3,2.5),g=ges([.30,.52,.48],[-.27,.50,.46],[-1,.1,0],[1,.1,0],[.16,.16],[.35,.35],[0,0,0,.05,0,0]);mez(g,ges([.42,.98+.05*d,.62],[-.27,.50,.46],[-.6,-.7,0],[1,.1,0],[.42,.16],[.2,.35],[0,.02,0,.12,.03,-.04]),a);return{g,en:'t',p:[0,y+sh,.56],r:[.04,.12*S_(n*1.7),sh],s:tam,moneda:[u-.85,0,1.0,top]}};
  const USO={
    termo:traga(.50,-.11,.98,1.9),termo2:traga(.48,-.11,.98,1.9),mug:traga(.44,-.19,.96,.95),
    lapicero:pinta(u=>AC.CC(u),'corazon',.55,[-.45,0,-.42],.42),
    subrayador:pinta(u=>{const k=Math.min(2,Math.floor(u*3)),q=u*3-k,p=AC.RY(k,Math.min(1,q/.72));return k<2&&q>.72?p.lerp(AC.RY(k+1,0),pa((q-.72)/.28)):p},'rayas',.40,[-.35,0,-.35],.24),
    alcancia:mete(.52,.50,.77),alcancia2:mete(.48,.46,.79),
    paraguas:(u,n,B)=>{const ab=back(cl((u-.45)/.6,0,1)),g=con(ges([.42,.96,.34],[-.50,.76+.02*S_(n*3),.40],[-1,0,-.1],[0,1,.1],[.85,.12],[.1,.5],[0,.02,0,-.06,-.04,.05]),{b:.022*golpe_(B),dx:.03*S_(PI*B)});return{g,en:'d',p:[-.17,.88,-.10],r:[0,n*.5,.17],or:'ZXY',s:1.25*mix(.5,1,ab),recto:1,lluvia:sm(u,.9,1.5),rmin:1.05}},
    poncho:(u,n,B)=>{const gi=u<1.95?2*PI*pa(cl((u-.95)/.95,0,1)):0,k=sm(u,1.0,1.75),ab=sm(u,.78,1.0),f=sm(u,1.9,2.25),g=DOS(0,.66,.50,.17);mez(g,con(ges([.46,.44,.20],[-.46,.44,.20],[-.4,.1,-1],[.4,.1,-1],[.2,.2],[.4,.4]),{b:.03}),sm(u,.85,1.1));mez(g,con(ges([.52+.02*S_(PI*B),.50+.05*golpe_(B),.24],[-.52+.02*S_(PI*B),.50+.05*golpe_(B),.24],[-.2,.9,.4],[.2,.9,.4],[.12,.12],[.5,.5],[0,.04*S_(PI*B),.08*S_(PI*B),-.02,0,.05*S_(PI*B)]),{b:.022*golpe_(B),dx:.03*S_(PI*B),...zap(B)}),f);g[35]=gi;return{g,en:'t',p:[0,.70-.10*ab,.56],r:[0,0,0],s:.52*(1-sm(u,1.05,1.45)),abre:ab,capa:k,lluvia:sm(u,1.5,2.1),rmin:.75}},
    gorra:(u,n,B)=>{const c=sm(u,.72,1.15),f=sm(u,1.55,1.9),g=ges([.46,1.10,.34],[-.46,1.10,.34],[-1,.1,0],[1,.1,0],[.16,.16],[.35,.35],[0,0,0,.06,0,0]);mez(g,con(ges([.46,.82+.03*golpe_(B),.46],[-.46,.82+.03*golpe_(B),.46],[-1,.1,0],[1,.1,0],[.96,.96],[.05,.05],[0,.03*S_(PI*B),.05*S_(PI*B),-.02,0,.08*S_(PI*B*.5)],[1,1]),{dx:-.03,b:.022*golpe_(B),i:[-.02,.02,0]}),f);return{g,en:'c',p:[0,mix(.95,.392,c)-.03*Math.exp(-Math.max(0,u-1.15)*8)*(u>1.15?1:0),.055],r:[-.15,0,0],s:.70,sy:.76}},
    limpiagafas:(u,n,B)=>{const a=sm(u,.7,.95)*(1-sm(u,1.75,2.0)),f=sm(u,1.9,2.25),w=n*11,g=ges([.30,.80,.50],[-.42,.62,.42],[-1,.05,-.1],[1,0,0],[.55,.16],[.35,.3]);mez(g,ges([.42,.80,.46],[-.13+.05*Math.cos(w),1.14+.045*S_(w),.80],[-1,.05,-.1],[.15,.1,-1],[.55,.20],[.35,.25],[0,.02,0,.04,-.05,.03*S_(w*.5)]),a);mez(g,con(ges([.50,.84+.02*golpe_(B),.42],[-.36,.96,.52],[-1,.05,-.1],[.6,.2,-.5],[.55,.5],[.35,.2],[0,0,0,-.05,.06,-.06]),{b:.02*golpe_(B)}),f);return{g,en:'d',p:[-.10,.06,.03],r:[0,.15,-.1],s:.42,recto:2,gafas:sm(u,.25,.55)}},
    cartuchera:(u,n,B)=>{const a=sm(u,1.05,1.4),s=S_(PI*B*.5),g=con(DOS(0,.66+.03*S_(n*14)*(1-a),.54,.33),{b:.015*golpe_(B)});mez(g,con(ges([.17,.62,.50],[-.17,.54,.52],[-.1,0,-1],[.1,0,-1],[.15,.15],[.3,.3],[0,.06*s,.08*s,.10,0,.14*s]),{dx:.03*s,b:.01}),a);return{g,en:'t',p:[0,mix(.68,.58,a)+.03*S_(n*14)*(1-a),mix(.60,.43,a)],r:[.05,.10*s,.06*s],s:mix(.50,.44,a),cierra:sm(u,1.3,1.5)*(1-sm(u,1.9,2.1))}},
    muestras:(u,n,B)=>{const a=sm(u,.8,1.1)*(1-sm(u,2.9,3.2)),w=n*7,g=ges([.34,.60,.46],[-.46,.80,.44],[-1,.1,0],[.3,0,1],[.16,.55],[.3,.25],[0,0,0,0,0,-.03]);mez(g,con(ges([.40+.02*Math.cos(w),1.02+.035*S_(w),.52],[-.46,.80,.44],[-1,.1,-.3],[.3,0,1],[.12,.55],[.25,.25],[0,0,.03,.02,.05,.10]),{b:.012}),a);return{g,en:'i',p:[.0,.17,.05],r:[0,.10+.15*S_(n*2),.05],s:.46,cierra:sm(u,1.1,1.3)*(1-sm(u,1.85,2.0))*.8}},
    obsequio:(u,n,B)=>{const a=sm(u,.6,.85)*(1-sm(u,1.75,2.0)),q=S_(n*26)*.035*a,g=DOS(.04*a,.66+q,.52,.29);mez(g,DOS(.16,.78+q,.56,.27,-.05),a);g[19]=-.02;g[21]=-.20*a;g[20]=.16*a;const e=sm(u,2.9,3.3);mez(g,con(DOS(0,.72+.05*golpe_(B),.56,.29),{b:.025*golpe_(B)}),e);return{g,en:'t',p:[mix(.20*a,0,e),mix(.66+.12*a+q,.74+.05*golpe_(B),e),.60],r:[.06,.12*S_(n*1.6),.10*S_(n*22)*a],s:.50}},
    domicilio:(u,n,B)=>{const w=(u-.7)*2.7,k=sm(u,.6,.9),x=.24*S_(w)*k,y=.60+.09*Math.cos(w*2)*k,g=con(ges([x+.10,y-.13,.58],CAD,[-.2,1,0],CP,[.14,.45],[.5,.3],[0,-.10*S_(w)*k,.18*S_(w)*k,.05,.20*S_(w)*k,-.06*S_(w)*k]),{dx:.05*S_(w)*k,b:.015});return{g,en:'t',p:[x+.05,y+.12,.64],r:[.10,-.35+.5*Math.cos(w)*k,-.16*S_(w*2)*k+.02*S_(n*40)],s:.42}},
    mayor:(u,n,B)=>{const a=sm(u,1.0,1.3)*(1-sm(u,1.75,2.05)),f=sm(u,2.0,2.35),k=golpe_(B),g=DOS(0,.60,.52,.20);mez(g,ges([.50,.84,.52],[.14,.72,.60],[-1,.1,0],[1,.1,0],[.25,.25],[.3,.3],[0,-.02,.05,.03,.26,.10]),a);mez(g,con(ges([.50,1.02+.05*k,.36],[-.46,1.10+.06*k,.22],[-1,.1,-.1],[1,0,0],[.6,.96],[.2,.05],[.05*(1-k),-.04,.06,-.06,.04,.05]),{b:.035*k,d:[.03,0,0],i:[-.03,0,0]}),f);const p=V(0,.76,.56).lerp(V(.38,.98,.66),a).lerp(V(.44,1.28+.05*k,.40),f);return{g,en:'t',p:[p.x,p.y,p.z],r:[.05,-.25*a,-.12*f],s:.58,corazones:u-1.5,cierra:sm(u,1.3,1.45)*(1-sm(u,1.8,1.95))}}};
  const AP=V(),AQ=new T.Quaternion,AE=new T.Euler,AS=V(),BQ=new T.Quaternion;
  function toma_premio(now,u,d){const B=G.B,k=pa(cl(u/.72,0,1)),o=PZ[run.win.id];AC.tr.updateWorldMatrix(true,false);
    if(d.en==='c'){B.head.updateWorldMatrix(true,false);B.head.localToWorld(AP.set(...d.p));B.head.getWorldQuaternion(AQ);B.head.getWorldScale(AS)}else{if(d.en==='t')AP.set(...d.p);else{B['hand_'+(d.en==='d'?'l':'r')].getWorldPosition(AP);AC.tr.worldToLocal(AP);AP.add(AS.set(...d.p))}AC.tr.localToWorld(AP);AC.tr.getWorldQuaternion(AQ);AC.tr.getWorldScale(AS)}
    AQ.multiply(BQ.setFromEuler(AE.set(...d.r,d.or||'XYZ')));const ni=d.recto===2?o.children[0].children[0]:d.recto?o.children[0]:null;if(ni)AQ.multiply(BQ.copy(ni.quaternion).invert());
    const s=Math.max(.001,d.s*AS.y);hold.position.lerp(AP,k);hold.position.y+=.55*Math.sin(Math.PI*k)*(1-k*.3);hold.position.z+=.45*Math.sin(Math.PI*k);hold.quaternion.slerp(AQ,k);const s0=hold.scale.x;hold.scale.set(mix(s0,s,k),mix(s0,d.sy?d.sy*AS.y*.74:s,k),mix(s0,s,k));if(d.s<.02&&k>=1)o.visible=false}
  const KS={},OR=V(),OD=V(),OI=V();
  function accesorio(now,t,on,wt,va){for(const k in KS)KS[k]=0;const s=on?ACS[va.saludo]:0,e=on?ACE[va.espera]:0,f=on?ACF[va.festejo]:0,A=AC.A,mas=(k,v)=>{KS[k]=Math.max(KS[k]||0,v)},tr=t-T0;
    const vs=s?sm(t,.30,.60)*(1-sm(t,T0-1.45,T0-1.15)):0,ve=e?sm(tr,1.0,1.35)*(1-(e===f?0:sm(t,TW-.10,TW+.08))):0,vf=f?sm(wt,f==='gafas'?.50:f===e?-1:.04,f==='gafas'?.80:f===e?-.9:.30)*(f==='gafas'||f==='sombrero'?1:1-sm(wt,2.75,3.0)):0;
    if(s==='corazon'){const u=cl((t-2.62)/1.5,0,1);mas('corazon',sm(t,.35,.75)*(1-sm(u,.72,1)));A.corazon[0].position.set(.02+.25*u*u,.64+.03*Math.sin(now*3)+.10*u+.35*u*u,.52+2.1*u*u);A.corazon[0].rotation.set(0,.12*Math.sin(now*2)+u*6.283*sm(u,0,1),0)}else if(s&&s!=='besos')mas(s,vs);
    if(e==='tambor'){mas('tambor',ve*(t>=TW+.08?0:1));mas('baqueta',ve*(t>=TW+.08?0:1))}else if(e)mas(e,wt>0&&e===f?0:ve);if(f&&f!=='besos'&&wt>-.1)mas(f,f===e?1-sm(wt,2.75,3.0):vf);
    AC.sigue();
    const uu=wt>0&&va._u?t-va._u:-1,d=uu>0?USO[run.win.id](uu,now,ritmo(t)):null;AC.impermeable(d?.capa||0,now);AC.lluvia(now,d?.lluvia||0,d?.rmin||1);AC.monedas(...(d?.moneda?[d.moneda[0],d.moneda[1],d.moneda[2],d.moneda[3],.56]:[-1]));AC.trazo(...(d?.trazo||['',0]));if(d?.gafas)mas('gafas',d.gafas);AC.claras(!!d?.gafas);
    {const q=PZ.poncho.userData,a=d?.abre||0,x=uu>0?sm(uu,0,.45):0;q.mini.scale.setScalar(Math.max(.001,.88*(1-x)));q.bola.position.set(.26*(1-x),-.26*(1-x),.16*(1-x));q.tapa.rotation.x=-1.9*a;q.tapa.position.set(0,.16*a,-.30*a)}
    if(KS.megafono>.01){const g=A.megafono[0];G.B.hand_l.getWorldPosition(OR);AC.tr.updateWorldMatrix(true,false);AC.tr.worldToLocal(OR);g.position.set(OR.x-.05,OR.y+.13,OR.z+.02);g.rotation.set(-.12+.03*Math.sin(now*7),.82,0)}
    if(KS.gafas>.01&&d?.gafas){A.gafas[0].position.y=.118;A.gafas[0].rotation.z=0}else if(KS.gafas>.01&&wt>0){const c=cl((wt-.50)/.32,0,1);A.gafas[0].position.y=.118+.55*(1-c)**2+.02*Math.exp(-Math.max(0,wt-.82)*9)*Math.cos((wt-.82)*30);A.gafas[0].rotation.z=.5*(1-c)}
    AC.pon(KS);
    // corazones
    const be=f==='besos'&&wt>0,bs=s==='besos'&&t>.75&&t<4.2;if(be||bs){OD.set(.52,.72,.60);OI.set(-.52,.72,.60);G.torso.localToWorld(OD);G.torso.localToWorld(OI)}
    if(d?.corazones>0){OD.set(.40,.95,.62);G.torso.localToWorld(OD);AC.corazones(d.corazones,.9,()=>[OD,1])}else AC.corazones(be?wt-.35:bs?t-.75:-1,be?2.0:.9,be?e0=>((e0+.35)/.95)%2<1?[OD,1]:[OI,-1]:bs?()=>[OD,1]:null);
    // polvo mágico
    G.g.updateWorldMatrix(true,true);const mg=e==='varita'?ve*(wt>0?0:1):s==='varita'?sm(t,2.40,2.60)*(1-sm(t,T0-1.9,T0-1.4)):0;AC.magia(now,mg,v2.set(WC.x-.1,WC.y+.1,.35))}
  function frame(now){
    const t=run?now-run.t0:-1,on=!!run,wt=on?t-TW:-1,va=on&&run.va||{};
    // giro
    const u=on?cl((t-T0)/DUR,0,1):0,ang=on?run.a0+run.tot*prog(u):base;wheel.rotation.z=ang;
    const vel=on&&u>0&&u<1?(prog(u)-prog(u-.004))*run.tot/.004/DUR:0;hubF.rotation.z=0;
    const sl=slice(90+ang*180/Math.PI);if(sl!==lastS){if(on&&u>0&&u<1){kick=now;if(!busy)tick(vel)}lastS=sl}
    const kd=now-kick;ptr.rotation.z=on&&u>0&&vel>9?-.16+.07*Math.sin(now*50):-.34*Math.exp(-kd*13)*Math.cos(kd*34);
    bulbs.forEach((b,i)=>{const s=wt>0?(va.luces===1?.5+.5*Math.sin(now*14):va.luces===2?(Math.floor(now*16)-i)%6<3:(Math.floor(now*7)+i)%2):on?(va.luces===1?(Math.floor(now*6)+i)%2:va.luces===2?(Math.floor(now*14)+i)%7<2:(Math.floor(now*10)-i)%4===0):.5+.5*Math.sin(now*2.2+i*1.6);b.emissiveIntensity=1.2+5*s});barrido.value=Math.min(.42,vel/42);
    const toma=plano(now,t,T0,TW,END,on,va),pl=toma.plano;
    // chica
    const ex=on?sm(t,T0+.9,T0+DUR)*(wt<0?1:0):0,w=wt>0?sm(wt,0,.48):0,reach=on?sm(t,T0-.95,T0-.25):0,rel=on?sm(t,T0+.62,T0+1.30):0,q=on?rel*(1-w):0,fi=wt>0?sm(wt,2.65,3.30):0;
    // cada giro usa un saludo, una espera y un festejo distintos
    const BT=ritmo(on?t:now),po=on?SALUDO[va.saludo||0](now,t,BT):SALUDO[0](now,0,BT);mez(po,TIRA,reach);if(on)mez(po,ESPERA[va.espera||0](now,ex,BT),rel);if(wt>0){mez(po,FESTEJO[va.festejo||0](now,wt,BT),w);mez(po,CIERRE[va.cierre||0](now,wt,BT),fi);if(fi){const q=S_(PI*BT),z=zap(BT);po[24]+=.022*q*fi;po[25]+=.018*golpe_(BT)*fi;po[17]+=.022*q*fi;po[18]+=.03*q*fi;po[21]-=.035*q*fi;po[28]+=(z.d?z.d[1]*.6:0)*fi;po[31]+=(z.i?z.i[1]*.6:0)*fi}}
    const uu=wt>0&&va._u?t-va._u:-1,us=uu>0?USO[run.win.id](uu,now,BT):null,uk=uu>0?sm(uu,0,.62):0;if(us){const x=po.slice();mez(po,us.g,uk);for(const i of[24,25,28,31])po[i]+=x[i]*.5*uk}
    // los movimientos de siempre también usan las piernas: al saltar recoge los pies y amortigua; al ladearse carga el peso en una pierna
    {const vj=(k,a,b)=>k>=18?0:1,s0=on?vj(va.saludo||0)*(1-rel)*(1-reach):1,s1=on?vj(va.espera||0)*rel*(1-w):0,s2=wt>0?vj(va.festejo||0)*w*(1-fi):0,k=s0+s1+s2;if(k>.01){const la=cl(po[17],-.12,.12),h=po[16];po[24]-=la*.30*k;po[33]+=la*.7*k;po[27+1]+=Math.max(0,la)*.35*k;po[30+1]+=Math.max(0,-la)*.35*k;
      if(s2>0){const f=FESTEJO[va.festejo||0],al=Math.max(...[-.26,-.13,0,.13,.26].map(d=>f(now+d,Math.max(.01,wt+d),BT)[16]));if(al>.03){const u=h/al,c=(1-u)**2*Math.min(1,al/.12)*s2;po[25]+=.055*c;po[26]+=(.03*u-.035*c)*s2;po[28]+=.05*u*Math.min(1,al/.15)*s2;po[31]+=.035*u*Math.min(1,al/.15)*s2}}
      po[25]+=.010*(1-Math.cos(now*2.4))*.5*k}}
    if(on){const j=Math.sin(PI*sm(t,T0-.15,T0+.75));po[25]+=.045*j;po[26]-=.02*j;po[24]+=.03*j;po[28]*=1-reach*(1-rel)} // al jalar la ruleta se impulsa con las piernas
    const ra=on?REAC[va.reaccion||0](now):F13,rb=wt>0?GOZO[va.gozo||0](now,wt):F13,pe=on&&wt<0?sm(t,T0+1.3,T0+2.0)*(1-sm(t,TW-.12,TW)):0,pf=wt>0?sm(wt,.02,.22)*(1-sm(wt,2.9,3.4)):0,X_=i=>ra[i]*pe+rb[i]*pf;
    const hop=wt>0?po[16]*(1-fi):0,vuelta=wt>0&&va.festejo===1?Math.PI*2*sm(wt,.1,1.15):0;
    G.g.position.y=.01+po[16]+PJ.alto;G.g.position.x=PJ.x-.16*Math.sin(Math.PI*cl(vuelta/6.2832,0,1));
    G.g.rotation.y=(on?mix(mix(.12,.50,reach),pl==='emocion'&&va.emocion?-.12:.38,rel)*(1-w)+.22*w:.14+.04*Math.sin(now*.9))+vuelta+po[35];{const q=G.pier;q.x=po[24];q.baja=po[25];q.est=po[26];for(let i=0;i<3;i++){q.d[i]=po[27+i];q.i[i]=po[30+i]}q.lad=po[33];q.gir=po[34]}
    G.torso.rotation.set(po[36],po[18],po[17]+(on?(-.1*reach*(1-rel)-.12*sm(t,T0,T0+.4)*(1-rel))*(1-w):.022*Math.sin(now*1.7)));G.torso.scale.y=1+.008*Math.sin(now*2.4);
    G.g.updateMatrixWorld(true);
    const gA=PJ.gA*Math.PI/180+Math.min(ang-(on?run.a0:0),.40);v1.set(WC.x+Math.cos(gA)*(RW+.02)-.012,WC.y+Math.sin(gA)*(RW+.02)-.115,.20);G.torso.worldToLocal(v1);
    const ag=reach*(1-(on?sm(t,T0+.10,T0+.62):0))*(1-w),r=V(po[0],po[1],po[2]).lerp(v1,ag).add(V(.16,.0,.34).multiplyScalar(on?(Math.sin(Math.PI*sm(t,T0+.02,T0+.72))+.75*Math.sin(Math.PI*sm(t,T0-.95,T0-.32)))*(1-w):0)),l=V(po[3],po[4],po[5]);
    {const f=(q,s)=>{const u=sm(q.y,.18,.55);return V(s*mix(.62,.55,u),mix(-.1,-1,u),mix(-1,-.34,u))};pR.copy(f(r,1)).lerp(V(.35,-.35,-.9),reach*(1-(on?sm(t,T0+.60,T0+1.15):0))*(1-w));pL.copy(f(l,-1))}
    const pz=()=>{pal.z+=Math.max(0,.75-pal.length())}; // al pasar de una palma a la contraria, gira por el frente y no de golpe
    pal.set(po[6],po[7],po[8]);pz();G.R(r,pR,pal,po[12],po[14],po[22]);pal.set(po[9],po[10],po[11]);pz();G.L(l,pL,pal,po[13],po[15],po[23]);
    const idleT=on?0:.1*Math.sin(now*.8);G.head.rotation.set(po[19]+(on?mix(0,-.13,reach)*(1-w):0),po[20]+(on?mix(0,mix(.12,.3,rel),reach)*(1-w)+.12*fi:idleT),-.05+po[21]+(wt>0?.07*Math.sin(now*5.2):.035*Math.sin(now*1.3)));
    G.tail.rotation.set(0,.12*Math.sin(now*2.1),.1*Math.sin(now*2.1+1)+(hop?-hop*1.3:0)+ex*.09*Math.sin(now*14));
    const lv=on?mouth(t):0;G.head.rotation.x+=.05*lv*Math.sin(now*9)+.13+X_(9);G.head.rotation.y+=X_(10);G.head.rotation.z+=X_(11);
    {const p=now%3.4,quieto=on&&(Math.abs(t-T0)<1||t>TW-1.2)&&wt<3.2,pes=quieto?0:Math.exp(-(((p-.09)/.052)**2)),fel=wt>0?sm(wt,0,.25)*(1-sm(wt,2.9,3.4)):0,sor=on&&wt<0?sm(t,T0+4.2,T0+5):0; // ojos y boca
    mira.copy(cam.position);if(on&&wt<0)mira.lerp(v2.set(WC.x+.9,WC.y+.1,.2),reach*(t<T0+1.7||t>T0+3.4?1:.0));else if(wt>.5&&wt<1.9)mira.lerp(hold.position,.10);else if(uu>0&&uu<2)mira.lerp(hold.position,.35*Math.sin(Math.PI*cl(uu/2,0,1)));mira.lerp(cam.position,cl(X_(12),0,1));mira.x+=.05*Math.sin(now*.9);
    const f=on?forma(t):F3,h=on?cl(SEG.reduce((m,q)=>Math.max(m,Math.min((t-q.at+.10)/.10,(q.at+q.d+.16-t)/.16)),0),0,1):0;for(let i=0;i<5;i++)bk[i]=h*f[i];bk[0]+=(1-h)*fel*.34;bk[1]+=(1-h)*.50*fel;for(let i=0;i<5;i++)bk[i]=Math.max(0,bk[i]+(1-h)*X_(2+i));const re=h?Math.min(1,f[3]+f[4]):0;G.gesto(Math.max(pes,.03,.05*fel,X_(8),us?.cierra||0),bk,mix(Math.max(0,X_(0)+mix(mix(.74,.60,sor),.80,fel)),mix(.42,.70,fel)*(1-.9*re)*(1-.55*f[5]),h),mira,.48+.40*fel+.35*sor+(h?.22*lv:0)+X_(1),h?f[5]:Math.max(0,X_(7)),h?f[6]:0,h?f[7]:0,h?f[8]:0)}
    accesorio(now,t,on,wt,va);
    // premio
    const open=wt>0?back((wt-.25)/.5):0;lid.position.set(.62*open,wt>0?Math.sin(cl((wt-.25)/.7,0,1)*Math.PI)*.75-.52*sm(wt,.55,.95):0,-.35*open);lid.rotation.z=-1.9*sm(wt,.25,.95);
    if(!on||wt<=0){lid.rotation.z=0}gb.rotation.z=on&&u>.55&&wt<0?.035*Math.sin(now*38)*u:0;gb.scale.y=1+(on&&wt<0?.02*Math.sin(now*12)*u:0);
    const pu=wt>0?back((wt-.45)/.75):0;for(const k in PZ)PZ[k].visible=pu>0&&run.win.id===k;
    hold.rotation.set(0,0,0);const ap=va.aparece||0,pv=wt>0?sm(wt,.35,1.15):0;hold.position.set(ap===2?mix(WC.x,BX.x-.3,pv):BX.x-.3*(ap===1?1:pu),(ap===1?1.62+4.2*(1-cl((wt-.4)/.45,0,1)**2)+(wt>.85?.34*Math.abs(Math.sin((wt-.85)*7))*Math.exp(-(wt-.85)*3.6):0):ap===2?mix(WC.y,1.62,pv)+.9*Math.sin(pv*Math.PI):mix(.6,1.62,pu))+.05*Math.sin(now*2.2)*sm(wt,1.2,1.8),ap===2?mix(WC.z+.5,BX.z+.25,pv)+1.1*Math.sin(pv*Math.PI):BX.z+.25*(ap===1?1:pu));hold.scale.setScalar(Math.max(.001,.92*(ap===1?(wt>.38?1:0):ap===2?mix(.12,1,pv):ap===3?pu*(1+.22*Math.sin((wt-.45)*16)*Math.exp(-Math.max(0,wt-.45)*2.6)):pu)));hold.rotation.y=wt>0?(ap===1?-2:ap===2?-13:ap===3?9:-7)*(1-sm(wt,.4,1.9))**2+.42*Math.sin(now*1.3)*sm(wt,1.9,2.6):0;
    if(us)toma_premio(now,uu,us);
    ray.visible=pu>0&&uk<1;ray.position.copy(hold.position).z-=.75;ray.scale.setScalar(Math.max(.01,pu*.98*(1-uk)));ray.rotation.z=now*.5;
    confetti(wt,va.confeti||0);tienda.mover(now);salta(now,u>0&&u<1?vel:0,wt);
    // cámara
    // textos: el título solo en los planos abiertos
    const ti=!on?1:pl==='entra'?1-sm(t,1.15,1.42):0;top.o.visible=ti>.01;top.o.scale.setScalar(Math.max(.001,.93*ti));top.o.position.y=766;
    const si=on?back((t-1.5)/.4)*(1-sm(t,T0-1.15,T0-.98)):0;say.o.visible=si>.01;say.o.scale.setScalar(Math.max(.01,si));
    const wi=wt>0?back((wt-.95)/.45):0;win.o.visible=wi>.01;win.o.scale.setScalar(Math.max(.01,wi)*(1+.012*Math.sin(now*5))*(1-.20*uk));win.o.position.y=-715-38*uk; // se achica un poco para no tapar lo que hace
    if(self.__cam){const c=self.__cam;cam.position.set(...c[0]);cam.up.set(0,1,0);cam.fov=c[2];cam.lookAt(...c[1]);cam.updateProjectionMatrix();toma.foco=cam.position.distanceTo(V(...c[1]));toma.ap=c[3]||.3;toma.zoom=toma.golpe=0;top.o.visible=say.o.visible=win.o.visible=false}
    if(self.__seco)return;filma(toma);R.setRenderTarget(null);R.clearDepth();R.render(HS,HC)}

  // ---------- Sonido ----------
  let ac,out,mus,vox,recD;
  function audio(){if(ac){ac.resume();return}const A=self.AudioContext||self.webkitAudioContext;if(!A)return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{} // en iPhone suena aunque esté en silencio
    ac=new A;out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.75;out.connect(g);g.connect(ac.destination);mus=ac.createGain();mus.connect(out);vox=ac.createGain();vox.gain.value=1.5;vox.connect(g);recD=ac.createMediaStreamDestination();g.connect(recD);ac.resume()}
  // Voz: frases grabadas en voz/*.mp3; el índice dice dónde empieza y cuánto ocupa cada una
  let VI=null,VIP=null,LAB=null,SEG=[];const packs={};
  // Canciones de la campaña (musica/): la música acompaña todo el video y el coro cantado entra completo mientras gira la ruleta; ella lo canta. 'mayor' suena solo con el premio mayor.
  const CANTA=self.CANCION??true,CAN={};let song=null,CJ=null;
  const cancion=async n=>{if(CAN[n]?.a)return CAN[n];try{CJ||=await fetch('musica/canciones.json').then(r=>r.json());const b=await fetch(`musica/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});return CAN[n]={...CJ[n],n,a:await ac.decodeAudioData(b)}}catch{return null}};
  const escogeCancion=async id=>{song=null;DUR=7.2;if(!CANTA||!ac)return;let u='';try{u=localStorage.getItem('ruleta-cancion')||''}catch{}const n=self.CUALCANCION||(u==='ruleta1'?'ruleta2':u==='ruleta2'?'ruleta1':rnd()<.5?'ruleta1':'ruleta2');const s=await cancion(n);if(!s)return;try{localStorage.setItem('ruleta-cancion',n)}catch{}song={s,m:id==='mayor'?await cancion('mayor'):null};DUR=s.h1-s.h0-.35};
  const nk=s=>s.normalize('NFD').toLowerCase().replace(/[^a-z ]/g,'').trim(),pack=p=>packs[p]||=(p==='base'&&self.VOZ?Promise.resolve(Uint8Array.from(atob(self.VOZ),c=>c.charCodeAt(0)).buffer):fetch(`voz/${p}.mp3?v=${VI&&VI._v||''}`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})).catch(()=>{delete packs[p];return null});
  const nameKey=s=>{if(!VI)return'';const w=nk(s).split(/ +/).filter(x=>!['don','dona','sr','sra','senor','senora','senorita'].includes(x));return w[0]&&VI[w[0]+'1']?w[0]:''};
  async function clip(k){const i=VI&&VI[k];if(!i||!ac)return null;const b=await pack(i[0]);if(!b)return null;const a=await ac.decodeAudioData(b.slice(i[1],i[1]+i[2])),d=a.getChannelData(0),n=Math.floor(a.sampleRate/50),env=[];for(let j=0;j<d.length;j+=n){let s=0;for(let q=j;q<Math.min(d.length,j+n);q++)s+=d[q]*d[q];env.push(Math.sqrt(s/n))}const mx=Math.max(...env,.001);const E=env.map(x=>x/mx);return{a,env:E,d:a.duration,K:LAB?.[k]||labios(k,E)}}
  // cada giro escoge un saludo, un ánimo, un suspenso, una felicitación, una forma de anunciar el premio y una despedida (herramientas/voz_google.py, MAS)
  const fr=(k,i)=>i&&VI[`_${k}${i+1}`]?`_${k}${i+1}`:'_'+k;
  async function lines(name,id,va={}){id=ITEMS[id]?.voz||id;try{if(!VI)await Promise.race([VIP,new Promise(r=>setTimeout(r,5000))]);let n=nameKey(name);if(n&&!await Promise.race([pack(VI[n+'1'][0]),new Promise(r=>setTimeout(r,2500))]))n='';const c=await Promise.all([n?n+'1':'_hola',fr('gracias',va.gracias),fr('gira',va.gira),va.felic?fr('felic',va.felic):n&&VI[n+'2']?n+'2':'_felic',va.premio===2&&VI['_r-'+id]?'_r-'+id:va.premio&&VI['_q-'+id]?'_q-'+id:'_p-'+id,fr('fin',va.fin),VI['_emo'+((va.emo||0)+1)]&&va.nervio!=null?'_emo'+((va.emo||0)+1):'',va.usa?'_u-'+id:''].map(clip));if(c.some((x,i)=>!x&&i!==4&&i!==6&&i!==7))return null;c.usa=!!va.usa;return c}catch{return null}}
  const coro=(q,at)=>SEG.push({a:null,canta:1,K:q.K,env:q.env,at:at-.05,d:q.h1-q.h0+.1});
  let UT=0; // cuándo toma el premio, contado desde que gana
  const layout=c=>{SEG=[];UT=0;const xm=song?.m?3.55:0;if(!c){plan(2,5.6+xm);if(song){coro(song.s,T0);if(xm)coro(song.m,TW+.1)}return}const put=(x,at)=>{SEG.push({...x,at});return at+x.d};let e=put(c[0],.35);e=put(c[1],e+.1);const t0=e+.2;let w=.2+xm+c[3].d+.12;const wp=w;if(c[4])w+=c[4].d+.35;let wu=0;if(c.usa){UT=Math.max(2.75+xm,w-1.15);wu=UT+1.95;w=wu+(c[7]?c[7].d:.2)+.25}const wf=w;w+=c[5].d;plan(t0,w+.9);if(song){coro(song.s,T0);if(xm)coro(song.m,TW+.1)}else{const g0=put(c[2],T0+1.75);if(c[6]){const e0=Math.max(T0+4.55,g0+.12);if(e0+c[6].d<TW+.05)put(c[6],e0)}}put(c[3],TW+.2+xm);if(c[4])put(c[4],TW+wp);if(wu&&c[7])put(c[7],TW+wu);put(c[5],TW+wf)};
  const speak=o=>{for(const s of SEG){if(!s.a)continue;const b=ac.createBufferSource();b.buffer=s.a;b.connect(vox);b.start(o+s.at);mus.gain.setTargetAtTime(.3,o+s.at-.08,.05);mus.gain.setTargetAtTime(1,o+s.at+s.d,.12)}};
  const note=(f,at,d,v=.15,type='triangle',f2)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,at+d);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.008);g.gain.exponentialRampToValueAtTime(.0008,at+d);o.connect(g).connect(mus);o.start(at);o.stop(at+d+.02)};
  let nb;const noise=(at,d,v,f0,f1)=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.frequency.setValueAtTime(f0,at);b.frequency.exponentialRampToValueAtTime(f1,at+d);g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0008,at+d);s.connect(b).connect(g).connect(mus);s.start(at);s.stop(at+d)};
  const midi=n=>440*2**((n-69)/12);
  function score(o,va={}){const b=60/126,ch=[[60,64,67],[57,60,64],[65,69,72],[67,71,74]];
    const bar=(s,n,v)=>{for(let i=0;i<n;i++){const at=s+i*b/2,c=ch[Math.floor(i/8)%4];if(i%2===0){note(midi(c[0]-24),at,.3,.2*v,'triangle');note(120,at,.12,.3*v,'sine',45)}else noise(at,.05,.07*v,7000,9000);note(midi(c[[0,1,2,1,2,0,1,2][i%8]]+12),at,.22,.07*v,'square')}};
    if(song){const pone=(q,at,des,fin)=>{const n=ac.createBufferSource(),g=ac.createGain();n.buffer=q.a;n.connect(g).connect(mus);g.gain.setValueAtTime(1,o);g.gain.setValueAtTime(1,Math.max(o,fin-.12));g.gain.linearRampToValueAtTime(0,fin);n.start(Math.max(o,at),Math.max(0,des));n.stop(fin+.05)},q=song.s,m=song.m;
      pone(q,o+T0-q.h0,q.h0-T0,m?o+TW+.12:o+END+.35);if(m)pone(m,o+TW+.1-m.h0+m.h0,m.h0,o+END+.35)}
    else bar(o,Math.floor((T0+4.4)/(b/2)),.5);noise(o+T0-.05,.7,.5,300,3200);
    for(let i=0;i<26;i++)noise(o+T0+DUR-1.6+i*.0615,.05,.05+.008*i,1800,1500);
    // golpes, barridos de cámara y latido del suspenso
    const bum=(at,v)=>{note(95,at,.9,v,'sine',30);noise(at,.35,v*.5,240,60)},barre=(at,v=.16)=>noise(at-.16,.36,v,500,3800);
    barre(o+1.45);barre(o+T0-.95);barre(o+T0+.6);barre(o+T0+1.8,.1);barre(o+T0+4.4);if(va.nervio!=null)barre(o+T0+5.75,.12);if(T0>5.6)barre(o+1.45+(T0-2.4)*.5,.1);if(va.final===3){barre(o+END-2.3,.1);barre(o+(TW+END-.3)/2,.1)}if(va.final===4){barre(o+END-2.2,.1);barre(o+(TW+END+.4)/2,.1)}barre(o+TW+.5);barre(o+TW+2.05,.1);bum(o+T0,.5);bum(o+TW,.85);bum(o+TW+.52,.4);
    for(let i=0;i<5;i++){const at=o+T0+4.6+i*.56;note(62,at,.2,.42,'sine',38);note(56,at+.17,.2,.3,'sine',34)}
    if(!song){const at=o+T0+4.5,d=TW-T0-4.5;noise(at,.02,.001,200,200);const n=ac.createOscillator(),g=ac.createGain();n.type='sawtooth';n.frequency.setValueAtTime(70,at);n.frequency.exponentialRampToValueAtTime(420,at+d);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.06,at+d-.03);g.gain.linearRampToValueAtTime(0,at+d);n.connect(g).connect(mus);n.start(at);n.stop(at+d+.02)}
    const w=o+TW;if(!song)[[67,0],[72,.12],[76,.24],[79,.36],[84,.52]].forEach(([n,d])=>{note(midi(n),w+d,d>.5?.9:.22,.17,'sawtooth');note(midi(n-12),w+d,.4,.14,'square')});noise(w,.9,.4,5000,900);noise(w+.5,1.2,.3,8000,3000);if(!song)for(let i=0;i<10;i++)note(midi(84+[0,4,7,12,16][i%5]),w+.8+i*.07,.35,.05,'sine');if(!song)bar(w+1.05,Math.floor((END-TW-1.4)/(b/2)),.6)}
  const tac=(v,at)=>note(v>8?1500:1900,at,.035,v>8?.1:.2,'square',700);tick=v=>{if(ac)tac(v,ac.currentTime)};

  // ---------- Interfaz ----------
  let copiado=false,stock={},dl=null,file=null,msg='';try{stock=JSON.parse(localStorage.getItem('ruleta-stock')||'{}');for(const[a,b]of[['caramanola','termo2'],['neceser','cartuchera']])if(stock[a]===false&&stock[b]==null)stock[b]=false}catch{}
  const opt=k=>Object.keys(ITEMS).filter(i=>ITEMS[i].k===k&&stock[i]!==false);
  $('stock').innerHTML=Object.entries(ITEMS).filter(([,v])=>v.k==='inst'||v.k==='esp').map(([i,v])=>`<label for="s-${i}"><input type="checkbox" id="s-${i}" ${stock[i]===false?'':'checked'}>${v.lista||v.n}</label>`).join('');
  $('stock').addEventListener('change',e=>{const i=e.target.id.slice(2);stock[i]=e.target.checked;if(!opt(ITEMS[i].k).length){stock[i]=true;e.target.checked=true}try{localStorage.setItem('ruleta-stock',JSON.stringify(stock))}catch{}});
  const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32;
  // primero sale la categoría según el nivel; luego una de sus casillas (las grandes salen más) y el punto donde para, lejos de los bordes
  const elige=(l,peso)=>{let x=rnd()*l.reduce((n,c)=>n+peso(c),0);for(const c of l){if(x<peso(c))return c;x-=peso(c)}return l.filter(c=>peso(c)>0).pop()};
  function pick(){const p=NIVELES[nivel].p,k=elige(Object.keys(p),q=>p[q]),s=elige(SL.filter(c=>c[2]===k),c=>c[1]-c[0]),o=opt(k);return{a:s[0]+1.6+rnd()*(s[1]-s[0]-3.2),id:o[Math.floor(rnd()*o.length)]}}
  // valor del pedido → nivel
  const MIN=NIVELES[0].desde,pesos=()=>+$('val').value.replace(/\D/g,''),pct=n=>String(n).replace('.',',')+'%',mil=n=>'$'+n.toLocaleString('es-CO');
  const verNivel=()=>{const v=pesos();$('val').value=v?v.toLocaleString('es-CO'):'';$('val').setCustomValidity(v>=MIN?'':v<1000?'Escribe el valor completo del pedido, por ejemplo 45.000':'La ruleta es para pedidos desde '+mil(MIN));
    if(v<MIN){$('niv').textContent=!v?'':v<1000?'Escribe el valor completo, por ejemplo 45.000.':`La ruleta es para pedidos desde ${mil(MIN)}.`;return}
    let n=0;NIVELES.forEach((q,i)=>{if(v>=q.desde)n=i});const p=NIVELES[n].p;$('niv').textContent=`Nivel ${n+1} de ${NIVELES.length}: instantáneo ${pct(p.inst)}, domicilio gratis ${pct(p.dom)}, especial ${pct(p.esp)}, ${p.may?'premio mayor '+pct(p.may):'sin premio mayor'}.`;nivel=n};
  $('val').addEventListener('input',verNivel);verNivel();
  $('tabla').innerHTML='<tr><th>Pedido</th><th>Inst.</th><th>Domic.</th><th>Espec.</th><th>Mayor</th></tr>'+NIVELES.map((q,i)=>`<tr><td>Desde ${mil(q.desde)}</td>${['inst','dom','esp','may'].map(k=>`<td>${pct(q.p[k])}</td>`).join('')}</tr>`).join('');
  function begin(now,name,p){const it={id:p.id,...ITEMS[p.id]},a0=base%TAU,want=(p.a-90)*Math.PI/180;let tot=want-a0;tot=((tot%TAU)+TAU)%TAU+TAU*6;setSay(name?`¡Vamos a girar, ${name}!`:'¡Vamos a girar!');setWin(it,name);const va={...(p.va||varia())};va._u=va.usa&&USO[p.id]?TW+(UT||2.9):0;va._an=va._u&&ANCHO.includes(p.id);run={t0:now,a0,tot,win:it,name,va};lastS=slice(90+a0*180/Math.PI)}
  function record(){file=null;if(!self.MediaRecorder||!R.domElement.captureStream)return;const ty=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!ty)return;try{const st=R.domElement.captureStream(30);if(recD)recD.stream.getAudioTracks().forEach(a=>st.addTrack(a));const r=new MediaRecorder(st,{mimeType:ty,videoBitsPerSecond:12e6}),ck=[];r.ondataavailable=e=>e.data.size&&ck.push(e.data);r.onstop=()=>{file=new Blob(ck,{type:ty});file.ext=ty.includes('mp4')?'mp4':'webm';if(dl)$('save').hidden=false};r.start(1000);return r}catch{}}
  let rec=null;
  // ---------- Video ----------
  // Se arma durante el giro (video.js), así queda listo apenas termina. Sin ese soporte, se usa record().
  let guardando=false,hq=false,cinta=null,ultimo=-1;const TAM=[720,1280];let cal='completa';const usa=c=>{cal=c;ajuste.dof=c==='completa';G.ligero(c!=='completa');tienda.ligero(c!=='completa')}; // siempre 720x1280, que WhatsApp no vuelve a achicar; si el equipo va corto se quitan efectos, nunca tamaño
 
  const listoHQ=(async()=>{if(!self.VideoEncoder||!self.OfflineAudioContext)return;
    await new Promise((ok,no)=>{const e=document.createElement('script');e.src='video.js';e.onload=ok;e.onerror=no;document.head.append(e)});
    let g=null;try{g=localStorage.getItem('ruleta-cal3')}catch{}
    if(g)usa(g);else{ // mide cuánto tarda este equipo en dibujar a tamaño grande
      busy=true;const v=R.getSize(new T.Vector2),gl=R.getContext(),px=new Uint8Array(4);R.setSize(...TAM,false);const m=()=>{frame(clock());gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};m();m();const t=performance.now();for(let i=0;i<6;i++)m();const ms=(performance.now()-t)/6;R.setSize(v.x,v.y,false);busy=false;if(ms>24)usa('ligera')}
    if(!await self.VID.sirve(...TAM))return;
    hq=true})().catch(()=>{busy=false});
  async function sonido(r){ // la misma música y voz, calculadas aparte
    const O=self.OfflineAudioContext,o=new O(2,Math.ceil((END+.05)*48000),48000),viejo=[ac,out,mus,vox];
    try{ac=o;out=o.createDynamicsCompressor();const g=o.createGain();g.gain.value=.75;out.connect(g);g.connect(o.destination);mus=o.createGain();mus.connect(out);vox=o.createGain();vox.gain.value=1.5;vox.connect(g);score(0.02,r.va);speak(.02);
      let s=slice(90+r.a0*180/Math.PI);for(let i=1;i<DUR*60;i++){const u=i/60/DUR,n=slice(90+(r.a0+r.tot*prog(u))*180/Math.PI);if(n!==s){s=n;tac((prog(u)-prog(u-.004))*r.tot/.004/DUR,T0+i/60+.02)}}
    }finally{[ac,out,mus,vox]=viejo}return o.startRendering()}
  async function guardar(c,r){guardando=true; // la imagen queda quieta un instante para cerrar el video rápido
    try{const{video,cuadros}=await c.cerrar();guardando=false;const parte=cuadros/(END*30);if(parte<.75)usa('ligera'); // si se atrasó, el siguiente sale sin desenfoque y más fluido
      try{localStorage.setItem('ruleta-cal3',cal)}catch{}
      if(run!==r)return;video.ext='mp4';file=video;self.__cinta=[cuadros,parte,cal];if(dl)$('save').hidden=false;$('note').textContent=LOW?'Video listo. Toca el botón y elige WhatsApp y el cliente.':'Video listo.';pulir(r)
    }catch(e){guardando=false;console.warn('video',e);hq=false;if(run===r)$('note').textContent='No se pudo armar el video de este giro. El próximo se grabará de otra forma.'}}
  // Repaso: con el giro ya visto, se vuelve a dibujar cuadro por cuadro con todos los efectos y sin saltos. El de en vivo queda listo para enviar mientras tanto.
  let pule=null;
  function pulir(r){if(!hq||!r.son)return;const y=pule={no:false},nota=x=>{if(!y.no&&run===r)$('note').textContent=x};
    y.fin=(async()=>{const cv=R.domElement,sombra=sun.castShadow,antes=cal,tapa=document.createElement('canvas');let c=null,luz=null;busy=true;try{luz=await navigator.wakeLock?.request('screen')}catch{} // que no se apague la pantalla a la mitad
      try{tapa.width=TAM[0];tapa.height=TAM[1];tapa.style.cssText='position:absolute;inset:0';R.setSize(...TAM,false);frame(clock());tapa.getContext('2d').drawImage(cv,0,0);$('stage').append(tapa); // se ve la imagen final quieta
        usa('completa');sun.castShadow=true;kick=0;lastS=-1;const N=Math.round(END*30);c=await self.VID.abrir(cv,true);c.sonido(r.son);let t0=0;
        for(let i=0;i<N;i++){while(document.hidden&&!y.no)await new Promise(q=>setTimeout(q,300));if(y.no)throw 0;
          frame(r.t0+i/30);await c.fijo(i);if(i===5)t0=performance.now();
          if(i%10===9){const falta=(performance.now()-t0)/Math.max(1,i-5)*(N-i)/1000;if(i>=39&&i<50&&falta>100)throw 0;nota(`Mejorando la imagen… ${Math.round(i/N*100)} %${i>=39?` (faltan ${Math.max(1,Math.round(falta))} s)`:''}. Espera un momento para enviarlo más nítido.`);await new Promise(q=>setTimeout(q))}}
        const{video,cuadros}=await c.cerrar();c=null;if(y.no||run!==r)return;video.ext='mp4';file=video;self.__fino=[cuadros,N,video.size];nota(LOW?'Video en alta calidad listo. Envíalo por WhatsApp con HD.':'Video en alta calidad listo.')
      }catch(e){if(e)console.warn('repaso',e);nota('Video listo.')}
      finally{c?.cancelar();if(antes!=='completa')usa(antes);sun.castShadow=sombra;kick=0;tapa.remove();luz?.release().catch(()=>{});busy=false;if(pule===y)pule=null}})()}
  $('f').addEventListener('submit',async e=>{e.preventDefault();if(run&&!run.done||$('go').disabled)return;if(pule)pule.no=true;verNivel();if(pesos()<MIN){$('val').focus();return}$('val').disabled=true;if(run)base=run.a0+run.tot;const name=$('nom').value.trim();$('go').disabled=true;$('go').textContent='Girando…';$('res').hidden=true;$('save').hidden=true;$('note').textContent='';file=null;try{audio()}catch{}const p=pick();p.va=varia();await Promise.race([escogeCancion(p.id),new Promise(r=>setTimeout(r,6000))]);const cl=await Promise.race([lines(name,p.id,p.va),new Promise(r=>setTimeout(r,6000,null))]);await Promise.race([listoHQ,new Promise(r=>setTimeout(r,8000))]);if(pule)await pule.fin;layout(cl);cinta=null;ultimo=-1;if(hq){try{R.setSize(...TAM,false);cinta=await self.VID.abrir(R.domElement)}catch(e){console.warn('video',e);hq=false}}rec=cinta?null:record();const lag=rec?.12:cinta?.15:0;if(ac){score(ac.currentTime+lag+.02,p.va);speak(ac.currentTime+lag+.02)}begin(clock()+lag,name,p);if(cinta)cinta.sonido(run.son=sonido(run));if(matchMedia('(max-width:760px)').matches){$('nom').blur();$('stage').scrollIntoView({block:'start',behavior:'smooth'})}});
  function finish(){run.done=true;if(cinta){guardar(cinta,run);cinta=null}const w=run.win;msg=`¡Felicitaciones${run.name?', '+run.name:''}! Por tu domicilio con Droguerías Los Andes giraste La Ruleta Te Premia y ganaste ${w.m}.`;$('msg').textContent=msg;$('res').hidden=false;$('go').disabled=false;$('go').textContent='Girar para otro cliente';$('nom').value='';$('voz').textContent='';$('val').disabled=false;$('val').value='';verNivel()}
  $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(msg);$('note').textContent='Mensaje copiado.'}catch{$('note').textContent='No se pudo copiar. Selecciona el texto y cópialo.'}});
  $('save').addEventListener('click',async()=>{if(!file||!dl)return;const n=(run.name||'cliente').normalize('NFD').replace(/[^a-zA-Z0-9 ]/g,'').trim().replace(/ +/g,'-').toLowerCase()||'cliente';try{await dl.save({filename:`ruleta-${n}.${file.ext}`,data:file});$('note').textContent=LOW?(copiado?'La felicitación quedó copiada: puedes pegarla en el chat.':'Video enviado al menú de compartir.'):'Video guardado.'}catch(e){$('note').textContent=e?.code==='declined'?'No se guardó el video.':'Aquí no se pudo guardar el video. Abre la ruleta en el navegador del computador.'}});
  // Fuera de Claude (app instalada): en celular abre el menú de compartir, por ejemplo WhatsApp; en computador descarga
  if(!self.claude){const can=LOW&&navigator.canShare&&navigator.canShare({files:[new File(['x'],'a.mp4',{type:'video/mp4'})]});if(can)$('save').textContent='Enviar por WhatsApp';dl={save:async({filename,data})=>{const type=data.type.split(';')[0];if(can){try{copiado=false;navigator.clipboard?.writeText(msg).then(()=>{copiado=true}).catch(()=>{})}catch{} // la felicitación queda lista para pegar
    try{await navigator.share({files:[new File([data],filename,{type})]});return}catch(e){if(e.name==='AbortError')throw{code:'declined'}}}const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}}}
  self.claude?.use?.('downloads').then(d=>{dl=d;if(d&&file)$('save').hidden=false}).catch(()=>{});
  self.claude?.hot?.snapshot?.(()=>({nom:$('nom').value,val:$('val').value}));const back0=d=>{if(d?.nom)$('nom').value=d.nom};self.claude?.hot?.ready?self.claude.hot.ready(back0):back0(self.claude?.hot?.data);

  const LAP=fetch('voz/labios.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{LAB=j}).catch(()=>{});
  VIP=(self.VOZI?Promise.resolve(self.VOZI):fetch('voz/indice.json',{cache:'no-cache'}).then(r=>r.json())).then(async j=>{await LAP;VI=j;await pack('base');if(CANTA)for(const n of['canciones.json','ruleta1.mp3','ruleta2.mp3','mayor.mp3'])await fetch('musica/'+n).catch(()=>{})}).catch(()=>{});
  $('nom').addEventListener('input',()=>{const v=$('nom').value,k=nameKey(v);if(k)pack(VI[k+'1'][0]);$('voz').textContent=nk(v).length>2&&VI?(k?'La chica dirá su nombre.':'La chica saludará sin decir el nombre.'):''});
  const clock=()=>performance.now()/1000;
  G.faces.forEach(t=>R.initTexture(t));$('load').remove();$('stage').append(R.domElement);R.domElement.setAttribute('role','img');R.domElement.setAttribute('aria-label','Ruleta de premios en 3D con una chica de Droguerías Los Andes');$('go').disabled=false;
  if(self.__test){self.__api={G,plan,medir:(w,h)=>R.setSize(w,h,false),score:(o,v)=>score(o,v),escogeCancion,cancionYa:()=>song&&[song.s.n,!!song.m],speak:o=>speak(o),layout,lines,audio,SEGS:()=>SEG,times:()=>[T0,TW,END],frame,begin,ITEMS,SL,NIVELES,ponNivel:n=>{nivel=n},slice,pick,T0,DUR,TW,END};return}
  R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();self.falla?.('memoria')});
  // si el celular va lento, baja sombras y luego tamaño
  let ft0=0,fn=0,lvl=0;const pace=n=>{if(run&&!run.done||lvl>1){fn=0;return}if(!fn){ft0=n}if(++fn>35){const f=(fn-1)/(n-ft0);fn=0;if(f<24){lvl++;sun.castShadow=false;lvl=2}else if(f>27)lvl=2}};
  R.setAnimationLoop(()=>{const n=clock();if(document.hidden||busy||guardando){fn=0;return}pace(n);
    if(cinta&&run&&!run.done){const i=Math.floor((n-run.t0)*30);if(i<0){frame(n);return}if(i===ultimo)return;ultimo=i;frame(run.t0+i/30);if(i/30<END)cinta.cuadro(i)}else frame(n);
    if(run&&!run.done){const t=n-run.t0;if(t>TW+2.2&&!run.shown){run.shown=true}if(t>END){if(rec&&rec.state!=='inactive')rec.stop();finish()}}})}
boot().then(()=>{self.lista=true}).catch(e=>{console.error(e);self.falla?.(String(e&&e.message||e).slice(0,90))});
