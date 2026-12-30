// Graba el giro mientras se ve: H.264 del celular + sonido AAC hecho aquí mismo (no depende del teléfono).
import {Output,Mp4OutputFormat,BufferTarget,CanvasSource,AudioBufferSource,canEncodeVideo} from 'mediabunny';
import {registerAacEncoder} from '@mediabunny/aac-encoder';
registerAacEncoder();
const cfg=(w,fino)=>({bitrate:fino?8e6:w>800?1e7:7.5e6,latencyMode:fino?'quality':'realtime',keyFrameInterval:2});
self.VID={
  sirve:(width,height)=>canEncodeVideo('avc',{width,height,...cfg(width)}).catch(()=>false),
  async abrir(canvas,fino){
    const o=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target:new BufferTarget}),v=new CanvasSource(canvas,{codec:'avc',...cfg(canvas.width,fino)}),a=new AudioBufferSource({codec:'aac',bitrate:160000});
    o.addVideoTrack(v,{frameRate:30});o.addAudioTrack(a);await o.start();let cola=0,mal=null,sonido=null,n=0;
    return{
      cuadro(i){if(mal||cola>5)return;cola++;n++;v.add(n===1?0:i/30,1/30).then(()=>cola--,e=>{mal=e})}, // si el celular va atrasado, salta cuadros y no se frena
      async fijo(i){n++;await v.add(i/30,1/30)}, // sin afán: espera a que quepa cada cuadro y no salta ninguno
      sonido(p){sonido=p.then(async b=>{ // por partes de un segundo
        const s=b.sampleRate;for(let i=0;i<b.length;i+=s){const n=Math.min(s,b.length-i),q=new AudioBuffer({length:n,numberOfChannels:b.numberOfChannels,sampleRate:s});for(let c=0;c<b.numberOfChannels;c++)q.copyToChannel(b.getChannelData(c).subarray(i,i+n),c);await a.add(q)}});sonido.catch(()=>{})},
      async cerrar(){await sonido;if(mal)throw mal;await o.finalize();return{video:new Blob([o.target.buffer],{type:'video/mp4'}),cuadros:n}},
      cancelar(){o.cancel().catch(()=>{})}}}};
