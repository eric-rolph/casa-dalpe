import * as T from 'three'
import {lintelOf} from '../plans.js'
import {ground,treads,wallHead} from '../site.js'
import {spots} from '../places.js'
import {rim} from './placing.js'
import {eaveSeat} from './frameCuts.js'
import {bedSeat,cutPanel,cutWay,finishWall,wallCut} from './frameWalls.js'
import {fittedFloor,fittedPoles,ridgeCore,ridgeSpan} from './frameTimber.js'
import {fittedBed,lifted,mask,openingsIn,roofLights} from './frameRoof.js'
import {cover,fixedLaps,packProps,propSeats} from './highRoofCover.js'
import {hasPoles} from './highRoof.js'
import {lay,there} from '../slabs.js'
import {layout} from './dwellingFlights.js'
import {again,CORE,cut,flag,FRONT,HASTE,Heap,hew,joints,masonry,rock,stack as courses,THIN} from './mason.js'
import {busy,material,silk,SKIN,skins} from './stone.js'
import {islands,rests,spin,webs} from './found.js'
import {hull,leaf,log,plank,rod} from './wood.js'
import {boards,climb,loose,pile,poles,props,TONE} from '../timber.js'

// The two cabins as plain boxes, cut out of the plan of the day: walls half a
// metre thick with their real openings, floors, poles, slabs, doors on their
// pins, and the stones that lie about. Everything is grey, but every measure
// is the one that a hand and an eye will find later.
//
// Each piece remembers which lines of the plan it was made from. After a deed
// only those pieces are cut anew whose lines have changed.
const {abs,cos,hypot,max,min,PI,sin,tan,exp}=Math,RAD=PI/180,LETTER={faggio:'F',sole:'S'}
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const seedOf=s=>{let n=7;for(const c of s)n=Math.imul(n,31)+c.charCodeAt(0)|0;return n}

// Kept files take their picture of wood or stone from here. There is none, so
// it is one grey point, and an even one where they ask for relief.
const dots=new Map()
export function texture(key=''){
 const flat=/-n$/.test(key);if(dots.has(flat))return dots.get(flat)
 const t=new T.DataTexture(new Uint8Array(flat?[128,128,255,255]:[188,188,188,255]),1,1);t.colorSpace=flat?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;dots.set(flat,t)
 return t
}

// ── A wall ───────────────────────────────────────────────────────────
// A plate of any outline, `d` deep, with holes through it that may be wider at
// the back. The outlines of front and back need not be the same, so that two
// walls meet in the corner of a house edge to edge, without a face between
// them. A hole without a back is a pocket.
function panel(put,P,front,back,holes,d0,d1,k,rims){
 const at=([u,y],d)=>P(u,y,d),o=P(0,0,0),into=P(0,0,1).map((v,i)=>v-o[i]),out=into.map(v=>-v),V=([u,y])=>new T.Vector2(u,y)
 // Corners that stand in one line across several holes are left out when a face
 // is cut into triangles, and then it is no longer closed. So each of them is
 // off by less than the thickness of a hair.
 const ring=([a,lo,b,hi],i)=>[[a,lo],[b,lo],[b,hi],[a,hi]].map(([u,y],j)=>[u+1.4e-4*((i*4+j+1)*.618034%1),y+1.4e-4*((i*4+j+1)*.754878%1)])
 const face=(line,rings,d,n)=>{
  const all=[line,...rings].flat().map(p=>at(p,d))
  for(const [i,j,l] of T.ShapeUtils.triangulateShape(line.map(V),rings.map(r=>r.map(V))))put.flat([all[i],all[j],all[l]],n,k)
 }
 const F=holes.map((h,i)=>ring(h.front,i)),B=holes.map((h,i)=>h.back?ring(h.back,i):F[i])
 face(front,F,d0,out)
 face(back,B.filter((_,i)=>holes[i].back),d1,into)
 // Round the edge, and round every hole. What looks which way is told by the middle.
 const band=(f,b,e0,e1,sign,only)=>{
  const mid=f.reduce((m,p)=>[m[0]+p[0]/f.length,m[1]+p[1]/f.length],[0,0])
  for(let i=0;i<f.length;i++){
   if(only&&!only.includes(i))continue
   const j=(i+1)%f.length,a=f[i],c=f[j];let n=[c[1]-a[1],a[0]-c[0]];if(n[0]*(a[0]-mid[0])+n[1]*(a[1]-mid[1])<0)n=[-n[0],-n[1]]
   const w=P(n[0]*sign,n[1]*sign,0).map((v,l)=>v-o[l]);put.flat([at(a,e0),at(c,e0),at(b[j],e1),at(b[i],e1)],w,k)
  }
 }
 band(front,back,d0,d1,1,rims)
 holes.forEach((h,i)=>{
  const e=h.back?d1:d0+h.deep;band(F[i],B[i],d0,e,-1)
  if(!h.back)put.flat(B[i].map(p=>at(p,e)),out,k)
 })
}
// Along which axis a wall runs, where its outer face lies and which way is in.
function side(home,c,name){
 const [a,b,p,q]=c.box
 return name==='hill'?{z:false,at:q,in:-1,from:a,to:p}:name==='valley'?{z:false,at:b,in:1,from:a,to:p}:name==='wood'||name==='pass'&&home==='sole'?{z:true,at:a,in:1,from:b,to:q}:{z:true,at:p,in:-1,from:b,to:q}
}
const frameOf=f=>f.z?(u,y,d)=>[f.at+f.in*d,y,u]:(u,y,d)=>[u,y,f.at+f.in*d]
// How far down the masonry goes: below the lowest grass at its foot, and below
// its own floor.
const foot=c=>{const [a,b,p,q]=c.box;let y=c.floors[0];for(const x of [a,(a+p)/2,p])for(const z of [b,(b+q)/2,q])y=min(y,ground(x,z));return y-.35}

