// CPU checks only. Keep one wall book, one small stone and one triangle
// stream under test. No scene, textures, physics world or renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {faults,found,GLASS} from '../src/plans.js'
import {openStore} from '../src/store.js'
import {floor,rafters,pile} from '../src/timber.js'
import {lay,there,plate,bed} from '../src/slabs.js'
import {steps} from '../src/day/dwellingPlan.js'
import {again,Heap,hew,masonry} from '../src/day/mason.js'
import {pieces,shut} from '../src/day/houses.js'
import {log} from '../src/day/wood.js'
import {roofLights} from '../src/day/frameRoof.js'
import {cover} from '../src/day/highRoofCover.js'

const {abs,min,max,round}=Math
const homes=['sole','faggio']
const gables={sole:'S.valley',faggio:'F.wood'}
const other=h=>h==='sole'?'faggio':'sole'
const stats={deeds:0,reloads:0,triangles:0,entries:0}
// The posts at the ends of the new openings run parallel to the usual
// reference direction. The cut must keep the local, finite wood frame.
for(const end of [[0,1,0],[0,-1,0],[.001,1,0]]){
 const post=sink()
 log(post,[0,0,0],end,.061)
 assert.ok(post.count>0)
}
const session=()=>{
 let saved
 const box={setItem(k,v){saved=v},getItem(){return saved}}
 let s=openStore({box})
 return {
  get plan(){return s.plan},
  do(d){assert.equal(s.deed({...d,by:1}),true,JSON.stringify(d));stats.deeds++},
  reload(){
   const old=s.plan;assert(s.write())
   s=openStore({box});assert(s.load());assert.deepEqual(s.plan,old);stats.reloads++
  }
 }
}
function recipe(plan,name){
 for(const p of pieces(plan))if(p.name===name)return p
 assert.fail('Missing '+name)
}
const key=(plan,name)=>JSON.stringify(recipe(plan,name).key)
const books=(p,h)=>{
 const it=masonry(p,h)
 for(;;){const s=it.next();if(s.done)return s.value}
}

