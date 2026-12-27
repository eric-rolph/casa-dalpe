import {found} from './foundState.js'

// The slope, the only place where its numbers stand. x runs from the wood to
// the meadow, z uphill, y = 0 is the upper floor of the long cabin. Whoever
// walks the place and finds a bank too steep corrects the table, nothing else.
//
// Three questions about height. `ground` is the bare slope, for plants, water
// and paths. `earth` is the slope with both cabins cut out along the middle of
// their walls. `standing` is what a foot or a cup would rest on at its height:
// ask that one indoors, where two floors lie above each other.
const {abs,acos,asin,atan,atan2,cos,hypot,max,min,sin,sqrt,tan,PI}=Math,RAD=PI/180

const TABLE={X:[-34,-24,-18,-12,-8.3,-5,-2.6,-1.35,-.1,4.7,8,14,22,30,42,56],
 H:{
 '64':[17.4,16.6,16.2,15.9,15.8,15.7,15.7,15.7,15.7,15.6,15.6,15.5,15.4,15.2,14.9,14.6],
 '50':[16.6,15.7,15.3,15,14.9,14.8,14.8,14.8,14.8,14.8,14.8,14.8,14.6,14.4,14,13.6],
 '42':[15.7,14.8,14.4,14.2,14.1,14.05,14.05,14.05,14.05,14.1,14.2,14.35,14.3,13.9,13.2,12.6],
 '34':[13.4,12.4,11.9,11.6,11.5,11.4,11.4,11.4,11.4,11.4,11.4,11.4,11.2,10.9,10.4,9.9],
 '26':[10.9,9.8,9.1,8.8,8.7,8.6,8.6,8.6,8.6,8.6,8.6,8.5,8.3,8,7.5,7],
 '18':[8.3,7,6,5.8,5.7,5.7,5.7,5.7,5.7,5.7,5.7,5.6,5.4,5.1,4.6,4.1],
 '12':[6.3,4.9,3.7,3.7,3.7,3.7,3.6,3.5,3.5,3.5,3.5,3.4,3.2,2.9,2.4,1.9],
 '7':[4.8,3.4,2.1,2.3,2.3,2.2,1.9,1.75,1.7,1.7,1.7,1.6,1.4,1.1,.6,.1],
 '4':[3.9,2.6,1.2,1.6,1.6,1.5,1,.75,.7,.7,.7,.6,.4,.1,-.4,-.9],
 '1.5':[3.2,1.9,.5,1,.85,.75,.25,.02,-.02,-.02,0,-.1,-.4,-.7,-1.2,-1.7],
 '0':[2.8,1.5,.1,.55,.36,.3,-.02,-.1,-.1,-.1,-.1,-.3,-.7,-1,-1.5,-2],
 '-2.2':[2.1,.8,-.5,.15,-.05,-.08,-.55,-.7,-.7,-.12,-.25,-.7,-1.2,-1.5,-2,-2.5],
 '-4.5':[1.3,0,-1.3,-.4,-.6,-.7,-1.55,-1.65,-1.65,-.18,-.5,-1.2,-1.8,-2.1,-2.6,-3.1],
 '-6.5':[.6,-.7,-2,-1.3,-1.6,-1.9,-2.4,-2.45,-2.45,-.35,-.8,-1.7,-2.3,-2.6,-3.1,-3.6],
 '-9':[-.4,-1.6,-3,-2.6,-2.9,-2.95,-2.9,-2.85,-2.85,-1,-1.4,-2.4,-3.1,-3.4,-3.9,-4.4],
 '-12':[-1.6,-2.8,-4.2,-3.7,-3.7,-3.7,-3.7,-3.7,-3.7,-2.8,-2.8,-3.4,-4.1,-4.5,-5,-5.5],
 '-16':[-3.3,-4.5,-5.9,-5.2,-5.1,-5.1,-5.1,-5.1,-5.1,-4.8,-4.7,-5,-5.6,-6,-6.5,-7],
 '-24':[-7.2,-8.3,-9.8,-8.9,-8.8,-8.8,-8.8,-8.8,-8.8,-8.7,-8.7,-8.8,-9.2,-9.6,-10.1,-10.6],
 '-34':[-13,-14,-15.4,-14.6,-14.5,-14.5,-14.5,-14.5,-14.5,-14.5,-14.5,-14.6,-14.9,-15.3,-15.8,-16.3],
 '-48':[-23,-24,-25.2,-24.6,-24.5,-24.5,-24.5,-24.5,-24.5,-24.5,-24.5,-24.6,-24.9,-25.3,-25.8,-26.3],
 '-66':[-38,-39,-40,-39.6,-39.5,-39.5,-39.5,-39.5,-39.5,-39.5,-39.5,-39.6,-39.9,-40.3,-40.8,-41.3]}}

