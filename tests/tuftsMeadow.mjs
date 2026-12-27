// CPU only. Run once normally and once with the argument phone.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'

globalThis.casaPhone=process.argv.includes('phone')
const {make,step,toWay,way,LONG,cover,read,bare,moles,GATE}=await import('../src/day/meadow.js')
const {phone,shared}=await import('../src/day/skins.js')
const {ground}=await import('../src/site.js')
const {spots}=await import('../src/places.js')
const {abs,min,max,hypot,sin,cos,round,floor}=Math,{smoothstep}=T.MathUtils
const average=a=>a.reduce((s,x)=>s+x,0)/a.length
const quantile=(a,p)=>[...a].sort((x,y)=>x-y)[floor(p*(a.length-1))]
const frac=n=>n-floor(n)
const mode=phone?'phone':'desktop'
assert.equal(phone,globalThis.casaPhone)

// Pin to whole-journey bdf2069. The first digest takes all indices, all
// geometry except the reshaped cards, their seeds and LODs, walk samples,
// molehills and every blocker. It also includes the fog drop vertices.
const fixed=phone?'04338c74bdaf954dce9628b0e508f8f323e94853c5b8034e91a3fb2f53ad5eb1':
 '2db09f8e845eb189f833b19f5e7b3d583882b59446d79d596cc789e8de5094c8'
function build(){
 const scene=new T.Scene(),names=new Map(),blocks=[],mat=new T.MeshBasicMaterial()
 const stub={scene,find:n=>names.get(n),name(n,o){if(o){o.name=n;names.set(n,o)}else names.delete(n);return o},
  block(x,z,X,Z,clear,o,y,Y){blocks.push([x,z,X,Z,clear,o.name,y,Y])}}
 const part=make(stub,{skin:mat,grass:mat,leaf:mat})
 assert.deepEqual([...names.keys()],['Tufts of grass leaves','Blades of grass leaves','Meadow stones','Old gate','Stalks and fern leaves'])
 const stable=createHash('sha256'),all=createHash('sha256'),triangles=[]
 let disposed=0
 for(const o of part.own){
  const {geometry:g}=o
  g.addEventListener('dispose',()=>disposed++)
  const {attributes:a,index,instanceCount=1}=g
  triangles.push(index.count/3*instanceCount)
  for(const n of index.array)assert.ok(n<a.position.count)
  stable.update(index.array);all.update(index.array)
  for(const [name,v] of Object.entries(a)){
   if(o!==part.own[0]||name==='spot'||name==='ring')stable.update(v.array)
   assert.ok(v.array.every(Number.isFinite),o.name+' '+name)
   all.update(v.array)
  }
 }
 assert.equal(blocks.length,19)
 assert.deepEqual(triangles,phone?[29600,23800,88000,29140,4616]:[99200,117300,110920,56440,8164])
 assert.equal(stable.update(JSON.stringify([way,moles,blocks])).digest('hex'),fixed)
 const digest=all.update(shared.landMap.value[0].image.data).digest('hex')
 const cards=part.own[0].geometry
 assert.equal(cards.instanceCount,phone?3700:12400)
 assert.equal(scene.children.length,5)
 return {cards,digest,dispose(){
  part.dispose();mat.dispose()
  assert.deepEqual([scene.children.length,names.size,disposed],[0,0,5])
 }}
}

