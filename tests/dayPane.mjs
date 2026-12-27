// node tests/dayPane.mjs [phone]
// Real deeds, in-memory save, actual masonry / roof cut recipes and daylight.
// No page, renderer, audio, draw calls or physics world.
import assert from 'node:assert/strict'
import * as T from 'three'
const phone=process.argv.includes('phone')
globalThis.casaPhone=phone
const {make,light,slots,slopes,DOTS,PANES}=await import('../src/daylight.js')
const {found,GLASS}=await import('../src/plans.js')
const {openStore}=await import('../src/store.js')
const {shut}=await import('../src/day/houses.js')
const {roofLights}=await import('../src/day/frameRoof.js')
const {there}=await import('../src/slabs.js')
const {sun,wallHead}=await import('../src/site.js')
const {abs,min,max,hypot,cos,sin,PI}=Math
const near=(a,b,e=1e-6)=>assert.ok(abs(a-b)<=e,a+' differs from '+b)
const homes=['sole','faggio'],gable={sole:'S.valley',faggio:'F.wood'},top={sole:'view',faggio:'up'}
function session(){
 let data
 const box={getItem(){return data},setItem(k,v){data=v}}
 let s=openStore({box})
 return {get plan(){return s.plan},do(...ds){for(const deed of ds)assert.ok(s.deed({...deed,by:1}),JSON.stringify(deed))},
 reload(){const before=s.plan;assert.ok(s.write());s=openStore({box});assert.ok(s.load());assert.deepEqual(s.plan,before);return s.plan}}
}
const V=(...p)=>new T.Vector3(...p)
function bench(plan){
 const now={month:10,day:7,hour:10,at:.37,season:'autumn',whiteout:0}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,phone?390/844:1360/784,.05,400),names=new Map()
 const game={scene,camera,renderer:{shadowMap:{}},journey:{now},name(id,o){if(o){o.name=id;names.set(id,o)}else names.delete(id);return o},find:id=>names.get(id)}
 camera.position.set(2,1.4,-6.6);camera.lookAt(3,1,-9)
 const part=make(game,plan,{air:null}),d=game.daylight
 return {d,now,camera,game,room:(home,name=top[home])=>d.rooms().find(r=>r.home===home&&r.name===name),refresh(p){part.refresh({},p)},
 tick(n=180){for(let i=0;i<n;i++)part.tick(1/60)},dispose(){part.dispose()}}
}
const skyOf=home=>Object.keys(found[home].open).filter(id=>id.includes('.sky.'))
const skylights=home=>skyOf(home).map(slot=>({do:'open',slot,size:found[home].open[slot].size}))
const strip=home=>[{do:'strip',home},{do:'frame',home,kind:'ring'},{do:'beam',home,at:1,kind:'new'},{do:'skin',home,under:'boards'}]
const upper=(face,kind)=>({do:'upper',face,kind})
const walls=(home,kind)=>found[home].firm.faces.map(face=>upper(face,face===gable[home]?kind:'stone'))

