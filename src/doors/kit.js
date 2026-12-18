// The two doors, <fellowship-gate> and <fellowship-door>, share this file: their tuning, a small mixer, a
// drawing kit and the element both are built on. Each is a few rendered pictures moved on a 2D canvas.
const pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin;
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tuning, as [value, min, max, step]: loudness, how heavy the moving part is, how strong the glow, how deep the shadow.
const P=tuned({gain:[.7,0,1,.01],weight:[1,.55,1.5,.05],magic:[1,0,2,.05],shadow:[1,.2,2,.05]});
// A fixed seed, so the stars and trees drawn in code come out the same every time.
let seed=31;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);

// ---- Sound. The mixer is made the first time a sound is asked for. Recorded cuts and a few synthesised notes share it.
let ac,bus,recordings,muted=false;
onSound(on=>{
 muted=!on;
 if(muted)recordings?.stop();
 if(bus)bus.gain.setTargetAtTime(on?P.gain:0,ac.currentTime,.009)
});
function sound(){
 if(muted||!window.AudioContext)return false;
 if(!ac){
  ac=audioContext();bus=ac.createGain();bus.gain.value=P.gain;
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=5;
  bus.connect(comp).connect(ac.destination);
  recordings=new KitRecordings(ac,bus)
 }
 if(ac.state==='suspended')Promise.resolve(ac.resume()).catch(()=>{});
 return true
}
// One recorded cut. A new one in the same group cuts off the last.
function foley(name,volume=.6,rate=1,delay=0,group=name){
 if(sound())recordings.play(name,volume,rate,0,delay,group)
}
// One sine note that can bend, a bell made of four of them, and a breath of filtered noise.
function tone(hz,v=.12,d=1,delay=0,bend=1,type='sine'){
 if(!sound())return;
 const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*bend,t+d*.74);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.026,d*.2));
 g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+.03)
}
function chime(hz,dt=0,level=1){
 for(const [f,a,d] of [[1,.11,2.3],[2.001,.052,1.5],[3.005,.022,.81],[4.36,.01,.48]])tone(hz*f,a*level,d,dt)
}
function breath(duration=1.8,vol=.18,delay=0,base=540){
 if(!sound())return;
 const t=ac.currentTime+delay,len=Math.ceil(duration*ac.sampleRate),buf=ac.createBuffer(1,len,ac.sampleRate);
 const a=buf.getChannelData(0);for(let i=0;i<len;i++)a[i]=Math.random()*2-1;
 const src=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();
 src.buffer=buf;f.type='bandpass';f.Q.value=2.6;
 f.frequency.setValueAtTime(base*.45,t);f.frequency.linearRampToValueAtTime(base*2.3,t+duration*.35);f.frequency.exponentialRampToValueAtTime(base*.38,t+duration);
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+.27*duration);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
 src.connect(f).connect(v).connect(bus);src.start(t)
}