// The curve through a row bends where the row bends and nowhere else: at a
// hill top or in a dip its slope is nought, so no bump appears that nobody
// wrote down. Its steepness at every point of every row is worked out once.
const X=TABLE.X,Z=Object.keys(TABLE.H).map(Number).sort((a,b)=>a-b),V=Z.map(z=>TABLE.H[z]),NX=X.length,NZ=Z.length
const bend=(a,b,p,q)=>p*q<=0?0:3*(a+b)/((2*b+a)/p+(b+2*a)/q)
const M=V.map(v=>v.map((_,i)=>{
 const d=k=>(v[k+1]-v[k])/(X[k+1]-X[k])
 return i===0?d(0):i===NX-1?d(NX-2):bend(X[i]-X[i-1],X[i+1]-X[i],d(i-1),d(i))}))
const cell=(U,u)=>{let i=0;const n=U.length-2;while(i<n&&u>U[i+1])i++;return i}
// Keep the four row samples on the stack. A single step can follow
// the same contour at over twenty points, twice in one frame.
const rowAt=(r,i,a,b,c,d)=>a*V[r][i]+b*M[r][i]+c*V[r][i+1]+d*M[r][i+1]
// Beyond the table the last slope simply runs on.
export function ground(x,z){
 const i=cell(X,x),h=X[i+1]-X[i],t=(x-X[i])/h
 let a,b,c,d
 if(t<0){a=1;b=x-X[i];c=d=0}else if(t>1){c=1;d=x-X[i+1];a=b=0}
 else{const s=1-t;a=(1+2*t)*s*s;b=h*t*s*s;c=t*t*(3-2*t);d=-h*t*t*s}
 const j=cell(Z,z),k=Z[j+1]-Z[j]
 const p=rowAt(j,i,a,b,c,d),q=rowAt(j+1,i,a,b,c,d),m=(q-p)/k
 const p1=j?bend(Z[j]-Z[j-1],k,(p-rowAt(j-1,i,a,b,c,d))/(Z[j]-Z[j-1]),m):m
 const q1=j<NZ-2?bend(k,Z[j+2]-Z[j+1],m,(rowAt(j+2,i,a,b,c,d)-q)/(Z[j+2]-Z[j+1])):m
 if(z<Z[j])return p+p1*(z-Z[j])
 if(z>Z[j+1])return q+q1*(z-Z[j+1])
 const u=(z-Z[j])/k,s=1-u
 return p*(1+2*u)*s*s+p1*k*u*s*s+q*u*u*(3-2*u)-q1*k*u*u*s
}
// How steep it is, in degrees, and which way the ground looks.
export function lean(x,z,out=[0,1,0]){
 const e=.01,a=(ground(x+e,z)-ground(x-e,z))/(2*e),b=(ground(x,z+e)-ground(x,z-e))/(2*e),n=1/sqrt(1+a*a+b*b)
 out[0]=-a*n;out[1]=n;out[2]=-b*n
 return atan(hypot(a,b))/RAD
}

// ── Limits ───────────────────────────────────────────────────────────
// One pair of numbers for a walker and for whatever a hand lets go of. A cup
// may stand wherever a person can.
export const limits={x:[-34,58],z:[-34,62]}
export const within=(x,z,free=0)=>x>=limits.x[0]+free&&x<=limits.x[1]-free&&z>=limits.z[0]+free&&z<=limits.z[1]-free
// The same slope once more as numbers half a metre apart, for a picture on the
// card or for many thousand blades. Between its points it is not exact.
const grid={x:-34,z:-66,step:.5,nx:185,nz:261,y:null}
export function heights(){
 if(grid.y)return grid
 const y=new Float32Array(grid.nx*grid.nz)
 for(let j=0,n=0;j<grid.nz;j++)for(let i=0;i<grid.nx;i++)y[n++]=ground(grid.x+i*grid.step,grid.z+j*grid.step)
 grid.y=y
 return grid
}

