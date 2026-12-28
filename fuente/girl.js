// La chica: cuerpo humano real (base libre CC0 de MakeHuman), uniforme, pelo por mechones y piel fotográfica.
// chica.bin y tex/ se arman con fuente/persona (Blender + Python).
import * as T from './lib/three.module.min.js';
import {LOW} from './prizes.js';
import {relieve} from './cine.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=T.MathUtils.clamp,mix=T.MathUtils.lerp,Q=()=>new T.Quaternion,ESC=1.6;
async function cargar(){
  const r=await fetch('chica.bin?v=11');if(!r.ok)throw Error('chica');const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,G={},lin=new Uint16Array(256);for(let i=0;i<256;i++){const c=i/255;lin[i]=(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*65535}
  for(const k in h){if(k==='_')continue;const e=h[k],g=new T.BufferGeometry,q=new Uint16Array(b,o+e.p,e.n*3),P=new Float32Array(e.n*3);for(let i=0;i<P.length;i++)P[i]=e.lo[i%3]+q[i]/65535*e.e[i%3];g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o+e.no,e.n*4),4,true));
    if(e.c!=null){const c=new Uint8Array(b,o+e.c,e.n*4),L=new Uint16Array(e.n*4);for(let i=0;i<L.length;i++)L[i]=i%4===3?65535:lin[c[i]];g.setAttribute('color',new T.BufferAttribute(L,4,true))}
    if(e.g!=null)g.setAttribute('hebra',new T.BufferAttribute(new Int8Array(b,o+e.g,e.n*4),4,true));
    g.setIndex(new T.BufferAttribute(new(e.b?Uint32Array:Uint16Array)(b,o+e.i,e.t),1));
    {const q=new Uint16Array(b,o+e.u,e.n*2),U=new Float32Array(e.n*2);for(let i=0;i<U.length;i++)U[i]=e.ul[i%2]+q[i]/65535*e.ue[i%2];g.setAttribute('uv',new T.BufferAttribute(U,2))}
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o+e.j,e.n*4),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o+e.w,e.n*4),4,true));
    if(e.m){g.morphAttributes.position=e.m.map(m=>{const D=new Float32Array(e.n*3);if(m>=0){const q=new Int16Array(b,o+m,e.n*3);for(let i=0;i<D.length;i++)D[i]=q[i]/32767*e.ms}return new T.BufferAttribute(D,3)});g.morphTargetsRelative=true}
    G[k]=g}
  return[G,h._]}
