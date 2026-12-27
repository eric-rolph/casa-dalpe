import * as T from 'three'
import {pastureAt as ground,ground as bank,treeFeet,pathSide} from './landscape.js'
import {standing,timber} from './alberi.js'
import {organ,radial,lerp} from './flora.js'
import {fruitTree,berry,woody,mast} from './fruiting.js'
import {sprig} from './herbs.js'
import {fungus} from './fungi.js'
import {growing} from './life.js'

const {PI,cos,sin}=Math
const wildHerbs=new Set(['Mountain thyme','Winter savory','Dandelion','Wild garlic','Violets','Nettles','Fiddleheads','Chives','Lady’s mantle','Sorrel','Primrose','Meadow sage','Horse mint','Oregano','Caraway','Yarrow','Elderflower','Genepì'])
const onWood=new Set(['Oyster mushrooms','Dryad’s saddle','Velvet shanks'])
// These two spots have a dead stump all year, whatever grows on it or beside it.
const stumps=new Set([3,6])
// Fruit that hangs on the tree of its spot.
const treeborne=name=>fruitTree(name)||/^Elder|Sloes|Rowan|Hawthorn|Cherries/.test(name)
const cat=name=>/mushroom|milk cap|chanterelle|porcin|bolet|morel|shanks|truffle|dryad/i.test(name)?0:fruitTree(name)?1:wildHerbs.has(name)?2:berry(name)?3:4
const surface=(x,z)=>[x,ground(x,z),z]
const vector=p=>new T.Vector3(...p)
function grain(speckled=false){
 const n=128,data=new Uint8Array(n*n*4)
 let seed=967
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++){
   seed=Math.imul(seed,16807)>>>0
   const a=x*PI/64,b=y*PI/64,freckle=seed/4294967296
   const k=Math.min(255,217+33*freckle+10*sin(7*a+cos(b*3))+10*cos(11*b+sin(a*9))+8*cos(2*b-19*a)-(freckle<.035?62:0))
   const pore=speckled&&freckle<.007
   data[i++]=pore?119:k;data[i++]=pore?97:k;data[i++]=pore?78:k;data[i++]=255
 }
 const t=new T.DataTexture(data,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
const map=grain()
const foliage=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00036,vertexColors:true,side:T.DoubleSide,roughness:.81})
const fruit=foliage.clone();fruit.roughness=.57
const pome=foliage.clone();pome.map=grain(true);pome.roughness=.68
function dispose(g){
 for(const o of g.children)o.geometry.dispose()
 g.clear()
}
function build(group,o,mat=foliage){
 if(o.empty)return o.empty()?null:build(group,o.geometry(),mat)
 const m=new T.Mesh(o,mat)
 m.castShadow=m.receiveShadow=true;group.add(m)
 return m
}
function stump(o,p,rand){
 const [x,y,z]=p
 const r=.154
 const bottom=radial(p,0,0,-.199)
 const top=radial(p,0,0,.479)
 o.rod(bottom,top,r,0x553529,r*.9,16)
 for(let j=0;j<34;j++){
  const a=j*2.4,b=radial(bottom,a,r*.96,0),q=radial(top,a,r*.872,.011*rand()-.023)
  o.rod(b,q,.012+.009*rand(),[0x6e5040,0x9b6c43,0x373222,0x67452f][j%4],.015+rand()*.004)
  for(let k=0;k<4;k++){
    const v=lerp(b,q,rand()*.782)
    o.rod(v,radial(v,a,.006,.026+rand()*.12),.012,k%2?0x3b311e:0x59612e,.003)
  }
 }
 // Split bark around the broken ends of the ridges. Vary both the
 // direction and the length of each flake so the cracks run into knots.
 for(let j=0;j<135;j++){
   const a=j*2.4,h=-.04+rand()*.47,len=.021+rand()*.064
   const stain=rand()<.24?0x9b8870:rand()<.5?0x402f23:0x63513b
   const base=radial(p,a,.162-h*.021,h)
   const mid=radial(base,a,.001,len*.48,(rand()-.5)*.016)
   const end=radial(base,a,-.004,len,(rand()-.5)*.023)
   o.rod(base,mid,.0018,stain,.0036,5)
   o.rod(mid,end,.0036,stain,.0005,5)
   if(j%3===0)for(let k=0;k<6;k++){
     const spot=radial(mid,a,.003,(rand()-.5)*.035,(rand()-.5)*.02)
     o.bulb(spot,.003+rand()*.005,.004+rand()*.004,[0x959660,0x737946,0x526034][k%3],6,3)
   }
 }
 for(let j=0;j<12;j++)o.bulb([x+.0009*j,y+.467+.0011*j,z-.0005*j],r*(.94-j*.077),.013,[0x9c7649,0xb89362,0x947047,0xb39164][j%4],30,5)
 for(const a of [.76,2.43,5.4]){
   const q=radial(p,a,.047,.493),mid=radial(p,a,.094,.489,.009)
   o.rod(q,mid,.0008,0x402f23,.0021)
   o.rod(mid,radial(p,a,.14,.48),.0021,0x35271c,.0039)
 }
}
// In winter the genepì is tied in bundles and the porcini are dried slices
// threaded onto flax. Neither sprouts through frozen soil.
function rack(o,p,across){
 const board=0x835032,flax=0xd7b879
 for(const s of [-1,1]){
   const post=radial(p,across,s*.38,0)
   o.rod(radial(post,0,0,-.27),radial(post,0,0,.52),.023,board,.018,9)
   for(let j=0;j<2;j++)for(let i=0;i<4;i++){
     const v=radial(post,0,0,.45-.183*j-.009*i)
     o.rod(v,radial(v,0,0,.009),.022,flax,.022,8)
   }
 }
 for(let j=0;j<2;j++){
   const top=radial(p,0,0,.431-.183*j)
   o.rod(radial(top,across,-.38,0),radial(top,across,.38,0),.0024,flax,.0024)
 }
}
export function wildPatch(scene,index,x,z){
 const patch=new T.Group(),growth=new T.Group(),yielding=new T.Group()
 scene.add(patch);patch.add(growth,yielding)
 const p=surface(x,z)
 // Everything here turns to whoever comes along the path.
 const [fx,fz]=treeFeet[index],face=pathSide[index],across=face-PI/2
 // Fruit within reach grows on the bough that hangs over the spot.
 const bough=standing[index]&&new T.CatmullRomCurve3(timber(index,[fx,fz],[x,z],bank).bough.map(vector))
 const api={face,foot:standing[index]?[fx,fz]:null,growth,yielding,nectar:[],parts:[],name:'',kind:0,sync}
 let flowers=[]
 function plant(name,season){
   dispose(growth);dispose(yielding)
   api.parts=[];flowers=[]
   let seed=517781+index*31+season*187
   const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
   patch.name='On the trail · '+name
   const kind=cat(name)
   api.name=name;api.kind=kind
   const shelf=onWood.has(name),stored=name==='Dried porcini'||name==='Genepì',hangs=treeborne(name)
   const habitat=organ(rand)
   if(stumps.has(index)){let n=8191+index;stump(habitat,p,()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
   if(stored)rack(habitat,p,across)
   // Mottled litter, low moss cushions and a few grass tussocks give
   // fallen fruit and forest fungi an uneven bed of their own.
   // Beside a stump the caps stand in a half ring on the side of the path.
   const seat=j=>stumps.has(index)?[face+(j-2.5)*.43,.245+.052*(j*2%3)]:[2.4*j+index*.932,.126+.039*j]
   const spots=Array.from({length:6},(_,j)=>radial(p,...seat(j),0))
   for(let i=0;i<39;i++){
     const a=i*2.4,d=.091+rand()*.388,b=surface(x+d*cos(a),z+d*sin(a))
     if(spots.some(q=>Math.hypot(q[0]-b[0],q[2]-b[2])<.095))continue
     b[1]+=.004
     if((kind===0||kind===4)&&season!==1){
       const c=i%2?0x677031:0x505628
       const r=.019+rand()*.028
       habitat.bulb(b,r,.003+rand()*.004,c,9,4)
       for(let k=0;k<12;k++){
         const t=radial(b,k*2.4,r*rand(),.005)
         habitat.bulb(t,.007+rand()*.006,.004+rand()*.006,k%3?c:0x848d47,6,3)
       }
     }
     if(i%3===2&&season!==1)for(let j=0;j<4;j++)habitat.leaf(b,a+j*.73,.022+rand()*.028,.0027,.032+rand()*.04,i%2?0x687922:0xa5a64e,'needle',.44)
     if(season===0||i%5===0)habitat.leaf(b,a,.04+.039*rand(),.018,.004,[0x8e4d23,0xb77320,0x87552c,0x75462a][i%4],'elm',.13)
   }
   build(growth,habitat)
   for(let j=0;j<(shelf?4:6);j++){
     const [a,d]=shelf?[2.4*j+index*.932,.126+.039*j]:seat(j)
     let b=surface(x+cos(a)*d,z+sin(a)*d)
     b[1]+=.003
     const stand=organ(rand),crop=organ(rand),fork=hangs&&bough.getPointAt(1-.075*j).toArray()
     let picked
     if(stored){
       b=radial(p,across,((j%3)-1)*.207,.431-(j%2)*.183)
       stand.rod(b,radial(b,0,0,-.069),.002,0xd9b976,.002)
       if(name==='Genepì'){
         // Silver wormwood of the moraines, hung head down. Each stem has a
         // tuft of cut leaves at the foot and small yellow heads along it.
         for(let k=0;k<13;k++){
           const base=radial(b,across,.0014*(k-6),-.036),end=radial(base,across+.5*sin(k*2.4),.0047*(k-6),-.112-.03*rand(),.017*sin(k*2.4))
           crop.rod(base,end,.0012,0xa9b098,.0009,4)
           for(let u=0;u<5;u++){const q=lerp(base,end,.03+.075*u),v=k*1.3+u*2.4;crop.rod(q,radial(q,v,.017,-.009),.0011,u%2?0xc6cebb:0xaab5a2,.0005,3)}
           for(let u=0;u<6;u++){const q=radial(lerp(base,end,.42+.112*u),u*2.4+k,.0036,-.001);crop.bulb(q,.0025,.0028,0xb4bba4,6,4);crop.bulb(radial(q,u*2.4+k,.0009,-.0021),.0017,.0012,0xd9ba4a,5,2)}
         }
         for(let k=0;k<4;k++)crop.rod(radial(b,0,0,-.036-.0028*k),radial(b,0,0,-.0385-.0028*k),.0105,0xc8a56a,.0105,8)
       }
     }
     if(kind===0){
       const body=fungus(name,j%5).children[0]
       const geo=body.geometry
       let facing=a
       if(shelf){
         const shank=name==='Velvet shanks'
         facing=face+(shank?[-.71,-.41,.4,.7]:[-1.12,.8,-.48,1.14])[j]
         b=radial(p,facing,shank?.146:.127,shank?.119+.145*(j>>1)+.035*(j%2):.121+.082*j)
         if(shank)geo.rotateX(.58)
       }
       if(stored){geo.rotateX(1.3);geo.rotateY(PI/2-face);b[1]-=.105}
       else geo.rotateY(PI/2-facing)
       if(name==='Summer truffle')b[1]-=.034
       geo.translate(...b)
       picked=build(yielding,geo,body.material)
     }else{
       if(kind===4)mast(name,j,b,a,stand,crop,rand)
       else if(kind===2&&name!=='Elderflower'&&!stored)sprig(name,j,b,a,stand,crop,rand,flowers)
       else if(!stored)woody(name,j,b,a,stand,crop,rand,flowers,fork,season===1)
       picked=build(yielding,crop,kind===3?fruit:kind===1?pome:foliage)
     }
     const fixed=build(growth,stand)
     picked.geometry.computeBoundingBox()
     const grip=picked.geometry.boundingBox.getCenter(new T.Vector3())
     api.parts.push({fixed,picked,base:vector(kind===3&&hangs?fork:b),grip})
   }
   flowers=flowers.map(vector)
 }
 function sync(s,sky){
   const name=growing[sky.index][index]
   if(name!==api.name)plant(name,sky.index)
   // What a hand has left hanging is still there until tomorrow.
   yielding.visible=s.harvest[index]!==s.day||api.begun===s.day
   api.nectar=yielding.visible?flowers:[]
 }
 return api
}
export function shoots(r,patch){
 // Whatever the hand has already taken hangs there again for the task.
 patch.whole?.()
 r.hide(patch.yielding)
 return patch.parts.map(({fixed,picked,base,grip},id)=>{
   const g=r.group(grip),shoot=patch.kind===3?r.group(base):null
   if(shoot&&fixed){
     r.hide(fixed)
     r.mesh(fixed.geometry.clone().translate(-base.x,-base.y,-base.z),fixed.material.clone(),[0,0,0],shoot)
   }
   const copy=patch.kind===3?picked.geometry.toNonIndexed():picked.geometry.clone()
   const mat=picked.material.clone()
   if(patch.kind===0&&r.state.weather==='Light rain')mat.roughness=.39
   r.mesh(copy.translate(-grip.x,-grip.y,-grip.z),mat,[0,0,0],g)
   return {g,base,grip,shoot,id}
 })
}