const slot=(r,id)=>r.openings.find(o=>o.id===id)
const area=o=>(o.tiles||[[0,0,2*o.hu,2*o.hv]]).reduce((a,[l,b,r,t])=>a+(r-l)*(t-b),0)
const source=(r,id)=>r.sets.find(s=>s.id===id)
const sample=(r,p,n)=>{const q=r.at(V(...p),V(...n));return .3*q[0]+.6*q[1]+.1*q[2]}
const surface=(r,p,n)=>{
 let best=Infinity,j=-1
 for(let i=0;i<r.N;i++){
  const d=(r.nodes[3*i]-p[0])**2+(r.nodes[3*i+1]-p[1])**2+(r.nodes[3*i+2]-p[2])**2
  if(d<best){best=d;j=i}
 }
 return j+n*r.N
}
const plateFlux=r=>{
 // D holds the incoming irradiance before bounce. Subtracting the
 // diffuse plates isolates the area-weighted direct solar contribution.
 let total=0
 for(let i=0;i<r.P;i++){
  let flux=r.D[i*3]
  for(const s of r.sets)flux-=s.plates[i*3]*s.a[0]+s.plates[i*3+1]*s.b[0]+s.plates[i*3+2]*s.e[0]
  total+=flux*r.plates[i].A
 }
 return total
}
const cpuMask=(id,u,v)=>{
 const {data,width}=light.dayGaps.value[0].image,q=slots.get(id)
 return data[(q.y+Math.floor(v*DOTS))*width+q.x+Math.floor(u*DOTS)]
}
const records=r=>{
 const a=light.dayBox.value,j=r.k*28+14,out=[]
 assert.ok(a[j]+a[j+1]<=PANES)
 for(let i=a[j];i<a[j]+a[j+1];i++)out.push(light.dayPane.value.slice(i*12,i*12+12))
 return out
}
const coverHome=(b,plan,home)=>{
 const list=plan[home].roof.under==='boards'?[]:there(plan,home)
 return [0,1].map(i=>b.d.roof(home,i,shut(plan,home,i,list)))
}
function stable(b,plan){
 b.refresh(plan);b.tick()
 for(const r of b.d.rooms()){
  assert.ok(!r.stale&&r.ready&&!r.dirty)
  assert.equal(r.sets.length,new Set(r.sets.map(o=>o.id)).size,'duplicate sources')
  assert.ok(Number.isFinite(r.mean)&&r.mean>0)
 }
}
const snapshot=r=>[r.mean,...r.openings.map(o=>area(o)),...r.light.filter((_,i)=>i%733===0)]
const equal=(a,b,e=1e-6)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)near(a[i],b[i],e)}
const at=(b,h,time,month=6)=>{b.now.month=month;b.now.hour=time;b.tick(120);return plateFlux(b.room(h))}
const signs=(o,axis,out)=>{assert.equal(o.axis,axis);assert.equal(o.side,1);near(o.out,out);near(o.in,out+.55)}
const seam=[{u:0,v:0,w:.4,h:.4}]

assert.ok((light.dayBox.value.length+light.dayPane.value.length+light.dayRoof.value.length)/4<=115)
assert.ok(T.ShaderChunk.lights_pars_begin.includes('dayRoof[int(-d.w)-1]'))
assert.equal(T.UniformsUtils.clone(T.ShaderLib.standard.uniforms).dayRoof.value,light.dayRoof.value)