// What closes a filled opening, behind the stones that one sees. Most are as
// thick as the wall. Two were laid in haste and are thinner, so that a niche
// is left inside, and day comes through some of their joints. They grow wider
// for the first three fingers, so that a lamp in the room still lights the far
// side for somebody who stands at the corner of the house. Daylight does not
// get far into such a hole: its sides are bright at the outer edge and black a
// hand further in, and what one sees from the room is a point.
const SHUT=.064
function fill(put,see,P,id,o,w){
 const [W,H]=o.size,a=o.at-W/2,b=o.at+W/2,lo=o.sill,hi=lo+H,list=o.leaf==='filled'&&HASTE[id]?joints(id,o):[],thin=!!HASTE[id],line=g=>[[a-g,lo-g],[b+g,lo-g],[b+g,hi+g],[a-g,hi+g]]
 // For the sun and the hands: one plate, with the holes in it.
 panel(put,P,line(.02),line(.02),list.map(j=>({front:cut(o,j,SHUT-.009,.003),back:cut(o,j,SHUT+.003,.003)})),SHUT-.009,SHUT+.003,TONE.schist)
 // And a second one behind it. The shadow of a lamp begins a hand behind what
 // throws it, so with the first alone every joint of the face would glow by
 // night. Its holes are low at their foot, or the sun would lie on the stones
 // below them.
 const back=thin?THIN:w-.06,wide=j=>{const [x0,y0,x1,y1]=cut(o,j,THIN);return [x0-.026,y0-.004,x1+.026,y1+.04]}
 panel(put,P,line(.02),line(.02),list.map(j=>({front:wide(j),back:wide(j)})),back,back+.012,TONE.schist)
 // For the eye: rubble in the dark, and the sides of the holes. Nobody bored
 // them: each is what four stones have left between them, flat here and with a
 // corner missing there, and what is left of its square is a splinter.
 const d1=thin?THIN-.022:w-.074,eight=(j,d,r,g=0)=>{const [x0,y0,x1,y1]=cut(o,j,d,g),m=(x0+x1)/2,n=(y0+y1)/2,H=r?r.H:[.29,.29,.29,.29];return [[x0,n],[x0+(m-x0)*H[0],y0+(n-y0)*H[0]],[m,y0],[x1+(m-x1)*H[1],y0+(n-y0)*H[1]],[x1,n],[x1+(m-x1)*H[2],y1+(n-y1)*H[2]],[m,y1],[x0+(m-x0)*H[3],y1+(n-y1)*H[3]]].map(([u,y],i)=>{const e=r?r[i]:0;return [u+(m-u)*e,y+(n-y)*e]})}
 panel(see,P,line(.03),line(.03),list.map(j=>({front:cut(o,j,SHUT,.001),back:cut(o,j,d1,.001)})),SHUT,d1,DARK)
 const shapes=new Map()
 for(const j of list){
  const r=dice(j.n),bend=Array.from({length:8},()=>.34*r()**2);bend.H=Array.from({length:4},()=>.05+.5*r()**1.5);shapes.set(j,eight(j,FRONT,bend).map(([u,y])=>[u-o.at,y-lo-H/2]))
  // Towards the room they get the light of the room, and only that.
  const at=[[.013,.15],[.027,.075],[.042,.02],[SHUT,.006],[.09,.02],[d1+.0005,.075]].map(([d,k])=>{const [x0,y0,x1,y1]=cut(o,j,d);return {ring:eight(j,d,bend).map(([u,y])=>P(u,y,d)),mid:P((x0+x1)/2,(y0+y1)/2,d),k}})
  for(let i=1;i<at.length;i++)for(let q=0;q<8;q++){
   const A=at[i-1],B=at[i],p=(q+1)%8,f=[A.ring[q],A.ring[p],B.ring[p],B.ring[q]],n=[0,1,2].map(v=>(A.mid[v]+B.mid[v])/2-(f[0][v]+f[1][v]+f[2][v]+f[3][v])/4),near=v=>{let l=1e9,k=0;for(const R of [A,B])for(const c of R.ring){const e=hypot(c[0]-v[0],c[1]-v[1],c[2]-v[2]);if(e<l){l=e;k=R.k}}return k}
   see.flat(f,n,near)
  }
  if(!thin)continue
  // The splinters in its four corners, towards the room.
  const [x0,y0,x1,y1]=cut(o,j,d1,.012),e=eight(j,d1,bend),into=P(0,0,1).map((v,i)=>v-P(0,0,0)[i]),V=([u,y])=>P(u,y,d1+.0005)
  for(const [c,q] of [[[x0,y0],0],[[x1,y0],2],[[x1,y1],4],[[x0,y1],6]]){const [a,b,d]=[e[q],e[q+1],e[(q+2)%8]],k=TONE.schist*(.3+.4*r());see.flat([V(c),V(a),V(b)],into,k);see.flat([V(c),V(b),V(d)],into,k)}
 }
 // Where each point of light lies: in the outer face, where the corner stone
 // sees it, how large it is there, and where it comes out on the other side.
 return list.map(j=>{const [x0,y0,x1,y1]=cut(o,j,FRONT),m=cut(o,j,THIN);return {at:P((x0+x1)/2,(y0+y1)/2,FRONT+.004),size:[x1-x0,y1-y0],back:P((m[0]+m[2])/2,(m[1]+m[3])/2,THIN),id,u:j.u,v:j.v,w:x1-x0,h:y1-y0,pts:shapes.get(j)}})
}
const LINTEL=.015,flatBox=(put,P,u0,y0,d0,u1,y1,d1,k)=>{const A=P(u0,y0,d0),B=P(u1,y1,d1);put.box(min(A[0],B[0]),y0,min(A[2],B[2]),max(A[0],B[0]),y1,max(A[2],B[2]),k)}
// The stones round an opening. The hole in the wall is a finger larger than
// the opening, and the one long stone above and the one below make it exact.
function around(put,P,id,o,w,inner=false){
 const r=dice(seedOf(id)+3),[W,H]=o.size,a=o.at-W/2,b=o.at+W/2,hi=o.sill+H,bear=o.lintel==='long'?.25:.2,L=lintelOf(W,o.lintel)
 flatBox(put,P,a-bear+.03*r(),hi,-LINTEL,b+bear-.03*r(),hi+L,w+LINTEL,TONE.schist)
 flatBox(put,P,a-.03,o.sill-.06,inner?-.003:-.03,b+.03,o.sill,w+.003,TONE.schist)
 return {front:[a,o.sill-.03,b,hi+.01],back:[a,o.sill-.03,b,hi+.01]}
}
const DARK=.03
function wall(put,see,home,c,name){
 const f=side(home,c,name),P=frameOf(f),w=c.wall,id=LETTER[home]+'.'+name,low=foot(c),t=tan(c.pitch*RAD),gable=f.z===(c.ridge==='x'),up=c.eave+t*w,holes=[],gaps=[]
 const line=(g,y)=>gable?[[f.from+g,low],[f.to-g,low],[f.to-g,y],[(f.from+f.to)/2,c.eave+t*(f.to-f.from)/2],[f.from+g,y]]:[[f.from+g,low],[f.to-g,low],[f.to-g,y],[f.from+g,y]]
 const seat=eaveSeat(c,id),work=wallCut(c,id)
 bedSeat(put,see,P,w,seat)
 const body=cutPanel(put,seat),face=cutPanel(see,seat)
 put=cutPanel(body,work);see=cutPanel(face,work)
 // Where a wall is opened over an old filled hole, the mason takes that one out
 // and lays the rest of it into the wall. The same goes for the bed of a beam.
 const e=CORE,wide=[],all=of(c.open,id),reach=o=>{const e=o.lintel==='long'?.25:.2;return [o.at-o.size[0]/2-e,o.sill-.06,o.at+o.size[0]/2+e,o.sill+o.size[1]+lintelOf(o.size[0],o.lintel)]},meet=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],free=all.filter(([,o])=>o.leaf!=='filled').map(([,o])=>reach(o))
 for(const [k,o] of all){
  if(o.leaf==='filled'&&free.some(q=>meet(q,reach(o))))continue
  const h=around(put,P,k,o,w),[x0,y0,x1,y1]=h.front;holes.push(h);wide.push([x0-e,y0-e,x1+e,y1+e])
  if(o.leaf==='filled')gaps.push(...fill(put,see,P,k,o,w))
  if(o.leaf==='bar'){const n=max(2,Math.round(o.size[0]/.17));for(let i=1;i<n;i++){const u=o.at-o.size[0]/2+o.size[0]*i/n;put.pole(P(u,o.sill-.03,w*.4),P(u,o.sill+o.size[1]+.03,w*.4),.011,TONE.iron,[1,0,1])}}
 }
 // Old beds of beams, a hand and a half deep.
 const h=c.holes?.[id];if(h)for(const u of h.at)if(!free.some(q=>meet(q,[u-.08,h.y,u+.08,h.y+.16]))){const b=[u-.08,h.y,u+.08,h.y+.16];holes.push({front:b,deep:.25});wide.push(b)}
 panel(put,P,line(0,c.eave),line(w,up),holes,0,w,TONE.schist,gable?[0,2,3]:[0,2])
 rubble(see,P,line(e,c.eave+t*e-.02),line(w-e,c.eave+t*(w-e)-.02),wide,w)
 finishWall(body,face,c,f,P,work,all)
 return {gaps}
}
// Behind the stones that one sees lies rubble: small stuff and dust in the
// dark, a thumb behind both faces and behind the edges of every opening.
function rubble(see,P,front,back,wide,w){
 // Two openings close to each other share what is between them.
 for(let i=0;i<wide.length;i++)for(let j=0;j<i;j++){const a=wide[i],b=wide[j];if(a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]){if(a[0]+a[2]<b[0]+b[2]){const m=(a[2]+b[0])/2;a[2]=m-.002;b[0]=m+.002}else{const m=(b[2]+a[0])/2;b[2]=m-.002;a[0]=m+.002}}}
 panel(see,P,front,back,wide.map(b=>({front:b,back:b})),CORE,w-CORE,DARK)
}
const of=(open,id)=>Object.entries(open||{}).filter(([k,o])=>k.startsWith(id+'.')&&!Array.isArray(o.at))
// The wall between the two rooms of the long cabin. It ends in the stones of
// the others and is a body of its own.
function cross(put,see,c){
 const [z0,z1]=c.cross.z,w=z1-z0,a=c.box[0]+c.wall-.085,b=c.box[2]-c.wall+.085,P=(u,y,d)=>[u,y,z1-d],low=foot(c)+.02,m=(c.box[0]+c.box[2])/2,y=u=>wallHead(c,u,z0)-.004
 const work=wallCut(c,'S.cross'),body=put,face=see
 put=cutPanel(put,work);see=cutPanel(see,work)
 const line=[[a,low],[b,low],[b,y(b)],[m,y(m)],[a,y(a)]],holes=Object.entries(c.cross.open).map(([k,o])=>around(put,P,k,o,w,true))
 panel(put,P,line,line,holes,0,w,TONE.schist)
 const in_=line.map(([u,y])=>[u,y-.02]);rubble(see,P,in_,in_,holes.map(({front:[x0,y0,x1,y1]})=>[x0-CORE,y0-CORE,x1+CORE,y1+CORE]),w)
 finishWall(body,face,c,null,P,work,[])
}

// ── Doors ────────────────────────────────────────────────────────────
// On which side of the opening the pins sit, on which face of the wall the leaf
// lies, whether it swings outward, how far, and how it was left.
const PINS={'F.pass.door':{hi:true,out:false,max:1.75,start:0,mass:46},'S.field.door':{hi:false,out:true,max:1.9,start:0,mass:38},'S.in.door':{hi:false,out:true,max:1.7,start:1.2,mass:34}}
const DOORS=new Set(['old','plank','board'])
// The former solid column occupied the iron stove's firebox. Leave an
// opening over the grate and meet its collar above the door. The pieces
// for the hands own the appliance. These are the fixed parts of the house.
function chimney(c,home,group,shape){
 const f=c.flue,[a,b,u,v]=f.box,x=(a+u)/2,z=(b+v)/2
 const top=f.top??wallHead(c,x,z)+.6,up=c.floors[1],low=c.floors[0]
 const tube=f.state==='pipe',sole=home==='sole',spans=[]
 // In Faggio the passage is alongside the stack. Set the face of the
 // lower flue back inside the jamb, with the apron flush to the floor.
 const reveal=!sole&&c.open['F.pass.stable']
 const fires=c.fires.filter(t=>t.at[2]>a&&t.at[0]<u&&t.at[3]>b&&t.at[1]<v)
 const pier=fires.some(t=>t.base==='pier')
 const start=f.from==='down'||pier?0:1
 for(let i=start;i<2;i++){
  const y=i?up:low,end=i?top:up
  const stove=fires.find(t=>c.rooms[t.room].level===i),metal=tube&&(i||!pier)
  const from=stove?y+(stove.kind==='hearth'?1.316:stove.kind==='oven'?1.097:.961):y
  // A beam or the stove carries a short metal cowl. A masonry foundation
  // stands on paving below the deck, never on the planks above it.
  if(stove&&i>start){
   spans.push({box:[a+.022,b+.009,u-.022,b+.06,y,from],metal:false,back:true})
  }
  if(from<end)spans.push({box:metal?[x-.08,z-.08,x+.08,z+.08,from,end]:
   [a+.022,b+.02,u-.022,!i&&reveal?min(v-.02,reveal.at-.32):v-.02,from,end],metal})
 }
 function cut(put){
  for(const {box:[x0,z0,x1,z1,y0,y1],metal,back} of spans){
   if(metal){
    put.skin(SKIN.iron,[0,1,0],[.31,.62])
    put.pole([x,y0,z],[x,y1,z],.08,TONE.iron)
    for(let h=y0+.28;h+.02<y1;h+=.87)put.pole([x,h,z],[x,h+.018,z],.087,TONE.iron)
   }else{
    const n=Math.ceil((y1-y0)/.177),step=(y1-y0)/n
    for(let i=0;i<n;i++){
     const extra=back?0:.004*(i%3),lo=y0+i*step
     // Each course is its own piece of schist.
     put.skin(SKIN.edge,[0,1,0],[(.37*i)%1,(.23+.61*i)%1],SKIN.face)
     put.box(x0-extra,lo,z0-extra,x1+extra,lo+step,z1+extra,TONE.schist*(.92+.05*(i%4)))
    }
   }
  }
  if(!tube){
   put.skin(SKIN.edge,[0,1,0],[.44,.71],SKIN.face)
   put.box(a-.04,top-.066,b-.045,u+.04,top,v+.044,TONE.schist)
   for(const xx of [a+.035,u-.115])for(const zz of [b+.035,v-.115])put.box(xx,top,zz,xx+.08,top+.158,zz+.08,TONE.schist*.85)
   put.box(a-.062,top+.158,b-.058,u+.063,top+.199,v+.066,TONE.schist)
  }else if(!(sole&&c.fires.some(t=>t.room==='low'))){
   put.skin(SKIN.iron,[0,1,0],[.12,.4])
   for(const xx of [x-.069,x+.061])put.pole([xx,top,z],[xx,top+.132,z],.008,TONE.iron)
   put.pole([x,top+.121,z],[x,top+.138,z],.137,TONE.iron)
  }
 }
 return {name:'Flue '+home,key:[f,c.fires,shape],group,surface:tube?'iron':'stone',solid:true,cut,way:()=>spans.map(s=>s.box)}
}

