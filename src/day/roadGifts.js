import * as T from 'three'
import {batch} from './roadArt.js'
import {riders} from '../riders.js'
import {knock,scrape} from '../knock.js'

const V=(...p)=>new T.Vector3(...p)
const {sin,cos,PI}=Math,H=PI/2,iron=0x493e34,sap=0xce9c60,red=0x9a3727
// The tool on the coat has two old leather loops. The new steel lies
// inside their outline, even when the board is hung up by the end.
function blade(p){
 const b=batch(p.wall)
 b.box(iron,0,.008,0,.031,.007,.131,.0018)
 b.box(0xc1b49e,-.014,.008,0,.006,.002,.13,.0006,[0,0,.36])
 b.box(0x67574a,.011,.012,0,.006,.002,.13,.0007)
 for(let i=0;i<36;i++){
  const a=7*i,x=.009*cos(a),z=.059*sin(i*2.71)
  b.ball(i%4?0x753e29:0x955632,x,.01155,z,.0025+.0018*sin(a),.0006,.0018+.001*cos(a),5)
 }
 for(const sign of [-1,1]){
  const z=sign*.068
  b.rod(0x5c4334,[.003,.009,z],[.044,.009,z],.005,.004)
  b.rod(0x9e7535,[.044,.009,z],[.044,.009,z*1.12],.008,.008,12)
  b.rod(0x704028,[.044,.009,z*1.1],[.044,.009,z*1.72],.007,.009,12)
  b.ball(0xa76337,.044,.009,z*1.69,.009,.009,.007)
  b.rod(0x593823,[.044,.009,z*1.62],[.044,.009,z*1.68],.0093,.0093,12)
  for(let j=0;j<3;j++)b.rod(sap,[.04+j*.003,.016,z*1.17],[.041+j*.003,.017,z*1.59],.00056,.00035,4)
 }
 return b.done('Ground edge, two chestnut handles')
}

function harvest(p){
 const b=batch(p.wall)
 b.rod(0x5b3724,[0,.008,0],[0,.079,0],.071,.101,22)
 // A rough herringbone plait. The two rows pass on opposite sides of
 // each splint. Darker cane where the bottom stands in wet grass.
 for(let j=0;j<9;j++){
  const points=[],h=.008+j*.011
  for(let i=0;i<40;i++){
   const a=i*PI/20,r=.075+.0041*j+.0025*cos(i*PI+j*PI)
   points.push([cos(a)*r,h+.0012*sin(3*a),sin(a)*r*.91])
  }
  b.line(j<2?0x78512d:j%3===0?0xdeae67:0xb27b49,points,.005,4,60,true)
 }
 for(let i=0;i<20;i++){
  const t=i*PI/10,x=cos(t),z=sin(t)*.91
  b.rod(sap,[.076*x,.006,.076*z],[.108*x,.101,.108*z],.0036,.003,5)
 }
 b.ring(0x89522c,0,.099,0,.109,.007,[H,0,0],[1,.91,1])
 b.line(0xa57039,[[-.104,.076,0],[-.107,.139,.012],[-.069,.210,.024],[.025,.222,.018],[.089,.183,.01],[.105,.086,0]],.007,7,24)
 b.rod(0xc49e79,[0,.074,0],[0,.086,0],.096,.102,22)
 for(let i=0;i<6;i++){
  const a=i*1.05
  b.box(i%2?0x6f6a35:0x8c8140,.067*cos(a),.091,.063*sin(a),.059,.004,.019,.001,[.25,.45-a,.12])
 }
 const root=b.done('Bent willow, still green'),food=[]
 for(const [x,z,h,r,a] of [[-.049,-.036,.053,.036,.25],[.032,-.042,.067,.041,-.21],[.018,.042,.081,.046,.19]]){
  const g=batch(p.wall)
  g.rod(0xe6ce9f,[0,0,0],[0,h,0],r*.39,r*.26,12)
  g.ball(0xd9bf90,0,h*.31,0,r*.46,h*.48,r*.44)
  g.ball(0xf1d69f,0,h-.002,0,r*.93,r*.23,r*.91)
  g.ball(0x834327,0,h+.005,0,r,r*.53,r*.99,15)
  for(let j=0;j<6;j++)g.ball(0xb56c39,.5*r*cos(j*4),h+r*.56,.37*r*sin(j*4),.002,.0012,.002,5)
  const o=g.done('Porcino '+(1+food.length));o.position.set(x,.082,z);o.rotation.z=a
  root.add(o);food.push(o)
 }
 return {root,food}
}