function wallLight(home){
 const S=home==='sole',face=gable[home],id=face+'.upper',old=S?'S.valley.hay':'F.wood.light'
 const c=found[home],g=GLASS[face],axis=S?2:0,deep=S?-9:-7.8
 const s=session()
 s.do(...strip(home))
 const b=bench(s.plan),r=b.room(home),next=b.room(S?'faggio':'sole')
 coverHome(b,s.plan,home);b.tick()
 const other=snapshot(next)
 const changed=()=>stable(b,s.plan)
 assert.equal(slot(r,id).kind,'hole')
 const lower=b.room(home,S?'low':'down')
 assert.ok(!lower.openings.some(o=>o.id.endsWith('.upper')))
 const w=c.rooms[top[home]].box
 const width=w[3-axis/2]-w[1-axis/2],rise=Math.tan(c.pitch*PI/180)
 const H=wallHead(c,(c.box[0]+c.box[2])/2,(c.box[1]+c.box[3])/2)
 near(area(slot(r,id)),width*(H-c.firm.y-.25*width*rise))
 assert.ok(!slot(r,S?'S.valley.eye':'F.valley.eye'))
 assert.ok(slot(r,S?'S.in.door':'F.pass.door'))
 if(S){
  assert.ok(!slot(b.room(home,'hill'),id))
  assert.ok(slot(b.room(home,'hill'),'S.pass.upper'))
  assert.ok(slot(r,'S.pass.upper'))
  assert.ok(!slot(b.room(home,'hill'),'S.hill.upper'))
 }
 const openMean=r.mean
 // Close only the broad face. The other two faces still admit sky.
 s.do(upper(face,'boards'));changed()
 assert.equal(slot(r,id),undefined)
 assert.ok(slot(r,S?'S.field.upper':'F.valley.upper'))
 assert.ok(r.mean<openMean)
 if(S)near(area(slot(r,'S.valley.eye')),.105)
 s.do(...walls(home,'stone'));changed()
 const dark=r.mean
 assert.ok(!r.openings.some(o=>o.id.endsWith('.upper')))
 b.d.fill(old,seam);b.tick();near(r.holes.get(old).list[0].A,.096)
 s.do(upper(face,'glass'));changed()
 const o=slot(r,id),lit=r.mean
 signs(o,axis,deep)
 assert.equal(o.kind,'pane');near(o.share,.8);near(o.least,.8)
 near(area(o),2.10);near(o.at,(g.at[0]+g.at[1])*.5);near(o.y,(g.y[0]+g.y[1])*.5)
 assert.equal(o.pic,null)
 assert.ok(lit>dark*2)
 const set=source(r,id),n=axis*2+1,spot=(d)=>S?[o.at,o.y,o.in+d]:[o.in+d,o.y,o.at]
 const nearAt=surface(r,spot(.48),n),farAt=surface(r,spot(2.1),n),back=surface(r,spot(.48),n-1)
 const total=i=>set.sky[i]+set.low[i]+set.wall[i]
 near(set.k,.8);assert.ok(total(nearAt)>.20&&total(nearAt)>2*total(farAt))
 near(total(back),0)
 const normal=S?[0,0,-1]:[-1,0,0]
 assert.ok(sample(r,spot(.48),normal)>sample(r,spot(2.1),normal))
 if(S){
  // 50 mm x 350 mm shared by the old eye and the new pane.
  const eye=slot(r,'S.valley.eye'),hay=slot(r,old)
  near(eye.at+eye.hu,2.35);near(area(eye),.0875);near(area(eye)+area(o),2.1875)
  near(area(hay),.62);assert.equal(hay.pic.panels.length,2)
  near(r.holes.get(old).list.reduce((a,x)=>a+x.A,0),.078)
  assert.equal(cpuMask(old,.55,.55),0)
  assert.equal(cpuMask(old,.55,.35),255)
  assert.equal(cpuMask(old,.32,.55),255)
  const masks=records(r).filter(a=>a[11]>0)
  assert.equal(masks.length,2)
  assert.ok(masks.every(a=>a[0]+a[3]<=2.35001||a[1]+a[7]<=.45001))
 }else{
  assert.equal(slot(r,old),undefined)
  assert.ok(!r.holes.has(old));assert.equal(cpuMask(old,.225,.25),0)
  assert.equal(records(r).filter(a=>a[11]>0).length,0)
 }
 equal(snapshot(next),other)
 const before=snapshot(r)
 s.reload();changed()
 equal(snapshot(r),before);assert.equal(slot(r,id),o)
 equal(snapshot(next),other)
 // A cold save must acquire the same light without replaying an edit.
 b.dispose()
 const cold=bench(s.plan);coverHome(cold,s.plan,home);cold.d.fill(old,seam);cold.tick()
 equal(snapshot(cold.room(home)),before,.00002)
 cold.dispose()
 console.log(face,'open, stone, pane means',...[openMean,dark,lit].map(x=>x.toFixed(5)))
}
for(const home of homes)wallLight(home)