// Streaming substitute for pile(). Quantize only the conservation digest.
// All intrusion tests use actual positions and an independent separating
// axis test, so a long triangle spanning a hole fails even with no vertex in it.
function sink(test){
 let hash=0x811c9dc5,count=0
 function tri(a,b,c){
  for(const p of [a,b,c])for(let j=0;j<3;j++){
   if(!Number.isFinite(p[j]))assert.fail('Nonfinite corner')
   hash=Math.imul(hash^round(1e6*p[j]),16777619)
  }
  count+=3;stats.triangles++
  if(test)test(a,b,c)
 }
 function flat(poly){for(let i=2;i<poly.length;i++)tri(poly[0],poly[i-1],poly[i])}
 function body(p){
  for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])flat(f.map(i=>p[i]))
 }
 function box(a,y,b,x,t,z){
  body([[a,y,b],[x,y,b],[x,y,z],[a,y,z],[a,t,b],[x,t,b],[x,t,z],[a,t,z]])
 }
 function take(h,ix){
  const at=i=>[h.p[3*i],h.p[3*i+1],h.p[3*i+2]]
  for(let i=0;i<ix.length;i+=3)tri(at(ix[i]),at(ix[i+1]),at(ix[i+2]))
 }
 return {flat,tri,body,box,take,skin(){},get count(){return count},result:()=>[count/3,hash>>>0]}
}
const digest=build=>{const p=sink();build(p);return p.result()}
function overlaps([x,y],[u,v],[r,s],[l,b,h,t],e=.001){
 l+=e;b+=e;h-=e;t-=e
 if(max(x,u,r)<=l||min(x,u,r)>=h||max(y,v,s)<=b||min(y,v,s)>=t)return false
 for(const [a,d] of [[y-v,u-x],[v-s,r-u],[s-y,x-r]]){
  if(a===0&&d===0)continue
  const m=a*x+d*y,n=a*u+d*v,o=a*r+d*s
  if(min(m,n,o)>max(l*a,h*a)+max(b*d,t*d)||max(m,n,o)<min(l*a,h*a)+min(b*d,t*d))return false
 }
 return true
}
function empty(points,rect,label,e){
 if(overlaps(...points,rect,e))assert.fail(label+' '+JSON.stringify({points,rect}))
}
function checkWay(p,rect,j){
 for(const q of p.way()){
  const [a,b,x,y]=rect
  assert(q[j]>=x-.0001||q[j+2]<=a+.0001||q[4]>=y-.0001||q[5]<=b+.0001,'blocking box '+q)
 }
}
const heap=new Heap(256)
function inspect(e,fn,flat=false){
 heap.n=0
 const s=hew(heap,e,flat)
 assert.equal(s.count,heap.n)
 const test=sink(fn)
 test.take(heap,s.fine)
 if(s.fine!==s.plain)test.take(heap,s.plain)
 stats.entries++
 return test.result()
}
function wallProbe(plan,home){
 const face=gables[home],glass=GLASS[face],axis=home==='sole'?0:2
 const rect=[glass.at[0],glass.y[0],glass.at[1],glass.y[1]]
 const p=recipe(plan,'Wall '+face)
 const examine=(a,b,c)=>{
  const pts=[a,b,c].map(q=>[q[axis],q[1]])
  empty(pts,rect,face)
  if(!axis)empty(pts,[2.1,1.5,2.35,1.85],'adjacent eye',.007)
 }
 const put=sink(examine),see=sink(examine)
 p.cut(put,see)
 checkWay(p,rect,axis/2)
 if(!axis)checkWay(p,[2.1,1.5,2.35,1.85],0)
 assert(put.count>0&&see.count>0)
 return [put.result(),see.result()]
}
function panes(home){
 const face=gables[home],S=home==='sole',c=found[home],g=GLASS[face]
 const rect=[g.at[0],g.y[0],g.at[1],g.y[1]],j=S?0:2
 const st=session(),book=books(found,home).get(face),base=book.list.slice()
 const start=key(found,'Wall '+face)
 assert.deepEqual(book.base,base)
 const probe=(a,b,c)=>{
  const pts=[a,b,c].map(p=>[p[j],p[1]])
  empty(pts,rect,'stone '+face)
  if(S)empty(pts,[2.1,1.5,2.35,1.85],'eye stone',.018)
 }
 // Make all persistent changes through the plan validator and real store.
 for(const d of [{do:'strip',home},{do:'frame',home,kind:'ring'}])st.do(d)
 const taken=recipe(st.plan,'Wall '+face)
 checkWay(taken,[-20,c.firm.y,20,20],j/2)
 const bounded=(...q)=>assert(q.every(p=>p[1]<=c.firm.y+.001),'above the dismantled wall')
 taken.cut(sink(bounded),sink(bounded))
 again(book,st.plan[home]);assert(book.list.length<base.length)
 st.do({do:'beam',home,at:1,kind:'new'})
 st.do({do:'skin',home,under:'boards'})
 for(const f of c.firm.faces)st.do({do:'upper',face:f,kind:f===face?'glass':'stone'})
 st.do({do:'skin',home,slabs:home==='sole'?'0-245':'0-314',under:'boards'})
 again(book,st.plan[home])
 const done=wallProbe(st.plan,home)
 assert.notEqual(key(st.plan,'Wall '+face),start)
 assert(book.list.some(e=>e.trims)&&book.list.length<base.length)
 const same=new Set(book.list)
 const neighbors=base.filter(e=>e.box&&!e.slot&&e.box[1]>=rect[1]&&e.box[3]<=rect[3]&&
  (e.of.dir>0?e.box[2]:-e.box[0])<rect[0]-.075)
 assert(neighbors.length>2&&neighbors.every(e=>same.has(e)),'unchanged stones beside '+face)
 // Test both detail levels, even untouched neighbors. Stream each
 // stone immediately. No complete elevation or cabin mesh is allocated.
 for(const e of book.list){
  inspect(e,probe)
  if(e.trims)inspect(e,probe,true)
 }
 const cold=plan=>books(plan,home).get(face).list
 const stamp=list=>list.filter(e=>e.trims).map(e=>inspect(e,probe))
 const baseline=stamp(book.list)
 const slot=S?'S.valley.hay':'F.wood.light',old=found[home].open[slot]
 st.do({do:'open',slot,size:old.size,posts:true})
 const changed=again(book,st.plan[home])
 assert(changed.gone.length>0)
 const side=[old.at-old.size[0]/2,old.sill,old.at+old.size[0]/2,old.sill+old.size[1]]
 const also=(...q)=>{probe(...q);empty(q.map(p=>[p[j],p[1]]),side,slot,.019)}
 const next=recipe(st.plan,'Wall '+face)
 next.cut(sink(also),sink(also));checkWay(next,side,j/2)
 for(const e of book.list)if(e.trims||e.region)inspect(e,also)
 st.reload()
 const after=recipe(st.plan,'Wall '+face)
 after.cut(sink(also),sink(also));checkWay(after,side,j/2)
 for(const e of cold(st.plan))if(e.trims||e.region)inspect(e,also)
 st.do({do:'close',slot})
 again(book,st.plan[home])
 assert.deepEqual(stamp(book.list),baseline)
 const otherKey=key(st.plan,'Wall '+gables[other(home)])
 st.do({do:'beam',home:other(home),kind:'half',at:1,posts:true})
 assert.equal(key(st.plan,'Wall '+gables[other(home)]),otherKey)
 assert.deepEqual(again(book,st.plan[home]),{gone:[],fresh:[]})
 assert.deepEqual(wallProbe(st.plan,home),done)
 st.reload()
 assert.deepEqual(wallProbe(st.plan,home),done)
 assert.deepEqual(stamp(cold(st.plan)),baseline)
 st.do({do:'upper',face,kind:'boards'})
 again(book,st.plan[home])
 let cladding=0
 const boarded=recipe(st.plan,'Wall '+face)
 const coverage=(...q)=>{if(overlaps(...q.map(p=>[p[j],p[1]]),rect))cladding++}
 boarded.cut(sink(),sink(coverage));assert(cladding>10)
 st.do({do:'upper',face,kind:'glass'})
 again(book,st.plan[home])
 assert.deepEqual(stamp(book.list),baseline)
 st.do({do:'upper',face,kind:'stone'})
 again(book,st.plan[home])
 assert.equal(book.list.length,base.length);assert(book.list.every((e,i)=>e===base[i]))
 assert.equal(key(st.plan,'Wall '+face),start)
 // The same pane can be moved to the other building.
 const h=other(home),opposite=gables[h]
 st.do({do:'strip',home:h});st.do({do:'frame',home:h,kind:'ring'})
 st.do({do:'upper',face:opposite,kind:'glass'})
 st.reload();wallProbe(st.plan,h)
 assert.equal(key(st.plan,'Wall '+face),start)
 console.log(face,'kept',neighbors.length,'neighboring stones and trimmed',baseline.length)
}

