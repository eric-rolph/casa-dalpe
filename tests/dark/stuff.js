import * as T from 'three'
import {rock} from 'cut:rock'
import {FLOOR,SPAN,MAP} from 'cut:mason'
import {eye,light} from '../../src/daylight.js'

// What the trial is made of: the stone and the wood of the game, a flame, and
// the light that shows in the joints of a filled opening.
const load=new T.TextureLoader(),pic=(name,srgb,repeat=true)=>{const t=load.load('./assets/'+name);if(srgb)t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
// A schist wall gives back 18 percent, boards 14 to 22. `pale` sees to that,
// inside and outside: grey() in main.js compares the wall with an even grey.
const PALE=[.60,.735]
export function stone(relief){
 const map=new T.DataTexture(relief,MAP,MAP,T.RedFormat);Object.assign(map,{magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,unpackAlignment:1,needsUpdate:true})
 const m=new T.MeshStandardMaterial({map:pic('schist.webp',true),normalMap:pic('schist-n.webp'),vertexColors:true,roughness:.93}),u={casaRelief:{value:map},pale:{value:new T.Vector2(...PALE)}}
 m.userData.pale=u.pale
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader='attribute vec3 relief;varying vec3 vCasaP,vCasaN,vRelief;varying float vOut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCasaP=position;vCasaN=normal;vRelief=relief;vOut=step(2.,uv.y);')
  s.fragmentShader='uniform mat3 normalMatrix;uniform sampler2D casaRelief;uniform vec2 pale;varying vec3 vCasaP,vCasaN,vRelief;varying float vOut;vec3 thinN=vec3(0.);float thinShade=1.,thinLime=0.;const float vThin=1.;\nfloat thinHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat relief3(vec2 p,float lod){return textureLod(casaRelief,p,lod).r*'+SPAN+'-'+-FLOOR+';}\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    float far=length(vViewPosition);
    if(vRelief.z<1.){vec2 dot3=vRelief.xy;float px=log2(max(1.,length(fwidth(dot3))*${MAP}./1.5)),stand=vRelief.z;
     float dip=.55*max(0.,relief3(dot3,max(px,2.2))-stand)+.6*max(0.,relief3(dot3,max(px,3.6))-stand);
     thinShade=exp(-dip*115.)*(1.+.8*clamp((stand-relief3(dot3,max(px,2.6)))*9.,0.,.16));}
    ${rock}
    diffuseColor.rgb*=mix(pale.x,pale.y,vOut);
    #include <color_fragment>`)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normalMatrix*thinN);roughnessFactor=.93;')
 }
 m.customProgramCacheKey=()=>'dark stone';return m
}
// Grey boards: the grain of the larch runs along u. Each has its own tone.
export function wood(){
 const m=new T.MeshStandardMaterial({map:pic('larch.webp',true),normalMap:pic('larch-n.webp'),vertexColors:true,roughness:.86});m.normalScale.set(.8,.8)
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
  // Old wood is grey, dark in the grain, and where feet went a little warmer.
  float grain=diffuseColor.g;vec3 wide=texture2D(map,vMapUv*vec2(.23,.31)+.17).rgb;
  diffuseColor.rgb=vec3(.95,.90,.82)*(.34+.82*grain)*(.75+.45*wide.g);
  #include <color_fragment>`)}
 m.customProgramCacheKey=()=>'dark wood';return m
}
export function turf(){
 const map=pic('aerial_grass_rock_diff_1k.jpg',true),m=new T.MeshStandardMaterial({map,roughness:1});m.color.set(0xb9bd8e);return m
}
export const clay=()=>new T.MeshStandardMaterial({color:0x2b2620,roughness:1,side:T.DoubleSide})
export const lid=()=>new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})

// ── Points of light between stones ──
// A joint one can look through is a funnel: its sides are lit from the far end.
// So a point is bright head on and still there from the side. `seen` is what
// lies behind it, once for either way of looking.
export function glints(list){
 const g=new T.BufferGeometry(),p=[],n=[],uv=[],ix=[]
 for(const {at,axis,side,w,h} of list)for(const s of [1,-1]){
  const k=p.length/3,u=axis?[1,0,0]:[0,0,1],d=[0,0,0];d[axis]=side*s
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(at[s][0]+u[0]*a*w/2,at[s][1]+b*h/2,at[s][2]+u[2]*a*w/2);n.push(...d);uv.push(a,b)}
  ix.push(k,k+1,k+2,k,k+2,k+3)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 const u={dayEye:light.dayEye,inside:{value:new T.Color()},outside:{value:new T.Color()},into:{value:new T.Vector3()}}
 const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:'varying vec3 n,way;varying vec2 st;void main(){n=normal;st=uv;way=cameraPosition-position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:eye+`uniform vec3 inside,outside,into;varying vec3 n,way;varying vec2 st;void main(){
   float c=dot(normalize(way),n);if(c<=0.)discard;float ragged=length(st*vec2(1.,1.1)+.22*sin(st.yx*5.));if(ragged>1.12)discard;
   gl_FragColor=vec4(dayShow((dot(n,into)>0.?outside:inside)*(.2+.8*pow(c,5.))*(1.15-.5*ragged)),1.);}`}))
 m.userData=u;return m
}

// ── A flame ──
export function wick(){
 const u={clock:{value:0}},m=new T.Mesh(new T.PlaneGeometry(1,1,1,6).translate(0,.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:`varying vec2 st;void main(){st=uv;vec3 at=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,side=normalize(cross(vec3(0.,1.,0.),cameraPosition-at));gl_Position=projectionMatrix*viewMatrix*vec4(at+side*position.x*.024+vec3(0.,position.y*.052,0.),1.);}`,
  fragmentShader:`varying vec2 st;uniform float clock;void main(){float y=st.y,x=(st.x-.5)*2.;x+=sin(clock*9.+y*5.)*.09*y;
   float w=sqrt(max(0.,y))*(1.-pow(y,1.7))*1.24,d=abs(x)/max(.001,w),edge=1.-smoothstep(.52,1.,d),core=(1.-smoothstep(.0,.7,d))*smoothstep(.08,.34,y)*(1.-smoothstep(.62,.96,y));
   vec3 blue=vec3(.1,.22,.85)*(1.-smoothstep(.04,.3,y))*.35,c=mix(vec3(1.1,.42,.07),vec3(1.35,1.1,.62),core)*smoothstep(.02,.24,y)+blue;float a=edge;if(a<.01)discard;gl_FragColor=vec4(c*a*1.5,a*.6);}`}))
 m.renderOrder=8;m.frustumCulled=false;m.userData=u;return m
}
// The soft round of light one sees about a flame in the dark. From above the
// roof of the lantern is in between.
export function halo(){
 const u={power:{value:0}},m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:u,
  vertexShader:'varying vec2 st;varying float seen;void main(){st=uv*2.-1.;seen=1.-smoothstep(.35,.62,dot(normalize(cameraPosition-modelMatrix[3].xyz),normalize(modelMatrix[1].xyz)));vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xyz*=1.-.13/length(p.xyz);p.xy+=position.xy*.62;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 st;varying float seen;uniform float power;void main(){float r=length(st);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.56,.22)*seen*power*(.10*pow(1.-r,3.)+.55*exp(-r*22.)),0.);}'}))
 m.renderOrder=9;m.frustumCulled=false;m.userData=u;return m
}
