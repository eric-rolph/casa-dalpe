import * as T from 'three'
import {blank,imprint} from './joinsWear.js'
import {record} from './joinsGrain.js'
import {turn} from './joinsTurn.js'
import {pitch} from './joinsPitch.js'
import {frame,makeBoard,boardMat} from './joinsLarch.js'
import {depth} from './joinsDepth.js'
import {build} from './joinsInset.js'
import {spall} from './joinsSpall.js'
import {folds,setOf} from './joinsFold.js'
const {max,min,exp,sin}=Math
const {smoothstep}=T.MathUtils

function mesh(parent,g,m,name){
 const o=new T.Mesh(g,m)
 o.name=name;o.receiveShadow=m.isMeshStandardMaterial===true;o.userData.solid=false
 parent.add(o)
 return o
}
function start(game,plan,j,w){
 const f=frame(plan,j),root=new T.Group()
 root.position.fromArray(f.p);root.rotation.y=f.yaw;root.scale.setScalar(.001)
 root.userData.solid=false
 const {m,u}=boardMat(game)
 const front=mesh(root,makeBoard(w,j),m,'joins.f'+j)
 game.scene.add(root);game.name?.('joins.b'+j,root)
 root.updateMatrixWorld(true)
 const eye=new T.Vector3(),a=new T.Matrix4(),b=new T.Matrix4(),c=new T.Matrix4()
 let inset=null,inside=null,more=null,cut=null,fold=null,form=-1,stamp=-1,at=0,delay=0
 function remove(){
  if(more){more.geometry.dispose();more.removeFromParent();more=null;fold=null;form=-1}
 }
 function empty(){
  cut=null;remove()
  if(inside){inside.geometry.dispose();inside.removeFromParent();inside=null}
  if(inset){inset.mat.dispose();inset=null}
 }
 function reset(w,n=1){
  if(n){empty();at=delay=0}
  if(!n||n>1)stamp=-1
 }
 function rotate(m,p,q,r,t,z=false){
  a.makeTranslation(p,q,r);b.makeTranslation(-p,-q,-r)
  if(z)c.makeRotationZ(t);else c.makeRotationY(t)
  m.copy(a).multiply(c).multiply(b)
 }
 function prepare(w){
  if(inside)return
  if(!cut)cut=build(w,j)
  const g=cut.next()
  if(!g.done)return
  inset=depth(game.camera)
  inside=mesh(root,g.value,inset.mat,'joins.c'+j)
  inside.renderOrder=3;inside.frustumCulled=false;inside.visible=false;cut=null
 }
 function tick(dt,n,w,tools,air){
  const room=game.walk.data.room
  root.visible=room===f.id||tools.index===j
  if(!root.visible)return
  const key=w?1+w.seal+3*w.choice+12*Number(w.good[j]>=5)+24*Number(!!w.stool)+48*min(1,w.stock[0])+96*min(1,w.stock[1])+192*min(1,w.stock[2]):0
  if(stamp!==key){
   front.geometry.dispose();front.geometry=makeBoard(w||blank(),j);stamp=key
  }
  const hot=tools.index===j,mode=hot?tools.mode:0
  const offset=!j?air.offset:0
  tools.place(j,u.jM.value,offset,dt)
  front.frustumCulled=!w||w.gap[j]<70
  u.jK.value.set(!j&&w?air.edge:0,!j&&w?w.wet/60:0,w&&w.good[j]>=5?1:0,mode===5?1:0)
  if(!w)return
  const open=w.gap[j]>62||offset<-43
  if(!open&&!hot){
   if(inside)inside.visible=false
   if(more)more.visible=false
   return
  }
  root.worldToLocal(eye.copy(game.camera.position))
  if(!inside)prepare(w)
  if(!inside)return
  const ok=open&&eye.z>0&&eye.lengthSq()<2800*2800
  inside.visible=ok
  if(!ok){if(more)more.visible=false;return}
  const k=mode===5?setOf(w,j):-1
  if(form!==k){
   remove();form=k
   if(k>=0){
    fold=folds(w,j,k)
    more=mesh(root,fold.geometry,inset.mat,'joins.d'+j)
    more.renderOrder=4;more.frustumCulled=false
   }
  }
  if(more)more.visible=true
  const h=inset.u,p=h.jPose.value,d=1-smoothstep(n.at,1.42,3.48),lamp=j?w.out:w.mark[4]
  const winter=1-w.avg[0]/4095,daylight=w.avg[4]/4095
  const burn=lamp?max(!j&&offset<0?.99:0,smoothstep(n.at,1.83,2.68),w.want===24?.68:0):0
  if(mode===5)at+=dt
  delay+=(1-delay)*(1-exp(-dt*1.94))
  h.jEye.value.copy(eye)
  h.jA.value.set(.085+d*(.69+daylight*.26),burn*(.94+.032*sin(at*8.3)),w.mark[4]&&!j?winter*.82+.16:0,mode===5?delay*.14:.01)
  h.jB.value.set(w.avg[1]/4095,w.avg[3]/4095,w.avg[2]/4095,0)
  rotate(p[0],236,-39,-210,(w.hand===2?34:17)*(1-exp(-at*.28)))
  p[1].makeScale(1,.93+.053*sin(at*4.81)*burn,1).setPosition(.22*sin(at*4.81)*burn,-.84,0)
  if(fold?.pivot?.length){
   const [x,y,z]=fold.pivot
   rotate(p[2],x,y-260,-46-z,.099*(sin(min(1,at*.21)*3.14)+sin(min(1,at*.83)*6.28)),true)
  }
 }
 function dispose(){
  empty();front.geometry.dispose();m.dispose();root.removeFromParent()
  game.name?.('joins.b'+j,null)
 }
 function report(){return [Number(root.visible),front.geometry.index.count/3,inside?.geometry.index.count/3||0,Number(!!inside?.visible),form,more?.geometry.index.count/3||0]}
 return {...f,root,reset,tick,dispose,report}
}

