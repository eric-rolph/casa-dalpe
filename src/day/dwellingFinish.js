import * as T from 'three'
import {sarking} from './highRoofCover.js'
import {hasPoles} from './highRoof.js'
import {stamp,wallOf} from '../plans.js'
import {ground,wallHead} from '../site.js'
import {slopes} from '../slabs.js'
import {glazing} from '../surfaces.js'
import {eaveSeat,subtract,upperCut} from './frameCuts.js'
import {HOMES,coat,faceAt,furnishing,isDoor,position,stoop} from './dwellingPlan.js'
import {batch,clear,cut,felt,hemp,iron,jamb,milk,oak,old,red,rock,sap,scores} from './dwellingCraft.js'

// Furnish the real cuts in the parent shell. Only the window, frame and
// bearing pieces take a collision body. Lime and cloth are thin finishes.
const {PI,max,min,round,ceil,abs,sin}=Math
const wood=0x957653,ash=0x686056
const dye=p=>({ochre:0xcba271,cream:0xe1cfaa,white:0xe4ddc9,grey:0xaaa9a0}[p.site.look.earth]||0xc7bda7)
const stain=p=>({['grey-blue']:0x566b72,['ox-red']:red}[p.site.look.paint]||0x53685c)
const fabric=p=>p.site.look.cloth?.includes('brick')?red:felt
const at=(a,b,c)=>({at:[a,b,c],yaw:0})
const windowLeaf=o=>['sash','deep','pane','glass'].includes(o.leaf)
const roomKey=(home,n)=>(home==='sole'?'S.':'F.')+n
// The fingers land at the inside edge of the stool. The harder late wood
// stays proud. Cross sections follow a worn hollow for the thumb, with a
// bright arris and a drawknife check at the end that goes into the reveal.
export function stool(k,w){
 const a=w/2+.036,steps=12
 const section=i=>{
  const t=i/steps,x=a*(2*t-1),q=Math.sin(PI*t)**4,y=.031-.0042*q,z=-.123+.0027*q
  return [[x,.001,z+.006],[x,.006,z],[x,y-.004,z],[x,y,z+.005],
   [x,.032,-.035],[x,.031,.079],[x,.025,.086],[x,.001,.086]]
 }
 let A=section(0)
 for(const cap of [0,steps]){
  const p=section(cap)
  for(let i=1;i<=3;i++)k.quad(p[i-1],p[i],p[7-i],p[8-i],i===2?sap:old,.85)
 }
 for(let i=1;i<=steps;i++){
  const B=section(i),q=Math.sin(PI*(i-.5)/steps)**4
  for(let j=0;j<A.length;j++){
   const v=(j+1)%A.length
   k.quad(A[j],B[j],B[v],A[v],j===2?cut:j===3?sap:old,j===7?.6:.83+q*.31,1.1,11)
  }
  A=B
 }
 for(let i=0;i<3;i++){
  const x=i===1?a*.7:-a*.75,z=-.05-i*.012
  k.quad([x,.032,z],[x+a*.22,.032,z+.005],[x+a*.28,.032,z+.006],[x,.032,z+.002],oak,.63)
 }
}
const rim=(k,w,h,tone,sash=false,lap=.004)=>{
 const d=min(w*.20,.044),a=w/2-d/2+lap,b=h-.019
 // Both rails and the putty lap the glass, even in the 16 cm slit.
 for(const x of [-a,a]){
  k.wood([x,-.002,0],[x,h+.002,0],d,.066,tone,2)
  k.box(x-Math.sign(x)*d*.47,h/2,-.01,.009,h-.048,.022,hemp)
 }
 for(const y of [.019,b])k.wood([-a,y,0],[a,y,0],.064,.044,tone)
 k.pane([-a,.024,0],[a,.024,0],[a,b,0],[-a,b,0])
 if(sash){
  k.wood([0,.023,0],[0,b,0],.029,.043,tone)
  k.wood([-a,h*.53,0],[a,h*.53,0],.023,.023,tone)
  k.rod([0,h*.53,-.029],[min(.083,a),h*.53,-.031],.008,iron)
 }
 for(const x of [-a,a])for(const y of [.033,b])k.rod([x,y,-.036],[x,y,.037],.006,sap)
}
// In wall coordinates u increases in the same direction as the plan.
// The face transform can reverse that direction, including at S.valley.
function voids(c,f,except){
 const holes=[]
 for(const [id,o] of Object.entries(c.open))if(id!==except&&!Array.isArray(o.at)&&wallOf(id)===f&&o.leaf!=='filled'){
  holes.push([o.at-o.size[0]/2,o.sill,o.at+o.size[0]/2,o.sill+o.size[1]])
 }
 const g=c.upper.pane
 if(g?.face===f)holes.push([g.at[0],g.y[0],g.at[1],g.y[1]])
 return holes
}
const spare=(r,holes)=>holes.reduce((parts,h)=>parts.flatMap(p=>subtract(p,h)),[r])

