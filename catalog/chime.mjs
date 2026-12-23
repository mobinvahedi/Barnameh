// A soft major-ninth chime, synthesized at build time for offline use.
export function chime(){
 const rate=44100,frames=rate*3,pcm=Buffer.alloc(44+frames*2)
 pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8)
 pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22)
 pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34)
 pcm.write('data',36);pcm.writeUInt32LE(frames*2,40)
 const notes=[[0,523.251],[.235,659.255],[.48,783.991],[.855,1174.66]]
 for(let i=0;i<frames;i++){
   let x=0
   for(const [start,hz] of notes){
     const t=i/rate-start
     if(t<=0)continue
     const w=2*Math.PI*hz*t
     x+=(1-Math.exp(-115*t))*Math.exp(-2.75*t)*(Math.sin(w)+.25*Math.sin(2.002*w)*Math.exp(-4*t)+.09*Math.sin(3.01*w))
   }
   pcm.writeInt16LE(Math.round(14700*x*Math.min(1,(frames-i)/4800)),44+2*i)
 }
 return pcm
}