// ── The pieces ───────────────────────────────────────────────────────
// Each has a name, a key, a surface and a function that cuts it. What stands in
// the way of a body is written down with it: [x1,z1,x2,z2,low,high]. `known` are
// those that surfaces.js reads off the plan itself, with their thresholds.
export function* pieces(plan){
 for(const home of ['faggio','sole']){
  const c=plan[home];if(!c.floors?.length)continue
  const L=LETTER[home],group='Grey '+home,[a,b,p,q]=c.box,w=c.wall,shape=[c.box,w,c.ridge,c.pitch,c.eave,c.floors]
  const cut=o=>[o.at,o.size,o.sill,o.lintel,o.leaf==='filled'?1:o.leaf==='bar'?2:0]
  const strip=(open,box)=>{
   // A wall in the way of a body, cut where an opening begins or ends.
   const along=box[2]-box[0]>box[3]-box[1]?0:1,gaps=open.filter(o=>!['filled','shut','bar'].includes(o.leaf)).map(o=>[o.at-o.size[0]/2,o.at+o.size[0]/2,o.sill,o.sill+o.size[1]]).sort((m,n)=>m[2]-n[2]),at=[box[along],box[along+2],...gaps.flatMap(g=>[g[0],g[1]])].sort((m,n)=>m-n),out=[],low=foot(c)
   for(let i=1;i<at.length;i++){
    const u=at[i-1],v=at[i],m=(u+v)/2;if(v-u<1e-6)continue
    const e=[...box];e[along]=u;e[along+2]=v;let y=low
    for(const g of gaps)if(g[0]<m&&g[1]>m){if(g[2]>y)out.push([...e,y,g[2]]);y=max(y,g[3])}
    out.push([...e,y,max(wallHead(c,e[0],e[1]),wallHead(c,e[2],e[3]),wallHead(c,(e[0]+e[2])/2,(e[1]+e[3])/2))])
   }
   return out
  }
  for(const f of Object.keys(c.walls||{})){
   const name=f.slice(2),s=side(home,c,name),open=of(c.open,f),box=s.z?[min(s.at,s.at+s.in*w),b,max(s.at,s.at+s.in*w),q]:[a,min(s.at,s.at+s.in*w),p,max(s.at,s.at+s.in*w)]
   const work=wallCut(c,f),seat=eaveSeat(c,f)
   yield {name:'Wall '+f,key:[shape,open.map(([k,o])=>[k,...cut(o)]),work,seat],group,surface:'stone',wall:true,cut:(put,see)=>wall(put,see,home,c,name),way:()=>cutWay(cutWay(strip(open.map(e=>e[1]),box),work),seat),solid:true,known:true}
  }
  if(c.cross)yield {name:'Wall '+L+'.cross',key:[shape,c.cross.z,wallCut(c,L+'.cross'),Object.entries(c.cross.open).map(([k,o])=>[k,...cut(o)])],group,surface:'stone',wall:true,cut:(put,see)=>cross(put,see,c),way:()=>cutWay(strip(Object.values(c.cross.open),[a+w,c.cross.z[0],p-w,c.cross.z[1]]),wallCut(c,L+'.cross')),solid:true,known:true}
  for(const [name,r] of Object.entries(c.rooms)){
   const id=L+'.'+name,surface=!r.level?r.floor==='earth'?'gravel':'stone':'wood',fill=r.level?c.fill:null
   yield {name:'Floor '+id,key:[shape,r.level,r.box,r.floor,r.gap,c.deck,fill],group,surface:fill?'gravel':surface,solid:true,cut:put=>{
    if(fill){const [x0,z0,x1,z1]=r.box;put.box(x0-.05,c.floors[0]-.05,z0-.05,x1+.05,fill.y,z1+.05,TONE.soil)}else fittedFloor(put,c,name)}}
   const one=r.level&&!fill&&boards(c,name).find(o=>o.loose)
   // Nobody has nailed this one down. It lies a little askew.
   if(one)yield {name:'Loose board '+id,key:[shape,r.box,r.floor,c.deck],group,surface:'wood',solid:true,cut:put=>loose(put,c,one)}
  }
  const roof=c.roof,sky=roofLights(c),lights=sky.map(l=>[l.f.side,...l.rect]),span=ridgeSpan(c)
  if(span)yield {name:'Ridge core '+home,key:[shape,span],group,surface:'wood',solid:true,dark:true,cut:put=>ridgeCore(put,c,span)}
  if(hasPoles(c))yield {name:'Poles '+home,key:[shape,c.over,roof.beams,lights],group,surface:'wood',solid:true,cut:put=>fittedPoles(put,c,sky)}
  if(roof.state!=='gone')yield {name:'Bedding '+home,key:[shape,c.over,c.cross?.z,lights],group,surface:'stone',solid:true,cut:put=>fittedBed(put,c,home,TONE.schist,sky)}
  yield {name:'Slabs '+home,key:[roof.state,roof.off,roof.on,roof.look,roof.moss,Object.values(c.open).filter(o=>Array.isArray(o.at)&&o.leaf!=='shut')],group,surface:'slate',solid:true,cut:put=>{const list=there(plan,home)
   // Which corners belong to which slab, for the hands that take one out.
   return cover(put,plan,home,L,sky,list,TONE.schist)}}
  if(roof.under==='boards')yield {name:'Sarking '+home,key:[shape,c.over,lights],group,surface:'wood',solid:true,dark:true,cut:put=>{
   for(const f of lay(home).sides){
    for(const [x,y,r,t] of openingsIn([[0,0,f.len,f.V]],sky.filter(l=>l.f.side===f.side)))
     put.body([-.047,-.029].flatMap(h=>[[x,y],[r,y],[r,t],[x,t]].map(([u,v])=>f.at(u,v,h))),0)
   }}}
  // In the picture of the shadow a roof is closed. The sun that comes through
  // it is worked out from the picture of its gaps, see below.
  if(roof.state!=='gone')yield {name:'Closed roof '+home,key:[shape,c.over,lights],group,surface:'slate',solid:false,dark:true,cut:put=>{
   for(const f of lay(home).sides){
    const [a,b,lo]=under(c,f,c.wall/2)
    for(const [x,y,r,t] of openingsIn([[a,lo,b,f.V]],sky.filter(l=>l.f.side===f.side)))
     put.body([-.004,.004].flatMap(h=>[[x,y],[r,y],[r,t],[x,t]].map(([u,v])=>f.at(u,v,h))),0)
   }}}
  if(roof.cloth&&roof.state!=='gone')yield {name:'Torn cloth',key:[roof.cloth,lights],group,surface:'cloth',solid:false,cut:put=>cloth(put,home,roof.cloth,sky.filter(l=>l.f.side===1))}
  const limit=layout(c,home)?Infinity:c.floors[1]-c.deck-.04
  if(c.levels.some(l=>l.at)||roof.props.length)yield {name:'Ways '+home,key:[c.levels,roof.props,shape,Number.isFinite(limit),propSeats(c)],group,surface:'wood',solid:true,cut:put=>{climb(put,c,limit);props(put,c);packProps(put,c,TONE.larch)},way:()=>roof.props.map(([x,z,m])=>[x-.07,z-.07,x+.07,z+.07,c.floors[0],m===undefined?wallHead(c,x,z):c.floors[1]])}
  if(c.flue.state!=='none')yield chimney(c,home,group,shape)
  for(const [f,kind] of Object.entries(c.walls||{}))if(kind==='islands'){const s=side(home,c,f.slice(2)),open=of(c.open,f)
   yield {name:'Old lime '+f,key:[shape,open.map(([k,o])=>[k,...cut(o)])],group,surface:'stone',solid:false,cut:put=>islands(put,frameOf(s),[[.75,1.55,.42,.5],[1.18,2.35,.5,.3],[3.72,1.72,.5,.42],[3.35,2.42,.55,.22],[3.9,.85,.3,.26],[2.3,2.62,.42,.2]],open.map(([,o])=>[o.at-o.size[0]/2-.03,o.sill-.07,o.at+o.size[0]/2+.03,o.sill+o.size[1]+lintelOf(o.size[0],o.lintel)+.01]),seedOf(f),u=>wallHead(c,u,c.box[3]))}}
  const silken=webs(plan,home);if(silken.length)yield {name:'Webs '+home,key:[shape,silken],group,surface:'cloth',solid:false,data:()=>spin(silken)}
  for(const [id,o] of [...Object.entries(c.open),...Object.entries(c.cross?.open||{})])if(DOORS.has(o.leaf))yield {name:'Door '+id,key:[shape,o.at,o.size,o.sill,o.leaf],group,surface:'wood',solid:true,door:hang(home,c,id,o)}
 }
 yield* rests(plan)
 const y=ground,F=plan.faggio?.terrace,B=plan.sole?.bench,out='Stones about'
 // A low place for hens under the terrace, open towards the valley.
 if(F?.box)yield {name:'Terrace',key:[F],group:out,surface:'stone',solid:true,known:true,way:()=>[[...F.box,-Infinity,F.top]],cut:put=>{
  const [a,b,p,q]=F.box,t=F.top,low=min(y(p,b),y(a,b),y(p,q))-.3,m=(a+p)/2,h=t-.62,moss=(h,r)=>r()<.3?-.35*r():.3*r(),wall=(box,low,top,n,open)=>courses(put,box,low,top,{n,deep:.16,grown:moss,open})
  // Paved with what was left over from the roof, and the old joints are green.
  paving(put,[a-.08,b-.03,p+.03,q+.02],t,73)
  if(F.hutch){
   wall([a-.05,b,m-.27,b+.6],low,t-.07,5,'w');wall([m+.27,b,p,b+.6],low-.01,t-.07,7,'');wall([a-.06,b+.585,p-.012,q-.012],low-.03,t-.07,9,'w')
   rock(put,[m-.47,h-.02,b-.012,m+.44,h+.13,b+.6],{n:11,rough:1.6,grown:.2});wall([m-.265,b+.004,m+.265,b+.6],h+.13,t-.07,13,'we')
   put.skin(SKIN.earth,[0,0,1],[.1,.4]);put.box(m-.29,low-.05,b+.05,m+.29,h-.42,b+.6,TONE.soil)}
  else wall([a-.05,b,p,q],low,t-.07,5,'w')}}
 if(B?.box)yield {name:'Bench',key:[B],group:out,surface:'stone',solid:true,known:true,way:()=>[[B.box[0],max(.001,B.box[1]),B.box[2],B.box[3],-Infinity,B.top]],cut:put=>{
  // Two long slabs on three feet, polished by everybody who sat there.
  const [a,b,p,q]=B.box,m=(a+p)/2+.13
  rock(put,[a,B.top-.095,b-.05,m-.001,B.top,q],{n:21,joint:1,wear:.0034,rough:1.25,tone:1.05,grown:.16});rock(put,[m+.001,B.top-.085,b-.05,p,B.top,q-.012],{n:27,joint:-1,wear:.0034,rough:1.25,tone:.95,grown:.1})
  for(const [i,x] of [a+.14,m-.19,p-.5].entries()){const low=min(y(x,b),y(x,q))-.25,h=(B.top-.1+low)/2+.06;rock(put,[x+.02,low,b-.05,x+.36,h-.003,q-.05],{n:31+i,rough:1.5,tone:.8,grown:-.35});rock(put,[x,h+.003,b-.05,x+.38,B.top-.082,q-.075],{n:41+i,rough:1.5,tone:.85,grown:.12})}}}
 if(plan.sole?.floors?.length)for(const s of treads){
  const [a,b,p,q]=s.box,wall=/stable/.test(s.id),low=wall?plan.sole.floors[0]-.05:min(y(a,b),y(a,q))-.2
  yield {name:'Step '+s.id,key:[s],group:out,surface:'stone',solid:true,known:true,way:()=>[[a,b,p,q,-Infinity,s.y]],cut:put=>rock(put,[a-(wall?.04:0),low,b,p+(wall?0:.04),s.y,q],{n:seedOf(s.id),wear:.012,rough:1.6,tone:.95,grown:.1})}
 }
 const site=plan.site
 // The stones one stands on to look, two far out on the slope and two at the
 // corners, and the steps between the houses.
 const lying=(name,key,list,way)=>({name,key,group:out,surface:'stone',solid:true,way,cut:put=>{
  for(const [i,{top,t,tone,grown=.12,soil=.8,cuts=2,wild=.02}] of list.entries())flag(put,top,t,{n:seedOf(name)+i,tone:tone/TONE.schist,grown,round:.012,cuts,wild,soil})}})
 if(plan.sole?.floors?.length)yield lying('Flat stones',[4],lookouts())
 if(site?.passage?.paved==='steps'&&F?.box&&plan.sole?.box)yield lying('Passage steps',[F.box,plan.sole.box],steps(F.box,plan.sole.box),()=>steps(F.box,plan.sole.box).flatMap(underfoot))
 for(const t of site?.things||[])if(t.thing==='tub'){const [x,z]=t.at;yield {name:'Tub',key:[t],group:out,surface:'iron',solid:true,way:()=>[[x-.8,z-.36,x+.8,z+.36]],cut:put=>{
  bath(put,x,z,min(y(x-.8,z-.3),y(x+.8,z+.3),y(x+.8,z-.3))-.04,y(x,z)+.56)}}}
 // Slabs that nobody has laid. The second heap lies further out on the meadow.
 const heap=site?.things?.find(t=>t.thing==='slabHeap');if(heap)for(const [i,[x,z]] of [heap.at,spots.slabHeapFar].entries()){
  const list=stack(x,z,61+i)
  yield {name:'Slab heap'+(i?' far':''),key:[heap],group:out,surface:'slate',solid:true,way:()=>onTop(list),cut:put=>{for(const [n,e] of list.entries())flag(put,e.points.slice(4),e.top-e.points[0][1]-.001,{n:n*7+i*91+5,tone:e.tone/TONE.schist,grown:n>8?.45:n%3?.12:-.3,round:.011,cuts:3,wild:.05})}}}
 const box=site?.water?.box;if(box){const [x,z]=box,h=y(x,z);yield {name:'Spring box',key:[box],group:out,surface:'stone',solid:true,way:()=>[[x-.55,z-.5,x+.55,z+.5,-Infinity,h+.22]],cut:put=>{courses(put,[x-.5,z-.45,x+.5,z+.45],h-.6,h+.145,{n:61,deep:.15,grown:(h,r)=>-.3-.3*r()});rock(put,[x-.58,h+.145,z-.52,x+.55,h+.22,z+.5],{n:63,rough:1.6,tone:.8,grown:-.6})}}}
 for(const e of site?.water?.ends||[])if(e.kind==='old-tap'){const [x,z]=e.at,h=y(x,z);yield {name:'Dead tap',key:[e],group:out,surface:'iron',solid:true,way:()=>[[x-.03,z-.03,x+.13,z+.03]],cut:put=>{
  // An iron pipe out of the grass, a brass cock on it, and its wheel.
  rod(put,[[x,h-.2,z],[x+.004,h+.2,z+.003],[x-.002,h+.5,z],[x+.012,h+.575,z],[x+.045,h+.6,z]],.0165,TONE.iron,{sides:8});rod(put,[[x+.04,h+.6,z],[x+.1,h+.598,z],[x+.125,h+.58,z],[x+.13,h+.545,z]],.0145,TONE.iron*1.5,{sides:8});rod(put,[[x+.075,h+.6,z],[x+.075,h+.645,z]],.007,TONE.iron,{sides:6});rod(put,[[x+.075,h+.64,z-.03],[x+.075,h+.643,z],[x+.075,h+.64,z+.03]],.0065,TONE.iron*1.3,{sides:6})}}}
}
// Slabs of all sizes over a rectangle, broken where they meet, on black earth.
function paving(put,[a,b,p,q],t,n){
 const r=dice(n);put.skin(SKIN.earth,[1,0,0],[0,0],SKIN.earth,-.42);put.box(a+.05,t-.07,b+.05,p-.05,t-.024,q-.05,TONE.soil*.75)
 for(let z=b;z<q-.05;){
  let d=.42+.32*r();if(q-z-d<.3)d=q-z;const k=(p-a)*(r()<.35?1:.36+.3*r()),cuts=k>(p-a)*.9?[a,p]:[a,a+k,p],lean=(r()-.5)*.09
  for(let i=1;i<cuts.length;i++){
   const x0=cuts[i-1]+(i>1?.007:0),x1=cuts[i]-(i<cuts.length-1?.007:0),z0=z+.007,z1=z+d-.007,s=i<cuts.length-1?lean:0,g=i>1?lean:0,h=()=>t-.004*r(),n=()=>.03*r()
   flag(put,[[x0+g+n(),h(),z0+n()*.5],[(x0+x1)/2,h(),z0+n()*.3],[x1+s-n(),h(),z0+n()*.5],[x1-n()*.4,h(),(z0+z1)/2],[x1-s-n(),h(),z1-n()*.5],[(x0+x1)/2,h(),z1-n()*.3],[x0-g+n(),h(),z1-n()*.5],[x0+n()*.4,h(),(z0+z1)/2]].map(([x,y,z])=>[max(a,min(p,x)),y,z]),.062,{n:r()*2**31|0,tone:.85+.3*r(),grown:r()<.4?-.2*r():.25*r(),round:.012})}
  z+=d}
}
// An old bath of cast iron out on the meadow. White it was, now it is brown
// inside as high as the water stood, and rust comes through where cows rubbed.
function bath(put,x,z,low,top){
 const H=top-low,N=30,white=[1.03,1,.93],rust=[1.75,.86,.42],brown=[1.25,.98,.66]
 const form=(w,d,h,k,p=3.2,off=0,dirt=0)=>Array.from({length:N},(_,i)=>{
  const a=(i+.5)/N*2*PI,c=cos(a),s=sin(a),run=max(0,sin(i*1.9+sin(i*.7)*3))**6,wear=max(0,sin(i*2.3+h*17)*sin(i*.9-h*9))**3,f=min(1,run*(h>.3?.8:.55)+wear*.7+dirt*.5),g=dirt?brown:rust
  return [x+off+Math.sign(c)*abs(c)**(2/p)*w,low+h,z+Math.sign(s)*abs(s)**(2/p)*d,white.map((v,j)=>(v*(1-f)+g[j]*f*.62)*k)]})
 const outer=[form(.5,.2,.07,.12),form(.6,.27,.1,.2,3,-.02),form(.655,.3,H*.32,.3),form(.7,.32,H*.55,.36),form(.74,.335,H*.8,.42),form(.765,.348,H-.03,.42)],lip=[form(.792,.36,H-.02,.44),form(.8,.364,H-.006,.5),form(.79,.355,H,.56),form(.77,.342,H-.001,.54),form(.752,.33,H-.008,.46)]
 const inner=[form(.738,.32,H-.05,.4),form(.71,.3,H*.72,.36),form(.69,.29,H*.63,.34,3.2,0,.3),form(.685,.288,H*.6,.16,3.2,0,1),form(.64,.265,H*.4,.12,3.2,0,1),form(.56,.22,.17,.08,3.2,0,1),form(.42,.15,.14,.055,3.2,0,1)]
 put.skin(SKIN.iron,[0,1,0],[.31,.62],undefined,0,0);hull(put,[...outer,...lip,...inner],{skin(){},round:true})
 for(const [u,v] of [[-.42,-.2],[-.42,.2],[.42,-.2],[.42,.2]])rod(put,[[x+u,low+.11,z+v*.8],[x+u*1.08,low+.06,z+v*1.1],[x+u*1.12,low-.03,z+v*1.25]],.026,TONE.iron,{sides:6,taper:-.3})
}
// Pale slabs that lie as the slope lies, two or three centimetres out of the
// turf. Feet and hands go by site.js there, so a stone may not stand up from it.
function lookouts(){
 const r=dice(23),y=ground
 return ['flatStone','secondStone','cornerSole','cornerFaggio'].map(n=>{
  const [x,z]=spots[n],h=y(x,z),big=n.endsWith('Stone')?1:.62
  // The low lookout sits in compacted earth at the foot of Sole.
  // Its exposed face takes the darker value of a worn threshold.
  return {x,z,t:.16,tone:TONE.schist*(n==='cornerSole'?.40:big===1?1.2:.95),grown:big===1?.25:.1,top:Array.from({length:7},(_,i)=>{const a=i/7*2*PI+.3*r(),d=big*(.5+.16*r()),u=x+1.25*d*cos(a),v=z+.85*d*sin(a);return [u,h+.026+.985*(y(u,v)-h),v]})}
 })
}
// Old steps in the middle of the way that the terrace leaves free, pushed into
// the ground and half as steep. Their edges are broken and not sawn.
function steps([,,left,above],[wall]){
 const r=dice(41),y=ground,mid=(left+wall)/2
 return Array.from({length:6},(_,i)=>{
  const z=above+.2-i*.66+(r()-.5)*.1,x=mid+(r()-.5)*.14,w=.4+.1*r(),d=.23+.04*r(),h=y(x,z)+.02,k=(y(x,z+d)-y(x,z-d))/2/d*.5,t=.12+.05*r(),e=(r()-.5)*.03
  // None is like the one below it: turned about, a corner gone, one end thick.
  const m=r()<.5?-1:1,thin=(r()-.5)*.36,top=[[-1,-.7],[-.55,-1],[.35,-.92],[1,-.75],[.94,.6],[.3,1],[-.4,.9],[-1.02,.62]].map(([u,v])=>{const X=x+w*u*(.86+.2*r()),Z=z+d*v*m*(.74+.36*r())*(1+thin*u);return [X,h+k*(Z-z)+e*(X-x)/w,Z]})
  return {top,x,z,t,tone:TONE.schist*(.62+.22*r()),grown:-.12*r(),soil:1,cuts:3,wild:.05}
 })
}
// The same step as the feet know it: level pieces from the lower edge to the
// upper one, each as high as the stone is there and no wider.
function underfoot({top}){
 const n=3,lo=min(...top.map(p=>p[2])),hi=max(...top.map(p=>p[2]))
 const across=z=>{const c=[];for(let q=0;q<top.length;q++){const s=top[q],e=top[(q+1)%top.length];if((s[2]-z)*(e[2]-z)<0){const f=(z-s[2])/(e[2]-s[2]);c.push([s[0]+(e[0]-s[0])*f,s[1]+(e[1]-s[1])*f])}}return c.sort((a,b)=>a[0]-b[0])}
 return Array.from({length:n},(_,i)=>{const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n,m=across(a+(b-a)*.36),o=across(b-(b-a)*.36);return [max(m[0][0],o[0][0]),a,min(m[1][0],o[1][0]),b,-Infinity,(m[0][1]+m[1][1]+o[0][1]+o[1][1])/4]})
}
// Eleven slabs on each other, none like the last. In the middle the top one is
// as high as a step can be.
function stack(x,z,seed){
 const r=dice(seed),out=[];let h=0
 for(let n=0;n<11;n++){const w=.45+.3*r(),d=.32+.2*r(),t=.035+.03*r(),u=x+(r()-.5)*.24,v=z+(r()-.5)*.2,s=(r()-.5)*.02,tone=TONE.schist*(.85+.3*r()),k=(r()-.5)*.12
  out.push({points:[[u-w,h-s,v-d+k],[u+w,h+s,v-d],[u+w,h+s,v+d-k],[u-w,h-s,v+d],[u-w,h+t-s,v-d+k],[u+w,h+t+s,v-d],[u+w,h+t+s,v+d-k],[u-w,h+t-s,v+d]],tone,box:[u-w,v-d+k/2,u+w,v+d-k/2],top:h+t});h+=t+.004}
 const up=ground(x,z)+.42-out.at(-1).top;for(const e of out){e.top+=up;for(const p of e.points)p[1]+=up}
 return out
}
// What a foot finds on it: the top one, and those below that stick out.
function onTop(list){
 const out=[]
 for(const {box:[a,b,c,d],top} of [...list].reverse())if(!out.some(o=>a>o[0]-.03&&b>o[1]-.03&&c<o[2]+.03&&d<o[3]+.03))out.push([a,b,c,d,-Infinity,top])
 return out
}
// The part of a slope that lies over the rooms, from the inner faces of the
// walls on, or from so far within them: where along the ridge it begins and
// ends, and how far up from the eave.
function under(c,f,within=c.wall){
 const [a,b,p,q]=c.box,x=c.ridge==='x',from=f.at(0,0,0)[x?0:2]
 return [(x?a:b)+within-from,(x?p:q)-within-from,(c.over.side+within)/cos(c.pitch*RAD)]
}
// What the sky does not come through, as the light wants to have it: every slab
// that lies there, poles, cloth, and the stones on the heads of the walls. Its
// picture of a slope begins at the last pole and not at the last slab.
export function shut(plan,home,side,slabs){
 const c=plan[home],f=lay(home).sides[side],out=[]
 // Only the long cabin has a projecting slate lip past the valley poles.
 const lip=(c.ridge==='x'?c.box[2]-c.box[0]+2*c.over.gable:c.box[3]-c.box[1]+c.over.hill+c.over.valley)-f.len
 const lights=roofLights(c).filter(l=>l.f.side===side)
 const bar=(...p)=>{for(const q of mask(p,lights))out.push(q.map(([u,v])=>[u+lip,v]))}
 if(c.roof.under==='boards'){
  bar([0,0],[f.len,0],[f.len,f.V],[0,f.V])
  return out
 }
 if(!hasPoles(c))return out
 for(const s of slabs)if(s.side===side)bar(...s.pts)
 for(const s of fixedLaps(c,home,lights))if(s.side===side)bar(...s.pts)
 for(const p of poles(c).list)if(p.side===side)bar([p.u-p.r,.03],[p.u+p.r,.03],[p.to+p.r,f.V],[p.to-p.r,f.V])
 const [a,b,lo]=under(c,f),rect=(u0,v0,u1,v1)=>bar([u0,v0],[u1,v0],[u1,v1],[u0,v1]);rect(-1,0,f.len+1,lo);rect(-1,0,a,f.V);rect(b,0,f.len+1,f.V);rect(-1,f.V-.085,f.len+1,f.V+.1)
 if(c.cross){const from=f.at(0,0,0)[2];rect(c.cross.z[0]-from,0,c.cross.z[1]-from,f.V)}
 if(c.roof.cloth&&side===1){
  const {at,torn,m,n}=spread(home,c.roof.cloth,lights)
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const from=i;while(i<n&&!torn(j,i))i++;if(i>from)bar(...at[j].slice(from,i+1),...at[j+1].slice(from,i+1).reverse())}
 }
 return out
}
// Dark cloth that somebody once pulled over the worst part of the roof. It has
// torn where the slabs below are gone.
// Stones on it, as shares of its width and its height.
const STONES=[[.06,.1],[.29,.06],[.71,.13],[.8,.07],[.95,.31],[.04,.46],[.09,.61],[.93,.86]]
function spread(home,box,lights){
 const {sides,slabs,holes}=lay(home),f=sides[1],[u0,v1]=f.uv(box[0],box[1]),[u1,v0]=f.uv(box[2],box[3]),n=56,m=44,r=dice(19),E=.008
 const lift=(u,v)=>{let h=0;for(const s of slabs)if(s.side===1&&u>s.a-.05&&u<s.b+.05&&v>s.lo-.05&&v<s.hi+.05)h=max(h,s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo)+s.t);return h}
 const at=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>{const u=u0+(u1-u0)*i/n,v=max(.02,v0)+(v1-max(.02,v0))*j/m,e=i===n?-.11-.07*sin(v*5.1)-.05*sin(v*13+1)-.02*r():0,g=j===m?-.07-.05*sin(u*4.3)-.03*r():j===0?.03+.02*sin(u*6.1)+.012*r():0;return [u+e,v+g]}))
 // Over each hole it has a rent, slanting across the joints and with ragged
 // lips. The threads next to it are drawn to its edge.
 const rent=new Set();for(const [k,o] of holes.entries()){
  const a=[.75,2.3,.95][k%3],R=t=>{const x=cos(t-a)/.2,y=sin(t-a)/.095;return (1+.16*sin(t*3+k)+.1*sin(t*7+k*2)+.08*sin(t*13))/hypot(x,y)}
  for(let j=1;j<m;j++)for(let i=1;i<n;i++){const p=at[j][i],x=p[0]-o.u,y=p[1]-o.v,l=hypot(x,y)||1e-6,e=R(Math.atan2(y,x));if(l<e+.03)rent.add(j*60+i);if(abs(l-e)<=.03){p[0]=o.u+x*e/l;p[1]=o.v+y*e/l}}}
 // It spans from edge to edge like any cloth. Between the stones that hold it
 // down it lies in folds that wind and water have drawn: sharp on their
 // backs, and running together where a stone lies.
 const crest=(x,w)=>max(0,1-abs(x)/w)**2,held=STONES.map(([a,b])=>[u0+(u1-u0)*a,v0+(v1-v0)*b])
   .filter(([u,v])=>!lifted([[u-.24,v-.24],[u+.24,v+.24]],lights))
 const fold=(u,v)=>{let h=.016*(1-abs(sin(u*3.7+.9*sin(v*1.9)+v*.6)))**3+.011*(1-abs(sin(u*6.1-1.3*sin(v*1.3+u)-v*1.4+2)))**4+.004*(1+sin(u*9+2.2*sin(v*2.3)+v*3));for(const [k,[a,b]] of held.entries()){const x=u-a,y=v-b,l=hypot(x,y),t=Math.atan2(y,x);h+=.02*crest(sin(t*2.5+k*2.1),.35)*exp(-(((l-.3)/.24)**2));h*=1-.8*exp(-((l/.13)**2))}return h}
 let h=at.map(row=>row.map(([u,v])=>lift(u,v)+.008));for(let k=0;k<12;k++)h=h.map((row,j)=>row.map((v,i)=>{const a=h[max(0,j-1)][i],b=h[min(m,j+1)][i],c=row[max(0,i-1)],d=row[min(n,i+1)];return max(v,(a+b+c+d)/4-.0006)}))
 h=h.map((row,j)=>row.map((v,i)=>{const [a,b]=at[j][i];return v+fold(a,b)+.0012*r()}));const torn=(j,i)=>rent.has(j*60+i)&&rent.has(j*60+i+1)&&rent.has(j*60+60+i)&&rent.has(j*60+61+i)||lights.length&&lifted([at[j][i],at[j][i+1],at[j+1][i],at[j+1][i+1]],lights)
 return {f,n,m,E,at,h,torn,held}
}
function cloth(put,home,box,lights){
 const {f,n,m,E,at,h,torn,held}=spread(home,box,lights),[U0,V0]=at[0][0]
 // Waxed green canvas once, three widths sewn together. The sun has bleached
 // the backs of its folds, the rain has run down it in streaks.
 const hue=p=>{const [u,v]=f.uv(p[0],p[2]),back=(1-abs(sin(u*3.7+.9*sin(v*1.9)+v*.6)))**3+.6*(1-abs(sin(u*6.1-1.3*sin(v*1.3+u)-v*1.4+2)))**4,seam=abs(((u-U0)/1.02+.31)%1-.5)<.012?.45:1,k=seam*TONE.cloth*(1.25+.9*back+.25*sin(u*2.1+1.3*sin(v*1.9))+.2*sin(u*31+sin(v*3))*sin(u*7.3)-.35*exp(-(((v-V0)/.25)**2)))*(v-V0<.02?.7:1);return [k*.96,k,k*.78]},under=TONE.cloth*.5
 put.skin(SKIN.sack,[1,0,0],[0,0],SKIN.sack,p=>.05+.09*sin(p[0]*3.1)*sin(p[2]*2.7))
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  if(torn(j,i))continue
  const c=[[j,i],[j,i+1],[j+1,i+1],[j+1,i]],q=c.map(([b,a])=>at[b][a])
  const up=c.map(([b,a],k)=>f.at(q[k][0],q[k][1],h[b][a])),low=c.map(([b,a],k)=>f.at(q[k][0],q[k][1],h[b][a]-E)),k=hue
  put.flat([up[0],up[1],up[2]],[0,1,0],k);put.flat([up[0],up[2],up[3]],[0,1,0],k);put.flat([low[0],low[1],low[2]],[0,-1,0],under);put.flat([low[0],low[2],low[3]],[0,-1,0],under)
  // Its rim, wherever the next piece is missing: from the side too it is a cloth.
  for(const [a,b,dj,di] of [[0,1,-1,0],[1,2,0,1],[2,3,1,0],[3,0,0,-1]]){const y=j+dj,x=i+di;if(y>=0&&y<m&&x>=0&&x<n&&!torn(y,x))continue;const o=[0,1,2].map(e=>(up[a][e]+up[b][e])/2-(up[0][e]+up[1][e]+up[2][e]+up[3][e])/4);put.flat([up[a],up[b],low[b]],o,k);put.flat([up[a],low[b],low[a]],o,k)}
 }
 const r=dice(27),near=(u,v)=>{let e=9,q=0;for(let j=0;j<=m;j+=2)for(let i=0;i<=n;i+=2){const l=hypot(at[j][i][0]-u,at[j][i][1]-v);if(l<e){e=l;q=h[j][i]}}return q}
 for(const [a,b] of held){const o=near(a,b),w=.075+.1*r()**1.5,t=.035+.045*r(),s=r()*6,N=6+(r()*2|0),e=(r()-.5)*.2;flag(put,Array.from({length:N},(_,i)=>{const c=s-i/N*2*PI,l=w*(.8+.4*r());return f.at(a+cos(c)*l*1.3,b+sin(c)*l,o+t+e*sin(c)*l)}),t+.012,{n:r()*2**31|0,tone:.8+.35*r(),grown:.3*r(),round:.012})}
}
function hang(home,c,id,o){
 const name=id.split('.')[1],inner=name==='in',f=inner?{z:false,at:c.cross.z[1],in:-1}:side(home,c,name),w=inner?c.cross.z[1]-c.cross.z[0]:c.wall,[W,H]=o.size,P=frameOf(f)
 // Where the slope before the opening is higher than its sill, a leaf that
 // swings outward would stand in the earth. That one opens into the room.
 const buried=!inner&&[-W/2,0,W/2].some(u=>[.05,W/2,W].some(d=>{const [x,,z]=P(o.at+u,0,-d);return ground(x,z)>o.sill+.01})),pin=PINS[id]||{hi:false,out:!buried,max:1.7,start:0,mass:34}
 // The leaf is flush with the face to which it swings. For the door between the
 // rooms that is the one at the valley.
 const far=pin.out&&!inner?-.002:w+.002,sign=inner?1:pin.out?-1:1,u=o.at+(pin.hi?W/2:-W/2),along=pin.hi?-1:1,pins=P(u,o.sill,far),e=P(u+along,o.sill,far).map((v,i)=>v-pins[i]),n=P(u,o.sill,far+sign).map((v,i)=>v-pins[i])
 // Which way round it opens, seen from above.
 const turn=e[2]*n[0]-e[0]*n[2]>0?1:-1,at=(s,y,d)=>[e[0]*s+n[0]*d,y,e[2]*s+n[2]*d]
 return {id,at:pins,W,H,turn,...pin,low:o.sill,along:e,
  cut:put=>{const list=leaf(put,W-.006,H-.006,{old:o.leaf==='old',s:at,out:pin.out&&!inner,seed:seedOf(id),larch:TONE.larch,iron:TONE.iron});return {cracks:list.map(([a,y,b,z])=>({u:along*((a+b)/2-W/2),v:(y+z)/2-H/2,w:b-a,h:z-y})),behind:far-sign*.015}},
  // The leaf without its cracks, for the picture of the shadow.
  whole:put=>{const c=[[0,-.026],[W-.006,-.026],[W-.006,-.004],[0,-.004]];put.body([.004,H-.008].flatMap(y=>c.map(([s,d])=>at(s,y,d))),0)}}
}