function floors(home){
 const st=session(),{room,stair,ladder}=steps[home],name='Floor '+room,part=room.slice(2)
 const plain=digest(p=>floor(p,found[home],part))
 assert.deepEqual(digest(recipe(st.plan,name).cut),plain)
 const ladderGap=[ladder[0]-.37,ladder[1]-.08,ladder[0]+.37,ladder[1]+.8]
 for(const [kind,gap,at] of [['stair',stair,stair],['ladder',ladderGap,ladder]]){
  st.do({do:'floor',room,kind:'planks',gap});st.do({do:'levels',home,kind,at})
  const c=st.plan[home],y=c.floors[1],reach=[0,0,0,0]
  let oldHits=0
  const uv=q=>q.map(p=>[p[0],p[2]])
  const old=sink((...q)=>{if(overlaps(...uv(q),gap))oldHits++})
  floor(old,c,part);assert(oldHits>0,'the old joists really crossed this gap')
  const snug=sink((...q)=>{
   empty(uv(q),gap,room+' '+kind,.0003)
   for(const p of q)if(p[1]<y-.06&&p[1]>=y-c.deck-.002)for(let i=0;i<4;i++){
    const j=i%2,t=p[j?0:2]
    if(t>gap[1-j]+.01&&t<gap[3-j]-.01&&abs(p[2*j]-gap[i])<.004)reach[i]++
   }
  })
  recipe(st.plan,name).cut(snug)
  assert(reach.every(k=>k>2),'missing trimmer or header '+reach)
  st.reload();assert.deepEqual(digest(recipe(st.plan,name).cut),snug.result())
  st.do({do:'floor',room,kind:'planks'});st.do({do:'levels',home,kind:'slope'})
  assert.deepEqual(digest(recipe(st.plan,name).cut),plain)
  console.log(room,kind,'removed',oldHits,'crossing triangles')
 }
}

