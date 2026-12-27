import * as T from 'three'

// The land uses the same two buffers in every pass. Three keeps typed arrays
// by reference when cloning built-in uniforms. Neither buffer is a clock.
const water=new Float32Array(4),year=new Float32Array(4)
export const climate={landWeather:{value:water},landYear:{value:year}}
const {min,max,floor,fround}=Math
const unit=x=>Number.isFinite(x)?min(1,max(0,x)):0
// At the middle of each month: living pasture, light new leaves, bare
// crowns, and the last copper before leaf fall. April is still mostly straw.
// Month 10 is the colour already in the pictures.
const colour=[
 [0,0,1,0],[0,0,.98,0],[.04,.03,.92,0],[.16,.28,.64,0],
 [.52,.94,.17,0],[.96,.62,0,0],[1,.17,0,0],[.83,.04,0,0],
 [.44,0,0,0],[0,0,0,0],[0,0,.84,.46],[0,0,.98,.06]]
const last=[0,0,.06,1]
function setYear(month){
 const m=month-1,i=floor(m)
 let a=colour[i],b=colour[(i+1)%12],t=m-i
 if(i===9){if(t<.5){b=last;t*=2}else{a=last;t=2*t-1}}
 t=t*t*(3-2*t)
 for(let k=0;k<4;k++)year[k]=a[k]+t*(b[k]-a[k])
}
// Return true only when the shape of a shadow may have changed. The
// caller owns the shadow queue. A cold save needs only the current record.
function seasonNow(w){
 if(!w||w.day===1){
  const moved=water[0]!==0||year[2]!==0
  water.fill(0);year.fill(0)
  return moved
 }
 const s=w.season,m=w.month
 const month=Number.isFinite(m)&&m>=1&&m<=13?(m===13?1:m):
  s==='winter'?1:s==='spring'?5:s==='summer'?7:10
 const snow=fround(unit(w.snow)),was=year[2],moved=water[0]!==snow
 water[0]=snow;water[1]=unit(w.rain);water[2]=unit(w.wet);water[3]=unit(w.flakes)
 setYear(month)
 return moved||was!==year[2]
}

// Both index lists use the same graded, rectangular net. Work before
// splitting at the edge of the meadow, including vertices used only by
// the other list. A centred secant smooths the banks; one-sided at ends.
// x,z are d(depth)/dx,d(depth)/dz. Negative y carries the depth to Three's
// shared shadow passes. Unbound attributes are zero there (or positive
// defaults for colour), so only a prepared patch of turf can rise.
function slopes(p,b,v){
 const n=p.count
 let cols=1
 while(cols<n&&p.getZ(cols)===p.getZ(0))cols++
 if(n%cols===0&&cols>1&&cols<n){
  for(let i=0,k=0;i<n;i++,k+=3){
   const a=i%cols?i-1:i,c=(i+1)%cols?i+1:i,d=i<cols?i:i-cols,e=i+cols<n?i+cols:i
   v[k]=(b.getY(c)-b.getY(a))/(p.getX(c)-p.getX(a)||1)
   v[k+1]=-b.getY(i)
   v[k+2]=(b.getY(e)-b.getY(d))/(p.getZ(e)-p.getZ(d)||1)
  }
 }else for(let i=0;i<n;i++)v[i*3+1]=-b.getY(i)
}

// The two bodies share one bank. It is filled after the trees have registered
// their feet. A later porch, roof or paving deed bumps the attribute version
// even when today's snow amount is unchanged.
export function groundCover(){
 const nets=[]
 seasonNow()
 function prepare(mesh){
  const g=mesh?.geometry
  if(!g||mesh.material?.defines?.DAY_TURF===undefined)return mesh
  const {bank,position,landSlope}=g.attributes
  if(bank?.itemSize!==2||bank.count!==position?.count)return mesh
  let net=nets.find(n=>n.bank===bank&&n.position===position)
  if(!net){
   const slope=landSlope||new T.BufferAttribute(new Float32Array(3*bank.count),3)
   net={bank,position,slope,version:-1}
   nets.push(net)
  }
  if(!landSlope){
   if(!g.boundingSphere)g.computeBoundingSphere()
   g.boundingSphere.radius+=.15*.95
   if(g.boundingBox)g.boundingBox.max.y+=.15*.95
  }
  if(net.slope!==landSlope)g.setAttribute('landSlope',net.slope)
  return mesh
 }
 function weather(w){
  let change=seasonNow(w)
  for(let i=0;i<nets.length;i++){
   const net=nets[i]
   if(net.version===net.bank.version)continue
   slopes(net.position,net.bank,net.slope.array)
   net.slope.needsUpdate=true
   net.version=net.bank.version
   if(water[0]>0)change=true
  }
  return change
 }
 return {weather,prepare,dispose(){nets.length=0;seasonNow()}}
}