// ── The stones before the walls ──────────────────────────────────────
// One mesh for each side of a wall and each room, and one for the stones round
// the openings and at the corners, which belong to two sides. Each has the
// whole stones and, behind them in the same list, only their faces. Close by the
// first part of the list is drawn, from afar and on a phone the second. What
// looks away, or lies on the other side of a floor, is not drawn at all.
const SLICE=6.5,NEAR=8.5
const names=book=>[...book.faces.map(f=>'Stones '+f.id),'Stones '+book.id+' edges']
const partOf=(book,e)=>e.slot||e.kind==='corner'?book.faces.length:book.faces.indexOf(e.of)
const emptied=book=>names(book).map(()=>({heap:new Heap(1024),spots:new Map(),fine:[],plain:[]}))
function* hewn(book,flat,list=book.list){
 const parts=emptied(book);let n=0
 for(const e of list){add(parts[partOf(book,e)],e,flat);if(++n%6===0)yield}
 return parts
}
function add(part,e,flat){
 const s=hew(part.heap,e,flat),spot={from:s.from,count:s.count,f0:part.fine.length,p0:part.plain.length};if(!flat)for(const i of s.fine)part.fine.push(i);for(const i of s.plain)part.plain.push(i)
 spot.f1=part.fine.length;spot.p1=part.plain.length;part.spots.set(e,spot);return spot
}
// One buffer with a quarter of it free, so that a wall can be opened without
// sending all of it to the card again.
function sheet({heap,fine,plain},spare=.2){
 const n=heap.n,size=n+Math.ceil(n*spare)+64,g=new T.BufferGeometry(),F=fine.length+3*Math.ceil(fine.length*spare/3)+192*(fine.length>0),P=plain.length+3*Math.ceil(plain.length*spare/3)+96,index=new Uint32Array(F+P),grow=(a,k)=>{const o=new a.constructor(k*size);o.set(a.subarray(0,k*n));return o}
 index.set(fine);index.set(plain,F)
 // The free places lie on the first corner, or the box would reach to the origin.
 const at=grow(heap.p,3);for(let i=3*n;i<3*size;i++)at[i]=n?at[i%3]:0
 // Colours and looks lie four apart but count as three.
 const four=(a,k)=>new T.InterleavedBufferAttribute(new T.InterleavedBuffer(grow(a,4),4),k,0,true)
 g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('normal',four(heap.m,3));g.setAttribute('color',four(heap.c,3));g.setAttribute('grain',new T.BufferAttribute(grow(heap.g,4),4));g.setIndex(new T.BufferAttribute(index,1))
 g.userData={n,size,F,P,f:fine.length,p:plain.length};return g
}

