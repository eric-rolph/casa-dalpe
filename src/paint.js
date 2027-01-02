import * as T from 'three'
import {colors as legacyColors,block} from './keepsake.js'
import {PALETTE_MAP,FRAME_MAP,TOOLS,mixPigment,toneHex} from './paintMedia.js'

const material=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.64,...extra})
const toolList=TOOLS.map(t=>t.id)
const sizes=[8,20,44]

function makeGlowSprite(){
 const n=64,data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x+.5)/n-.5,dy=(y+.5)/n-.5,r=Math.hypot(dx,dy)*2
  const a=Math.max(0,1-r)
  const v=a*a*(3-2*a)
  const i=(y*n+x)*4
  data[i]=255;data[i+1]=232;data[i+2]=165;data[i+3]=Math.round(v*210)
 }
 const tex=new T.DataTexture(data,n,n)
 tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
 return tex
}

function makeToolModel(wood,dark,brass,steel,graphite,spongeMat){
 const g=new T.Group()
 // Turned larch handle angled slightly backward like an artist holding a brush
 const tipPivot=new T.Group()
 tipPivot.rotation.set(-.58,0,.22)
 g.add(tipPivot)
 const handle=new T.Mesh(new T.CylinderGeometry(.008,.005,.20,16),wood)
 handle.position.y=.145;handle.castShadow=true;tipPivot.add(handle)
 const ferrule=new T.Mesh(new T.CylinderGeometry(.0085,.0075,.026,16),brass)
 ferrule.position.y=.042;tipPivot.add(ferrule)
 const pigmentMat=new T.MeshStandardMaterial({color:legacyColors[0],roughness:.36})
 // Swappable tip meshes matching the 5 physical painting media
 const brushTip=new T.Mesh(new T.ConeGeometry(.0085,.034,14),pigmentMat)
 brushTip.rotation.x=Math.PI;brushTip.position.y=.016;tipPivot.add(brushTip)
 const washTip=new T.Mesh(new T.BoxGeometry(.026,.028,.007),pigmentMat)
 washTip.position.y=.014;tipPivot.add(washTip)
 const knifeTip=new T.Group();knifeTip.position.y=.014;tipPivot.add(knifeTip)
 const blade=new T.Mesh(new T.BoxGeometry(.016,.042,.0025),steel)
 blade.position.y=.006;blade.rotation.x=.14;knifeTip.add(blade)
 const dab=new T.Mesh(new T.BoxGeometry(.014,.014,.0038),pigmentMat)
 dab.position.set(0,-.006,.0018);knifeTip.add(dab)
 const charcoalTip=new T.Mesh(new T.CylinderGeometry(.0055,.0045,.046,8),graphite)
 charcoalTip.position.y=.018;tipPivot.add(charcoalTip)
 const spongeTip=new T.Mesh(new T.SphereGeometry(.015,12,10).scale(1.1,.85,.95),spongeMat)
 spongeTip.position.y=.012;tipPivot.add(spongeTip)
 const tips={brush:brushTip,wash:washTip,knife:knifeTip,charcoal:charcoalTip,blend:spongeTip}
 function setTool(id,hex){
  for(const [k,m] of Object.entries(tips))m.visible=k===id
  pigmentMat.color.set(hex)
  if(id==='blend')spongeMat.color.set(mixPigment('#d7b67a',hex,.38))
  if(id==='charcoal')graphite.color.set(mixPigment('#2c2a28',hex,.35))
 }
 return {group:g,tipPivot,setTool,pigmentMat}
}

