// Lo que da el aspecto de cine: droguería de fondo, cámara con cortes, lente (desenfoque y brillo) y color.
import * as T from './lib/three.module.min.js';
import {C,LOW} from './prizes.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),mix=T.MathUtils.lerp,cl=T.MathUtils.clamp,sm=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.55,...o});
const luz=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};
let sem=11;const az=()=>(sem=sem*16807%2147483647)/2147483647;

// Relieve a partir de una función de altura: tela, pelo
export function relieve(n,f,k,rx,ry){const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=f(x/n,y/n);const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*k,b=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*k,l=1/Math.hypot(a,b,1),i=(y*n+x)*4;d[i]=(.5-a*l*.5)*255;d[i+1]=(.5-b*l*.5)*255;d[i+2]=(.5+l*.5)*255;d[i+3]=255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}

// La droguería viene armada y ya iluminada (fuente/tienda: Python + Blender Cycles): cada punto trae su luz real.
// Los modelos viajan comprimidos (pesan menos de la mitad) y se abren en el teléfono
export async function trae(n){const v='?v=16';if(self.DecompressionStream)try{const r=await fetch(n+'.gz'+v);if(r.ok){const b=await r.arrayBuffer(),u=new Uint8Array(b);return u[0]===31&&u[1]===139?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b}}catch{}const r=await fetch(n+v);if(!r.ok)throw Error(n);return r.arrayBuffer()}
export async function cargaTienda(){const v='?v=16',im=f=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const t=new T.Texture(i);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;ok(t)};i.onerror=()=>no(Error('textura '+f));i.src='tex/'+f+v});
  const[b,atlas,deco]=await Promise.all([trae('tienda.bin'),im('icomprod.webp'),im('deco.webp')]);const n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,G={};
  for(const k of['prod','mueble','deco','luz','piso']){const e=h[k],g=new T.BufferGeometry,q=new Uint16Array(b,o+e.p,e.n*3),P=new Float32Array(e.n*3);for(let i=0;i<P.length;i++)P[i]=e.lo[i%3]+q[i]/65535*e.e[i%3];g.setAttribute('position',new T.BufferAttribute(P,3));const u=new Uint16Array(b,o+e.u,e.n*2);g.setAttribute('uv',new T.BufferAttribute(u,2,true));g.setAttribute('luz',new T.BufferAttribute(new Uint8Array(b,o+e.c,e.n*4),4,true));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o+e.no,e.n*4),4,true));g.setIndex(new T.BufferAttribute(new(e.b?Uint32Array:Uint16Array)(b,o+e.i,e.t),1));G[k]=g}
  return{G,h,atlas,deco}}
