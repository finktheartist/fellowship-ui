'use strict'
// Coordinates are measured in the original prop plane. Each object gets a relief mesh.
const surfaceVertex = `#version 300 es
  precision highp float;
  uniform sampler2D h0,h1;
  uniform float state,dim;
  uniform int kind;
  uniform vec2 artScale;
  out vec2 uv;
  out vec3 position;
  float relief(vec2 p) {
    float blend = smoothstep(.3,.92,state);
    if(kind==2)blend=state;
    return mix(texture(h0,p).r,texture(h1,p).r,blend);
  }
  void main(){
    vec2 count=vec2(144.,96.);
    int tri=gl_VertexID/6,corner=gl_VertexID%6;
    vec2 vertex=vec2(tri%144,tri/144);
    if(corner==1||corner==4||corner==5)vertex.x+=1.;
    if(corner==2||corner==3||corner==5)vertex.y+=1.;
    uv=vertex/count;
    vec2 art=(uv-vec2(.5,artScale.y))/artScale.x+.5;
    float z=relief(art);
    position=vec3((art-.5)*vec2(1.5,1.),z*.128*dim);
    gl_Position=vec4(uv.x*2.-1.,1.-2.*uv.y,-position.z,1.);
  }`
const surfaceFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform sampler2D scene,sky,h0,h1;
  uniform int kind;
  uniform vec2 artScale,move,px;
  uniform vec3 ripple[4];
  uniform float day,state,activity,sec,shine;
  in vec2 uv;
  in vec3 position;
  out vec4 frag;
  const vec2 dims=vec2(1536.,1024.);
  const vec3 luma=vec3(.2126,.7152,.0722);
  float sat(float x){return clamp(x,0.,1.);}
  float sq(float a){return a*a;}
  float ball(vec2 v,vec2 r){vec2 d=v/r;return exp(-dot(d,d));}
  float lens(vec2 v,vec2 r){return 1.-smoothstep(.92,1.,length(v/r));}
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 k=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),mix(hash(k+vec2(0,1)),hash(k+1.),f.x),f.y);
  }
  vec3 reflected(vec3 N,vec3 V,float lod){
    vec3 R=reflect(-V,N);
    vec2 dir=vec2(atan(R.x,R.z)/6.2831853+.5,asin(clamp(-R.y,-1.,1.))/3.14159265+.5);
    vec3 rad=textureLod(sky,dir,lod).rgb;
    return rad*rad*rad*rad*32.;
  }
  vec2 offset(vec2 v){return v/dims*artScale.x;}
  vec2 ring(vec2 q,float time){
    float r=length(q);
    float fade=exp(-sq((r-12.-345.*time)/64.))*sat(1.-time);
    return q/(r+1.)*fade*cos(.142*r-39.*time);
  }
  // Normal of the surface displaced by a train of damped capillary waves.
  vec2 basinSlope(vec2 p,vec2 leaf){
    vec2 drift=.54*vec2(sin(p.x*.025+sec*1.3+p.y*.013),sin(p.y*.043+sec*1.72+p.x*.012));
    vec2 d=(p-leaf)*vec2(1.,1.18);
    float r=length(d);
    float eddy=noise(p*.023+sec*.35);
    drift+=d/(r+1.)*sin(.106*r-3.55*sec+.76*eddy)*exp(-.008*r)*(1.74+.97*eddy);
    for(int j=0;j<4;j++){
      vec3 wake=ripple[j];
      if(wake.z>=0. && wake.z<1.)drift+=ring((p-wake.xy)*vec2(1.,1.16),wake.z)*3.5;
    }
    float x=p.x-(255.+1016.*state);
    drift.x+=sin(p.y*.033+sec*2.1)*exp(-sq(x/51.))*1.72;
    return drift;
  }
  void main(){
    vec4 raw=texture(scene,uv);
    vec2 p=(position.xy/vec2(1.5,1.)+.5)*dims;
    vec2 screen=uv;
    float wet=0.,metal=0.,glass=0.,rough=.6,foam=0.;
    vec2 slopes=vec2(0);
    vec3 extra=vec3(0.);
    // Metallic facets, edge wear and the warm reflection cast back from the weld.
    float bladeMask=0.;
    vec2 bladeSlope=vec2(0);
    if(kind==0){
      vec2 axis=normalize(vec2(997.,-325.));
      vec2 across=vec2(-axis.y,axis.x);
      vec2 d=p-vec2(495,528);
      float x=dot(d,axis), y=dot(d,across);
      float polished=smoothstep(.19,.44,raw.b)*(1.-smoothstep(.12,.34,raw.r-raw.b));
      float width=max(4.,60.-.0265*x-32.*pow(sat((x-791.)/258.),1.7));
      float stripe=abs(y)/width;
      float steel=(1.-smoothstep(.92,1.12,stripe))*smoothstep(-18.,12.,x);
      metal=polished*max(steel,lens(p-vec2(401,556),vec2(112,255)));
      bladeMask=steel*polished;
      // The two bevels meet on the fuller. Their normals remain continuous
      // across the low-resolution background mesh, even in the close-up.
      bladeSlope=across*smoothstep(0.,4.,abs(y))*sign(y)*(.12+.19*smoothstep(.72,.97,stripe));
      rough=.23;
      float beam=exp(-sq((x-500.-move.x*555.+.76*y-45.*sin(sec*.96))/100.));
      extra+=vec3(.74,.84,1.)*beam*(.12+.34*smoothstep(.5,.85,stripe))*metal*steel;
      extra+=vec3(.98,.21,.018)*ball(p-vec2(840,450),vec2(146,137))
             *(.25+.034*sin(sec*11.))*(1.-state);
    }
    if(kind==1){
      vec2 d=(p-vec2(766,714))/vec2(137.,200.);
      float dome=length(d);
      glass=(1.-smoothstep(.88,1.,dome))*smoothstep(503.,587.,p.y);
      metal=(1.-glass)*.8;rough=.13;
      float bend=sin(p.x*.102+move.x*3.+d.y*3.);
      slopes=vec2(d.x*(2.+bend),d.y*(1.+.5*bend));
      screen+=offset(slopes*glass*(1.85+move.y));
      vec2 focal=vec2(.44+.11*sin(sec*.91),.66+.09*sin(sec*.68));
      extra+=vec3(.51,.78,1.)*glass*pow(max(0.,cos(19.*(dome+dot(focal,d))+.6*sin(sec*1.8))),9.)*.092;
    }
    if(kind==2){
      // A moist leaf has a narrow white highlight. The crust scatters warm light.
      float edible=smoothstep(.07,.24,raw.r-raw.g)*smoothstep(.26,.64,raw.r);
      rough=mix(.40,.96,edible);
      metal=.16*(1.-edible);
      extra+=vec3(.041,.023,.005)*edible*(1.+move.x*(uv.x-.5));
    }
    if(kind==3){
      vec2 d=p-vec2(761,493);
      vec2 leaf=vec2(mix(322.,1205.,state),480.);
      wet=lens(d,vec2(491.,448.))*(1.-lens(p-leaf,vec2(76.,40.)));
      slopes=basinSlope(p,leaf);
      screen+=offset(slopes*wet*2.7);
      metal=.91*(1.-wet);
      float gleam=pow(sat(.66+dot(slopes,vec2(-.079,.11))),12.);
      extra+=wet*gleam*vec3(.13,.24,.29);
      rough=.15;
    }
    if(kind==4){
      float ivory=smoothstep(.26,.65,raw.r);
      metal=(1.-ivory)*.53;
      rough=mix(.38,.93,ivory);
      extra+=vec3(1.,.54,.19)*ivory*(.027+.107*activity);
    }
    if(kind==5){
      vec2 d=p-vec2(772,242);
      float flood=smoothstep(.29,.91,state);
      float reservoir=lens(d,vec2(422.,55.))*(1.-lens(p-vec2(767.,192.),vec2(107.,175.))*(1.-flood));
      float whiteWater=smoothstep(.055,.2,raw.g-raw.r)+smoothstep(.51,.89,raw.b);
      float run=ball(p-vec2(764,571),vec2(270.,297.))*smoothstep(300.,359.,p.y);
      float current=sat(whiteWater*1.23+run*.22);
      float under=1.-smoothstep(850.,937.,p.y);
      float river=max(flood*run*1.56,ball(p-vec2(765,666),vec2(472,206))*flood);
      float wheel=lens(p-vec2(809.,689.),vec2(151.,161.))*(1.-flood);
      float spill=sat(max(river,run))*current*under;
      wet=sat(reservoir+spill*(1.-wheel));
      vec2 drift=vec2(p.x/23.,p.y/38.-2.65*sec);
      float moving=noise(drift)*.64+.36*noise(drift*2.7+6.7);
      float fine=noise(drift*vec2(4.,2.3)+sec*.7);
      float speed=sin(p.y*.18-sec*5.+sin(p.x*.031+sec)*3.);
      slopes=vec2(moving-.5,fine-.5)*vec2(9.,20.);
      slopes=mix(slopes,vec2(speed,sin(p.x*.04+p.y*.21-sec*3.)),reservoir);
      screen+=offset(slopes*wet);
      foam=wet*(1.-reservoir)*smoothstep(.5,.86,moving+.13*fine);
      extra+=reservoir*pow(sat(.51+.34*speed+.21*sin(p.x*.08+sec)),14.)*vec3(.26,.36,.37);
      float heat=ball(p-vec2(385,681),vec2(147,144));
      extra+=vec3(.58,.14,.01)*heat*(.7+.35*noise(vec2(sec*9.6,0.)))*(1.-flood);
      metal=lens(p-vec2(767,185),vec2(116.,102.))*(1.-flood)*.8;rough=.31;
    }
    vec4 base=texture(scene,screen);
    vec3 X=dFdx(position),Y=dFdy(position);
    vec3 N=normalize(-cross(X,Y));
    vec3 color=base.rgb;
    float l=dot(color,luma);
    vec2 grain=vec2(dFdx(l)/max(.6,px.x*1536.),-dFdy(l)/max(.6,px.y*1024.));
    N=normalize(vec3(N.xy*.82-grain*.96,abs(N.z)+.15));
    if(kind==1){
      vec2 q=(p-vec2(766.,709.))/vec2(152.,234.);
      vec3 cap=normalize(vec3(q,sqrt(max(.05,1.-dot(q,q)))));
      N=normalize(mix(N,cap,.84*glass));
    }
    if(kind==0)N=normalize(mix(N,normalize(vec3(bladeSlope-grain*.55,1.)),bladeMask));
    if(wet>0.)N=normalize(mix(N,normalize(vec3(slopes*.063,1.)),wet));
    vec3 light=normalize(vec3(-.67+move.x*1.28,-.65+move.y,.89));
    vec3 view=normalize(vec3(.18*move-.23*position.xy,1.));
    vec3 H=normalize(light+view);
    float nv=sat(dot(N,view)),nl=sat(dot(N,light));
    float spec=pow(sat(dot(N,H)),mix(118.,7.,rough));
    float fresnel=pow(1.-nv,4.);
    vec3 env=reflected(N,view,rough*5.+.4);
    vec3 key=mix(vec3(1.,.845,.67),vec3(1.,.93,.8),day);
    float edge=smoothstep(.03,.17,l);
    float weight=(.18+metal*.67+glass*.33+wet*.18)*(1.-rough*.78);
    if(kind==2||kind==4)weight*=.72;
    // Visibility of the broad key light above the local height field.
    float shade=0.;
    if(wet<.1 && kind!=3){
      vec2 surface=p/dims;
      float target=kind==2?state:smoothstep(.3,.92,state);
      float center=mix(texture(h0,surface).r,texture(h1,surface).r,target);
      for(int j=1;j<5;j++){
        float stride=float(j*j)*.003;
        vec2 probe=surface+stride*light.xy*vec2(.66,1.);
        float sampleZ=mix(texture(h0,probe).r,texture(h1,probe).r,target);
        shade+=.25*smoothstep(.012,.095,sampleZ-center-stride*4.2);
      }
    }
    float ao=.55+.45*sat(position.z*13.);
    vec3 lit=color*mix(.82,1.13,nl)*mix(.89,1.01,ao)*(1.-.26*shade);
    lit+=spec*key*weight*.60+vec3(.44,.685,1.)*fresnel*weight*.75;
    lit+=env/(1.+env)*weight*(.12+fresnel*.55+glass*.16);
    lit=mix(color,lit,edge*(1.-wet*.43));
    lit+=extra;
    lit=mix(lit,vec3(.91,1.,.99),foam*.43);
    lit+=vec3(.04,.028,.014)*day*edge;
    // Preserve fine detail on the flame, gold leaf and white wing scales.
    vec3 peak=max(lit-.81,vec3(0.));
    lit=min(lit,vec3(.81))+.19*(1.-exp(-peak/.21));
    frag=vec4(mix(color,lit,shine),base.a);
  }`
const WonderLight = (() => {
  const kinds = ['sword', 'glass', 'bread', 'pool', 'moth', 'dam']
  const states = ['reforged', 'b', 'wrapper', 'd', 'roost', 'flood']
  const buffers = new Map()
  function decode(s) {
    if (!buffers.has(s))
      buffers.set(
        s,
        Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
      )
    return buffers.get(s)
  }
  function create(el) {
    const src = el.canvas
    const surface = document.createElement('canvas')
    surface.setAttribute('aria-hidden', 'true')
    const gl = surface.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    })
    if (!gl) return null
    const program = gl.createProgram()
    function attach(kind, source) {
      const shader = gl.createShader(kind)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    const id = kinds.indexOf(el.kind)
    attach(gl.VERTEX_SHADER, surfaceVertex)
    attach(gl.FRAGMENT_SHADER, surfaceFragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const u = {}
    for (const key of 'artScale sec day dim shine px state move activity kind ripple h0 h1 sky scene'.split(
      ' ',
    )) {
      u[key] = gl.getUniformLocation(program, key)
    }
    gl.uniform1i(u.kind, id)
    function tex(unit, key, width, height, bytes) {
      const env = key === 'sky'
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, env ? gl.REPEAT : gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, env ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      gl.uniform1i(u[key], unit)
      if (!bytes) return
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        env ? gl.RGB8 : gl.R8,
        width,
        height,
        0,
        env ? gl.RGB : gl.RED,
        gl.UNSIGNED_BYTE,
        decode(bytes),
      )
      if (env) gl.generateMipmap(gl.TEXTURE_2D)
    }
    tex(1, 'sky', 256, 128, courtyard)
    tex(2, 'h0', 384, 256, heights['abcdef'[id]])
    tex(3, 'h1', 384, 256, heights[states[id]])
    tex(0, 'scene')
    const wake = new Float32Array(12)
    function update(t, motion) {
      const w = src.width,
        h = src.height
      if (gl.isContextLost()) return
      if (surface.width !== w || surface.height !== h || !surface.parentElement) {
        surface.width = w
        surface.height = h
        gl.viewport(0, 0, w, h)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.uniform2f(u.px, 1 / w, 1 / h)
      }
      const active = motion ? el.hovering : 0
      gl.uniform1f(u.activity, Math.max(active * 0.37, el.charge))
      gl.uniform2f(u.artScale, id === 1 ? 0.87 : 0.967, id === 1 ? 0.55 : 0.5)
      gl.uniform1f(u.day, document.documentElement.classList.contains('day') ? 1 : 0)
      gl.uniform1f(u.state, id === 2 ? el.n / 4 : el.pos)
      gl.uniform1f(u.sec, t)
      gl.uniform1f(u.shine, el.tune.reflections)
      gl.uniform1f(u.dim, el.tune.depth)
      gl.uniform2f(u.move, el.lightX + Math.sin(t * 0.78) * 0.12, el.lightY + 0.13 * Math.cos(t * 0.83))
      if (id === 3) {
        for (let j = 0; j < 4; j++) {
          const r = el.rings.at(-1 - j)
          wake[j * 3] = r?.[0] ?? 0
          wake[j * 3 + 1] = 480
          wake[j * 3 + 2] = r && motion ? t - r[1] : -1
        }
        gl.uniform3fv(u.ripple, wake)
      }
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src)
      gl.drawArrays(gl.TRIANGLES, 0, 144 * 96 * 6)
      if (!surface.parentElement) {
        src.hidden = true
        src.after(surface)
        el.dataset.surface = 'relief'
      }
    }
    surface.addEventListener('webglcontextlost', () => {
      src.hidden = false
      surface.remove()
      el.lighting = null
      el.dataset.surface = 'canvas'
      el.wake()
    })
    return {
      update,
      dispose() {
        src.hidden = false
        surface.remove()
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      },
    }
  }
  return { create }
})()