function roofs(home){
 const c=found[home],st=session(),axis=c.ridge==='x'?0:2
 const list=Object.keys(c.open).filter(k=>k.includes('.sky.'))
 const L=lay(home),names=['Poles ','Bedding ','Slabs ','Closed roof '].map(n=>n+home)
 if(c.roof.cloth)names.push('Torn cloth')
 const original=names.map(n=>digest(recipe(found,n).cut))
 assert.deepEqual(original[0],digest(p=>rafters(p,c)))
 assert.deepEqual(original[1],digest(p=>bed(p,c,home,.18)))
 assert.deepEqual(original[2],digest(p=>{for(const s of there(found,home))plate(p,L.sides[s.side],s,.18)}))
 const oldKeys=names.map(n=>key(found,n))
 const otherName='Poles '+other(home),otherKey=key(found,otherName)
 for(const slot of list)st.do({do:'open',slot,size:c.open[slot].size})
 assert.equal(key(st.plan,otherName),otherKey)
 const sky=roofLights(st.plan[home])
 assert.equal(sky.length,2)
 // Invert the roof using a measured pitch basis. A ray starts below a
 // rafter and goes out normal to the pane, including the sag of the ridge.
 const rays=sky.map(({f})=>{
  const o=f.at(0,0,0),j=2-axis
  const pitch=c.pitch*Math.PI/180,C=Math.cos(pitch)*(f.side?-1:1),S=Math.sin(pitch)
  const v=p=>C*(p[j]-o[j])+S*(p[1]-o[1])
  const uv=p=>{const u=p[axis]-o[axis];return [u,f.V*v(p)/v(f.at(u,f.V,0))]}
  const q=list.map(k=>c.open[k]).find(q=>f.uv(...q.at)[1]<=f.V)
  const [x,y]=f.uv(...q.at),w=q.size[0]/2,h=q.size[1]/2
  return {f,uv,rect:[x-w,y-h,x+w,y+h]}
 })
 const wallNames=home==='sole'?['S.pass','S.field']:['F.valley','F.hill']
 function walls(plan,stone){
  const all=stone?books(plan,home):null
  for(const {f,rect,uv} of rays){
   const id=wallNames[f.side],p=recipe(plan,'Wall '+id)
   const probe=(...q)=>empty(q.map(uv),rect,'wall head '+id,.002)
   const put=pile(),see=pile()
   p.cut(put,see)
   for(const body of [put,see]){
    const {position,normal,color,grain}=body.done()
    for(const a of [position,normal,color,grain])if(a)assert(a.every(Number.isFinite))
    for(let i=0;i<position.length;i+=9)probe(position.subarray(i,i+3),position.subarray(i+3,i+6),position.subarray(i+6,i+9))
   }
   if(stone){
    const book=all.get(id),k=home==='sole'?2:0
    for(const e of book.list)if(e.box?.[3]>c.eave-.32||e.kind==='block')inspect(e,probe)
    assert.equal(book.list.some(e=>!!e.trims),k===2)
    const unchanged=book.list.filter(e=>!e.trims)
    again(book,c);assert(book.list.every((e,i)=>e===book.base[i]))
    assert(unchanged.length>book.list.length*.9)
   }
  }
 }
 walls(st.plan,true)
 function scan(plan,i){
  const n=names[i],piece=recipe(plan,n)
  const probe=sink((...q)=>{
   for(const {uv,rect} of rays)empty(q.map(uv),rect,n,.003)
  })
  const meta=piece.cut(probe)
  assert(probe.count>0)
  if(i===2){
   const ids=there(plan,home).map(s=>s.n);assert.deepEqual(meta.slabs,ids)
   let next=0
   for(const [i,s] of meta.pieces.entries()){
    assert.equal(s.n,ids[i]);assert.equal(s.from,next)
    assert(s.count>=3&&s.count%3===0);next+=s.count
   }
   // After the numbered slabs come the fixed laps, which no hand takes out.
   const laps=sink(()=>{});cover(laps,plan,home,'S',roofLights(plan[home]),[],1)
   assert.equal(next,probe.count-laps.count)
  }
  return probe.result()
 }
 const open=names.map((name,i)=>{
  assert.notEqual(key(st.plan,name),oldKeys[i])
  return scan(st.plan,i)
 })
 for(const {f,rect} of rays){
  const lip=home==='sole'?-.05:0
  const shapes=shut(st.plan,home,f.side,there(st.plan,home));assert(shapes.length>10)
  for(const poly of shapes){
   const p=poly.map(([u,v])=>[u-lip,v])
   for(let i=2;i<p.length;i++)empty([p[0],p[i-1],p[i]],rect,'roof mask')
  }
 }
 st.reload();names.forEach((_,i)=>assert.deepEqual(scan(st.plan,i),open[i]))
 for(const slot of list)st.do({do:'close',slot})
 st.reload()
 names.forEach((name,i)=>{
  assert.equal(key(st.plan,name),oldKeys[i])
  assert.deepEqual(digest(recipe(st.plan,name).cut),original[i])
 })
 // Only the replaced length of the old ridge should disappear.
 const start=c.box[axis/2],end=c.box[axis/2+2],mid=(start+end)*.5
 const center=(c.box[1-axis/2]+c.box[3-axis/2])*.5
 const peak=L.sides[0].at(0,L.sides[0].V,0)[1]
 for(const kind of ['half','new']){
  st.do({do:'beam',home,kind,posts:true,at:1})
  let kept=0,tips=0
  const beam=sink((...q)=>{
   for(const p of q)if(abs(p[2-axis]-center)<.09&&p[1]<peak-.188){
    const t=p[axis]
    if(t>start+.006&&t<(kind==='half'?mid:end)-.006)assert.fail('retained ridge '+p)
    if(t>mid+.01&&t<end-.01)kept++
    if(t<start-.02||t>end+.02)tips++
   }
  })
  recipe(st.plan,names[0]).cut(beam)
  assert(tips>0);assert.equal(kept>0,kind==='half')
  const p=recipe(st.plan,'Ridge core '+home)
  assert(p.dark&&p.solid)
  const span=[]
  p.cut({box(...b){span.push(b[axis],b[axis+3])}})
  assert.deepEqual(span,[start,kind==='half'?mid:end])
  st.reload();assert.deepEqual(digest(recipe(st.plan,names[0]).cut),beam.result())
 }
 st.do({do:'strip',home})
 st.do({do:'frame',home,kind:'ring'})
 st.do({do:'skin',home,under:'boards'})
 for(const slot of list)st.do({do:'open',slot,size:c.open[slot].size})
 for(const face of c.firm.faces)st.do({do:'upper',face,kind:'boards'})
 walls(st.plan,false)
 const sarking='Sarking '+home
 for(const piece of [sarking,names[0]]){
  const p=recipe(st.plan,piece)
  assert(p.solid)
  p.cut(sink((...q)=>{for(const {uv,rect} of rays)empty(q.map(uv),rect,piece,.004)}))
 }
 for(const {f,rect} of rays){
  const shapes=shut(st.plan,home,f.side,[]);assert(shapes.length>=4)
  for(const poly of shapes){
   const p=poly.map(([u,v])=>[u+(home==='sole'?.05:0),v])
   for(let i=2;i<p.length;i++)empty([p[0],p[i-1],p[i]],rect,'boarded mask')
  }
 }
 st.do({do:'skin',home,slabs:home==='sole'?'0-245':'0-314',under:'boards'})
 st.reload();walls(st.plan,false)
 names.slice(0,4).forEach((_,i)=>scan(st.plan,i))
 console.log(home,'roof conservation',original.map(e=>e[0]),'cut',open.map(e=>e[0]))
}

