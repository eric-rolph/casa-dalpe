import * as T from 'three'
import {ground} from '../site.js'
import {climate,groundCover,seasons,turf,stoneWeather,crown,hillside} from './slopeSeasons.js'

// What the land looks like from close by: two pictures, the pieces of shader
// that lay them on, and the materials made of both. A material is told by a
// define what it is (DAY_TURF, DAY_SKIN and so on), and three's own chunks hold
// the pieces, so nobody has to change a single material afterwards.
//
// day-ground.webp   nine squares that repeat, one below the other: straw, short
//                   grass, trodden earth, leaves, schist, three barks, and the
//                   wood across the valley. They share one unit, as layers.
// day-plants.webp   cut-out twigs, tufts, dead stalks, ferns, far trees, leaves.
const {abs,cos,hypot,max,min,sin,sqrt,PI}=Math
export const LAYER={straw:0,green:1,earth:2,litter:3,schist:4,birch:5,beech:6,larch:7,hill:8},LAYERS=9
// How wide a square is in the world, in metres.
export const WIDE=[1.5,1.2,1,1.2,.9,.62,.8,.8,110]
export const phone=!!(globalThis.casaPhone??globalThis.matchMedia?.('(pointer:coarse)').matches)
const SHEET=2048
// Where each plant lies in its picture: left, top, width, height.
export const plants={
 tuft:[[269,589,253,347],[516,1561,282,216],[662,563,299,360],[516,1784,344,202],[1379,1818,296,177],[1747,875,272,331],[1682,1818,312,161],[529,930,291,318]],
 stalk:[[269,7,153,568],[523,7,132,552],[662,7,135,549],[1426,7,92,528],[167,7,95,588],[1734,7,116,507],[7,7,153,595],[429,7,87,575]],
 fern:[[1217,7,202,509],[1008,7,202,510],[804,7,197,514],[1525,7,202,490]],
 birch:[[954,1257,155,313],[7,943,193,324],[1865,1213,153,321],[1155,945,169,321],[7,609,203,327],[1380,932,191,325]],
 beech:[[267,1560,242,271],[7,1560,253,269],[1382,1517,258,278],[1647,1541,259,270]],
 hazel:[[1116,1558,256,270],[1116,1273,259,278]],
 larch:[[709,1257,238,297],[461,1255,241,298],[207,1250,247,303],[827,947,263,303]],
 spruce:[[1578,1213,280,297],[207,943,293,300]],
 farBirch:[[1217,523,156,415]],
 farLarch:[[1857,7,134,429]],
 farSpruce:[[1857,443,130,425]],
 farBeech:[[1525,521,215,404]],
 farBare:[[1008,524,140,416]],
 leaf:[[867,1771,53,79],[1231,1835,50,78],[1115,1835,51,78],[1173,1835,51,78],[1049,1577,58,83],[1049,1667,59,81],[957,1770,61,78],[1049,1755,59,78],[157,1836,68,72],[1288,1835,68,73],[7,1836,66,73],[80,1836,70,72],[958,1674,84,89],[958,1577,82,90],[867,1675,83,89],[867,1577,84,91]]
}
export const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}

// ── The pictures ─────────────────────────────────────────────────────
// Until they are here everything has its plain middle colour. The page waits
// for them: three's own manager knows what is still on its way.
const grey=[[186,184,140],[84,88,62],[78,74,72],[92,74,58],[104,106,104],[168,166,160],[94,96,92],[84,76,68],[82,80,56]]
const squares=new T.DataArrayTexture(new Uint8Array(grey.flatMap(c=>[...c.map(v=>v*.82|0),255])),1,1,LAYERS)
Object.assign(squares,{colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:phone?2:8,needsUpdate:true})
const sheet=new T.DataTexture(new Uint8Array([150,130,90,255]),1,1)
Object.assign(sheet,{colorSpace:T.SRGBColorSpace,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:phone?1:4,flipY:false,needsUpdate:true})
let asked=false
function fetchPictures(){
 if(asked||typeof document==='undefined'||!document.createElement('canvas').getContext)return;asked=true
 const load=(url,then)=>new T.ImageLoader().load('./assets/'+url,image=>{
  T.DefaultLoadingManager.itemStart(url+' unpacked');try{then(image)}finally{T.DefaultLoadingManager.itemEnd(url+' unpacked')}
 },undefined,()=>console.warn(url+' is missing'))
 const pixels=(image,w,h,sy,sh)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(image,0,sy,image.width,sh,0,0,w,h);return x.getImageData(0,0,w,h).data}
 load('day-ground.webp',image=>{
  const n=phone?512:1024,data=new Uint8Array(n*n*4*LAYERS),s=image.width;for(let i=0;i<LAYERS;i++)data.set(pixels(image,n,n,i*s,s),i*n*n*4)
  squares.dispose();squares.image={data,width:n,height:n,depth:LAYERS};squares.needsUpdate=true
 })
 load('day-plants.webp',image=>{const n=phone?1024:SHEET;sheet.dispose();sheet.image={data:new Uint8Array(pixels(image,n,n,0,image.height).buffer),width:n,height:n};sheet.needsUpdate=true})
}

