import * as T from 'three'
import {sun} from '../site.js'
import {yard as EYE} from '../places.js'
import {shade} from './sky.js'

// A wet track on a sunless morning, with clearer air above it. Keep the
// schedules for the sun, the drops on the grass and the sounds in the wood.
const {cos,max,sin}=Math,{clamp,smoothstep}=T.MathUtils
export const CLEAR=.0019,THICK=.055
export function air({day,hour,at=0,whiteout=0},out={density:0,sea:0,sun:0,thick:0,bands:0,whiteout:0},front){
 const first=day===1,t=first?smoothstep(hour,11.2,13.1):smoothstep(hour,8.6,11.6),down=first?smoothstep(hour,12.2,14):t
 const wet=first?THICK*(CLEAR/THICK)**(t**.8):CLEAR*(1+1.2*(1-t))
 // The season alone does not imply a storm. A weather record can call for
 // full extinction, including when the morning would normally break open.
 const cloud=clamp(max(front?.rain||0,front?.flakes||0),0,1)
 const white=front?.whiteout??whiteout,storm=white===true?1:Number.isFinite(white)?clamp(white,0,1):0
 out.whiteout=storm;out.density=wet+(THICK-wet)*storm+.004*cloud*(1-storm)
 out.sun=(first?smoothstep(hour,11.4,13.1):1)*(1-storm)*(1-.84*cloud)
 out.thick=first?smoothstep(hour,11.7,12.5)*(1-smoothstep(hour,12.9,14)):1-smoothstep(hour,10.6,12.2)
 // At blue hour cool air collects in the cuts again, below the houses.
 const dusk=smoothstep(at,1.9,2.86)*(1-smoothstep(at,3.08,3.92))
 out.sea=-12-40*down+38*down*dusk
 out.bands=max(out.thick,first?.73*(1-t):0,.86*dusk)*(1-storm)
 return out
}
// Now and then the fog tears open for some breaths, and what stands behind it
// shows as a shade: the first time a few seconds after one has come, or nobody
// would know where to go. `s` is seconds since then. 1 is shut, and what comes
// out is by how much the air is thinner.
const TEARS=[[1.4,3.2,6.4,.31],[38,46,50,.52],[86,92,99,.38],[131,141,144,.56]],ROUND=163
export function tear(s){
 const t=s<ROUND?s:(s-1.4)%(ROUND-1.4)+1.4;let k=1;for(let i=0;i<TEARS.length;i++){const e=TEARS[i],b=e[1],c=e[2];k*=1-(1-e[3])*smoothstep(t,e[0],b)*(1-smoothstep(t,c,c+(c-b)*1.1+1.5))}
 return k
}

// These two vectors are shared with the sky. Phase, moisture, opening and
// storm. Then the solar direction and the bearing of the moving cloud edge.
export const mist=new Float32Array(8),veil={landMist:{value:mist}}
const C=T.ShaderChunk,put=(name,a,b)=>{if(!C[name].includes(a))throw Error('three has changed '+name);C[name]=C[name].replace(a,()=>b)}
for(const lib of Object.values(T.ShaderLib))if(lib.fragmentShader?.includes('<fog_fragment>'))Object.assign(lib.uniforms,veil)
const banks=`uniform vec4 landMist[2];
// A common column of air for all points on a ray. Measuring the noise at
// each surface instead makes a tree vanish in front of a visible mountain.
float landMistBank(vec3 d){
 vec3 p=cameraPosition+d*vec3(33.,54.,33.);
 vec2 q=p.xz+landMist[0].x*vec2(.52,-.31);
 return .53*sin(q.x*.132+1.6*sin(q.y*.083))+.32*sin(q.y*.171-q.x*.073+1.3*sin(q.x*.097))+.15*sin(q.x*.41+q.y*.33+p.y*.49);
}
float landGap(vec3 d,float bank){
 float edge=abs(d.x-landMist[1].w+.135*bank);
 return landMist[0].z*smoothstep(.18,.85,-d.z)*(1.-smoothstep(.06,.59,edge));
}
// Cool on the shadow side, pearl towards the sun. The colour of the lit
// sky already includes the exposure of the outside seen through a window.
vec3 landVeil(vec3 way){
 vec3 d=way/max(length(way),.0001);
 float n=landMistBank(d),wet=landMist[0].y,up=smoothstep(-.24,.34,d.y);
 float sun=max(0.,dot(d,landMist[1].xyz));sun*=sun;sun*=sun;
 vec3 tint=mix(vec3(.69,.835,.965),vec3(.98,1.,1.02),up);
 tint+=vec3(.17,.117,.054)*sun*wet;
 tint*=.93+.085*up+.055*n*wet;
 return mix(tint,vec3(1.),landMist[0].w);
}
`
// The existing depth-tested sky owns the whole background, including fog.
// The same GLSL also supplies the standalone land pass with a horizon.
Object.assign(shade,{head:banks,call:'landVeil( way )',uniforms:veil,
 opening:'landGap(d,landMistBank(d))',wet:'landMist[0].y*(1.-landMist[0].w)'})
