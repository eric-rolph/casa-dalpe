import * as T from 'three'

const {sin,cos,sqrt,min,max,hypot}=Math

// A little repeatable turbulence field shared by the foam and rising vapour.
function turbulence(){
 const size=128,bytes=new Uint8Array(size*size)
 let n=7801
 for(let j=0;j<bytes.length;j++){
  n=(Math.imul(n,1664525)+1013904223)>>>0
  bytes[j]=n>>>24
 }
 const tex=new T.DataTexture(bytes,size,size,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.needsUpdate=true
 return tex
}

function foam(field,clock){
 const mat=new T.MeshStandardMaterial({roughness:.23,metalness:.025})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.field={value:field}
  shader.uniforms.clock=clock
  shader.vertexShader='varying vec2 bean;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    bean=uv;
  `)
  shader.fragmentShader=`
   varying vec2 bean;
   uniform sampler2D field;
   uniform float clock;
   float grain(vec2 p){return texture2D(field,p/128.).r;}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float r=length(bean),t=clock*.64;
    vec2 p=bean;
    float turn=2.94*r+.21*sin(4.*r+t)+.08*sin(t*.76)+.37*(grain(bean*3.+7.)-.5);
    p=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
    float drift=grain(p*2.8+.13*sin(t));
    float swash=grain(p*7.+drift*2.1);
    float fine=grain(p*26.+.3*swash);
    float speck=grain(bean*89.);
    float edge=r+.068*(swash-.5)+.044*(fine-.5);
    float layer=.52*drift+.31*swash+.17*fine;
    float froth=smoothstep(.46,.74,layer+.18*smoothstep(.48,.94,edge));
    vec3 roast=mix(vec3(.048,.010,.004),vec3(.26,.071,.012),layer);
    vec3 caramel=mix(vec3(.42,.125,.024),vec3(.87,.48,.153),smoothstep(.55,.86,layer+.18*r));
    vec3 crema=mix(roast,caramel,froth);
    // Thin pale bands where the foam collects at the meniscus.
    crema=mix(crema,vec3(.88,.45,.16),.8*smoothstep(.81,.96,edge));
    crema+=vec3(.14,.083,.028)*smoothstep(.65,.84,speck)*froth;
    crema*=1.-.48*smoothstep(.935,1.,r);
    crema*=.85+.24*fine+.12*speck;
    crema+=vec3(.13,.069,.023)*smoothstep(.84,.97,speck);
    // Trapped air bubbles and glints on the far edge of the cup.
    vec2 cell=floor(p*21.),st=fract(p*21.)-.5;
    float seed=grain(cell+.5);
    float spot=length(st);
    float lobe=smoothstep(.79,.86,seed)*smoothstep(.22,.75,r);
    crema*=1.-.76*lobe*(1.-smoothstep(.22,.37,spot));
    crema+=vec3(.95,.72,.36)*lobe*(1.-smoothstep(.04,.21,length(st-vec2(.12,-.16))));
    crema+=vec3(.42,.3,.22)*smoothstep(.41,.98,-bean.y)*exp(-abs(r-.925)*92.);
    diffuseColor.rgb*=crema;
  `)
 }
 return mat
}

function vapour(field,clock){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{field:{value:field},clock,breeze:{value:0},density:{value:1}},
  vertexShader:`varying vec2 st;
   void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform sampler2D field;
   uniform float clock,breeze,density;
   void main(){
    float y=st.y,t=clock*.97;
    float x=st.x-.5-breeze*.19*y;
    float flow=texture2D(field,vec2(x*.023,y*.043-.016*t)).r-.5;
    float opacity=0.;
    for(int i=0;i<4;i++){
     float j=float(i);
     float w=t*(1.6+.11*j)-y*7.8+1.9*j;
     float c=(j-1.5)*.066+(.026+.076*y)*sin(w)+.044*y*sin(w*1.84+j);
     float d=(x-c-.11*y*flow)/(.017+.055*y+.009*sin(j*4.));
     opacity+=(.25+.75*pow(.5+.5*cos(w*1.45+y*4.),2.))*exp(-d*d);
    }
    float mask=smoothstep(.015,.155,y)*(1.-smoothstep(.32,1.,y));
    mask*=1.-smoothstep(.38,.5,abs(st.x-.5));
    gl_FragColor=vec4(1.,.952,.84,density*mask*(.28+.15*flow)*opacity);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(.189,.231).translate(0,.1155,0),mat)
 mesh.position.y=.112
 mesh.name='Steam from the moka'
 return mesh
}

// The cream liner is a tapered cylinder. Intersect its walls and bottom with
// the water plane, sweeping chords across it from low edge to high edge.
export function crema(cup){
 const field=turbulence(),clock={value:0}
 const steam=vapour(field,clock)
 const steps=44,rows=8,cols=rows+1,count=(steps+1)*cols
 const geometry=new T.BufferGeometry(),index=[]
 function buffer(name,size){
  const a=new T.BufferAttribute(new Float32Array(count*size),size)
  geometry.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
  return a
 }
 const xyz=buffer('position',3),uv=buffer('uv',2)
 for(let i=0;i<steps;i++)for(let j=0;j<rows;j++){
  const a=i*cols+j
  index.push(a,a+1,a+cols,a+cols,a+1,a+cols+1)
 }
 geometry.setIndex(index)
 geometry.computeVertexNormals()
 geometry.attributes.normal.setUsage(T.DynamicDrawUsage)
 geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.075,0),.087)
 const surface=new T.Mesh(geometry,foam(field,clock))
 surface.name='Espresso with crema'
 cup.add(surface,steam)
 const up=new T.Vector3()
 function update(t,amount,wind=0,fade=1,pitch=0){
  clock.value=t
  surface.visible=amount>.001
  steam.visible=surface.visible&&fade>.001
  if(!surface.visible)return
  cup.getWorldQuaternion(steam.quaternion).invert()
  steam.material.uniforms.breeze.value=wind
  steam.material.uniforms.density.value=fade*(.49+.51*amount)
  up.set(0,cos(pitch),sin(pitch)).applyQuaternion(steam.quaternion)
  const sx=-up.x/max(.28,up.y)+.018*wind+.009*sin(t*2.53)
  const sz=-up.z/max(.28,up.y)+.011*cos(t*3.3)
  const slope=hypot(sx,sz),tilt=max(.000001,slope)
  const dx=slope?sx/slope:1,dz=slope?sz/slope:0
  const taper=.012/.095,bottom=.0231,inner=.0463
  // Keep the leading edge just beneath the rim. A last shallow crescent
  // runs toward the lip as the cup tips through its steepest angle.
  const last=1-T.MathUtils.smoothstep(amount,0,.29)
  const height=min(.122-.059*tilt,bottom+.090*amount*(1.18-.18*amount)-inner*tilt*last)
  const radius=inner+taper*(height-bottom)
  const lo=max(-radius/(1+taper*tilt),(bottom-height)/tilt)
  const hi=radius/(1-taper*tilt)
  for(let i=0;i<=steps;i++){
   const u=.5-.499999*cos(Math.PI*i/steps),a=lo+(hi-lo)*u
   const h=height+tilt*a,r=inner+(h-bottom)*taper,span=sqrt(max(0,r*r-a*a))
   for(let j=0;j<=rows;j++){
    const b=(2*j/rows-1)*span,k=i*cols+j
    // Curve the wet edge back toward the lip where the liquid meets the
    // dished floor. Keep the outer edge tangent to the taper.
    const wet=T.MathUtils.smoothstep((bottom-height)/tilt+radius/(1+taper*tilt),0,.021)
    const back=min(wet*(1-u)**5*(b/.046)**2*.011,max(0,-a)*.56)
    const x=dx*(a+back)-dz*b,z=dz*(a+back)+dx*b
    const ring=(a*a+b*b)/(r*r)
    const ripple=.00062*sin(148*x-2.7*t)*cos(126*z+4*t)
    xyz.setXYZ(k,x,max(bottom,h+back*tilt+.00097*ring**8+ripple*(1-ring)),z)
    uv.setXY(k,x/r,z/r)
   }
  }
  xyz.needsUpdate=uv.needsUpdate=true
  geometry.computeVertexNormals()
 }
 return {update,surface,steam}
}
