// Geometry sinks only. Check the same cutters, numbering and slope masks
// that the house, hand registry and daylight reader consume.
import assert from 'node:assert/strict'
import {apply,found,may} from '../src/plans.js'
import {FACES,lay,there} from '../src/slabs.js'
import {pieces,shut} from '../src/day/houses.js'
import {roofLights} from '../src/day/frameRoof.js'
import {dressedPlate,fixedLaps,sarking,propSeats} from '../src/day/highRoofCover.js'
import {courses} from '../src/day/highRoof.js'
import {propAt} from '../src/day/dwellingPlan.js'
import {TONE} from '../src/timber.js'

function inside(points,x,y){
 let hit=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[u,v]=points[j]
  if(b>y!==v>y&&x<a+(y-b)*(u-a)/(v-b))hit=!hit
 }
 return hit
}
const edit=(p,...ds)=>ds.reduce((a,d)=>{
 assert.equal(may(a,d,6),true);return apply(a,[d])
},p)

function sink(check){
 let count=0,stone=0,green=0,shape=0,growth
 const tri=(a,b,c,hue)=>{
  if(check)check(a,b,c)
  count+=3
  shape+=a[0]*a[1]*b[2]+c[1]
  if(Array.isArray(hue))stone+=hue[0]+hue[1]
  if(typeof growth==='function')green+=Math.min(0,growth(a))
 }
 return {get count(){return count},tri,soft(q){tri(...q)},
  skin(layer,dir,at,k,g){growth=g},
  stats(){assert([shape,stone,green].every(Number.isFinite));return {count,shape,stone,green}}}
}

