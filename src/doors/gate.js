// <fellowship-gate>: the Moon Gate, a hold-to-confirm button. Two leaves of dark stone stand in a carved arch
// between two silver trees. Hold the star: light spreads through the inlay and seven runes on the arch light one
// by one. Keep holding until the last and the leaves part on a moonlit valley. A press closes it again.
dress(TAG,480,'400/320','& button{inset:12% 18.5% 13%;border-radius:45% 45% 10% 10%;touch-action:none;-webkit-touch-callout:none}');
// What stands behind the gate: stars, a moon, three ridges, a lake and two wooded banks, drawn in code.
function inTheDistance(){
 const sky=grad(0,-120,0,72,'#060e1c','#14293b','#6d9daa','#ffd094');rect(-85,-114,170,220,0,sky);
 for(let i=0;i<170;i++)oval(rand()*168-84,rand()*125-113,rand()*.72,.59,'#efffffab');
 oval(0,-38,66,66,radial(0,-38,66,'#ffffdbbc','#cbeefa38','#c1ffff00'));
 oval(0,-38,17,17,radial(-6,-40,22,'#fffff6','#f4f5d7','#e3e9ce'));
 for(let j=0;j<3;j++){
  const y=22+j*13;
  const p=new Path2D();p.moveTo(-85,67);
  for(let x=-85;x<=85;x+=2)p.lineTo(x,y-Math.abs(x)*.48+7*sin(x/(6+j)+j*4)+4*sin(x/3+j*1.5)+rand()*5);
  p.lineTo(85,69);path(p,['#41596c','#263c4f','#142a36'][j])
 }
 rect(-84,54,168,55,0,grad(0,54,0,106,'#6e9fad','#253f53','#0d1c2c'));
 for(let j=0;j<240;j++){
  const x=rand()*168-84,y=54+rand()*46;
  rect(x,y,rand()*7,.31+rand()*.56,0,Math.abs(x)<(rand()*16+4)?'#ffffdb72':'#0b283762')
 }
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  path('M87 10Q65 41 41 57L20 69L57 82L89 107Z','#0a1a22');
  for(let j=0;j<42;j++){
   const x=30+rand()*59,y=90-x*.61+rand()*10;
   c.save();c.translate(x,y);const z=x/85*rand()+.46;c.scale(z,z);
   path('M0 -36L-4 -20L-2 -23L-6 -13L-3 -15L-7 -7L-5 -8L-10 0L1 -2L9 0L6 -6L8 -5L4 -15L6 -13L2 -24L4 -21Z','#07151c');c.restore()
  }
  c.restore()
 }
}
// Seconds the star has to be held.
const HOLD=1.14;
customElements.define(TAG,class extends Door{
 get W(){return 400}
 get H(){return 320}
 get initial(){return 0}
 start(){
  this.files=['portico','moonstone','starlit'];this.held=-1;this.secret=-10;
  this.x=this.charge=+this.on;this.v=0;
  this.insertAdjacentHTML('beforeend','<button type="button"></button>');
  const btn=this.btn=this.querySelector('button');this.label();
  const down=()=>{
   if(this.held>=0)return;
   if(this.on){this.set(false,true);return}
   this.held=performance.now()*.001;foley('brass_pick',.49,.64);breath(1.2,.12,0,340);this.wake()
  };
  const release=()=>{if(this.held>=0){this.held=-1;this.wake()}};
  btn.onpointerdown=e=>{if(e.button===0){btn.setPointerCapture(e.pointerId);down()}};
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=btn.onblur=release;
  btn.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)down()}};
  btn.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release()}};
  btn.oncontextmenu=e=>e.preventDefault();
  // A click that came from no pointer and no key is assistive technology: it cannot hold, so it opens at once.
  btn.onclick=e=>{if(e.detail===0&&this.held<0)this.set(!this.on,true)}
 }
 label(){
  this.btn.setAttribute('aria-pressed',this.on);
  this.btn.setAttribute('aria-label',this.on?'Close the gate':this.getAttribute('aria-label')||'Hold to open the gate')
 }
 set(on,loud){
  if(on===this.on)return;
  this.on=on;this.held=-1;this.label();
  if(on)this.secret=performance.now()*.001;
  this.changed();
  if(loud){
   foley('stone',.64,on?.75:.9);foley('slide',.38,.58,.09);tone(78,.17,.94,.09,.52);
   if(on){[220,329.63,440,659.25].forEach((v,i)=>chime(v,.15*i,.63));breath(2.3,.19,.12,554)}
   else foley('wax_seat',.62,.59,.54);
   this.tell(on?'open':'close')
  }
  this.wake()
 }
 prepare(){
  this.gate=relief(this.layers.portico,336,284,8,7);
  this.sky=make(336,284,()=>{c.translate(168,142);inTheDistance()});
  this.light=sheet(336,284);
  this.leaves=sheet(336,284)
 }
 render(t,d){
  const last=this.charge;
  if(this.held>=0){
   this.charge=clamp((t-this.held)/HOLD);
   // one rising note for each rune as it lights
   if(Math.floor(last*7)<Math.floor(this.charge*7))tone(330*2**(Math.floor(this.charge*7)/7),.048,.53);
   if(this.charge>=1)this.set(true,true)
  }else this.charge=this.on?1:Math.max(0,this.charge-d*2.6);
  const active=spring(this,+this.on,d,49,13.8),q=clamp(this.x),k=this.charge;
  const age=t-this.secret;
  c.translate(200,161);c.scale(1.075,1.075);
  // the valley, seen through the arch, and the two leaves sliding apart over it
  c.save();c.clip(new Path2D('M-81 104V-29A81 81 0 0 1 81 -29V104Z'));
  centered(this.sky,0,0);
  const old=c;c=this.leaves;c.clearRect(0,0,336,284);c.drawImage(this.layers.moonstone,0,0,336,284);
  if(k>0){
   // the lit inlay, let through a circle that grows from the star
   c=this.light;c.clearRect(0,0,336,284);c.drawImage(this.layers.starlit,0,0,336,284);
   c.save();c.globalCompositeOperation='destination-in';
   const r=k*186;c.fillStyle=radial(168,146,r,'#fff','#fff','#ffffffe3','#fff0');c.fillRect(0,0,336,284);c.restore();
   c=this.leaves;paste(this.light)
  }
  c=old;
  for(const s of [-1,1]){
   c.save();c.scale(s,1);c.translate(84*q,0);c.clip(new Path2D('M-.25 -142H165V142H-.25Z'));c.scale(s,1);centered(this.leaves,0,0);c.restore()
  }
  c.restore();centered(this.gate,0,0);
  if(k>0){
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=clamp(k*P.magic);
   for(const s of [-1,1])oval(s*100,0,85,85,radial(s*100,0,81,'#6ae9ff2b','#36baff00'));
   if(k<1){const ring=new Path2D();ring.arc(0,4,34,-pi/2,k*tau-pi/2);path(ring,null,1.4,'#c3f7ff')}
   for(let i=0;i<7;i++){
    const a=pi*(1-(i+1)/8);
    glint(91*cos(a),-29-91*sin(a),clamp(7*k-i)*.51*(.91+.09*sin(7*t+i)),'#d1faff')
   }
   c.restore()
  }
  // once it is open, one star crosses the sky
  if(this.on&&age<3.4&&age>.93){
   const u=clamp((age-.93)/1.6);
   if(!reduced)glint(-52+104*u,-67+18*u,Math.sin(u*pi)*P.magic*.52,'#faffff')
  }
  return active||this.held>=0||(!this.on&&k>0)||age<3.4
 }
});