function niches(home){
 const S=home==='sole',id=S?'S.cross':'F.pass',c=found[home],n=c.niche
 const wall=recipe(found,'Wall '+id),book=books(found,home).get(id)
 const dir=S?0:2,base=c.rooms[n.room].box[S?1:2]
 const face=p=>[p[dir]-n.at,p[1]-n.y],depth=p=>S?base-p[2]:p[0]-base
 const throat=[-.043,-.043,.043,.043],liner=[-.045,-.26,.515,.16]
 let backs=0,front=0
 function test(...q){
  const d=q.map(depth),p=q.map(face)
  if(max(...d)>.0001&&min(...d)<.209)empty(p,liner,id+' liner',.002)
  if(min(...d)<.209)empty(p,throat,id+' throat')
  if(min(...d)>.21&&max(...d)<.24&&overlaps(...p,throat))backs++
  if(min(...d)<.015&&overlaps(...p,[.2,.03,.35,.15]))front++
 }
 wall.cut(sink(test),sink(test))
 assert(backs&&front)
 assert(book.list.filter(e=>e.trims).length>0)
 for(const e of book.list)if(e.of.level===1||e.slot)inspect(e,test)
 const st=session()
 st.do({do:'open',slot:S?'S.valley.hay':'F.pass.gable',size:S?[.8,1]:[.4,.36],posts:true})
 st.reload();again(book,st.plan[home])
 recipe(st.plan,'Wall '+id).cut(sink(test),sink(test))
 for(const e of book.list)if(e.trims||e.region)inspect(e,test)
 console.log(id,'blind recess checked')
}

