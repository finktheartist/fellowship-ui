// <fellowship-ring>, part two: the sound. A flare when the fire wakes, two loops while it travels (a crackle
// that pans round with the bright point, and low voices that rise as the ring fills), and one struck note when
// the circle closes. One pass plays at a time; starting another fades the last one out.
let ac,bus,library,session=null,serial=0,muted=false,quietTimer=0;
const pieces=new Set();
const RING_CUTS=['ring_wake','ring_kindle','ring_hollow','ring_seal'];
onSound(on=>{
 muted=!on;
 if(bus)bus.gain.setTargetAtTime(on?P.gain:0,ac.currentTime,.012);
 if(muted)releaseSound(.05);
 else for(const piece of pieces)if(piece.playing){beginSound('playing',piece.level*.01);break}
});
// The mixer is made the first time a sound is asked for, and nothing is decoded before that.
function armSound(){
 if(muted||!window.AudioContext)return false;
 if(!ac){
  ac=audioContext();bus=ac.createGain();bus.gain.value=P.gain;
  const safe=ac.createDynamicsCompressor();safe.threshold.value=-8;safe.knee.value=5;safe.ratio.value=9;safe.attack.value=.002;
  bus.connect(safe).connect(ac.destination);
  library=Promise.all(RING_CUTS.map(async name=>{
   const bytes=Uint8Array.from(atob(CUTS[name].split(',')[1]),ch=>ch.charCodeAt(0));
   return [name,await ac.decodeAudioData(bytes.buffer)]
  })).then(entries=>Object.fromEntries(entries))
 }
 if(ac.state==='suspended')Promise.resolve(ac.resume()).catch(()=>{});
 return true
}
function releaseSound(fade=.23){
 serial++;const old=session;
 if(!old)return;
 session=null;
 old.env.gain.setTargetAtTime(0,ac.currentTime,fade/5);
 for(const voice of old.voices)voice.stop(ac.currentTime+fade+.02)
}
async function beginSound(mode,q){
 if(!armSound())return;
 releaseSound(mode==='seal'?.52:.115);const epoch=serial,start=ac.currentTime;
 const bank=await library;
 // A browser keeps the context asleep until somebody taps or presses a key. play() called before that is silent.
 if(ac.state!=='running')await Promise.race([Promise.resolve(ac.resume()).catch(()=>{}),new Promise(done=>setTimeout(done,200))]);
 if(epoch!==serial||muted||ac.state!=='running')return;
 const now=ac.currentTime,env=ac.createGain();env.connect(bus);
 const pass=session={env,voices:[],mode};
 const sound=(key,volume,loop=false,offset=0)=>{
  const src=ac.createBufferSource(),level=ac.createGain(),pan=ac.createStereoPanner();
  src.buffer=bank[key];src.loop=loop;
  if(loop){src.loopStart=.38;src.loopEnd=src.buffer.duration-.39}
  level.gain.value=volume;
  src.connect(level).connect(pan).connect(env);
  src.start(now,Math.min(offset,src.buffer.duration-.1));pass.voices.push(src);
  (S.played??=[]).push(key);
  return {pan:pan.pan,volume:level.gain,speed:src.playbackRate}
 };
 if(mode==='seal'){sound('ring_seal',.74);return}
 if(mode==='playing'&&q<.03)sound('ring_wake',.8);
 const seek=Math.min(5,q*5+now-start);
 pass.fire=sound('ring_kindle',0,true,seek);
 pass.air=sound('ring_hollow',0,true,seek);
 pass.fire.pan.setValueAtTime(-.73*cos(q*tau),now);moveSound(q,mode==='scrub')
}
// Follow the fire: the crackle sits where the bright point is, and the voices grow with the progress.
function moveSound(q,scrub=false){
 const s=session;
 if(!s?.fire||muted)return;
 const now=ac.currentTime;
 s.fire.pan.setTargetAtTime(-.73*cos(q*tau),now,.038);
 s.fire.volume.setTargetAtTime((.26+.25*q)*P.embers,now,.042);
 s.air.volume.setTargetAtTime((scrub?.27:.23+.44*q)*P.voices,now,.16);
 s.air.speed.setTargetAtTime(.985+.015*q,now,.24)
}
// A drag or a key: the loops play while the value keeps moving and fade a moment after it stops.
function scrubSound(q){
 clearTimeout(quietTimer);
 if(session?.mode!=='scrub')beginSound('scrub',q);
 moveSound(q,true);
 quietTimer=setTimeout(()=>{if(session?.mode==='scrub')releaseSound(.4)},190)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)releaseSound(.16);
 else for(const piece of pieces)if(piece.playing&&!muted){beginSound('playing',piece.level*.01);break}
});