function opening(k,plan,home,id,o){
 const c=plan[home],f=wallOf(id),[w,h]=o.size,u=o.at,y=o.sill
 if(o.leaf==='filled'||o.leaf==='shut')return
 if(o.leaf==='sky'){
  if(!hasPoles(c))return
  const ss=slopes(c),uv=ss.map(q=>q.uv(...o.at)),s=uv[0][1]<=ss[0].V?0:1,[x,z]=uv[s],e=ss[s]
  const A=e.at(x-w/2,z-h/2,.15),B=e.at(x+w/2,z-h/2,.15)
  const C=e.at(x+w/2,z+h/2,.15),D=e.at(x-w/2,z+h/2,.15)
  for(const [a,b] of [[A,B],[B,C],[C,D],[D,A]])k.wood(a,b,.07,.106,old)
  k.pane(A,B,C,D);k.rod(e.at(x,z-h/2,.15),e.at(x,z+h/2,.15),.018,sap)
  return
 }
 const tint=o.frame==='painted'?stain(plan):o.frame==='white'?milk:wood
 const fixed=glazing(c,id,o)
 if(fixed){
  if(!fixed.rects.length)return
  for(const [a,b,x,t] of fixed.rects){
   const W=x-a,H=t-b
   if(W<.0001||H<.0001)continue
   k.within(faceAt(c,f,(a+x)/2,b,fixed.depth),()=>{
    if(W<.066||H<.081){k.box(0,H/2,0,W,H,.055,tint);return}
    const full=abs(W-w)+abs(H-h)<.0001
    rim(k,W,H,tint,o.leaf==='sash'||o.leaf==='deep',full?.004:0)
    if(b===y&&W>.095)stool(k,full?W:W-.073)
   })
  }
 }
 if(o.outer==='none'&&o.frame==='none')return
 const p=faceAt(c,f,u,y,.043),reverse=Math.cos(p.yaw)-Math.sin(p.yaw)<0
 const gaps=voids(c,f,id).map(([a,b,x,t])=>[reverse?u-x:a-u,b-y,reverse?u-a:x-u,t-y])
 // A shutter lying back against the wall must stop at the next light.
 // Cut the stock here, so the ends and even the little iron straps close.
 function fit(X,Y,D,W,H,T,tone,upright=false){
  const r=[X-W/2,Y-H/2,X+W/2,Y+H/2]
  for(const [a,b,x,t] of spare(r,gaps)){
   if(x-a<.002||t-b<.002)continue
   if(upright)k.wood([(a+x)/2,b,D],[(a+x)/2,t,D],x-a,T,tone)
   else k.box((a+x)/2,(b+t)/2,D,x-a,t-b,T,tone)
  }
 }
 k.within(p,()=>{
  if(o.frame!=='none'){
   for(const x of [-1,1])fit(x*(w/2+.035),h/2,0,.078,h+.14,.022,tint)
   fit(0,h+.035,0,w+.17,.071,.023,tint)
  }
  const hw=min(.38,w*.47),hh=o.outer==='half'?h*.54:h
  if(o.outer==='none')return
  for(const s of (['one','scuretto','half'].includes(o.outer)?[1]:[-1,1])){
   const x=s*(w/2+.045+hw/2)
   if(o.outer==='half'){
    for(let i=0;i<9;i++)fit(x+(i-4)*hw/9,hh/2+.07,.056+.014*sin(i*2.4),hw/9+.003,hh+.014*sin(i*1.4),.017,i===6?hemp:fabric(plan))
   }else if(o.outer==='slats'){
    const count=ceil(hh/.065)
    for(let i=0;i<count;i++)fit(x,.034+i*hh/count,.05,hw,.043,.042,ash)
   }else{
    for(let i=-1;i<=1;i++)fit(x+i*hw/3,(hh+.005)/2,.046,hw/3-.004,hh-.045,.033,tint,true)
   }
   for(const y of [hh*.19,hh*.83])fit(x-s*.025,y,.077,hw,.032,.009,iron)
  }
 })
}