// Each meeting leaves a physical trace. There is no new page to open and
// the other two things on the coat are still ordinary usable objects.
export function meetings(game,p,first){
 const {daily,hands,store,scene}=game
 const s=daily.book('meetings',{person:'',mushrooms:0,paired:false,cut:[],sill:false})
 const rules=[],undo=[],objects=[],pieces=[]
 const ride=hands?.peg&&riders(hands,{rules})
 let gift,seat,bud,board,last=-2
 function own(mesh){
  scene.add(mesh);mesh.traverse(o=>{if(o.geometry)pieces.push(o)})
  return mesh
 }
 function keep(id,root,o){
  const t=hands.loose(id,own(root),o);objects.push(t);return t
 }
 function sound(t,kind){
  knock(t.material,kind,.46,.18,hands.pan(t.root.position),hands.near(t.root.position))
 }
 function notch(){
  const map=hands.get('field key')?.root
  if(!map||bud)return
  const b=batch(p.wall)
  b.rod(red,[.027,.015,.056],[.031,.015,.063],.0011)
  b.rod(red,[.031,.015,.063],[.038,.015,.053],.0012)
  bud=b.done('The ninth line');map.add(bud);pieces.push(bud)
 }
 function ink(){
  if(!s.paired){s.paired=true;daily.save();daily.emit('remembered',{kind:first.first,id:s.person})}
  if(first.first==='key')notch()
 }
 function onSill(){
  const c=store.plan.faggio,o=c.open['F.valley.eye']
  if(!o||o.leaf!=='hole'||o.outer!=='none'||o.size[0]<.255||o.size[1]<.263)return null
  return V(o.at,o.sill+.004,c.box[1]+c.wall-.144)
 }
 function hamper(){
  const {root,food}=harvest(p),at=onSill()
  if(at&&!store.thing('willow hamper'))s.sill=true
  root.position.copy(at||V(...s.spot))
  root.rotation.y=-.18
  const show=()=>food.forEach((o,i)=>o.visible=i<s.mushrooms)
  function pick(){
   if(!s.mushrooms)return false
   s.mushrooms--;show();daily.give('porcini')
   daily.emit('picked',{key:'porcini',n:1,by:'neighbour'})
   ink();daily.save();sound(gift,'leaves');hands.shadow(gift)
   return true
  }
  gift=keep('willow hamper',root,{material:'wicker',mass:.47,shape:'can',sort:'basket',
   hold:[.213,-.334,-.50],hang:V(.004,.222,.018),taken(){s.sill=false;daily.save()},
   use:pick,act:pick,report:()=>({portions:s.mushrooms,visitor:s.person})})
  show()
 }
 function knife(){
  const root=blade(p),at=V(...s.spot)
  root.position.copy(at);root.rotation.y=H
  board=hands.get('tool board')
  function fitted(){
   if(!gift)return
   ink();sound(gift,'wood')
  }
  const host={root:board.root,material:'wood',get shown(){return board.shown},
   get held(){return board.held||board.travel||board.aboard},grips:()=>true}
  seat=ride.seat('outline',{host,at:V(-.046,.0396,0),r:.125,slack:false,takes:t=>t===gift,settled:fitted})
  const near=board.root.position.distanceToSquared(at)<8.5
  gift=keep('drawknife',root,{material:'iron',mass:.31,shape:'box',sort:'drawknife',
   hold:[.155,-.243,-.379],hang:V(),startPeg:near?seat:null,
   taken:()=>ride.free(gift),
   use(hit){
    const t=hit?.thing
    if(!t||t.sort!=='board'||!hit.point||!Number.isFinite(hit.distance)||hit.distance>2.75||hands.time-last<.32)return false
    last=hands.time
    scrape('wood',.66,.24,hands.pan(hit.point),hands.near(hit.point))
    if(!s.cut.includes(t.id)){
     s.cut.push(t.id);daily.give('wood');daily.save();daily.emit('shaved',{id:t.id})
     curl(t)
    }
    return true
   }
  })
  if(gift.peg===seat){ride.ride(seat.seat,true);if(!s.paired)ink()}
  board.accepts=o=>!seat.on&&o===gift?'turn':null
  board.accept=t=>{
   if(t!==gift||seat.on)return false
   ride.into(t,seat);fitted()
   return true
  }
  for(const id of s.cut)curl(hands.get(id))
 }
 function curl(t){
  if(!t?.root||t.sort!=='board')return
  const b=batch(p.wall),y=t.box.max.y
  for(let k=0;k<3;k++){
   const line=[],x=.15+k*.021,z=.036*k-.043
   b.box(0xe0b175,x-.12,y+.0005,z,.254,.001,.014)
   for(let i=0;i<=22;i++){
    const a=i*.473,r=.023-i*.00069
    line.push([x+sin(a)*r,y+.023-cos(a)*r,z+i*.00051])
   }
   b.line(0xd9ae71,line,.0047,5,23)
  }
  const m=b.done('Three fresh strokes')
  t.root.add(m);pieces.push(m);hands.shadow(t)
 }
 let born=false
 function make(){
  if(born||!s.person||!ride)return
  born=true
  if(first.first==='basket')hamper()
  else if(first.first==='board')knife()
  else if(s.paired)notch()
 }
 function meet({id}){
  if(s.person||!ride)return
  const hosts={key:['teresa'],basket:['viola','marta'],board:['aldo','jaco']}
  if(!hosts[first.first]?.includes(id))return
  const spot=game.company?.offering?.()
  if(!spot)return
  s.person=id;s.spot=spot
  if(first.first==='basket')s.mushrooms=3
  make();daily.save()
 }
 undo.push(daily.on('welcomed',meet))
 undo.push(daily.on('shared',e=>{
  if(e.from==='guest'&&first.first==='key'&&s.person==='teresa'&&e.id===s.person)ink()
 }))
 make()
 return {
  tick(dt){
   if(seat&&!seat.on)seat.at.copy(seat.seat.at).applyQuaternion(board.root.quaternion).add(board.root.position)
   for(const run of rules)run(dt)
  },
  report(){return {...s,spot:s.spot?.slice(),cut:[...s.cut],seated:!!gift&&!!seat&&gift.peg===seat}},
  refresh(){
   // A newly glazed window cannot seal a gift inside the stonework.
   if(!s.sill||!gift||gift.held)return
   const at=onSill()
   if(at&&at.distanceToSquared(gift.root.position)<.0004)return
   if(gift.root.position.distanceToSquared(V(-5.05,.28,-6.79))<.3){
    if(at)hands.put(gift,at,-.18)
    else hands.put(gift,V(...s.spot),-.18)
   }
   if(!at)s.sill=false
   daily.save()
  },
  dispose(){
   for(const off of undo)off()
   for(const t of objects)hands.remove(t.id,true)
   if(seat){
    const at=hands.pegs.indexOf(seat);if(at>=0)hands.pegs.splice(at,1)
    delete board.accept;delete board.accepts
   }
   for(const m of pieces){m.removeFromParent();m.geometry.dispose()}
  }
 }
}
