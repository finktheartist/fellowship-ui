// <fellowship-ring>, part one: the gold band, drawn in WebGL 2.
// A comfort-fit ring section is revolved into a mesh and lit by Greg Zaal's CC0 Courtyard sky. Two pictures of
// lettering (inner.png for the inside wall, outer.png for the outside) press the inscription into the metal
// and say where the fire shows through. The lettering is original text set in Tengwar Annatar Italic by
// Johan Winge; only those two rendered lines are in the file, not the font.
const pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin;
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tuning, as [value, min, max, step]: loudness, the two sound layers, seconds for play(), sparks, idle
// movement, how hot the letters burn, how bright the metal is and how far the sky is turned.
const P=tuned({gain:[.26,0,1,.01],voices:[1,0,1.6,.01],embers:[1,0,1.6,.01],duration:[5,1.5,15,.1],magic:[1,.2,2,.05],hover:[1,0,2,.05],heat:[1,.25,1.8,.05],brightness:[1,.2,2,.05],reflection:[.023,0,1,.01]});
const goldVertex=`#version 300 es
precision highp float;
layout(location=0)in vec3 pos;
layout(location=1)in vec3 n;
uniform vec4 pose;
out vec3 N,pt,world,T,H;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 turn(vec3 p){
 p.xy=rot(pose.w)*p.xy;
 p.yz=rot(-acos(pose.x))*p.yz;
 p.xy=rot(pose.y)*p.xy;
 return p;
}
void main(){
 pt=pos;world=turn(pos);N=turn(n);T=turn(normalize(vec3(-pos.y,pos.x,0.)));H=turn(vec3(0.,0.,1.));
 gl_Position=vec4(world.x/126.,world.y/67.2+(160.-pose.z)/160.,-world.z/105.,1.);
}`;
const goldPixel=`#version 300 es
precision highp float;
in vec3 N,pt,world,T,H;
uniform sampler2D sky;
uniform sampler2D innerText;
uniform sampler2D outerText;
uniform vec4 state;
uniform vec3 env;
out vec4 color;
const float PI=3.14159265;
float noise21(vec2 p){
 vec3 t=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 t+=dot(t,t.yzx+33.33);return fract((t.x+t.y)*t.z);
}
float ink(vec2 uv,bool back,float lod){
 return back?textureLod(innerText,uv,lod).r:textureLod(outerText,uv,lod).r;
}
vec3 environment(vec3 ray,float blur){
 float u=.5-atan(ray.y,ray.x)/(2.*PI)+env.x;
 float v=.5+asin(clamp(ray.z,-1.,1.))/PI;
 vec3 s=textureLod(sky,vec2(u,v),blur).rgb;
 s*=s;
 return s*s*32.;
}
float stripLight(vec3 dir,vec3 center,vec2 size){
 center=normalize(center);
 vec3 x=normalize(cross(center,vec3(0,1,0))),y=cross(x,center);
 vec2 d=abs(vec2(dot(dir,x),dot(dir,y)))/size;
 return (1.-smoothstep(.36,1.1,max(d.x,d.y)))*smoothstep(.1,.65,dot(center,dir));
}
vec3 toneMap(vec3 v){
 v=max(v,vec3(0.));vec3 a=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);
 return pow(clamp(a,0.,1.),vec3(.45455));
}
void main(){
 vec3 n=normalize(N),e=normalize(vec3(-world.xy/850.,1.));
 vec3 r=normalize(vec3(pt.xy,0.));
 bool back=length(pt.xy)<65.;
 float edge=back?1.:-1.;
 float a=atan(pt.x,edge*pt.y);
 vec2 uv=vec2(.5+a/PI,.5-pt.z/25.2);
 float u=uv.x,progress=back?.5*u:1.-.5*u;
 vec2 px=vec2(1./3072.,1./320.);
 float s=0.,bl=0.,broad=0.;
 float footprint=clamp(log2(max(length(fwidth(uv)*vec2(3072,320)),1.))-.52,.12,2.9);
 if(min(uv.x,uv.y)>0. && max(uv.x,uv.y)<1.){
  s=ink(uv,back,footprint);
  vec2 dx=vec2(2.3*px.x,0.),dy=vec2(0.,2.3*px.y);
  float x=ink(uv+dx,back,1.6)-ink(uv-dx,back,1.6);
  float y=ink(uv+dy,back,1.6)-ink(uv-dy,back,1.6);
  n=normalize(n-(edge*normalize(T)*x+H*y)*.86);
  bl=ink(uv,back,4.1);broad=ink(uv,back,5.6);
 }
 float lathe=noise21(vec2(floor(pt.z*5.),floor(a*2.)))-.5;
 float pits=noise21(floor(vec2(a*1150.,pt.z*19.)))-.5;
 n=normalize(n+H*(lathe*.0035+pits*.0045)+T*pits*.0015);
 vec3 d=reflect(-e,n);
 float blur=clamp(2.27+lathe*.33+pits*.3+s*.65,1.25,4.);
 vec3 hdr=environment(d,blur);
 vec3 room=environment(d,5.2);
 vec3 L=mix(hdr,room,.14);
 // A reflected window, narrow flag and warm forge, fixed in world space.
 L+=vec3(4.6,4.5,4.15)*stripLight(d,vec3(-.75,.49,.54),vec2(.072,.76));
 L+=vec3(2.35,2.13,1.9)*stripLight(d,vec3(.92,.48,-.36),vec2(.135,.63));
 L+=vec3(.22,.15,.05)*stripLight(d,vec3(.24,-.9,.2),vec2(.63,.105));
 L+=vec3(2.15,2.05,1.89)*stripLight(d,vec3(.112,.823,-.565),vec2(.187,.16));
 L+=vec3(3.1,2.9,2.65)*stripLight(d,vec3(-.81,-.21,.3),vec2(.083,.39));
 L+=vec3(.014,.012,.01);
 // Occluded light, and the reflection from the opposing wall of the inner band.
 if(back){
  vec3 axis=H,ray=d-dot(axis,d)*axis;
  float travel=max(0.,-2.*dot(world-pt.z*axis,ray)/max(.001,dot(ray,ray)));
  float wall=(1.-smoothstep(11.,15.,abs(pt.z+travel*dot(d,axis))))*smoothstep(2.,8.,travel);
  vec3 hit=world+travel*d;
  vec3 opposite=normalize(hit-axis*dot(hit,axis));
  L=mix(L,environment(reflect(d,opposite),3.85)*vec3(.96,.68,.23),wall*.88)*.71;
 }
 float fre=pow(1.-max(0.,dot(n,e)),5.);
 vec3 Au=mix(vec3(1.,.64,.225),vec3(.985),fre*.83);
 vec3 metal=L*Au*vec3(1.09,1.02,.865)*env.y;
 metal*=1.-.915*smoothstep(.15,.92,s);metal+=s*vec3(.014,.004,.0007);
 float heat=smoothstep(-.018,.014,state.x-progress)*smoothstep(0.,.042,state.x)*state.y;
 float tip=exp(-pow(abs(state.x-progress)*54.,2.))*smoothstep(.02,.12,state.x)*(1.-smoothstep(.92,1.,state.x));
 vec3 base=toneMap(metal);
 float bounce=(bl*.57+broad*.49)*heat;
 float light=heat*smoothstep(.04,1.,s);
 base=mix(base,vec3(1.,.16,.018),clamp(1.62*bounce,0.,.88));
 base+=bounce*vec3(1.,.22,.055);
 base=mix(base,vec3(1.,.92,.56)+tip*vec3(0.,.17,.32),clamp(light*1.12,0.,1.));
 base+=vec3(.7,.19,.016)*tip*(broad+.13)*exp(-abs(pt.z)*.11)*state.w;
 color=vec4(base,1.);
}`;
// Returns a function that draws one frame, or null where there is no WebGL 2.
async function goldView(host){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});
 if(!gl)return null;
 const pr=gl.createProgram();
 function add(type,src){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(pr,shader)
 }
 add(gl.VERTEX_SHADER,goldVertex);add(gl.FRAGMENT_SHADER,goldPixel);gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
 gl.useProgram(pr);
 // Revolve the comfort-fit section through 512 meridians.
 const wall=[[69.65,-12.6],[70.18,-9.3],[70.64,-5],[70.8,0],[70.64,5],[70.18,9.3],[69.65,12.6],[69.4,13.48],[68.9,14.1],[68.1,14.45],[67,14.56],[63.1,14.5],[61.75,14.2],[61.04,13.7],[60.67,12.6],[60.31,9],[60,5],[59.9,0],[60,-5],[60.31,-9],[60.67,-12.6],[61.04,-13.7],[61.75,-14.2],[63.1,-14.5],[67,-14.56],[68.1,-14.45],[68.9,-14.1],[69.4,-13.48]];
 const k=wall.length,V=[],F=[];
 for(let i=0;i<512;i++){
  const a=tau*i/512,x=sin(a),y=-cos(a);
  wall.forEach(([r,z],j)=>{
   const [u,v]=wall[(j+k-1)%k],[s,t]=wall[(j+1)%k],length=Math.hypot(s-u,t-v);
   V.push(x*r,y*r,z,x*(t-v)/length,y*(t-v)/length,(u-s)/length);
   const l=(i+1)%512,h=(j+1)%k;
   F.push(i*k+j,l*k+j,l*k+h,l*k+h,i*k+h,i*k+j)
  })
 }
 const upload=(slot,data)=>{const buf=gl.createBuffer();gl.bindBuffer(slot,buf);gl.bufferData(slot,data,gl.STATIC_DRAW)};
 upload(gl.ARRAY_BUFFER,new Float32Array(V));upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(F));
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
 const where=name=>gl.getUniformLocation(pr,name);
 function texture(i,name){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(where(name),i);
  const param=(p,x)=>gl.texParameteri(gl.TEXTURE_2D,p,x);
  param(gl.TEXTURE_WRAP_S,i?gl.CLAMP_TO_EDGE:gl.REPEAT);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);param(gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 }
 // The sky is stored as fourth-root RGB, so it must reach the shader without a colour conversion.
 const picture=async name=>{const im=new Image();im.src=asset(name);await im.decode();return im};
 const [sky,inner,outer]=await Promise.all(['sky.webp','inner.png','outer.png'].map(picture));
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 texture(0,'sky');gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,sky);gl.generateMipmap(gl.TEXTURE_2D);
 [inner,outer].forEach((im,i)=>{
  texture(i+1,(i?'outer':'inner')+'Text');gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
  gl.generateMipmap(gl.TEXTURE_2D)
 });
 const pose=where('pose'),state=where('state'),env=where('env');
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
 const debug=gl.getExtension('WEBGL_debug_renderer_info');
 const software=debug&&/swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
 let last=0,nSlow=0;
 gl.clearColor(0,0,0,0);host.insertBefore(canvas,host.firstChild);
 // If the graphics context is lost the element falls back to its three flat pictures.
 canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;host.view=null;host.flat()});
 return function(q,cy,rock,roll,yaw,room,fx){
  const now=performance.now();
  if(software&&last&&now-last>33)nSlow++;
  last=now;
  const limit=nSlow>15?720:1720;
  const w=Math.max(540,Math.round(Math.min(limit,host.clientWidth*Math.max(window.devicePixelRatio,1.26))));
  if(canvas.width!==w){
   canvas.width=w;canvas.height=Math.round(w*320/600);gl.viewport(0,0,w,canvas.height)
  }
  gl.uniform4f(pose,rock,roll,cy,yaw);gl.uniform4f(state,q,P.heat,fx,P.magic);gl.uniform3f(env,room,P.brightness,0);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,F.length,gl.UNSIGNED_SHORT,0);
 }
}