// The nominated skylights lie between bedding runs. Put a copy across an
// end wall for this isolated stone-cutting case, without changing any save.
function bedding(home){
 const plan=structuredClone(found),c=plan[home],F=home==='faggio'
 const o=c.open[F?'F.sky.valley':'S.sky.pass']
 o.leaf='sky';if(F)o.at[1]=-6.37;o.at[F?0:1]=c.box[F?0:1]+.48
 const [{f,rect}]=roofLights(c),mid=(c.box[F?1:0]+c.box[F?3:2])/2
 const v=f.at(0,1,0).map((x,j)=>x-f.at(0,0,0)[j])
 const uv=p=>{const d=f.at(0,0,0);return [p[F?0:2]-d[F?0:2],v.reduce((a,x,j)=>a+x*(p[j]-d[j]),0)]}
 let old=0
 const hit=(...p)=>(p[0][F?2:0]>mid)===(f.side===1)&&overlaps(...p.map(uv),rect)
 bed(sink((...p)=>{if(hit(...p))old++}),c,home,.18)
 assert(old>0)
 const test=sink((...p)=>assert(!hit(...p),'bedding in opening'))
 recipe(plan,'Bedding '+home).cut(test)
 assert(test.count>0);console.log(home,'bedding fixture removed',old,'crossing triangles')
}

// Optional director records are external data. A fixture rejection stays
// visible. Check the minimal proposed correction in a private copy only.
function references(path){
 const {homes:examples,also}=JSON.parse(readFileSync(path,'utf8'))
 for(const [name,goal] of Object.entries({...examples,...also})){
  const {bad,plan}=faults(goal,{strict:true})
  if(bad.length){
   assert.equal(name,'box')
   assert.deepEqual(bad,[['pier',{do:'fire',room:'S.hill',kind:'cook',at:[2.8,-5.2,3.3,-4.7],base:'slabs'}]])
   const copy=structuredClone(goal)
   copy.sole.fires.find(f=>f.room==='hill'&&f.kind==='cook').base='pier'
   assert.deepEqual(faults(copy,{strict:true}).bad,[])
   console.log('box has the known cook/slabs rejection. The in-memory pier correction passed.')
  }
  for(const home of homes){
   const c=plan[home]
   if(c.upper?.pane)wallProbe(plan,home)
   for(const id of Object.keys(c.walls)){
    const put=pile(),see=pile()
    recipe(plan,'Wall '+id).cut(put,see)
    assert(put.done().position.every(Number.isFinite))
    assert(see.done().position.every(Number.isFinite))
   }
   if(c.roof.state!=='gone')assert(digest(recipe(plan,'Poles '+home).cut)[0]>0)
  }
  console.log(name,'accepted wall and pole recipes checked')
 }
}

for(const home of homes){panes(home);floors(home);roofs(home);bedding(home);niches(home)}
if(process.argv[2])references(process.argv[2])
console.log('Framing passed',stats,'peak KiB',process.resourceUsage().maxRSS)