// Rectangles under a pole or between two jambs. Keep the bare rock around
// the salt recess and behind a stove, even inside a whitewashed room.
// A float leaves a shallow, rounded tail. Pale ridges die back into
// the next pass. The edge returns into the reveal, so there is no open
// seam behind the skim when looking across it from the doorway.
function skim(k,W,L,H,d,tone,band){
 const side=d>0?1:-1,t=side*.0095,back=d>0?-d-.009:Math.min(.058,-d-.54)
 const v=.94+.061*k.r(),w=W/2
 const p=(x,y,z=t)=>[x,y,z]
 k.quad(p(-w,L),p(w,L),p(w,H),p(-w,H),tone,v)
 for(const x of [-w,w])k.quad(p(x,L),p(x,H),p(x,H,back),p(x,L,back),tone,v*.76)
 for(const y of [L,H])k.quad(p(-w,y),p(w,y),p(w,y,back),p(-w,y,back),tone,v*.83)
 if(band&&L+.53<H)k.box(0,L+.48,t-.003,W,.091,.006,red)
 if(W<.08||H-L<.15)return
 for(let i=0;i<4;i++){
  const x=(k.r()-.5)*W*.29,l=W*(.13+k.r()*.21),y=L+(.09+i*.258+k.r()*.085)*(H-L)
  const A=p(x-l,y,t),B=p(x+l,y+.006,t),C=p(x+l*.35,y+.007,t+side*.002),D=p(x-l*.65,y+.003,t+side*.002)
  k.quad(A,B,C,D,tone,i===1?.93:1.04)
  k.quad(D,C,p(x+l*.21,y+.013),p(x-l*.65,y+.009),tone,v*.86)
 }
}
function facing(k,c,f,low,high,lo,hi,d,mode,tone,extra=[]){
 const holes=[...extra]
 for(const [a,y,b,t] of voids(c,f))holes.push([a-.035,y-.04,b+.035,t+.064])
 if(d<0){
  const seat=eaveSeat(c,f)
  if(seat)holes.push([seat.rect[0],seat.low-max(0,-d-c.wall+.018)/Math.tan(c.pitch*PI/180),seat.rect[2],Infinity])
 }
 const panel=mode==='boards'||mode==='half',width=panel?.156:.32
 const cuts=new Set([lo,hi])
 for(let i=1;i<ceil((hi-lo)/width);i++)cuts.add(lo+(hi-lo)*i/ceil((hi-lo)/width))
 for(const [a,,b] of holes){if(a>lo&&a<hi)cuts.add(a);if(b>lo&&b<hi)cuts.add(b)}
 const list=[...cuts].sort((a,b)=>a-b)
 for(let i=1;i<list.length;i++){
  const a=list[i-1],b=list[i],m=(a+b)/2,W=b-a,p=faceAt(c,f,m,0,d)
  if(W<.007)continue
  const y=typeof low==='number'?low:low(a,b)
  const Y=min(high,wallHead(c,p.at[0],p.at[2])-.027)
  let ranges=[[y,Y]]
  for(const [l,t,r,h] of holes)if(m>=l&&m<=r)
   ranges=ranges.flatMap(([g,v])=>t>=v||h<=g?[[g,v]]:[[g,t],[h,v]])
  for(const [L,H] of ranges){
   if(H-L<.028)continue
   k.within(p,()=>{
    if(panel){
     k.wood([0,L,0],[0,H,0],W-.004,.031,i%4?tone:old,1)
     for(const y of [L+.06,H-.064])if(y>=L&&y<H)k.rod([0,y,-.018],[0,y,.019],.005,iron,5)
    }else skim(k,W,L,H,d,tone,mode==='band')
   })
  }
 }
}
// The stone returns in frameWalls end 22 mm outside the wall. Turn a
// larch stop back over that edge and carry the crown glass on the stool.
// Where Sole's little eye is still open, take the ridge load over both
// openings on one header. Keep both bearings clear of the old hay slot.
function upperLight(k,c,f){
 const g=c.upper.pane,{depth}=glazing(c,f),[a,b]=g.at,[s,t]=g.y
 const post=g.post,along=c.ridge==='z',P=(u,y,d=.074)=>faceAt(c,f,u,y,d).at
 const holes=voids(c,f).slice(0,-1)
 k.within(faceAt(c,f,(a+b)/2,s,depth),()=>rim(k,b-a,t-s,sap,false,0))
 function bed(rect){
  for(const [u,y,v,h] of spare(rect,holes))if(v-u>.002&&h-y>.002){
   const [x,Y,z]=P((u+v)/2,(y+h)/2,.026)
   k.box(x,Y,z,along?v-u:.032,h-y,along?.032:v-u,old)
  }
 }
 bed([a-.041,s-.038,b+.041,s]);bed([a-.041,t,b+.041,t+.032])
 bed([a-.032,s,a,t]);bed([b,s,b+.032,t])
 // Collect only the openings tied into this lintel.
 let l=a,r=b,head=t
 for(const [u,y,v,h] of holes)if(h>c.firm.y-.005&&y<=head+.15&&u<r+.12&&v>l-.12){
  l=min(l,u);r=max(r,v);head=max(head,h)
 }
 const H=head+.046,high=H+.127
 const leg=(u,y,h,W=.109)=>{
  if(h-y>.012)k.wood(P(u,y),P(u,h),along?W:.123,along?.123:W,oak,2)
 }
 const clear=post+.069<=l&&post-.069>=c.box[along?0:1]
 const left=clear?post:l-.076,right=r+.076
 k.wood(P(left-.075,(H+high)/2),P(right+.075,(H+high)/2),.136,high-H,oak,2)
 for(const u of [left,right]){
  leg(u,c.firm.y,H+.003,u===post?.135:.109)
  for(const h of [H+.039,H+.087])k.rod(P(u,h,.125),P(u,h,.147),.009,cut,8)
 }
 const [x,,z]=P(post,0)
 const repaired=c.roof.beams?.some(([i])=>i===1)
 const bearing=wallHead(c,x,z)-(repaired?.3065:.235)
 leg(post,high-.002,bearing-.074,.135)
 // The head block runs back under the end of the ridge.
 k.wood(P(post,bearing-.037,-.18),P(post,bearing-.037,.149),.174,.074,old,2)
}