// ── What all of it reads ─────────────────────────────────────────────
// The map says for each quarter of a metre what grows there: bare earth,
// leaves, green instead of straw, and how light it is. The heights are kept
// without the even slope, because short floats have no more than ten bits.
export const MAP={x:-50,z:-50,size:128,n:512}
const map=new T.DataTexture(new Uint8Array(MAP.n*MAP.n*4),MAP.n,MAP.n)
Object.assign(map,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
// It goes on past the edge of the place, where the slope is a plane, or what
// grows up there would hang in the air.
const PLANE=[6,.33],net={x:-50,z:-66,step:.5,nx:257,nz:305},lift=new Uint16Array(net.nx*net.nz)
for(let j=0,k=0;j<net.nz;j++)for(let i=0;i<net.nx;i++,k++)lift[k]=T.DataUtils.toHalfFloat(ground(net.x+i*net.step,net.z+j*net.step)-PLANE[0]-PLANE[1]*(net.z+j*net.step-20))
const tall=new T.DataTexture(lift,net.nx,net.nz,T.RedFormat,T.HalfFloatType)
Object.assign(tall,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,needsUpdate:true})
// Seconds, how hard the wind blows, where from, and where the walker stands.
import {breeze} from './forecast.js'
export {breeze}
export const foot=new Float32Array([0,-99,0,0])
export const shared={...climate,landSkin:{value:[squares]},landMap:{value:[map]},landTall:{value:[tall]},landWind:{value:breeze},landFoot:{value:foot}}
for(const lib of [T.ShaderLib.standard,T.ShaderLib.physical,T.ShaderLib.lambert,T.ShaderLib.basic])Object.assign(lib.uniforms,shared)
export function paint(cover){
 const {n,x,z,size}=MAP,d=map.image.data,out=[0,0,0,1]
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){cover(x+(i+.5)*size/n,z+(j+.5)*size/n,out);for(let c=0;c<4;c++)d[k+c]=max(0,min(255,out[c]*255+.5|0))}
 map.needsUpdate=true
}
// The same number that the shader reads, for whoever asks from here.
export function read(x,z,c){
 const {n,size}=MAP,u=max(0,min(n-1.001,(x-MAP.x)/size*n-.5)),v=max(0,min(n-1.001,(z-MAP.z)/size*n-.5)),i=u|0,j=v|0,f=u-i,g=v-j,d=map.image.data,at=(a,b)=>d[4*(b*n+a)+c]/255
 return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g
}

