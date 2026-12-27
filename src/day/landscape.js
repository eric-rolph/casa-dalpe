import * as T from 'three'
import {CLEAR,air,make as weather} from './air.js'
import {cuts,ground,lean,limits} from '../site.js'
import {brook,spots} from '../places.js'
import {breeze,dice,foot,heap,LAYER,phone,SKIN,skins,stone,WIDE} from './skins.js'
import {BASIN,cover,make as meadow,step,toWay} from './meadow.js'
import {make as trees} from './trees.js'
import {make as valley} from './valley.js'
import {make as voices} from './place-sound.js'
import {houses} from './houses.js'
import {snowpack} from './snowpack.js'
import {precipitation} from './rain.js'

// The slope with the two cabins cut into it, and everything that belongs to the
// land: what grows on it, the wood, the valley, the air and its sounds. Each of
// these has a file of its own, and this one puts them together.
export {ground,air,CLEAR}
export {pastureAt,turfAt,snowAt,lying,BEARS} from './snowpack.js'

const {abs,cos,exp,hypot,max,min,PI,round,sin}=Math
const has=(b,x,z)=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]

// ── The ground ───────────────────────────────────────────────────────
// One net for everything, so that no piece gapes beside another. Its lines lie
// close together where the slope bends round the houses, wider on the meadow,
// and far apart where nobody goes. The edges of the cuts are lines as well.
const FAR=150,DEEP=-92
const graded=(list,edges)=>{
 const at=[];for(const [a,b,step] of list)for(let i=0,n=round((b-a)/step);i<n;i++)at.push(a+(b-a)*i/n);at.push(list.at(-1)[1])
 const free=at.filter(v=>!edges.some(e=>abs(e-v)<.09)||v===limits.x[0]||v===limits.x[1]||v===limits.z[0]||v===limits.z[1])
 return [...free,...new Set(edges)].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-6)
}
// Below the last row of the table the slope runs down into the gorge and ends.
const land=(x,z)=>{const y=ground(x,z);return y>DEEP+12?y:DEEP+12*exp((y-DEEP-12)/12)}
// The colour of a corner says what grows there: bare earth, fallen leaves, how
// green. Near by a finer map takes its place.
export function terrain(){
 const holes=cuts(),ex=holes.flatMap(h=>[h.box[0],h.box[2]]),ez=holes.flatMap(h=>[h.box[1],h.box[3]]),{x:[x0,x1],z:[z0,z1]}=limits
 const xs=graded([[-FAR,-90,15],[-90,x0,8],[x0,-20,1],[-20,12,.5],[12,30,.75],[30,x1,1.4],[x1,90,8],[90,FAR+40,20]],ex)
 const zs=graded([[-FAR,-74,12],[-74,z0,4],[z0,-16,1],[-16,12,.5],[12,52,.75],[52,z1,1.25],[z1,102,8],[102,FAR+10,16]],ez)
 const n=xs.length,faces=new Uint8Array(n*zs.length),at=new Float32Array(3*n*zs.length),up=new Float32Array(at.length),color=new Float32Array(at.length),near=[],far=[],v=[0,1,0],c=[0,0,0,1];let k=0
 for(const z of zs)for(const x of xs){
  const inner=x>=x0&&x<=x1&&z>=z0&&z<=z1;at[k]=x;at[k+1]=inner?ground(x,z):land(x,z);at[k+2]=z
  lean(x,z,v);up.set(v,k);cover(x,z,c);color[k]=c[0];color[k+1]=c[1];color[k+2]=c[2];k+=3
 }
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<n-1;i++){
  const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;if(holes.some(h=>has(h.box,x,z)))continue
  const a=j*n+i,b=a+1,c=a+n,d=c+1,flip=abs(at[3*a+1]-at[3*d+1])<abs(at[3*b+1]-at[3*c+1])
  faces[a]=flip?2:1
  ;(x>x0&&x<x1&&z>z0&&z<z1?near:far).push(...flip?[a,c,d,a,d,b]:[a,c,b,b,c,d])
 }
 // Where the cut goes through half a wall, earth stands beside the doorway.
 const wall=heap(SKIN),index=[],lines=[xs,zs],W=WIDE[LAYER.earth]
 for(const h of holes)for(const [axis,side] of [[0,0],[0,1],[1,0],[1,1]]){
  const e=h.box[axis?1+2*side:2*side],from=h.box[axis?0:1],to=h.box[axis?2:3],row=lines[1-axis?1:0].filter(v=>v>=from&&v<=to)
  for(let i=1;i<row.length;i++){
   const p=[row[i-1],row[i]].map(u=>axis?[u,e]:[e,u]),m=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2],out=.01*(side?1:-1),q=axis?[m[0],m[1]+out]:[m[0]+out,m[1]]
   if(holes.some(o=>has(o.box,...q)))continue
   const y=p.map(([a,b])=>ground(a,b)),low=h.y-.2;if(max(...y)<low+.01)continue
   const n=axis?[0,0,side?-1:1]:[side?-1:1,0,0],pts=[[p[0][0],y[0],p[0][1]],[p[1][0],y[1],p[1][1]],[p[1][0],min(low,y[1]),p[1][1]],[p[0][0],min(low,y[0]),p[0][1]]],a=wall.count
   for(const q of pts)wall.add(...q,...n,1,1,1,(axis?q[0]:q[2])/W,q[1]/W,LAYER.earth,.1)
   const u=pts[1].map((v,i)=>v-pts[0][i]),w=pts[2].map((v,i)=>v-pts[0][i]),look=(u[1]*w[2]-u[2]*w[1])*n[0]+(u[0]*w[1]-u[1]*w[0])*n[2];index.push(...look>0?[a,a+1,a+2,a,a+2,a+3]:[a,a+2,a+1,a,a+3,a+2])
  }
 }
 // Two draws for shadow distance, one set of terrain attributes. Keep
 // the axes and diagonal choices with the same data the hands will file.
 const position=new T.BufferAttribute(at,3),normal=new T.BufferAttribute(up,3),tint=new T.BufferAttribute(color,3)
 const bank=new T.BufferAttribute(new Float32Array(faces.length*2),2)
 function net(list){
  const g=new T.BufferGeometry()
  g.setAttribute('position',position);g.setAttribute('normal',normal)
  g.setAttribute('color',tint);g.setAttribute('bank',bank)
  g.setIndex(new T.BufferAttribute(new Uint32Array(list),1))
  return g
 }
 return {near:net(near),far:net(far),wall,index,
  pack:(plan,solids)=>snowpack({xs,zs,faces,at,up,color,bank},plan,solids,toWay)}
}

