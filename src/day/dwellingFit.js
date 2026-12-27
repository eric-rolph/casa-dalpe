import {wallHead} from '../site.js'
import {roofFitting} from './highRoofCraft.js'
import {faceAt,propAt} from './dwellingPlan.js'
import {cut,felt,hemp,iron,milk,oak,old,red,rock,sap} from './dwellingCraft.js'

// What is in the hands between bringing a piece over and driving the
// last peg. Everything here is cut against the same dimensions as the
// final work. None of it changes the plan underneath somebody else's feet.
const {ceil,min,max,sin}=Math

function stand(k,c,j,w){
 const [a,b,x,z]=w.box,Y=c.floors[c.rooms[w.room.slice(2)].level]
 const h=min(w.height,wallHead(c,a,b)-Y-.169,wallHead(c,x,z)-Y-.169)
 const cloth=w.kind==='cloth'
 for(const [i,[u,v]] of [[a,b],[a,z],[x,b],[x,z]].entries()){
  if(i>j.k+1)break
  k.wood([u,Y,v],[u,Y+h,v],.046,.044,old)
  k.wood([u-.072,Y+.026,v],[u+.072,Y+.026,v],.086,.047,sap)
  if(i%2)k.wood([u,Y+h,b],[u,Y+h,z],.052,.055,old)
  if(i===2)k.wood([a,Y+h,b],[x,Y+h,b],.053,.052,oak)
 }
 const n=12,N=min(n,Math.floor((j.k+.2)*n/(j.n-1)))
 for(let i=0;i<N;i++){
  const u=b+i*(z-b)/n,v=u+(z-b)/n
  if(cloth){
   const y=Y+h-.075-j.k*h*.43
   const P=(n,t,H)=>[a+.02*sin(n*1.72),H,t]
   k.quad(P(i,u,y),P(i+1,v,y-.017),P(i+1,v,Y+h),P(i,u,Y+h),i===3?hemp:felt)
  }else{
   // A pair of staves at a time, leaving the windows and hearth free.
   const l=a+(x-a)*(i+.5)/n
   k.wood([l,Y+h-.024,b],[l,Y+h-.024,z],(x-a)/n-.004,.026,i%4?oak:old,1)
  }
 }
}
function slot(k,c,p,j,op){
 const o=c.open[p.id],[w,h]=o.size,y=o.sill
 const pref=faceAt(c,p.id,o.at,y,-c.wall-.026)
 k.within(pref,()=>{
  const a=min(.98,(j.k+1)/(j.n+1))
  if(j.kind==='open'||j.kind==='close'){
   const n=ceil(w/.21),z=-.021
   for(let i=0;i<n;i++){
    const X=(i+.5)*w/n-w/2
    for(let b=0;b<=j.k;b++){
     const Y=j.kind==='close'?.042+b*.083:h-.049-b*.083
     k.stone(X,Y,z,w/n+.012,.085,.134,i%2?rock:old)
    }
   }
   k.wood([-w/2-.065,h+.031,.037],[w/2+.065,h+.031,.037],.053,.07,old)
   k.rod([-.03,h+.028,.063],[.045,h-.16,.082],.011,iron)
   return
  }
  const painted=j.m==='paintedDoor',paint=painted?0x53675c:j.m==='greyDoor'?0x908b80:oak
  if(['border','unseat','shutters','shade','unhook','untrim'].includes(j.kind)){
   const width=min(.31,w*.34)
   k.wood([-w/2,.038,.011],[w/2,.038,.011],.082,.067,old)
   for(let i=0;i<=j.k;i++){
    const x=width*(i+.5)-w/2
    k.box(x,.136,.025,width-.005,.101,.052,j.kind==='shade'?felt:j.kind==='border'?milk:oak)
   }
   return
  }
  const tilt=.14*(1-a)
  for(const i of [-1,1]){
   const x=i*(w/2-.024)
   k.wood([x,.006,tilt],[x,h,.006],.045,.053,paint,2)
   k.rod([x,.07,-.02],[x,.07,tilt+.034],.007,iron)
  }
  for(const [Y,Z] of [[.028,tilt],[h-.02,.006]])k.wood([-w/2,Y,Z],[w/2,Y,Z],.051,.04,paint)
  if(op.deeds[0].leaf==='glass'||j.kind==='glaze'){
   if(j.k)k.pane([-w/2,.034,tilt],[w/2,.034,tilt],[w/2,h,.006],[-w/2,h,.006])
  }else{
   const n=ceil(w/.149),D=w/n
   for(let i=0;i<Math.ceil(a*n);i++){
    const X=(i+.5)*D-w/2
    k.wood([X,.023,tilt],[X,h-.024,.005],D-.003,.031,i===1?old:paint,3)
   }
  }
 })
}
function wall(k,p,j){
 // Sample a trowel or a split board at arm's height, close to the line
 // being worked. Stop before the nearest jamb.
 const plaster=j.m==='lime',t=p.kind==='outer'?.034:.022
 k.within(p,()=>{
  for(let i=0;i<=j.k;i++){
   const u=(i%2?1:-1)*(.063+Math.floor(i/2)*.093),w=.092
   if(plaster){
    const h=.23+.07*i
    k.quad([u-w/2,-h,t],[u+w/2,-h,t],[u+w/2,h,t],[u-w/2,h-.06,t],i%2?milk:0xbbaf98)
    k.box(u,h-.024,t,w,.008,.008,milk)
   }else k.wood([u,-.32,0],[u,.33,0],w-.004,.026,i%2?old:oak,2)
  }
 })
}