// ---- Drawing. `c` is the canvas being drawn on, three canvas pixels to the unit.
const DENSITY=3;let c;
function sheet(w,h){const el=document.createElement('canvas');el.width=w*DENSITY;el.height=h*DENSITY;const g=el.getContext('2d');g.scale(DENSITY,DENSITY);g.lineCap=g.lineJoin='round';return g}
function make(w,h,fn){const old=c;c=sheet(w,h);fn();const obj=c;c=old;return obj}
function paste(obj,x=0,y=0,w=obj.canvas.width/DENSITY,h=obj.canvas.height/DENSITY){c.drawImage(obj.canvas,x,y,w,h)}
function centered(obj,x,y){paste(obj,x-obj.canvas.width/DENSITY/2,y-obj.canvas.height/DENSITY/2)}
function path(p,f,l=0,s='#000'){
 if(typeof p==='string')p=new Path2D(p);if(f){c.fillStyle=f;c.fill(p)}
 if(l){c.lineWidth=l;c.strokeStyle=s;c.stroke(p)}
}
function oval(x,y,w,h,f,l,s){const p=new Path2D();p.ellipse(x,y,w,h,0,0,tau);path(p,f,l,s)}
function rect(x,y,w,h,r,f,l,s){const p=new Path2D();p.roundRect(x,y,w,h,r);path(p,f,l,s);return p}
function stops(g,cols){cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
function grad(x,y,u,v,...cols){return stops(c.createLinearGradient(x,y,u,v),cols)}
function radial(x,y,r,...cols){return stops(c.createRadialGradient(x,y,0,x,y,r),cols)}
function shadow(bl=8,y=4,a=.7,x=0){c.shadowColor='rgba(0,0,0,'+a+')';c.shadowBlur=bl*DENSITY;c.shadowOffsetX=x*DENSITY;c.shadowOffsetY=y*DENSITY}
function lift(w,h,a=1){oval(w,h,6,6,radial(w,h,6,'#ffffda','#fadb7566','#e6983300'));oval(w,h,a,a,'#fff6cb')}
// A picture with its drop shadow, drawn once.
function relief(img,w,h,blur=8,y=5,x=2){
 const pad=28;
 return make(w+pad*2,h+pad*2,()=>{shadow(blur*P.shadow,y,.87,x);c.drawImage(img,pad,pad,w,h)})
}
// A four-pointed star with a halo.
function glint(x,y,z,col='#ffffdf'){
 if(z<=0)return;
 c.save();c.translate(x,y);c.rotate(.42);
 const n=14*z;
 oval(0,0,n*1.66,n*1.66,radial(0,0,n*1.66,col+'a1',col+'00'));
 c.scale(z,z);path('M0 -18Q1 0 12 0Q1 1 0 18Q-1 1 -12 0Q-1 -1 0 -18Z',col);c.restore()
}
// Move node.x toward a target on a spring. Returns true while it is still moving.
function spring(node,target,dt,strength=290,loss=24){
 for(let i=0;i<5;i++){
  node.v+=((target-node.x)*strength-node.v*loss)*dt*.2/P.weight;
  node.x+=node.v*dt*.2/P.weight
 }
 if(reduced||Math.abs(node.x-target)+Math.abs(node.v)<.0004){node.x=target;node.v=0}
 return node.x!==target
}

// ---- The element both doors extend. A door has two states, so its value is 0 or 1.
// A subclass gives: W and H (the drawing space), files (its pictures), start(), prepare(), render(t, dt) and set(on, loud).
const yes=(text,otherwise)=>text===null?!!otherwise:text!=='0'&&text!=='false';
class Door extends HTMLElement{
 static observedAttributes=['value'];
 connectedCallback(){
  if(this.engine){this.wake();return}
  this.on=yes(this.getAttribute('value'),this.initial);
  c=this.engine=sheet(this.W,this.H);this.append(c.canvas);this.tick=0;
  this.start();this.layers={};
  this.ready=Promise.all(this.files.map(async name=>{
   const img=new Image();img.src=asset(name+'.webp');await img.decode();this.layers[name]=img
  })).then(()=>{seed=470;this.prepare();this.drawn=true;this.wake()})
 }
 attributeChangedCallback(name,was,next){if(this.engine&&was!==next)this.set(yes(next,this.initial),false)}
 // 1 or 0. Setting it moves the door without a sound or an event.
 get value(){return +(this.engine?this.on:yes(this.getAttribute('value'),this.initial))}
 set value(v){if(this.engine)this.set(!!Number(v),false);else this.setAttribute('value',Number(v)?1:0)}
 // statechange is for a page that shows the value itself: every change fires it, silent ones too.
 changed(){this.dispatchEvent(new Event('statechange'))}
 // Called by a tap, a hold or a key: input and change, then the event named for what happened, if it has one.
 tell(named){
  for(const type of named?['input','change',named]:['input','change'])this.dispatchEvent(new CustomEvent(type,{bubbles:true,detail:{value:this.value}}))
 }
 wake(){if(this.drawn&&!this.tick&&this.isConnected){this.prev=performance.now();this.tick=requestAnimationFrame(t=>this.draw(t))}}
 draw(t){
  this.tick=0;const d=clamp((t-this.prev)*.001,0,.04);this.prev=t;
  c=this.engine;c.clearRect(0,0,this.W,this.H);c.save();const more=this.render(t*.001,d);c.restore();
  if(more&&this.isConnected)this.tick=requestAnimationFrame(t=>this.draw(t))
 }
}
// The style both doors share, added once per element name.
function dress(tag,width,ratio,extra){
 if(document.querySelector('style[data-fellowship="'+tag+'"]'))return;
 const css=document.createElement('style');
 css.dataset.fellowship=tag;
 css.textContent=
  tag+'{display:block;position:relative;width:100%;max-width:'+width+'px;aspect-ratio:'+ratio+';user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}'+
  tag+'[hidden]{display:none}'+
  tag+' canvas{pointer-events:none;position:absolute;inset:0;width:100%;height:100%}'+
  tag+' button{position:absolute;margin:0;padding:0;border:none;background:none;font:inherit;color:inherit;outline-offset:5px;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}'+
  tag+' button:focus-visible{outline:2px dotted #ffdc93}'+
  extra.replaceAll('&',tag);
 document.head.append(css)
}