globalThis.casaPhone=process.argv.includes('phone')
const {cover,rainTop,slots,slopes,DOTS}=await import('../src/daylight.js')
assert.equal(DOTS,globalThis.casaPhone?50:100)
// Reproduce the slope polygons and gallery lip going into daylight.roof,
// but use the game's real raster and rain query without starting daylight.
function weather(plan,h){
 const frames=slopes(h,plan[h]),lights=roofLights(plan[h]),slabs=there(plan,h)
 const pitches=frames.map((f,i)=>{
  const {w,h:height}=slots.get(h+i),pic=cover(w,height)
  for(const poly of shut(plan,h,i,slabs))pic.lay(poly)
  const pane=lights.find(q=>q.f.side===i)
  const lip=f.len-lay(h).sides[i].len
  return {w,h:height,f,pic,lies:true,pane:pane&&{box:pane.rect.map((v,k)=>v+(k%2?0:lip))}}
 })
 return (x,z)=>rainTop(pitches,x,z)
}
let rays=0,laps=0,leaks=0,stopped=0
for(const home of ['sole','faggio']){
 const {slabs,holes,sides}=lay(home),L=home[0].toUpperCase()
 const piece=(p,id)=>[...pieces(p)].find(q=>q.name===id+' '+home)
 const main=p=>piece(p,'Slabs')
 function read(plan){
  const put=sink(),q=main(plan),list=there(plan,home),out=q.cut(put)
  assert.equal(out.pieces.length,list.length)
  let next=0
  for(const [i,item] of out.pieces.entries()){
   const s=list[i]
   assert.equal(item.from,next)
   assert.equal(item.id,L+'.slab.'+s.n)
   assert(item.count>0&&item.count%3===0)
   assert.equal(item.mass,s.kg)
   next+=item.count
  }
  const stats=put.stats()
  assert(next<=stats.count)
  return {...stats,next,key:JSON.stringify(q.key)}
 }
 const old=read(found)
 assert.equal(old.next,old.count)
 assert.equal(old.count,3*FACES*slabs.length)
 const mend=edit(found,{do:'skin',home,mend:true})
 const m=read(mend)
 assert.equal(m.next,old.next)
 assert.equal(m.count-old.count,3*FACES*holes.length)
 const dress=changes=>read(edit(mend,{do:'skin',home,...changes}))
 const sorted=dress({look:'sorted'}),part=dress({look:'part'}),clean=dress({moss:'brushed'})
 for(const q of [sorted,part,clean]){
  assert.notEqual(q.key,m.key)
  assert.equal(q.shape,m.shape);assert.equal(q.count,m.count)
 }
 assert.equal(new Set([part.stone,sorted.stone,m.stone]).size,3)
 assert(m.green<clean.green&&clean.green<0)
 assert(Math.abs(clean.green/m.green-.13)<1e-6)

 const before=weather(found,home),after=weather(mend,home)
 const caps=fixedLaps(mend[home],home)
 assert.equal(caps.length,holes.length)
 for(const q of caps){
  const f=sides[q.side]
  const local=slabs.filter(s=>s.side===q.side&&s.a<=q.b&&s.b>=q.a&&s.lo<=q.hi&&s.hi>=q.lo)
  const mask=shut(mend,home,q.side,slabs)
  assert(q.foot>=0&&q.head>=0&&q.hi<f.V)
  let recovered=0,min=Infinity
  for(const s of local)for(const v of [Math.max(q.lo,s.lo),Math.min(q.hi,s.hi)]){
   const h=q.foot+(q.head-q.foot)*(v-q.lo)/(q.hi-q.lo)
   const top=s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo)+s.t
   assert(h>=top-1e-8,'cap cut through a lower stone')
   min=Math.min(min,h-top)
  }
  assert(min<1e-7,'lap floats above its bed')
  // The same centimetre pitch used to survey the original rents.
  for(let u=q.a+.038;u<q.b-.038;u+=.01)for(let v=q.lo+.04;v<q.hi-.04;v+=.01){
   if(local.some(s=>inside(s.pts,u,v)))continue
   assert(inside(q.pts,u,v))
   assert(mask.some(poly=>inside(poly,u,v)))
   const [x,,z]=f.at(u,v,0)
   if(!Number.isFinite(before(x,z)))leaks++
   assert(Number.isFinite(after(x,z)));stopped++
   recovered++
  }
  assert(recovered>90)
  const away=edit(mend,{do:'strip',home,slabs:q.to+'-'+(slabs.length-1)})
  assert(!fixedLaps(away[home],home).includes(q))
  laps++
 }

 const slots=Object.keys(found[home].open).filter(k=>Array.isArray(found[home].open[k].at))
 for(const size of [[.6,.9],[.7,1.1]]){
  const open=edit(mend,...slots.map(slot=>({do:'open',slot,size})))
  const c=open[home],sky=roofLights(c),out=read(open),list=there(open,home)
  assert(out.next<out.count)
  const fixed=fixedLaps(c,home),top=weather(open,home)
  for(const id of slots){
   const [x,z]=c.open[id].at
   assert(Number.isFinite(top(x,z)))
  }
  const lip=home==='sole'?-.05:0
  for(const q of sky){
   const f=q.f,[a,b,x,y]=q.rect
   const mask=shut(open,home,f.side,list)
   const around=slabs.filter(s=>s.side===f.side&&s.a<x+.48&&s.b>a-.48&&s.lo<y+.42&&s.hi>b-.42)
   // Every old overlap remains covered up to the cheek, and every ray
   // through the aperture misses the fixed flashing.
   for(let u=a-.43;u<x+.43;u+=.017)for(let v=b-.35;v<y+.35;v+=.017){
    const hole=u>a&&u<x&&v>b&&v<y
    if(!hole&&!around.some(s=>inside(s.pts,u,v)))continue
    assert.equal(mask.some(poly=>inside(poly,u+lip,v)),!hole)
    rays++
   }
   for(const s of fixed.filter(s=>s.side===f.side)){
    const put=sink((...tri)=>{
     for(const p of tri){
      const u=q.project(p,0),v=q.project(p,1)
      assert(u<=a+1e-6||u>=x-1e-6||v<=b+1e-6||v>=y-1e-6)
     }
    })
    dressedPlate(put,f,s,TONE.schist,sky,c.roof)
    put.stats()
   }
   let area=0
   sarking({quad(A,B,C,D){
    if(A[2]!==-.028||C[2]!==-.028)return
    const [u,v]=A,[r,t]=C
    assert(u>=x||r<=a||v>=y||t<=b)
    area+=(r-u)*(t-v)
   }},c,{...f,at:(...a)=>a},0,1)
   const measure=f.V*f.len-size[0]*size[1]
   assert(area>measure*.98&&area<=measure)
  }
  const partial=edit(open,{do:'strip',home,slabs:courses(home).at(-5).from+'-'+(slabs.length-1)})
  const from=Number(partial[home].roof.off.split('-')[0])
  assert(fixedLaps(partial[home],home).every(q=>(q.to??q.n)<from))
 }

 if(home==='faggio'){
  const at=propAt[home],gap=[-7.25,-6.65,-5.2,-2.75]
  const shored=edit(found,...[0,1].map(level=>({do:'prop',home,at,level})))
  const cut=edit(shored,{do:'floor',room:'F.up',kind:'planks',gap})
  const joint=piece(cut,'Ways'),stools=[]
  assert.notDeepEqual(joint.key,piece(shored,'Ways').key)
  assert.deepEqual(propSeats(shored[home]),[])
  const put=sink()
  joint.cut({...put,box:(...q)=>stools.push(q)})
  assert.equal(stools.length,2)
  const Y=cut[home].floors[1]
  assert(stools[0][1]<=Y-cut[home].deck+.02&&stools[1][4]>=Y-.01)
  assert.equal(stools[0][4],stools[1][1])
  for(const [a,,b,x,,z] of stools){
   assert(a<at[0]&&x>at[0]&&b<at[1]&&z>at[1])
   assert(Math.max(at[0]-a,x-at[0],at[1]-b,z-at[1])<=.07)
  }
  assert.deepEqual(cut[home].rooms.up.gap,gap)
 }

 const stripped=edit(mend,{do:'strip',home})
 assert(piece(stripped,'Poles'))
 assert(!piece(edit(stripped,{do:'frame',home,kind:'none'}),'Poles'))
 const ring=edit(stripped,{do:'frame',home,kind:'ring'})
 const boards=edit(ring,{do:'skin',home,under:'boards'})
 const uncovered=weather(ring,home),planked=weather(boards,home)
 let exposed=0
 for(const f of sides)for(let u=1.3;u<f.len-1;u+=.13){
  const [x,,z]=f.at(u,f.V*.61,0)
  if(!Number.isFinite(uncovered(x,z)))exposed++
  assert(Number.isFinite(planked(x,z)))
 }
 assert(exposed>20)
 const forms=new Set()
 for(const at of [-1,0,1,2]){
  const p=at===-1?ring:edit(ring,{do:'beam',home,at,kind:'new'})
  const put=sink();piece(p,'Poles').cut(put)
  forms.add(put.stats().shape)
  assert.equal(!!piece(p,'Ridge core'),at===1)
 }
 assert.equal(forms.size,4,'old timber and all three independent replacements')
}
assert(leaks>30&&leaks<=stopped)
console.log('High roof geometry passed',DOTS,'dots/m,',rays,'pitch samples,',laps,
 'stone laps,',leaks,'previously exposed samples,',stopped,'dry after fitting')