const uniform='uniform vec4 landWeather,landYear;\n'
const lift='transformed.y += bank.y * 0.95 * landWeather.x;'
const contains=([x,y,w,h])=>`(p.x>=${x}.&&p.x<=${x+w}.&&p.y>=${y}.&&p.y<=${y+h}.)`
const rect=([x,y,w,h])=>`vec4(${x}.,${y}.,${w}.,${h}.)`

// The atlas has padding between every picture. Classify original UVs in
// the vertex stage, before filtering. All corners of a spray share sway.y.
// A spruce keeps its needles; the brown fronds and stalks still stand.
export function seasons(plants,size){
 const deciduous=['farBirch','farBeech','farLarch'].map(k=>plants[k][0])
 const spruce=[...plants.spruce,...plants.farSpruce].map(contains).join('||')
 const brush=Math.max(...[...plants.fern,...plants.stalk].map(q=>q[1]+q[3]))
 const branches=`
bool landSpruce(vec2 p){return ${spruce};}
bool landLost(vec2 p,vec4 twig){
 return twig.w==0.&&twig.z==0.&&twig.y>0.&&twig.y<landYear.z*.91
  &&p.y>${brush}.&&!landSpruce(p);
}
`
 // A point light uses distanceRGBA, the sun uses depth. Both use Three's
 // original materials, packing, alpha maps and clipping. This is local
 // to the two built-in caster programs, never the lamp or camera pass.
 // In r180 USE_ALPHATEST is fragment-only. The shadow vertex receives
 // USE_MAP for these cut-outs and the four-component sway on real sprays.
 for(const lib of [T.ShaderLib.depth,T.ShaderLib.distanceRGBA]){
  Object.assign(lib.uniforms,climate)
  lib.vertexShader=uniform+`
#ifdef USE_MAP
attribute vec4 sway;
${branches}
#else
attribute vec3 landSlope;
#endif
`+lib.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_MAP
 if(landYear.z>0.&&landLost(uv*${size}.,sway))transformed=vec3(0.);
#else
 {
  vec2 bank=vec2(0.,max(0.,-landSlope.y));
  ${lift}
 }
#endif
`)
 }

 const state=`
#if defined(DAY_TURF)||defined(DAY_SKIN)||defined(DAY_HILL)||defined(DAY_GRASS)||defined(DAY_DRIFT)||defined(DAY_LEAF)
${uniform}
bool landChange(){
 return any(greaterThan(landWeather,vec4(0.)))||any(greaterThan(landYear,vec4(0.)));
}
#endif
#ifdef DAY_TURF
varying vec2 landBank;
#endif
#ifdef DAY_LEAF
varying vec4 landTwig;
#endif
`
 return {
  vertex:state+`
#ifdef DAY_TURF
attribute vec2 bank;
attribute vec3 landSlope;
#endif
#ifdef DAY_LEAF
${branches}
#endif
`,
  normal:`
#ifdef DAY_TURF
 if(landWeather.x>0.){
  objectNormal.xz-=objectNormal.y*landSlope.xz*(.95*landWeather.x);
  objectNormal=normalize(objectNormal);
 }
#endif
`,
  raise:`
#ifdef DAY_TURF
 landBank=bank;
 ${lift}
#endif
`,
  leaves:`
 // Use the same loss in the colour and shadow passes. Beyond the last
 // real bough, the bare-tree picture takes over, one whole tree at a time.
 landTwig=vec4(0.);
 if(landChange()){
  vec2 p=uv*${size}.;
  bool farTree=sway.z!=0.,low=!farTree&&p.y<=${brush}.;
  bool bare=${contains(plants.farBare[0])};
  if(farTree&&sway.y<landYear.z*.93){
   vec4 src=vec4(0.);
   ${deciduous.map(r=>'if('+contains(r)+')src='+rect(r)+';').join('\n   ')}
   if(src.z>0.){
    vec4 dest=${rect(plants.farBare[0])};
    vMapUv=(dest.xy+dest.zw*((p-src.xy)/src.zw))/${size}.;
    bare=true;
   }
  }
  if(landLost(p,sway))transformed=vec3(0.);
  landTwig=vec4(landSpruce(p)?1.:0.,low?1.:0.,bare?1.:0.,sway.y);
 }
`,
  // The foot of a blade stays on earth, so a real rise of the ground
  // buries it. The dead seed heads are stiffer than the short grass.
  height:`
 if(landChange()){
  float softBlade=kind.z>1.5&&kind.z<2.5?.25:1.;
  h*=1.+.30*landYear.x*free*softBlade
   -softBlade*(.34*landYear.z+landWeather.x*(.22+.16*r)+.085*landWeather.y);
 }
`,
  drift:`
 if(fall.w>0.&&fall.x>0.&&spot.z<max(landYear.z,landYear.x*1.6))transformed=vec3(0.);
`,
  fragment:state+surface
 }
}

// Reflectance only. The daylight shader still owns the colour of direct
// light, blue shade, exposure under the eaves and the cloud break.
const surface=`
#if defined(DAY_TURF)||defined(DAY_GRASS)||defined(DAY_LEAF)||defined(DAY_SKIN)||defined(DAY_HILL)
float landLightness(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float landSoak(float capacity){
 float rain=landWeather.y,held=landWeather.z*(.18+.82*capacity);
 return held+(1.-held)*rain*(.58+.42*capacity);
}
#endif
#if defined(DAY_TURF)||defined(DAY_GRASS)
vec3 landMeadow(vec3 c,float live,float damp){
 float l=landLightness(c);
 // The green flush follows the hollows, with dry straw on the shoulders.
 float fresh=landYear.x*(.63+.25*live+.12*damp);
 vec3 shoots=mix(vec3(.77,1.02,.37),vec3(.91,1.23,.48),landYear.y);
 c=mix(c,l*shoots,fresh);
 c=mix(c,l*vec3(1.15,.98,.76),landYear.z*(.50+.31*live));
 return c*mix(vec3(1.),vec3(1.05,.96,.87),landYear.w*(1.-live));
}
#endif
#ifdef DAY_TURF
// Depth is measured in metres. Tracks, exposed tussocks and a sloping
// bank take longer to disappear. The map is anchored to the earth.
float landMantle(float depth,float worn,float crest,float up){
 float scrape=.023*worn+.013*crest+.032*(1.-up);
 float cover=smoothstep(.001,.035,depth-scrape);
 return cover*(.35+.65*smoothstep(.35,.88,up));
}
#endif
`

export const turf=`
 if(landChange()){
  float capacity=landBank.x,depth=landBank.y*.95*landWeather.x;
  float up=clamp((vec4(normalize(vNormal),0.)*viewMatrix).y,0.,1.);
  float worn=smoothstep(.14,.76,w.r);
  float wetSoil=landSoak(capacity)*smoothstep(0.,.18,capacity)*(.68+.32*up);
  float crest=clamp(.30+.60*n+.52*(big-1.)+.29*(la-1.)+.22*(lb-1.),0.,1.);
  float pack=landMantle(depth,worn,crest,up);
  // Preserve the litter, cut earth and puddles below a wet feathered rim.
  float rim=4.*pack*(1.-pack);
  wetSoil=max(wetSoil,rim*(.27+.34*capacity));
  float shine=wetSoil*(.49+.23*capacity+.28*max(worn,soft.x));
  landWet=mix(wet,1.,shine)*(1.-.93*pack);
  vec3 groundTint=diffuseColor.rgb*(1.-wetSoil*(.18+.13*worn+.08*soft.x+.05*capacity));
  // Subtle cool compression along the track, softer new snow in the lee.
  // No fine random sparkles: both scales come from the filtered grass.
  float fresh=landWeather.w*(1.-.65*wetSoil);
  float clean=smoothstep(.012,.092,depth)*(1.-.56*worn)+.11*fresh;
  float fold=.96+.045*n+.058*(big-1.)+.05*clamp(la-1.,-.6,.6);
  vec3 drift=mix(vec3(.44,.482,.514),vec3(.70,.737,.76),min(1.,clean));
  drift*=fold*mix(.52+.48*w.a,w.a,.38)*(1.-.12*wetSoil-.11*rim);
  diffuseColor.rgb=mix(groundTint,drift,pack);
  landRise*=1.-.66*pack;
  landRough=pack;
 }
`
export const stoneWeather=`
 if(landChange()){
  // Horizontal splits in the schist catch white lips. Vertical bark,
  // moss below them and the black sides of the blocks remain visible.
  float shelf=clamp(up,0.,1.),wood=step(4.5,landSkinAt.z);
  float moss=clamp(landSkinAt.w,0.,1.);
  float grain=clamp((landLightness(a)-.075)*4.,-.24,.45);
  float rain=landSoak(.31+.40*shelf+.28*moss)*(.49+.51*shelf);
  float settle=landWeather.x*(.95-.26*wood);
  float cap=smoothstep(.63,1.04,shelf+.29*grain+.18*settle)
    *smoothstep(.02,.69,settle+.20*grain*settle);
  cap*=mix(.91,.57,wood);
  landWet=mix(landWet,1.,rain*(1.-.32*moss))*(1.-.88*cap);
  landRise*=1.-.51*cap;
  landRough=cap;
  vec3 ice=vec3(.60,.65,.69)*(.92+.27*grain+.07*landWeather.w);
  diffuseColor.rgb=mix(a*(1.-rain*(.39-.12*wood)),ice,cap)*vColor.rgb;
 }
`

export const crown=`
#ifdef DAY_LEAF
 if(landChange()){
  vec3 c=diffuseColor.rgb;
  float needle=landTwig.x,brush=landTwig.y,stick=landTwig.z,beat=landTwig.w;
  float l=landLightness(c),grow=(1.-stick)*(1.-.79*needle);
  float twig=clamp((l-.019)*15.,0.,1.);
  // Soft yellow green in May. The inner sprays stay darker. Keep the
  // actual veins and boughs, and leave the bare tree pictures alone.
  vec3 green=mix(vec3(.60,.96,.35),vec3(.87,1.18,.46),beat*.43+.57*landYear.y);
  float newLeaf=max(landYear.x,.82*landYear.y);
  c=mix(c,green*l,newLeaf*grow*(.67+.29*twig));
  c=mix(c,l*mix(vec3(1.57,.61,.24),vec3(1.52,.96,.31),beat),landYear.w*grow*(1.-.78*brush)*.72);
  c=mix(c,l*vec3(1.05,.92,.81),landYear.z*grow*.84);
  float up=clamp((vec4(normalize(vNormal),0.)*viewMatrix).y,0.,1.);
  c*=1.-landSoak(.38+.37*up)*(.12+.079*brush);
  float caught=landWeather.x*(.21+.54*needle+.08*brush)*(1.-stick);
  c+=vec3(.31,.36,.41)*caught*twig*smoothstep(.51,1.,up+.09*(beat-.5));
  diffuseColor.rgb=c;
 }
#endif
#ifdef DAY_GRASS
 if(landChange()&&landBlade.w<4.){
  float high=clamp(landBlade.w>1.5?landBlade.w-2.:landBlade.w,0.,1.);
  vec3 c=landMeadow(diffuseColor.rgb,.70,.48);
  c*=1.-landSoak(.49)*(.21-.07*high);
  diffuseColor.rgb=mix(c,vec3(.39,.43,.46),landWeather.x*.19*smoothstep(.73,.98,high));
 }
#endif
`

export const hillside=`
 if(landChange()){
  // The tree line crosses the folds. Buds reach low beeches before
  // the larches. Stone fans stay grey as the pasture starts to grow.
  float ridge=smoothstep(.12,.72,high+.13*n-.08*m);
  float green=landYear.x*(1.-ridge*.34*landYear.y);
  float bare=landYear.z;
  float larch=smoothstep(.14,.58,high+.11*m);
  float rockFace=smoothstep(.0,.35,s*.8+(high-.62)*1.3);
  float wetHill=landSoak(.47+.24*n+.16*m);
  w=mix(w,l*mix(vec3(.70,1.06,.41),vec3(.55,.87,.47),larch),green*.91);
  w=mix(w,l*mix(vec3(1.46,.66,.30),vec3(1.44,1.01,.48),larch),landYear.w*.69);
  w=mix(w,l*mix(vec3(.91,.86,.81),vec3(.72,.76,.72),larch),bare*.89);
  open_=mix(open_,landLightness(open_)*vec3(.79,1.04,.45),green*.83*(1.-rockFace));
  open_=mix(open_,landLightness(open_)*vec3(1.13,1.,.83),bare*.56*(1.-rockFace));
  float exposed=tree*(1.-bare*(.12+.10*m));
  // Recede above the summer pasture, descend in winter and collect in
  // shadowed cuts. Leave a broken dark edge along the timber line.
  float line=1.02+.32*green-.30*bare-.45*landWeather.x;
  float winter=max(bare,landWeather.x);
  float cap=smoothstep(0.,.34,high-line+.13*n+.10*s-.075*m*winter);
  cap*=1.-(.75+.03*winter)*smoothstep(-.05,.42,rock-max(0.,high-line-.13)*.9);
  float bed=landWeather.x*smoothstep(-.26,.48,high+.15*n-.11*rock);
  cap=max(cap,bed*(.43+.14*m)*(1.-.57*rockFace));
  vec3 slope=mix(open_,w,exposed)*(1.-wetHill*(.17+.095*rockFace));
  vec3 white=vec3(.47,.50,.55)*(1.+winter*(.085*n+.062*m-.12*rock))*(1.-(.45+.03*winter)*exposed);
  c=mix(slope,white,cap*(1.-(.55+.06*winter)*exposed));
 }
`