function walls(k,plan,home){
 const c=plan[home],[a,b,x,z]=c.box,S=home==='sole'
 for(const [f,depth] of Object.entries(c.walls)){
  const side=f.split('.')[1],along=side==='hill'||side==='valley',[u,v]=along?[a,x]:[b,z]
  const up=coat(c,f),bare=upperCut(c,f)?.kind==='none'
  const edge=bare||up==='boards'||up==='glass'?c.firm.y:10
  if(!['dry','islands'].includes(depth)){
   const d=depth==='recessed'?.001:depth==='flush'?.022:.044
   const low=(l,r)=>{const q=faceAt(c,f,(l+r)/2,0).at;return ground(q[0],q[2])-.13}
   facing(k,c,f,low,edge,u,v,d,depth,dye(plan))
  }
  if(up==='boards')facing(k,c,f,c.firm.y,10,u,v,.049,'boards',old)

  for(const [name,r] of Object.entries(c.rooms)){
   const box=r.box,check=faceAt(c,f,0,0,-c.wall).at,axis=along?0:1
   const station=along?check[2]:check[0],b0=box[1-axis],b1=box[3-axis]
   if(abs(station-b0)>.01&&abs(station-b1)>.01)continue
   const w=c.winter,frame=w?.state==='stands'&&w.room===name&&w.kind==='boards'&&
    min(abs(w.box[1-axis]-station),abs(w.box[3-axis]-station))<.15
   const inside=frame?'boards':r.inside
   if(!['white','half','band','boards','recessed'].includes(inside))continue
   const low=c.floors[r.level]+.02,top=inside==='half'?low+1.05:frame?low+w.height:r.level?10:c.floors[1]-c.deck
   const n=c.niche,holes=[]
   if(side===n.wall&&r.level)holes.push([n.at-.46,n.y-.46,n.at+.46,n.y+.46])
   if(!S&&side==='wood')holes.push([-6.64,-3,-5.17,3])
   if(!S&&side==='valley'&&r.level)holes.push([-7.43,-3,-6.25,3])
   if(!S&&side==='pass')holes.push([-6.66,-3,-5.7,3])
   if(S&&side==='field'&&name==='low')holes.push([-6.69,-3,-5.64,3])
   const cutouts=frame?c.winter.box:box
   // Return the perpendicular lining behind the jamb. Allow the board
   // thickness and the projecting heads of the two iron pins.
   let inset=frame?.109:inside==='recessed'?.003:.042
   const g=c.upper.pane
   if(frame&&g&&axis===(S?1:0)&&abs(box[axis]-(c.box[axis]+c.wall))<.01){
    inset=min(inset,max(.024,min(...g.at.map(u=>abs(station-u)))-.026))
   }
   facing(k,c,f,low,bare&&!frame?min(top,c.firm.y):top,cutouts[axis]+.013,cutouts[axis+2]-.013,-c.wall-inset,inside,
    ['boards','half'].includes(inside)?wood:milk,holes)
  }
 }
}
// The little room has a board ceiling, low by the eaves. A pole carries
// the joint where the flat boards meet the two short slopes. All lengths
// are in metres. The hatch into the passage stays over a metre wide.
// The roof-light's dimensions are measured on the pitch. Continue the
// clear opening down to the ceiling, clipping the boards on both axes.
function ceiling(k,c,w,y,h,cloth){
 const [a,b,x,z]=w.box,F=c.ridge==='x'
 const [u,U,v,V]=F?[a,x,b,z]:[b,z,a,x]
 const roof=t=>min(y+w.height,wallHead(c,F?a:t,F?t:b)-.169)
 const openings=Object.values(c.open).filter(o=>o.leaf==='sky'&&o.room===w.room)
 const holes=openings.map(o=>{
  const [l,s]=F?o.at:[o.at[1],o.at[0]],r=o.size[0]/2+.012,t=o.size[1]*Math.cos(c.pitch*PI/180)/2+.018
  return [l-r,s-t,l+r,s+t]
 })
 const n=cloth?10:ceil((V-v)/.151)
 const edges=Array.from({length:n+1},(_,i)=>v+i*(V-v)/n)
 for(const [,l,,r] of holes)for(const t of [l,r])if(t>v&&t<V)edges.push(t)
 edges.sort((a,b)=>a-b)
 for(let i=1;i<edges.length;i++){
  const D=edges[i]-edges[i-1],t=edges[i]-D/2
  if(D<.005)continue
  const H=cloth?y+h-.027*sin(i*.39):roof(t)
  const P=s=>F?[s,H,t]:[t,H,s]
  let segments=[[u,U]]
  for(const [l,g,r,q] of holes)if(t>=g&&t<=q)
   segments=segments.flatMap(([p,b])=>r<=p||l>=b?[[p,b]]:[[p,l],[r,b]])
  for(const [l,r] of segments)if(r-l>.01){
   if(cloth)k.box(...P((l+r)/2),F?r-l:D+.002,.009,F?D+.002:r-l,i===3?hemp:felt)
   else k.wood(P(l),P(r),D-.002,.029,i%7===2?oak:old,1)
  }
 }
}
function shell(k,c,w,y,h,place){
 const [a,b,x,z]=w.box,F=c.ridge==='x'
 const roof=(u,v)=>min(y+w.height,wallHead(c,u,v)-.169)
 const wall=(X,Z,U,V)=>{
  const dx=U-X,dz=V-Z,L=Math.hypot(dx,dz),n=ceil(L/.147),d=L/n-.003
  for(let i=0;i<n;i++){
   const u=X+dx*(i+.5)/n,v=Z+dz*(i+.5)/n,H=roof(u,v)
   k.wood([u,y+.012,v],[u,H,v],dx?d:.032,dz?d:.032,i%3?wood:old,2)
  }
  for(const H of [y+.07,y+h*.80])k.wood([X,H,Z],[U,H,V],.066,.072,oak)
  place({id:'dw.return.'+w.room,box:[X-.021,Z-.021,U+.021,V+.021],low:y,y:y+h,surface:'wood'})
 }
 if(F){wall(x,b,x,-4.43);wall(x,-3.17,x,z)}
 else if(w.room==='hill'){
  wall(x,b,x,z);wall(1.83,z,x,z)
  // Keep a way around the cross-wall door and the niche.
  wall(a,b,1.01,b)
 }
 k.wood([a,y+h-.46,b],[a,y+h,b+.46],.062,.044,oak)
}
function lining(k,c,plan,place){
 const w=c.winter
 if(!w||w.state!=='stands'||w.kind==='lime')return
 const [a,b,x,z]=w.box,y=c.floors[c.rooms[w.room].level],h=min(w.height,wallHead(c,a,b)-y-.169,wallHead(c,x,z)-y-.169)
 const cloth=w.kind==='cloth'
 ceiling(k,c,w,y,h,cloth)
 // The right corner of Sole's winter room coincides with the jamb.
 // Set the foot on the pier and take both rails to the shifted post.
 const corner=(X,Z)=>{
  const g=c.upper.pane,room=c.rooms[w.room].box
  if(!g)return [X,Z]
  const j=c.ridge==='z'?0:1,p=[X,Z]
  if(abs(p[1-j]-room[1-j])>.15)return p
  // A cloth cell in Faggio ends in the middle of the glass. Carry
  // the rail on to the pier so there is no prop across the light.
  if(cloth&&p[j]>g.at[0]&&p[j]<g.at[1])p[j]=p[j]>(g.at[0]+g.at[1])/2?g.at[1]:g.at[0]
  for(const [i,u] of g.at.entries())if(abs(p[j]-u)<.043){
   p[j]=max(room[j]+.042,min(room[j+2]-.042,u+(i?.046:-.046)))
  }
  return p
 }
 const A=corner(a,b),B=corner(x,b),C=corner(x,z),D=corner(a,z)
 for(const [X,Z] of [A,B,C,D]){
  k.wood([X,y,Z],[X,y+h,Z],.049,.049,sap)
  k.box(X,y+.024,Z,.083,.048,.083,rock)
 }
 const rail=([X,Z],[U,V],W,tone)=>k.wood([X,y+h,Z],[U,y+h,V],W,.055,tone)
 rail(A,D,.052,old);rail(B,C,.052,old)
 rail(A,B,.05,oak);rail(cloth&&D[1]>z?[D[0],z]:D,C,.05,oak)
 if(cloth){
  // Indented woven pleats on two sides. The gap faces into the room.
  const curtain=(A,B,n)=>{
   // Cut the hanging felt to the same old and new jambs. Work on
   // the actual pleated edge so the folds never poke into the glass.
   const j=A[0]===B[0]?1:0
   const holes=[]
   for(const f of Object.keys(c.walls)){
    if((/\.(hill|valley)$/.test(f)?0:1)!==j)continue
    const edge=faceAt(c,f,0,0,-c.wall).at[j?0:2]
    if(abs(A[1-j]-edge)>.15)continue
    for(const [l,s,r,t] of voids(c,f))holes.push([l-.036,s-.04,r+.036,t+.045])
   }
   const p=(i,H)=>[A[0]+(B[0]-A[0])*i/n+.017*sin(i*1.4),y+H,A[1]+(B[1]-A[1])*i/n+.021*sin(i*1.75)]
   for(let i=0;i<n;i++){
    const lo=.085+.017*sin(i)
    const a=p(i,0),b=p(i+1,0),t=j*2
    const point=(u,Y)=>{
     const q=(u-a[t])/(b[t]-a[t])
     return [a[0]+(b[0]-a[0])*q,Y,a[2]+(b[2]-a[2])*q]
    }
    const tone=i===3||i===n-4?hemp:fabric(plan),v=.82+.17*k.r()
    for(const [l,s,r,H] of spare([a[t],y+lo,b[t],y+h],holes))
     if(r-l>.002&&H-s>.002)k.quad(point(l,s),point(r,s),point(r,H),point(l,H),tone,v)
    if(!(i%4))k.loop(...p(i,h),.016,.04,.004)
   }
  }
  curtain(A,D,24);curtain(A,[B[0]-.51,B[1]],18)
 }else shell(k,c,w,y,h,place)
}

