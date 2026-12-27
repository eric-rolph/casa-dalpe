import * as T from 'three'
import {art} from './art.js'

// What the houses are made of, seen from as near as a nose gets: thirteen
// photographs of real surfaces in one stack, and the one material that reads
// it. Every corner says which picture it wants, where on it, and how much
// lichen, moss or lime has come over it since (grain: across, along, picture,
// growth). The colour of a corner is how much light the thing gives back on
// the average, and the picture only says how that is spread. So a room is as
// dark as the plan of the light wants it, whatever a photograph looks like.
export const SKIN={edge:0,face:1,lichen:2,moss:3,silver:4,brown:5,black:6,sack:7,hay:8,earth:9,lime:10,iron:11,web:12}
const NAMES=['schist-edge','schist-face','lichen','moss','larch-silver','larch-brown','hewn-black','sack','hay','stable-earth','lime','iron','cobweb']
// How many metres of the real thing one picture shows, across and along, how
// high its relief is and how dull it is.
export const SIZE=[[.5,.5],[.6,.6],[.46,.46],[.3,.3],[.4,1],[.4,1],[.4,1],[.13,.13],[.6,.6],[.8,.8],[.6,.6],[.14,.14],[1,1]]
const HIGH=[.002,.0014,.0012,.004,.0018,.0011,.0024,.0012,.004,.004,.003,.0016,0],DULL=[.86,.8,.97,1,.88,.8,.72,1,.95,1,.95,.62,1]
// The hue of each, with an even brightness of one.
const level=c=>{const l=.2126*c[0]+.7152*c[1]+.0722*c[2];return c.map(v=>v/l)}
export const HUE=[[.150,.1385,.124],[.180,.1786,.166],[.3045,.2688,.1967],[.125,.119,.03],[.258,.2399,.226],[.254,.1953,.151],[.055,.0435,.036],[.214,.1646,.1129],[.296,.24,.165],[.147,.128,.106],[.452,.45,.404],[.07,.0525,.043],[.4,.4,.4]].map(level)
const GREW=[.215,.21,.172],MOSS=[.062,.066,.016],LIME=[.385,.378,.336],K=2.6

