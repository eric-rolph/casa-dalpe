import * as T from 'three'
import {part,putage} from './winterWare.js'

// The laying-out rectangle includes the low apron. Keep the tall part of
// the stove back against the wall, particularly at Faggio's stable door.
const {PI,min,max,cos,sin,abs}=Math
const iron=['iron',{c:0x423f3d}],brass=['brass',{c:0xa48139,m:.68}]
const slate=['stone',{c:0x585550}],brick=['brick',{c:0x724630}]
const box=(k,m,x,y,z,w,h,d,r=.005)=>k.box(m,[w,h,d],{at:[x,y,z],r,plain:r===0})
const rod=(k,m,a,b,r)=>k.tube(m,[a,b],r,{n:8,steps:1})
function plate(k,x,z,r,h){
 k.turn('black',[[0,h],[r,h],[r,h+.008],[0,h+.008]],{at:[x,0,z],n:32})
 for(const scale of [1,.74,.4])k.ring(iron,r*scale,.0028,{at:[x,h+.008,z],steps:32,n:5})
}
function courses(k,x,d,y,tall,w,z,seed){
 // Stagger the bed joints. At the mouth of the stove the leading arrises
 // are worn pale. Behind the bars the colour falls away to smoke black.
 const step=tall/6
 const palette=[0x746b5f,0x54575b,0x676158,0x4e4b47,0x786f62,0x5c5b59]
 for(let j=0;j<6;j++){
  const cut=(.36+.26*(j%2))*d
  const stain=j<2?.68:j===2?.84:1
  const value=.85+.14*sin(j*5.3+seed)
  const tint=new T.Color(palette[(j+Math.abs(Math.round(seed*3)))%palette.length]).multiplyScalar(value*stain)
  const front=new T.Color(j<2?0x3d3935:palette[(j+2)%palette.length]).multiplyScalar(.9+.1*cos(j*3.7+seed))
  const bump=.0045*sin(j*2.9+seed)
  box(k,['stone',{c:tint.getHex()}],x+bump*.5,y+(j+.5)*step,z-(d-cut)/2,w+abs(bump),step-.003,cut-.003,.008)
  box(k,['stone',{c:front.getHex()}],x+.0035*cos(seed+j),y+(j+.5)*step,z+cut/2,w+.005+abs(bump)*.5,step-.003,d-cut-.003,.010)
 }
}
function oven(k,w,d,h,dome){
 const jamb=min(.134,w*.18),span=w/2-jamb,front=d/2
 box(k,slate,0,.123,.004,w-.025,.152,d-.023,.009)
 box(k,brick,0,.226,.016,w-.041,.06,d-.036)
 for(const x of [-1,1])courses(k,x*(w-jamb)/2,d,.17,h-.27,jamb,0,x)
 const z=-front+.035
 box(k,'soot',0,h*.48,z,w-.11,h-.09,.052,.004)
 for(let i=0;i<5;i++)for(let j=0;j<4;j++)
  box(k,['brick',{c:j===3?0x3f3028:0x553827}],span*((i-2)*.4),.296+j*.079,z+.029,.4*span-.003,.075,.024,.002)
 if(dome){
  // Each voussoir is radial. The face runs back into a firebrick vault.
  const R=span+.038,H=.454,facets=13
  for(let i=0;i<facets;i++){
   const a=(i+.5)*PI/facets
   k.box(i%2?brick:['brick',{c:0x83533f}],[R*PI/facets,.102,d-.03],
    {at:[R*cos(a),H+R*sin(a),0],rot:[0,0,a-PI/2],r:.005})
  }
  box(k,slate,0,h-.058,0,w+.012,.117,d+.016,.011)
 }else{
  box(k,slate,0,h-.055,0,w+.031,.112,d+.038,.012)
  // A soot-stained hood corbels back into the throat.
  for(let i=0;i<4;i++)box(k,['stone',{c:0x514e49}],0,h+.038+i*.075,-i*.031,w-.115*i,.076,d-.064*i,.01)
  rod(k,'black',[-span,.548,front-.052],[span,.548,front-.052],.009)
  for(let i=0;i<4;i++)k.ring(iron,.019,.003,{at:[-.08,.525-i*.031,front-.052],rot:[PI/2,0,i*PI/2],steps:12,n:4})
 }
 for(let i=-4;i<=4;i++)rod(k,iron,[i*.049,.27,-d*.27],[i*.049,.27,d*.33],.009)
 for(const x of [-1,1])rod(k,'black',[x*.18,.243,d*.288],[x*.18,.339,d*.288],.012)
}
function range(k,w,d,h){
 const room=w-.46,center=w/2-room/2-.009
 // A small warming oven beside the iron grate, with an inset door,
 // separate hinge pins, pot rail and a removable second ring.
 box(k,iron,center,.367,0,room-.014,.514,d-.059,.007)
 box(k,['green',{c:0x475653}],center,.371,d/2-.017,room-.047,.393,.025,.012)
 box(k,'black',center,.37,d/2+.001,room-.086,.286,.019)
 for(const side of [-1,1])rod(k,brass,[center+.11,.31+.09*side,d/2+.02],[center+.11,.36+.09*side,d/2+.02],.009)
 rod(k,brass,[center-.096,.56,d/2+.023],[center+.096,.56,d/2+.023],.011)
 box(k,iron,center,h-.036,0,room+.018,.047,d,.009)
 plate(k,center,.04,.123,h-.013)
 for(const s of [-1,1])rod(k,iron,[s*(w/2-.035),h-.082,d/2-.06],[s*(w/2-.035),h-.082,d/2+.063],.007)
 rod(k,brass,[-w/2,h-.082,d/2+.063],[w/2,h-.082,d/2+.063],.009)
}
export function outlet(c){
 const [a,b,u,v]=c.flue.box
 return [(a+u)/2,c.flue.top,(b+v)/2]
}