// A temporary bent stands just behind the weather face. Merge neighboring
// openings before placing jack studs. A minimum bearing is kept on each
// side. The posts above the head bear on it instead of hanging in air.
function bent(k,c,f){
 const along=/\.(hill|valley)$/.test(f),j=along?0:1
 const l=c.box[j],h=c.box[j+2],hh=c.firm.y
 const P=(u,y)=>faceAt(c,f,u,y,-c.wall+.064).at
 const seat=eaveSeat(c,f)
 const top=u=>{
  const [x,,z]=P(u,0)
  const head=wallHead(c,x,z)-.18
  return seat&&u>=seat.rect[0]-.07&&u<=seat.rect[2]+.07?min(head,seat.low-.005):head
 }
 const slots=voids(c,f).filter(r=>r[3]>hh+.0001).sort((a,b)=>a[0]-b[0]),bays=[]
 for(const q of slots){
  const last=bays.at(-1)
  if(last&&q[0]<last[2]+.245){
   last[1]=min(last[1],q[1]);last[2]=max(last[2],q[2]);last[3]=max(last[3],q[3])
  }else bays.push(q)
 }
 const stud=(u,a,b,w=.107)=>{
  if(b-a>.022)k.wood(P(u,a),P(u,b),along?w:.121,along?.121:w,sap,1)
 }
 const rail=(a,b,y,H)=>{
  if(b-a>.023)k.wood(P(a,y+H/2),P(b,y+H/2),.15,H,oak,1)
 }
 const base=hh+.16
 let start=l
 for(const [a,y,b,t] of bays){
  if(y<base+.04){
   rail(start,a-.12,hh,.16);start=b+.12
  }
  const Y=t+.013
  for(const u of [a-.064,b+.064]){
   stud(u,y<base+.04?hh:base,Y)
   stud(u,Y+.126,top(u))
   k.rod(faceAt(c,f,u,Y+.06,-c.wall-.016).at,faceAt(c,f,u,Y+.06,-c.wall+.027).at,.009,old,7)
  }
  rail(a-.122,b+.122,Y,.128)
  if(y>base+.12)rail(a-.003,b+.003,y-.085,.075)
 }
 rail(start,h,hh,.16)
 const n=ceil((h-l)/1.33)
 for(let i=0;i<=n;i++){
  const u=l+(h-l)*i/n,Y=top(u),bay=bays.find(([a,,b])=>u>a-.183&&u<b+.183)
  if(!bay)stud(u,base-.003,Y,.125)
  else if(u>=bay[0]+.07&&u<=bay[2]-.07){
   stud(u,base,bay[1]-.084,.125)
   stud(u,bay[3]+.14,Y,.125)
  }
  if(i!==0&&i!==n)continue
  // A short knee stays inside the remaining pier.
  const run=min(.49,...bays.map(([a,,b])=>i?u-b-.131:a-u-.131))
  if(run>.145){
   const v=u+(i?-run:run),cap=min(Y,top(v),top((v+u)/2))
   if(cap-run>base)k.wood(P(u,cap-run),P(v,cap),.094,.087,wood)
  }
 }
}

function timber(k,c){
 const r=c.roof,[a,b,x,z]=c.box,F=c.ridge==='x'
 if(r.state==='gone'&&c.upper.kind!=='found'&&(c.upper.kind!=='none'||c.upper.frame))
  for(const f of c.firm.faces)bent(k,c,f)
 if(r.beams?.length){
  const m=F?(b+z)/2:(a+x)/2
  const P=t=>F?[t,wallHead(c,t,m)-.21,m]:[m,wallHead(c,m,t)-.21,t]
  const start=F?a:b,last=F?x:z
  for(const [i,kind] of r.beams)if(i===1){
   const end=kind==='new'?last:(start+last)/2
   k.wood(P(start),P(end),.172,.193,oak,3)
   for(const u of [end-.41,end-.22]){
    const [X,Y,Z]=P(u)
    k.box(X,Y,Z,F?.046:.192,.209,F?.192:.046,iron)
   }
  }
 }
 for(const side of slopes(c)){
  if(r.under==='boards')sarking(k,c,side,oak,sap)
  if(r.rain==='larch'&&r.state!=='gone'){
   for(const d of [-.082,-.13])k.wood(side.at(0,d,-.092),side.at(side.len,d,-.092),.054,.082,old,0)
   k.wood(side.at(0,-.142,-.041),side.at(side.len,-.142,-.041),.043,.073,old)
  }
  if(r.state!=='gone'&&r.state!=='found'&&!r.on&&!r.off){
   // New, sound stones bedded into the drip. The far side is quieter
   // when moss was kept. Leave a tooth of shadow between the stones.
   const n=ceil(side.len/.54)
   for(let i=0;i<n;i++){
    const [X,Y,Z]=side.at((i+.5)*side.len/n,-.045,.017)
    const w=side.len/n+.013,d=r.edge==='thin'?.15:.245
    k.stone(X,Y,Z,F?w:d,.037,F?d:w,r.look==='part'&&i%2?0x99968a:r.moss==='kept'?0x666858:rock)
   }
  }
 }
}