// ── The stack of pictures ────────────────────────────────────────────
// Until they have come over the wire, or where there is no card, every thing
// has its even colour.
const blank=()=>{const d=new Uint8Array(4*4*4*13);for(let i=0;i<d.length;i++)d[i]=i%4===3?i>=128&&i<192||i>=768?0:128:165;const t=new T.DataArrayTexture(d,4,4,13);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t}
let shared=null
// ready() is true as soon as a page may be shown: all pictures there, or none
// to wait for. step() puts one of them on the card and is called once a frame.
export function skins(){
 if(shared)return shared
 const live=typeof document!=='undefined'&&typeof createImageBitmap==='function'&&typeof fetch==='function',uniform={value:blank()},small=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches||live&&Math.min(screen.width,screen.height)<600,n=small?512:1024
 let come=[],left=live?NAMES.length:0,stack=null,failed=false
 shared={uniform,small,live,ready:()=>!left||failed,step(renderer){
  if(!come.length||!renderer?.copyTextureToTexture)return
  if(!stack){stack=new T.DataArrayTexture(null,n,n,NAMES.length);stack.source.dataReady=false;stack.colorSpace=T.SRGBColorSpace;stack.wrapS=stack.wrapT=T.RepeatWrapping;stack.minFilter=T.LinearMipmapLinearFilter;stack.magFilter=T.LinearFilter;stack.generateMipmaps=true;stack.anisotropy=small?2:8;stack.needsUpdate=true;renderer.initTexture(stack)}
  const {i,image}=come.shift(),from=new T.Texture(image);from.colorSpace=T.SRGBColorSpace;from.generateMipmaps=false;from.flipY=false;from.premultiplyAlpha=false
  stack.generateMipmaps=left===1;renderer.copyTextureToTexture(from,stack,null,new T.Vector3(0,0,i));from.dispose();image.close?.()
  if(!--left){uniform.value.dispose();uniform.value=stack}
 }}
 if(live)NAMES.forEach((name,i)=>fetch(art('./assets/house-'+name+'.webp')).then(r=>r.ok?r.blob():Promise.reject(r.status)).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none',resizeWidth:n,resizeHeight:n,resizeQuality:'high'})).then(image=>come.push({i,image})).catch(()=>{failed=true}))
 return shared
}

// What still has to be done before the page may be shown, by name.
export const busy=new Set()
export const ready=()=>!busy.size&&(!shared||shared.ready())

// ── The material ─────────────────────────────────────────────────────
const f=v=>{const s=(+v).toFixed(5);return s},list=(a,g)=>a.map(g).join()
const vary='varying vec4 vGrain;'
const head=`precision highp sampler2DArray;uniform sampler2DArray skins;
const vec4 SKIN[13]=vec4[13](${list(SIZE,(s,i)=>`vec4(${f(s[0])},${f(s[1])},${f(HIGH[i])},${f(DULL[i])})`)});
float skinCover,skinFlake,skinBright,skinHold;vec3 skinFlat;
float skinDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
`
const color=`
float skinOf=floor(vGrain.z+.5);vec4 skinIs=SKIN[int(skinOf)];
vec2 skinAt=vGrain.xy*skinIs.xy,skinX=dFdx(vGrain.xy),skinY=dFdy(vGrain.xy);float skinGrown=vGrain.w;skinCover=0.;
// Glaze and tin have no picture: one place of it stands for all. There the
// slopes below would only be the rest of a rounding, another in every point.
skinHold=smoothstep(.02,.1,(length(skinX*skinIs.xy)+length(skinY*skinIs.xy))/max(length(dFdx(vViewPosition))+length(dFdy(vViewPosition)),1e-6));
vec3 skinTone=mix(vec3(1.),texture(skins,vec3(vGrain.xy,skinOf)).rgb*${f(K)},skinHold);
skinBright=min(dot(skinTone,vec3(.2126,.7152,.0722)),1.7);
diffuseColor.rgb*=skinTone;
if(abs(skinGrown)>.004){
 float at=skinGrown<0.?3.1:skinGrown>1.?1.1:2.17;vec2 u=skinAt.yx*at+vec2(.37,.11),gx=dFdx(skinAt.yx)*at,gy=dFdy(skinAt.yx)*at;
 // Bent and thinned by slow waves, or a long slab would show the picture's repeat.
 u+=.11*sin(skinAt*4.3+2.*sin(skinAt.yx*2.6));if(skinGrown>0.&&skinGrown<1.)skinGrown=min(.98,skinGrown*(.85+.4*sin(skinAt.x*3.7+1.9*sin(skinAt.y*4.4+skinAt.x))));
 vec4 crust=textureGrad(skins,vec3(u,2.),gx,gy);
 if(skinGrown<0.){
  skinCover=smoothstep(1.+skinGrown-.14,1.+skinGrown+.14,crust.a*.8+skinBright*.11);
  vec3 m=textureGrad(skins,vec3(skinAt*3.33,3.),dFdx(skinAt)*3.33,dFdy(skinAt)*3.33).rgb*${f(K)};
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${MOSS.map(f)})*m,skinCover);skinBright=mix(skinBright,dot(m,vec3(.33))+.8,skinCover);
 }else if(skinGrown>1.){
  skinCover=smoothstep(2.-skinGrown-.07,2.-skinGrown+.07,crust.a*.86+(1.7-skinBright)*.09);
  vec3 m=textureGrad(skins,vec3(skinAt*1.67,10.),dFdx(skinAt)*1.67,dFdy(skinAt)*1.67).rgb*${f(K)};
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${LIME.map(f)})*m,skinCover);skinBright=mix(skinBright,dot(m,vec3(.33))+.5,skinCover);
 }else{
  skinCover=smoothstep(1.-skinGrown-.05,1.-skinGrown+.05,crust.a);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${GREW.map(f)})*crust.rgb*${f(K)}*(.55+.45*min(1.,diffuseColor.r/.12)),skinCover);skinBright=mix(skinBright,dot(crust.rgb,vec3(.8))+.55,skinCover);
 }
}`
// The relief is read off the picture itself, which was taken in even light: what
// is dark lies deep. It is asked half a step coarser than the picture, or every
// grain would throw a shadow, and rock looks like crumpled foil.
const relief=`
{
 vec2 px=vec2(2.2/float(textureSize(skins,0).x));vec3 W=vec3(.2126,.7152,.0722)*${f(K)};
 float a=min(dot(texture(skins,vec3(vGrain.xy+vec2(px.x,0.),skinOf),.6).rgb,W),1.7),b=min(dot(texture(skins,vec3(vGrain.xy+vec2(0.,px.y),skinOf),.6).rgb,W),1.7),o=min(dot(texture(skins,vec3(vGrain.xy,skinOf),.6).rgb,W),1.7);
 vec2 slope=vec2(a-o,b-o)*skinIs.z/(px*skinIs.xy)*(1.-.75*skinCover)*skinHold;
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),ex=cross(dy,normal),ey=cross(normal,dx),t=ex*skinX.x+ey*skinY.x,s=ex*skinX.y+ey*skinY.y;
 float lt=dot(t,t),ls=dot(s,s);t*=lt>0.?inversesqrt(lt):0.;s*=ls>0.?inversesqrt(ls):0.;skinFlat=normal;
 normal=normalize(normal-clamp(slope.x,-1.,1.)*t-clamp(slope.y,-1.,1.)*s);
 // Mica: scales two millimetres wide that lie every way in the stone. Each one
 // is a mirror for one place in front of the wall and dull for all others. Few
 // are seen at a time, none like the next, and more of them in some layers.
 skinFlake=0.;
 if(skinOf<1.5&&skinHold>.99){
  vec2 q=skinAt/.0021;float wide=max(length(dFdx(q)),length(dFdy(q)));
  if(wide<.9){
   vec2 c=floor(q);float d=skinDice(c),e=skinDice(c+71.3),g=skinDice(c+19.7);
   if(d>.982-.03*smoothstep(.9,1.35,skinBright)){vec3 m=normalize(skinFlat+(e-.5)*1.1*t+(g-.5)*1.1*s),r=reflect(-normalize(vViewPosition),m);float up=(vec4(r,0.)*viewMatrix).y;vec2 w=fract(q)-.5;
    float is=(1.-smoothstep(.35,.9,wide))*smoothstep(.2+.3*fract(d*577.),.1,length(w));skinFlake=(1.-skinCover)*is*smoothstep(.45,.95,up)*(.35+.65*fract(e*37.));normal=normalize(mix(normal,m,.5*is));}
  }
 }
}`
const rough=`roughnessFactor=clamp(mix(skinIs.w,1.,skinCover)+(1.-skinBright)*.08,.3,1.);`
const light=`if(skinFlake>0.)reflectedLight.indirectSpecular+=skinFlake*.55*reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.02));`
// One for all houses. Whoever builds with stone or old wood may take it too:
// game.dress answers with the same material as long as the page lives.
export function material(game,more={}){
 const s=skins(),m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,metalness:0,shadowSide:T.FrontSide,...more})
 return game.dress(m,{name:'skin',uniforms:{skins:s.uniform},before:'attribute vec4 grain;'+vary,shape:'vGrain=grain;',head:vary+head,color,relief,rough,light})
}
// Threads of spiders. One sees them where light falls through them and hardly
// ever otherwise.
export function silk(game){
 const s=skins(),m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,transparent:true,depthWrite:false,side:T.DoubleSide})
 return game.dress(m,{name:'silk',uniforms:{skins:s.uniform},before:'attribute vec4 grain;'+vary,shape:'vGrain=grain;',head:vary+'precision highp sampler2DArray;uniform sampler2DArray skins;',
  color:'float wide=max(length(dFdx(vGrain.xy)),length(dFdy(vGrain.xy)))*1024.;diffuseColor.a*=texture(skins,vec3(vGrain.xy,12.)).a*vGrain.w*.85/(1.+.12*wide);'})
}
