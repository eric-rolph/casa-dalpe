import * as T from 'three'
import {spurs,slope,sat,xyz} from './spurs.js'

// The far alp is a series of overlapping spurs. Each has its own crest line,
// drainage folds and tree population. Bearings are in radians east of north.
export function valley(scene){
 const {sin,cos,max,min}=Math
 let seed=89171
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const data=new Uint8Array(256*256)
 for(let i=0;i<data.length;i++)data[i]=rand()*256
 const grain=new T.DataTexture(data,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 const uniforms={grain:{value:grain},climate:{value:new T.Vector4()},seconds:{value:0},summer:{value:0},hue:{value:new T.Color()},haze:{value:new T.Color()},halo:{value:new T.Color()},to:{value:new T.Vector4()},hang:{value:0}}
 const attributes={position:[],tint:[],traits:[]},index=[]
 const vertex=(p,c,gain,air,leaf=0,snow=.44)=>{
  attributes.position.push(...p)
  attributes.tint.push(c[0]*gain,c[1]*gain,c[2]*gain)
  attributes.traits.push(air,leaf,snow)
  return attributes.position.length/3-1
 }
 for(let k=0;k<spurs.length;k++){
  const [, ,line]=spurs[k],a0=line[0],span=line.at(-2)-a0
  const cols=306,rows=23
  for(let j=0;j<=rows+1;j++)for(let i=0;i<=cols;i++){
   const a=a0+span*i/cols,t=min(1,j/rows)**1.44
   const {p,air,clearing,sun}=slope(k,a,t)
   if(j>rows)p[1]-=160
   const ochre=sat(.17+.17*sin(59*a+t*9)+.12*sin(133*a-21*t))
   const c=[.181+.36*clearing+.215*ochre,.248+.32*clearing+.111*ochre,.217+.026*clearing]
   const v=vertex(p,c,sun*(.89+rand()*.19),air,clearing+.3*ochre,.61+.27*clearing)
   if(i&&j)index.push(v-cols-2,v-1,v,v,v-cols-1,v-cols-2)
  }
  // Ragged fir crowns. Their shaded base sinks into the slope and the
  // fine terminal shoots take the last amber light over the ridge.
  // Continue the eastern treeline with its own seed so the extra crowns
  // don't reshuffle the existing woods or the village below the overlook.
  let villageSeed
  const extension=k===3?540:0
  for(let i=0;i<4350+extension;i++){
   const east=i>=4350
   if(i===4350){villageSeed=seed;seed=22491}
   const a=east?1.53+rand()*.37:a0+rand()*span
   const t=(east?i<4520:i<760)?rand()*.022:(east?.42:.8)*rand()**1.55
   const {p:[x,y,z],r,air,clearing,sun}=slope(k,a,t)
   if(clearing>.2||a<-.89||(!east&&a>1.53)||y< -37)continue
   const h=r*(.004+.009*rand())*(1+.31*k),w=h*(.123+.086*rand())
   const gold=sin(a*74+t*21)+cos(a*125-t*42)+sin(a*269+t*22)+rand()*2>2.36
   const c=gold?[.581,.418,.161]:[.134,.222,.19]
   const value=(.81+.43*rand())*sun
   const dx=w*cos(a),dz=w*sin(a)
   const peak=vertex([x,y+h,z],c,value*1.36,air,gold?1:0,.72)
   for(let j=0;j<6;j++){
    const width=[.53,.27,.83,.54,1,.62][j],rise=[.61,.586,.32,.286,.044,-.21][j]
    const light=value*[1.19,1.04,1.05,.91,.86,.54][j]
    for(const side of [-1,1]){
     const s=width*side*(.83+.33*rand())
     vertex([x+s*dx,y+h*(rise+side*.039),z+s*dz],c,light*(1+.11*side),air,gold?1:0,.55-.08*j)
    }
    const b=peak+j*2+1
    if(j===0)index.push(peak,b,b+1)
    else index.push(b-2,b,b+1,b-2,b+1,b-1)
   }
  }
  if(extension)seed=villageSeed
 }
 // The old farm lane winds along the field boundary, below the roofs.
 for(let i=0;i<=66;i++){
  const a=.281+i*.0023,t=slope(0,a,0).lane+.041
  const n=attributes.position.length/3
  for(const b of [-1,1]){
   const {p}=slope(0,a,t+b*.002)
   p[1]+=.119
   vertex(p,[.81,.729,.537],.94,.55,0,.85)
  }
  if(i)index.push(n-2,n,n+1,n-2,n+1,n-1)
 }
 // A hamlet of lime-rendered houses and the slender campanile. The eaves
 // face the slope, with two contrasting pitches of local grey slate.
 for(const [a,t,size,tower] of [[.343,.137,.74],[.364,.122,.95],[.374,.132,.86],[.39,.115,.98],[.399,.109,.72,1],[.409,.12,1.08],[.419,.112,.67],[.379,.151,.87],[.432,.146,.91],[.356,.175,.68],[.332,.168,.85]]){
  const {p:[x,y,z]}=slope(0,a,t)
  const angle=.3+rand()*.55
  const w=size*(tower?.31:.61),d=size*.38,h=size*(tower?2.46:.79)
  const p=(u,v,q)=>[x+w*u*cos(angle)+d*q*sin(angle),y+v,z+w*u*sin(angle)-d*q*cos(angle)]
  function quad(c,light,frost,...points){
   const n=attributes.position.length/3
   for(const pt of points)vertex(pt,c,light,.362,0,frost)
   index.push(n,n+1,n+2,n,n+2,n+3)
  }
  const plaster=[.764,.686,.543],slate=[.321,.277,.24]
  for(const b of [-1,1]){
   quad(plaster,b<0?.95:.74,.08,p(-1,-1,b),p(1,-1,b),p(1,h,b),p(-1,h,b))
   quad(plaster,.62,.08,p(b,-1,-1),p(b,-1,1),p(b,h,1),p(b,h,-1))
   const top=h+size*(tower?.91:.46+.15*sin(a*144)),end=tower?.07:1.21
   quad(slate,b<0?1.31:.72,.96,p(-1.21,h,1.27*b),p(1.21,h,1.27*b),p(end,top,0),p(-end,top,0))
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,arr] of Object.entries(attributes))geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 geo.setIndex(index);geo.computeVertexNormals()
 const shared=`
 uniform sampler2D grain;
 uniform vec4 climate;
 uniform float seconds,summer,hang;
 uniform vec3 hue,haze,halo;
 uniform vec4 to;
 float n(vec2 p){return texture2D(grain,p/256.).r;}
 // The hour gives the slopes its light, the weather its share of haze. The low
 // ground and the far spurs go first, and a low sun burns in what hangs there.
 vec3 daylight(vec3 c,vec3 p,float thin) {
   vec3 ray=p-cameraPosition;float far=length(ray),s=max(0.,dot(ray,to.xyz)/far);
   float share=clamp(climate.z*(1.-exp(-far*mix(.055,.016,thin)-max(0.,-p.y-2.)*.03)),0.,1.);
   c=mix(c*hue,mix(haze,halo,to.w*s*s*s),share);
   return pow(max(c,0.),vec3(2.2));
 }`
 const land=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`attribute vec3 tint,traits;
    varying vec3 shade,info,wp;varying float faced;uniform vec4 to;
    void main(){
      wp=position;shade=tint;info=traits;faced=dot(normal,to.xyz)*sign(normal.y+.0001);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:shared+`
   varying vec3 shade,info,wp;varying float faced;
   void main(){
     vec2 uv=vec2(wp.x+.34*wp.z,wp.y*.65+wp.z*.42);
     float detail=n(uv*1.33)*.56+n(uv*3.9)*.28+n(uv*.48)*.16;
     vec3 c=shade*mix(vec3(1.),vec3(.59,1.09,.97),summer*info.y);
     // Larches stand bare in the snow, grey brown instead of gold.
     c=mix(c,vec3(.95,.84,.76)*dot(c,vec3(.24,.4,.08)),climate.x*info.y);
     c*=.73+.54*detail;
     c=mix(c,vec3(.845,.863,.874),info.z*climate.x*(.8+.34*detail));
     float gully=n(uv*.12)*.57+n(uv*.23)*.43;
     float air=clamp(info.x+(gully-.49)*.15,.12,.8);
     c*=mix(1.,.74+.62*smoothstep(-.25,.85,faced),climate.y);
     c=mix(c,mix(vec3(.696,.754,.798),haze/max(hue,vec3(.2)),.45+.25*gully),air);
     gl_FragColor=vec4(daylight(c,wp,.5),1.);
   }`
 }))
 land.name='Valle Maira · Larch woods and high pastures'
 scene.add(land)

 // Broken banks of mist pass between the spurs, so that closer trees
 // naturally cut into their edges. The layer drifts slowly up the gorge.
 const wisps=new T.BufferGeometry(),pos=[],st=[],ids=[]
 for(const [a,r,elevation,width,height] of [[.302,138,-.027,55,10],[.445,127,-.039,31,5],[.359,101,-.127,35,5],[.493,95,-.144,38,8],[.609,93,-.064,28,6],[.058,112,.032,46,5],[-.365,79,.044,35,5],[.79,49,-.117,18,3]]){
  const [x,y,z]=xyz(a,r,6+r*elevation),b=pos.length/3
  for(const i of [-1,1])for(const j of [-1,1]){
   pos.push(x+j*width*.5*cos(a),y+i*height*.5,z+j*width*.5*sin(a));st.push(j,i)
  }
  ids.push(b,b+1,b+3,b,b+3,b+2)
 }
 wisps.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 wisps.setAttribute('uv',new T.Float32BufferAttribute(st,2));wisps.setIndex(ids)
 const mist=new T.Mesh(wisps,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec2 st; varying vec3 wp;
   void main(){st=uv;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:shared+`
   varying vec2 st; varying vec3 wp;
   void main(){
    vec2 q=vec2(wp.x+wp.z*.3-seconds*.081,wp.y*1.39);
    float f=n(q*.24)*.45+n(q*.55)*.27+n(q*1.3)*.18+n(q*2.7)*.10;
    float a=smoothstep(.32,.69,f)*(1.-smoothstep(.0,.99,dot(st,st)));
    gl_FragColor=vec4(daylight(min(vec3(1.),haze*1.07)/max(hue,vec3(.2)),wp,1.),a*hang);
   }`
 }))
 mist.name='Valle Maira · Rising mist'
 scene.add(mist)
 return (sky,t,clay,light)=>{
  mist.visible=!clay
  uniforms.seconds.value=t
  uniforms.summer.value=sat((sky.season-1.17)*1.42)*sat((4-sky.season)*1.66)
  // climate: snow, how much the sun models the slopes, haze, night.
  uniforms.climate.value.set(sky.snow,light.cover?.1:sky.fog?.4:light.hour===1?.6:1,light.cover?.9:light.veil?.96+.04*light.veil:.0,light.night)
  uniforms.hue.value.copy(light.land).lerp(light.lit,.3);uniforms.haze.value.copy(light.haze);uniforms.halo.value.copy(light.halo)
  uniforms.to.value.set(light.to.x,light.to.y,light.to.z,light.glow)
  // In the morning the banks lie full in the gorge. The sun thins them out.
  uniforms.hang.value=light.cover?.5:[.74,.3,.5,.42][light.hour]
 }
}