// ── The two cabins in the slope ──────────────────────────────────────
// The head of a wall under the roof: level at the eaves, rising to the ridge.
export function wallHead(c,x,z){
 const [a,b,p,q]=c.box,along=c.ridge==='x',half=(along?q-b:p-a)/2,mid=along?(b+q)/2:(a+p)/2
 return c.eave+tan(c.pitch*RAD)*(half-abs((along?z:x)-mid))
}
const letter={faggio:'F',sole:'S'},stuff={planks:'wood',larch:'wood',slabs:'stone',edge:'stone',earth:'soil'}
// Two thresholds lie higher than a leg goes up: half a metre over the passage,
// and sixty centimetres over the deep stable, which one could enter and never
// leave. One flat stone before each of them makes two easy steps.
export const treads=[{id:'S.pass.door.step',box:[-.38,-2,0,-1.1],y:-.23},{id:'S.pass.stable-1.step',box:[.55,-4.85,.93,-4.05],y:-2.05}]
const has=(b,x,z)=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]
// Some openings of the stables lie deeper than the grass before them, or would
// at their largest. There the cut goes on through the outer half of the wall, or
// the slope would stand in the doorway. This is settled once, for the mesh.
function dips(c,side){
 const out=[],w=c.wall/2
 for(const [id,o] of Object.entries(c.open)){
  if(Array.isArray(o.at))continue
  const face=id.split('.')[1],[a,b,p,q]=side[face],h=max(o.size[0],o.max[0])/2,low=min(o.sill,max(c.floors[c.rooms[o.room].level]+.02,o.sill+o.size[1]-o.max[1]))
  const box=face==='pass'&&c.ridge==='x'||face==='field'?[p-w,o.at-h,p,o.at+h]:face==='pass'||face==='wood'?[a,o.at-h,a+w,o.at+h]:face==='hill'?[o.at-h,q-w,o.at+h,q]:[o.at-h,b,o.at+h,b+w]
  if([[0,1],[2,1],[0,3],[2,3]].some(([i,j])=>ground(box[i],box[j])>low-.01))out.push(box)
 }
 return out
}
// Everything one can stand on besides the slope is read off the plan, and read
// again when a floor is taken up or an opening is made.
let homes=[],shelves=[]
export function follow(plan){
 homes=['faggio','sole'].map(home=>{
  const c=plan[home],[a,b,p,q]=c.box,w=c.wall/2,L=letter[home]
  const rooms=Object.entries(c.rooms).map(([name,r])=>{
   const fill=c.fill&&r.level===1?c.fill.y:null
   return {id:L+'.'+name,box:r.box,level:r.level,y:fill??c.floors[r.level],gap:r.gap||null,surface:fill===null?stuff[r.floor]:'soil'}
  }).sort((m,n)=>n.level-m.level)
  const side={pass:home==='faggio'?[p-c.wall,b,p,q]:[a,b,a+c.wall,q],wood:[a,b,a+c.wall,q],field:[p-c.wall,b,p,q],hill:[a,q-c.wall,p,q],valley:[a,b,p,b+c.wall]}
  const sills=[]
  for(const [id,o] of Object.entries({...c.open,...c.cross?.open})){
   if(Array.isArray(o.at)||o.leaf==='filled')continue
   const face=id.split('.')[1],s=face==='in'?[a,c.cross.z[0],p,c.cross.z[1]]:side[face],h=o.size[0]/2
   sills.push({id,y:o.sill,box:s[2]-s[0]<s[3]-s[1]?[s[0],o.at-h,s[2],o.at+h]:[o.at-h,s[1],o.at+h,s[3]]})
  }
  // The deep floor lies on its own patch of soil. Paving hides it by a hand.
  const low=rooms.at(-1),bed=low.surface==='soil'?0:.06
  // Under an opened roof the loose heads came down to the firm course.
  const up=c.upper,taken=(up.kind==='found'?[]:up.kind==='none'?up.faces:c.firm.faces.filter(f=>!up.faces.includes(f))).map(f=>side[f.split('.')[1]])
  return {home,c,box:c.box,rooms,sills,cut:[a+w,b+w,p-w,q-w],dips:dips(found[home],side),y:c.floors[0]-bed,taken}
 })
 shelves=[]
 if(plan.faggio.terrace)shelves.push({id:'terrace',box:plan.faggio.terrace.box,y:plan.faggio.terrace.top,surface:'stone'})
 if(plan.sole.bench)shelves.push({id:'bench',box:plan.sole.bench.box,y:plan.sole.bench.top,surface:'stone'})
}
follow(found)
export const cuts=()=>homes.flatMap(h=>[h.cut,...h.dips].map((box,i)=>({home:h.home,box,y:h.y,door:i>0})))
export function earth(x,z){
 for(const h of homes)if(has(h.box,x,z)){
  if(has(h.cut,x,z))return h.y
  for(const d of h.dips)if(has(d,x,z))return h.y
 }
 return ground(x,z)
}
// `up` is how far above its feet a body still finds the next step. A thing that
// is let go asks with nought or a finger's breadth.
export const STEP=.42
export function standing(x,y,z,up=STEP,out={y:0,id:'ground',surface:'turf'}){
 const lid=y+up+1e-6
 let best=-Infinity,low=Infinity,id='',surface='',under='',matter=''
 const offer=(h,name,stuff)=>{
  if(h<=lid&&h>best){best=h;id=name;surface=stuff}
  if(h<low){low=h;under=name;matter=stuff}
 }
 let inside=false
 for(const h of homes){
  if(!has(h.box,x,z))continue
  inside=true
  let room=false
  for(const r of h.rooms)if(has(r.box,x,z)){room=true;if(!r.gap||!has(r.gap,x,z))offer(r.y,r.id,r.surface)}
  if(room)break
  for(const s of h.sills)if(has(s.box,x,z))offer(s.y,s.id,'stone')
  offer(h.taken.some(t=>has(t,x,z))?h.c.firm.y:wallHead(h.c,x,z),letter[h.home]+'.wall','wall')
  break
 }
 if(!inside){
  offer(ground(x,z),'ground','turf')
  for(const s of shelves)if(has(s.box,x,z))offer(s.y,s.id,s.surface)
 }
 for(const s of treads)if(has(s.box,x,z))offer(s.y,s.id,'stone')
 const there=best>-Infinity
 out.y=there?best:low;out.id=there?id:under;out.surface=there?surface:matter
 return out
}
// Below the lowest thing at its place, or outside the limits, nothing is at
// home. The stable under one's own bed is not such a place.
export const lost=(x,y,z)=>!(within(x,z)&&y>=earth(x,z)-.5&&y<60)