// ── The pieces of shader ─────────────────────────────────────────────
const C=T.ShaderChunk,f1=v=>v.toFixed(5),season=seasons(plants,SHEET)
const maps=`uniform sampler2D landMap[1];
vec4 landCover(vec2 p){return texture(landMap[0],(p-vec2(${f1(MAP.x)},${f1(MAP.z)}))*${f1(1/MAP.size)});}
`
const tint=`// Patches as large as a room and as a hand, for where one thing goes over into
// another.
float landWave(vec2 p){return .5*sin(p.x*.83+1.9*sin(p.y*.47))+.3*sin(p.y*1.31-1.1*sin(p.x*.71)+2.)+.2*sin(p.x*2.7+p.y*2.1+1.6*sin(p.y*1.7));}
// Straw where the slope is dry, brown green where it is damp, in slow patches.
vec3 landTint(float green,vec2 p){float w=landWave(p*.19),v=landWave(p.yx*.43+7.);return mix(vec3(.205,.172,.092),vec3(.083,.092,.043),clamp(green+.12*w,0.,1.))*(1.+.16*w+.10*v);}
`
C.color_pars_vertex+=`${season.vertex}
#if defined(DAY_SKIN)||defined(DAY_TURF)||defined(DAY_WATER)
varying vec3 landAt;
#endif
#if defined(DAY_SKIN)||defined(DAY_WATER)||defined(DAY_HILL)
attribute vec4 skin;varying vec4 landSkinAt;
#endif
#if defined(DAY_LEAF)||defined(DAY_GRASS)||defined(DAY_DRIFT)
uniform vec4 landWind,landFoot;
// Gusts are slow waves that run over the slope with the wind.
float landGust(vec2 p){vec2 q=p-landWind.zw*landWind.x*2.6;return .5+.3*sin(q.x*.31+1.3*sin(q.y*.17))+.2*sin(q.y*.53-q.x*.23+landWind.x*.4);}
#endif
#ifdef DAY_LEAF
attribute vec4 sway;
#endif
#if defined(DAY_GRASS)||defined(DAY_DRIFT)
${maps}uniform highp sampler2D landTall[1];
float landGround(vec2 p){return texture(landTall[0],(p-vec2(${f1(net.x)},${f1(net.z)}))*vec2(${f1(1/(net.nx*net.step))},${f1(1/(net.nz*net.step))})+vec2(${f1(.5/net.nx)},${f1(.5/net.nz)})).r+${f1(PLANE[0])}+${f1(PLANE[1])}*(p.y-20.);}
#endif
#ifdef DAY_GRASS
${tint}attribute vec4 spot,rect,kind,ring;varying vec4 landBlade;
#endif
#ifdef DAY_DRIFT
attribute vec4 spot,fall,rect;varying vec4 landBlade;
#endif
`
C.color_vertex+=`
#if defined(DAY_SKIN)||defined(DAY_WATER)||defined(DAY_HILL)
landSkinAt=skin;
#endif
`
C.begin_vertex+=`${season.raise}
#if defined(DAY_SKIN)||defined(DAY_TURF)||defined(DAY_WATER)
landAt=(modelMatrix*vec4(transformed,1.)).xyz;
#endif
#ifdef DAY_LEAF
// sway: how far this corner may go, its own beat, and for a tree far away how
// wide it stands to the side, because such a one always turns its face to us.
{
 float g=landGust(transformed.xz)*landWind.y,b=sway.x;
 transformed.xz+=landWind.zw*g*b*.35+vec2(sin(landWind.x*(1.7+sway.y)+sway.y*40.),cos(landWind.x*(1.3+sway.y)+sway.y*23.))*b*(.012+.09*g);
 transformed.y+=sin(landWind.x*(2.1+sway.y)+sway.y*61.)*b*(.006+.05*g);
 transformed.xz+=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+1e-5)*sway.z;
${season.leaves}}
#endif
`
C.beginnormal_vertex+=`${season.normal}
#ifdef DAY_GRASS
objectNormal=normalize(vec3((spot.z-.5)*.3,1.,(spot.w-.5)*.3-.25));
#endif
#ifdef DAY_DRIFT
objectNormal=vec3(0.,1.,0.);
#endif
`
C.begin_vertex+=`
#ifdef DAY_GRASS
// The meadow stands still and the walker goes through it, but there is only as
// much of it as one sees: a square round a point before the eyes. Whoever falls
// out on one side stands on the other one again, always at the same places.
// spot: place in the square, two dice. kind: width, height, what for (0 straw,
// 1 green, 2 dead stalks, 3 blades), how much it bends. ring: side of the
// square, how far before the eyes, and where it grows short and ends.
{
 vec2 ahead=-vec2(viewMatrix[0][2],viewMatrix[2][2]),g=cameraPosition.xz+ahead*ring.y;g=spot.xy+ring.x*floor((g-spot.xy)/ring.x+.5);
 float d=distance(g,cameraPosition.xz),r=fract(spot.z*7.31+spot.w*3.7),n=landWave(g*.45),pick=landWave(g*.23+20.);
 vec4 w=landCover(g);
 // Keep grass strictly outside both stone house footprints regardless of map filtering.
 float inF=step(-7.95,g.x)*step(g.x,-2.55)*step(-7.35,g.y)*step(g.y,-2.05);
 float inS=step(-.15,g.x)*step(g.x,4.65)*step(-9.15,g.y)*step(g.y,.15);
 float free=1.-smoothstep(.16,.5,w.r+(r-.5)*.12),h=kind.y*(.72+.5*spot.w)*(1.+.28*n);
 h*=mix(.42,1.,free)*step(w.r,.52)*(1.-smoothstep(.25,.75,w.g+(r-.5)*.5))*(1.-max(inF,inS));
 float seek=kind.z<.5?1.-smoothstep(.45,.75,w.b+(r-.5)*.3):kind.z<1.5?smoothstep(.2,.5,w.b+(r-.5)*.3):kind.z<2.5?step(.22,pick)*step(w.b,.62)*free:1.;
 h*=seek*(1.-smoothstep(ring.z,ring.w,d+(r-.5)*(ring.w-ring.z)));
 if(kind.z<2.5)h*=kind.z>1.5?smoothstep(.9,2.,d):smoothstep(.35,1.1,d);
${season.height} vec2 out_=abs(g-vec2(${f1(net.x+(net.nx-1)*net.step/2)},${f1(net.z+(net.nz-1)*net.step/2)}))-vec2(${f1((net.nx-1)*net.step/2)},${f1((net.nz-1)*net.step/2)});h*=1.-smoothstep(-7.,-1.,max(out_.x,out_.y));
 float wide=kind.x*(kind.z>2.5?1.:min(1.,h/max(kind.y,.01)*1.3)),t=spot.z*6.2832,c=cos(t),s=sin(t);
 vec3 q=vec3(position.x*wide,position.y*h,position.z*wide);q.xz=vec2(c*q.x+s*q.z,c*q.z-s*q.x);
 // Blades near by are real ones, as wide as a point of the picture at least.
 bool drop=kind.z>2.5&&uv.y>.5;vec3 flat_=vec3(c*normal.x+s*normal.z,0.,c*normal.z-s*normal.x)*(uv.x-.5);
 if(kind.z>2.5&&!drop)q+=flat_*max(.0052,d*.0014)*(1.05-position.y);
 float up=position.y*position.y,gust=landGust(g)*landWind.y;
 vec2 lean=(vec2(spot.z,r)-.5)*.5+vec2(0.,-.16)+landWind.zw*gust*1.1+vec2(sin(landWind.x*2.3+spot.w*40.),cos(landWind.x*1.9+spot.z*40.))*(.02+.10*gust);
 // The feet push it to the side, and it stays down for as long as they stand.
 vec2 to=g-landFoot.xz;
 // From above two crossed pictures would look like a cross. So the one that
 // shows its edge makes itself small and the other lies back.
 if(kind.z<2.5){float steep=smoothstep(.30,.85,(cameraPosition.y-landGround(g))/max(d,.1));vec2 off=(g-cameraPosition.xz)/max(d,.05);float face=abs(dot(off,vec2(c*normal.x+s*normal.z,c*normal.z-s*normal.x)));q*=mix(1.,smoothstep(.45,.78,face),steep);lean+=off*steep*.85;}
 float near=1.-smoothstep(.12,.6,length(to));lean+=to/max(length(to),.05)*near*1.5;
 q.xz+=lean*up*h*kind.w;q.y*=1.-.62*near;q.y-=dot(lean,lean)*up*h*.28*kind.w;
 if(drop){float size=max(.0040,d*.0013)*step(r,landFoot.w*.8);q+=flat_*size;q.y+=(uv.y-2.2)*size*.62;}
 transformed=vec3(g.x,landGround(g)-.025,g.y)+q;if(h<.02)transformed=vec3(0.,-300.,0.);
 landBlade=vec4(landTint(w.b,g)*w.a*(.74+.46*r),drop?5.:position.y+(kind.z>2.5?2.:0.));
 vMapUv=kind.z>2.5?rect.xy+rect.zw*.5:rect.xy+vec2(fract(spot.w*9.)>.5?uv.x:1.-uv.x,uv.y)*rect.zw;
}
#endif
#ifdef DAY_DRIFT
// Leaves that come down, lie for a while and are gone before one misses them.
// spot: under which place, two dice. fall: from how high, how many seconds from
// one to the next, how far around, how large. A size below nought is a drop.
{
 float T=landWind.x/fall.y+spot.w,u=fract(T),k=floor(T),air,s=abs(fall.w);
 vec2 o=vec2(fract(sin(k*12.9+spot.z*78.2)*43758.5),fract(sin(k*39.3+spot.z*11.1)*24634.6))-.5,g=spot.xy+o*fall.z;vec3 q;
 if(fall.w<0.){
  float a=u*fall.y;air=max(0.,fall.x-4.9*a*a);vec2 side=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+1e-5);
  float e=distance(vec3(g.x,cameraPosition.y,g.y),cameraPosition),wide=max(.0016,e*.0007);q=vec3(side.x*position.x*wide,position.z*(.012+.085*min(a,.8)),side.y*position.x*wide)*step(.001,air)*step(1.1,e)*step(spot.z,landFoot.w);
 }else{
  float down=min(u/.42,1.),a=T*31.+spot.z*40.;air=(1.-down)*fall.x;float fly=smoothstep(0.,.35,air);
  g+=landWind.zw*landWind.y*fall.x*down*.55+vec2(sin(a),cos(a*.8))*.22*fly;
  float t=spot.z*50.+a*.6*fly,e=fly*(1.1*sin(a*1.3));vec2 p=position.xz*s*smoothstep(1.,.97,u)*smoothstep(0.,.012,u);
  p=vec2(cos(t)*p.x+sin(t)*p.y,cos(t)*p.y-sin(t)*p.x);q=vec3(p.x*cos(e),p.x*sin(e)+.05*s*position.x*position.x*4.+.33*p.y*(1.-fly),p.y);
 }
 transformed=vec3(g.x,landGround(g)+.014+air,g.y)+q;
${season.drift} landBlade=vec4(1.,1.,1.,fall.w<0.?3.:1.);vMapUv=rect.xy+uv*rect.zw;
}
#endif
`
C.color_pars_fragment+=`${season.fragment}
#ifdef DAY_HILL
${tint}
#endif
#if defined(DAY_SKIN)||defined(DAY_TURF)||defined(DAY_WATER)||defined(DAY_HILL)
uniform mediump sampler2DArray landSkin[1];varying vec3 landAt;
const vec3 landGrey=vec3(.2126,.7152,.0722);
#endif
#if defined(DAY_SKIN)||defined(DAY_WATER)||defined(DAY_HILL)
varying vec4 landSkinAt;
#endif
#ifdef DAY_WATER
uniform vec4 landWind;
#endif
#if defined(DAY_GRASS)||defined(DAY_DRIFT)
varying vec4 landBlade;
#endif
#ifdef DAY_TURF
${tint}${maps}
vec3 landSq(vec2 p,float layer,mat2 g){return textureGrad(landSkin[0],vec3(p,layer),g[0],g[1]).rgb;}
// The same square twice, turned and moved, and a slow wave says which of them
// one sees. So no pattern comes back.
vec3 landTwo(vec2 p,float layer,float k,float s){
 vec2 a=p*s,b=mat2(.788,.616,-.616,.788)*p*s*.93+vec2(.37,.71);
 ${phone?'return textureGrad(landSkin[0],vec3(k>.5?a:b,layer),dFdx(a),dFdy(a)).rgb;':`
 vec3 c=vec3(0.);
 if(k>0.)c+=k*landSq(a,layer,mat2(dFdx(a),dFdy(a)));
 if(k<1.)c+=(1.-k)*landSq(b,layer,mat2(dFdx(b),dFdy(b)));
 return c;`}
}
#endif
#if defined(DAY_SKIN)||defined(DAY_TURF)||defined(DAY_WATER)
float landRise=0.,landWet=0.,landRough=0.;
#endif
`
C.color_fragment=`
#ifdef DAY_TURF
{
 // The colours of the corners say what grows beyond the edge of the map.
 vec2 p=landAt.xz,m=abs(p-vec2(${f1(MAP.x+MAP.size/2)},${f1(MAP.z+MAP.size/2)}))-${f1(MAP.size/2-5)};
 float in_=1.-smoothstep(0.,4.,max(m.x,m.y)),d=length(vViewPosition),far=smoothstep(5.,26.,d);
 vec4 w=mix(vec4(vColor.rgb,1.),landCover(p),in_);
 float n=landWave(p),k=smoothstep(-.12,.12,n);
 vec3 tint=landTint(w.b,p);
 vec3 a=landTwo(p,0.,k,${f1(1/WIDE[0])}),b=landTwo(p+3.1,1.,k,${f1(1/WIDE[1])});
 float la=dot(a,landGrey)/.185,lb=dot(b,landGrey)/.088;
 // Eight times as large it looks like tussocks, and that is what one sees of a
 // meadow from further away. It is read soft, or a single straw would lie
 // there eight times its size.
 float big=clamp(1.+1.5*(dot(textureLod(landSkin[0],vec3(mat2(.6,.8,-.8,.6)*p*.119,0.),4.3+.02*d).rgb,landGrey)/.185-1.),.4,1.7);
 // Single bright straws in the pictures are held back.
 {vec2 l=vec2(la,lb),o=max(l-1.,0.),x=(min(l,1.)+o/(1.+1.6*o))/max(l,.01);a*=x.x;la*=x.x;b*=x.y;lb*=x.y;}
 float g=clamp(w.b*1.5-.25+(big-1.)*.35+(lb-la)*.10,0.,1.);
 vec3 turf=mix(mix(a/.185*dot(tint,landGrey),tint*la,.55),mix(b/.088*dot(tint,landGrey),tint*lb,.5),g);
 turf*=mix(1.,big*big*.55+.42,.35+.5*far);
 if(landChange())turf=landMeadow(turf,g,landBank.x);
 // Where the last tufts end the ground takes on their light, a little at a time.
 turf*=mix(vec3(1.),vec3(1.50,1.42,1.30),smoothstep(16.,56.,d)*(1.-.55*g)*in_);
 float wet=0.;vec2 soft=vec2(0.);
 // Fallen leaves lie in the hollows first.
 if(w.g>.02){vec3 l=landTwo(p,3.,k,${f1(1/WIDE[3])});float ll=dot(l,landGrey)/.082,q=smoothstep(.0,.3,w.g*1.5-.35+(ll-1.)*.22-(la-1.)*.12+n*.10);turf=mix(turf,l*vec3(.90,1.03,1.),q);wet=.25*q;soft.x=q;}
 if(w.r>.02){
  vec3 e=landTwo(p,2.,k,${f1(1/WIDE[2])});float le=dot(e,landGrey)/.072,q=smoothstep(-.02,.26,w.r*1.7-.62+(1.-la)*.30+n*.07+landWave(p*3.3)*.13*(1.-far));
  // Water stands in the lowest places and fills them to one level.
  float pool=smoothstep(.62,.95,w.r+(1.-le)*.3+landWave(p*2.3)*.12-.10);
  e*=vec3(.88,1.,.93)*mix(1.,.62,pool);turf=mix(turf,e,q);wet=mix(wet,.35+.65*pool,q);soft.y=q*(1.-pool);soft.x*=1.-q;}
 // How high it stands is read from a picture four times coarser. Between two
 // points of the screen it must not leap, or a low sun makes it glitter.
 {float layer=soft.y>.5?2.:soft.x>.5?3.:g>.5?1.:0.,sure=abs(2.*(soft.y>.5?soft.y:soft.x>.5?soft.x:g)-1.),s=layer>2.5?${f1(1/WIDE[3])}:layer>1.5?1.:layer>.5?${f1(1/WIDE[1])}:${f1(1/WIDE[0])};
 vec2 at=layer>.5&&layer<1.5?p+3.1:p;at=k>.5?at*s:mat2(.788,.616,-.616,.788)*at*s*.93+vec2(.37,.71);landRise=dot(textureGrad(landSkin[0],vec3(at,layer),dFdx(at)*4.,dFdy(at)*4.).rgb,landGrey)/(layer>2.5?.082:layer>1.5?.072:layer>.5?.088:.185)*sure*abs(2.*k-1.)*(1.-far)*(1.-.7*smoothstep(2.,.6,d))*.010;}
 // Between the tufts it lies in their shade.
 diffuseColor.rgb=turf*w.a*mix(1.,.90,(1.-smoothstep(3.,16.,d))*(1.-max(soft.x,soft.y)));landWet=wet;
${turf}}
#else
#ifdef DAY_SKIN
{
 // skin: the place in the square, which square, and how mossy. Below nought it
 // is how black and cracked the foot of a birch is.
 vec3 a=texture(landSkin[0],vec3(landSkinAt.xy,floor(landSkinAt.z+.5))).rgb;float l=dot(a,landGrey),up=(vec4(normalize(vNormal),0.)*viewMatrix).y;
 if(landSkinAt.w<0.){vec3 c=texture(landSkin[0],vec3(landSkinAt.xy*vec2(1.,.7),7.)).rgb*.55;a=mix(a,c,smoothstep(.3,.62,-landSkinAt.w+(.4-l)*.35));}
 else if(landSkinAt.w>0.){vec3 c=texture(landSkin[0],vec3(landAt.xz*1.7+landAt.y*.6,1.)).rgb;float s=smoothstep(.36,.72,landSkinAt.w*(.62+.55*up)+(dot(c,landGrey)-.088)*1.2+(.14-l)*.8);a=mix(a,c*vec3(.86,1.0,.46),s);}
 landRise=dot(a,landGrey)*.05;landWet=.22+.5*max(up,0.)*(1.-clamp(landSkinAt.w,0.,1.));
 diffuseColor.rgb=a*vColor.rgb;
${stoneWeather}}
#else
#ifdef DAY_HILL
{
 // Woods in belts up to a height that is never the same, in the lower half with
 // beeches between the larches. Then brown pasture, screes that run down in
 // streaks, and new snow that lies longest where it is flat.
 vec2 p=landSkinAt.xy;float far=landSkinAt.w,high=landSkinAt.z,n=landWave(p*.041),m=landWave(p*vec2(.12,.075)+5.),s=landWave(vec2(p.x*.23+.09*p.y+2.*landWave(p*.021),p.y*.055))*(.45+.8*landWave(p*vec2(.027,.05)+9.)),q=1./(20.+.10*far);
 vec3 a=texture(landSkin[0],vec3(p.x*q,-p.y*q,8.)).rgb,b=texture(landSkin[0],vec3(p.x*q*.71+.37,-p.y*q*.71+.2,8.)).rgb,w=mix(a,b,smoothstep(-.2,.2,landWave(p*.09+3.)));
 float l=dot(w,landGrey);
 w=mix(w,l*vec3(1.75,.86,.36),.45*(1.-smoothstep(.05,.34,high+.1*m)));w*=mix(vec3(1.),vec3(1.1,1.02,.72),smoothstep(.2,.5,high));
 vec3 open_=mix(vec3(.150,.122,.062),vec3(.112,.104,.058),.5+.5*m)*(1.+.18*landWave(p*.6)),scree=vec3(.150,.152,.158)*(1.+.35*s+.12*landWave(p*.9));
 open_=mix(open_,scree,smoothstep(.0,.35,s*.8+(high-.62)*1.3));
 float tree=smoothstep(-.06,.10,.52-high+.17*n+.09*m-.10*s+(l-.085)*1.2)*smoothstep(-.62,-.42,n+.5*m+.2*s+(l-.085)*2.);
 vec3 c=mix(open_,w,tree);
 // The first snow is thin. Rock and dead grass look through where it is steep,
 // and further up less and less of them.
 float rock=landWave(vec2(p.x*.55+1.4*landWave(p*.13),p.y*.17))*.6+landWave(p*vec2(1.3,.5))*.4,snow=smoothstep(.0,.34,high-1.02+.13*n+.10*s)*(1.-.75*smoothstep(-.05,.42,rock-max(0.,high-1.15)*.9));c=mix(c,vec3(.47,.50,.55)*(1.-.45*tree),snow*(1.-.55*tree));
${hillside} diffuseColor.rgb=c*vColor.rgb;
}
#else
#ifdef DAY_WATER
// Clear and shallow: one sees what it stands on, wet and a little brown.
diffuseColor.rgb=texture(landSkin[0],vec3(landAt.xz*1.1,landSkinAt.z)).rgb*vec3(.44,.43,.36);landWet=2.;
#else
${C.color_fragment}
#endif
#endif
#endif
#endif
#ifdef DAY_GRASS
{
 float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),h=landBlade.w;
 {float x=1./(1.+1.2*max(l-.22,0.));diffuseColor.rgb*=x;l*=x;}
 if(h>1.5)diffuseColor.rgb=h>4.?vec3(.62,.64,.66):landBlade.rgb*mix(.42,1.28,h-2.);
 else{
  // The photograph already has shade among the roots. Let the local
  // sward show through there, leaving the silver ends in their own colour.
  float rise=clamp(h*1.25,0.,1.);
  vec3 straw=mix(diffuseColor.rgb*.64,landBlade.rgb*l*4.4,.55);
  diffuseColor.rgb=mix(landBlade.rgb*.52,straw*mix(.62,1.10,rise),.32+.68*rise);
 }
}
#endif
${crown}#ifdef DAY_DRIFT
diffuseColor.rgb*=.80;if(landBlade.w>2.){diffuseColor=vec4(vec3(.52),1.);}
#endif
#if defined(DAY_LEAF)||defined(DAY_GRASS)
// A small picture of a twig has lost its fine parts. It gets them back, or a
// crown would grow thin with the distance.
{vec2 q=vMapUv*${f1(SHEET)};float lod=.5*log2(max(1.,max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));diffuseColor.a=min(1.,diffuseColor.a*(1.+.28*lod));}
#endif
`
C.roughnessmap_fragment+=`
#if defined(DAY_SKIN)||defined(DAY_TURF)
roughnessFactor=mix(roughnessFactor,.4,clamp(landWet*.8,0.,1.));
if(landChange()){
 float sheen=max(landWeather.y,landWeather.z*.64)*landWet;
 roughnessFactor=mix(max(.26,roughnessFactor-.23*sheen),.89,landRough);
}
#endif
#ifdef DAY_WATER
roughnessFactor=.06;
#endif
`
C.normal_fragment_maps+=`
#if defined(DAY_LEAF)||defined(DAY_GRASS)||defined(DAY_DRIFT)
// A leaf has no front and no back: the crown it hangs in says where it looks.
normal=normalize(vNormal);
#endif
#if defined(DAY_SKIN)||defined(DAY_TURF)
{
 vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
 vec2 h=vec2(dFdx(landRise),dFdy(landRise));float fine=1.-smoothstep(.002,.02,length(px)+length(py));
 vec3 g=sign(det)*(h.x*r1+h.y*r2)*fine;float lim=abs(det)*1.1/max(length(g),1e-9);
 normal=normalize(abs(det)*normal-g*min(1.,lim));
}
#endif
#ifdef DAY_WATER
{
 // Drops make rings. Each square of water gets one now and then.
 vec2 p=landAt.xz,s=vec2(0.);float t=landWind.x,run=landSkinAt.w;
 if(run>0.){vec2 q=vec2(landSkinAt.x*9.,landSkinAt.y*3.4-t*run);s+=vec2(cos(q.x+1.7*sin(q.y)),cos(q.y*1.3+1.9*sin(q.x*.7)))*.17+vec2(cos(q.x*2.3-q.y*2.),sin(q.y*3.1+q.x))*.08;}
 for(int i=0;i<2;i++){vec2 c=p*(2.3+float(i))+float(i)*3.7,b=floor(c);float r=fract(sin(dot(b,vec2(127.1,311.7)))*43758.5),u=fract(t*(.21+.13*r)+r*7.);vec2 o=fract(c)-.5-.25*(vec2(fract(r*17.),fract(r*31.))-.5);float l=length(o),w=l-u*.5;s+=o/max(l,.02)*sin(w*62.)*exp(-w*w*260.)*(1.-u)*step(.35,r)*.22;}
 vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),e=(viewMatrix*vec4(s.x,0.,s.y,0.)).xyz;normal=normalize(up+e);
}
#endif
`
C.lights_fragment_end+=`
#if (defined(DAY_SKIN)||defined(DAY_TURF)||defined(DAY_WATER))&&defined(DAY_LIGHTS)&&NUM_HEMI_LIGHTS>0
// The sky in what is wet. There is no picture of the surroundings, but the sky
// over fog is all one brightness, and below the horizon it is dark.
if(landWet>0.){
 vec3 r=reflect(-geometryViewDir,normal);float up=(vec4(r,0.)*viewMatrix).y,f=.02+.98*pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),5.);
 reflectedLight.indirectSpecular+=mix(dayAir[0].groundColor*.35,dayAir[0].skyColor,smoothstep(-.12,.35,up))*.318*min(f*min(landWet,1.)*(landWet>1.?2.1:.75),1.);
}
#endif
#if defined(DAY_LEAF)||defined(DAY_GRASS)
// The sun comes through a leaf from behind.
#if NUM_DIR_LIGHTS>0
{float b=max(0.,dot(-normal,directionalLights[0].direction));reflectedLight.directDiffuse+=directionalLights[0].color*b*.55*BRDF_Lambert(material.diffuseColor*vec3(1.1,1.,.6));}
#endif
#endif
`

