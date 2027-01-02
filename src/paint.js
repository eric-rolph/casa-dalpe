import * as T from 'three'
import {colors,block} from './keepsake.js'
const material=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.64,...extra})
export function paint({root,art,work,sound,caption,save,controls}){
 const wood=material(0x85533b),dark=material(0x4c3428),brass=material(0xe8be71,{metalness:.45}),canvas=material(0xfff3da,{map:work.texture})
 const rails=[],pots=[],touches=new Map(),inks=[0,3]
 let narrow=false,frame=!!(art.locks[0]||art.locks[1]),focus=0,width=20
 const active=()=>[0,1].map(i=>art.strokes.some(s=>s.seat===i))
 block(root,dark,0,.009,0,.84,.02,.537)
 const paper=new T.Mesh(new T.PlaneGeometry(.80,.50),canvas)
 paper.rotation.x=-Math.PI/2;paper.position.y=.021;root.add(paper)
 for(let seat=0;seat<2;seat++){
  const sign=seat?1:-1
  const rail=new T.Group();root.add(rail);rails.push(rail)
  block(rail,wood,0,.024,0,.045,.034,.585)
  block(rail,brass,-.019*sign,.04,0,.005,.004,.578)
  for(let i of [-1,1])block(rail,brass,0,.042,i*.269,.014,.008,.014).rotation.y=.785
  block(root,wood,0,.019,sign*.27,.801,.031,.039)
  block(root,brass,0,.035,sign*.253,.80,.006,.006)
  const palette=new T.Group();root.add(palette)
  block(palette,wood,sign*.511,.015,0,.132,.03,.545,.014)
  for(let i=0;i<4;i++){
   const idx=[[0,1,2,7],[3,4,5,6]][seat][i],x=sign*.511,z=(i-1.5)*.13
   const group=new T.Group();palette.add(group);group.position.set(x,.031,z)
   const disk=(m,rt,rb,h,y)=>{
    const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,40),m);o.position.y=y;group.add(o);return o
   }
   disk(dark,.051,.041,.024,.007)
   disk(material(0xffebc1),.047,.045,.021,.012)
   disk(material(colors[idx],{roughness:.24}),.041,.04,.004,.0215)
   const ring=new T.Mesh(new T.TorusGeometry(.052,.004,8,40),brass)
   ring.rotation.x=Math.PI/2;ring.position.y=.019;group.add(ring)
   pots.push({seat,x,z,group,palette,ring,idx})
  }
 }
 function sync(){
  for(const p of pots){
   p.palette.rotation.y=narrow?-Math.PI/2:0
   p.palette.position.z=narrow?(p.seat?-.131:.131):0
   p.palette.visible=!frame;p.ring.visible=inks[p.seat]===p.idx
   p.group.position.y=p.ring.visible?.045:.031
  }
  for(const [i,g] of rails.entries()){
   g.visible=frame
   g.position.x=(i?1:-1)*(art.locks[i]?.423:.55)
  }
  controls({frame,active:active(),width,locks:art.locks,focus,inks})
 }
 function undo(i){
  if(frame||touches.size)return
  const at=art.strokes.findLastIndex(s=>s.seat===i)
  if(at<0)return
  art.strokes.splice(at,1);work.draw(art);sound('brush',.46);sync();save()
 }
 function dot(rec,x,z,pressure){
  if(Math.abs(x)>.4||Math.abs(z)>.25){rec.gap=true;return}
  if(!rec.stroke||rec.gap){
   rec.gap=false
   rec.stroke={seat:rec.seat,ink:rec.ink,p:[],width,nib:2}
   rec.rub=0
   art.strokes.push(rec.stroke)
   sound('pencil',.39,{pan:x})
  }
  const p=rec.stroke.p,q=p.at(-1),u=Math.round((x+.4)*1600),v=Math.round((z+.25)*1600)
  const d=q?Math.hypot(u-q[0],v-q[1]):0
  if(q&&d<2)return
  // A mouse sends constant pressure. Let faster sweeps touch more lightly.
  // Store the filtered force so the print never depends on replay timing.
  const now=performance.now(),speed=q?d/Math.max(4,now-rec.time):0
  const target=pressure&&pressure!==.5?pressure:.65-.28*Math.min(1,speed/2.2)
  const force=q?q[2]+(target-q[2])*(1-Math.exp(-d/13)):target
  p.push([u,v,Math.round(force*100)/100]);rec.time=now
  work.mark(rec.stroke)
  rec.rub+=d
  if(rec.rub>85&&now-(rec.lastSound||0)>95){
   sound('pencil',.12+.17*force,{pan:x});rec.rub=0;rec.lastSound=now
  }
 }
 function down(id,x,z,pressure,touch){
  const seat=x>0?1:0
  if(frame){
   if(!art.locks[seat]&&Math.abs(x)>.357&&Math.abs(z)<.335)touches.set(id,{seat,at:x})
   return
  }
  const pick=pots.find(p=>narrow?Math.hypot(x+p.z,z-p.x*.744)<.079:Math.hypot(x-p.x,z-p.z)<.077)
  if(pick){
   focus=pick.seat;inks[focus]=pick.idx;sync();sound('ceramic',.32,{pan:x})
   touches.set(id,{seat:pick.seat,ink:pick.idx,gap:true})
   return
  }else if(Math.abs(x)>.401||Math.abs(z)>.253)return
  // A second finger has its own brush, including when paths cross.
  const choice=touch&&!pick?(narrow?Number(z>0):seat):focus
  const author=[...touches.values()].some(r=>r.seat===choice)?1-choice:choice
  const rec={seat:author,ink:inks[author]}
  touches.set(id,rec);dot(rec,x,z,pressure)
 }
 function lock(i){
  if(art.locks[i])return
  art.locks[i]=1;sound('wood',.86,{pan:i?.42:-.42});save();sync()
  if(art.locks.every(Boolean))sound('success',.61)
 }
 function move(id,x,z,pressure){
  const r=touches.get(id);if(!r)return
  if(!frame){dot(r,x,z,pressure);return}
  const sign=r.seat?1:-1,d=(r.at-x)*sign
  if(d>.072){lock(r.seat);touches.delete(id)}
  else rails[r.seat].position.x=sign*(.55-Math.max(0,d))
 }
 function up(id){if(touches.delete(id)){work.flush(!touches.size);sync();save()}}
 function action(a){
  if(touches.size)return
  if(a==='frame'){
   if(!active().every(Boolean)){caption('Try both brushes');return}
   frame=true;focus=0;sound('wood',.59)
  }else if(a==='edit'){art.locks=[0,0];frame=false;sound('wood',.46)}
  else if(a==='paper'){art.blank=!art.blank;work.draw(art);sound('paper',.47)}
  else if(a==='size'){width=width===20?45:width===45?7:20}
  else if(a.startsWith('undo'))undo(+a.at(-1))
  else if(a.startsWith('grip'))lock(+a.at(-1))
  else if(a.startsWith('brush'))focus=+a.at(-1)
  sync();save()
 }
 function key(k,on){if(on&&['a','l'].includes(k))action((frame?'grip':'brush')+(k==='a'?0:1))}
 work.draw(art,true);sync()
 return {tick(){work.flush()},down,move,up,key,action,sync,active,portrait(v){narrow=v;sync()},reset(){touches.clear();frame=false;work.draw(art);sync()}}
}
