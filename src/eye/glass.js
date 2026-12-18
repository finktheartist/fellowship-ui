const glassVertex=`#version 300 es
out vec2 coord;
void main(){
 vec2 t=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 coord=t*2.-1.;gl_Position=vec4(coord,0.,1.);
}`;
const glassPixel=`#version 300 es
precision highp float;
in vec2 coord;
out vec4 frag;
uniform sampler2D sky,iris;
uniform vec4 gaze,light,phase,shape,effect;
uniform vec3 tint;
uniform vec4 optics;
const float TAU=6.2831853;
mat2 rot(float t){float s=sin(t),c=cos(t);return mat2(c,s,-s,c);}
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float band(float a,float center,float w){return exp(-sq((a-center)/w));}
vec3 env(vec3 d,float blur){
 d.xz=rot(.92+.016*sin(phase.x*.46))*d.xz;
 vec2 uv=vec2(atan(d.x,d.z)/TAU+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
 vec3 h=textureLod(sky,uv,blur).rgb;return h*h*h*h*32.;
}
float lightbox(vec3 d,vec3 axis,vec2 bounds,float blur){
 vec3 a=normalize(axis),u=normalize(cross(vec3(0,1,0),a)),v=cross(a,u);
 vec2 q=abs(vec2(dot(d,u),dot(d,v)))/bounds;
 return (1.-smoothstep(1.-blur,1.+blur,max(q.x,q.y)))*step(.01,dot(d,a));
}
vec3 coat(vec3 d){
 vec3 a=env(d,4.9);
 vec3 h=env(d,4.15);
 vec3 l=(.054*a+.017*h)*vec3(.53,.48,.39);
 l+=vec3(9.2,9.1,8.7)*lightbox(d,vec3(-.64,.76,.19),vec2(.307,.097),.13);
 l+=vec3(1.72,1.78,2.1)*lightbox(d,vec3(-.62,.76,.19),vec2(.45,.23),.61);
 l+=vec3(4.1,3.6,2.9)*lightbox(d,vec3(-.73,.67,-.109),vec2(.22,.027),.17);
 l+=vec3(3.4,4.1,5.3)*lightbox(d,vec3(.86,.37,-.35),vec2(.061,.46),.32);
 l+=vec3(2.3,1.7,.97)*lightbox(d,vec3(-.9,-.36,-.42),vec2(.071,.38),.28);
 l+=vec3(7.,5.6,4.4)*exp(-sq(length(d-normalize(vec3(.21,.24,.96)))/.048));
 return l;
}
vec3 aces(vec3 v){
 v=max(v,vec3(0.));
 return pow(clamp(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14),0.,1.),vec3(.454545));
}
float hash(vec2 p){
 vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
vec3 turn(vec3 d){
 d.xz=rot(gaze.x)*d.xz;d.yz=rot(gaze.y)*d.yz;return d;
}
vec3 glassIris(vec3 hit,vec3 r,vec2 uv,float rim){
 float t=phase.x,spin=phase.y,pulse=phase.z;
 float sleep=shape.w;
 float rad=length(hit.xy),theta=atan(hit.y,hit.x)/TAU+.5;
 float outer=gaze.z;
 // Two intersecting circular arcs keep both points sharp as the pupil dilates.
 // Work in eye space so the slit refracts and turns with the iris.
 float height=outer*(.654+.124*gaze.w);
 float width=height*(.062+.526*gaze.w);
 float offset=(height*height-width*width)/(2.*width);
 float dist=length(vec2(abs(hit.x)+offset,hit.y))-(offset+width);
 float antialias=max(.0012,.64*fwidth(dist));
 // Fan the fibres from the sides of the slit into the circular outer iris.
 float l=max(dist,0.)/max(.0001,max(dist,0.)+outer-rad);
 float stretch=mix(.42,1.,smoothstep(0.,.91,l));
 float start=atan(hit.y*stretch,hit.x)/TAU+.5;
 float s=start+.0032*sin(t*1.18+theta*TAU*6.)*sin(clamp(l,0.,1.)*3.14)+spin;
 vec3 fibres=textureLod(iris,vec2(s,clamp(l,.002,.997)),.17).rgb;
 vec3 grain=textureLod(iris,vec2(s-.008,clamp(l+.021,.005,.99)),1.68).rgb;
 vec3 veil=textureLod(iris,vec2(theta-spin*.27+.01*sin(l*4.),fract(rad*.81+.04*cos(t*.7))),3.1).rgb;
 float edge=outer*(.984+.013*veil.b+.005*sin(theta*TAU*36.));
 float cut=dist+.002*(fibres.g-.5);
 float a=smoothstep(-antialias,antialias,cut)*(1.-smoothstep(edge-.073,edge+.012,rad));
 float darkness=1.-smoothstep(.86,1.14,rad/outer);
 float ridge=pow(sat(1.62*fibres.r-.25),2.)+.48*sq(fibres.b)+.17*grain.r;
 float intensity=(.08+ridge*(.39+2.7*sq(fibres.g)))*(.25+.78*band(l,.32,.46));
 float flow=pow(sat(.5+.5*cos(TAU*(theta*2.-phase.y*4.)+l*3.)),6.)*shape.x;
 float arc=fract(theta*6.+phase.y*5.5);
 float teeth=(1.-smoothstep(.12,.15,abs(arc-.5)))*shape.y;
 float split=effect.y*smoothstep(.69,.84,abs(sin(19.*theta+2.*sin(39.*theta))));
 intensity*=1.+1.94*flow+.86*teeth+.72*pulse-.8*split;
 vec3 flame=tint*intensity+vec3(1.,.74,.27)*pow(max(intensity-.47,0.),2.5)*.27;
 flame+=tint*(1.25*band(dist/outer,.018,.038)+.31*band(l,.12,.16));
 flame*=.62+.47*max(-hit.y,0.)+.19*sin(theta*TAU+1.24);
 vec3 ink=vec3(.0012,.00065,.001)+tint*.0035*band(dist,0.,.042);
 vec3 body=mix(ink,flame*light.x,a);
 // The dark annulus is translucent obsidian. Under the curved wall, gold veins catch light.
 float veins=pow(sat((veil.r-.32)*2.4),2.2)*(.54+fibres.b);
 vec3 cir=textureLod(iris,vec2(theta+.071*rad,fract(2.15*rad-.041*t)),2.1).rgb;
 float layer=pow(sat((cir.r-.28)*2.),3.)*sq(veil.g+.14);
 float scattered=pow(sat((1.-hit.y)*.52),1.72);
 float lip=rad/outer;
 float glints=band(lip,1.033,.014)*(.29+.58*veins);
 float limbs=band(rad,.886,.011)+band(rad,.912,.004)*.7;
 float sparks=pow(sat(3.5*(cir.b-.54)),4.)*pow(sat(3.2*(veil.r-.32)),4.);
 float under=.006+.028*veins+.13*layer+.31*glints+limbs*.32*(.15+layer)+sparks*.37;
 vec3 rock=vec3(.003,.0035,.005)+tint*under*(.17+1.87*scattered)*light.x;
 body=mix(body,rock,smoothstep(outer-.058,outer+.03,rad));
 body+=tint*.11*light.x*band(lip,.96,.164)*(.37+veins);
 float waves=phase.w;
 float crest=band(rad,outer+(1.-outer)*waves,.018)*sin(waves*3.14159265);
 body+=tint*crest*(effect.x*1.11+shape.z*.37);
 float sectors=(.42+.58*smoothstep(.1,.19,abs(fract(theta*12.+spin*3.)-.5)));
 body+=tint*(teeth*.37*band(lip,1.065,.04)+shape.y*sectors*.68*band(lip,1.12,.013));
 body+=tint*effect.z*band(lip,1.14,.019)*(.49+.28*sin(t*3.));
 body+=tint*effect.y*band(uv.y,.13*sin(uv.x*8.)+.03*sin(uv.x*78.),.007)*darkness;
 if(sleep>.0){
  float f=smoothstep(.008,.051,abs(hit.y+.04-.27*hit.x*hit.x));
  body=mix(body,vec3(.002,.002,.003)+tint*.02*under,sleep*(.64+.36*f));
  body+=tint*band(hit.y+.04-.27*hit.x*hit.x,0.,.008)*sleep*.2*darkness;
 }
 return body;
}
void main(){
 vec2 uv=coord*1.23;
 float rr=length(uv);float aa=fwidth(rr);
 if(rr>1.+aa){frag=vec4(0);return;}
 vec3 normal=vec3(uv,sqrt(max(.0,1.-dot(uv,uv))));
 normal=normalize(normal);
 vec3 view=vec3(0.,0.,1.);
 vec3 ray=refract(-view,normal,1./optics.x);
 float b=-dot(normal,ray);
 float travel=b-sqrt(max(.0001,b*b-.334144));
 vec3 hit=turn(normal+travel*ray)/.816;
 vec3 reflection=reflect(-view,normal);
 vec3 other=normalize(normal+ray*2.*b);
 vec3 thru=refract(ray,-other,optics.x);
 float fr=.038+.96*pow(1.-normal.z,5.);
 vec3 film=glassIris(hit,ray,uv,normal.z);
 float lower=pow(sat(.5-.5*normal.y),3.);
 float around=pow(sat(1.-normal.z),2.);
 float caustic=band(rr,.944,.028)*(.26+.74*lower)+band(rr,.987,.006)*.52;
 vec3 back=env(thru,5.1)*.019*pow(rr,5.);
 vec3 lightField=tint*(caustic*(.095+1.08*lower)+.137*around)*light.x;
 lightField+=tint*light.x*lower*.094*band(rr,.813,.146);
 film+=lightField*optics.z+back;
 film=mix(film,coat(reflection)*optics.y,fr);
 vec3 outRGB=aces(film*optics.w);
 outRGB+=vec3(hash(gl_FragCoord.xy)-.5)*.013;
 frag=vec4(outRGB,1.-smoothstep(1.-aa,1.+aa,rr));
}`
