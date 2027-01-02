// La chica: cuerpo humano real (base libre CC0 de MakeHuman), uniforme, pelo por mechones y piel fotográfica.
// chica.bin y tex/ se arman con fuente/persona (Blender + Python).
import * as T from './lib/three.module.min.js';
import {LOW} from './prizes.js';
import {relieve,trae} from './cine.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=T.MathUtils.clamp,mix=T.MathUtils.lerp,Q=()=>new T.Quaternion,ESC=1.6;
async function cargar(cual){
  const b=await trae(cual+'.bin'),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,G={},lin=new Uint16Array(256);for(let i=0;i<256;i++){const c=i/255;lin[i]=(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*65535}
  for(const k in h){if(k==='_')continue;const e=h[k],g=new T.BufferGeometry,q=new Uint16Array(b,o+e.p,e.n*3),P=new Float32Array(e.n*3);for(let i=0;i<P.length;i++)P[i]=e.lo[i%3]+q[i]/65535*e.e[i%3];g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o+e.no,e.n*4),4,true));
    if(e.c!=null){const c=new Uint8Array(b,o+e.c,e.n*4),L=new Uint16Array(e.n*4);for(let i=0;i<L.length;i++)L[i]=i%4===3?65535:lin[c[i]];g.setAttribute('color',new T.BufferAttribute(L,4,true))}
    if(e.g!=null)g.setAttribute('hebra',new T.BufferAttribute(new Int8Array(b,o+e.g,e.n*4),4,true));
    g.setIndex(new T.BufferAttribute(new(e.b?Uint32Array:Uint16Array)(b,o+e.i,e.t),1));
    {const q=new Uint16Array(b,o+e.u,e.n*2),U=new Float32Array(e.n*2);for(let i=0;i<U.length;i++)U[i]=e.ul[i%2]+q[i]/65535*e.ue[i%2];g.setAttribute('uv',new T.BufferAttribute(U,2))}
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o+e.j,e.n*4),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o+e.w,e.n*4),4,true));
    if(e.m){g.morphAttributes.position=e.m.map(m=>{const D=new Float32Array(e.n*3);if(m>=0){const q=new Int16Array(b,o+m,e.n*3);for(let i=0;i<D.length;i++)D[i]=q[i]/32767*e.ms}return new T.BufferAttribute(D,3)});g.morphTargetsRelative=true;if(e.mn)g.morphAttributes.normal=e.mn.map(m=>{const D=new Float32Array(e.n*3);if(m>=0){const q=new Int8Array(b,o+m,e.n*3);for(let i=0;i<D.length;i++)D[i]=q[i]/127*2}return new T.BufferAttribute(D,3)})}
    G[k]=g}
  return[G,h._]}