function surfaces(){
 const ruts=[],median=[],centre=[],shoulder=[],open=[]
 for(let s=1.5;s<LONG-16;s+=.16){
  const [x,z,u,v]=step(s),earth=e=>read(x-v*e,z+u*e,0)
  if(s<8.9){ruts.push(earth(.69),earth(-.69));median.push(earth(0))}
  if(s<13.7)continue
  centre.push(earth(0))
  for(const sign of [-1,1]){shoulder.push(earth(sign*.47));open.push(earth(sign*1.1))}
 }
 const clear=centre.filter(e=>e>.52).length/centre.length
 assert.ok(average(ruts)>.65&&average(median)<.18,'two worn ruts and an unbroken middle')
 assert.ok(clear>.78&&clear<.96,'some of the track should have grown back')
 assert.ok(average(centre)>.67&&average(shoulder)>.16&&average(shoulder)<.31&&average(open)<.04)
 assert.ok(read(...step(GATE).slice(0,2),0)>.69)
 for(const [x,z] of [spots.bendWood,[20.72,13.20]])assert.ok(read(x,z,0)<.52)
 for(const [[x,z]] of bare)assert.ok(read(x,z,0)>.52,'grass on a reserved spot')
 for(const [x,z] of [[-5,-4],[2,-4],[-.9,-1.65],[-.72,-3.6]])assert.ok(read(x,z,0)>.52)
 // The passage approach, the turn towards water and the
 // remaining grass beside it are sampled on the actual quantised map.
 assert.ok(read(-1.75,1.8,0)>.46&&read(-2.28,1.78,0)<.25)
 assert.ok(read(-3,2.79,0)>.23&&read(-3,3.84,0)<.08&&read(-6,4.81,0)<.22)
 assert.ok(read(3.75,.78,3)<read(3.75,1.45,3)-.06&&read(3.75,.78,0)>.27,'drip line')
 assert.ok(read(-22,5,1)>.75&&read(-16,5,1)>.05&&read(-14,5,1)<.08,'wood edge')
 assert.ok(read(-18,5,0)>.7&&read(-18,5,1)<.05,'brook')
 assert.ok(read(15.2,33.2,0)>.57&&read(14.6,32.55,0)<.36&&read(15.2,33.2,3)<.74,'boulder')
 assert.ok(read(20.15,35.75,0)>.55&&read(20.3,35.43,1)>.12,'birch')
 let n=0,grass=0,error=0
 for(let x=6;x<44;x+=.7)for(let z=-20;z<40;z+=.7){
  if(toWay(x,z)[0]<=1.2)continue
  const c=cover(x,z)
  assert.ok(c.every(v=>v>=0&&v<=1))
  n++;if(c[0]<.3)grass++
  error=max(error,abs(c[2]-read(x,z,2)))
 }
 assert.ok(grass/n>.94&&error<.08)
 console.log('track',centre.length,'samples, % clear',(100*clear).toFixed(1),'centre/shoulder/open',
  ...[centre,shoulder,open].map(a=>average(a).toFixed(3)),'pasture %',(100*grass/n).toFixed(1))
}

// Evaluate the density and fade portion of DAY_GRASS on the CPU. Count the
// same 99 degree forward sector on both LODs, so that a narrower crop by
// itself cannot improve the numbers. This is a population check, before wind,
// bending and occlusion. landTall uses the five-place uniforms in skins.js.
const wave=(x,z)=>.5*sin(.83*x+1.9*sin(.47*z))+.3*sin(1.31*z-1.1*sin(.71*x)+2)+.2*sin(2.7*x+2.1*z+1.6*sin(1.7*z))
function landY(x,z){
 const {data,width,height}=shared.landTall.value[0].image
 const u=((x+50)*.00778+.00195)*width-.5,v=((z+66)*.00656+.00164)*height-.5
 const i=floor(u),j=floor(v),f=u-i,g=v-j
 const at=(a,b)=>T.DataUtils.fromHalfFloat(data[(j+b)*width+i+a])
 return ((1-f)*at(0,0)+f*at(1,0))*(1-g)+((1-f)*at(0,1)+f*at(1,1))*g+6+.33*(z-20)
}
function population(cards,cx,cz,yaw,pitch){
 const {ring:R,spot:S,kind:K,position:P}=cards.attributes
 const heights=[],tall=[],bins=new Map(),vx=-sin(yaw),vz=-cos(yaw)
 let centre=-Infinity,edge=-Infinity
 const key=(x,z)=>floor(x/.53)+512*floor(z/.53)
 for(let i=0;i<cards.instanceCount;i++){
  const type=K.getZ(i)
  if(type===2)continue
  const a=S.getX(i),b=S.getY(i),side=R.getX(i),off=R.getY(i)*cos(pitch)
  const x=a+side*round((cx+vx*off-a)/side),z=b+side*round((cz+vz*off-b)/side)
  const d=hypot(x-cx,z-cz)
  if(d<1||d>23||vx*(x-cx)+vz*(z-cz)<.65*d)continue
  const earth=read(x,z,0),leaf=read(x,z,1),green=read(x,z,2)
  if(earth>.52)continue
  const r=frac(S.getZ(i)*7.31+S.getW(i)*3.7),free=1-smoothstep(earth+(r-.5)*.12,.16,.5)
  const seek=type?smoothstep(green+(r-.5)*.3,.2,.5):1-smoothstep(green+(r-.5)*.3,.45,.75)
  const near=R.getZ(i),far=R.getW(i),fade=1-smoothstep(d+(r-.5)*(far-near),near,far)
  const scale=(.72+.5*S.getW(i))*(1+.28*wave(x*.45,z*.45))*(.42+.58*free)*
   (1-smoothstep(leaf+(r-.5)*.5,.25,.75))*seek*fade*smoothstep(d,.35,1.1)
  const h=scale*K.getY(i),w=K.getX(i)*min(1,scale*1.3)
  if(h<.02)continue
  heights.push(h)
  if(h>.16)tall.push([x,z])
  if(h>.06){
   const k=key(x,z)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push([x,z])
  }
  const t=S.getZ(i)*6.2832,c=cos(t),s=sin(t),root=landY(x,z)-.025
  centre=max(centre,root+P.getY(0)*h-ground(x,z))
  for(const j of [0,1,6,7]){
   const u=P.getX(j)*w,v=P.getZ(j)*w
   edge=max(edge,root+P.getY(j)*h-ground(x+u*c+v*s,z+v*c-u*s))
  }
 }
 function alone([x,z]){
  const k=key(x,z)
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   const nearby=bins.get(k+u+512*v)
   if(nearby)for(const [a,b] of nearby){
    const d=hypot(a-x,b-z)
    if(d>.01&&d<.53)return false
   }
  }
  return true
 }
 return {plants:heights.length,high:tall.length,alone:tall.filter(alone).length,
  median:quantile(heights,.5),centre,edge}
}

