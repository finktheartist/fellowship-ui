// One shared WebGL pass for the entire collection. Cycles supplies a normal and
// a gloss value at each visible point on each separate piece of hardware.
// S.surface is shared by every mechanism file on the page, so they use one WebGL context between them.
const KitSurface = (S.surface ??= (() => {
  const kinds = 'bell reveal type refresh timer music stereo rain send focus lock archive'.split(' ')
  const vertex = `#version 300 es
      out vec2 uv;
      void main(){
        vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
        uv=p;
        gl_Position=vec4(2.*p.x-1.,1.-2.*p.y,0.,1.);
      }`
  const fragment = `#version 300 es
      precision highp float;
      precision highp int;
      uniform sampler2D base,details,sky;
      uniform int kind;
      uniform vec4 turn;
      uniform vec2 aim;
      uniform float t,level,power,travel,velocity,day;
      in vec2 uv;
      out vec4 color;
      float sat(float f){return clamp(f,0.,1.);}
      float sq(float f){return f*f;}
      float gaussian(vec2 v){return exp(-dot(v,v));}
      float hash(vec2 v){
        vec3 p=fract(v.xyx*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec2 v){
        vec2 i=floor(v),f=fract(v);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      vec3 field(vec3 r,float lod){
        vec2 p=vec2(.5+atan(r.x,r.z)*.159155,.5+asin(clamp(-r.y,-1.,1.))*.31831);
        vec3 e=textureLod(sky,p,lod).rgb;
        return e*e*e*e*32.;
      }
      void main(){
        vec4 plate=texture(base,uv);
        if(plate.a<.005){color=vec4(0.);return;}
        vec4 data=texture(details,uv);
        vec2 p=(uv-.5)*vec2(420.,228.);
        vec2 xy=data.rg*2.-1.;
        // Rotate the captured tangent frame together with the moving part.
        if(turn.z>0. && distance(p,turn.xy)<turn.z){
          float a=turn.w;
          xy=mat2(cos(a),sin(a),-sin(a),cos(a))*xy;
        }
        vec3 n=normalize(vec3(xy,sqrt(max(.018,1.-dot(xy,xy)))));
        vec3 v=normalize(vec3(.14*aim-p*.0017,1.));
        vec3 key=normalize(vec3(aim*vec2(1.23,.97)+vec2(-.17,-.59)-p*.003,.87));
        vec3 bounce=normalize(vec3(.78,-.33,.58));
        float matte=1.-data.b;
        float coat=smoothstep(.18,.88,data.b);
        float l=dot(plate.rgb,vec3(.2126,.7152,.0722));
        float broad=sat(dot(n,key));
        float fresnel=pow(1.-sat(dot(n,v)),4.);
        vec3 r=reflect(-v,n);
        vec3 hall=field(r,.68+matte*3.7);
        float spark=pow(sat(dot(n,normalize(key+v))),mix(17.,144.,coat));
        float strip=gaussian((r.xy-vec2(-.47+.56*aim.x,-.45+aim.y*.47))/vec2(.085+.15*matte,.68));
        float edge=sat(dot(bounce,n))*fresnel;
        float rim=pow(sat(dot(n,normalize(bounce+v))),32.);
        float wear=pow(sat(1.42*l+.03),.61);
        vec3 gold=mix(vec3(1.),plate.rgb/(.23+l),.4*coat);
        vec3 glint=(.06+.41*coat)*gold*(.63+.57*power)*(.67*spark+.31*strip+.16*rim);
        glint+=(.095+.30*coat)*gold*(hall/(1.+hall))*(.40+.82*fresnel);
        glint+=vec3(.39,.67,.92)*(.55*edge+.19*fresnel)*(.2+.8*coat);
        // Cool sky fill below the warm rectangular key. Preserve dark patina.
        vec3 shade=plate.rgb*(vec3(.765,.793,.845)+vec3(.347,.308,.243)*broad);
        shade+=wear*glint;
        shade+=.052*day*vec3(1.,.8,.53);
        vec3 lit=mix(plate.rgb,shade,data.a);
        if(kind==7){
          float wet=(1.-smoothstep(56.,61.,abs(p.x)))*smoothstep(55.-96.*travel,63.-96.*travel,p.y)*(1.-smoothstep(74.,81.,p.y));
          float y=p.y+43.;
          vec2 stream=vec2(p.x*.28,y*.049-t*6.);
          float u=noise(stream)+.48*noise(stream*2.7+5.1);
          float air=smoothstep(48.,77.,p.y)*(.5+.5*travel);
          vec2 d=vec2(u-.68,noise(stream*.68+2.)-.5);
          vec3 flow=texture(base,uv+d*vec2(.006,.011)).rgb;
          flow*=.74+.27*u;
          flow+=vec3(.51,.78,.88)*(.19*smoothstep(.81,1.3,u)+air*.19);
          lit=mix(lit,flow,wet);
        }
        if(kind==11){
          float sea=(1.-smoothstep(23.,29.,abs(p.y-6.)))*(1.-smoothstep(127.,156.,abs(p.x)));
          float x=214.*(travel-.5);
          float wake=exp(-abs(p.x-x)*.019)*sat(abs(velocity)*.45);
          float crest=noise(vec2(p.x*.09+t*.6,p.y*.69+t*1.67));
          float wet=sea*(1.-smoothstep(.43,.64,data.b))*smoothstep(-.033,.03,plate.b-plate.r);
          vec2 drift=vec2(sin(p.y*.57+.11*p.x+t*1.27),cos(p.x*.06+.58*p.y-t*2.6));
          lit=mix(lit,texture(base,uv+drift*(.0019+.0033*wake)).rgb,wet*.63);
          lit+=vec3(.58,.81,.85)*wet*pow(crest,6.)*(.8+wake);
        }
        if(kind==9){
          float glass=sat((plate.g-plate.r)*2.3)*smoothstep(-75.+148.*travel,-37.+148.*travel,p.x);
          lit+=glass*vec3(.19,.34,.26)*gaussian(vec2((p.x-(89.*aim.x-7.))*.07,(p.y-10.)*.022));
        }
        // Shoulder roll-off keeps the brightest brass and candlelight from clipping.
        vec3 over=max(lit-.86,vec3(0.));
        lit=min(lit,vec3(.86))+.14*(1.-exp(-over/.164));
        color=vec4(mix(plate.rgb,lit,level),plate.a);
      }`
  function create() {
    const image = document.createElement('canvas'),
      normals = document.createElement('canvas')
    image.width = 1260
    image.height = 684
    normals.width = 840
    normals.height = 456
    const maps = normals.getContext('2d')
    const gl = image.getContext('webgl2', {
      depth: false,
      stencil: false,
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
    })
    if (!gl) return null
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const u = Object.fromEntries(
      'base details sky kind turn aim t level power travel velocity day'
        .split(' ')
        .map((k) => [k, gl.getUniformLocation(program, k)]),
    )
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    for (const [unit, sampler, w, h] of [
      [0, 'base', 1260, 684],
      [1, 'details', 840, 456],
      [2, 'sky', 256, 128],
    ]) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.uniform1i(u[sampler], unit)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (unit < 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      else {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGB,
          w,
          h,
          0,
          gl.RGB,
          gl.UNSIGNED_BYTE,
          Uint8Array.from(atob(courtyard), (c) => c.charCodeAt(0)),
        )
        gl.generateMipmap(gl.TEXTURE_2D)
      }
    }
    const turn = new Float32Array(4)
    const bounds = { bell: 62, key: 46, quiet: 45, tip: 19, grain: 41, pull: 42 }
    return {
      begin() {
        if (gl.isContextLost()) return false
        maps.resetTransform()
        maps.clearRect(0, 0, 840, 456)
        turn.fill(0)
        return true
      },
      part(name, map, m, w, h) {
        if (!map?.naturalWidth) return
        maps.save()
        maps.scale(2 / 3, 2 / 3)
        if (name === 'mail' || name === 'links' || name === 'sluice' || name === 'hush') {
          maps.transform(3, 0, 0, 3, 630, 342)
          const crop = {
            mail: [-120, -33, 240, 90, 45],
            links: [-14, -26, 28, 116, 0],
            sluice: [-61, -42, 122, 120, 0],
            hush: [-73, 39, 146, 31, 0],
          }[name]
          maps.beginPath()
          maps.roundRect(...crop)
          maps.clip()
          maps.setTransform(2 / 3, 0, 0, 2 / 3, 0, 0)
        }
        maps.transform(m.a, m.b, m.c, m.d, m.e, m.f)
        maps.drawImage(map, -w / 2, -h / 2, w, h)
        maps.restore()
        if (bounds[name]) turn.set([m.e / 3 - 210, m.f / 3 - 114, bounds[name], Math.atan2(m.b, m.a)])
      },
      apply(el, t, lamp, tilt, activity, strength, p) {
        if (gl.isContextLost()) return
        gl.activeTexture(gl.TEXTURE0)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, el.cv)
        gl.activeTexture(gl.TEXTURE1)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, normals)
        gl.uniform1i(u.kind, kinds.indexOf(el.kind))
        gl.uniform2f(u.aim, lamp, tilt)
        gl.uniform4fv(u.turn, turn)
        gl.uniform1f(u.power, activity)
        gl.uniform1f(u.level, Math.min(1.45, strength))
        gl.uniform1f(u.t, t)
        gl.uniform1f(u.travel, p)
        gl.uniform1f(u.velocity, el.vel)
        gl.uniform1f(u.day, document.documentElement.classList.contains('day') ? 1 : 0)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        const c = el.ctx
        c.save()
        c.resetTransform()
        c.globalCompositeOperation = 'copy'
        c.drawImage(image, 0, 0)
        c.restore()
      },
    }
  }
  try {
    return { pass: create(), kinds }
  } catch (e) {
    console.warn('Falling back to Cycles reflections', e)
    return { pass: null, kinds }
  }
})())