export function paint({root,art,work,sound,caption,save,controls}){
 const railWoodMat=material(0x85533b),railDarkMat=material(0x4c3428),brass=material(0xe8be71,{metalness:.45,roughness:.36})
 const wood=material(0x85533b),dark=material(0x4c3428),canvas=material(0xfff3da,{map:work.texture})
 const steel=material(0xc8cbd0,{metalness:.78,roughness:.24})
 const ceramicCream=material(0xffebc1,{roughness:.34})
 const rails=[],pots=[],wells=[],rackSlots=[],touches=new Map()
 let tone='pure',mirror=false,pairSeq=1
 const activePalette=()=>(PALETTE_MAP[art.palette||'autumn']?.colors||legacyColors).map(h=>toneHex(h,tone))
 const seatInk=[0,3]
 const seatCustom=[null,null] // Custom mixed hex or eyedropper hex per seat
 const wellColor=[null,null]
 const redoStack=[[],[]]
 const curColor=seat=>seatCustom[seat]||activePalette()[seatInk[seat]]

 let narrow=false,frame=!!(art.locks[0]||art.locks[1]),focus=0,width=20
 let tool='brush',activeStamp=null,eyedropper=false,soloWarned=false
 let lastPaintAt=[-10,-10],lastPaintPos=[{x:0,z:0},{x:0,z:0}]
 const hoverPos=[{x:-.5,z:.05,on:false},{x:.5,z:.05,on:false}]
 const toolPos=[new T.Vector3(-.5,.07,.05),new T.Vector3(.5,.07,.05)]
 const toolVel=[{x:0,z:0},{x:0,z:0}]
 const active=()=>[0,1].map(i=>art.strokes.some(s=>s.seat===i))

 // Base board & linen canvas paper
 block(root,dark,0,.009,0,.84,.02,.537)
 const matOverlay=new T.Mesh(new T.PlaneGeometry(.824,.518),material(0xf6ecd6,{roughness:.96}))
 matOverlay.rotation.x=-Math.PI/2;matOverlay.position.y=.0202;matOverlay.visible=false;root.add(matOverlay)
 const paper=new T.Mesh(new T.PlaneGeometry(.80,.50),canvas)
 paper.rotation.x=-Math.PI/2;paper.position.y=.021;root.add(paper)
 const mirrorLine=new T.Mesh(new T.PlaneGeometry(.003,.498),new T.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:.58,depthWrite:false}))
 mirrorLine.rotation.x=-Math.PI/2;mirrorLine.position.y=.0222;mirrorLine.visible=false;root.add(mirrorLine)

 // Framing rails (top/bottom fixed strips + sliding side rails)
 const railTop=[],railBot=[]
 for(let seat=0;seat<2;seat++){
  const sign=seat?1:-1
  const rail=new T.Group();root.add(rail);rails.push(rail)
  block(rail,railWoodMat,0,.024,0,.045,.034,.585)
  block(rail,brass,-.019*sign,.04,0,.005,.004,.578)
  for(const i of [-1,1])block(rail,brass,0,.042,i*.269,.014,.008,.014).rotation.y=.785
  railTop.push(block(root,railWoodMat,0,.019,sign*.27,.801,.031,.039))
  railBot.push(block(root,brass,0,.035,sign*.253,.80,.006,.006))

  // Side palette slab holding 4 ceramic paint pots + 1 porcelain mixing well
  const palette=new T.Group();root.add(palette)
  block(palette,wood,sign*.511,.015,0,.132,.03,.58,.014)
  for(let i=0;i<4;i++){
   const idx=[[0,1,2,7],[3,4,5,6]][seat][i],x=sign*.511,z=(i-2)*.102+.008
   const group=new T.Group();palette.add(group);group.position.set(x,.031,z)
   const disk=(m,rt,rb,h,y)=>{
    const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,36),m);o.position.y=y;group.add(o);return o
   }
   disk(dark,.045,.037,.022,.007)
   disk(ceramicCream,.041,.039,.019,.012)
   const pigMat=material(activePalette()[idx],{roughness:.24})
   disk(pigMat,.036,.035,.004,.021)
   const ring=new T.Mesh(new T.TorusGeometry(.046,.0038,8,36),brass)
   ring.rotation.x=Math.PI/2;ring.position.y=.019;group.add(ring)
   pots.push({seat,x,z,group,palette,ring,idx,pigMat})
  }
  // Porcelain Mixing Well at bottom end of each side palette
  const wx=sign*.511,wz=.212
  const wGroup=new T.Group();palette.add(wGroup);wGroup.position.set(wx,.031,wz)
  const wBase=new T.Mesh(new T.CylinderGeometry(.049,.042,.02,36),ceramicCream)
  wBase.position.y=.01;wGroup.add(wBase)
  const wRim=new T.Mesh(new T.TorusGeometry(.045,.0055,10,36),ceramicCream)
  wRim.rotation.x=Math.PI/2;wRim.position.y=.0215;wGroup.add(wRim)
  const puddleMat=material(0xfff5e4,{roughness:.12,metalness:.06})
  const puddle=new T.Mesh(new T.CylinderGeometry(.040,.040,.004,32),puddleMat)
  puddle.position.y=.0212;wGroup.add(puddle)
  const wRing=new T.Mesh(new T.TorusGeometry(.051,.0038,8,36),brass)
  wRing.rotation.x=Math.PI/2;wRing.position.y=.019;wGroup.add(wRing)
  wells.push({seat,x:wx,z:wz,group:wGroup,palette,puddle,puddleMat,ring:wRing,pulse:0})
 }

 // Wooden Tool Rack along top edge (5 resting clickable tool slots)
 const rack=new T.Group();root.add(rack)
 rack.position.set(-.03,0,-.314)
 block(rack,dark,0,.014,0,.64,.024,.068,.01)
 block(rack,wood,0,.022,.015,.60,.012,.014,.004)
 for(let i=0;i<toolList.length;i++){
  const id=toolList[i],sx=(i-2)*.118
  const slot=new T.Group();slot.position.set(sx,.029,0);rack.add(slot)
  const restHandle=new T.Mesh(new T.CylinderGeometry(.0055,.004,.092,10),wood)
  restHandle.rotation.z=Math.PI/2;restHandle.position.set(.005,.006,0);slot.add(restHandle)
  const restFerrule=new T.Mesh(new T.CylinderGeometry(.006,.0055,.014,10),brass)
  restFerrule.rotation.z=Math.PI/2;restFerrule.position.set(-.042,.006,0);slot.add(restFerrule)
  let restTip
  if(id==='brush')restTip=new T.Mesh(new T.ConeGeometry(.0065,.02,10),material(0x3a2b22))
  else if(id==='wash')restTip=new T.Mesh(new T.BoxGeometry(.016,.006,.022),material(0x5a7f96))
  else if(id==='knife')restTip=new T.Mesh(new T.BoxGeometry(.026,.0025,.012),steel)
  else if(id==='charcoal')restTip=new T.Mesh(new T.CylinderGeometry(.004,.004,.026,8),material(0x282726))
  else restTip=new T.Mesh(new T.SphereGeometry(.011,10,8).scale(1,.65,1),material(0xcfaa68))
  if(id==='brush')restTip.rotation.z=Math.PI/2
  restTip.position.set(-.056,.006,0);slot.add(restTip)
  const dot=new T.Mesh(new T.CylinderGeometry(.0075,.0075,.004,16),brass)
  dot.position.set(0,-.002,.024);slot.add(dot)
  rackSlots.push({id,slot,dot,restTip})
 }

 // Shared Ceramic & Glass Water Rinse Jar
 const jar=new T.Group();root.add(jar)
 jar.position.set(.475,0,-.314)
 block(jar,material(0x9a6d43,{roughness:.88}),0,.004,0,.11,.008,.11,.008)
 const jarWall=new T.Mesh(new T.CylinderGeometry(.044,.041,.072,32,1,true),material(0xdcebf0,{transparent:true,opacity:.48,roughness:.12,side:T.DoubleSide}))
 jarWall.position.y=.042;jar.add(jarWall)
 const jarBottom=new T.Mesh(new T.CylinderGeometry(.041,.041,.008,32),material(0xe8e0cf,{roughness:.5}))
 jarBottom.position.y=.01;jar.add(jarBottom)
 const jarRim=new T.Mesh(new T.TorusGeometry(.044,.0035,8,32),ceramicCream)
 jarRim.rotation.x=Math.PI/2;jarRim.position.y=.078;jar.add(jarRim)
 const waterMat=material(0x78b2c4,{transparent:true,opacity:.72,roughness:.14})
 const waterDisk=new T.Mesh(new T.CylinderGeometry(.041,.041,.048,32),waterMat)
 waterDisk.position.y=.036;jar.add(waterDisk)
 const rippleMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false})
 const rippleRing=new T.Mesh(new T.TorusGeometry(.016,.0018,6,28),rippleMat)
 rippleRing.rotation.x=Math.PI/2;rippleRing.position.y=.061;jar.add(rippleRing)
 let rinseCount=0,rippleAge=9

 // 2 Live Articulated 3D Held Tools
 const heldTools=[0,1].map(()=>{
  const gMat=material(0x2c2a28,{roughness:.92})
  const sMat=material(0xcfab6c,{roughness:.95})
  const m=makeToolModel(wood,dark,brass,steel,gMat,sMat)
  m.group.visible=true
  root.add(m.group)
  return m
 })

 // Co-op Golden Sunlit Dust Motes pool
 const glowTex=makeGlowSprite()
 const motes=Array.from({length:18},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  s.visible=false;root.add(s)
  return {s,age:9,life:1,vx:0,vy:0,vz:0,x:0,y:0,z:0}
 })
 function spawnMotes(x,z,count=5){
  let left=count
  for(const m of motes){
   if(left<=0)break
   if(m.age<m.life)continue
   m.age=0;m.life=.75+Math.random()*.55
   m.x=x+(Math.random()-.5)*.08;m.y=.035;m.z=z+(Math.random()-.5)*.08
   m.vx=(Math.random()-.5)*.05;m.vy=.09+Math.random()*.07;m.vz=(Math.random()-.5)*.05
   m.s.visible=true;left--
  }
 }

 function applyFrameStyle(){
  const cfg=FRAME_MAP[art.frameStyle||'larch']||FRAME_MAP.larch
  railWoodMat.color.setHex(cfg.railWood)
  railDarkMat.color.setHex(cfg.railDark)
  brass.color.setHex(cfg.trim)
  brass.metalness=art.frameStyle==='gilded'?.65:art.frameStyle==='chestnut'?.48:.4
  matOverlay.visible=frame&&!!cfg.mat
  if(frame&&cfg.mat){paper.scale.set(.92,.89,1);paper.position.y=.0216}
  else{paper.scale.set(1,1,1);paper.position.y=.021}
 }

 function sync(){
  const pal=activePalette()
  for(const p of pots){
   p.pigMat.color.set(pal[p.idx])
   p.palette.rotation.y=narrow?-Math.PI/2:0
   p.palette.position.z=narrow?(p.seat?-.13:.13):0
   p.palette.visible=!frame
   const isSel=!seatCustom[p.seat]&&seatInk[p.seat]===p.idx
   p.ring.visible=isSel
   p.group.position.y=isSel?.044:.031
  }
  for(const w of wells){
   const col=wellColor[w.seat]
   w.puddleMat.color.set(col||'#fff5e4')
   w.puddleMat.roughness=col?.18:.08
   w.ring.visible=!!seatCustom[w.seat]&&seatCustom[w.seat]===col
   w.group.position.y=w.ring.visible?.042:.031
  }
  rack.visible=!frame&&!narrow
  jar.visible=!frame
  jar.position.set(narrow?.40:.475,0,narrow?-.37:-.314)
  for(const r of rackSlots){
   const on=r.id===tool&&!activeStamp&&!eyedropper
   r.dot.visible=on
   r.slot.position.y=on?.035:.029
  }
  for(let i=0;i<2;i++){
   heldTools[i].group.visible=!frame
   heldTools[i].setTool(tool,curColor(i))
  }
  for(const [i,g] of rails.entries()){
   g.visible=frame
   g.position.x=(i?1:-1)*(art.locks[i]?.423:.55)
  }
  applyFrameStyle()
  mirrorLine.visible=mirror&&!frame
  root.updateMatrixWorld(true)
  controls({
   frame,active:active(),width,locks:art.locks,focus,
   inks:seatInk,colors:[curColor(0),curColor(1)],palette:art.palette||'autumn',
   paper:art.paper||'hills',tool,stamp:activeStamp,eyedropper,
   frameStyle:art.frameStyle||'larch',prompt:art.prompt||'',
   tone,mirror,
   canRedo:[redoStack[0].length>0,redoStack[1].length>0],
   wellColors:wellColor.slice(),
   soloWarned
  })
 }

 const tmpV=new T.Vector3()
 function hitObj(obj,x,z,rad){
  obj.getWorldPosition(tmpV)
  root.worldToLocal(tmpV)
  return Math.hypot(x-tmpV.x,z-tmpV.z)<rad
 }

 function undo(i){
  if(frame||touches.size)return
  const at=art.strokes.findLastIndex(s=>s.seat===i)
  if(at<0)return
  const pid=art.strokes[at].pairId
  const batch=[]
  if(pid!=null){
   for(let j=art.strokes.length-1;j>=0;j--)if(art.strokes[j].pairId===pid)batch.unshift(art.strokes.splice(j,1)[0])
  }else batch.push(art.strokes.splice(at,1)[0])
  redoStack[i].push(batch)
  work.draw(art);sound('brush',.42);sync();save()
 }
 function redo(i){
  if(frame||touches.size)return
  const item=redoStack[i].pop()
  if(!item)return
  if(Array.isArray(item))art.strokes.push(...item)
  else art.strokes.push(item)
  work.draw(art);sound('brush',.45);sync();save()
 }

 function dot(rec,x,z,pressure){
  if(Math.abs(x)>.4||Math.abs(z)>.25){rec.gap=true;return}
  if(!rec.stroke||rec.gap){
   rec.gap=false
   redoStack[rec.seat].length=0
   const pid=mirror?pairSeq++:undefined
   rec.stroke={seat:rec.seat,ink:rec.ink,color:rec.color,p:[],width,nib:3,tool,...(pid!=null?{pairId:pid}:{})}
   rec.mirror=mirror?{seat:rec.seat,ink:rec.ink,color:rec.color,p:[],width,nib:3,tool,pairId:pid}:null
   rec.rub=0
   art.strokes.push(rec.stroke)
   if(rec.mirror)art.strokes.push(rec.mirror)
   sound(tool==='charcoal'?'pencil':tool==='knife'?'wood':'brush',.36,{pan:x})
  }
  const p=rec.stroke.p,q=p.at(-1),u=Math.round((x+.4)*1600),v=Math.round((z+.25)*1600)
  const d=q?Math.hypot(u-q[0],v-q[1]):0
  if(q&&d<2)return
  const now=performance.now(),speed=q?d/Math.max(4,now-rec.time):0
  const target=pressure&&pressure!==.5?pressure:.66-.28*Math.min(1,speed/2.2)
  const force=q?q[2]+(target-q[2])*(1-Math.exp(-d/13)):target
  const fv=Math.round(force*100)/100
  p.push([u,v,fv]);rec.time=now
  work.mark(rec.stroke)
  if(rec.mirror){rec.mirror.p.push([1280-u,v,fv]);work.mark(rec.mirror)}
  // Co-op golden dust motes when both brushes paint close together
  const tNow=now/1000
  lastPaintAt[rec.seat]=tNow;lastPaintPos[rec.seat]={x,z}
  const other=1-rec.seat
  if(tNow-lastPaintAt[other]<1.8&&Math.hypot(x-lastPaintPos[other].x,z-lastPaintPos[other].z)<.24&&Math.random()<.22){
   spawnMotes((x+lastPaintPos[other].x)*.5,(z+lastPaintPos[other].z)*.5,3)
  }
  rec.rub+=d
  if(rec.rub>90&&now-(rec.lastSound||0)>105){
   sound(tool==='knife'?'wood':'pencil',.10+.15*force,{pan:x});rec.rub=0;rec.lastSound=now
  }
 }

 function down(id,x,z,pressure,touch){
  const seat=x>0?1:0
  if(frame){
   if(!art.locks[seat]&&Math.abs(x)>.357&&Math.abs(z)<.335)touches.set(id,{seat,at:x})
   return
  }
  root.updateMatrixWorld(true)
  // 1. Water rinse jar
  if(jar.visible&&hitObj(jar,x,z,.062)){
   seatCustom[focus]=null;wellColor[focus]=null
   rinseCount=Math.min(8,rinseCount+1);rippleAge=0
   waterMat.color.set(mixPigment('#78b2c4',curColor(focus),Math.min(.42,rinseCount*.08)))
   sound('water',.46,{pan:x});caption('Brush rinsed')
   sync();return
  }
  // 2. Wooden tool rack (desktop)
  if(rack.visible){
   const rPick=rackSlots.find(r=>hitObj(r.slot,x,z,.052))
   if(rPick){
    tool=rPick.id;activeStamp=null;eyedropper=false
    sound('wood',.44,{pan:x});sync();return
   }
  }
  // 3. Side porcelain mixing wells
  const wPick=wells.find(w=>hitObj(w.group,x,z,.065))
  if(wPick){
   focus=wPick.seat
   const existing=wellColor[focus]
   const held=curColor(focus)
   const mixed=existing?mixPigment(existing,held,.48):held
   wellColor[focus]=mixed;seatCustom[focus]=mixed;wPick.pulse=1
   activeStamp=null;eyedropper=false
   sound('ceramic',.38,{pan:x})
   caption(existing?'Blended a new tint':'Added color to mixing well')
   sync();return
  }
  // 4. Side paint pots
  const pick=pots.find(p=>hitObj(p.group,x,z,.062))
  if(pick){
   focus=pick.seat;seatInk[focus]=pick.idx;seatCustom[focus]=null
   activeStamp=null;eyedropper=false
   sync();sound('ceramic',.32,{pan:x})
   touches.set(id,{seat:pick.seat,ink:pick.idx,color:activePalette()[pick.idx],gap:true})
   return
  }
  if(Math.abs(x)>.401||Math.abs(z)>.253)return

  // 5. Eyedropper sample straight from canvas
  if(eyedropper){
   const u=Math.round((x+.4)*1600),v=Math.round((z+.25)*1600)
   const sp=work.sample(u,v)
   if(sp){
    seatCustom[focus]=sp.hex;eyedropper=false
    sound('ceramic',.42,{pan:x});caption('Sampled color '+sp.hex)
    sync()
   }
   return
  }
  // 6. Carved woodblock stamp
  if(activeStamp){
   const choice=touch?(narrow?Number(z>0):seat):focus
   redoStack[choice].length=0
   const u=Math.round((x+.4)*1600),v=Math.round((z+.25)*1600)
   const sz=Math.max(42,width*2.4),ang=(Math.random()-.5)*.22,pid=mirror?pairSeq++:undefined
   art.strokes.push({seat:choice,kind:'stamp',stamp:activeStamp,color:curColor(choice),x:u,y:v,size:sz,angle:ang,...(pid!=null?{pairId:pid}:{})})
   if(mirror)art.strokes.push({seat:choice,kind:'stamp',stamp:activeStamp,color:curColor(choice),x:1280-u,y:v,size:sz,angle:-ang,pairId:pid})
   work.draw(art);spawnMotes(x,z,6);if(mirror)spawnMotes(-x,z,6);sound('wood',.54,{pan:x});sync();save()
   return
  }

  // 7. Standard continuous stroke (multi-touch ready)
  const choice=touch?(narrow?Number(z>0):seat):focus
  const author=[...touches.values()].some(r=>r.seat===choice)?1-choice:choice
  const rec={seat:author,ink:seatInk[author],color:curColor(author)}
  hoverPos[author]={x,z,on:true}
  touches.set(id,rec);dot(rec,x,z,pressure)
 }

 function lock(i){
  if(art.locks[i])return
  art.locks[i]=1;sound('wood',.86,{pan:i?.42:-.42});save();sync()
  if(art.locks.every(Boolean))sound('success',.61)
 }
 function hover(x,z){
  if(frame){hoverPos[0].on=hoverPos[1].on=false;return}
  if(Math.abs(x)<.58&&Math.abs(z)<.38){
   hoverPos[focus]={x,z,on:true}
  }else{
   hoverPos[focus].on=false
  }
 }
 function move(id,x,z,pressure){
  const r=touches.get(id);if(!r)return
  if(!frame){hoverPos[r.seat]={x,z,on:true};dot(r,x,z,pressure);return}
  const sign=r.seat?1:-1,d=(r.at-x)*sign
  if(d>.072){lock(r.seat);touches.delete(id)}
  else rails[r.seat].position.x=sign*(.55-Math.max(0,d))
 }
 function up(id){
  const r=touches.get(id)
  if(touches.delete(id)){
   if(r)hoverPos[r.seat].on=false
   work.flush(!touches.size);sync();save()
  }
 }

 function action(a){
  if(touches.size)return
  if(a==='frame'){
   if(!art.strokes.length){caption('Paint a stroke first');return}
   if(!active().every(Boolean)&&!soloWarned){
    soloWarned=true;caption('Use both brushes — or choose Frame again to frame solo.')
    sync();return
   }
   soloWarned=false;frame=true;focus=0;activeStamp=null;eyedropper=false;sound('wood',.59)
  }else if(a==='edit'){art.locks=[0,0];frame=false;soloWarned=false;sound('wood',.46)}
  else if(a==='paper'){
   art.paper=art.paper==='plain'?'hills':'plain';art.blank=art.paper==='plain'
   work.draw(art);sound('paper',.47)
  }else if(a.startsWith('paper:')){
   art.paper=a.slice(6);art.blank=art.paper==='plain'
   work.draw(art);sound('paper',.48)
  }else if(a.startsWith('palette:')){
   const pid=a.slice(8)
   if(PALETTE_MAP[pid]){art.palette=pid;seatCustom[0]=seatCustom[1]=null;sound('ceramic',.36)}
  }else if(a.startsWith('tone:')){
   tone=a.slice(5);seatCustom[0]=seatCustom[1]=null;sound('ceramic',.28)
  }else if(a==='mirror'){
   mirror=!mirror;sound('wood',.36);caption(mirror?'Mirror symmetry on':'Mirror symmetry off')
  }else if(a.startsWith('tool:')){
   tool=a.slice(5);activeStamp=null;eyedropper=false;sound('wood',.32)
  }else if(a.startsWith('stamp:')){
   const sid=a.slice(6)
   activeStamp=activeStamp===sid?null:sid;eyedropper=false;sound('wood',.38)
  }else if(a==='eyedropper'){
   eyedropper=!eyedropper;activeStamp=null;sound('ceramic',.28)
   if(eyedropper)caption('Tap anywhere on the paper to pick a color.')
  }else if(a.startsWith('frameStyle:')){
   art.frameStyle=a.slice(11);sound('wood',.42)
  }else if(a==='size'){width=width===20?44:width===44?8:20}
  else if(a==='sizeDown'){width=sizes[Math.max(0,sizes.indexOf(width)-1)]||8}
  else if(a==='sizeUp'){width=sizes[Math.min(sizes.length-1,sizes.indexOf(width)+1)]||44}
  else if(a==='rinse'){
   seatCustom[focus]=null;wellColor[focus]=null;rinseCount=Math.min(8,rinseCount+1);rippleAge=0
   sound('water',.46);caption('Brush rinsed')
  }else if(a.startsWith('undo'))undo(+a.at(-1))
  else if(a.startsWith('redo'))redo(+a.at(-1))
  else if(a.startsWith('grip'))lock(+a.at(-1))
  else if(a.startsWith('brush'))focus=+a.at(-1)
  sync();save()
 }

 function key(k,on){
  if(!on)return
  if(['a','l'].includes(k))action((frame?'grip':'brush')+(k==='a'?0:1))
  else if(!frame&&k>='1'&&k<='5')action('tool:'+toolList[+k-1])
  else if(!frame&&k==='e')action('eyedropper')
  else if(!frame&&k==='x')action('mirror')
  else if(!frame&&k==='z')action('undo'+focus)
  else if(!frame&&k==='y')action('redo'+focus)
  else if(!frame&&k==='[')action('sizeDown')
  else if(!frame&&k===']')action('sizeUp')
 }

 function tick(dt){
  work.flush()
  const k=Math.min(1,dt*16)
  // Animate live 3D held tools following hover/drag or resting beside palette
  for(let i=0;i<2;i++){
   const sign=i?1:-1
   const pressed=[...touches.values()].some(r=>r.seat===i&&!r.gap)
   const tx=hoverPos[i].on&&!activeStamp?hoverPos[i].x:(narrow?sign*.44:sign*.625)
   const tz=hoverPos[i].on&&!activeStamp?hoverPos[i].z:(narrow?(i?.34:-.34):.02)
   const ty=pressed?.024:(hoverPos[i].on&&!activeStamp)?.062:.044
   const p=toolPos[i],dx=tx-p.x,dz=tz-p.z
   toolVel[i].x+=(dx*6-toolVel[i].x)*k
   toolVel[i].z+=(dz*6-toolVel[i].z)*k
   p.x+=dx*k;p.y+=(ty-p.y)*k;p.z+=dz*k
   const m=heldTools[i]
   m.group.position.copy(p)
   if(hoverPos[i].on){
    m.tipPivot.rotation.x=-.56+Math.max(-.42,Math.min(.42,toolVel[i].z*.9))
    m.tipPivot.rotation.z=sign*.22-Math.max(-.42,Math.min(.42,toolVel[i].x*.9))
   }else{
    m.tipPivot.rotation.x=-1.45
    m.tipPivot.rotation.z=sign*.08
   }
  }
  // Animate mixing well pulse
  for(const w of wells){
   if(w.pulse>0){
    w.pulse=Math.max(0,w.pulse-dt*3.5)
    const sc=1+.08*Math.sin(w.pulse*Math.PI)
    w.puddle.scale.set(sc,1,sc)
   }
  }
  // Animate water rinse jar ripple
  if(rippleAge<1){
   rippleAge=Math.min(1,rippleAge+dt*1.9)
   const sc=.4+rippleAge*1.9
   rippleRing.scale.set(sc,sc,1)
   rippleMat.opacity=(1-rippleAge)*.65
  }else rippleMat.opacity=0
  // Animate co-op golden dust motes
  for(const m of motes){
   if(m.age>=m.life)continue
   m.age+=dt
   if(m.age>=m.life){m.s.visible=false;continue}
   const f=m.age/m.life
   m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt
   m.s.position.set(m.x,m.y,m.z)
   const sz=.024+.018*Math.sin(f*Math.PI)
   m.s.scale.set(sz,sz,1)
   m.s.material.opacity=Math.sin(f*Math.PI)*.78
  }
 }

 work.draw(art,true);sync()
 return {
  tick,down,move,up,hover,key,action,sync,active,
  portrait(v){narrow=v;hoverPos[0].on=hoverPos[1].on=false;sync()},
  reset(){
   touches.clear();redoStack[0].length=0;redoStack[1].length=0
   seatCustom[0]=seatCustom[1]=wellColor[0]=wellColor[1]=null
   hoverPos[0].on=hoverPos[1].on=false
   activeStamp=null;eyedropper=false;frame=false;soloWarned=false
   work.draw(art);sync()
  }
 }
}