// ── Materials ────────────────────────────────────────────────────────
const stuff=(define,o={})=>Object.assign(new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,...o}),{defines:{STANDARD:'',[define]:''}})
// One of each, made when the first one asks and given back by whoever made the
// land. `cards` are cut out, and their edges are smoothed with the picture.
export function skins(){
 fetchPictures()
 const ground=groundCover()
 const cut={map:sheet,alphaTest:.42,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true},all={
  turf:stuff('DAY_TURF',{vertexColors:true}),skin:stuff('DAY_SKIN',{vertexColors:true}),water:stuff('DAY_WATER'),hill:stuff('DAY_HILL',{vertexColors:true,side:T.DoubleSide}),
  leaf:stuff('DAY_LEAF',cut),grass:stuff('DAY_GRASS',{...cut,vertexColors:false}),drift:stuff('DAY_DRIFT',{...cut,vertexColors:false})}
 all.turf.defaultAttributeValues={bank:[0,0],landSlope:[0,0,0]}
 return {...all,weather:ground.weather,prepare:ground.prepare,dispose(){ground.dispose();for(const m of Object.values(all))m.dispose();squares.dispose();sheet.dispose();map.dispose();tall.dispose()}}
}

// ── Shapes ───────────────────────────────────────────────────────────
// Numbers in a row that grows, one for each thing a corner has.
export function heap(sizes){
 const rows={},all=Object.entries(sizes);let n=0,cap=1024
 for(const k in sizes)rows[k]=new Float32Array(cap*sizes[k])
 return {
  get count(){return n},
  // The values in the order of `sizes`, all in one list.
  add(...v){
   if(n===cap){cap*=2;for(const k in sizes){const b=new Float32Array(cap*sizes[k]);b.set(rows[k]);rows[k]=b}}
   let i=0;for(let e=0;e<all.length;e++){const s=all[e][1],r=rows[all[e][0]],o=n*s;for(let j=0;j<s;j++)r[o+j]=v[i++]}n++
  },
  set(k,i,v){rows[k].set(v,i*sizes[k])},rows,
  done(index){const g=new T.BufferGeometry();for(const k in sizes)g.setAttribute(k,new T.BufferAttribute(rows[k].slice(0,n*sizes[k]),sizes[k]));if(index)g.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(index):new Uint16Array(index),1));return g}
 }
}
export const SKIN={position:3,normal:3,color:3,skin:4},CARD={position:3,normal:3,color:3,uv:2,sway:4}
// The four corners of a plant in its picture.
export const place=([x,y,w,h])=>[x/SHEET,y/SHEET,(x+w)/SHEET,(y+h)/SHEET]
const norm=(a)=>{const l=hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

// A round thing along a line of points: a trunk, a bough, a wire. look(i,t)
// gives [tone r,g,b, moss] for each ring. The square goes round it a whole
// number of times.
// grain: how many times finer round it, and along it. Split wood has long lines.
export function tube(put,line,radii,sides,layer,look,index,grain=[1,1]){
 const n=line.length,wide=WIDE[layer],turns=max(1,Math.round(2*PI*radii[0]/wide*grain[0]))
 let side=null,long=0;const first=put.count
 for(let i=0;i<n;i++){
  const a=line[max(0,i-1)],b=line[min(n-1,i+1)],d=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]])
  if(!side)side=norm(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0]));else{const k=side[0]*d[0]+side[1]*d[1]+side[2]*d[2];side=norm([side[0]-k*d[0],side[1]-k*d[1],side[2]-k*d[2]])}
  const up=cross(d,side),r=radii[i],[tr,tg,tb,m]=look(i,i/(n-1));if(i)long+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1],line[i][2]-line[i-1][2])
  for(let s=0;s<=sides;s++){const t=s/sides*2*PI,c=cos(t),e=sin(t),q=[c*side[0]+e*up[0],c*side[1]+e*up[1],c*side[2]+e*up[2]];put.add(line[i][0]+q[0]*r,line[i][1]+q[1]*r,line[i][2]+q[2]*r,q[0],q[1],q[2],tr,tg,tb,s/sides*turns,long/wide*grain[1],layer,m)}
 }
 for(let i=1;i<n;i++)for(let s=0;s<sides;s++){const a=first+(i-1)*(sides+1)+s,b=a+1,c=a+sides+1,d=c+1;index.push(a,b,c,b,d,c)}
}
// A stone: what is left of a lump when it has been split along many planes.
// Schist splits flat, so it is wide and low, with its layers lying in it.
const BALL=[1,2,3,8].map(d=>{const g=new T.IcosahedronGeometry(1,d),p=g.attributes.position,out=[];for(let i=0;i<p.count;i++)out.push([p.getX(i),p.getY(i),p.getZ(i)]);g.dispose()
 // Corners that lie on each other are worked out once.
 const names=new Map(),same=[],one=[];for(const v of out){const id=v.map(e=>e.toFixed(3)).join();let k=names.get(id);if(k===undefined){k=one.length;names.set(id,k);one.push(v)}same.push(k)}
 return {one,same}})