function decor(k,c,plan,home,place,seat){
 for(const [n,r] of Object.entries(c.rooms)){
  const id=roomKey(home,n),floor=c.floors[r.level],bed=c.beds.find(q=>q.room===n)
  const kind=bed?'sleep':r.use.includes('work')?'work':r.use.includes('sit')?'sit':null
  if(!kind)continue
  const box=bed?.at||furnishing(plan,id,kind)
  if(!box)continue
  const [a,b,x,z]=box,X=(a+x)/2,Z=(b+z)/2,W=x-a,D=z-b
  const lying=kind==='sleep',work=kind==='work',h=work?.74:lying?.375:.43,Y=floor+h
  const plank=plan.site.things.find(t=>t.rule===1&&abs(t.at[0]-X)<.005&&abs(t.at[1]-Z)<.005)
  const tint=plank?.thing==='paintedDoor'?0x53675c:plank?old:oak
  for(const u of [a+.056,x-.056])for(const v of [b+.063,z-.063])
   k.wood([u,floor,v],[u,Y-.038,v],.065,.065,old)
  if(lying){
   k.box(X,Y-.092,Z,W,.155,D,bed.kind==='box'?oak:old)
   for(const z1 of [b+.04,z-.04])for(let i=0;i<3;i++)k.box(X,Y-.14+i*.015,z1,W+.025,.006,.015,sap)
   const n=14
   for(let i=0;i<n;i++){
    const t=(i+.5)/n,s=.029*sin(t*PI)
    k.box(X,Y-.028+s,b+t*D,W-.018,.067,D/n+.001,i===3||i===5?hemp:fabric(plan),.90+k.r()*.14)
   }
   k.box(X,Y+.057,b+D*.19,W*.66,.075,min(.41,D*.3),milk)
   k.box(X,Y+.059,b+D*.21,W*.69,.077,.014,red)
  }else{
   const along=W>D,count=along?ceil(D/.14):ceil(W/.14)
   for(let i=0;i<count;i++){
    const v=b+D*(i+.5)/count,u=a+W*(i+.5)/count
    k.wood(along?[a,Y-.026,v]:[u,Y-.026,b],along?[x,Y-.026,v]:[u,Y-.026,z],(along?D:W)/count-.003,.052,tint,2)
   }
   if(work){
    for(let i=0;i<5;i++)k.box(X+.028*i,Y+.001,Z,.003,.002,.04+i*.006,plank?cut:ash)
    if(plank?.thing==='paintedDoor')scores((u,v,w)=>{
     if(along)k.box(a+.114+v,Y+.002,b+.086+u,.004,.003,w,cut)
     else k.box(a+.083+u,Y+.002,b+.134+v,w,.003,.004,cut)
    })
    k.box(X-.03,Y+.014,Z+.068,.12,.028,.044,oak)
   }
  }
  place({box,y:Y,low:floor,id:'dw.bed.'+id,surface:'wood'})
  if(!work){
   const light=bed&&c.open[bed.wakes]
   const view=light?(Array.isArray(light.at)?[light.at[0],0,light.at[1]]:faceAt(c,bed.wakes,light.at,light.sill).at):null
   seat(box,Y,id,lying,view?Math.atan2(X-view[0],Z-view[2]):0)
  }
 }
}
// Keep the floor datum used by the walker. Only the split surface and
// the small lips of the joints stand above the compacted bedding.
function stable(k,c){
 for(const r of Object.values(c.rooms)){
  if(r.level||!['slabs','larch'].includes(r.floor))continue
  const [a,b,x,z]=r.box,Y=c.floors[0]
  if(r.floor==='larch'){
   const n=ceil((z-b)/.204)
   for(let i=0;i<n;i++){
    const t=b+(i+.5)*(z-b)/n
    k.wood([a,Y-.018,t],[x,Y-.018,t],(z-b)/n-.004,.061,i%3?wood:oak,3)
    for(const u of [a+.054,x-.054])k.rod([u,Y+.009,t],[u,Y+.014,t],.006,iron,6)
   }
  }else{
   const n=ceil((z-b)/.44),D=(z-b)/n
   for(let i=0;i<n;i++){
    const m=ceil((x-a)/.63)+i%2,w=(x-a)/m
    for(let j=0;j<m;j++){
     const X=a+(j+.5)*w,Z=b+(i+.5)*D
     k.stone(X,Y-.025,Z,w+.027,.071+.008*k.r(),D+.019,(i*3+j)%4?rock:0x686963)
    }
   }
  }
 }
}
function paths(k,plan,place){
 const f=plan.site.front,d=plan.site.passage
 if(f.kind==='porch'||plan.site.yard==='terrace'){
  const [a,b,x,z]=f.floor||stoop.floor
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
   const w=(x-a)/7,D=(z-b)/4,u=a+w*(i+.5),v=b+D*(j+.5),Y=ground(u,v)
   k.stone(u,Y+.035,v,w+.044,.089,D+.047,i%2?rock:0x868479)
   place({box:[u-w/2,v-D/2,u+w/2,v+D/2],y:Y+.077,id:'dw.flags',surface:'slate'})
  }
 }
 if(f.kind==='porch'){
  const {z,y,size}=f.beam
  for(const [x,v,w] of [f.pier,f.column]){
   const base=ground(x,v)+.047,round=x===f.column[0],R=round?w:w/2,H=(y-base)/15
   for(let i=0;i<15;i++){
    const D=R*2*(i===0||i===14?1.12:.97+.05*sin(i))
    k.stone(x,base+(i+.5)*H,v,D,H,D,i%3?rock:0x77796e,round)
   }
   place({box:[x-R,v-R,x+R,v+R],y:y+size,low:base-.09,id:'dw.pier',surface:'stone'})
  }
  k.wood([.02,y+size/2,z],[4.36,y+size/2,z],size,size,oak,3)
  k.wood([2.25,y+size,z],[2.25,2.80,z],.157,.16,wood)
  for(let i=0;i<=10;i++){
   const u=.02+i*.444,Y=wallHead(plan.sole,u,0)
   k.wood([u,Y-.085,.3],[u,Y-.085,z+.28],.092,.129,oak)
   const a=min(u+.222,4.72),b=max(u-.222,-.22)
   for(let j=0;j<5;j++){
    const P=(s,t)=>[s,wallHead(plan.sole,s,0)+.072+.031*t,t]
    const v=.79+j*.301
    k.quad(P(b,v),P(a,v),P(a,v+.36),P(b,v+.36),j%2?rock:ash,.8+k.r()*.21)
    k.wood(P(b,v+.36),P(a,v+.36),.049,.036,ash,0)
   }
  }
 }else if(f.kind==='work'||f.kind==='kitchen'){
  for(const x of [.77,1.89])for(const z of [.76,1.11])k.wood([x,ground(x,z)-.048,z],[x,.72,z],.06,.064,old)
  k.box(1.33,.754,.936,1.46,.063,.549,f.kind==='work'?oak:rock)
  if(f.kind==='kitchen')k.stone(1.13,.83,.93,.43,.065,.4)
  place({box:[.6,.66,2.06,1.21],y:.784,id:'dw.worktop',surface:'wood'})
 }
 if(d.paved==='slabs'){
  for(let i=0;i<8;i++){
   const z=-2.73-i*.43,y=ground(-.65,z)+.05
   k.stone(-.64,y-.037,z,1.21,.097,.465)
   place({box:[-1.22,z-.217,-.04,z+.217],y:y+.01,id:'dw.walkway',surface:'slate'})
  }
 }
 if(d.kind!=='roof')return
 for(const z of d.beams)k.wood([-2.91,1.08,z],[.21,1.08,z],.16,.16,old,3)
 const z=(d.edge[0]+d.edge[1])/2
 for(const v of d.edge){
  const P=(x,t)=>[x,1.17+(1-t)*.71,z+(v-z)*t]
  for(let i=0;i<=6;i++)k.wood(P(-2.7+i*.45,0),P(-2.7+i*.45,1),.082,.11,wood)
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
   const x=-2.74+i*.46,t=j/5,Q=(x,t)=>{const v=P(x,t);v[1]+=.085;return v}
   k.quad(Q(x,t),Q(x+.458,t),Q(x+.458,t+.21),Q(x,t+.21),i%2?rock:ash)
   k.wood(Q(x,t+.21),Q(x+.458,t+.21),.039,.036,ash,0)
  }
 }
 k.wood([-2.7,1.12,d.edge[0]],[0,1.12,d.edge[0]],.086,.068,wood)
}