C.fog_pars_vertex+='\n#ifdef USE_FOG\nvarying vec3 landWay;\n#endif\n'
C.fog_vertex+='\n#ifdef USE_FOG\nlandWay=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif\n'
C.fog_pars_fragment+=`
#ifdef USE_FOG
varying vec3 landWay;
${banks}
// Optical depth. The distances of the model ranges are compressed.
// A short, dense patch above the wet ground gives way to dry mountain
// air. Down the slope we look along that patch, across it we see over it.
float landThick(float dense){
 float r=length(landWay),r2=r*r;
 vec3 d=landWay/max(r,.0001);
 float dry=min(dense,${CLEAR}),haze=dry*dry*r2*(1.+1.65*smoothstep(75.,270.,r));
 haze+=dry*r*.43*smoothstep(10.,90.,r);
 float extra=max(0.,dense*dense-dry*dry);
 if(extra<=0.)return haze;
 float n=landMistBank(d),gap=landGap(d,n);
 float slope=smoothstep(.098,.245,-d.y+.022*n);
 float high=mix(14.2+4.5*n,7.2,gap);
 float reach=mix(high,70.,slope),depth=r2/(1.+r2/(reach*reach));
 // A whiteout has no clear layer above it. Use the whole path in that case.
 float storm=max(landMist[0].w,smoothstep(${THICK},.071,dense));
 return haze+extra*mix(depth,r2,storm);
}
#endif
`
put('fog_fragment','fogDensity * fogDensity * vFogDepth * vFogDepth','landThick( fogDensity )')
put('fog_fragment','fogColor, fogFactor','fogColor * landVeil( landWay ), fogFactor')

// A break in the clouds brushes the shoulders before it reaches the grass.
// Calculate it on the world, so it stays put when one turns or walks inside.
put('fog_fragment','gl_FragColor.rgb = mix(',`
 #ifdef DAY_HILL
 vec3 landRange=cameraPosition+landWay-vec3(${EYE.join(',')});
 vec3 landDir=normalize(landRange);
 float landFold=sin(landRange.x*.076+landRange.z*.032)+.45*sin(landRange.x*.159-landRange.z*.1);
 float landSun=landGap(landDir,landFold*.5)*smoothstep(-.12,.08,landDir.y+.024*landFold);
 gl_FragColor.rgb*=mix(vec3(.89,.96,1.025),vec3(1.34,1.19,1.04),landSun);
 #endif
 gl_FragColor.rgb = mix(`)

