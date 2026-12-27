import * as T from 'three'
import {grit,drop,press,imprint} from './joinsWear.js'
const {min,max,abs,round,sign,hypot,sin,cos,PI,exp}=Math,{clamp}=T.MathUtils,rad=PI/180
const roll=a=>(round(a)%360+360)%360
export function stopAt(angle,wide=false){
 const t=abs(roll(angle+180)-180)
 return t>58?23:t>23?15:t>(wide?6:4)?8:0
}
export function turn(game,book,items,changed,signal){
 const {camera,walk,hands}=game,view=game.renderer?.domElement
 const offs=[],sensor=[],buttons=new Set()
 const slideAt=items.map(()=>({depth:0,angle:0,seen:false}))
 const pos=new T.Vector3(),look=new T.Quaternion(),from=new T.Vector3(),q0=new T.Quaternion()
 const v=new T.Vector3(),r=new T.Euler(0,0,0,'YXZ'),aim=new T.Vector2()
 let dust=null,chalk=0,run=-1,rest=null
 const stone=new T.Matrix4()
 let i=-1,mode=0,g=null,film=0,yaw=0,pitch=0,slide=0,shift=0,grip=null
 let xp=0,zp=0,ya=0,pa=0,epoch=0,side=-1,bar=0,stress=0,hard=0,wave=0,go=0,down=false,visit=false
 const tick=(type,v)=>game.sound?.(type,v,{pan:0})
 const point=(i,x,y,z)=>v.set(x,y,z).applyQuaternion(items[i].root.quaternion).add(items[i].root.position)
 const here=(j=0)=>(j===2?!walk.data.room:walk.data.room===items[j].id)&&!walk.seat?.lying
 const near=(j,a=1.21)=>here(j)&&camera.position.distanceToSquared(items[j].root.position)<a*a
 const actual=j=>book.sync()&&near(j)&&!hands?.held
 const small=()=>view?.clientWidth||globalThis.innerWidth||1080
 const tall=()=>view?.clientHeight||globalThis.innerHeight||720
 const ang=()=>Math.tan(camera.fov*rad*.5)
 const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const portrait=()=>camera.aspect<.83
 const reach=()=>max(250,95+51/(ang()*camera.aspect),95+min(126,119/camera.aspect)/ang())
 const cross=()=>min(64,max(0,ang()*(reach()-95)*camera.aspect-47))
 const lift=()=>portrait()?-min(109,ang()*(reach()-95)-46):min(54,ang()*(reach()-95)-47)
 function begin(j,n,target=items[j]){
  if(i<0){
   xp=walk.data.x;zp=walk.data.z;ya=walk.data.yaw;pa=walk.data.pitch;epoch=book.epoch
   from.copy(camera.position);q0.copy(camera.quaternion)
   walk.stop?.()
  }
  i=j;g=target;mode=n;slide=shift=bar=0
 }
 function leave(plain=false){
  rest=null
  if(i<0&&!film)return
  if(i>=0){
   const w=book.w
   if(w&&i<2&&!plain&&w.gap[i]>=70){w.gap[i]=95;book.save()}
   buttons.clear();grip=null;visit=false;wave=0;hard=0;down=false
   mode=0;i=-1;go=0
  }
  if(plain){
   if(film){camera.position.copy(from);camera.quaternion.copy(q0);camera.updateMatrixWorld()}
   film=0;g=null
  }
 }
 function peek(){
  if(i<0||mode===5)return
  const w=book.w
  if(w.gap[i]<70){if(w.gap[i]>23)w.gap[i]=95;else return}
  if(!visit){
   visit=true;w.visit[i]=min(4095,w.visit[i]+1);w.lastOpen[i]=w.day
   w.done[i]=1
  }
  yaw=4;pitch=-12;mode=5;w.loose[i]=0
  book.save()
 }
 function back(){
  if(mode===5){mode=3;buttons.clear();grip=null}
  else leave()
 }
 function settle(force){
  const w=book.w
  if(force){
   w.tilt[i]=w.lip[i]=1;w.gap[i]=3;w.turn[i]=roll(w.turn[i]+8);tick('wood',.22)
  }else{
   w.good[i]=min(4095,w.good[i]+1);w.turn[i]=w.gap[i]=w.tilt[i]=0
   if(w.good[i]<5)tick('wood',.072)
   if(!i&&w.run>=2&&!w.stool){w.stool=w.day;w.run=3;drop(w,19,1);changed(i,1)}
  }
  w.loose[i]=0;book.save();changed(i,0);leave()
 }
 function push(amount,wide,force){
  const w=book.w,h=w.gap[i],v=w.turn[i],t=stopAt(v,wide)
  if(!amount||mode===5)return
  if(mode===3&&amount<0&&h>=95){leave();return}
  mode=4
  if(amount<0){
   w.gap[i]=min(95,h-amount);if(w.gap[i]>=90)mode=3
  }else{
   const z=h>10?amount:Math.ceil(amount*.52)
   w.gap[i]=max(min(t,h),h-z)
   if(t&&w.gap[i]===min(t,h)){
    if(bar!==t)tick('stone',.095)
    bar=t
   }else if(!w.gap[i]){settle(!!force);return}
   else if(w.good[i]<5&&h>62&&w.gap[i]<=62)tick('wood',.055)
  }
  book.save()
 }
 function rollBy(delta){
  if(!delta)return
  const w=book.w,a=w.turn[i],v=roll(a+delta)
  if(a===v)return
  w.turn[i]=v;bar=0
  if(w.gap[i]<24&&stopAt(v)>w.gap[i])w.gap[i]=stopAt(v)
  if(stopAt(a)!==stopAt(v))tick('wood',.045)
  book.save()
 }
 function free(){
  const w=book.w,n=w.visit[i]
  w.done[i]=0
  w.turn[i]=roll((40+grit(i,n,w.day)%101)*(grit(w.day,i,n)%2?-1:1))
  w.gap[i]=95;w.loose[i]=0;w.tilt[i]=0
  w.care[i]=Number(down===i+1&&hard<2);w.hand=hard>=2?2:1
  w.strike=min(63,w.strike+hard);w.lastOpen[i]=w.day
  if(!w.care[i]&&w.mark[1])drop(w,12,i+1)
  book.save();changed(i,1)
  mode=3;down=false;hard=0
 }
 function rock(j,dx=0,rapid=false){
  if(!actual(j)&&!(book.w?.gap[j]>=70&&here(j)&&!hands?.held))return
  if(i>=0&&epoch!==book.epoch){leave(true);return}
  const w=book.w
  if(mode>1&&i===j){if(mode===5)back();else if(mode===3)peek();else push(6,true,false);return}
  if(i>=0&&i!==j)leave(true)
  if(w.gap[j]>=70){
   begin(j,3);w.gap[j]=95;w.loose[j]=0;book.save();changed(j,1);return
  }
  if((w.tilt[j]||w.flare&&w.day===w.flare+1)&&w.gap[j]===3){
   i=j;settle(false);return
  }
  if(w.gap[j]&&w.loose[j]===0){begin(j,4);return}
  if(i!==j)begin(j,1)
  const dir=sign(dx)||-side
  side=dir
  if(rapid)hard++
  w.loose[i]=min(3,w.loose[i]+1)
  w.gap[i]=min(12,2*w.loose[i]+2)
  wave=1;tick('wood',.097+hard*.018)
  if(w.loose[i]>=(w.good[i]>=5?2:3))free()
  else book.save()
 }
 function spill(dt){
  if(run<0)return
  if(!dust){
   dust=new T.InstancedMesh(new T.OctahedronGeometry(.0012),new T.MeshStandardMaterial({color:0xc4ad86,roughness:1}),9)
   game.dress?.(dust.material)
   dust.userData.solid=false;dust.frustumCulled=false
   dust.instanceMatrix.setUsage(T.DynamicDrawUsage)
   game.scene.add(dust)
  }
  chalk+=dt
  if(chalk>.4||!book.w||!near(run,1.5)){dust.visible=false;run=-1;return}
  dust.visible=true
  dust.position.copy(items[run].root.position);dust.quaternion.copy(items[run].root.quaternion)
  for(let j=0;j<9;j++){
   const t=max(0,chalk-j*.007),a=(j*3%7)/7,s=(.56+.71*a)*(1-clamp((t-.23)*6.3,0,1))
   stone.makeScale(s,s*.53,s*.82)
   stone.setPosition(-.12+.018*a+t*(a-.5)*.132,.047-.009*j+.12*a*t-4.9*t*t,.003+t*(.038+.086*a))
   dust.setMatrixAt(j,stone)
  }
  dust.instanceMatrix.needsUpdate=true
 }
 function work(j,n,dx,dy){
  if(!actual(j)||mode>1)return
  const w=book.w
  if(n===1){
   press(w,j,abs(dx)<1?0:dx<0?1:2)
   imprint(w,7,100+18*abs(dx)+6*abs(dy))
   changed(j,0);tick('stone',.081)
  }else if(n===2){
   down=j+1;if(!reduce){run=j;chalk=0}tick('stone',.087);signal?.(2)
  }else{
   if(w.stock[n-3]||n===5&&!w.mark[4])return
   const key=n===3?(abs(dx)>abs(dy)?8:11):n===4?13:16
   drop(w,key,j+1);imprint(w,key===8?5:key===11?6:9,(abs(dx)+abs(dy))*18,true)
   tick(key===16?'cloth':key===13?'stone':'wood',.086)
   w.stock[n-3]=min(63,w.stock[n-3]+1);changed(j,0)
  }
  book.save()
 }
 function register(j,k,x,y,z,size,small=false){
  const id='joins.'+j+'.'+k,root=new T.Group()
  root.position.copy(point(j,x,y,z))
  root.quaternion.copy(items[j].root.quaternion)
  game.scene.add(root);game.name?.(id,root)
  const when=()=>!!book.w&&here(j)&&(k!==6||book.w.gap[j]>=70)&&(k<3||k>5||!book.w.stock[k-3]&&(k!==5||!!book.w.mark[4]))
  const act=()=>k===0||k===6?rock(j):work(j,k,0,0)
  const t=hands?.press?.(id,root,{brief:true,fixed:true,small,size:size[0],reach:k===6?1.92:1.1,
   material:k===0||k===3||k===6?'wood':'stone',mass:0,when,act,
   shape:R=>[R.ColliderDesc.cuboid(...size.map(n=>n/2)).setSensor(true)],
   rub(dx,dy,h){
    if(h.aDone||mode>1)return
    const touch=hands.pointer?.type==='touch',at=touch?10:14
    h.ax=(h.ax||0)+dx;h.ay=(h.ay||0)+dy
    if(hypot(h.ax,h.ay)<at)return
    if(k!==0&&k!==6){work(j,k,h.ax,h.ay);h.aDone=true;return}
    rock(j,h.ax,abs(dx)+abs(dy)>45)
    h.ax=h.ay=0;h.aDone=mode>1
   }})
  sensor.push({id,root,t})
 }
 function attach(){
  if(sensor.length)return
  for(let j=0;j<items.length;j++){
   register(j,0,0,0,.004,[.088,.088,.019],true)
   register(j,1,.142,-.068,.003,[.119,.025,.013])
   register(j,2,-.088,.009,-.001,[.045,.082,.011])
   register(j,3,.001,-.046,.006,[.041,.009,.01])
   register(j,4,.429,-.131,-.006,[.027,.085,.022])
   register(j,5,.155,-.074,.006,[.038,.015,.009])
   register(j,6,.082,-1.461,.04,[.086,.074,.086])
  }
 }
 function detach(){
  for(const {id,root} of sensor){hands?.remove?.(id,true);game.name?.(id,null);root.removeFromParent()}
  sensor.length=0
 }
 function aimAt(dx,dy){
  yaw=clamp(yaw+dx,-30,65);pitch=clamp(pitch-dy,-52,39)
 }
 function key(code,downKey=true,repeat=false){
  if(!downKey){buttons.delete(code);return false}
  if(i<0)return false
  if(!book.sync()||epoch!==book.epoch){leave(true);return false}
  if(code==='Escape'||code==='Backspace'){if(!repeat)leave();return true}
  if(!/^(Arrow(Up|Down|Left|Right)|Key[ASDEGWZX]|Page(Up|Down)|Space|Enter)$/.test(code))return false
  if(repeat){if(mode===1&&(code==='KeyE'||code==='KeyG'))rock(i);return true}
  if(mode===6){leave();return true}
  if(code==='KeyS'){back();return true}
  if(mode===1){
   if(/^(Key[EG]|Space|Enter)$/.test(code))rock(i)
   else leave()
   return true
  }
  if(mode===5){
   if(/^(Key[EWG]|Space|Enter)$/.test(code))back()
   else buttons.add(code)
   return true
  }
  if(/^(KeyW|Space|Enter)$/.test(code)){peek();return true}
  if(code==='KeyE'||code==='KeyG'){push(11,true,false);return true}
  buttons.add(code);stepKey(code);return true
 }
 function stepKey(code){
  if(/Right|Key[DX]/.test(code))rollBy(3)
  if(/Left|Key[AZ]/.test(code))rollBy(-3)
  if(/Up/.test(code))push(2,true,false)
  if(/Down/.test(code))push(-3,true,false)
 }
 function mark(e){
  const b=view?.getBoundingClientRect?.()
  return aim.set((e.clientX-(b?.left||0))/(b?.width||small())*2-1,1-(e.clientY-(b?.top||0))/(b?.height||tall())*2)
 }
 function pointer(e,n){
  if(i<0||mode===1||hands?.grip?.id===e.pointerId)return false
  if(!book.sync()||epoch!==book.epoch){leave(true);return false}
  if(mode===6){if(n===0){leave();return true}return false}
  if(n===0){
   if(grip)return true
   const a=mark(e),w=book.w,d=reach()-w.gap[i]
   const x=a.x*ang()*d*camera.aspect,y=a.y*ang()*d
   const block=hypot(x-cross(),y+lift())<48||e.pointerType==='touch'&&portrait()&&a.y<-.12
   grip={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp,block,near:hypot(x,y)<55,move:0,travel:0,wide:e.pointerType==='touch'}
   if(e.pointerId!=null)view?.setPointerCapture?.(e.pointerId)
   return true
  }
  if(!grip||grip.id!==e.pointerId)return n!==1
  const h=grip,dx=e.clientX-h.x,dy=e.clientY-h.y
  h.x=e.clientX;h.y=e.clientY
  if(n===3){grip=null;return true}
  if(n===1){
   h.move+=hypot(dx,dy);h.travel+=dy
   if(h.move<5)return true
   if(mode===5){
    const k=(h.wide?-1:1)*100/min(small(),tall())
    aimAt(dx*k,dy*k);return true
   }
   if(!h.block&&mode===3&&abs(h.travel)>29){
    if(h.travel<0)peek();else leave()
    grip=null;return true
   }
   if(abs(dx)>abs(dy)*.78){slide+=dx*(book.w.gap[i]<=23?.46:.92);const v=Math.trunc(slide);slide-=v;rollBy(v)}
   else{
    shift-=dy*.69;const t=Math.trunc(shift);shift-=t
    const force=abs(t)*1000/max(9,e.timeStamp-h.at)>200
    push(t,h.wide,force)
   }
   h.at=e.timeStamp
  }else{
   grip=null
   if(h.move<6){
    if(mode===5)back()
    else if(!h.block&&h.near&&mode===3)peek()
    else if(h.block||mode===4&&h.near)push(12,h.wide,false)
    else leave()
   }
  }
  return true
 }
 function listen(host,name,fn){
  if(!host?.addEventListener)return
  host.addEventListener(name,fn,true);offs.push(()=>host.removeEventListener(name,fn,true))
 }
 function consume(e){e.preventDefault?.();e.stopImmediatePropagation?.()}
 function bind(){
  listen(globalThis,'keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return
   if(key(e.code,true,e.repeat))consume(e)
   else if(!e.repeat&&/^(KeyE|Space|Enter)$/.test(e.code)&&signal?.(1))rest=e.code
  })
  listen(globalThis,'keyup',e=>{if(rest===e.code)rest=null;key(e.code,false)})
  listen(globalThis,'blur',()=>leave(true))
  listen(globalThis,'pagehide',()=>leave(true))
  for(const [n,event] of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'].entries()){
   listen(view,event,e=>{
    if(n===0&&e.button>0){if(mode>1){leave();consume(e)}return}
    if(n>=2&&e.pointerId===rest)rest=null
    if(pointer(e,min(3,n)))consume(e)
    else if(n===0&&mode===0&&signal?.(1))rest=e.pointerId
   })
  }
  listen(view,'wheel',e=>{if(mode>1){if(mode===6)leave();else if(mode===5)back();else rollBy(sign(e.deltaY)*3);consume(e)}})
 }
 let was='',base=0
 function sync(){
  const w=book.w
  if(!w){if(sensor.length){leave(true);detach();unbind();was=''}return}
  if(!sensor.length){bind();attach()}
  const room=walk.data.room,n=Number(w.gap[0]>=70)+2*Number(w.gap[1]>=70)+4*Number(!!walk.seat?.lying)+8*w.stock[0]+16*w.stock[1]+32*w.stock[2]+64*Number(!!w.mark[4])
  if(was===room&&base===n)return
  was=room;base=n
  for(const {t} of sensor){
   if(!t)continue
   const yes=t.when()
   if(t.shown===yes)continue
   t.shown=t.root.visible=yes;t.body?.setEnabled(yes);hands?.physics?.touch?.()
  }
 }
 const on=(left,right)=>Number(buttons.has(left)||buttons.has(right))
 function draw(dt){
  sync();spill(dt)
  if(rest!=null&&(i>=0||!signal?.(1)))rest=null
  if(down&&!near(down-1))down=false
  if(i<0&&!film)return
  if(i>=0&&(!here(i)||hands?.held||hypot(walk.data.x-xp,walk.data.z-zp)>.39||walk.moving&&mode>1))leave(true)
  if(!g)return
  if(i>=0&&mode===5){
   const x=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')+Number(buttons.has('KeyX'))-Number(buttons.has('KeyZ'))
   const y=on('PageDown','ArrowDown')-on('PageUp','ArrowUp')
   if(x||y)aimAt(x*dt*46,y*dt*46)
  }else if(mode>1&&buttons.size){
   stress+=dt*28
   if(stress>=1){stress-=1;for(const code of buttons)stepKey(code)}
  }else stress=0
  if(wave>0){const t=wave;wave=max(0,wave-dt*6.3);if(wave<.54&&t>=.54)tick('stone',.047)}
  const h=i<0?0:mode===1?(reduce?0:.35):1,k=reduce?1:1-exp(-dt*(i<0?12:9))
  const still=mode===5?1:0
  film+=(h-film)*k;go+=(still-go)*k
  if(i<0&&film<.001){
   if(reduce&&camera.position.distanceToSquared(pos)<.00000001){camera.position.copy(from);camera.quaternion.copy(q0);camera.updateMatrixWorld()}
   film=0;g=null;return
  }
  if(i>=0&&mode===1&&(walk.keys?.size||abs(walk.data.yaw-ya)>.6||abs(walk.data.pitch-pa)>.64)){leave();return}
  if(camera.position.distanceToSquared(pos)>.00000001||1-abs(camera.quaternion.dot(look))>.0000001){
   from.copy(camera.position);q0.copy(camera.quaternion)
  }
  const x=-sin(yaw*rad)*28*go,y=-sin(pitch*rad)*22*go,z=g.pitch?158:reach()*(1-go)+15*go
  pos.set(.001*x,.001*y,.001*z).applyQuaternion(g.root.quaternion).add(g.root.position)
  pos.lerp(from,1-film)
  r.set((g.pitch||0)+pitch*rad*go,g.yaw-yaw*rad*go,0)
  look.setFromEuler(r).slerp(q0,1-film)
  camera.position.copy(pos);camera.quaternion.copy(look);camera.updateMatrixWorld()
 }
 function place(j,mat,offset=0,dt=0){
  const w=book.w
  if(!w){mat.identity();return}
  const pose=slideAt[j],drawn=i===j,free=w.gap[j]>=70
  if(!pose.seen||!drawn||mode===5){pose.depth=w.gap[j];pose.angle=w.turn[j];pose.seen=true}
  else{
   const k=reduce?1:1-exp(-dt*(mode===3?13:29))
   pose.depth+=(w.gap[j]-pose.depth)*k
   pose.angle+=((w.turn[j]-pose.angle+540)%360-180)*k
   pose.angle=(pose.angle+360)%360
  }
  const a=pose.depth,angle=pose.angle
  if(!drawn&&free){
   mat.makeRotationFromEuler(r.set(-PI/2,angle*rad,0)).setPosition(82,-1430,40);return
  }
  if(drawn&&mode===5&&go>.06){mat.identity().setPosition(0,-1670,30);return}
  const t=clamp((a-70)/25,0,1)
  const rock=drawn&&!reduce?side*wave*.058:0
  mat.makeRotationFromEuler(r.set(0,rock,-angle*rad))
  mat.setPosition(t*cross(),-t*lift(),a+offset)
 }
 function unbind(){for(const fn of offs)fn();offs.length=0}
 sync()
 return {draw,place,key,pointer,leave,focus(item){begin(2,6,item)},get index(){return i},get mode(){return mode},
  report:()=>[i,mode,round(film*1000),round(go*1000),round(yaw),round(pitch),bar,buttons.size],
  dispose(){
   leave(true);detach();unbind()
   if(dust){dust.removeFromParent();dust.geometry.dispose();dust.material.dispose();dust.dispose();dust=null}
  }}
}