function switching(home){
 const S=home==='sole',h=S?'faggio':'sole',face=gable[home],id=face+'.upper'
 const old=S?'S.valley.hay':'F.wood.light',eye=S?'S.valley.eye':'F.valley.eye'
 const s=session(),c=found[home]
 s.do(...strip(home),...walls(home,'glass'))
 const b=bench(s.plan),r=b.room(home),changed=()=>stable(b,s.plan)
 coverHome(b,s.plan,home);b.tick()
 const lit=snapshot(r),pane=slot(r,id)
 b.d.mix(id,0);b.d.mix(id,1);b.tick();near(pane.share,.8)
 s.do({do:'open',slot:old,size:c.open[old].size,posts:true});changed()
 if(S){
  near(area(slot(r,old)),.62)
  near(area(slot(r,id))+area(slot(r,old))+area(slot(r,eye)),2.8075)
  assert.ok(r.mean>lit[0])
 }else equal(snapshot(r),lit)
 s.do({do:'leaf',slot:old,leaf:'board'});changed()
 b.d.mix(old,.37);b.tick()
 if(S)near(slot(r,old).share,.37)
 s.do(upper(face,'boards'));changed()
 assert.ok(!slot(r,id));near(slot(r,old).share,.37)
 near(area(slot(r,old)),c.open[old].size[0]*c.open[old].size[1])
 near(area(slot(r,eye)),S?.105:.34*.38)
 b.d.mix(old,0);b.d.fill(old,[{u:0,v:0,w:.10,h:.10}])
 b.tick()
 const at=c.open[old].size.map(v=>v*.5)
 assert.equal(cpuMask(old,...at),255)
 // Same bounding box, different polygon. The old mask must be replaced.
 b.d.fill(old,[{u:0,v:0,w:.10,h:.10,pts:[[-.05,-.05],[-.03,-.05],[-.05,-.03]]}])
 assert.equal(cpuMask(old,...at),0)
 b.d.fill(old,null);assert.equal(slot(r,old).pic,null)
 s.do({do:'close',slot:old});changed()
 b.d.fill(old,seam);b.tick()
 if(!S){
  near(slot(r,old).y+slot(r,old).hv,c.firm.y)
  assert.ok(!r.holes.has(old))
  near(slot(r,'F.hill.hatch').hv,.275)
 }
 s.do(upper(face,'glass'));changed()
 assert.ok(slot(r,id));assert.ok(!slot(r,old)||slot(r,old).pic.panels.length===2)
 const glassAgain=snapshot(r)
 // Interrupt work on one material with the next deed. Only the current
 // aperture may reach the live room or its mask.
 for(const kind of ['stone','boards','glass']){
  s.do(upper(face,kind));b.refresh(s.plan);b.tick(1)
 }
 b.tick();equal(snapshot(r),glassAgain)
 s.do(upper(face,'stone'));changed()
 assert.equal(slot(r,id),undefined)
 near(area(slot(r,eye)),S?.105:.1292)
 assert.equal(slot(r,old).pic.panels.length,1)
 assert.equal(cpuMask(old,...at),255)
 near(r.holes.get(old).list[0].A,.096)
 const restored=snapshot(r)
 s.do(...strip(h),...walls(h,'glass'))
 s.reload();changed()
 assert.equal(slot(b.room(h),gable[h]+'.upper').kind,'pane')
 equal(snapshot(r),restored);b.dispose()
}
for(const home of homes)switching(home)
console.log('Retained openings, leaf angles, mask changes, interrupted refits and pane transfer passed')

function beamCheck(home){
 const s=session(),S=home==='sole',face=gable[home]
 s.do(...strip(home),...walls(home,'glass'))
 // Isolate the direct solar term from every normal slot on this floor.
 for(const [slot,o] of Object.entries(found[home].open)){
  if(o.room===top[home]&&!Array.isArray(o.at)&&o.leaf!=='filled')s.do({do:'close',slot})
 }
 const b=bench(s.plan),t=S?6:17,back=S?12:8,graze=S?9:13
 coverHome(b,s.plan,home);b.tick()
 const clear=at(b,home,t),sunward=sun(6,t).dir
 assert.ok(clear>.2)
 const h=b.d.hour(),directLimit=2.1*.8*-sunward[S?2:0]*h.sun*h.sunHue[0]
 assert.ok(clear<=directLimit+.0001)
 near(at(b,home,back),0,.00001)
 near(at(b,home,graze),0,.00001)
 s.do(upper(face,'boards'));stable(b,s.plan)
 near(at(b,home,t),0,.00001)
 s.do(upper(face,'glass'));stable(b,s.plan)
 near(at(b,home,t),clear,.0001)
 b.dispose()
 console.log(face,'June hour',t,'solar response',clear.toFixed(4),'back, grazing and boards zero')
}
for(const home of homes)beamCheck(home)