export const PISO=-.24;
export function drogueria(S,R,D){
  const G=new T.Group;S.add(G);const add=(g,m,x,y,z,ry=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;G.add(o);return o},LM=D.h.LM;
  const vs='attribute vec4 luz;varying vec2 u;varying vec3 l,n,p;void main(){u=uv;l=luz.rgb;n=mat3(modelMatrix)*normal;vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const mat=(map,k,brillo,extra='')=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:`varying vec2 u;varying vec3 l,n,p;${map?'uniform sampler2D t;':''}
    void main(){vec3 L=l*l*${LM.toFixed(1)},c=${map?'texture2D(t,u,-.6).rgb*':''}L*${k.toFixed(2)};vec3 N=normalize(n),v=normalize(cameraPosition-p);float nv=abs(dot(N,v)),F=${brillo.toFixed(3)}*(.05+.95*pow(1.-nv,4.));vec3 r=reflect(-v,N);
    float e=mix(.25,.75,smoothstep(-.3,.5,r.y));if(r.y>.15){vec2 q=p.xz+r.xz*(5.-p.y)/r.y;vec2 w=abs(fract(q/vec2(3.,2.8)+vec2(.5,.43))-.5)*vec2(3.,2.8);e+=2.6*smoothstep(.75,.45,max(w.x,w.y));}
    c+=F*e*dot(L,vec3(.45));${extra}gl_FragColor=vec4(c,1.);}`,uniforms:map?{t:{value:map}}:{},side:map?T.FrontSide:T.DoubleSide});
  const K=1.32,ms={prod:mat(D.atlas,1.42,.3,'{float m=max(max(L.r,L.g),L.b);c*=min(1.,.8/max(m,.01));}'),mueble:mat(null,K,.22),deco:mat(D.deco,1.0,.2,'{float m=max(max(L.r,L.g),L.b);c*=min(1.,1.2/max(m,.01));}'),luz:mat(null,1.25,0)},pon=(P)=>{for(const k in ms){const o=new T.Mesh(D.G[k],ms[k]);o.frustumCulled=false;P.add(o)}};pon(G);
  // reflejo del piso brillante: la misma tienda al revés por debajo de una baldosa casi opaca
  const esp=new T.Group;esp.scale.y=-1;esp.position.y=2*PISO;pon(esp);G.add(esp);
  const pt=new T.CanvasTexture(lienzo(512,512,g=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){const v=226+az()*12;g.fillStyle=`rgb(${v-3},${v},${v+4})`;g.fillRect(i*256,j*256,256,256)}for(let i=0;i<900;i++){g.fillStyle=`rgba(${az()<.5?'255,255,255':'130,150,175'},.10)`;g.fillRect(az()*512,az()*512,2+az()*5,1+az()*3)}g.strokeStyle='rgba(120,135,160,.55)';g.lineWidth=2.5;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*256,0);g.lineTo(i*256,512);g.moveTo(0,i*256);g.lineTo(512,i*256);g.stroke()}}));pt.wrapS=pt.wrapT=T.RepeatWrapping;pt.colorSpace=T.SRGBColorSpace;pt.anisotropy=8;
  const piso=new T.Mesh(D.G.piso,new T.ShaderMaterial({transparent:true,vertexShader:vs,uniforms:{t:{value:pt},op:{value:0}},fragmentShader:`uniform float op;varying vec2 u;varying vec3 l,n,p;uniform sampler2D t;void main(){vec3 v=normalize(cameraPosition-p);float a=smoothstep(1.7,3.2,length(p.xz-vec2(.05,.45)));vec3 c=texture2D(t,p.xz/1.9).rgb*l*l*${LM.toFixed(1)}*${(K*.80).toFixed(2)}*mix(.42,1.,a);float f=.13+.6*pow(1.-max(v.y,0.),4.);gl_FragColor=vec4(c,max(op,1.-f));}`}));piso.frustumCulled=false;piso.renderOrder=-1;G.add(piso);
  // globos
  {const pf=[[0,-1.12],[.05,-1.10],[.03,-1.02],[.22,-.90],[.52,-.66],[.80,-.32],[.96,.06],[.99,.32],[.88,.62],[.62,.86],[.30,.98],[0,1.01]].map(q=>new T.Vector2(q[0],q[1])),cu=new T.SplineCurve(pf).getPoints(LOW?16:22).map(q=>new T.Vector2(Math.max(0,q.x),q.y)),ge=new T.LatheGeometry(cu,LOW?16:24),L=D.h.globos,cs=[0x0a3fd0,0xf6f8fd,0xf6f8fd,0x2f86f0].map(c=>new T.Color(c)),im=new T.InstancedMesh(ge,new T.MeshPhysicalMaterial({roughness:.24,clearcoat:.7,clearcoatRoughness:.08,envMapIntensity:1.3}),L.length),O=new T.Object3D;L.forEach(([x,y,z,r,c],i)=>{O.position.set(x,y,z);O.rotation.set((az()-.5)*1.3,az()*6,(az()-.5)*1.3);O.scale.setScalar(r);O.updateMatrix();im.setMatrixAt(i,O.matrix);im.setColorAt(i,cs[c])});im.frustumCulled=false;im.castShadow=im.receiveShadow=true;G.add(im)}
  // reflejos para metales, ojos y barnices: la propia tienda y las lámparas de foto
  const P=[];for(const[w,h,x,y,z,c,k]of[[3.2,5,-6,4,6.5,0xfff6ea,7],[2.4,5,6.5,4,6,0xe8f1ff,6],[6,2.2,0,7,6,0xffffff,6]]){const o=add(new T.PlaneGeometry(w,h),luz(c,k),x,y,z);o.material.side=T.DoubleSide;o.lookAt(0,2.2,0);P.push(o)}
  const pm=new T.PMREMGenerator(R);S.position.set(0,-2.2,-1);S.updateMatrixWorld(true);S.environment=pm.fromScene(S,.02,.1,60).texture;S.position.set(0,0,0);S.updateMatrixWorld(true);P.forEach(o=>G.remove(o));S.environmentIntensity=.62;
  const n=LOW?50:80,pp=new Float32Array(n*3);for(let i=0;i<n;i++){pp[i*3]=(az()-.5)*7;pp[i*3+1]=az()*4.8;pp[i*3+2]=az()*7-2}const pg=new T.BufferGeometry;pg.setAttribute('position',new T.BufferAttribute(pp,3));const pt2=new T.CanvasTexture(lienzo(32,32,g=>{const a=g.createRadialGradient(16,16,0,16,16,16);a.addColorStop(0,'#fff');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,32,32)})),polvo=new T.Points(pg,new T.PointsMaterial({map:pt2,size:.022,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xfff2dc}));polvo.frustumCulled=false;S.add(polvo);
  return{ligero(k){esp.visible=!k;piso.material.uniforms.op.value=k?1:0},mover(now){polvo.position.set(.25*Math.sin(now*.21),.2*Math.sin(now*.17),.2*Math.cos(now*.13));polvo.rotation.y=.05*Math.sin(now*.1)}}}

// Chispas de la flecha y onda del golpe final
export function chispas(S,punta){
  const N=70,im=new T.InstancedMesh(new T.BoxGeometry(1,.006,.006),luz(0xffb43a,9),N),O=new T.Object3D,d=[];im.frustumCulled=false;im.visible=false;S.add(im);for(let i=0;i<N;i++)d.push([az(),.18+az()*.3,-.6-az()*2.2,1.2+az()*3.4,(az()-.2)*2.6]);
  const on=new T.Mesh(new T.RingGeometry(.9,1,96),new T.MeshBasicMaterial({color:new T.Color(0xffd98a).multiplyScalar(4),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));on.visible=false;S.add(on);
  return(now,vel,wt)=>{const k=cl((vel-2.5)/8,0,1);im.visible=k>0;if(k>0){for(let i=0;i<N;i++){const[a,l,vx,vy,vz]=d[i],f=now/l+a,u=(f%1)*l,s=i/N<k?1:0,c=Math.floor(f)*1.7+i,x=vx*(1+.4*Math.sin(c)),y=vy*(1+.5*Math.cos(c*1.3));O.position.set(punta.x+x*u,punta.y+y*u-4.6*u*u,punta.z+.05+vz*u);O.rotation.set(0,0,Math.atan2(y-9.2*u,x));O.scale.set(.075*s*(1-u/l)+.0001,s*(1-u/l)+.0001,s+.0001);O.updateMatrix();im.setMatrixAt(i,O.matrix)}im.instanceMatrix.needsUpdate=true}
    on.visible=wt>0&&wt<.7;if(on.visible){on.position.set(.42,2.45,.3);on.scale.setScalar(.5+4.2*(1-(1-wt/.7)**3));on.material.opacity=(1-wt/.7)**2}}}

// Planos de cámara. Cada uno: desde, hasta, mira desde/hasta, lente, foco, desenfoque
// Cuántas versiones hay de cada cosa. app.js elige una de cada una por giro, sin repetir la anterior
export const VARIA={saludo:24,espera:24,festejo:24,cierre:7,reaccion:7,gozo:7,aparece:4,confeti:3,luces:3,entra:9,saluda:13,agarra:9,giro:8,emocion:13,suspenso:9,final:5,golpe:6,fiesta:11,regalo:8,heroe:9,invita:11,nervio:11,adios:6,gracias:22,gira:10,emo:8,felic:18,premio:3,fin:20,uso:12};
export function camaras(cam,aj={leja:1,dy:0}){
  const p=V(),m=V(),f=V(),A=(a,b,c,d,v,foco,ap,giro=0)=>({a:V(...a),b:V(...b),c:V(...c),d:V(...d),v,foco:V(...foco),ap,giro});
  const cara=[-1.2,2.66,.62],flecha=[1.57,2.45,.15],premio=[.7,1.5,1.6],eje=[.42,2.45,.15];
  // Cada toma tiene varias versiones; en cada giro se combinan distinto (ver VARIA)
  const N={
    invita:[A([.1,2.4,5.6],[-.2,2.45,5.2],[-.70,2.38,.2],[-.74,2.40,.2],34,cara,.8),A([-2.4,2.6,3.9],[-2.0,2.6,3.6],[-1.15,2.42,.5],[-1.15,2.44,.5],25,cara,1.05,.03),A([-1.0,2.6,3.9],[-1.1,2.62,3.4],[-1.16,2.44,.5],[-1.16,2.47,.5],23,cara,1.1),A([.8,2.3,4.3],[.5,2.4,4.1],[-.95,2.38,.4],[-.98,2.40,.4],30,cara,.95,-.03),
      A([-1.8,1.6,4.9],[-1.6,1.8,4.7],[-.95,2.32,.4],[-.95,2.34,.4],33,cara,.85,.03),A([-.5,3.6,5.0],[-.6,3.2,4.9],[-.85,2.36,.3],[-.88,2.38,.3],33,cara,.85),A([-1.7,2.5,6.0],[-1.3,2.5,5.6],[-.62,2.38,.2],[-.62,2.40,.2],34,cara,.75),A([-3.1,2.3,3.4],[-2.7,2.4,3.3],[-1.05,2.38,.5],[-1.05,2.40,.5],30,cara,1.0,-.02)],
    nervio:[A([-.75,2.50,3.7],[-.85,2.55,3.4],[-1.14,2.46,.5],[-1.15,2.48,.5],23,cara,1.2),A([-1.9,2.7,3.6],[-1.75,2.7,3.4],[-1.17,2.44,.5],[-1.17,2.46,.5],24,cara,1.15,.03),A([.2,2.3,4.0],[.0,2.4,3.8],[-1.02,2.42,.5],[-1.05,2.44,.5],27,cara,1.1,-.03),A([-1.2,2.0,4.0],[-1.2,2.15,3.8],[-1.16,2.42,.5],[-1.16,2.44,.5],27,cara,1.05),
      A([-2.8,2.4,3.3],[-2.6,2.45,3.2],[-1.10,2.42,.5],[-1.10,2.44,.5],27,cara,1.1),A([-1.0,3.3,3.8],[-1.05,3.1,3.7],[-1.14,2.42,.5],[-1.14,2.44,.5],27,cara,1.05),A([-.6,2.4,5.6],[-.6,2.4,5.2],[-.60,2.42,.2],[-.60,2.42,.2],33,cara,.75),A([.9,2.7,4.4],[.7,2.65,4.2],[-.70,2.42,.3],[-.72,2.44,.3],33,cara,.9)],
    adios:[A([-.6,2.4,5.6],[-.7,2.45,5.1],[-1.05,2.36,.4],[-1.10,2.40,.4],28,cara,.9),A([-2.2,2.5,4.9],[-1.9,2.55,4.6],[-1.10,2.38,.4],[-1.12,2.42,.4],28,cara,.9,.02),A([.6,2.2,6.2],[.4,2.25,5.9],[-.25,2.05,.6],[-.25,2.08,.6],37,cara,.65),A([-.9,1.9,6.6],[-.6,2.0,6.3],[-.25,2.05,.6],[-.25,2.08,.6],37,cara,.65),A([.4,2.9,6.4],[.2,2.7,6.1],[-.28,2.05,.6],[-.28,2.08,.6],37,cara,.65,-.02),A([-1.2,2.55,4.6],[-1.2,2.58,4.2],[-1.16,2.42,.5],[-1.16,2.45,.5],27,cara,1.0)]};
  const L={idle:[A([.45,2.35,11.2],[.45,2.35,11.2],[.03,2.52,0],[.03,2.52,0],35.5,[-.3,2.4,.3],.45)],
    entra:[A([3.0,1.0,8.4],[1.2,1.9,9.0],[0,2.1,0],[.08,2.42,0],38,[-.5,2.4,.3],.6,.05),A([-3.0,1.1,8.2],[-.9,2.0,9.0],[.1,2.2,0],[.08,2.42,0],38,[-.5,2.4,.3],.6,-.05),A([.3,4.3,7.0],[.3,2.6,9.2],[.05,2.3,0],[.08,2.42,0],38,[-.3,2.4,.3],.55),
      A([0,.45,7.4],[.2,1.6,9.2],[.05,2.0,0],[.05,2.38,0],40,[-.5,2.4,.3],.6),
      A([2.4,4.5,6.6],[.4,2.5,9.2],[0,2.2,0],[.05,2.40,0],38,[-.5,2.4,.3],.55,-.06),
      A([-1.0,2.6,4.6],[.1,2.4,9.2],[-1.0,2.45,.4],[.05,2.40,0],38,[-1.1,2.5,.4],.6),
      A([1.8,3.9,2.2],[.3,2.5,9.2],[.6,2.5,0],[.05,2.40,0],38,[-.5,2.4,.3],.6,.10),A([-2.6,3.6,5.6],[-.3,2.5,9.2],[-.6,2.3,0],[.05,2.40,0],38,[-.5,2.4,.3],.6,.05),A([4.2,2.3,6.0],[.9,2.35,9.1],[.2,2.4,0],[.05,2.40,0],38,[-.5,2.4,.3],.6)],
    saluda:[A([-.35,2.55,4.5],[-.75,2.62,3.7],[-1.12,2.40,.4],[-1.14,2.47,.4],23,cara,1.0),A([-2.35,2.5,4.0],[-1.9,2.6,3.5],[-1.18,2.40,.4],[-1.17,2.47,.4],24,cara,1.0),A([-1.0,2.0,5.0],[-1.02,2.22,4.4],[-.98,2.24,.4],[-.98,2.30,.4],31,cara,.85),
      A([-1.35,2.70,4.3],[-1.22,2.66,3.5],[-1.18,2.42,.5],[-1.18,2.50,.5],23,cara,1.0),
      A([-2.0,1.5,4.3],[-1.55,1.7,4.2],[-.98,2.26,.5],[-.97,2.30,.5],35,cara,.85,.03),
      A([.35,2.6,3.9],[-.15,2.6,3.8],[-.98,2.36,.5],[-1.00,2.38,.5],31,cara,.9,-.03),
      A([-1.2,2.55,3.3],[-1.2,2.60,4.4],[-1.18,2.44,.5],[-1.12,2.36,.5],25,cara,1.1),A([-3.0,2.9,3.6],[-2.2,2.75,3.9],[-1.15,2.40,.5],[-1.12,2.42,.5],26,cara,1.0,.04),A([.7,2.1,4.6],[-.1,2.35,4.4],[-1.05,2.34,.4],[-1.08,2.40,.4],27,cara,1.0,-.04),A([-1.0,3.5,4.2],[-1.1,2.9,4.1],[-1.12,2.36,.5],[-1.14,2.40,.5],27,cara,1.0)],
    agarra:[A([.9,1.75,4.6],[.45,1.95,4.0],[-.72,2.42,.2],[-.74,2.42,.2],36,[-1.0,2.5,.4],.85,-.04),A([-.6,2.2,6.2],[-.5,2.35,5.4],[-.45,2.35,.1],[-.42,2.38,.1],35,[-1.0,2.5,.4],.8),A([-2.7,2.0,4.1],[-2.35,2.2,3.8],[-.75,2.45,.2],[-.68,2.45,.2],38,[-1.0,2.5,.4],.85,.04),
      A([.7,4.1,3.9],[.2,3.8,4.0],[-.62,2.45,.2],[-.66,2.45,.2],38,[-1.0,2.5,.4],.8,.04),
      A([-.5,1.9,5.7],[-.4,1.95,5.1],[-.72,2.12,.3],[-.66,2.12,.3],34,[-1.0,2.5,.5],.9),
      A([.3,.85,6.4],[.2,1.05,5.9],[-.28,2.25,.1],[-.30,2.25,.1],40,[-1.0,2.5,.4],.75),
      A([1.6,2.5,4.4],[1.0,2.5,4.0],[-.55,2.42,.2],[-.62,2.44,.2],35,[-1.0,2.5,.4],.85),A([-1.6,3.7,4.6],[-1.3,3.3,4.3],[-.68,2.42,.2],[-.70,2.44,.2],36,[-1.0,2.5,.4],.8,-.04),A([-.1,1.4,5.0],[-.2,1.7,4.7],[-.55,2.36,.2],[-.58,2.40,.2],36,[-1.0,2.5,.4],.8)],
    giro:[A([2.4,3.2,1.55],[2.1,2.3,1.4],[.65,2.5,0],[.72,2.42,0],46,flecha,1.2,.12),A([.45,2.7,4.4],[.45,2.6,3.0],[.42,2.5,0],[.42,2.46,0],36,eje,.7,.5),A([-.5,1.0,3.0],[.1,1.15,2.8],[.45,2.45,0],[.45,2.5,0],52,eje,.7,.12),
      A([2.9,2.6,3.0],[2.5,2.5,2.6],[1.1,2.45,0],[1.15,2.45,0],38,flecha,1.1,-.10),
      A([-.3,2.5,6.2],[-.2,2.45,5.6],[-.60,2.38,.1],[-.58,2.38,.1],37,eje,.6),
      A([1.7,1.0,3.6],[1.5,1.4,3.3],[.55,2.45,0],[.55,2.48,0],46,eje,.7,-.10),A([.42,4.7,2.6],[.42,4.2,2.9],[.42,2.5,0],[.42,2.45,0],44,eje,.7),A([-1.9,2.4,2.8],[-1.1,2.5,2.9],[.25,2.45,0],[.30,2.45,0],46,eje,.8,.06)],
    emocion:[A([.1,2.2,4.1],[-.35,2.42,3.5],[-1.05,2.38,.3],[-1.10,2.44,.35],25,cara,1.2,-.03),A([-2.5,2.3,3.9],[-2.1,2.45,3.4],[-1.2,2.36,.3],[-1.17,2.42,.35],26,cara,1.2,.03),A([-1.9,2.0,5.8],[-1.6,2.15,5.1],[-.75,2.4,.2],[-.80,2.42,.2],33,cara,.9),
      A([-.45,2.45,6.6],[-.42,2.45,6.1],[-.62,2.38,.1],[-.64,2.38,.1],34,cara,.7),
      A([-1.45,2.75,3.6],[-1.35,2.70,3.1],[-1.18,2.42,.5],[-1.18,2.47,.5],24,cara,1.2),
      A([-2.9,2.45,3.0],[-2.6,2.5,2.8],[-1.12,2.36,.5],[-1.10,2.38,.5],31,cara,1.1,.02),
      A([-1.2,2.35,5.2],[-1.2,2.5,4.1],[-1.05,2.36,.35],[-1.12,2.42,.35],28,cara,1.0),A([-2.9,2.9,4.4],[-2.3,2.7,4.2],[-.95,2.36,.3],[-1.0,2.40,.3],31,cara,.9,.04),A([.9,1.7,4.6],[.35,2.0,4.4],[-.90,2.36,.3],[-.98,2.40,.3],31,cara,.95,-.04),A([-.6,3.8,4.6],[-.8,3.2,4.5],[-.92,2.34,.3],[-1.0,2.38,.3],31,cara,.9)],
    suspenso:[A([1.0,2.4,5.0],[1.6,2.45,3.3],[.85,2.45,0],[1.32,2.45,.08],31,flecha,1.3),A([2.3,1.7,4.4],[2.0,2.25,3.1],[.95,2.45,0],[1.33,2.45,.08],32,flecha,1.25,-.07),A([.7,3.6,4.6],[1.45,2.8,3.3],[.8,2.45,0],[1.30,2.45,.08],32,flecha,1.25,.05),
      A([1.7,4.1,2.6],[1.6,3.3,2.5],[1.10,2.45,0],[1.28,2.45,.05],36,flecha,1.2),
      A([.42,2.45,5.8],[1.15,2.45,3.7],[.55,2.45,0],[1.28,2.45,.08],31,flecha,1.2),
      A([3.1,2.95,2.9],[2.6,2.65,2.6],[1.1,2.45,0],[1.30,2.45,.08],33,flecha,1.2,.05),
      A([1.57,1.0,3.6],[1.57,1.7,3.0],[1.05,2.40,0],[1.30,2.45,.08],33,flecha,1.2),A([-.7,2.6,3.4],[.6,2.55,3.2],[.60,2.45,0],[1.25,2.45,.08],34,flecha,1.2,.04),A([2.7,3.6,3.6],[2.1,2.9,3.0],[.9,2.45,0],[1.30,2.45,.08],32,flecha,1.2,-.05)],
    golpe:[A([1.0,1.2,7.2],[.8,1.1,8.2],[0,2.2,0],[.03,2.15,0],42,[-.4,2.3,.4],.45,.04),A([-1.3,1.3,7.2],[-1.1,1.2,8.2],[0,2.2,0],[.03,2.15,0],42,[-.4,2.3,.4],.45,-.04),
      A([0,.7,7.0],[0,.9,8.0],[0,2.2,0],[.02,2.15,0],44,[-.4,2.3,.4],.45),
      A([.2,3.9,7.2],[.2,3.4,8.0],[0,2.2,0],[.02,2.15,0],42,[-.4,2.3,.4],.45,.05),
      A([2.0,2.3,7.4],[1.5,2.2,8.2],[.1,2.2,0],[.05,2.15,0],42,[-.4,2.3,.4],.45,.05),A([-2.2,3.3,7.2],[-1.6,2.8,8.0],[0,2.2,0],[.02,2.15,0],42,[-.4,2.3,.4],.45,-.05)],
    fiesta:[A([-.4,1.9,5.4],[-.7,2.05,4.9],[-1.12,2.34,.3],[-1.14,2.36,.3],34,cara,.8),A([-2.6,1.8,5.1],[-2.1,2.0,4.8],[-1.15,2.34,.3],[-1.14,2.36,.3],35,cara,.8,.04),
      A([-1.2,.85,5.6],[-1.2,1.0,5.2],[-1.15,2.20,.4],[-1.15,2.25,.4],38,cara,.8),
      A([-.9,2.6,5.0],[-1.0,2.55,4.5],[-1.15,2.42,.4],[-1.16,2.44,.4],33,cara,.9),
      A([.6,2.2,5.4],[.1,2.3,5.0],[-1.0,2.36,.4],[-1.05,2.38,.4],35,cara,.85,-.04),
      A([-1.2,2.2,4.6],[-1.2,2.2,5.6],[-1.15,2.36,.4],[-1.12,2.30,.4],36,cara,.9),A([-3.0,2.6,4.6],[-2.4,2.5,4.7],[-1.12,2.34,.4],[-1.14,2.36,.4],35,cara,.85,-.05),A([.1,1.2,5.2],[-.4,1.5,5.0],[-1.10,2.30,.4],[-1.12,2.32,.4],37,cara,.85,.05)],
    regalo:[A([2.4,.85,6.0],[1.75,1.25,5.3],[.75,1.15,1.4],[.68,1.32,1.4],35,premio,1.1,-.04),A([-.8,1.4,5.9],[-.1,1.6,5.4],[.74,1.2,1.4],[.66,1.34,1.4],34,premio,1.1,.04),A([.9,2.6,6.0],[.8,1.9,5.5],[.70,1.15,1.4],[.66,1.32,1.4],34,premio,1.1),
      A([.9,.55,5.6],[.8,.85,5.2],[.70,1.30,1.4],[.66,1.40,1.4],37,premio,1.0),
      A([2.6,2.3,5.4],[1.9,2.0,5.2],[.72,1.15,1.4],[.66,1.32,1.4],35,premio,1.1,.05),
      A([.7,1.5,4.6],[.7,1.5,5.8],[.70,1.45,1.4],[.68,1.32,1.4],36,premio,1.0),A([3.0,1.4,4.8],[2.2,1.5,5.2],[.74,1.25,1.4],[.68,1.34,1.4],35,premio,1.1,-.06),A([-.9,2.5,5.6],[-.2,2.1,5.5],[.68,1.20,1.4],[.66,1.32,1.4],35,premio,1.05,.04)],
    heroe:[A([1.1,1.8,9.6],[.3,2.1,9.0],[.0,2.0,.2],[.02,2.05,.2],39.5,[-.2,2,1.0],.55),A([-2.2,1.9,9.2],[-1.0,2.1,9.0],[.0,2.0,.2],[.02,2.05,.2],39.5,[-.2,2,1.0],.55),A([.4,3.7,9.0],[.3,2.4,9.0],[.0,2.1,.2],[.02,2.05,.2],39.5,[-.2,2,1.0],.55),
      A([0,.9,9.0],[.02,1.5,9.0],[0,2.05,.2],[.02,2.05,.2],40,[-.2,2,1.0],.55),
      A([2.4,3.0,9.0],[.9,2.4,9.0],[0,2.0,.2],[.02,2.05,.2],39.5,[-.2,2,1.0],.55,-.04),
      A([-1.0,2.3,6.0],[.0,2.15,9.1],[-.7,2.2,.3],[.02,2.05,.2],39.5,[-.2,2,1.0],.55),
      A([3.0,1.6,8.4],[.8,2.1,9.0],[.2,2.0,.2],[.02,2.05,.2],39.5,[-.2,2,1.0],.55,.05),A([-2.6,3.2,8.6],[-.6,2.3,9.0],[0,2.0,.2],[.02,2.05,.2],39.5,[-.2,2,1.0],.55,.04),A([.7,1.6,5.8],[.05,2.15,9.1],[.5,1.7,.6],[.02,2.05,.2],39.5,[-.2,2,1.0],.55)]};
  Object.assign(L,N);
  // personajes más pequeños o cabezones: la cámara se acomoda en los planos donde ella es la protagonista
  if(aj.leja!==1)for(const k of['saluda','invita','emocion','nervio','fiesta','adios'])for(const s of L[k])for(const[p,m]of[['a','c'],['b','d']]){const d=V().copy(s[p]).sub(s[m]),lej=Math.min(aj.leja,Math.max(1,(aj.max||8.6)/Math.max(d.length()*s.v/24,1)));d.multiplyScalar(lej);s[m].y+=aj.dy;s[p].copy(s[m]).add(d);s[p].y=Math.max(s[p].y,.3)}
  // cuerpo entero: para ver el baile, los saltos y los accesorios (siempre son las 3 últimas de cada lista)
  for(const k of['saluda','invita','emocion','nervio','fiesta'])L[k].push(A([-.85,1.95,7.1],[-.92,1.95,6.5],[-.92,1.76,.5],[-.95,1.74,.5],31,cara,.5),A([-2.7,1.0,6.3],[-2.1,1.2,6.1],[-.95,1.76,.5],[-.95,1.76,.5],32.5,cara,.5,.03),A([1.3,1.9,6.5],[.7,1.95,6.3],[-.82,1.76,.5],[-.88,1.76,.5],32.5,cara,.5,-.03));
  // ella usando el premio: 0-3 cerca, 4-6 de cuerpo entero (premios grandes)
  L.uso=[A([-.75,2.25,5.7],[-.85,2.22,5.2],[-.94,1.86,.5],[-.95,1.90,.5],31,cara,.5),A([-2.5,2.15,5.3],[-2.2,2.2,5.0],[-.93,1.86,.5],[-.94,1.90,.5],31,cara,.5,.02),A([.5,2.3,5.5],[.2,2.25,5.2],[-.90,1.86,.5],[-.94,1.90,.5],31,cara,.5,-.02),A([-1.1,1.5,5.4],[-1.0,1.75,5.1],[-.92,1.90,.5],[-.94,1.90,.5],31.5,cara,.5),
    A([-.6,2.3,7.2],[-.8,2.2,6.7],[-.96,1.98,.5],[-.98,2.0,.5],32,cara,.5),A([-2.9,1.9,6.5],[-2.3,2.0,6.5],[-1.0,1.98,.5],[-1.0,2.0,.5],32.5,cara,.5,.02),A([1.1,2.2,6.7],[.6,2.2,6.7],[-.92,1.98,.5],[-.96,2.0,.5],32.5,cara,.5,-.02)];
  const nada={};
  return(now,t,T0,TW,END,on,va=nada)=>{
    // el final no se queda en una sola toma: abre, se acerca a ella y vuelve a abrir
    const cola=i=>{const d=END-i;return d<4.2?[['heroe',i,END+1,va.heroe]]:[['heroe',i,i+d*.36,va.heroe],['adios',i+d*.36,i+d*.68,va.adios],['heroe',i+d*.68,END+1,((va.heroe||0)+4)%9]]};
    let k='idle',a=0,b=1,n=0;if(on){const g=va.giro||0,q=[['entra',0,1.45,va.entra],...(T0>5.6?[['saluda',1.45,1.45+(T0-2.4)*.5,va.saluda],['invita',1.45+(T0-2.4)*.5,T0-.95,va.invita]]:[['saluda',1.45,T0-.95,va.saluda]]),['agarra',T0-.95,T0+.6,va.agarra],['giro',T0+.6,T0+1.8,g],['emocion',T0+1.8,T0+4.4,va.emocion],...(va.nervio!=null?[['nervio',T0+4.4,T0+5.75,va.nervio],['suspenso',T0+5.75,TW,va.suspenso]]:[['suspenso',T0+4.4,TW,va.suspenso]]),
      ...(va.final===3?[['golpe',TW,TW+.5,va.golpe],['regalo',TW+.5,TW+2.0,va.regalo],['heroe',TW+2.0,(TW+END-.3)/2,va.heroe],['adios',(TW+END-.3)/2,END-2.3,(va.adios+3)%6],['adios',END-2.3,END+1,va.adios]]:va.final===4?[['fiesta',TW,TW+1.2,va.fiesta],['regalo',TW+1.2,TW+2.6,va.regalo],['adios',TW+2.6,(TW+END+.4)/2,va.adios],['adios',(TW+END+.4)/2,END-2.2,(va.adios+3)%6],['heroe',END-2.2,END+1,va.heroe]]:va.final===1?[['fiesta',TW,TW+1.25,va.fiesta],['regalo',TW+1.25,TW+2.7,va.regalo],...cola(TW+2.7)]:va.final===2?[['golpe',TW,TW+.45,va.golpe],...cola(TW+.45)]:[['golpe',TW,TW+.5,va.golpe],['regalo',TW+.5,TW+2.05,va.regalo],...cola(TW+2.05)])];if(va._u){for(let i=q.length;i--;)if(q[i][1]>va._u-.5)q.splice(i,1);const m=va._u+(END-va._u)*.56,w=va._an?4:0,c=va.uso||0;q.push(['uso',va._u-.05,m,w+c%(w?3:4)],['uso',m,END+1,w?4+(c+1)%3:(c+2)%4])}
      for(const x of q)if(t>=x[1])[k,a,b,n=0]=x}
    const s=L[k][n||0]||L[k][0],u=on?cl((t-a)/(b-a),0,1):0,e=k==='golpe'||k==='heroe'||k==='adios'||k==='regalo'||k==='fiesta'||k==='uso'?1-(1-u)**3:k==='suspenso'?u*u*(3-2*u):u,tr=t-T0,tw=t-TW;
    p.lerpVectors(s.a,s.b,e);m.lerpVectors(s.c,s.d,e);
    const mano=on?.012:.02,gol=on?(tr>0?.11*Math.exp(-tr*5):0)+(tw>0?.2*Math.exp(-tw*7):0)+(k==='giro'?.022:0):0; // cámara en mano y temblor en los golpes
    p.x+=mano*(Math.sin(now*1.1)+.6*Math.sin(now*2.3+1))+gol*Math.sin(now*71);p.y+=mano*(Math.sin(now*1.4+2)+.5*Math.sin(now*2.9))+gol*Math.sin(now*83+1);if(!on)p.x+=.35*Math.sin(now*.3);
    cam.position.copy(p);cam.fov=s.v-(k==='saluda'?1.5*u:0);cam.up.set(Math.sin(s.giro*(1-.5*e)),Math.cos(s.giro*(1-.5*e)),0);cam.lookAt(m);cam.updateProjectionMatrix();f.copy(s.foco);
    return{plano:k,u,foco:f.distanceTo(p),ap:s.ap,golpe:tw>0?Math.exp(-tw*9):0,zoom:(tr>0?.5*Math.exp(-tr*6):0)+(tw>0?.8*Math.exp(-tw*6):0)}}}

// Lente y color
export const ajuste={dof:true};
export function lente(R,S,cam){
  const q=new T.Mesh(new T.PlaneGeometry(2,2)),E=new T.Scene,O=new T.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;E.add(q);
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',sh=(fs,u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 v;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false}),rt=(s=0)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:s,depthBuffer:s>0,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const base=rt(4);base.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);const m1=rt(),m2=rt(),b1=rt(),b2=rt(),c1=rt(),c2=rt(),px=new T.Vector2,U={value:0};
  const coc='uniform sampler2D z;uniform vec4 L;float D(vec2 p){float d=texture2D(z,p).x;return L.x*L.y/(L.y-d*(L.y-L.x));}float K(vec2 p){float d=D(p);return clamp(abs(d-L.z)/d*L.w,0.,1.);}',L={value:new T.Vector4(.5,60,8,1)},z={value:base.depthTexture};
  const N=LOW?14:22;
  const f1=sh(coc+'uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(14.));gl_FragColor=vec4(c,K(v));}',{t:{value:base.texture},z,L});
  const f2=sh(`uniform sampler2D t;uniform vec2 p;void main(){vec4 o=texture2D(t,v);float r=o.a;for(int i=0;i<6;i++){float a=float(i)*1.047;r=max(r,texture2D(t,v+vec2(cos(a),sin(a))*p*9.).a*.85);}vec3 s=o.rgb;float w=1.;for(int i=1;i<${N};i++){float f=sqrt(float(i)/${N}.),a=float(i)*2.39996;vec2 q=vec2(cos(a),sin(a))*f*r*11.;vec4 c=texture2D(t,v+q*p);float k=smoothstep(0.,.18,c.a-f*r*.55+.1)*(1.+dot(c.rgb,vec3(.12)));s+=c.rgb*k;w+=k;}gl_FragColor=vec4(s/w,r);}`,{t:{value:m1.texture},p:{value:V(0,0,0)}});
  const fb=sh('uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.1,2.6,l),1.);}',{t:{value:m1.texture}});
  const fg=sh('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.2270;c+=(texture2D(t,v+d*1.3846).rgb+texture2D(t,v-d*1.3846).rgb)*.3162;c+=(texture2D(t,v+d*3.2308).rgb+texture2D(t,v-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2}});
  const ff=sh(coc+`uniform sampler2D t,m,b,c;uniform float zo,fl,dof;uniform vec2 px;
    vec3 neutro(vec3 c){float s=.8-.04,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float e=1.-s,n=1.-e*e/(p+e-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
    vec3 toma(vec2 p){vec3 a=min(texture2D(t,p).rgb,vec3(20.));if(dof>0.){vec4 s=texture2D(m,p)*.36+(texture2D(m,p+px)+texture2D(m,p-px)+texture2D(m,p+vec2(px.x,-px.y))+texture2D(m,p-vec2(px.x,-px.y)))*.16;a=mix(a,s.rgb,smoothstep(.03,.16,s.a));}return a;}
    void main(){vec2 q=v-.5;float r=dot(q,q);vec3 a;if(zo>.01){a=vec3(0.);for(int i=0;i<8;i++)a+=toma(v-q*zo*.13*float(i)/7.);a/=8.;}else{a=toma(v);vec2 k=q*r*.006;a.r=mix(a.r,toma(v+k).r,.8);a.b=mix(a.b,toma(v-k).b,.8);}
      a+=texture2D(b,v).rgb*.42+texture2D(c,v).rgb*.5;a*=.93;a*=1.-r*1.15;a+=fl*vec3(1.,.92,.75);
      a=neutro(a);float l=dot(a,vec3(.2126,.7152,.0722));a=mix(a,a*a*(3.-2.*a),.55);a+=mix(vec3(-.004,.002,.014),vec3(.012,.005,-.008),smoothstep(.1,.8,l));a=mix(vec3(l),a,.99);a=clamp(a,0.,1.);
      a=mix(a*12.92,1.055*pow(a,vec3(1./2.4))-.055,step(.0031308,a));gl_FragColor=vec4(a,1.);}`,{t:{value:base.texture},m:{value:m2.texture},b:{value:b1.texture},c:{value:c1.texture},z,L,zo:U,fl:{value:0},dof:{value:1},px:{value:new T.Vector2}});
  let W=0;const pasa=(m,o)=>{q.material=m;R.setRenderTarget(o);R.render(E,O)};
  const des=(a,b,w,h)=>{fg.uniforms.t.value=a.texture;fg.uniforms.d.value.set(1/w,0);pasa(fg,b);fg.uniforms.t.value=b.texture;fg.uniforms.d.value.set(0,1/h);pasa(fg,a)};
  return c=>{R.getDrawingBufferSize(px);const w=px.x,h=px.y,h2=[w>>1,h>>1];if(W!==w){W=w;base.setSize(w,h);m1.setSize(...h2);m2.setSize(...h2);b1.setSize(w>>2,h>>2);b2.setSize(w>>2,h>>2);c1.setSize(w>>4,h>>4);c2.setSize(w>>4,h>>4);ff.uniforms.px.value.set(1.6/(w>>1),1.6/(h>>1));f2.uniforms.p.value={x:1/w*2*(w/1080),y:1/h*2*(w/1080)}}
    L.value.set(cam.near,cam.far,c.foco,c.ap*1.25);const dof=false; // sin desenfoque: los productos Icom del fondo deben leerse
    ff.uniforms.dof.value=dof?1:0;U.value=c.zoom;ff.uniforms.fl.value=c.golpe*.55;
    R.setRenderTarget(base);R.clear();R.render(S,cam);pasa(f1,m1);if(dof)pasa(f2,m2);fb.uniforms.t.value=m1.texture;pasa(fb,b1);des(b1,b2,w>>2,h>>2);fg.uniforms.t.value=b1.texture;fg.uniforms.d.value.set(1.5/(w>>4),0);pasa(fg,c2);fg.uniforms.t.value=c2.texture;fg.uniforms.d.value.set(0,1.5/(h>>4));pasa(fg,c1);des(c1,c2,w>>4,h>>4);pasa(ff,null)}}
