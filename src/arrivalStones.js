import * as T from 'three'
import {slab,weathered,dice} from './craft.js'
import {islands} from './carve.js'
import {ground} from './world.js'

// Fallen schist, the loose crown of the ruined walls, and the three hewn
// beams that came down with the roof. One stone at a time, and nobody has
// looked under any of them for eighty years.
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0),{clamp}=T.MathUtils
export function stones({game,state:s,hands,world,sound,shop,field,carve,make}){
 const {goods,trace,under,appear,bed}=field,{kit}=shop,{scene}=game
 const doing=(id,n)=>o=>o.id===id&&(n==null||s.farm?.[id]===n)
 function stone(id,[w,h,d],seed,homes,{tone=0xb3aa95,moss=.6,find,kind,busy,floor=null,mark=true,...o}={}){
  const k=kit(),r=dice(seed*733+11),pal=[0xb4ac96,0x9c9a86,0xa9a493,0xa08f79,0x8f9390]
  k.add('stone',weathered(pal[seed%5],r,{moss,h}),slab(w,h,d,r,{cuts:6+seed%4,detail:Math.max(w,d)>.3?5:4}))
  const t=goods(id,k.done('Loose schist'),{material:'stone',mass:clamp(w*h*d*2100,.4,18),hold:[.1,-.34,-.6-.3*w],...o},homes,{busy,seat:.72,mark:mark?{kind:'earth',floor}:null})
  t.lie=true;if(kind||find)under(t,{kind,find,floor})
  return bed(t)
 }

 // ── The slide above the tent site ────────────────────────────────────
 // Eighteen lie loose on top. The rest wait for the clearing work.
 const slide=()=>!!s.farm&&s.farm.clear<=2,busy=doing('clear',2),r=dice(5077),laid=[]
 const finds=[['coin','coin'],['hinge','hinge'],['shard','shard'],['shoe','shoe']]
 const lives=['beetle','louse',null,'worm','louse','slowworm',null,'beetle','louse','salamander','worm',null,'louse','beetle',null,'louse','worm',null]
 const spots=[[4.35,3.55],[4.75,4.35],[5.3,4.75],[5.95,4.92],[6.6,4.7],[7.2,4.35],[7.6,3.75],[4.05,2.95],[4.55,3.95],[6.25,4.45],[5.55,4.3],[7.05,3.75],[3.75,2.3],[5.0,3.75],[6.9,5.05],[4.9,4.95],[8.05,3.2],[5.85,5.45]]
 spots.forEach(([x,z],i)=>{
  const w=.22+.2*r(),d=w*(.62+.3*r()),h=.055+.075*r(),yaw=r()*6.28
  const buried=[1,4,8,14].indexOf(i),kindHere=lives[i]
  let find=null
  if(buried>=0){
   const [kindOf,name]=finds[buried],id='old '+name;let own=null
   find=make.finds[kindOf](id,[[()=>slide()&&!!own?.uncovered,[x,ground(x,z)+.006,z],yaw*1.7]]);const k=s.things?.['fallen stone '+i];own=find;own.uncovered=!!k&&(!!k[7]||Math.hypot(k[0]-x,k[2]-z)>.09)
  }
  // A few have slid over one another and lie a little out of true.
  const tilt=new T.Quaternion().setFromEuler(new T.Euler((r()-.5)*.12,yaw,(r()-.5)*.12,'YXZ'))
  const t=stone('fallen stone '+i,[w,h,d],i,[[slide,[x,ground(x,z)+.004,z],tilt]],{kind:kindHere,find,busy})
  if(find){const was=t.taken;t.taken=()=>{was();find.uncovered=true;t.opened=1};t.keep=()=>t.opened||0;t.restore=v=>{t.opened=v||0}}
  laid.push(t)
 })
 // Two larger ones only tip. Look under, let go, and they drop back.
 function lifter(id,[w,h,d],x,z,yaw,seed,when,{kinds=['louse','beetle'],find=null,busy}={}){
  const g=new T.Group(),k=kit(),q=dice(seed*97),y=ground(x,z)-.03,c=Math.cos(yaw),e=Math.sin(yaw)
  const geo=slab(w,h,d,q,{cuts:9});geo.translate(0,0,d*.44);k.add('stone',weathered(0xa8a292,q,{moss:.8,h}),geo);k.done('Heavy schist',g)
  g.position.set(x-e*d*.44,y,z-c*d*.44);g.rotation.y=yaw;scene.add(g)
  const mark=trace('earth').lay(x,z,w*1.05,d*1.05,yaw),shade=trace('shade').lay(x,z,w*1.3,d*1.3,yaw);let seen=0
  const t=hands.hinge(id,g,{axis:V(-1,0,0).applyAxisAngle(UP,yaw),min:0,max:.92,mass:3.4,friction:.6,bounce:.04,material:'stone',size:w,when,creak:null,reach:2.5,cursor:'open',sounds:{start:()=>hands.scrape('stone',.9,w,hands.pan(g.position),hands.near(g.position)),stop:v=>{const p=V(x,y,z);hands.knock('stone','turf',Math.min(1,v*2.4),w,hands.pan(p),hands.near(p));sound('schist',.4*v*hands.near(p),{pan:hands.pan(p)});world.emit('soil',{at:V(x+e*d*.4,y+.05,z+c*d*.4),n:8,dir:UP,speed:.6,spread:.9})}},gust:()=>-7.5*Math.cos(t.value)})
  t.tick=()=>{field.weigh(t);mark.show(t.shown&&t.value>.03?.95:0);shade.show(t.shown?.85*(1-t.value):0)
   if(t.value>.3&&!seen){seen=1;if(find&&!find.uncovered){find.uncovered=true;t.opened=1;hands.store(t);appear(find)}field.reveal(kinds[Math.random()*kinds.length|0],V(x,y+.03,z))}else if(t.value<.02)seen=0}
  t.tap=()=>{t.v=t.value<.4?3.1:-2;hands.physics.movers.add(t);t.moving=true;t.sounds.start();return true}
  t.keep=()=>t.opened||0;t.restore=v=>{t.opened=v;t.value=0;t.pose(0)}
  // Gone things do not tick, but what they left on the ground must go too.
  world.rules.push(()=>{if(!t.shown){mark.show(0);shade.show(0)}})
  if(busy)t.work=o=>!busy(o);return t
 }
 lifter('heavy stone 0',[.62,.13,.46],4.18,4.62,.7,3,slide,{busy,kinds:['slowworm','beetle']})
 lifter('heavy stone 1',[.56,.15,.44],7.35,5.0,-.6,8,slide,{busy,kinds:['louse','salamander']})

 // ── The ruined walls ─────────────────────────────────────────────────
 // Take the crown stones out of the wall itself, moss, houseleek and all.
 const wall=[],T0=performance.now()
 const houses=[['A',-3,0,.79],['B',-15,-8,-.22]]
 const near=(m,x,z)=>{const p=V().setFromMatrixPosition(m.matrixWorld);return Math.hypot(p.x-x,p.z-z)<6}
 const meshes={A:[],B:[]};scene.updateMatrixWorld(true)
 if(s.farm)scene.traverse(o=>{if(!o.isMesh||!/siteRuins|siteRemains/.test(o.name+(o.parent?.name||'')))return;for(const [id,x,z] of houses)if(near(o,x,z))meshes[id].push(o)})
 const box=new T.Box3(),c=V(),z=V()
 // Moss that lies on top comes along. Slivers wedged between two courses
 // would only show as bright bars once the stone is in the hand.
 const trim=m=>{
  const g=m.geometry,[main,...rest]=islands(m).sort((a,b)=>b.box.getSize(z).y*z.x*z.z-a.box.getSize(c).y*c.x*c.z),M=main.box,area=b=>(b.max.x-b.min.x)*(b.max.z-b.min.z),over=b=>Math.max(0,Math.min(b.max.x,M.max.x)-Math.max(b.min.x,M.min.x))*Math.max(0,Math.min(b.max.z,M.max.z)-Math.max(b.min.z,M.min.z))
  const gone=new Set(rest.filter(({box:b,list})=>!m.userData.also?.has(list[0])&&(b.min.y+b.max.y<2*M.max.y-.012||area(b)<.3*area(M)||over(b)<.6*area(b))).flatMap(o=>o.list))
  const at=g.attributes.position;for(const t of gone)for(let k=1;k<3;k++)at.setXYZ(3*t+k,at.getX(3*t),at.getY(3*t),at.getZ(3*t))
 }
 for(const [id,hx,hz,ang] of houses){
  const standing=()=>!!s.farm&&s.farm.base[id]<2,at=o=>o.id===id+'entry',tufts=scene.getObjectByName('Baita '+id)?.userData.tufts||[]
  // What grows on a stone goes along with it, whole plants only.
  const grown=o=>{const f=tufts.find(({box:b})=>Math.abs(b.max.y-o.box.max.y)<.05&&b.getCenter(z).setY(0).distanceTo(c.copy(o.c).setY(0))<.09),also=new Map();for(const [m,first,n] of f?.range||[]){if(!also.has(m))also.set(m,new Set());for(let i=0;i<n;i++)also.get(m).add(first+i)}return also}
  const heap=meshes[id].filter(o=>/schist|stone/i.test(o.name)),pool=[]
  const soft=new Map();for(const {range} of tufts)for(const [m,first,n] of range){if(!soft.has(m))soft.set(m,[]);soft.get(m).push([first,first+n])}
  for(const m of heap)for(const o of islands(m)){
   if(soft.get(m)?.some(([a,b])=>o.list[0]>=a&&o.list[0]<b))continue
   o.box.getSize(z);o.box.getCenter(c)
   const big=Math.max(z.x,z.z),up=o.box.max.y
   if(z.y<.05||z.y>.3||big<.17||big>.66||up<.12||up>1.3)continue
   pool.push({m,box:o.box.clone(),c:c.clone(),up,big,n:o.list.length})
  }
  // Nothing on top of it: that is what makes it loose.
  const free=pool.filter(a=>!pool.some(b=>b!==a&&b.c.y>a.c.y+.05&&Math.abs(b.c.x-a.c.x)<(a.big+b.big)*.33&&Math.abs(b.c.z-a.c.z)<(a.big+b.big)*.33))
  const pick=dice(id==='A'?61:907),chosen=[]
  free.sort((a,b)=>b.up-a.up)
  for(const o of free){if(chosen.length>=(id==='A'?11:8))break;if(chosen.some(q=>q.c.distanceTo(o.c)<.62)||pick()<.25)continue;chosen.push(o)}
  chosen.forEach((o,i)=>{
   // Take its cap of moss with it, a few centimetres above.
   const take=o.box.clone().expandByScalar(.004);take.max.y+=.07
   const also=grown(o);let root;try{root=carve([...new Set([...heap,...also.keys()])],take,{name:'Wall stone',also})}catch{return}
   for(const m of root.children)if(m.isMesh&&heap.includes(m.userData.from[0]))trim(m)
   const p=root.position.clone(),q=root.quaternion.clone(),low=o.box.min.y
   root.updateMatrixWorld(true)
   const t=goods('wall stone '+id+i,root,{material:'stone',mass:clamp(o.big*o.big*.16*2100,2,16),hold:[.08,-.36,-.78],when:()=>!root.userData.present||root.userData.present()||field.far(t)},[[standing,p.toArray(),q]],{busy:at,seat:.5})
   const f=low<.12?null:p.y-(o.box.max.y-o.box.min.y)/2
   under(t,{kind:['louse','beetle',null,'worm','louse'][i%5]&&(low<.12?['beetle','worm']:['louse','beetle']),dust:'dust',floor:f});bed(t)
   wall.push(t)
  })

  // ── Hewn beams ──────────────────────────────────────────────────────
  // The low end can be raised a hand's breadth. It is heavy, and it falls.
  const remains=meshes[id].filter(o=>/siteRemains/.test(o.name+(o.parent?.name||''))),C=Math.cos(ang),S=Math.sin(ang)
  const flank=id==='A'?-1:1
  for(let i=0;i<3;i++){
   const a=V(flank*(-3.32+.61*i),.311-.072*i,-1.83),list=[]
   // Everything pinned to this timber lies close to its line.
   let end=null
   for(const m of remains)for(const o of islands(m)){o.box.getSize(z);if(Math.hypot(z.x,z.z)>1.9&&Math.max(z.x,z.z)>1.6){const lo=o.box.min,hi=o.box.max;if(Math.abs((flank<0?hi.x:lo.x)-a.x)<.17&&Math.abs(lo.z-a.z)<.2)end??=V(flank<0?lo.x:hi.x,lo.y+.08,hi.z)}}
   if(!end)continue
   const line=end.clone().sub(a),L=line.length();line.normalize()
   const close=(p)=>{const t=p.clone().sub(a).dot(line);return t>-.2&&t<L+.2&&p.distanceTo(a.clone().addScaledVector(line,t))<.13}
   let g;try{g=carve(remains,b=>{b.getCenter(c);b.getSize(z);return z.length()>.05&&close(c)},{name:'Hewn beam',pivot:a.clone().setY(a.y+.02)})}catch{continue}
   const dir=line.clone().setY(0).normalize().applyAxisAngle(UP,ang),side=V().crossVectors(UP,dir).normalize(),foot=end.clone().applyAxisAngle(UP,ang).add(V(hx,0,hz))
   const mark=trace('earth').lay(foot.x-dir.x*.3,foot.z-dir.z*.3,.9,.3,Math.atan2(-dir.z,dir.x));let peek=0
   const t=hands.hinge('beam '+id+i,g,{axis:side.clone().negate(),min:0,max:.13,mass:5.5,friction:.35,bounce:.08,material:'wood',size:2.4,creak:'creak',creakEvery:.2,when:standing,reach:2.6,cursor:'open',gust:()=>-3.3,
    sounds:{start:null,stop:v=>{const p=foot,n=hands.near(p),q=hands.pan(p);hands.knock('wood','turf',Math.min(1,v*2.6),2.2,q,n);sound('pallet',.5*Math.min(1,v*2)*n,{pan:q});world.emit('dust',{at:p,n:9,dir:UP,speed:.35,spread:1});world.emit('chip',{at:p,n:3,dir:UP,speed:.5,spread:.8,color:0x8a6c4c,size:.7})}}})
   t.tick=()=>{field.weigh(t);mark.show(t.shown&&t.value>.012?.9:0);if(t.value>.07&&!peek){peek=1;field.reveal(['louse','beetle'][i%2],foot)}else if(t.value<.005)peek=0}
   world.rules.push(()=>{if(!t.shown)mark.show(0)})
   t.tap=()=>{t.v=.95;hands.physics.movers.add(t);t.moving=true;hands.scrape('creak',.8,2,hands.pan(foot),hands.near(foot));return true}
   t.keep=()=>0;t.restore=()=>{t.value=0;t.pose(0)}
   t.work=o=>!at(o)
  }
 }
 return {stone,lifter,laid,wall,ms:Math.round(performance.now()-T0)}
}