function ceiling(home){
 const s=session(),S=home==='sole'
 s.do(...strip(home),...walls(home,'stone'))
 const b=bench(s.plan),slopesHere=slopes(home,s.plan[home]),ids=skyOf(home)
 const base=coverHome(b,s.plan,home)
 b.tick()
 for(const list of base)assert.ok(!list.length,'boarding must close the whole ridge')
 const on=()=>{b.refresh(s.plan);const list=coverHome(b,s.plan,home);b.tick();return list}
 s.do(...skylights(home))
 const masks=on()
 const index=i=>(S?2:0)+i
 const expected=new Map()
 for(const id of ids){
  const o=s.plan[home].open[id],r=b.room(home,o.room)
  const i=masks.findIndex(list=>list.some(g=>g.pane?.id===id))
  assert.ok(i>=0)
  const list=masks[i],q=slopesHere[i]
  assert.ok(list.length>4&&list.every(h=>h.pane?.id===id))
  assert.deepEqual(r.holes.get('roof'+i).list,list)
  if(S)assert.ok(!b.room(home,r.name==='view'?'hill':'view').holes.has('roof'+i))
  const A=list.reduce((a,h)=>a+h.A,0),p=[0,1,2].map(k=>list.reduce((a,h)=>a+h.at[k]*h.A,0)/A),n=list[0].n
  near(A,.77,.011)
  near(p[0],o.at[0],.006);near(p[2],o.at[1],.006);near(p[1],wallHead(s.plan[home],p[0],p[2]),.0001)
  const angle=found[home].pitch*PI/180
  near(n[1],-cos(angle));near(n[S?0:2],sin(angle)*(i?-1:1))
  const actual=roofLights(s.plan[home]).find(g=>g.f.side===i)
  const [u0,v0,u1,v1]=actual.rect,lip=q.len-actual.f.len
  const rect=[u0+lip,v0,u1+lip,v1]
  equal(light.dayRoof.value.subarray(index(i)*4,index(i)*4+4),rect)
  assert.ok(records(r).some(p=>p[11]===-index(i)-1))
  const u=(rect[0]+rect[2])/2,v=(rect[1]+rect[3])/2
  assert.equal(cpuMask(home+i,u,v),255);assert.equal(cpuMask(home+i,u+.43,v),0)
  const name='roof'+i,set=source(r,name)
  const ray=d=>p.map((a,k)=>a+d*n[k])
  const flux=(d,side=2,offset=0)=>{const v=ray(d);v[S?2:0]+=offset;return set.sky[surface(r,v,side)]}
  const a=flux(.54),b1=flux(.91),c=flux(1.62)
  assert.ok(a>b1&&b1>c&&a>3*c&&c>0)
  near(flux(.91,3),0);assert.ok(flux(.54,2,1.2)<a*.15)
  expected.set(id,{i,u,v,area:A,close:a})
  // A real cover in the mask wins even if the plan still says glass.
  const mask=shut(s.plan,home,i,[]),blind=[[u-.5,v-.65],[u+.5,v-.65],[u+.5,v+.65],[u-.5,v+.65]]
  b.d.roof(home,i,[...mask,blind]);b.tick()
  assert.equal(cpuMask(home+i,u,v),0);assert.equal(source(r,name),undefined)
  b.d.roof(home,i,mask);b.tick()
  near(source(r,name).sky[surface(r,ray(.54),2)],a)
  console.log(id,'area',A.toFixed(4),'near / mid / far',...[a,b1,c].map(x=>x.toFixed(4)))
 }
 // A reload and a change of one sky panel must leave the other intact.
 s.reload();on()
 for(const id of ids){
  const {i,u,v}=expected.get(id),other=expected.get(ids.find(k=>k!==id))
  s.do({do:'close',slot:id})
  const dark=on()
  assert.equal(cpuMask(home+i,u,v),0)
  assert.ok(!dark[i].length)
  equal(light.dayRoof.value.subarray(index(i)*4,index(i)*4+4),[0,0,0,0])
  assert.equal(cpuMask(home+other.i,other.u,other.v),255)
  near(dark[other.i].reduce((a,h)=>a+h.A,0),other.area)
  s.do({do:'open',slot:id,size:[.6,.9]})
  const again=on()
  near(again[i].reduce((a,h)=>a+h.A,0),.54,.011)
  s.do({do:'open',slot:id,size:found[home].open[id].size});on()
 }
 s.do({do:'skin',home,under:'boards',slabs:S?'0-245':'0-314'})
 const tiled=on()
 for(const [id,{i,area}] of expected){
  near(tiled[i].reduce((a,h)=>a+h.A,0),area)
  assert.ok(tiled[i].every(h=>h.pane?.id===id))
 }
 b.dispose()
}
for(const home of homes)ceiling(home)
