import * as T from 'three'
import {ground} from '../site.js'
import {stock,shade,shift} from './joinsStock.js'
import {grit,drop} from './joinsWear.js'
import {boardMat} from './joinsLarch.js'
const {sin,cos,PI,min,max,exp,abs}=Math
const X=-19.11,Z=12.26,Y=ground(X,Z)+.101,tilt=-.96,R=192
export const endAt=[X,Y-R*.001*sin(tilt),Z-R*.001*cos(tilt)]
const bark=0x63584c,cut=0x957052,grain=0xb29065,moss=0x6a683d,ink=0x4e3826
function bole(s){
 const {seam,fan,rod,wire,oval,quad,dice}=s
 const r=192
 const ends=[-567,-427,-236,-76,76,236,389,542]
 const bands=ends.map((x,n)=>Array.from({length:40},(_,k)=>{
  const a=(k-2)*PI/20,h=n===3||n===4?0:1
  const b=r+(.35-h*.06)*sin(3*a)+h*((dice()-.5)*14-9*abs(x)/570)
  return [x+(n===0||n===7?(dice()-.5)*66:0),260+b*sin(a),r-46-b*cos(a)]
 }))
 for(let j=1;j<bands.length;j++){
  const u=bands[j-1],v=bands[j]
  for(let k=0;k<u.length;k++){
   const h=(k+1)%u.length
   if(j===4&&k<4)continue
   const c=shade(bark,.72+dice()*.36)
   quad(u[k],u[h],v[h],v[k],c,1)
   if(k<14&&k>3){
    const a=shift(u[k],8,1,-1),b=shift(v[k],-12,1,-2)
    rod(a,b,1.5,shade(c,.85),1,4,.5)
   }
  }
 }
 for(const n of [0,7]){
  const a=bands[n],x=ends[n],k=n===0?-1:1
  let last=a
  for(let j=0;j<10;j++){
   const f=.95-j*.092
   const next=a.map(p=>[x-k*(12+j*1.52+dice()*14),260+(p[1]-260)*f,146+(p[2]-146)*f])
   seam(last,next,j%2===1?cut:grain,2)
   last=next
  }
  fan([x-k*27,260,146],last,ink,2)
  for(let j=0;j<15;j++){
   const p=a[j+1]
   rod(p,shift(p,k*44*dice(),6,3),4.1,cut,1,4,.26)
  }
 }
 for(let i=0;i<86;i++){
  const x=dice()*930-465,a=.45+.55*dice(),t=184
  oval(x,260+t*sin(a),146-t*cos(a),9+dice()*29,8+dice()*11,10+dice()*14,shade(moss,.69+.41*dice()),3,6,3)
 }
 wire([[248,327,0],[252,354,-34],[277,366,-70]],[43,29,19],bark,1,9)
 rod([277,366,-70],[279,367,-72],17,grain,2,9)
}
function box(s,w){
 const {slab,rod,wire,oval,quad,tri,lathe,dice}=s
 const k=0x654733,lim=0xc09d6f
 for(const x of [-76,76])slab(x,260,38,8,120,152,k,1,2)
 for(const h of [201,319])slab(0,h,38,151,10,152,k,1,2.5)
 slab(0,260,114,152,122,8,k,1,.83)
 for(let i=0;i<9;i++){
  const x=-64+16*i
  slab(x,260,108,15,110,4,shade(cut,.8+dice()*.36),1,.62)
  for(let j=0;j<4;j++)rod([x,211+29*j,105],[x,212+29*j,103],1,ink,6,5)
 }
 // The first set of cuts follows the split. Later cuts rise out of it.
 const age=min(20,6+(w.day/4|0))
 for(let i=0;i<age;i++){
  const h=207+max(0,i-8)*4.9,x=-66+max(0,8-i)*6.2,r=grit(i,1,0)%11
  if(i<8)wire([[x,207,2],[x+.81,207,10],[x+.5,207,16+r]],.53,lim,2,4)
  else wire([[-71,h,4],[-71,h-.56,10],[-71,h,14+r]],.64,lim,2,4)
 }
 for(const x of [-18,37]){
  slab(x,258,86,4,104,38,grain,1,.37)
  for(const y of [217,298])rod([x,y,102],[x,y,64],1.3,ink,6)
  for(let j=0;j<4;j++)slab(x-6,220+j*21,84,8,11,34,cut,1,.66)
 }
 for(let j=0;j<6;j++)slab(-47,209+j*6,86,32,4,14,cut,1,.67)
 for(let x=-64;x<=55;x+=22){
  const h=306-5*dice()
  wire([[x,314,98],[x,h-16,99],[x+2,h-18,90]],1.2,ink)
 }
 for(const z of [23,39])for(const x of [18,52])rod([x,207,z],[x,223,z],1.72,ink)
 slab(35,224,31,49,4,26,grain,1,.67)
 lathe(24,30,[[226,0],[226,4],[233,7],[233,6],[228,0]],0x8b4424,0,10)
 for(let n=0;n<(w.ford>=3?3:1);n++)oval(42+5*n,228,29,2.55,2.53,2.47,0xa36131)
 for(let i=0;i<7;i++){
  const x=5+i*5
  rod([x,207,82],[x+2,207,47],.64,ink)
 }
 for(let i=0;i<4;i++)slab(-42+i*2,212+i*9,41,20,8,21,grain,2,.91,-.035)
 if(w.mark[8])wire([[1,302,97],[4,292,94],[7,258,96],[9,241,95]],[.78,1.1,1.42,.53],0xa2452c,3)
 s.part=1
 slab(0,260,-5,151,116,84,bark,1,3)
 for(let j=0;j<9;j++){
  const x=-66+j*16
  slab(x,260,-48,16,108,3,shade(bark,.88+.24*dice()),1,.76)
  tri([x-5,225,-50],[x,295,-50],[x+3,270,-50],cut,1)
 }
 s.part=0
}
export function spallGeometry(w){
 const s=stock(822)
 bole(s);box(s,w);return s.end()
}
export function spall(game,book,tools){
 const {scene,hands,camera,walk}=game,root=new T.Group(),id='joins.p',item={root,yaw:PI,pitch:tilt}
 root.position.fromArray(endAt);root.rotation.order='YXZ';root.rotation.set(tilt,PI,0)
 let mesh=null,mat=null,t=null,year=-1,stamp=-1,amount=0
 function remove(){
  if(t)hands?.remove?.(id,true)
  if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mat.m.dispose()}
  if(root.parent){game.name?.(id,null);root.removeFromParent()}
  mesh=mat=t=null;amount=0;year=stamp=-1
 }
 function at(){return book.w&&!walk.data.room&&!hands?.held&&!walk.seat&&camera.position.distanceToSquared(root.position)<4}
 function act(k){
  if(!at()||tools.mode)return
  const w=book.w,n=k===1?3:4
  if(!w.stock[n]){
   w.stock[n]=1;drop(w,k===1?'moss':'bark',3)
   if(w.ford>=3)drop(w,19,3)
   book.save()
  }
  game.sound?.('root',.12);tools.focus(item)
 }
 function tick(dt,w){
  if(!w){if(mesh)remove();return}
  const near=camera.position.distanceToSquared(root.position)<9*9
  if(!near){if(mesh)root.visible=false;return}
  if(!mesh){
   mat=boardMat(game);mesh=new T.Mesh(spallGeometry(w),mat.m)
   mesh.name='joins.p1';mesh.receiveShadow=true;mesh.scale.setScalar(.001);mesh.userData.solid=false
   scene.add(root);root.add(mesh);game.name?.(id,root)
   root.updateMatrixWorld(true)
   t=hands?.press?.(id,root,{brief:true,fixed:true,size:.15,material:'wood',reach:1.98,when:()=>!!book.w,
    shape:R=>[R.ColliderDesc.cuboid(.079,.062,.028).setSensor(true)],act:()=>act(0),
    rub(dx,dy,g){if(!g.once&&g.moved>14){g.once=true;act(abs(dx)>abs(dy)?1:0)}}})
   year=w.day;stamp=w.ford
  }
  if(year!==w.day||stamp!==w.ford){mesh.geometry.dispose();mesh.geometry=spallGeometry(w);year=w.day;stamp=w.ford}
  root.visible=true
  const want=tools.mode===6?1:0
  amount+=(want-amount)*(1-exp(-dt*10))
  if(abs(want-amount)<.0001)amount=want
  const u=mat.u.jM.value
  u.makeRotationZ(-.1*amount)
  u.setPosition(amount**2*176,-amount*23,min(1,amount*3.8)*102)
 }
 return {tick,remove}
}