export function furnace(g){
 const {c,f}=g,[x0,z0,x1,z1]=f.at,sign=g.id==='S.view'?-1:1
 const open=f.kind==='hearth'||f.kind==='ring',arched=f.kind==='oven',masonry=open||arched
 const wide=f.kind==='cook'&&x1-x0>.72,back=g.id==='F.down'&&!g.bare
 const width=x1-x0,depth=z1-z0
 const w=masonry?min(.91,width-.069):wide?.774:min(.518,width-.06)
 // At the passage the first two slabs form a low apron. A deep
 // barrel vault here would seal off the stable entrance.
 const d=back?.334:masonry?min(.65,depth-.115):min(.458,depth-.086)
 const h=open?g.bare?.328:.843:arched?.925:.678
 const x=back?x0+w*.5+.024:g.x,z=g.bare?g.z:sign>0?z0+d/2+.031:z1-d/2-.031
 const at=[x,g.y,z],yaw=sign>0?0:PI
 const [cx,,cz]=outlet(c),dx=sign*(cx-x),dz=sign*(cz-z)
 const scale=wide?.791:min(1,(w-.013)/.52),drop=wide?-w/2+.214:0
 const parts=putage(null,true),offset=g.bare?-.235:0
 const body=part('fireback '+g.id,82,k=>{
  const px=(g.x-x)*sign,pz=(g.z-z)*sign
  const stone=width*.5
  for(const s of [-1,1])box(k,s<0?slate:['stone',{c:0x66615c}],px+stone*s*.5,.023,pz,stone-.002,.046,depth,.007)
  if(g.bare){
   for(let i=0;i<12;i++){
    const a=2*PI*i/12,r=.368+.011*sin(i*26)
    k.box(i%3?'stone':slate,[.208,.085+.022*sin(i),.149],{at:[cos(a)*r,.082,sin(a)*r],rot:[.026*sin(i),-a,.015],r:.016})
   }
   // A short spit, its two forks and a turned hook.
   for(const s of [-1,1]){
    const x=s*.351
    rod(k,iron,[x,.072,0],[x,.544,0],.011)
    rod(k,'black',[x,.49,0],[x,.544,.054],.009)
   }
   rod(k,'iron',[-.39,.519,.024],[.402,.519,.024],.008)
   for(let i=0;i<4;i++)k.ring('iron',.017,.0029,{at:[.031,.504-i*.029,.024],rot:[PI/2,i*PI/2,0],steps:12,n:4})
   return
  }
  if(masonry)oven(k,w,d,h,arched)
  else if(wide)range(k,w,d,h)
  const startX=masonry?0:drop,startZ=masonry?-.11:-.119*d/.47
  const start=masonry?h+(arched?-.025:.275):.676
  const high=max(1.03,start+.21)
  const far=Math.hypot(dx-startX,dz-startZ)
  const a=[startX,start,startZ],e=[dx,high+.114,dz]
  if(far<.05)rod(k,iron,a,e,.074)
  else{
   const run=min(.24,far*.36),ux=(dx-startX)/far,uz=(dz-startZ)/far
   k.tube(iron,[a,[startX,high-.112,startZ],[startX+ux*run,high,startZ+uz*run],
    [dx-ux*run,high,dz-uz*run],[dx,high+.071,dz],e],.073,{steps:20,n:14,caps:false})
  }
  for(const y of [start+.046,start+.117])k.ring('black',.075,.006,{at:[startX,y,startZ],n:5,steps:18})
 })
 const all=[body,parts.coals,parts.fuel]
 for(const p of [parts.coals,parts.fuel]){p.position.set(drop,offset,0);p.scale.set(scale,1,back?d/.47:1)}
 if(!masonry){
  const sz=d/.47
  parts.shell.position.x=drop;parts.shell.scale.set(scale,1,sz)
  parts.door.position.set(drop-.214*scale,.413,.222*sz);parts.door.scale.set(scale,1,sz)
  all.push(parts.shell,parts.door)
 }else{
  parts.shell.geometry.dispose();parts.door.geometry.dispose()
  parts.shell=parts.door=null
 }
 return {at,yaw,w,d,h,all,hot:new T.Vector3(drop,.321+offset,.024),...parts}
}