const tex=(f,al)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const t=new T.Texture(i);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.premultiplyAlpha=false;t.needsUpdate=true;ok(t)};i.onerror=()=>no(Error('textura '+f));i.src='tex/'+f+(al?'.webp':'.jpg')+'?v=11'});
export async function makeGirl(logo){
  const nom=['piel','polo','jean','zapa','ojos','dien','leng'],nal=['pest','ceja','pelo','icom'],[[G,H],...ts]=await Promise.all([cargar(),...nom.map(f=>tex(f)),...nal.map(f=>tex(f,1))]),X={};[...nom,...nal].forEach((k,i)=>X[k]=ts[i]);
  const g=new T.Group,cu=new T.Group;cu.scale.setScalar(ESC);g.add(cu);
  // ---- huesos ----
  const B={},W0={},bs=H.huesos.map(([n,p,x,y,z])=>{const b=new T.Bone;b.name=n;B[n]=b;W0[n]=V(x,y,z);return b});H.huesos.forEach(([n,p],i)=>{const q=W0[n];if(p<0){bs[i].position.copy(q);cu.add(bs[i])}else{bs[i].position.copy(q).sub(W0[H.huesos[p][0]]);bs[p].add(bs[i])}});
  cu.updateMatrixWorld(true);const sk=new T.Skeleton(bs,H.huesos.map(([n,,x,y,z])=>new T.Matrix4().makeTranslation(-x,-y,-z))),I4=new T.Matrix4,caras=[];
  const pon=(k,m,som=true)=>{const o=new T.SkinnedMesh(G[k],m);o.frustumCulled=false;o.castShadow=som;o.receiveShadow=true;cu.add(o);o.bind(sk,I4);if(G[k].morphAttributes.position){o.morphTargetInfluences=H.gestos.map(()=>0);caras.push(o.morphTargetInfluences)}return o};
  // ---- materiales ----
  const poro=relieve(256,(x,y)=>{let s=0;for(let i=1;i<7;i++)s+=Math.sin(x*6.283*(9*i)+i*2.1+3*Math.sin(y*6.283*(5+i)))*Math.sin(y*6.283*(10*i)+i*1.7+2*Math.sin(x*6.283*(4+i)));return s*.11},.42,1,1);poro.repeat.set(22,22);
  const piel=new T.MeshStandardMaterial({map:X.piel,vertexColors:true,color:new T.Color(1.20,1.26,1.30),roughness:.47,normalMap:poro,normalScale:new T.Vector2(.22,.22)});
  piel.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float nl=dot(geometryNormal,directLight.direction);vec3 w=vec3(.34,.15,.10);vec3 irradiance=clamp((nl+w)/((1.+w)*(1.+w)),0.,1.)*1.08*directLight.color;').replace('reflectedLight.directSpecular += irradiance *','reflectedLight.directSpecular += dotNL * directLight.color *')).replace('#include <opaque_fragment>','{float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2);outgoingLight+=diffuseColor.rgb*vec3(1.,.80,.70)*f*.22+diffuseColor.rgb*vec3(.13,.11,.105);}\n#include <opaque_fragment>')};
  const borde=(m,c,k)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=(diffuseColor.rgb*.8+vec3(${c}))*f*${k};}\n#include <opaque_fragment>`)};return m};
  const pique=relieve(64,(x,y)=>{const a=(x*4)%1-.5,b=(y*4+(Math.floor(x*4)%2)*.5)%1-.5;return Math.max(0,1-(a*a+b*b)*5)},1.0,46,46),sarga=relieve(64,(x,y)=>.5+.5*Math.sin((x*8+y*8)*6.283),.7,60,60);
  pon('piel',piel);pon('polo',borde(new T.MeshStandardMaterial({map:X.polo,vertexColors:true,roughness:.80,normalMap:sarga,normalScale:new T.Vector2(.09,.09),side:T.DoubleSide}),'.03,.04,.05','.22'));
  pon('jean',borde(new T.MeshStandardMaterial({map:X.jean,vertexColors:true,roughness:.88,normalMap:sarga,normalScale:new T.Vector2(.09,.09),side:T.DoubleSide}),'.03,.04,.05','.22'));pon('zapa',new T.MeshStandardMaterial({map:X.zapa,vertexColors:true,roughness:.55}));
  pon('icom',new T.MeshStandardMaterial({map:X.icom,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}),false);pon('logo',new T.MeshStandardMaterial({map:logo.color,transparent:true,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2}),false);
  pon('ojos',new T.MeshStandardMaterial({map:X.ojos,roughness:.10}),false);pon('dien',new T.MeshStandardMaterial({map:X.dien,color:0xf2ece6,roughness:.28}),false);pon('leng',new T.MeshStandardMaterial({map:X.leng,color:0x8a4244,roughness:.45}),false);
  pon('pest',new T.MeshStandardMaterial({map:X.pest,color:0x1a100c,roughness:.6,transparent:true,depthWrite:false,side:T.DoubleSide}),false).renderOrder=2;pon('ceja',new T.MeshStandardMaterial({map:X.ceja,color:0x9a8070,roughness:.8,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),false).renderOrder=2;
  // pelo: brillo a lo largo de cada hebra (Kajiya-Kay), con dos reflejos
  const pelo=new T.MeshStandardMaterial({map:X.pelo,color:new T.Color(1.75,1.6,1.5),vertexColors:true,roughness:.62,alphaTest:.16,alphaToCoverage:true,side:T.DoubleSide});
  pelo.onBeforeCompile=s=>{s.vertexShader='attribute vec4 hebra;varying vec3 vHebra;\n'+s.vertexShader.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvec3 hb=hebra.xyz;\n#ifdef USE_SKINNING\nhb=(skinMatrix*vec4(hb,0.)).xyz;\n#endif\nvHebra=normalize(normalMatrix*hb);');
    s.fragmentShader='varying vec3 vHebra;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.22;\n#include <opaque_fragment>').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace(/reflectedLight\.directSpecular \+= irradiance \* BRDF_GGX[^;]*;/,`{vec3 h=normalize(directLight.direction+geometryViewDir);float ru=material.diffuseColor.g*1.0;vec3 a=normalize(vHebra+geometryNormal*(.10+ru)),b=normalize(vHebra+geometryNormal*(-.16+ru));float x=dot(a,h),y=dot(b,h),k=smoothstep(-.25,.35,dot(geometryNormal,directLight.direction));reflectedLight.directSpecular+=directLight.color*k*(pow(sqrt(max(0.,1.-x*x)),110.)*.070*vec3(1.,.86,.70)+pow(sqrt(max(0.,1.-y*y)),26.)*.16*material.diffuseColor*3.);}`))};
  const mp=pon('pelo',pelo);mp.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:X.pelo,alphaTest:.4});const ligero=k=>{G.pelo.setDrawRange(0,Math.floor(G.pelo.index.count*(k?.82:1)/3)*3);mp.castShadow=!k};ligero(false);
  // ---- poses ---- torso, cabeza y cola son mandos: la pose se arma al final con todo junto
  const torso=new T.Group;torso.position.y=1.2;g.add(torso);const head=new T.Object3D,tail=new T.Object3D,brazo={};
  const q1=Q(),q2=Q(),q3=Q(),E=new T.Euler,M=new T.Matrix4,ax=V(),a=V(),b=V(),c=V(),e=V(),d=V(),p=V(),S=V(),t=V(),lk=V();
  const giraA=(n,x,y,z)=>B[n].quaternion.setFromEuler(E.set(x,y,z)),marco=(o,X,Y)=>{b.copy(Y).addScaledVector(X,-Y.dot(X)).normalize();c.crossVectors(X,b);return o.setFromRotationMatrix(M.makeBasis(X,b,c))};
  const dedos=(l,k,ab)=>{const s=l==='l'?1:-1;['index','middle','ring','pinky'].forEach((f,i)=>{const z=-s*(k*(1+.12*i));giraA(`${f}_01_${l}`,0,-s*ab*(1.5-i)*.10,z*.75);giraA(`${f}_02_${l}`,0,0,z);giraA(`${f}_03_${l}`,0,0,z*.7)});giraA(`thumb_02_${l}`,0,-s*k*.25,-s*k*.15);giraA(`thumb_03_${l}`,0,-s*k*.3,0)};
  // brazo por metas: muñeca en t, codo hacia pole, palma mirando a pal
  function mueve(l){const o=brazo[l];if(!o)return;const s=l==='l'?1:-1,up=B['upperarm_'+l],lo=B['lowerarm_'+l],ha=B['hand_'+l],L1=Math.abs(lo.position.x),L2=Math.abs(ha.position.x);
    t.copy(o.t).applyMatrix4(torso.matrix).divideScalar(ESC); // meta en metros del cuerpo
    cu.updateWorldMatrix(false,false);up.parent.updateWorldMatrix(true,false);M.copy(cu.matrixWorld).invert().multiply(up.parent.matrixWorld);S.copy(up.position).applyMatrix4(M);q1.setFromRotationMatrix(M);M.extractRotation(M);q1.setFromRotationMatrix(M);
    d.copy(t).sub(S);const D=Math.min(d.length(),(L1+L2)*.994);d.normalize();const x=(L1*L1-L2*L2+D*D)/(2*D),h=Math.sqrt(Math.max(0,L1*L1-x*x));p.copy(o.pole).addScaledVector(d,-o.pole.dot(d)).normalize();e.copy(S).addScaledVector(d,x).addScaledVector(p,h);
    // marco en reposo: eje del brazo ±X, codo hacia -Z
    const r=marco(Q(),V(s,0,0),V(0,0,-1)).invert();a.copy(e).sub(S).normalize();const QU=marco(Q(),a,p).multiply(r);
    const f=V().copy(S).addScaledVector(d,D).sub(e).normalize(),QL=marco(Q(),f,p).multiply(r);
    // giro de la palma: en reposo mira hacia abajo
    const n0=V(0,-1,0).applyQuaternion(QL),n1=o.pal.clone().addScaledVector(f,-o.pal.dot(f)).normalize();let g_=Math.atan2(c.crossVectors(n0,n1).dot(f),n0.dot(n1));g_=cl(g_,-2.0,2.0);
    const mu=q2.setFromAxisAngle(f,g_*.55).clone().multiply(QL),ma=q3.setFromAxisAngle(f,g_).clone().multiply(QL);
    if(o.dobla){const k=V().crossVectors(f,n1);ma.premultiply(q3.setFromAxisAngle(k,o.dobla))}
    up.quaternion.copy(q1.invert()).multiply(QU);lo.quaternion.copy(QU).invert().multiply(mu);ha.quaternion.copy(mu).invert().multiply(ma);dedos(l,o.cur,o.abr)}
  const J={};H.gestos.forEach((n,i)=>J[n]=i);const pone=(n,v)=>caras.forEach(c=>c[J[n]]=v);
  const guarda=l=>(m,pole,pal,cur=.22,abr=.5,dobla=0)=>{brazo[l]={t:m.clone(),pole:pole.clone(),pal:pal.clone(),cur,abr,dobla}};
  return{ligero,g,torso,head,tail,faces:Object.values(X),L:guarda('r'),R:guarda('l'),
    // labios: aa,ee,ih,oh,ou de 0 a 1 · par: párpado · son: sonrisa · mira: punto del mundo
    gesto(par,boca,son,mira,ceja=0,ap=0,man=0){pone('mandi',man);
      pone('blink',par*1.22);['aa','ee','ih','oh','ou'].forEach((n,i)=>pone(n,boca[i]));pone('smile',son);pone('cejas',ceja);pone('aprieta',ap);pone('abre',.10*(1-par));
      torso.updateMatrix();const r=torso.rotation;giraA('pelvis',0,0,.035-r.z*.12);giraA('spine_01',.02+r.x*.3,r.y*.3,-.045+r.z*.4);giraA('spine_02',r.x*.35,r.y*.35,-.01+r.z*.4);giraA('spine_03',-.02+r.x*.35,r.y*.35,.02+r.z*.32);B.spine_03.scale.setScalar(1);
      // apoyo en una pierna, la otra suelta
      giraA('thigh_l',-.02,0,-.135);giraA('calf_l',.03,0,.02);giraA('foot_l',-.01,.10,.08);giraA('thigh_r',-.20,-.05,.03);giraA('calf_r',.34,0,.03);giraA('foot_r',-.13,-.25,-.09);
      const h=head.rotation;giraA('neck_01',h.x*.4,h.y*.4,h.z*.4+.01);giraA('head',h.x*.6,h.y*.6,h.z*.6);
      g.updateWorldMatrix(true,false);cu.updateMatrixWorld(true);mueve('l');mueve('r');
      const o=B.eye_l.parent;o.updateWorldMatrix(true,false);lk.copy(mira);o.worldToLocal(lk);for(const n of['eye_l','eye_r']){const P=B[n].position;B[n].rotation.set(cl(-Math.atan2(lk.y-P.y,Math.hypot(lk.x-P.x,lk.z-P.z)),-.22,.22),cl(Math.atan2(lk.x-P.x,lk.z-P.z),-.30,.30),0)}
      cu.updateMatrixWorld(true)}}}
