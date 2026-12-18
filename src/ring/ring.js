// <fellowship-ring>, part three: the element. A loader from 0 to 100. Fire travels round a gold ring and
// lights the lettering it passes: along the inside wall for the first half, back along the outside for the second.
// The value is read in the middle. Tap to play it through, drag round the ring or use the arrow keys to set it.
if(!document.querySelector('style[data-fellowship="ring"]')){
 const css=document.createElement('style');
 css.dataset.fellowship='ring';
 css.textContent=
  'fellowship-ring{display:block;position:relative;width:100%;max-width:600px;aspect-ratio:600/320;container-type:inline-size;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}'+
  'fellowship-ring[hidden]{display:none}'+
  'fellowship-ring canvas{pointer-events:none;position:absolute;inset:0;width:100%;height:100%}'+
  'fellowship-ring button{position:absolute;inset:4% 17% 16%;margin:0;padding:0;border:none;border-radius:20px;background:none;font:inherit;color:inherit;outline-offset:5px;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}'+
  'fellowship-ring button:active{cursor:grabbing}'+
  'fellowship-ring button:focus-visible{outline:1px dotted #ffdc93}'+
  'fellowship-ring output{position:absolute;display:flex;top:var(--center,43.125%);inset-inline:0;justify-content:center;align-items:baseline;transform:translateY(-51%);font:500 5.52cqw/1 "Fellowship Ring",serif;letter-spacing:-.09cqw;white-space:nowrap;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 1px 6px #130901;color:#ffe1a6;pointer-events:none}'+
  'fellowship-ring output small{font:500 55%/1 "Fellowship Ring",serif;margin-left:.36cqw;transform:translateY(-.24em);color:#daa762}'+
  // on the light theme Star-glass switches to, the number is read against a pale page
  ':root.day fellowship-ring output{color:#6f4416;text-shadow:0 1px 5px #fff9}:root.day fellowship-ring output small{color:#946430}';
 document.head.append(css)
}
// The number is set in Cinzel at a weight between its regular and its bold, so the face is registered with its range.
if(![...document.fonts].some(face=>face.family==='Fellowship Ring')){
 const face=new FontFace('Fellowship Ring',`url(${FONTS.Cinzel[0]})`,{weight:'400 900'});
 document.fonts.add(face);face.load().catch(()=>{})
}
// A small drawing kit. Everything is drawn in a 600 by 320 space, three canvas pixels to the unit.
const DENSITY=3;let c;
function sheet(w=600,h=320){const el=document.createElement('canvas');el.width=w*DENSITY;el.height=h*DENSITY;const g=el.getContext('2d');g.scale(DENSITY,DENSITY);g.lineCap=g.lineJoin='round';return g}
function make(w,h,fn){const old=c;c=sheet(w,h);fn();const obj=c;c=old;return obj}
function paste(obj,x=0,y=0,w=obj.canvas.width/DENSITY,h=obj.canvas.height/DENSITY){c.drawImage(obj.canvas,x,y,w,h)}
function oval(x,y,w,h,f){const p=new Path2D();p.ellipse(x,y,w,h,0,0,tau);c.fillStyle=f;c.fill(p)}
function stops(g,cols){cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
function grad(x,y,u,v,...cols){return stops(c.createLinearGradient(x,y,u,v),cols)}
function radial(x,y,r,...cols){return stops(c.createRadialGradient(x,y,0,x,y,r),cols)}
function lift(w,h,a=1){oval(w,h,6,6,radial(w,h,6,'#ffffda','#fadb7566','#e6983300'));oval(w,h,a,a,'#fff6cb')}

customElements.define(TAG,class extends HTMLElement{
 static observedAttributes=['value'];
 connectedCallback(){
  pieces.add(this);
  if(this.engine){this.wake();return}
  c=this.engine=sheet();this.append(c.canvas);
  this.level=clamp(Number(this.getAttribute('value'))||0,0,100);
  this.playing=false;this.stop=-10;this.tick=0;this.seen=true;
  this.tiltX=this.tiltY=this.px=this.py=0;
  const whole=Math.floor(this.level);
  this.insertAdjacentHTML('beforeend','<button type="button" aria-label="Replay, or drag to set progress"></button><output role="progressbar" aria-valuenow="'+whole+'" aria-valuemin="0" aria-valuemax="100"><span>'+whole+'</span><small>%</small></output>');
  const hit=this.querySelector('button');this.output=this.querySelector('output');
  this.output.setAttribute('aria-label',this.getAttribute('aria-label')||'Loading');
  goldView(this).then(view=>{if(view){this.view=view;this.wake()}else this.flat()}).catch(e=>{console.warn('fellowship-ring: drawing the flat pictures',e);this.flat()});
  // The sounds are decoded on the first touch or key, so the first one is not late.
  hit.addEventListener('pointerdown',armSound,{capture:true});hit.addEventListener('keydown',armSound,{capture:true});
  // The ring leans a little toward the pointer.
  hit.addEventListener('pointermove',e=>{
   const r=hit.getBoundingClientRect();this.px=2*(e.clientX-r.left)/r.width-1;this.py=2*(e.clientY-r.top)/r.height-1
  });
  hit.addEventListener('pointerleave',()=>{this.px=this.py=0});
  // A drag follows the angle round the ring. A press that does not move is a tap, which replays.
  hit.onpointerdown=e=>{
   hit.setPointerCapture(e.pointerId);this.pointer=[e.clientX,e.clientY];this.scrub=false
  };
  hit.onpointermove=e=>{
   if(!this.pointer)return;
   if(!this.scrub&&Math.hypot(e.clientX-this.pointer[0],e.clientY-this.pointer[1])<3)return;
   this.scrub=true;const r=this.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*600,y=(e.clientY-r.top)/r.height*320;
   this.move(100*((Math.atan2((x-300)/166,((this.cy||138)-y)/74)+pi/2+tau)%tau/tau),'hand')
  };
  hit.onlostpointercapture=()=>{this.pointer=null;this.settle()};
  hit.onclick=e=>{if(this.scrub&&e.detail)return;this.play()};
  hit.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
   e.preventDefault();const step=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1;
   this.move(e.key==='Home'?0:e.key==='End'?100:Math.floor(this.level)+step,'hand');this.settle()
  };
  // Off screen it stops its idle movement. A run that has started still finishes.
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{this.seen=entry.isIntersecting;this.wake()}).observe(this);
  this.wake()
 }
 disconnectedCallback(){
  pieces.delete(this);
  if(this.playing){this.playing=false;releaseSound(.1)}
 }
 attributeChangedCallback(name,was,next){if(this.engine&&was!==next)this.move(next,false)}
 // The progress, a whole number from 0 to 100. Setting it moves the fire at once, without a sound or an event.
 get value(){return Math.floor(this.level??(Number(this.getAttribute('value'))||0))}
 set value(v){if(this.engine)this.move(v,false);else this.setAttribute('value',v)}
 // Seconds play() takes to fill the ring. Set the duration attribute to change it.
 get duration(){const d=parseFloat(this.getAttribute('duration'));return d>0?d:P.duration}
 // Fill the ring from empty, with its sounds. It fires input as the number climbs and change when it closes.
 play(){
  this.move(0,false);this.playing=true;this.started=performance.now()*.001;
  beginSound('playing',0);this.wake()
 }
 // Move the fire. `by` is false for a silent set, 'frame' while play() runs, 'hand' for a drag or a key.
 move(next,by){
  const v=clamp(Number(next)||0,0,100),was=Math.floor(this.level),closed=this.level<100&&v===100;
  if(by!=='frame')this.playing=false;
  if(closed){
   this.stop=performance.now()*.001;this.playing=false;
   if(by)beginSound('seal',1);else releaseSound()
  }else if(v<100){
   this.stop=-10;
   if(by==='frame')moveSound(v*.01);
   else if(by)scrubSound(v*.01);
   else releaseSound()
  }
  this.level=v;const whole=Math.floor(v);
  if(whole!==was){
   this.output.firstElementChild.textContent=whole;this.output.setAttribute('aria-valuenow',whole);
   // statechange is for a page that shows the number itself: it fires on every change, silent ones too.
   this.dispatchEvent(new Event('statechange'));
   if(by==='hand')this.unsettled=true;
   if(by)this.say('input')
  }
  if(by!=='frame')this.wake();
  if(closed&&by){this.unsettled=false;this.say('change')}
 }
 // change fires once the value has stopped moving: a drag let go, a key, or the ring closing.
 settle(){if(this.unsettled){this.unsettled=false;this.say('change')}}
 say(type){this.dispatchEvent(new CustomEvent(type,{bubbles:true,detail:{value:this.value}}))}
 // Without WebGL 2 the ring is three flat pictures: cold gold, the same gold lit, and the letters alone.
 async flat(){
  if(this.images)return;
  const images=this.images={};
  await Promise.all(['cold','fire','cut'].map(async state=>{
   const im=new Image();im.src=asset(state+'.webp');await im.decode();images[state]=im
  }));
  const draw=im=>c.drawImage(im,0,0,600,320);
  this.hot=make(600,320,()=>{
   draw(images.fire);
   c.shadowColor='#ff3600';c.shadowBlur=11*DENSITY;draw(images.cut);draw(images.cut);
   c.shadowBlur=3.6*DENSITY;c.shadowColor='#ff3200';draw(images.cut);draw(images.cut);
   c.shadowBlur=1.28*DENSITY;c.shadowColor='#ff6800';draw(images.cut)
  });
  this.surface=sheet();this.reveal=sheet();this.previous=-1;this.wake()
 }
 compose(q){
  const target=c;
  c=this.reveal;c.clearRect(0,0,600,320);c.save();
  // Start at the natural break on the left edge. Follow the inner wall first.
  // Each advancing edge is a soft thermal falloff rather than a rectangular cut.
  const sweep=(start,end,w,h,f,reverse=false)=>{
   if(f<=0)return;
   if(f>=1)c.fillStyle='#fff';
   else{
    const cx=reverse?end-(end-start)*f:start+(end-start)*f;
    c.fillStyle=grad(cx-13,0,cx+13,0,...(reverse?['#fff0','#ffffff1c','#ffffffb8','#fff']:['#fff','#ffffffb8','#ffffff1c','#fff0']))
   }
   c.fillRect(0,w,600,h)
  };
  const arc=f=>.5-.5*cos(.13+(pi-.26)*clamp(f));
  sweep(148,452,0,154,q===0?0:q>=.5?1:arc(2*q));
  sweep(122,478,154,166,q<=.5?0:q===1?1:arc(2*q-1),true);
  c.globalCompositeOperation='source-in';paste(this.hot);c.restore();
  c=this.surface;c.clearRect(0,0,600,320);c.drawImage(this.images.cold,0,0,600,320);
  c.save();c.globalAlpha=clamp((.955+.045*q)*P.heat);paste(this.reveal);c.restore();
  c=target;this.previous=q
 }
 wake(){if(!this.tick&&this.isConnected)this.tick=requestAnimationFrame(t=>this.draw(t))}
 draw(t){
  this.tick=0;
  c=this.engine;c.clearRect(0,0,600,320);c.save();const more=this.render(t*.001);c.restore();
  if(more&&this.isConnected&&(this.seen||this.playing))this.tick=requestAnimationFrame(t=>this.draw(t))
 }
 render(t){
  if(this.playing)this.move((t-this.started)/this.duration*100,'frame');
  const q=this.level/100,dt=t-this.stop,fx=reduced?0:t;
  if(!this.view&&this.surface&&q!==this.previous)this.compose(q);
  const moving=!reduced&&P.hover>0;
  const pulse=moving?sin(fx*1.48)*P.hover:0;
  const drift=moving?sin(fx*.84)*.022*P.hover:0;
  this.cy=138+7.3*pulse;
  this.output.style.setProperty('--center',this.cy/3.2+'%');
  // The shadow on the ground, which tightens as the ring rises.
  c.save();c.translate(300,281);
  c.scale(1-.046*pulse,.113-.014*pulse);
  c.globalAlpha=clamp(.82+.12*pulse);oval(0,0,194,194,radial(0,0,194,'#020101','#080302c9','#11060000'));c.restore();
  c.save();c.translate(300,this.cy);c.rotate(drift);c.translate(-300,-160);
  let rock=.46;
  if(this.view){
   this.tiltX+=(this.px-this.tiltX)*.095;this.tiltY+=(this.py-this.tiltY)*.095;
   const motion=moving?P.hover:0;
   rock+=motion*(sin(fx*1.12)*.037+this.tiltY*.054);
   this.view(q,this.cy,rock,drift+motion*this.tiltX*.063,motion*(.026*cos(fx*.89)+.038*this.tiltX),P.reflection,fx);
  }else if(this.surface)paste(this.surface);
  // The bright point where the fire has reached, and the sparks that rise from it.
  const a=q*tau;
  const x=300-(q<.5?143:168)*cos(a);
  const y=160-(q<.5?143:168)*rock*sin(a);
  const hot=clamp(P.magic);
  c.globalCompositeOperation='lighter';
  if(q>0&&q<1){
   const brightness=clamp(Math.abs(sin(a))*3.5);
   c.globalAlpha=.52*hot*brightness;
   oval(x,y,34,34,radial(x,y,34,'#ffca60','#ff49086a','#ff480500'));
   if(!reduced)for(let i=0;i<8;i++){
    const k=(i*.347+fx*(.6+i*.021))%1;
    c.globalAlpha=hot*brightness*(1-k);
    lift(x+(i%2?1:-1)*(3+i*1.8)*k,y-k*(24+2.8*i),.61)
   }
  }
  // When the circle closes, sparks lift off all the way round.
  if(dt>0&&dt<1.35&&!reduced){
   for(let i=0;i<52;i++){
    const f=dt-i%8*.047;if(f<0||f>1)continue;
    const v=i*5.281,px=300+161*sin(v),py=160+74*cos(v);
    c.globalAlpha=(1-f)*hot;lift(px+sin(v)*28*f,py-72*f*(1+.41*sin(i)),.82)
   }
  }
  c.restore();
  return moving||this.playing||(!reduced&&dt<1.35)
 }
});