// Three streams of low cloud between the four spurs, in order from back
// to front. The distances are those of the cuts in valley.js. The ends
// curl back into the rock. Ridge and tree depth hides each stream naturally.
function cuts(){
 const at=[],uv=[],index=[],n=48
 for(const [r,a,b,y,h] of [[264,-.96,1.12,16,10],[198,-.61,1.46,5,9],[143,-.96,1.02,-3,8]]){
  const base=at.length/3
  for(let i=0;i<=n;i++){
   const u=i/n,t=a+(b-a)*u,q=t*4+r
   const radius=r+7*sin(2*q)+3*cos(q*5)+7*(2*u-1)**4
   const high=y+2.4*sin(q)+1.25*sin(q*2.75)+.55*cos(q*6.1),size=h*(.92+.16*cos(q*3))
   for(let j=0;j<2;j++){
    const k=radius+(j-.5)*4
    at.push(EYE[0]+k*sin(t),high+(2*j-1)*size,EYE[2]-k*cos(t))
    uv.push(u,j)
   }
   if(i){const v=base+2*i;index.push(v-2,v,v-1,v-1,v,v+1)}
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 return g
}
const curl=`
 varying vec2 st;varying vec3 at;
 uniform vec3 sky;uniform float amount;
 ${banks}
 void main(){
  vec2 q=at.xz+vec2(.54,-.32)*landMist[0].x;
  float base=sin(q.x*.078+q.y*.11+1.7*sin(q.y*.043));
  float roll=sin(dot(q,vec2(.19,-.083))+1.1*base+st.y*3.5);
  float fray=sin(q.x*.46+q.y*.39+at.y*.75+1.8*roll);
  float y=st.y-.49-.105*base-.062*roll-.031*fray;
  float ends=smoothstep(.0,.13,min(st.x,1.-st.x));
  float body=1.-smoothstep(.025,.30+.067*roll,abs(y));
  float mass=.63+.22*base+.12*roll+.065*fray;
  vec3 d=normalize(at-cameraPosition);
  float gap=landGap(d,base);
  float a=amount*ends*body*max(.02,mass)*(.93-.52*gap);
  vec3 light=mix(vec3(.53,.655,.78),vec3(1.12,1.12,1.10),smoothstep(-.23,.16,y+.08*roll));
  gl_FragColor=vec4(sky*light*(1.+.12*gap),a);
 }`

export function make(game,breeze){
 const {scene,journey}=game,own=[]
 function keep(name,geometry,material){
  const o=new T.Mesh(geometry,material)
  game.name(name,o);o.userData.solid=false;o.raycast=()=>{};scene.add(o);own.push(o);return o
 }
 const was=scene.fog,fog=scene.fog=new T.FogExp2(0x8b8f8e,CLEAR)
 const amount={value:0},look={...veil,sky:{value:fog.color},amount}
 // A land-only study may have no daylight part. Never draw two skies.
 if(!game.daylight){
  const dome=keep('Fog behind everything',new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:look,depthWrite:false,fog:false,
   vertexShader:'varying vec3 way;void main(){way=(vec4(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.,0.)*viewMatrix).xyz;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`varying vec3 way;uniform vec3 sky;${banks}
    void main(){gl_FragColor=vec4(sky*landVeil(way),1.);}`}))
  dome.frustumCulled=false;dome.renderOrder=900
 }
 const sheet=keep('Fog sheet 0',cuts(),new T.ShaderMaterial({
  uniforms:look,transparent:true,depthWrite:false,fog:false,
  vertexShader:'varying vec3 at;varying vec2 st;void main(){st=uv;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:curl}))
 // After stars and before nearby glass, steam, motes and lamplight.
 sheet.renderOrder=-8;sheet.visible=false
 const state=air({day:1,hour:0}),orb={dir:[0,1,0],height:0}
 // Hold only the last numbers. journey.now is a shared, mutable record.
 const last=new Float64Array([0,NaN,NaN,NaN,NaN,NaN,NaN])
 function tick(dt=0){
  const now=journey.now,at=now.at??0,front=game.weather?.()
  const storm=front?.whiteout??now.whiteout??0,cloud=max(front?.rain||0,front?.flakes||0)
  if(last[2]!==now.hour||last[3]!==now.day||last[4]!==at||last[5]!==storm||last[6]!==cloud){
   last[3]=now.day;last[4]=at;last[5]=storm;last[6]=cloud;air(now,state,front)
   amount.value=state.bands;sheet.visible=state.bands>.001;sheet.position.y=state.sea
  }
  last[0]+=dt
  const seconds=last[0]
  const wet=clamp((state.density-CLEAR*2.2)/(THICK*.6),0,1),dry=1-state.whiteout
  const parting=wet>0?(1-tear(seconds))*dry*wet:0
  // daylight has already applied the outdoor eye. Increasing the fog by
  // another stop here used to leave a pale cut-out around every silhouette.
  if(scene.background?.isColor)fog.color.copy(scene.background)
  fog.density=state.density*(1-parting)
  mist[0]=seconds;mist[1]=wet
  mist[2]=max(parting/.69,4*state.sun*(1-state.sun)*dry)
  mist[3]=state.whiteout
  if(now.month!==last[1]||now.hour!==last[2]){
   last[1]=now.month;last[2]=now.hour;sun(now.month??10,now.hour,orb)
   mist[4]=orb.dir[0];mist[5]=orb.dir[1];mist[6]=orb.dir[2]
  }
  mist[7]=-.09+.43*sin(seconds*.037-1.06)
  breeze[0]=seconds;breeze[1]=(.26+.30*(1-wet)+.26*cloud)*(1+.45*sin(seconds*.11)+.3*sin(seconds*.037+2))
 }
 return {tick,state,dispose(){
  for(const o of own){if(game.find(o.name)===o)game.name(o.name,null);o.removeFromParent();o.geometry.dispose();o.material.dispose()}
  scene.fog=was
 }}
}