// ── The mesh ─────────────────────────────────────────────────────────
// A piece of slope as triangles. The edges of both cuts run along as lines of
// their own, also through the pieces beside them, so a cell is either outside
// a cabin or left out, and two pieces never gape along the seam.
export function tile(x0,z0,x1,z1,step){
 const holes=cuts().map(c=>c.box)
 const lines=(a,b,k)=>{
  const at=[];for(let i=0,n=Math.round((b-a)/step);i<=n;i++)at.push(a+(b-a)*i/n)
  for(const h of holes)for(const e of [h[k],h[k+2]])if(e>a&&e<b&&!at.some(v=>abs(v-e)<1e-6))at.push(e)
  return at.sort((p,q)=>p-q)
 }
 const xs=lines(x0,x1,0),zs=lines(z0,z1,1),n=xs.length,at=new Float32Array(n*zs.length*3),index=[]
 let k=0
 for(const z of zs)for(const x of xs){at[k++]=x;at[k++]=ground(x,z);at[k++]=z}
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<n-1;i++){
  const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2
  if(holes.some(h=>has(h,x,z)))continue
  const a=j*n+i,b=a+1,c=a+n,d=c+1
  index.push(a,c,b,b,c,d)
 }
 return {at,index:new Uint32Array(index)}
}

// ── The sun ──────────────────────────────────────────────────────────
// Sun time: at twelve it stands in the true south, which here lies 20 degrees
// from uphill towards the meadow. A whole month is its middle, so 10 is the
// middle of October and 10.5 its end. `dir` points to the sun.
const LAT=44.5*RAD,TURN=-20*RAD,DAYS=365.25/12
export const when=(month,day)=>month+(day-15)/DAYS
function tilt(month){
 const n=14+DAYS*(month-1),q=.98565*RAD
 return -asin(.39779*cos(q*(n+10)+1.914*RAD*sin(q*(n-2))))
}
export function sun(month,hour,out={dir:[0,0,0],height:0}){
 const d=tilt(month),H=(hour-12)*15*RAD,h=asin(sin(LAT)*sin(d)+cos(LAT)*cos(d)*cos(H))
 const a=atan2(sin(H),cos(H)*sin(LAT)-tan(d)*cos(LAT))+TURN
 out.dir[0]=-sin(a)*cos(h);out.dir[1]=sin(h);out.dir[2]=cos(a)*cos(h);out.height=h/RAD
 return out
}
// Sunrise and sunset over a flat land.
export function daylight(month){const h=acos(max(-1,min(1,-tan(LAT)*tan(tilt(month)))))/RAD/15;return [12-h,12+h]}