export function fitting(k,c,p,j,op){
 if(roofFitting(k,c,p,j,op))return
 if(j.ends){
  if(j.kind==='shore'&&j.ends.every(n=>n>0)){
   const [x,z]=propAt[p.home],[y,Y]=c.floors
   k.wood([x,y,z],[x,Y-c.deck,z],.138,.138,oak,3)
   for(const h of [y+.062,Y-c.deck-.062])k.wood([x-.23,h,z],[x+.23,h,z],.16,.125,old,2)
   if(j.ends[0]===2&&j.ends[1]===2){
    k.wood([x,Y,z],[x,wallHead(c,x,z)-.23,z],.126,.127,oak,3)
    k.wood([x-.184,Y+.033,z],[x+.081,Y+.033,z],.124,.064,sap)
   }
  }
  if(j.kind==='lintel'){
   const o=c.open[p.id],d=op.deeds[0],H=d.sill+d.size[1],L=d.size[0]/2+.136
   k.within(faceAt(c,p.id,o.at,c.floors[c.rooms[o.room].level],-c.wall-.071),()=>{
    const Y=H-c.floors[c.rooms[o.room].level]
    for(const u of (p.id==='F.pass.gable'?[-L,.135]:[-L,L])){
     k.wood([u,0,0],[u,Y,0],.12,.109,old,2)
     k.wood([u,Y,-.82],[u,Y,.17],.132,.101,sap,2)
    }
   })
  }
  return
 }
 if(j.rows)return // The parent has already lifted or bedded this course.
 if(p.kind==='slot'){slot(k,c,p,j,op);return}
 if(j.kind==='insulate'&&j.m!=='lime'){stand(k,c,j,op.deeds[0]);return}
 if(['outer','inside','winter','upper'].includes(p.kind)){wall(k,p,j);return}
 if(p.kind==='floor'){
  k.within(p,()=>{
   for(let i=0;i<=j.k;i++){
    const u=.19+i*.167
    if(j.m==='slate')k.stone(u,.003,0,.176,.052,.451)
    else k.wood([u,-.006,-.48],[u,.012,.42],.159,.041,i%2?old:oak,2)
   }
   k.rod([.117,.032,.105],[.643,.032,.105],.004,hemp)
   k.box(.132,.037,.105,.036,.035,.042,cut)
  })
 }else if(p.kind==='room'&&j.m==='cloth'){
  const [a,b,x,z]=op.deeds[0].at,y=c.floors[c.rooms[p.id.slice(2)].level]
  for(const u of [a+.056,x-.056])for(const v of [b+.063,z-.063])k.wood([u,y,v],[u,y+.27,v],.063,.063,old)
  k.box((a+x)/2,y+.282,(b+z)/2,x-a,.047,z-b,oak)
  const d=(z-b)*(j.k+1)/j.n
  k.box((a+x)/2,y+.33,b+d/2,x-a-.064,.047,d,felt)
  k.rod([a+.032,y+.39,b+d],[x-.032,y+.39,b+d],.043,red,11)
 }
}