export function make(game,plan){
 const {journey}=game
 let fresh=0,stale=false
 const book=record(game,plan,k=>{if(k>0)fresh=max(fresh,k)})
 const items=[0,1].map(i=>start(game,plan,i,book.w||blank()))
 const changed=(i,k)=>items[i]?.reset(book.w,k)
 const air=pitch(game,book,items,changed)
 const tools=turn(game,book,items,changed,air.signal),extra=spall(game,book,tools)
 function sync(){
  book.sync()
  if(!fresh)return
  tools.leave(true)
  if(fresh===2){air.clear();extra.remove()}
  for(const x of items)x.reset(book.w,2)
  fresh=0
 }
 function tick(dt){
  if(stale)return
  sync()
  const w=book.w,n=journey.now
  if(w){
   book.observe()
   air.tick(dt,n,tools.index!==-1)
  }
  tools.draw(dt);extra.tick(dt,w)
  for(const item of items)item.tick(dt,n,w,tools,air)
 }
 const api=game.joins=Object.freeze({
  report(){
   sync()
   if(!book.w)return {wear:-1}
   return {wear:book.book.wear.slice(),a:tools.report(),b:air.report(),c:items.map(item=>item.report())}
  },
  fall(key,at=0,n=1){return book.add(key,at,n)},
  hand(k,value){if(!book.sync()||!imprint(book.w,k,value,k===5||k===8||k===9))return false;book.save();return true}
 })
 return {
  tick,
  refresh(deed,next){if(!stale){book.refresh(deed,next);sync()}},
  dispose(){
   if(stale)return
   stale=true;tools.dispose();extra.remove();air.dispose();book.dispose()
   for(const item of items)item.dispose()
   if(game.joins===api)delete game.joins
  }
 }
}