export function stone(put,index,at,[a,b,c],r,{turn=r()*6.3,tilt=[0,0],fine=1,tone=1,moss=0,flat=.55,layer=LAYER.schist,cut=0,dish=null}={}){
 const planes=[[0,1,0,flat+.25*r()],[0,-1,0,.7]]
 // One for a wall is nearly a block, with a corner knocked off here and there.
 if(cut)for(let i=0;i<5;i++){const t=i<4?i*PI/2+(r()-.5)*.3:r()*6.3,e=(r()-.5)*.22,l=hypot(1,e);planes.push([cos(t)/l,e/l,sin(t)/l,i<4?.80+.14*r():1.0+.12*r()])}
 else for(let i=0;i<9;i++){const t=(i+r()*.8)/9*2*PI,e=(r()-.5)*.7,l=hypot(1,e);planes.push([cos(t)/l,e/l,sin(t)/l,.72+.26*r()])}
 if(!cut)for(let i=0;i<4;i++){const t=r()*6.3,e=.5+.6*r(),l=hypot(1,e);planes.push([cos(t)/l,e/l,sin(t)/l,.7+.22*r()])}
 const round_=cut||14,ct=cos(turn),st=sin(turn),wide=WIDE[layer],off=[r()*9,r()*9],{one,same}=BALL[fine],spin=p=>{const x=ct*p[0]+st*p[2],z=ct*p[2]-st*p[0];return [x,p[1]+x*tilt[0]+z*tilt[1],z]}
 const round=one.map(v=>{
  // The edges are a little rounded, as after some hundred winters.
  let s=0;for(const p of planes){const k=(v[0]*p[0]+v[1]*p[1]+v[2]*p[2])/p[3];if(k>.55)s+=k**round_}
  const l=s**(-1/round_)*(1+.025*sin(v[0]*17+off[0])*sin(v[2]*19+off[1]));return [v[0]*l*a,v[1]*l*b,v[2]*l*c]
 })
 // A hollow that the rain has worn, with a crooked rim, and dark where it is wet.
 const sunk=v=>{if(!dish||v[1]<=0)return 0;const t=Math.atan2(v[2],v[0]),e=hypot(v[0]/dish[0],v[2]/dish[1])*(1+.13*sin(2*t+off[0])+.10*sin(3*t+off[1])+.05*sin(7*t));return max(0,1-e*e)},wet=new Map()
 if(dish)for(const v of round){const k=sunk(v);v[1]-=dish[2]*min(1,k*1.7);wet.set(v,1-.42*min(1,k*4))}
 const pts=same.map(k=>round[k])
 for(let i=0;i<pts.length;i+=3){
  const [p,q,s]=[pts[i],pts[i+1],pts[i+2]],m=norm(cross([q[0]-p[0],q[1]-p[1],q[2]-p[2]],[s[0]-p[0],s[1]-p[1],s[2]-p[2]])),ax=abs(m[1])>.6?1:abs(m[0])>abs(m[2])?0:2
  for(const v of [p,q,s]){
   const soft=norm([m[0]*.75+v[0]/a*.25,m[1]*.75+v[1]/b*.25,m[2]*.75+v[2]/c*.25]),w=spin(v),n=norm(spin(soft)),u=ax===1?[v[0],v[2]]:ax===0?[v[2],v[1]*1.6]:[v[0],v[1]*1.6],low=(.62+.38*min(1,max(0,(v[1]/b+.7)/1.1)))*(wet.get(v)??1)
   index.push(put.count);put.add(at[0]+w[0],at[1]+w[1],at[2]+w[2],n[0],n[1],n[2],tone*low,tone*low,tone*low,u[0]/wide+off[0],u[1]/wide+off[1],layer,moss)
  }
 }
 // How high its upper side lies.
 return at[1]+planes[0][3]*b
}
// A long flat thing cut out of the picture of plants, that bends: a frond, a
// twig, a stalk. It starts at `at`, goes along `dir` and hangs down by `drop`
// of its length. `side` says which way it is wide.
export function blade(put,index,at,dir,side,[long,wide],rect,{drop=0,parts=2,tone=[1,1,1],look=null,sway=0,beat=0,turned=false}={}){
 const d=norm(dir),s=norm(side),first=put.count,[u0,v0,u1,v1]=place(rect),mid=(u0+u1)/2,half=(u1-u0)/2,sh=long/((rect[3]))*rect[2]/2,w=wide||sh;let n=look
 if(!n){n=norm(cross(s,d));if(n[1]<0)n=[-n[0],-n[1],-n[2]];n=norm([n[0]*.5,n[1]*.5+.6,n[2]*.5])}
 for(let i=0;i<=parts;i++){
  const t=i/parts,h=t*long,fall=drop*long*t*t,p=[at[0]+d[0]*h*(1-.25*drop*t),at[1]+d[1]*h-fall,at[2]+d[2]*h*(1-.25*drop*t)],v=turned?v0+(v1-v0)*t:v1+(v0-v1)*t
  for(const e of [-1,1])put.add(p[0]+s[0]*w*e,p[1]+s[1]*w*e,p[2]+s[2]*w*e,n[0],n[1],n[2],tone[0],tone[1],tone[2],mid+half*e,v,sway*t*t,beat,0,0)
 }
 for(let i=0;i<parts;i++){const a=first+2*i;index.push(a,a+1,a+2,a+1,a+3,a+2)}
}