// Check that the 06 coordinates really do correspond to the distinctive
// lookout. Project the centre, never infer a pose from the filename.
function lookout(){
 const [w,h]=phone?[390,844]:[1360,784]
 const lens=h/2/Math.tan(Math.min(81,60*(1.78*h/w)**.34)*Math.PI/360)
 const [x,z]=spots.cornerSole
 const p=new T.Vector3(x+.9,ground(x,z)+.026-(-.51524229543236+1.635),z+1.65)
 p.applyEuler(new T.Euler(.11,-2.51,0,'ZXY'))
 const u=w/2-p.x*lens/p.z,v=h/2+p.y*lens/p.z
 assert.ok(p.z<0&&abs(u-(phone?34:460))<5&&abs(v-(phone?452:433))<5)
}

const first=build()
surfaces();lookout()
const {position,kind}=first.cards.attributes
assert.ok(position.getY(0)<0&&position.getY(4)!==position.getY(10))
const greens=new Set()
for(let i=0;i<kind.count;i++)if(kind.getZ(i)===1)greens.add(round(kind.getY(i)*100))
assert.ok(greens.size>35,'single-height green mounds')
const poses=[[22,41,.492,-.29],[20.692,38.56,.492,-.29],[-.9,-1.65,2.51,-.11],
 [4,31.5,-1.95,-.27],[23,15.5,.91,-.22]]
// Each baseline counts tufts over 16 cm with no tuft over 6 cm within
// 53 cm, using bdf2069 and precisely the same sector and support test.
const before=phone?[107,101,100,113,101]:[44,51,37,56,57]
for(const [i,pose] of poses.entries()){
 const {plants,high,alone,median,centre,edge}=population(first.cards,...pose)
 console.log(pose.slice(0,2).join(','),plants,'standing,',high,'tall,',alone,'isolated, median m',
  median.toFixed(3),'highest centre / corner mm',(1000*centre).toFixed(1),(1000*edge).toFixed(1))
 assert.ok(plants>(phone?650:2000)&&high/plants>.25&&high/plants<.53,'keep the deeper stands')
 assert.ok(alone<before[i]*.80&&median>.075&&median<.17,'break up isolated high tufts')
 assert.ok(centre<0&&edge<.010,'heel lifted off the slope')
}
first.dispose()
const second=build()
assert.equal(first.digest,second.digest,'unstable geometry or cover on rebuild')
second.dispose()
console.log(mode,'OK, repeat digest',first.digest)