// The walls are laid in slices of time. A test that wants them all at once asks
// here.
const working=new WeakMap()
export const finish=game=>working.get(game)?.(Infinity)

// ── Putting it up ────────────────────────────────────────────────────
export function houses(game,plan){
 const {scene,solids,obstacles}=game,all=new Map(),groups=new Map(),doors=new Set(),due=new Set()
 // The sunny side throws the shadow. The far one would let light through along
 // the foot of the wall.
 const grey=material(game),pictures=skins()
 // The body of a wall is as plain as the plan. It throws the shadow and stops
 // a hand, and nobody sees it: before it stand the stones.
 const bones=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,shadowSide:T.FrontSide})
 // Seen by the sun and by nobody else.
 const black=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
 const thread=silk(game)
 const group=name=>{let g=groups.get(name);if(!g){g=game.name(name,new T.Group());groups.set(name,g);scene.add(g)}return g}
 // Whoever asks for a piece that is gone gets none, unless another has its name.
 const forget=o=>{if(game.find(o.name)===o)game.name(o.name,null)}
 const free=o=>{for(let i=solids.length;i--;)if(solids[i][5]===o)solids.splice(i,1)}
 const middle=o=>{o.geometry.computeBoundingSphere();const {center:c,radius:r}=o.geometry.boundingSphere;return [[c.x+o.position.x,c.z+o.position.z],r]}
 function drop(name){
  const e=all.get(name);if(!e)return
  free(e.mesh);if(e.off)e.off();if(e.see){forget(e.see);e.see.removeFromParent();e.see.geometry.dispose()}forget(e.mesh);due.delete(e.mesh);e.mesh.removeFromParent();e.mesh.geometry.dispose();all.delete(name)
 }
 function shape(put){return sheetOf(put.done())}
 function sheetOf(list){
  const g=new T.BufferGeometry();for(const [k,a] of Object.entries(list))g.setAttribute(k,new T.BufferAttribute(a,k==='grain'?4:3))
  return g
 }
 function put(p,key){
  let e=all.get(p.name);const put=pile(),see=p.wall?pile():null;see?.skin(SKIN.face,[0,1,0],[.3,.7]);const more=p.data?null:p.door?p.door.cut(put):p.cut(put,see),g=p.data?sheetOf(p.data()):shape(put)
  if(e&&!p.door){free(e.mesh);e.mesh.geometry.dispose();e.mesh.geometry=g;e.key=key}
  else{
   if(e)drop(p.name)
   const mesh=game.name(p.name,new T.Mesh(g,p.data?thread:p.dark?black:p.wall?bones:grey));mesh.castShadow=!p.data;mesh.receiveShadow=!p.dark&&!p.wall;if(p.data){mesh.raycast=()=>{};mesh.renderOrder=3}all.set(p.name,e={key,mesh});group(p.group).add(mesh)
   if(p.door)e.off=swing(mesh,p.door)
  }
  Object.assign(e.mesh.userData,{solid:p.solid,surface:p.surface,known:!!p.known},more)
  if(more?.pieces){due.add(e.mesh);const a=g.attributes.position.array;e.mesh.userData.first=more.pieces.flatMap(({from})=>[a[3*from],a[3*from+1],a[3*from+2]])}
  if(see){
   let m=e.see;const k=shape(see);if(m){m.geometry.dispose();m.geometry=k}else{m=e.see=game.name('Rubble '+p.name.slice(5),new T.Mesh(k,grey));Object.assign(m.userData,{solid:false,surface:'stone',known:true});m.receiveShadow=true;m.raycast=()=>{};group(p.group).add(m)}
  }
  for(const [a,b,c,d,low,high] of p.way?.()||[])game.block(a,b,c,d,0,e.mesh,low,high)
  return e.mesh
 }
 // The cracks of a leaf are finer than the picture of the shadow. As long as it
 // is shut the light works them out, so there it has none.
 function closed(mesh,d){
  const put=pile();d.whole(put);const o=game.name(mesh.name+' without cracks',new T.Mesh(shape(put),black));o.userData.solid=false;o.castShadow=true;mesh.castShadow=false;mesh.add(o)
  return ()=>{forget(o);o.geometry.dispose()}
 }
 // A door stands in the way where it stands, not where it hung this morning.
 function swing(mesh,d){
  mesh.position.set(...d.at);const u=mesh.userData,[ex,,ez]=d.along
  u.hinge={id:d.id,min:d.turn>0?0:-d.max,max:d.turn>0?d.max:0,start:d.turn*d.start,mass:d.mass,friction:1.6}
  const angle=()=>2*Math.atan2(mesh.quaternion.y,mesh.quaternion.w),f=(x,z,r,y=-Infinity)=>{
   if(mesh.visible===false||y+1.7<d.low||y+.42>d.low+d.H)return false
   const a=angle(),c=cos(a),s=sin(a),dx=ex*c+ez*s,dz=ez*c-ex*s,px=x-mesh.position.x,pz=z-mesh.position.z,t=max(0,min(d.W,px*dx+pz*dz));return hypot(px-dx*t,pz-dz*t)<r+.03
  }
  f.owner=mesh;obstacles.push(f)
  const one={mesh,d,seen:NaN,angle},bare=closed(mesh,d);doors.add(one)
  return ()=>{bare();obstacles.splice(obstacles.indexOf(f),1);doors.delete(one);game.hands?.remove?.('hinge '+d.id)}
 }
 // The stones. A wall is laid within a few slices of time, the page goes on.
 const walls=new Map(),eye=new T.Vector3(),jobs=[]
 function* build(plan,home){
  const books=yield* masonry(plan,home);for(const id of [...walls.keys()])if(walls.get(id).book.home===home&&!books.has(id))raze(id)
  for(const [id,book] of books){
   const parts=yield* hewn(book,pictures.small);raze(id);const w={book,meshes:[],parts};walls.set(id,w)
   for(const [i,part] of parts.entries()){
    const mesh=game.name(names(book)[i],new T.Mesh(sheet(part),grey));Object.assign(mesh.userData,{solid:false,surface:'stone',soft:true,known:true});mesh.receiveShadow=true;mesh.raycast=()=>{}
    mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();w.meshes.push(mesh);gone=true;group('Grey '+home).add(mesh);show(mesh,book.faces[i]||null,home,true);yield
   }
   free_(parts)
  }
 }
 // The numbers now lie in the geometry.
 const free_=parts=>{for(const p of parts){p.heap=null;p.fine=p.plain=null}}
 function raze(id){const w=walls.get(id);if(!w)return;for(const m of w.meshes){forget(m);m.removeFromParent();m.geometry.dispose()}walls.delete(id);gone=true}
 // What the eye is near to, and which way it looks at it.
 const faces=[],through={};let gone=true
 // Whose turn it is, without making anything new in the frame loop.
 function look(){
  if(gone){faces.length=0;for(const w of walls.values())for(let i=0;i<w.meshes.length;i++)faces.push({mesh:w.meshes[i],face:w.book.faces[i]||null,home:w.book.home});gone=false}
  for(let i=0;i<faces.length;i++)show(faces[i].mesh,faces[i].face,faces[i].home)
 }
 // Whether one stands in a house: then little is seen of what is outside of it.
 const inBox=(b,e=0)=>eye.x>b[0]-e&&eye.x<b[2]+e&&eye.z>b[1]-e&&eye.z<b[3]+e,within=()=>inBox(now.faggio.box)||inBox(now.sole.box)
 function show(mesh,f,home,first=false){
  const u=mesh.geometry.userData,b=mesh.geometry.boundingBox
  eye.setFromMatrixPosition(game.camera.matrixWorld)
  const dx=eye.x<b.min.x?b.min.x-eye.x:max(0,eye.x-b.max.x)
  const dy=eye.y<b.min.y?b.min.y-eye.y:max(0,eye.y-b.max.y)
  const dz=eye.z<b.min.z?b.min.z-eye.z:max(0,eye.z-b.max.z)
  const range=(f?.inside||!within()?NEAR:3.6)+(u.near?.8:0)
  let near=dx*dx+dy*dy+dz*dz<range*range
  if(f){
   let seen=(eye.x-f.x)*f.nx+(eye.z-f.z)*f.nz>-.05
   if(f.inside){
    // From one floor one does not see the other, as long as there is no hole in
    // it. And into the next room one looks through a doorway.
    const c=now[home];if(seen&&!through[home]&&inBox(c.box)&&(eye.y>c.floors[1]?1:0)!==f.level)seen=false
    near=near&&inBox(f.area,(inBox(c.box)?1.6:1)+(u.near?.2:0))
   }
   mesh.visible=seen
  }
  near=near&&u.f>0;if(near===u.near&&!first)return
  u.near=near;near?mesh.geometry.setDrawRange(0,u.f):mesh.geometry.setDrawRange(u.F,u.p)
 }
 // Out of a wall that stands: the places of the stones that went are emptied,
 // the new ones come behind the last, a few in every picture. Whoever changes a
 // wall again before its turn has come is served with it.
 function change(id,home){if(!jobs.some(j=>j.wall===id&&!j.begun)){const j={home,wall:id,begun:false};j.run=renew(j,id);jobs.push(j)}}
 function* renew(j,id){
  yield;j.begun=true;const w=walls.get(id);if(!w||!(id in (now[j.home].walls||{})||id.endsWith('.cross')))return
  const {gone,fresh}=again(w.book,now[j.home]);yield
  for(let i=0;i<w.meshes.length;i++){
   const g=w.meshes[i].geometry,u=g.userData,ix=g.index,{spots}=w.parts[i]
   for(const e of gone){const s=spots.get(e);if(!s)continue;ix.array.fill(0,s.f0,s.f1);ix.array.fill(0,u.F+s.p0,u.F+s.p1);if(s.f1>s.f0)ix.addUpdateRange(s.f0,s.f1-s.f0);ix.addUpdateRange(u.F+s.p0,s.p1-s.p0);ix.needsUpdate=true;spots.delete(e)}
  }
  if(fresh.length)yield* addTo(w,id,fresh)
 }
 function* addTo(w,id,fresh){
  const parts=yield* hewn(w.book,pictures.small,fresh)
  yield
  for(const [i,p] of parts.entries())if(p.heap.n){
   const g=w.meshes[i].geometry,u=g.userData;if(u.n+p.heap.n>u.size||u.f+p.fine.length>u.F||u.p+p.plain.length>u.P){yield* remake(w,i);continue}
   const ix=g.index,{spots}=w.parts[i],{position:P,normal:N,color:C,grain:G}=g.attributes,k=u.n,n=p.heap.n
   P.array.set(p.heap.p.subarray(0,3*n),3*k);N.data.array.set(p.heap.m.subarray(0,4*n),4*k);C.data.array.set(p.heap.c.subarray(0,4*n),4*k);G.array.set(p.heap.g.subarray(0,4*n),4*k)
   P.addUpdateRange(3*k,3*n);G.addUpdateRange(4*k,4*n);N.data.addUpdateRange(4*k,4*n);C.data.addUpdateRange(4*k,4*n);P.needsUpdate=G.needsUpdate=N.data.needsUpdate=C.data.needsUpdate=true
   for(let j=0;j<p.fine.length;j++)ix.array[u.f+j]=p.fine[j]+k;for(let j=0;j<p.plain.length;j++)ix.array[u.F+u.p+j]=p.plain[j]+k
   if(p.fine.length)ix.addUpdateRange(u.f,p.fine.length);ix.addUpdateRange(u.F+u.p,p.plain.length);ix.needsUpdate=true
   for(const [e,s] of p.spots)spots.set(e,{from:s.from+k,count:s.count,f0:s.f0+u.f,f1:s.f1+u.f,p0:s.p0+u.p,p1:s.p1+u.p})
   u.n+=n;u.f+=p.fine.length;u.p+=p.plain.length;show(w.meshes[i],w.book.faces[i]||null,w.book.home,true)
  }
 }
 // So much was changed that the free fifth is used up: this side anew.
 function* remake(w,i){const part=(yield* hewn(w.book,pictures.small,w.book.list.filter(e=>partOf(w.book,e)===i)))[i],m=w.meshes[i];w.parts[i]=part;m.geometry.dispose();m.geometry=sheet(part);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();show(m,w.book.faces[i]||null,w.book.home,true);free_([part]);yield}
 // Which lines of the plan the whole masonry of a cabin hangs on.
 const plot=c=>JSON.stringify([c.box,c.wall,c.ridge,c.pitch,c.eave,c.floors,c.cross,c.niche,c.rooms&&Object.values(c.rooms).map(r=>[r.box,r.level,r.inside])]),plots={},marks={}
 // And those of one wall: what its openings are like.
 const mark=(c,id)=>JSON.stringify([of(c.open,id),c.upper,c.niche,eaveSeat(c,id)])
 function lay_(plan){
  for(const home of ['faggio','sole']){
   const c=plan[home],k=c.floors?.length?plot(c):null
   if(k===plots[home]){if(k)for(const id in c.walls)if(marks[id]!==mark(c,id)){marks[id]=mark(c,id);if(walls.has(id))change(id,home)}continue}
   plots[home]=k;for(const id in c.walls||{})marks[id]=mark(c,id);for(let i=jobs.length;i--;)if(jobs[i].home===home)jobs.splice(i,1)
   if(!k){for(const [id,w] of [...walls])if(w.book.home===home)raze(id);continue}
   jobs.push({home,run:build(plan,home)});busy.add('stones '+home)
  }
 }
 function work(ms){
  const end=performance.now()+ms
  while(jobs.length){const j=jobs[0];if(j.run.next().done){jobs.shift();if(j.wall)continue;busy.delete('stones '+j.home);for(const w of walls.values())if(w.book.home===j.home)change(w.book.id,j.home)}else if(performance.now()>end)return}
 }
 function follow(plan,first){
  const left=new Set(all.keys())
  for(const p of pieces(plan)){
   const key=JSON.stringify(p.key);left.delete(p.name);if(all.get(p.name)?.key===key)continue
   const mesh=put(p,key);if(!first){game.hands?.refile?.(mesh);game.shadow.ask(...middle(mesh))}
  }
  for(const name of left){const {mesh}=all.get(name),at=middle(mesh);drop(name);game.hands?.refile?.(mesh);game.shadow.ask(...at)}
  now=plan;for(const h of ['faggio','sole'])through[h]=Object.values(plan[h].rooms||{}).some(r=>r.gap);holes()
  // The sky over a roof is asked for only when that roof has changed.
  for(const r of roofs){const k=['Slabs ','Poles ','Closed roof ','Sarking '].map(n=>all.get(n+r.home)?.key).join();if(k!==r.key){r.key=k;sky(r)}}
  lay_(plan)
 }
 // Where the day comes into the rooms by itself: between the slabs of a roof,
 // the stones of a filled opening and the boards of a door. The light keeps
 // what it was told last and does nothing where it hears the same again.
 const roofs=['faggio','sole'].map(home=>({home,mesh:null,version:0,out:[],still:0})),told=new Set();let now=plan
 // A slab that a hand has taken leaves its place in the mesh empty. As long as
 // it still lies there on its own, the roof is closed. One that was pushed to
 // another place in the mesh covers that one.
 const still=id=>game.hands?.get?.(id)?.bed?1:0,corner=new T.Vector3()
 function slabs(r){
  const c=now[r.home],mesh=r.mesh=all.get('Slabs '+r.home)?.mesh||null;r.out.length=r.still=0;if(!mesh||c.roof.state==='gone')return []
  const {array:a,version}=mesh.geometry.attributes.position,{pieces,first}=mesh.userData;r.version=version
  return there(now,r.home).flatMap((s,i)=>{
   const {id,from,count}=pieces[i],k=3*from;if(a[k]===a[k+3]&&a[k+1]===a[k+4]&&a[k+2]===a[k+5]){r.out.push(id);if(!still(id))return [];r.still++;return s}
   if(a[k]===first[3*i]&&a[k+1]===first[3*i+1]&&a[k+2]===first[3*i+2])return s
   const f=lay(r.home).sides[s.side],o=f.at(0,0,0),u=f.at(1,0,0).map((v,j)=>v-o[j]),v=f.at(0,1,0).map((v,j)=>v-o[j]),pts=[]
   for(let j=0;j<count;j++){corner.fromArray(a,k+3*j);const d=[corner.x-o[0],corner.y-o[1],corner.z-o[2]];pts.push([d[0]*u[0]+d[1]*u[1]+d[2]*u[2],d[0]*v[0]+d[1]*v[1]+d[2]*v[2]])}
   return {...s,pts:rim(pts)}
  })
 }
 function sky(r){
  if(!now[r.home].floors?.length)return
  const list=slabs(r);for(const side of [0,1])game.daylight.roof(r.home,side,shut(now,r.home,side,list))
 }
 // Has a hand been at it?
 function touched(r){
  if(!r.mesh)return false
  let n=0;for(let i=0;i<r.out.length;i++)n+=still(r.out[i])
  return n!==r.still||r.mesh.geometry.attributes.position.version!==r.version
 }
 function holes(){
  const list=new Map(),say=(id,q)=>{if(!list.has(id))list.set(id,[]);list.get(id).push(q)}
  for(const {mesh} of all.values()){const {gaps,cracks,hinge,behind}=mesh.userData;for(const q of gaps||[])say(q.id,q);if(cracks){game.daylight.fill(hinge.id,cracks,{behind})}}
  // Such a joint is a funnel: narrow at the front and wide towards the room.
  for(const [id,q] of list){told.add(id);game.daylight.fill(id,q,{behind:FRONT+.015,deep:.03})}
  for(const id of told)if(!list.has(id)){told.delete(id);game.daylight.fill(id,[])}
 }
 follow(plan,true);working.set(game,work)
 return {
  tick(){
   // Before the page is shown nobody waits for a picture: then more at a time.
   if(jobs.length)work(busy.size?40:SLICE);pictures.step(game.renderer)
   look()
   for(const o of doors){
    // As soon as there are hands, the door is theirs, and they want it shut to
    // begin with. The first tick comes before they are made. Until then the door
    // of the small cabin stands open, or nobody would ever get in.
    if(!o.hung&&(game.hands?.hinge||!o.stood)){
     const {id,...h}=o.mesh.userData.hinge
     if(game.hands?.hinge){o.hung=true;o.mesh.rotation.y=0;game.hands.hinge('hinge '+id,o.mesh,h)}
     else{o.stood=true;o.mesh.rotation.y=id==='F.pass.door'?o.d.turn*1.45:h.start}
    }
    const a=abs(o.angle());if(abs(a-o.seen)<.004)continue
    o.seen=a;game.daylight.mix(o.d.id,min(1,sin(min(a,PI/2))));game.shadow.ask([o.mesh.position.x,o.mesh.position.z],o.d.W+.3)
   }
   // A slab that somebody has taken is drawn with the others when the page is
   // loaded again or the roof is cut anew. Lent once more, its place is empty
   // and it lies where it was left. The store has a line for it, or the hands
   // have it and it has not come to rest yet.
   const {hands,store}=game;if(due.size&&hands?.lend){
    for(const mesh of due)for(const p of mesh.userData.pieces)if(store.thing(p.id)||hands.get?.(p.id)||hands.away?.(p.id))hands.lend({...p,mesh})
    due.clear()
   }
   for(let i=0;i<2;i++)if(touched(roofs[i]))sky(roofs[i])
  },
  refresh(deed,plan){follow(plan)},
  dispose(){jobs.length=0;busy.clear();for(const id of [...walls.keys()])raze(id);for(const n of [...all.keys()])drop(n);for(const g of groups.values()){forget(g);g.removeFromParent()}grey.dispose();thread.dispose();black.dispose();bones.dispose()}
 }
}