// ── Water ────────────────────────────────────────────────────────────
// skin: across and along in metres, and how fast it runs.
const [[bx,bz0],[,bz1]]=brook,half=z=>.27+.07*sin(z*1.9)+.05*sin(z*4.3),mid=z=>bx+.22*sin(z*.7)+.1*sin(z*1.9)
function brookBand(){
 // The brook lies a finger above the bed that the slope keeps for it.
 const put=heap(SKIN),ix=[],n=92;for(let i=0;i<=n;i++){const z=bz0+(bz1-bz0)*i/n;for(const s of [-1,1]){const x=mid(z)+s*half(z);put.add(x,ground(x,z)+.03,z,0,1,0,1,1,1,s*half(z),i*.5,LAYER.earth,1.5)}if(i){const a=2*i-2;ix.push(a,a+1,a+3,a,a+3,a+2)}}
 return put.done(ix)
}
// Rain that stands in the wheel tracks and in the hollow of a slab. A track is
// almost level, so its water lies along it.
// Each slab: where it lies, how large it is, and its hollow.
const hollows=[[10.9,-.1,.02,[.42,.075,.3],.5,[.23,.15,.026]],[BASIN,.03,.035,[.40,.085,.29],-.35,[.24,.155,.032]]].map(([s,by,up,size,turn,dish])=>{const [x,z,u,v]=step(s),px=x-v*by,pz=z+u*by;return {x:px,z:pz,y:ground(px,pz)+up,size,turn,dish}})
function puddles(levels){
 const put=heap(SKIN),ix=[],r=dice(12)
 const pool=(x,z,a,b,turn,y,bed=LAYER.earth)=>{const n=26,first=put.count,c=cos(turn),s=sin(turn),w=r()*6;const add=(u,v)=>{const px=x+c*u-s*v,pz=z+s*u+c*v;put.add(px,y??ground(px,pz)+.007,pz,0,1,0,1,1,1,0,0,bed,0)};add(0,0);for(let i=0;i<=n;i++){const t=i/n*2*PI,q=1+.16*sin(2*t+w)+.12*sin(3*t+2*w)+.07*sin(5*t);add(a*q*cos(t),b*q*sin(t));if(i)ix.push(first,first+i+1,first+i)}}
 for(const [s,side,a,b] of [[2.2,-.68,.62,.17],[4.4,.7,.85,.2],[5.9,-.7,.4,.15],[7.5,.66,.55,.16],[7.9,-.66,.38,.14]]){const [x,z,u,v]=step(s);pool(x-v*side,z+u*side,a,b,Math.atan2(v,u))}
 // The water ends where the stone rises out of it.
 hollows.forEach((h,i)=>pool(h.x,h.z,h.dish[0]*1.14,h.dish[1]*1.14,-h.turn,levels[i]-.012,LAYER.schist))
 return put.done(ix)
}

