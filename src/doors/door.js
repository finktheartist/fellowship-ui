// <fellowship-door>: the Round Door, a switch. A round green door on a brass rail rolls between two places on an
// oak board under a turf roof. Rolled to the right it uncovers a leaded window with the hearth lit behind it,
// which is on; rolled back over the window it is off.
dress(TAG,520,'480/320','& button{inset:20% 10%;border-radius:999px;touch-action:manipulation}');
customElements.define(TAG,class extends Door{
 get W(){return 480}
 get H(){return 320}
 get initial(){return 1}
 start(){
  this.files=['hearth','door'];this.knocks=[];this.secret=-9;
  this.x=+this.on;this.v=0;
  this.insertAdjacentHTML('beforeend','<button type="button" role="switch"></button>');
  this.btn=this.querySelector('button');
  this.btn.setAttribute('aria-label',this.getAttribute('aria-label')||'Hearth light');
  this.btn.setAttribute('aria-checked',this.on);
  this.btn.onclick=()=>this.set(!this.on,true)
 }
 set(on,loud){
  if(on===this.on)return;
  this.on=on;this.btn.setAttribute('aria-checked',on);this.changed();
  if(loud){
   const now=performance.now()*.001;
   this.knocks=this.knocks.filter(t=>now-t<1.85);this.knocks.push(now);
   foley('key_latch',.4,.65);tone(165,.2,.145,0,.51);
   foley(on?'hinges':'damp',.58,.56,.18,'wood');
   tone(92,.25,.36,.24,.5);
   // Three turns in under two seconds and something outside knocks back, and leaves a mark on the door.
   if(this.knocks.length===3){
    this.knocks=[];this.secret=now;
    [0,.19,.42].forEach((d,i)=>{tone(235-i*14,.34,.24,d+.4,.53);foley('stone-b',.32,.86,d+.4,'reply'+i)});
    [392,493.88,587.33,784].forEach((f,i)=>chime(f,1+i*.104,.62))
   }
   this.tell()
  }
  this.wake()
 }
 prepare(){
  this.base=make(400,280,()=>{
   shadow(15*P.shadow,12,.86,5);c.drawImage(this.layers.hearth,18,32,364,216);
   c.shadowColor='transparent'
  });
  this.door=make(196,196,()=>{
   shadow(9*P.shadow,8,.92,4);c.drawImage(this.layers.door,14,14,168,168);
   c.shadowColor='transparent'
  })
 }
 render(t,d){
  const goal=+this.on,moving=spring(this,goal,d,295,26);
  c.translate(240,158);c.scale(1.22,1.22);c.translate(-300,-157);
  paste(this.base,100,17);const x=222+156*this.x,when=t-this.secret;
  // the window glows as the door rolls off it
  if(this.x>0){
   c.save();c.globalAlpha=clamp(this.x);c.globalCompositeOperation='screen';
   oval(222,157,102,102,radial(222,157,102,'#ffb83437','#fc790e55','#e85f0000'));c.restore()
  }
  c.save();c.translate(x,157);c.rotate((goal-this.x)*.17);paste(this.door,-98,-98);
  if(when>0&&when<4){
   c.globalAlpha=clamp((when-.65)*3)*clamp((4-when)*1.8);
   c.shadowColor='#74dbff';c.shadowBlur=8*DENSITY*P.magic;
   path('M24 -21L31 -27 31 12M18 -12L38 -1M20 8L41 -16',null,1.7,'#d7faff');
   c.shadowBlur=0;
   if(!reduced)for(let i=0;i<12;i++){
    const n=when-.85-i*.044;if(n<0||n>1.3)continue;
    c.globalAlpha=clamp(1.3-n);lift(28+sin(i*13)*n*30,-10-n*45,1.2)
   }
  }c.restore();
  return moving||when<4
 }
});