// Match the exact risers generated by timber.climb. The ladder has too
// little run to walk up. Its two grips land beyond the cut at either end.
function climbing(k,home,c,place){
 const l=c.levels[0]
 if(!l?.at||l.kind==='ladder')return
 const [y,Y]=c.floors,[a,b,x,z]=l.at.length===4?l.at:[l.at[0]-.4,l.at[1]-1.3,l.at[0]+.4,l.at[1]+1.3]
 const along=x-a>z-b,n=round((Y-y)/.2),run=(along?x-a:z-b)/n
 const tone=l.kind==='steel'?iron:wood
 for(let i=0;i<n;i++){
  const h=y+(Y-y)*(i+1)/n,s=(along?a:b)+run*i
  const box=along?[s,b,s+run,z]:[a,s,x,s+run]
  place({box,y:h,low:h-.065,id:'dw.stair.'+home,surface:l.kind==='steel'?'iron':'wood'})
  if(l.kind==='steel')k.box((box[0]+box[2])/2,h+.004,(box[1]+box[3])/2,box[2]-box[0],.009,box[3]-box[1],iron)
 }
 for(const u of (along?[b,z]:[a,x])){
  const A=along?[a,y,u]:[u,y,b],B=along?[x,Y-.04,u]:[u,Y-.04,z]
  k.wood(A,B,.057,.113,tone)
 }
}
const closeTo=(x,z,b)=>x>b[0]-.015&&x<b[2]+.015&&z>b[1]-.015&&z<b[3]+.015
export function fittings(game,shop){
 const {hands,walk,scene}=game,all=new Map(),swing=new Map()
 function remove(id){
  const o=all.get(id)
  if(!o)return
  for(const f of o.off)f()
  o.root.removeFromParent()
  if(o.solid&&hands.ready)hands.refile(o.root)
  clear(o.root);all.delete(id)
 }
 function refresh(plan){
  const left=new Set(all.keys())
  function part(id,key,draw,solid=false,mat='wood'){
   left.delete(id)
   const token=JSON.stringify(key)
   if(all.get(id)?.token===token)return
   remove(id)
   const root=new T.Group(),off=[],k=batch(stamp(id)),place=s=>{if(walk.ways?.add)off.push(walk.ways.add(s))}
   root.name='dw.'+id
   const seat=(box,y,name,lying,yaw)=>{
    if(!hands.seats)return
    const f=hit=>{
     const {x,z,y:Y}=hit.point
     if(!closeTo(x,z,box)||Y<y-.07||Y>y+.2)return null
     return {id:'dw.seat.'+name,x:(box[0]+box[2])/2,z:(box[1]+box[3])/2,y,head:y+(lying?.34:.75),bed:lying,lying,yaw,exit:[walk.data.x,walk.data.z,walk.data.y]}
    }
    hands.seats.push(f)
    off.push(()=>{const i=hands.seats.indexOf(f);if(i>=0)hands.seats.splice(i,1)})
   }
   draw(k,place,seat,root,off)
   k.show(root,shop,solid,mat)
   if(root.children.length){scene.add(root);if(solid&&hands.ready)hands.refile(root)}
   all.set(id,{token,root,off,solid})
  }
  for(const home of HOMES){
   const c=plan[home],r=c.roof
   const active=Object.values(c.rooms).some(m=>['boards','half','white','band','recessed'].includes(m.inside))
   if(active||c.winter?.state==='stands'||c.upper.kind!=='found'||Object.values(c.walls).some(v=>!['islands','dry'].includes(v)))
    part('lining.'+home,[c.rooms,c.walls,c.open,c.upper,c.winter,r.state,r.under,plan.site.look],(k,place)=>{walls(k,plan,home);lining(k,c,plan,place)})
   const g=c.upper.pane
   if(g)part('upper.'+g.face,[g,voids(c,g.face),r.beams],k=>upperLight(k,c,g.face),true)
   if(c.upper.kind!=='found'||r.state!=='found'||r.beams||r.rain==='larch')
    part('rafters.'+home,[c.upper,r.state,r.under,!!r.on,!!r.off,r.edge,r.look,r.rain,r.moss,r.beams,c.open],k=>timber(k,c))
   const lower=Object.values(c.rooms).filter(r=>!r.level).map(r=>r.floor)
   if(lower.some(t=>t==='larch'||t==='slabs'))part('stable.'+home,lower,k=>stable(k,c))
   if(c.levels[0]?.at)part('flight.'+home,c.levels,(k,place)=>climbing(k,home,c,place))
   const tops=plan.site.things.filter(t=>t.rule===1)
   if(c.beds.length||Object.values(c.rooms).some(r=>r.use.includes('work')||r.use.includes('sit')))
    part('living.'+home,[c.rooms,c.beds,tops,plan.site.look],(k,place,seat)=>decor(k,c,plan,home,place,seat),true)
   for(const [id,o] of Object.entries(c.open)){
    if(o.leaf==='plank'&&isDoor(id)){
     const source=game.store.deeds.findLast(d=>d.slot===id&&d.leaf)?.from
     if(source==='paintedDoor'||source==='greyDoor')part('jamb.'+id,[o,source],k=>{
      const post=faceAt(c,id,o.at+o.size[0]/2+.063,o.sill,-c.wall-.032)
      k.within(post,()=>jamb(k,source))
     })
    }
    if(windowLeaf(o)||o.outer!=='none'||o.frame!=='none'||o.leaf==='sky')
     part('light.'+id,[o,o.leaf==='sky'?null:[c.upper.pane,voids(c,wallOf(id),id)],plan.site.look,o.leaf==='sky'&&[r.state,r.under,hasPoles(c)]],k=>opening(k,plan,home,id,o),true)
    // houses.js hangs old, board and plank. Glass is a door only at a
    // passable threshold. Its hinge and its body move together.
    if(o.leaf==='glass'&&isDoor(id))part('glazed.'+id,o,(k,place,seat,root,off)=>{
     const [W,H]=o.size,p=faceAt(c,id,o.at,o.sill,-c.wall-.015),A=position(p,-W/2)
     k.within(at(W/2,0,0),()=>{
      rim(k,W-.012,H-.01,wood,true)
      for(let i=-2;i<=2;i++)k.box(i*W/5,H*.167,0,W/5-.003,H*.33,.034,oak)
      k.loop(W*.36,H*.49,-.06,.03,.052,.008,iron)
     })
     root.position.fromArray(A);root.rotation.y=p.yaw
     const key='dw.hinge.'+id
     // Register after the geometry and parent exist.
     off.push(()=>{swing.delete(key);hands.remove(key,true)})
     swing.set(key,{root,id,W,H,p})
    })
   }
  }
  const {front,passage,yard}=plan.site
  if(front.kind!=='bench'||passage.kind!=='sky'||passage.paved==='slabs'||yard==='terrace')
   part('yardstone',[front,passage,yard],(k,place)=>paths(k,plan,place),true,'stone')
  for(const id of left)remove(id)
  for(const [key,o] of swing)if(!o.t){
   const {root,W,H}=o
   o.t=hands.hinge(key,root,{mass:23,material:'wood',max:1.67,
    shape:R=>[R.ColliderDesc.cuboid(W/2,H/2,.027).setTranslation(W/2,H/2,0)]})
   const blocks=(x,z,r,y=-Infinity)=>{
    const X=x-root.position.x,Z=z-root.position.z,A=o.p.yaw+o.t.value,C=Math.cos(A),S=Math.sin(A)
    if(y+1.7<root.position.y||y+.42>root.position.y+H)return false
    const s=max(0,min(W,X*C-Z*S))
    return Math.hypot(X-s*C,Z+s*S)<r+.024
   }
   if(game.obstacles){
    game.obstacles.push(blocks)
    all.get('glazed.'+o.id).off.push(()=>{const i=game.obstacles.indexOf(blocks);if(i>=0)game.obstacles.splice(i,1)})
   }
  }
 }
 function tick(){
  for(const o of swing.values())if(o.t&&o.t.value!==o.seen){
   o.seen=o.t.value;game.daylight?.mix(o.id,max(.55,sin(o.seen)))
  }
 }
 return {refresh,tick,dispose(){for(const id of [...all.keys()])remove(id)}}
}
