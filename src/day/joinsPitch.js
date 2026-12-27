import * as T from 'three'
import {bank} from './joinsFold.js'
import {fall} from './joinsFall.js'
import {ground,wallHead} from '../site.js'
import {stock} from './joinsStock.js'

const {max,min,hypot,sin,cos,PI}=Math,{clamp}=T.MathUtils
const Z=10.5,X=-18+.22*sin(Z*.7)+.1*sin(Z*1.9)
const V=()=>new T.Vector3()
export const crossing=[X,ground(X,Z),Z]
function flake(){
 const s=stock(518)
 s.tri([0,254,-39],[7,265,-44],[-2,264,-54],0xffce87,4)
 s.tri([-2,264,-54],[7,265,-44],[4,269,-48],0xffe6b7,4)
 return s.end()
}
function splints(w){
 const s=stock(183),base=ground(X,Z),twig=w.ford>=3?0x948773:0xa57540
 for(const q of [-1,1]){
  const h=(ground(X+q*.114,Z)-base)*1000+27
  s.slab(q*115,260+h,-46,166,62,166,q>0?0x79756a:0x6b655c,0,21)
 }
 const a=[-55,322+(ground(X-.114,Z)-base)*1000,-46],b=[55,322+(ground(X+.114,Z)-base)*1000,-45]
 if(w.cross){
  s.rod(a,[-21,297,-35],2.46,twig,1,6,1.27)
  s.rod([11,299,-51],b,2,twig,1,6,1.57)
 }else{
  s.wire([a,[-23,a[1]+1,-48],[11,b[1]+2,-43],b],[2.6,2.41,1.98,1.46],twig)
  s.rod([-30,a[1]+2,-46],[-21,a[1]+7,-53],1.42,twig,1,4,.41)
 }
 return s.end()
}
function prints(w){
 const s=stock(w.flare)
 const x0=2.14,z0=-5.09
 for(let i=0;i<82;i++){
  const t=1-Math.abs(i-41)/41,u=x0-(x0-.81)*t+.085*sin(PI*t*2)+(i>41?.043:0)
  const z=z0+3.52*t+(i%2?.006:-.006)
  s.oval(1000*u,261.6,-1000*z-46,2.6,.62,4.65,i>41?0xaa987e:0xb4ae9d,0,6,2)
 }
 return s.end()
}
function rising(w){
 // Wisps from a cold cap.
 const s=stock(84)
 const count=w.out?2:1
 for(let i=0;i<count;i++){
  const x=(i-1)*15
  s.wire([[x,260,-46],[x,362,-47],[x+13,438,-46],[x+29,527,-48],[x+41,613,-42],[x+57,659,-38]],[2.1,4.1,4.7,6.4,5.5,.4],0xccbfa9,3,6)
 }
 return s.end()
}
export function pitch(game,book,items,changed){
 const {scene,camera,walk,hands}=game,projection=fall(game,book)
 const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const cards=new Map(),aim=V(),temp=new T.Matrix4()
 let pulse=0,pass=0,at=0,active=false,ready=false,day=0,base=0,edge=0,later=false,played=false
 let glint=null,spots=null,pan=null,burn=null,mix=0,source=0,check=-1
 const table=V(),atRoof=new T.Vector3(4.516,1.63,-.375),other=V()
 function layer(k,show,p,builder,x,y,z,transparent=0){
  let m=cards.get(k)
  if(m&&m.userData.stamp!==p){m.geometry.dispose();m.material.dispose();m.removeFromParent();cards.delete(k);game.name?.('joins.r'+k,null);m=null}
  if(show&&!m){
   const mat=transparent?new T.MeshBasicMaterial({vertexColors:true,opacity:transparent,transparent:true,depthWrite:false}):
    new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91})
   if(!transparent&&game.dress)game.dress?.(mat)
   m=new T.Mesh(builder(book.w),mat)
   Object.assign(m.userData,{solid:false,stamp:p});m.receiveShadow=!transparent;m.scale.setScalar(.001);m.position.set(x,y,z)
   scene.add(m);cards.set(k,m);game.name?.('joins.r'+k,m)
  }
  if(m)m.visible=show
 }
 function marks(w,p,n){
  const dst=(p.x-X)**2+(p.z-Z)**2
  if(dst<.018&&!w.cross&&Math.abs(p.y-crossing[1])<.22){
   w.cross=1;book.save();game.sound?.('root',.073)
  }
  if(dst<48||cards.has(1))layer(1,dst<48,2*min(3,w.ford)+w.cross,splints,...crossing)
  const hit=w.flare&&w.day===w.flare+1&&p.room==='S.hill'
  if(hit||cards.has(2))layer(2,!!hit,w.flare,prints,0,0,0)
  const cool=w.mark[4]&&!p.room&&n.season==='winter'&&n.at<.68&&!w.bank&&!base&&hypot(p.x-2.13,p.z+5.2)<15
  if(cool||cards.has(3)){
   const c=game.store.plan.sole
   layer(3,!!cool,w.day,rising,2.13,wallHead(c,2.13,-5.2)+.104,-5.2,.115)
  }
 }
 function quiet(){
  active=ready=played=later=false;at=pass=pulse=edge=mix=source=0;check=-1
  if(glint)glint.visible=false
 }
 function lights(pos,v,wide){
  if(!glint){
   spots=new T.IcosahedronGeometry(.0041,0)
   glint=new T.InstancedMesh(spots,new T.MeshBasicMaterial({color:0xffb560}),4)
   glint.userData.solid=false;glint.frustumCulled=false;glint.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(glint);game.name?.('joins.e',glint)
  }
  const m=temp
  glint.position.copy(pos);glint.visible=true
  for(let i=0;i<4;i++){
   const a=wide?[-2.43,-2.09,-1.05,-.71][i]:1.22*i+.53,lit=pass===i+1||book.w.last===day,r=wide?.247:.053
   const size=(lit?.95:.35)*v
   m.makeScale(size,size*.49,size).setPosition(r*cos(a),wide?.013:.125,r*sin(a))
   glint.setMatrixAt(i,m)
  }
  glint.instanceMatrix.needsUpdate=true
 }
 function signal(k){
  const w=book.w
  if(!w||walk.seat?.lying||w.last===w.day)return
  const across=k===2&&w.rowAt===1&&w.ticks===4&&game.journey.now.at>=1.96
  if(!across&&!(active&&ready))return active&&pass>0&&pass<4
  w.last=w.day;w.replies=min(4095,w.replies+1)
  if(w.run<2)w.run++
  if(w.run>=2&&w.good[0]&&!w.stool&&k===2){w.stool=w.day;w.run=3;changed(0,1)}
  book.save();pulse=.9;ready=false;at=0
 }
 function fuel(){
  const ring=hands?.get?.('gas ring')
  if(ring&&!ring.held&&ring.root.visible&&ring.root.position.distanceToSquared(camera.position)<9){
   const q=ring.keep?.()??game.store.thing?.('gas ring')?.keep
   if(q?.n?.[0]>.02){source=1;return ring.root.position}
  }
  const next=hands?.get?.('ta.pan')?.root
  if(next!==pan){pan=next;burn=pan?.children?.find(p=>p.name==='ta.burn')}
  if(!burn?.visible||!pan.visible||pan.position.distanceToSquared(camera.position)>9)return null
  source=2
  return table.copy(pan.position).add(burn.position)
 }
 function flash(v){
  if(!v||camera.position.x<4.62)return
  other.copy(atRoof).project(camera)
  const d=hypot(other.x*camera.aspect,other.y)/min(1,camera.aspect)
  if(other.z>=1||other.z<=0||d<.32||d>.98)return
  const a=1-Math.abs(d-.65)/.33
  layer(5,true,1,flake,atRoof.x,atRoof.y,atRoof.z,.45)
  const m=cards.get(5)
  m.material.side=T.DoubleSide
  m.material.color.setScalar(2.45)
  m.material.opacity=max(.02,v*a*.81)
 }
 function tick(dt,n,engaged){
  const w=book.w,p=walk.data
  if(!w)return
  if(day!==w.day){
   quiet();day=w.day;projection.reset()
   const q=game.winter?.report?.()
   base=q?.warm?q.fire||1:0
   pass=w.ticks
  }
  marks(w,p,n)
  if(glint)glint.visible=false
  const line=cards.get(4),chip=cards.get(5)
  if(line)line.visible=false
  if(chip)chip.visible=false
  active=ready=false;source=0
  if(n.at<1.96||walk.seat?.lying||engaged){
   pulse=0;edge=0;projection.reset();return
  }
  const lit=!!hands?.get?.('lantern')?.lit
  if(lit&&p.room==='S.hill'&&!w.lit){w.lit=1;book.save()}
  const heat=w.bank||base
  const d=items[0].root.position.distanceTo(camera.position)
  const indoor=p.room==='S.hill',sky=game.weather?.(),rain=(sky?.rain||0)>0
  const snow=n.season==='winter'&&!rain&&(sky?.snow??1)>.4
  const busy=!!(hands?.held||hands?.grip||walk.moving)
  projection.draw(dt,n,!lit,d,!!(hands?.held||hands?.grip),snow)
  later=!!(w.flare&&w.flare!==day&&w.once===n.year&&snow&&n.nights===1)
  edge=indoor&&w.mark[4]&&d<5.6?(later?.88:.48):0
  if(projection.value>0)edge=.96
  if(busy||projection.value>0){pulse=0;check=-1;return}
  const outside=!p.room&&!rain&&fuel()
  if(!outside&&!(walk.seat&&indoor&&heat&&w.mark[4]&&d>1.22)){pulse=0;check=-1;return}
  aim.copy(outside||items[0].root.position).project(camera)
  const k=hypot(aim.x*camera.aspect,aim.y)/min(1,camera.aspect)
  if(outside&&k<.55&&aim.z<1&&aim.z>0)flash(max(0,1-k*1.8))
  if(outside&&(k<.28||k>1.06||aim.z>1||aim.z<0)){pulse=0;check=-1;return}
  if(w.rowAt&&w.rowAt!==(outside?2:1))return
  // One check on entry, then only on a change in the sky.
  if(outside&&!pass&&n.at<2.7){
   const skyPart=Math.floor(n.at*20)
   if(check===skyPart)return
   const a=game.path?.report?.()
   if(a?.singing||a?.fieldCalls){check=skyPart;return}
  }
  active=true
  const wide=source===2
  if(!pass&&!played){
   w.rowAt=outside?2:1
   if(outside)w.rounds=min(4095,w.rounds+1)
  }
  const count=outside?(w.rounds===1?1:w.rounds===2?2:4):4
  if(pass<count){
   if(at>=(pass?.6:0)){
    pulse=1;pass++;at=0
    game.sound?.(outside?'root':'wood',outside?.053:.047,{pan:clamp(aim.x,-.52,.52)})
    w.ticks=pass;book.save()
   }
   at+=dt
  }
  if(pass>=count){
   played=true
   ready=count===4&&w.last!==w.day
   if(w.stool&&w.last===day&&pass===4){
    at+=dt
    if(at>.69){
     game.sound?.('wood',.042,{pan:clamp(aim.x,-.52,.52)})
     w.ticks=pass=5;book.save();pulse=.76
    }
   }
  }
  if(outside&&pulse>.02)lights(outside,pulse,wide)
  if(wide&&w.stool&&w.day>w.stool&&w.run===3&&w.rounds>=3&&k>.38&&k<.94&&outside.distanceToSquared(camera.position)<5.76){
   layer(4,true,w.day,bank,table.x,table.y,table.z)
   const o=cards.get(4)
   if(pass===5)mix=min(1,mix+dt*.41)
   o.morphTargetInfluences[0]=reduce?0:sin(PI*mix)**2
  }
  pulse=max(0,pulse-dt*4.9)
 }
 function clear(){
  for(const [k,m] of cards){m.removeFromParent();m.geometry.dispose();m.material.dispose();game.name?.('joins.r'+k,null)}
  cards.clear();quiet();projection.reset();day=0;pan=burn=null
  if(glint){glint.removeFromParent();spots.dispose();glint.material.dispose();glint.dispose();game.name?.('joins.e',null);glint=null}
 }
 return {tick,signal,get offset(){return projection.offset},get edge(){return edge*(1-pulse)},get heat(){return base},
  report:()=>[Number(active),pass,Number(ready),...projection.report()],
  clear,dispose(){clear();projection.dispose()}}
}
