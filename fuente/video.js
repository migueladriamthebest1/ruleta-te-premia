// Graba el giro mientras se ve: H.264 del celular + sonido AAC hecho aquí mismo (no depende del teléfono).
import {Output,Mp4OutputFormat,BufferTarget,CanvasSource,AudioBufferSource,canEncodeVideo} from 'mediabunny';
import {registerAacEncoder} from '@mediabunny/aac-encoder';
registerAacEncoder();
// Liviano a propósito: en la prueba por WhatsApp, el de 2,5 Mbps (unos 7 MB) llegó mejor que los de 5 y 8, porque a los pesados los vuelve a comprimir.
let perfil={fullCodecString:'avc1.4d401f'}; // perfil Main, el de la prueba; si el celular no lo tiene, usa el suyo
const cfg=fino=>({bitrate:2.5e6,bitrateMode:'variable',latencyMode:fino?'quality':'realtime',keyFrameInterval:2,...perfil});
self.VID={
  async sirve(width,height){const p=()=>Promise.all([false,true].map(f=>canEncodeVideo('avc',{width,height,...cfg(f)}))).then(a=>a.every(Boolean)).catch(()=>false);if(await p())return true;perfil={};return p()},
  async abrir(canvas,fino){
    const o=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target:new BufferTarget}),v=new CanvasSource(canvas,{codec:'avc',...cfg(fino)}),a=new AudioBufferSource({codec:'aac',bitrate:128000});
    o.addVideoTrack(v,{frameRate:30});o.addAudioTrack(a);await o.start();let cola=0,mal=null,sonido=null,n=0;
    return{
      cuadro(i){if(mal||cola>5)return;cola++;n++;v.add(n===1?0:i/30,1/30).then(()=>cola--,e=>{mal=e})}, // si el celular va atrasado, salta cuadros y no se frena
      async fijo(i){n++;await v.add(i/30,1/30)}, // sin afán: espera a que quepa cada cuadro y no salta ninguno
      sonido(p){sonido=p.then(async b=>{ // por partes de un segundo
        const s=b.sampleRate;for(let i=0;i<b.length;i+=s){const n=Math.min(s,b.length-i),q=new AudioBuffer({length:n,numberOfChannels:b.numberOfChannels,sampleRate:s});for(let c=0;c<b.numberOfChannels;c++)q.copyToChannel(b.getChannelData(c).subarray(i,i+n),c);await a.add(q)}});sonido.catch(()=>{})},
      async cerrar(){await sonido;if(mal)throw mal;await o.finalize();return{video:new Blob([o.target.buffer],{type:'video/mp4'}),cuadros:n}},
      cancelar(){o.cancel().catch(()=>{})}}}};