export function make(game,plan){
 const {scene,solids,camera}=game,skin=skins(),own=[],body=(name,geometry,material,surface,cast=false)=>{
  const o=game.name(name,new T.Mesh(geometry,material))
  if(material===skin.turf)skin.prepare(o)
  o.userData.solid=!!surface;if(surface)o.userData.surface=surface;o.castShadow=cast;o.receiveShadow=true;scene.add(o);own.push(o);return o
 }
 const sky=weather(game,breeze),{near,far,wall,index,pack}=terrain()
 body('Grey ground',near,skin.turf,'turf',true);body('Ground beyond',far,skin.turf,'turf')
 if(wall.count)body('Cut earth',wall.done(index),skin.skin,'gravel')
 body('Brook',brookBand(),skin.water,'water');
 {const put=heap(SKIN),ix=[],r=dice(29)
  for(let i=0;i<(phone?70:150);i++){const z=bz0+(bz1-bz0)*r(),s=(r()<.5?-1:1)*(half(z)*(.75+.7*r())),a=.06+.17*r()*r(),x=mid(z)+s;stone(put,ix,[x,ground(x,z)+.02,z],[a,a*.6,a*.8],r,{fine:a>.13?1:0,moss:.15+.6*r(),tone:.62+.3*r()})}
  // Two steps lie level, and the rain has stood in them for a long time.
  const levels=hollows.map((h,i)=>stone(put,ix,[h.x,h.y,h.z],h.size,dice(4+i*3),{turn:h.turn,fine:3,flat:.72,tone:.9,moss:.14,dish:h.dish}))
  body('Puddle leaves',puddles(levels),skin.water)
  body('Brook stones',put.done(ix),skin.skin,null,true)}
 const parts=[meadow(game,skin),trees(game,skin),valley(game,skin,sky.state),voices(game,sky.state)]
 // Trees and the old gate have registered their footprints by now.
 const snow=pack(plan,solids)
 const rain=precipitation(game,phone)
 const partsOfLand=[...own,...parts.flatMap(p=>p.own||[])],home=houses(game,plan)
 function tick(dt=0){
  const front=game.weather?.()
  if(skin.weather(front))game.shadow?.ask()
  sky.tick(dt);rain.tick(dt,front);foot[0]=camera.position.x;foot[1]=camera.position.y;foot[2]=camera.position.z;foot[3]=min(1,sky.state.thick*1.4)
  for(const p of parts)p.tick?.(dt)
  home.tick()
 }
 tick()
 return {
  tick,outside:partsOfLand,
  refresh(deed,plan){snow.refresh(plan);home.refresh(deed,plan)},
  dispose(){
   rain.dispose();snow.dispose();home.dispose();const all=partsOfLand;for(let i=solids.length;i--;)if(all.includes(solids[i][5]))solids.splice(i,1)
   for(const p of parts)p.dispose();sky.dispose()
   for(const o of own){if(game.find(o.name)===o)game.name(o.name,null);o.removeFromParent();o.geometry.dispose()}skin.dispose()
  }
 }
}
