const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const P=tuned({
 gain:[.42,0,1,.01],heat:[1,.15,2,.05],reflections:[.87,.05,2,.01],glass:[1.47,1.12,1.6,.01],
 rim:[.88,0,2,.01],gaze:[1,0,1.35,.05],pupil:[1,.68,1.32,.01],speed:[1,.4,1.6,.05]
});
// iris radius, pupil fraction, energy, linear colour, iris rotation speed
const looks={
 idle:     [.60,.432,1.16,1.12,.207,.018,.0006],
 listening:[.67,.51,1.28,1.10,.417,.078,.002],
 thinking: [.535,.337,1.26,1.23,.189,.019,.047],
 tool:     [.585,.257,1.48,1.29,.286,.023,.031],
 speaking: [.661,.38,1.24,1.19,.35,.046,-.005],
 waiting:  [.688,.61,.95,1.06,.293,.024,.0001],
 done:     [.623,.385,1.18,.57,.88,.44,.001],
 error:    [.562,.324,1.08,1.69,.023,.006,.001],
 asleep:   [.461,.548,.61,.48,.081,.027,.0]
};
function program(gl){
 const p=gl.createProgram();
 for(const [type,src]of [[gl.VERTEX_SHADER,glassVertex],[gl.FRAGMENT_SHADER,glassPixel]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);return p
}
async function build(el){
 const gl=el.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!gl)return null;
 const p=program(gl);
 const uniforms=Object.fromEntries(['gaze','light','phase','shape','effect','tint','optics'].map(k=>[k,gl.getUniformLocation(p,k)]));
 const update=(k,...v)=>gl.uniform4f(uniforms[k],...v);
 function texture(name,unit,w,h,bytes){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,bytes);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bytes);
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(gl.getUniformLocation(p,name),unit)
 }
 // Both textures are stored as images: a procedural iris, and Greg Zaal's CC0 Courtyard sky (fourth-root RGB).
 const im=new Image();im.src=asset('iris.webp');const sky=new Image();sky.src=asset('sky.webp');await Promise.all([im.decode(),sky.decode()]);
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 texture('iris',0,0,0,im);
 texture('sky',1,0,0,sky);
 return data=>{
  gl.viewport(0,0,el.width,el.height);
  update('gaze',...data.gaze);update('light',...data.light);update('phase',...data.phase);
  update('shape',...data.shape);update('effect',...data.effect);
  update('optics',P.glass,P.reflections,P.rim,1.04);gl.uniform3f(uniforms.tint,...data.tint);
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
class AgentEye extends HTMLElement{
 connectedCallback(){
  if(this.el){this.wake();return}
  this.el=document.createElement('canvas');this.el.setAttribute('aria-hidden',true);this.append(this.el);
  this.setAttribute('role','img');this.mood='idle';this.light=[...looks.idle];this.phase=0;this.elapsed=0;
  this.tx=this.ty=this.dx=this.dy=this.voice=this.flash=this.sweep=0;
  this.wave=1;this.intensity=1;this.when=-1;this.started=performance.now();
  this.mix=[0,0,0,0,0,0,0,0];this.active=true;
  this.resize=new ResizeObserver(()=>{this.size();this.wake()});this.resize.observe(this);
  this.visible=new IntersectionObserver(([entry])=>{this.active=entry.isIntersecting;this.wake()});this.visible.observe(this);
  this.el.addEventListener('webglcontextlost',e=>{e.preventDefault();this.paint=null;this.fallback()});
  this.el.addEventListener('webglcontextrestored',()=>this.init());
  document.addEventListener('visibilitychange',()=>{this.prev=null;this.wake()});
  reduce.addEventListener('change',()=>this.wake());this.size();this.init()
 }
 disconnectedCallback(){cancelAnimationFrame(this.frame);this.frame=0}
 size(){
  let n=clamp(Math.round(this.clientWidth*(devicePixelRatio||1)*1.12),152,988);
  if(this.el.width!==n)this.el.width=this.el.height=n
 }
 async init(){
  try{this.paint=await build(this.el)}catch(err){console.warn('Using rendered state frames.',err.message)}
  this.ready=true;
  if(this.paint){this.draw(performance.now());this.dataset.mode='webgl'}
  else this.fallback()
 }
 fallback(){
  this.dataset.mode='still';let f=this.querySelector('img');
  if(!f){f=new Image();f.alt='';this.append(f)}
  f.src=asset(this.mood+'.webp')
 }
 setAgent(a){
  this.agent=a;a.onChange(state=>{if(this.agent===a)this.setState(state)});this.setState(a.state)
 }
 setState(s){
  if(!Object.hasOwn(looks,s))return;
  this.mood=s;this.dataset.state=s;this.setAttribute('aria-label',LABELS[s]);this.started=performance.now();this.when=this.started-.2;
  this.wave=0;this.flash=s==='done'?.94:.26;
  if(this.ready&&!this.paint)this.fallback();
  this.wake()
 }
 wake(){
  if(!this.paint||!this.active||this.frame||!this.isConnected||document.hidden)return;
  this.frame=requestAnimationFrame(t=>this.draw(t))
 }
 draw(now){
  this.frame=0;if(!this.paint)return;
  const dt=clamp((now-(this.prev??now-17))*.001,.0001,.07),s=this.mood,a=this.agent;
  this.prev=now;
  const still=reduce.matches;
  const lerp=(a,b,k=11)=>a+(b-a)*(still?1:1-Math.exp(-dt*k*P.speed));
  if(!still)this.elapsed+=dt*P.speed;
  const t=this.elapsed,age=(now-this.started)/1000;
  const look=looks[s],sin=Math.sin,cos=Math.cos;
  if(a){
   a.tick(now);
   for(const e of a.events)if(e.at>this.when){
    this.when=e.at;
    if(e.type==='tool'){this.flash=.96;this.wave=0}
    if(e.type==='token')this.flash=Math.max(this.flash,.13)
   }
  }
  this.light=this.light.map((x,i)=>lerp(x,look[i],i===1?15:9));
  this.mix=this.mix.map((x,i)=>lerp(x,+(i===STATES.indexOf(s)-1),10));
  const [listen,think,work,speak,wait,done,error,sleep]=this.mix;
  this.voice=lerp(this.voice,still?.28*(speak+listen):a?.voice(now)||0,22);
  let [r,pupil,power,R,G,B,spin]=this.light;
  const v=this.voice;
  this.phase+=still?0:dt*spin*P.speed;
  this.flash=still?0:this.flash*Math.exp(-dt*4.2);
  this.wave=still?1:clamp(this.wave+dt*1.44*P.speed);
  const freq=still?0:sin(t*2.2)+.47*sin(t*3.93);
  const pulse=still?0:this.flash;
  const listenWave=(t*.84)%1;
  const jump=.068*Math.tanh(4*sin(t*2.61));
  let x=this.tx*.32*P.gaze,y=this.ty*.29*P.gaze;
  if(s==='thinking'){x=-.245+.098*cos(t*2.37);y=.32+.048*sin(t*2.37)}
  if(s==='listening'){x*=.66;y=y*.65+.039}
  if(s==='tool'){x=jump*2.8;y=-.14+.027*sin(t*3.1)}
  if(s==='waiting'||s==='done'||s==='asleep'){x=y=0}
  if(s==='error'){x=.036*sin(48*t)*Math.exp(-age*1.84);y=-.124}
  if(s==='speaking'){x=.037*cos(t*2.57);y=.051*sin(t*2.2)}
  this.dx=lerp(this.dx,still?0:x,s==='thinking'?4:14);
  this.dy=lerp(this.dy,still?0:y,12);
  r+=.047*v+.014*freq+.023*pulse;
  pupil+=.026*freq+.112*v*(listen-speak)-.073*pulse+.036*wait*sin(t*4.16);
  const energy=power*(1+.077*freq+.17*pulse+.4*v)*P.heat;
  this.paint({
   gaze:[this.dx,this.dy,r,clamp(pupil*P.pupil,.17,.81)],
   light:[energy,t,age,0],phase:[t,this.phase,pulse+v*.76,listen+speak>.48?listenWave:this.wave],
   shape:[think,work,listen+speak,sleep],
   effect:[done,error,wait,0],tint:[R,G,B]
  });
  this.style.setProperty('--power',Math.min(1,energy*.74+(done?.15:0)));
  this.style.setProperty('--light',`${Math.round(247*clamp(R))} ${Math.round(210*clamp(Math.sqrt(G)))} ${Math.round(128*clamp(Math.sqrt(B)))}`);
  if(!still)this.wake()
 }
}