const tex=(f,al)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const t=new T.Texture(i);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.premultiplyAlpha=false;t.needsUpdate=true;ok(t)};i.onerror=()=>no(Error('textura '+f));i.src='tex/'+f+(al?'.webp':'.jpg')+'?v=16'});
// Personajes: 'chica' (persona real), 'peli' (tipo película) y 'mini' (muñequita). f: tamaño · alto: cuánto sube · x: dónde se para · gA: por dónde agarra la ruleta · leja, dy, dx: ajuste de cámara en primeros planos
export const PERSONAJES={chica:{f:1,alto:0,x:-1.2,gA:158,leja:1,dy:0},peli:{f:.90,alto:-.163,x:-1.17,gA:176,leja:1.30,dy:-.13,muneca:1},mini:{f:.86,alto:-.25,x:-1.10,gA:208,leja:1.62,dy:-.20,banco:.45,muneca:1}};
export async function makeGirl(logo,cual='chica'){const doll=cual!=='chica';
  const nom=doll?[]:['piel','polo','jean','zapa','ojos','dien','leng'],nal=doll?['icom']:['pest','ceja','pelo','icom'],[[G,H],...ts]=await Promise.all([cargar(cual),...nom.map(f=>tex(f)),...nal.map(f=>tex(f,1))]),X={};[...nom,...nal].forEach((k,i)=>X[k]=ts[i]);
  const g=new T.Group,cu=new T.Group;cu.scale.setScalar(ESC);g.add(cu);
  // ---- huesos ----
  const B={},W0={},bs=H.huesos.map(([n,p,x,y,z])=>{const b=new T.Bone;b.name=n;B[n]=b;W0[n]=V(x,y,z);return b});H.huesos.forEach(([n,p],i)=>{const q=W0[n];if(p<0){bs[i].position.copy(q);cu.add(bs[i])}else{bs[i].position.copy(q).sub(W0[H.huesos[p][0]]);bs[p].add(bs[i])}});
  cu.updateMatrixWorld(true);const sk=new T.Skeleton(bs,H.huesos.map(([n,,x,y,z])=>new T.Matrix4().makeTranslation(-x,-y,-z))),I4=new T.Matrix4,caras=[];
  // la camisa de las muñecas se esculpió con los brazos abajo: su reposo es otro
  const skA=doll?new T.Skeleton(bs,H.huesos.map(([n,,x,y,z])=>{const m=new T.Matrix4().makeTranslation(x,y,z);if(n==='upperarm_l'||n==='upperarm_r'){m.multiply(new T.Matrix4().makeRotationZ(n==='upperarm_l'?-H.inc:H.inc))}return m.invert()})):null;
  const pon=(k,m,som=true,sk_=sk)=>{const o=new T.SkinnedMesh(G[k],m);o.frustumCulled=false;o.castShadow=som;o.receiveShadow=true;cu.add(o);o.bind(sk_,I4);if(G[k].morphAttributes.position){o.morphTargetInfluences=H.gestos.map(()=>0);caras.push(o.morphTargetInfluences)}return o};
  // ---- materiales ----
  const poro=relieve(256,(x,y)=>{let s=0;for(let i=1;i<7;i++)s+=Math.sin(x*6.283*(9*i)+i*2.1+3*Math.sin(y*6.283*(5+i)))*Math.sin(y*6.283*(10*i)+i*1.7+2*Math.sin(x*6.283*(4+i)));return s*.11},.42,1,1);poro.repeat.set(22,22);
  const piel=new T.MeshStandardMaterial(doll?{vertexColors:true,roughness:.52}:{map:X.piel,vertexColors:true,color:new T.Color(1.16,1.27,1.38),roughness:.46,normalMap:poro,normalScale:new T.Vector2(.22,.22)});
  piel.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float nl=dot(geometryNormal,directLight.direction);vec3 w=vec3(.30,.16,.12);vec3 irradiance=clamp((nl+w)/((1.+w)*(1.+w)),0.,1.)*1.08*directLight.color;').replace('reflectedLight.directSpecular += irradiance *','reflectedLight.directSpecular += dotNL * directLight.color *')).replace('#include <opaque_fragment>','{float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2);outgoingLight+=diffuseColor.rgb*vec3(1.,.80,.70)*f*.22+diffuseColor.rgb*vec3(.13,.11,.105);}\n#include <opaque_fragment>')};
  const borde=(m,c,k)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=(diffuseColor.rgb*.8+vec3(${c}))*f*${k};}\n#include <opaque_fragment>`)};return m};
  const pique=relieve(64,(x,y)=>{const a=(x*4)%1-.5,b=(y*4+(Math.floor(x*4)%2)*.5)%1-.5;return Math.max(0,1-(a*a+b*b)*5)},1.0,46,46),sarga=relieve(64,(x,y)=>.5+.5*Math.sin((x*8+y*8)*6.283),.7,60,60);
  let ligero=()=>{},iris=null,par_=null;
  if(doll){
    pon('piel',piel);pon('brazos',piel);const tela=(o={})=>borde(new T.MeshStandardMaterial({vertexColors:true,roughness:.86,normalMap:sarga,normalScale:new T.Vector2(.10,.10),side:T.DoubleSide,...o}),'.03,.04,.05','.20');sarga.repeat.set(30,30);
    pon('polo',tela(),true,skA);pon('vivo',new T.MeshStandardMaterial({color:0x6cacd6,roughness:.85}),false,skA);pon('pant',tela());pon('zapa',new T.MeshPhysicalMaterial({vertexColors:true,roughness:.38,clearcoat:.4}));
    pon('icom',new T.MeshStandardMaterial({map:X.icom,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}),false,skA);pon('logo',new T.MeshStandardMaterial({map:logo.color,transparent:true,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2}),false,skA);
    // ojos: blanco, iris que se mueve con la mirada y dos brillos fijos
    iris={value:new T.Vector2};par_={value:0};const Q_=H.eq,n4=x=>x.toFixed(4);const RI=H.mini?.300:.262,PU=H.mini?.165:.125,mo=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.25,clearcoat:1,clearcoatRoughness:.04});mo.defines={USE_UV:''};
    mo.onBeforeCompile=s=>{s.uniforms.mir=iris;s.uniforms.par=par_;s.fragmentShader='uniform vec2 mir;uniform float par;float tapa;\n'+s.fragmentShader.replace('#include <map_fragment>',`float der=step(1.5,vUv.x);vec2 w_=vec2(vUv.x-2.*der,vUv.y)-.5,e_=(w_-mir)*vec2(1.,${H.mini?'.86':'.93'});float r_=length(e_),b_=smoothstep(-.02,-.30,e_.y);vec3 ir=mix(vec3(.095,.032,.012),vec3(.46,.20,.065),b_)*(1.+.12*sin(atan(e_.y,e_.x)*38.));ir=mix(ir,vec3(.022,.008,.005),smoothstep(${(RI-.050).toFixed(3)},${(RI-.012).toFixed(3)},r_));ir=mix(vec3(.004),ir,smoothstep(${(PU-.012).toFixed(3)},${(PU+.012).toFixed(3)},r_));
      diffuseColor.rgb=mix(ir,vec3(.93,.92,.91),smoothstep(${(RI-.008).toFixed(3)},${(RI+.010).toFixed(3)},r_));diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.45,.46),smoothstep(.10,.40,w_.y));{float x_=(der>.5?-w_.x:w_.x)*.6-.015,z_=w_.y*.6+.005,t_=${n4(Q_[3])}-${n4(Q_[4])}*x_*x_+${n4(Q_[5])}*x_,o_=${n4(Q_[6])}+${n4(Q_[7])}*x_*x_+${n4(Q_[8])}*x_+.035,l_=mix(t_+.01,o_,par);tapa=smoothstep(-.004,.006,z_-l_);float plg=exp(-pow((z_-l_-.075)/.016,2.))*par;diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*exp(-max(l_-z_,0.)/.03)),vec3(.86,.50,.33)*(1.-.22*plg),tapa);}`)
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-tapa;material.roughness=mix(material.roughness,.6,tapa);').replace('#include <opaque_fragment>',`{float dr=step(1.5,vUv.x);vec2 h_=vec2(vUv.x-2.*dr,vUv.y)-.5-mir*.55;float k_=1.-smoothstep(.062,.074,length(h_-vec2(-.085,.115)));k_+=.8*(1.-smoothstep(.026,.036,length(h_-vec2(.095,-.115))));outgoingLight=mix(outgoingLight+diffuseColor.rgb*.10,vec3(1.25),clamp(k_,0.,1.)*(1.-tapa));}\n#include <opaque_fragment>`)};pon('ojos',mo,false);
    pon('boca',new T.MeshStandardMaterial({color:0x6e1a22,roughness:.8,emissive:0x3a0a10}),false);pon('dien',new T.MeshPhysicalMaterial({color:0xfaf6f0,roughness:.25,clearcoat:.5,emissive:0x4a4642}),false);pon('leng',new T.MeshStandardMaterial({color:0xe0636b,roughness:.45,emissive:0x4a1418}),false);
    pon('labio',new T.MeshPhysicalMaterial({vertexColors:true,roughness:.42,clearcoat:.35,clearcoatRoughness:.3}),false);
    pon('pest',new T.MeshStandardMaterial({color:0x140a08,roughness:.55}),false);pon('ceja',new T.MeshStandardMaterial({color:0x4a2a1c,roughness:.75}),false);
    pon('pelo',borde(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.46,clearcoat:.22,clearcoatRoughness:.35}),'.05,.035,.03','.35'));
  }else{
  pon('piel',piel);pon('polo',borde(new T.MeshStandardMaterial({map:X.polo,vertexColors:true,roughness:.80,normalMap:sarga,normalScale:new T.Vector2(.09,.09),side:T.DoubleSide}),'.03,.04,.05','.22'));
  pon('jean',borde(new T.MeshStandardMaterial({map:X.jean,vertexColors:true,roughness:.88,normalMap:sarga,normalScale:new T.Vector2(.09,.09),side:T.DoubleSide}),'.03,.04,.05','.22'));pon('zapa',new T.MeshStandardMaterial({map:X.zapa,vertexColors:true,roughness:.55}));
  pon('icom',new T.MeshStandardMaterial({map:X.icom,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}),false);pon('logo',new T.MeshStandardMaterial({map:logo.color,transparent:true,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2}),false);
  pon('ojos',new T.MeshPhysicalMaterial({map:X.ojos,color:new T.Color(1.35,1.32,1.3),roughness:.35,clearcoat:1,clearcoatRoughness:.03,emissiveMap:X.ojos,emissive:0x2a2826}),false);pon('dien',new T.MeshStandardMaterial({map:X.dien,color:new T.Color(.80,.75,.68),roughness:.22}),false);pon('leng',new T.MeshStandardMaterial({map:X.leng,color:0x8a4244,roughness:.45}),false);
  pon('pest',new T.MeshStandardMaterial({map:X.pest,color:0x1a100c,roughness:.6,transparent:true,depthWrite:false,side:T.DoubleSide}),false).renderOrder=2;pon('ceja',new T.MeshStandardMaterial({map:X.ceja,color:0x8a7468,roughness:.8,opacity:.82,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),false).renderOrder=2;
  // pelo: brillo a lo largo de cada hebra (Kajiya-Kay), con dos reflejos
  const pelo=new T.MeshStandardMaterial({map:X.pelo,color:new T.Color(1.75,1.6,1.5),vertexColors:true,roughness:.62,alphaTest:.16,alphaToCoverage:true,side:T.DoubleSide});
  pelo.onBeforeCompile=s=>{s.vertexShader='attribute vec4 hebra;varying vec3 vHebra;\n'+s.vertexShader.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvec3 hb=hebra.xyz;\n#ifdef USE_SKINNING\nhb=(skinMatrix*vec4(hb,0.)).xyz;\n#endif\nvHebra=normalize(normalMatrix*hb);');
    s.fragmentShader='varying vec3 vHebra;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.22;\n#include <opaque_fragment>').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularF90=.12;material.specularColor*=.6;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace(/reflectedLight\.directSpecular \+= irradiance \* BRDF_GGX[^;]*;/,`{vec3 h=normalize(directLight.direction+geometryViewDir);float ru=material.diffuseColor.g*1.0;vec3 a=normalize(vHebra+geometryNormal*(.10+ru)),b=normalize(vHebra+geometryNormal*(-.16+ru));float x=dot(a,h),y=dot(b,h),k=smoothstep(-.25,.35,dot(geometryNormal,directLight.direction));reflectedLight.directSpecular+=directLight.color*k*(pow(sqrt(max(0.,1.-x*x)),110.)*.070*vec3(1.,.86,.70)+pow(sqrt(max(0.,1.-y*y)),26.)*.16*material.diffuseColor*3.);}`))};
  const mp=pon('pelo',pelo);mp.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:X.pelo,alphaTest:.4});ligero=k=>{G.pelo.setDrawRange(0,Math.floor(G.pelo.index.count*(k?.82:1)/3)*3);mp.castShadow=!k};ligero(false);
  }
  // ---- poses ---- torso, cabeza y cola son mandos: la pose se arma al final con todo junto
  const torso=new T.Group;torso.position.y=1.2;g.add(torso);const head=new T.Object3D,tail=new T.Object3D,brazo={};
  const q1=Q(),q2=Q(),q3=Q(),E=new T.Euler,M=new T.Matrix4,ax=V(),a=V(),b=V(),c=V(),e=V(),d=V(),p=V(),S=V(),t=V(),lk=V();
  const giraA=(n,x,y,z)=>B[n].quaternion.setFromEuler(E.set(x,y,z)),marco=(o,X,Y)=>{b.copy(Y).addScaledVector(X,-Y.dot(X)).normalize();c.crossVectors(X,b);return o.setFromRotationMatrix(M.makeBasis(X,b,c))};
  // k: qué tan cerrada · m: -1 pulgar arriba, 1 señala con el índice, 2 victoria
  const dedos=(l,k,ab,m=0)=>{const s=l==='l'?1:-1,up=cl(-m,0,1),ix=cl(m,0,1),me=cl(m-1,0,1);['index','middle','ring','pinky'].forEach((f,i)=>{const q=i===0?mix(k,.04,ix):i===1?mix(mix(k,.98,ix),.04,me):mix(k,.98,ix),k0=Math.max(q,.98*up),kk=k0*(1+.95*sm01(k0,.70,.95)),z=-s*(kk*(1+.12*i)),sep=me*(i===0?.16:i===1?-.10:0);giraA(`${f}_01_${l}`,0,-s*(ab*(1.5-i)*.10+sep),z*.75);giraA(`${f}_02_${l}`,0,0,z);giraA(`${f}_03_${l}`,0,0,z*.7)});const tk=mix(k,.9,ix)*(1-up),pu_=sm01(k,.70,.95)*(1-up);giraA(`thumb_01_${l}`,1.1*Math.max(ix,pu_),s*.6*Math.max(ix,pu_),0);giraA(`thumb_02_${l}`,0,-s*tk*mix(.25,.6,Math.max(ix,pu_)),-s*tk*.15);giraA(`thumb_03_${l}`,0,-s*tk*mix(.3,.6,Math.max(ix,pu_)),0)};
  // cuánto hay que correr un punto para que quede fuera del torso (óvalo que cambia con la altura) o de la cabeza
  const EJ=[0,0,0,0],ejeX=y=>mix(EJ[0],EJ[1],cl((y-.92)/.33,0,1.15)),ejeZ=y=>mix(EJ[2],EJ[3],cl((y-.92)/.33,0,1.15)); // el tronco se inclina: el óvalo va con él
  const PF0=[[.55,.214,.152,.045],[.80,.210,.155,.035],[.92,.186,.142,.035],[1.02,.150,.135,.035],[1.12,.155,.150,.040],[1.20,.155,.140,.035],[1.27,.120,.100,.015],[1.34,.060,.065,.010]],PF=doll?H.PF:PF0,CB=H.cab,E3=V(),libre=(q,r,s)=>{E3.set(0,0,0);if(CB){const c=V(q.x,q.y-CB[0],q.z-CB[1]),l=c.length(),m=CB[2]+r;if(l<m){const y=c.clone();if(c.z>-.05)c.z=Math.max(c.z,.35*l);E3.copy(c.normalize().multiplyScalar(m).sub(y));return}if(q.y>1.34)return}else if(q.y>1.36){const c=V(0,1.47,.045).sub(q).negate(),l=c.length(),m=.118+r;if(l<m)E3.copy(c).multiplyScalar((m-l)/Math.max(l,1e-4));return}
    let i=0;while(i<PF.length-2&&q.y>PF[i+1][0])i++;const A=PF[i],B=PF[i+1],u=cl((q.y-A[0])/(B[0]-A[0]),0,1),rx=mix(A[1],B[1],u)+r,rz=mix(A[2],B[2],u)+r,z=q.z-mix(A[3],B[3],u)-ejeZ(q.y),X_=q.x-ejeX(q.y),k=Math.cbrt(Math.abs(X_/rx)**3+Math.abs(z/rz)**3);if(k<1){const f=1/Math.max(k,.15)-1;E3.set(X_*f,0,z*f);if(z>-.02&&E3.z<0)E3.z=0;if(E3.x*s<0)E3.x*=.2}};
  // brazo por metas: muñeca en t, codo hacia pole, palma mirando a pal
  // 1) dónde quedan codo y muñeca sin tocar el cuerpo ni la cabeza; 2) las dos manos se apartan entre sí; 3) se giran los huesos
  const codo=m=>{const d=V().copy(m.t).sub(m.S),D=Math.min(d.length(),(m.L1+m.L2)*.994);d.normalize();const x=(m.L1*m.L1-m.L2*m.L2+D*D)/(2*D),h=Math.sqrt(Math.max(0,m.L1*m.L1-x*x)),p=V().copy(m.PL).addScaledVector(d,-m.PL.dot(d)).normalize();m.p=p;m.e=V().copy(m.S).addScaledVector(d,x).addScaledVector(p,h);m.w=V().copy(m.S).addScaledVector(d,D);m.f=V().copy(m.w).sub(m.e).normalize();
    // la muñeca se dobla para que la palma mire a donde debe (como al juntar las palmas)
    const n=V().copy(m.o.pal).normalize(),c_=cl(n.dot(m.f),-1,1);m.th=cl(-Math.asin(c_)*.85,-.85,.6)*(1-.65*sm01(m.o.cur,.45,.75));n.addScaledVector(m.f,-c_);if(n.lengthSq()<1e-4)m.th=0;else n.normalize();m.h=V().copy(m.f).multiplyScalar(Math.cos(m.th)).addScaledVector(n,Math.sin(m.th))};
  const aparta=(m,n)=>{for(let it=0;it<n;it++){{const q=V().copy(m.t).sub(m.S),D=q.length();if(D<.27)m.t.add(V(m.s*.55,0,.84).multiplyScalar((.27-D)*.8))} // la mano no pasa pegada al hombro: hace un arco
      codo(m);
      a.copy(m.S).lerp(m.e,.62);libre(a,.046,m.s);if(E3.lengthSq()>1e-9)m.PL.addScaledVector(E3,7);
      libre(m.e,.056,m.s);if(E3.lengthSq()>1e-9)m.PL.addScaledVector(E3,9);
      const pu=1-.55*Math.min(1,m.o.cur)*(1-cl(m.o.modo,0,1));for(const[k,r_]of[[.2,.054],[.45,.050],[.72,.045],[1,.038],[1.25,.032],[1+.75*pu,.022]]){if(k<=1)a.copy(m.e).lerp(m.w,k);else a.copy(m.w).addScaledVector(m.h,(k-1)*m.L2);libre(a,r_,m.s);if(E3.lengthSq()>1e-9)m.t.addScaledVector(E3,.75)}}codo(m)};
  function meta(l){const o=brazo[l];if(!o)return null;const up=B['upperarm_'+l],lo=B['lowerarm_'+l],ha=B['hand_'+l],m={o,l,s:l==='l'?1:-1,L1:Math.abs(lo.position.x),L2:Math.abs(ha.position.x),t:V().copy(o.t).applyMatrix4(torso.matrix).divideScalar(ESC),PL:V().copy(o.pole)};
    cu.updateWorldMatrix(false,false);up.parent.updateWorldMatrix(true,false);M.copy(cu.matrixWorld).invert().multiply(up.parent.matrixWorld);m.S=V().copy(up.position).applyMatrix4(M);M.extractRotation(M);m.q=Q().setFromRotationMatrix(M);aparta(m,8);return m}
  // puntos más cercanos entre dos tramos
  const cerca=(p1,q1_,p2,q2_)=>{const d1=V().copy(q1_).sub(p1),d2=V().copy(q2_).sub(p2),r=V().copy(p1).sub(p2),A=d1.dot(d1),E=d2.dot(d2),F=d2.dot(r),C=d1.dot(r),b_=d1.dot(d2),de=A*E-b_*b_;let u=de>1e-9?cl((b_*F-C*E)/de,0,1):.5,v=(b_*u+F)/E;if(v<0){v=0;u=cl(-C/A,0,1)}else if(v>1){v=1;u=cl((b_-C)/A,0,1)}return[V().copy(p1).addScaledVector(d1,u),V().copy(p2).addScaledVector(d2,v),u,v]};
  const separa=(x,y)=>{if(!x||!y)return;for(let it=0;it<6;it++){const L_=m=>.165*(1-.5*Math.min(1,m.o.cur)*(1-cl(m.o.modo,0,1))),q=(m,k)=>V().copy(m.w).addScaledVector(m.h,L_(m)*k),fr=sm01(-(x.o.pal.dot(y.o.pal)/(x.o.pal.length()*y.o.pal.length())),.35,.9);let mv=0;
      for(const[a1,a2,b1,b2,m_]of[[x.w,q(x,1),y.w,q(y,1),mix(.070,.044,fr)],[x.e,x.w,y.w,q(y,1),.070],[x.w,q(x,1),y.e,y.w,.070],[x.e,x.w,y.e,y.w,.078]]){const[c1,c2]=cerca(a1,a2,b1,b2),n=V().copy(c1).sub(c2),d=n.length();if(d>=m_)continue;if(d<1e-4)n.set(x.s,0,0);else n.divideScalar(d);
        // si ya se cruzaron, cada mano vuelve a su lado
        if(n.x*x.s<0){n.x=-n.x}n.x+=x.s*.35;n.normalize();const h=(m_-d)*.62;x.t.addScaledVector(n,h);y.t.addScaledVector(n,-h);mv=1}
      if(!mv)break;aparta(x,2);aparta(y,2)}};
  const sm01=(v,a_,b_)=>{v=cl((v-a_)/(b_-a_),0,1);return v*v*(3-2*v)};
  function gira(m){if(!m)return;const{o,l,s,S:S0,e:e0,w:w0,p:p0}=m,up=B['upperarm_'+l],lo=B['lowerarm_'+l],ha=B['hand_'+l];q1.copy(m.q);S.copy(S0);e.copy(e0);p.copy(p0);
    // marco en reposo: eje del brazo ±X, codo hacia -Z
    const r=marco(Q(),V(s,0,0),V(0,0,-1)).invert();a.copy(e).sub(S).normalize();const QU=marco(Q(),a,p).multiply(r);
    const f=V().copy(m.f),QL=marco(Q(),f,p).multiply(r);
    // giro de la palma: en reposo mira hacia abajo
    const n0=V(0,-1,0).applyQuaternion(QL),n1=o.pal.clone().addScaledVector(f,-o.pal.dot(f)).normalize();let g_=Math.atan2(c.crossVectors(n0,n1).dot(f),n0.dot(n1));if(o.g!=null){if(g_-o.g>Math.PI)g_-=Math.PI*2;else if(g_-o.g<-Math.PI)g_+=Math.PI*2}g_=cl(g_,-1.9,1.9);memo[l]=g_;
    const mu=q2.setFromAxisAngle(f,g_*.55).clone().multiply(QL),ma=q3.setFromAxisAngle(f,g_).clone().multiply(QL);
    o.dobla=m.th;if(o.dobla){const k=V().crossVectors(f,n1);ma.premultiply(q3.setFromAxisAngle(k,o.dobla))}
    up.quaternion.copy(q1.invert()).multiply(QU);lo.quaternion.copy(QU).invert().multiply(mu);ha.quaternion.copy(mu).invert().multiply(ma);dedos(l,o.cur,o.abr,o.modo)}
  const J={};H.gestos.forEach((n,i)=>J[n]=i);const pone=(n,v)=>caras.forEach(c=>c[J[n]]=v);
  const memo={},guarda=l=>(m,pole,pal,cur=.22,abr=.5,modo=0)=>{brazo[l]={g:memo[l],t:m.clone(),pole:pole.clone(),pal:pal.clone(),cur,abr,modo,dobla:0}};
  // ---- piernas ---- pier: cadera [x, baja, z], pies [x,y,z] (d: a la derecha de la pantalla), ladeo y giro de cadera, estira (aplasta o alarga). Los pies quedan plantados donde deben y las rodillas se doblan solas.
  const pier={x:0,baja:0,z:0,d:[0,0,0],i:[0,0,0],lad:0,gir:0,est:1,pit:0},cuP=cu.position.clone(),cuS=cu.scale.clone(),uu=V(),ww=V(),hh=V(),kk=V(),qA=Q(),qB=Q(),qP=Q();
  const pierna=(l,f)=>{const th=B['thigh_'+l],ca=B['calf_'+l],fo=B['foot_'+l],ox=f[0]-pier.x,oy=f[1]+pier.baja,oz=f[2]-pier.z;if(Math.abs(ox)+Math.abs(oy)+Math.abs(oz)+Math.abs(pier.lad)+Math.abs(pier.gir)<1e-5)return;
    // la pierna parte de su apoyo normal
    const T0=base_[l],A_=ca.position.length(),B_=fo.position.length();qP.copy(B.pelvis.quaternion).normalize();hh.copy(th.position).applyQuaternion(qP);uu.copy(T0.p).add(ww.set(ox,oy,oz)).sub(hh);const D=Math.min(uu.length(),(A_+B_)*.9995),x=(A_*A_-B_*B_+D*D)/(2*D),h=Math.sqrt(Math.max(0,A_*A_-x*x));uu.normalize();
    kk.set((l==='l'?1:-1)*.10+Math.max(-1,Math.min(1,f[0]*3)),0,1).addScaledVector(uu,-kk.dot(uu)).normalize();const kn=V().copy(hh).addScaledVector(uu,x).addScaledVector(kk,h),an=V().copy(hh).addScaledVector(uu,D);
    const gi=(o,de,a_,b_)=>{const Y0=V().copy(de).normalize(),Y1=V().copy(b_).sub(a_).normalize(),X0=V(1,0,0),f0=marco(Q(),Y0,V(0,0,1)),f1=marco(Q(),Y1,kk);return o.copy(f1).multiply(f0.invert())};
    gi(qA,ca.position,hh,kn);gi(qB,fo.position,kn,an);th.quaternion.copy(qP).invert().multiply(qA);ca.quaternion.copy(qA).invert().multiply(qB);
    qA.copy(qB).invert();qB.copy(T0.q).premultiply(q3.setFromAxisAngle(ww.set(1,0,0),Math.min(.7,Math.max(0,f[1])*4.2)));fo.quaternion.copy(qA).multiply(qB)},base_={l:{p:V(),q:Q()},r:{p:V(),q:Q()}};
  const piernas=()=>{const q=Q(),v=V();for(const l of['l','r']){const th=B['thigh_'+l],ca=B['calf_'+l],fo=B['foot_'+l],b0=base_[l];q.copy(B.pelvis.quaternion);b0.p.copy(th.position).applyQuaternion(q);q.multiply(th.quaternion);b0.p.add(v.copy(ca.position).applyQuaternion(q));q.multiply(ca.quaternion);b0.p.add(v.copy(fo.position).applyQuaternion(q));b0.q.copy(q).multiply(fo.quaternion)}
    const pe=B.pelvis.quaternion;if(pier.lad||pier.gir){const d=q3.setFromEuler(E.set(0,pier.gir,pier.lad)).clone();pe.premultiply(d);B.spine_01.quaternion.premultiply(d.invert())}pierna('l',pier.d);pierna('r',pier.i);
    const e=pier.est,an=1/Math.sqrt(e);cu.scale.set(cuS.x*an,cuS.y*e,cuS.z*an);cu.position.set(cuP.x+pier.x*ESC,cuP.y-pier.baja*ESC+.452*cuS.y*(1-e),cuP.z+pier.z*ESC)};
  return{ligero,pier,cu,ESC,cfg:PERSONAJES[cual],B,g,torso,head,tail,faces:Object.values(X),L:guarda('r'),R:guarda('l'),
    // labios: aa,ee,ih,oh,ou de 0 a 1 · par: párpado · son: sonrisa · mira: punto del mundo
    gesto(par,boca,son,mira,ceja=0,ap=0,man=0,efe=0,le=0){pone('mandi',man);if(doll){pone('efe',efe);pone('lengua',le)}
      pone('blink',doll?Math.min(1,par*1.05):par*1.22);if(par_)par_.value=Math.min(1,par*1.05);['aa','ee','ih','oh','ou'].forEach((n,i)=>pone(n,boca[i]));pone('smile',son);pone('cejas',ceja);pone('aprieta',ap);pone('abre',(doll?.9:.10)*(1-par));
      torso.updateMatrix();const r=torso.rotation;giraA('pelvis',0,0,.035-r.z*.12);giraA('spine_01',.02+r.x*.3,r.y*.3,-.045+r.z*.4);giraA('spine_02',r.x*.35,r.y*.35,-.01+r.z*.4);giraA('spine_03',-.02+r.x*.35,r.y*.35,.02+r.z*.32);B.spine_03.scale.setScalar(1);
      // apoyo en una pierna, la otra suelta
      giraA('thigh_l',-.02,0,-.135);giraA('calf_l',.03,0,.02);giraA('foot_l',-.01,.10,.08);giraA('thigh_r',-.20,-.05,.03);giraA('calf_r',.34,0,.03);giraA('foot_r',-.13,-.25,-.09);
      if(doll)piernas();
      const h=head.rotation;giraA('neck_01',h.x*.4,h.y*.4,h.z*.4+.01);giraA('head',h.x*.6,h.y*.6,h.z*.6);
      g.updateWorldMatrix(true,false);cu.updateMatrixWorld(true);{const P0=V(),P1=V();cu.updateWorldMatrix(true,true);B.pelvis.getWorldPosition(P0);B.spine_03.getWorldPosition(P1);cu.worldToLocal(P0);cu.worldToLocal(P1);EJ[0]=P0.x-W0.pelvis.x;EJ[1]=P1.x-W0.spine_03.x;EJ[2]=P0.z-W0.pelvis.z;EJ[3]=P1.z-W0.spine_03.z;const x=meta('l'),y=meta('r');separa(x,y);gira(x);gira(y)}
      const o=B.eye_l.parent;o.updateWorldMatrix(true,false);lk.copy(mira);o.worldToLocal(lk);if(iris){const y=(W0.eye_l.y-W0.head.y),dz=lk.z-(W0.eye_l.z-W0.head.z);iris.value.set(cl(Math.atan2(lk.x,dz)*.30,-.10,.10),cl(Math.atan2(lk.y-y,dz)*.30,-.07,.07))}else for(const n of['eye_l','eye_r']){const P=B[n].position;B[n].rotation.set(cl(-Math.atan2(lk.y-P.y,Math.hypot(lk.x-P.x,lk.z-P.z)),-.22,.22),cl(Math.atan2(lk.x-P.x,lk.z-P.z),-.30,.30),0)}
      cu.updateMatrixWorld(true)}}}
