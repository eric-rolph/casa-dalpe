import {ground,treads} from '../site.js'
import {brook,spots} from '../places.js'
import {found} from '../foundState.js'

// Only drifts.settle changes the amount. The field is the capacity of
// the land, so the same buffers serve in October, at first snow and in May.
export const lying={value:0},BEARS=.95
const {abs,max,min,sin,sqrt}=Math
const smooth=(x,a,b)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
const bounded=v=>max(0,min(1,v))
const probe=[0,0]
let field=null
// A new porch or an opened roof can change the load at constant cover.
export let bankVersion=0

// Locate an interval on a graded axis. A stride, or the base of a cup,
// usually asks for the same cell several times in a row.
function interval(a,x,i=0){
 if(x>=a[i]&&x<a[i+1])return i
 let lo=0,hi=a.length-1
 while(hi-lo>1){const m=(lo+hi)>>1;if(x<a[m])hi=m;else lo=m}
 return lo
}
function sample(f,x,z,out){
 const {xs,zs,n,faces,at,bank}=f
 if(x<xs[0]||x>xs[n-1]||z<zs[0]||z>zs[zs.length-1])return false
 let i=interval(xs,x,f.i),j=interval(zs,z,f.j),a=j*n+i
 if(!faces[a]){
  // An edge of the cut still belongs to the triangle on its other side.
  if(i&&x===xs[i]&&faces[a-1]){i--;a--}
  else if(j&&z===zs[j]&&faces[a-n]){j--;a-=n}
  else if(i&&j&&x===xs[i]&&z===zs[j]&&faces[a-n-1]){i--;j--;a-=n+1}
  else return false
 }
 f.i=i;f.j=j
 const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j])
 // Use the diagonal actually filed, even after a change of height.
 let b=a+1,c=a+n,h,k
 if(faces[a]===2){
  if(u>=v){h=u-v;k=v;c++}
  else{h=u;k=v-u;b+=n}
 }else if(u+v<=1){h=u;k=v}
 else{a+=n+1;h=1-v;k=1-u}
 const g=1-h-k
 out[0]=g*at[3*a+1]+h*at[3*b+1]+k*at[3*c+1]
 out[1]=g*bank[2*a+1]+h*bank[2*b+1]+k*bank[2*c+1]
 return true
}

// First the bare mesh, then the bank in metres before compression. There
// is no turf in the cuts. Keep the old bare fallback for callers there.
export function turfAt(x,z,out=[0,0]){
 if(!field||!sample(field,x,z,out)){out[0]=ground(x,z);out[1]=0}
 return out
}
export const pastureAt=(x,z)=>turfAt(x,z,probe)[0]
export const snowAt=(x,z)=>lying.value&&field&&sample(field,x,z,probe)?probe[1]*BEARS*lying.value:0
// Only for a foot that site.standing has placed on the ground. At zero
// cover the original smooth walking height must survive bit for bit.
export function footing(x,z,bareY){
 if(!lying.value||!field||!sample(field,x,z,probe))return bareY
 return probe[0]+probe[1]*BEARS*lying.value
}

// Walk the small rectangle under each crown, not a list of trees at
// every vertex. The landscape already has the feet of the actual trees,
// the gate posts and its two crumbling walls, in metres.
function shade(f,solids){
 const {xs,zs,n}=f,canopy=new Float32Array(n*zs.length)
 for(const s of solids){
  const owner=s[5],tree=owner?.userData?.surface==='bark',wall=owner?.name==='Old gate'
  if(!tree&&!wall)continue
  const x=(s[0]+s[2])*.5,z=(s[1]+s[3])*.5,w=(s[2]-s[0])*.5
  const r=wall?w+.84:1.2+14*w,inner=wall?w:w*1.7
  const scale=wall?.80:owner.name==='Birch posts'?.70:.84
  for(let j=interval(zs,z-r);j<zs.length&&zs[j]<z+r;j++){
   const dz=zs[j]-z
   for(let i=interval(xs,x-r);i<n&&xs[i]<x+r;i++){
    const dx=xs[i]-x,k=j*n+i,d=sqrt(dx*dx+dz*dz)
    canopy[k]=max(canopy[k],scale*(1-smooth(d,inner,r)))
   }
  }
 }
 return canopy
}
const [[bx,head],[,end]]=brook,[springX,springZ]=spots.spring
function deposit(f,up,color,solids,toWay){
 const {xs,zs,n,bank}=f,trees=shade(f,solids),path=[0,0]
 for(let j=0;j<zs.length;j++)for(let i=0;i<n;i++){
  const x=xs[i],z=zs[j],k=j*n+i,o=3*k,earth=color[o],leaves=color[o+1]
  const nx=up[o],ny=up[o+1],nz=up[o+2],flat=smooth(ny,.71,.992)
  // Prevailing drift across the fall line. Shaded hollows hold more
  // than exposed crests. Broad folds keep the change gentle underfoot.
  const wind=sin(.43*x-.26*z+1.25*sin(.23*z)),fold=sin(.86*z+.45*sin(.66*x)+.12*x)
  const lee=bounded(.50+.20*wind+.12*fold-.16*nx-.36*nz)
  const shade=trees[k],leaf=max(leaves,shade)
  toWay(x,z,path)
  // Both wheel tracks above the gate and the narrow worn way below.
  const d=path[0],feet=1-smooth(d,.10,1.18)
  const wheels=(1-smooth(path[1],9,15))*(1-smooth(abs(d-.7),.10,.62))
  const track=max(feet*.76,wheels*.78,earth*.65)
  // Leave the whole wandering ribbon of water open, including the
  // outer edge of a bend between rows of the net. It has its own skin.
  const dx=x-springX,dz=z-springZ
  const shore=min(max(abs(x-bx)-.72,z-head,end-z),sqrt(dx*dx+dz*dz)-.33)
  const water=1-smooth(shore,.20,1.20)
  const wet=.20+.26*flat+.18*lee+.14*leaf+.22*earth+.13*track
  bank[2*k]=bounded(wet*(1-.54*shade)+water*.65)
  const open=(.081+.044*lee+.019*flat)*(.46+.54*flat)
  // Leave room below the upper bound for conversion to float32.
  bank[2*k+1]=min(.149,open*(1-.78*shade)*(1-.19*leaves)*(1-track)*(1-water))
 }
}

// The grid is very narrow beside some door cuts. Stop a trace of a
// wheel or a crown turning into a lip there. On a right triangle two
// slopes of .096 give at most .136 m/m, within the object tilt limit.
// Only lower the high side. A dry threshold must stay dry.
function grade({xs,zs,bank,n},x0=0,x1=n-1,z0=0,z1=zs.length-1){
 const rise=.096
 for(let j=z0;j<=z1;j++){
  let k=(j*n+x0)*2+1
  for(let i=x0+1;i<=x1;i++){k+=2;bank[k]=min(bank[k],bank[k-2]+rise*(xs[i]-xs[i-1]))}
  for(let i=x1-1;i>=x0;i--){k-=2;bank[k]=min(bank[k],bank[k+2]+rise*(xs[i+1]-xs[i]))}
 }
 const w=2*n
 for(let i=x0;i<=x1;i++){
  let k=(z0*n+i)*2+1
  for(let j=z0+1;j<=z1;j++){k+=w;bank[k]=min(bank[k],bank[k-w]+rise*(zs[j]-zs[j-1]))}
  for(let j=z1-1;j>=z0;j--){k-=w;bank[k]=min(bank[k],bank[k+w]+rise*(zs[j+1]-zs[j]))}
 }
}

// Shelter is a property of today's buildings. Round roof edges out to
// mesh lines so a triangle with its third corner outside cannot let snow
// through an eave. The uncovered side grades into a wet drip line.
function covers({xs,zs},plan){
 const boxes=[],{faggio:F,sole:S,site}=plan
 const edge=(a,x,high)=>{
  const k=interval(a,x)
  return abs(a[k]-x)<1e-5?a[k]:abs(a[k+1]-x)<1e-5?a[k+1]:a[k+(high?1:0)]
 }
 const add=([a,b,c,d],roof=false,thin=0)=>{
  if(roof){a=edge(xs,a,false);b=edge(zs,b,false);c=edge(xs,c,true);d=edge(zs,d,true)}
  boxes.push([a,b,c,d,roof,thin])
 }
 for(const cabin of [F,S]){
  const {box,over,roof,ridge}=cabin,[a,b,c,d]=box
  add(box)
  if(roof.state==='gone'&&roof.under!=='boards')continue
  add(ridge==='x'?[a-over.gable,b-over.side,c+over.gable,d+over.side]:
   [a-over.side,b-over.valley,c+over.side,d+over.hill],true)
 }
 for(const t of treads)add(t.box)
 if(F.terrace)add(F.terrace.box)
 if(S.bench)add(S.bench.box,true)
 const {front,passage}=site
 if(front.kind==='porch'){
  const [a,,c,d]=S.box
  add([a-S.over.side,d,c+S.over.side,front.beam.z+.36],true)
 }else if(site.yard==='terrace')add(front.floor||[.2,0,4.4,2.2],false,.26)
 if(passage.kind==='roof'){
  const [a,b]=passage.edge
  add([F.box[2],min(a,b),S.box[0],max(a,b)],true)
 }else if(passage.paved==='slabs')add([F.terrace?.box[2]??-1.25,-6,S.box[0],-2.5],false,.22)
 return boxes
}
function shelter(f,plan){
 // Only the yard can change. Keep its open values to avoid ever applying
 // a second mask to already sheltered turf.
 const {xs,zs,n,bank}=f,bounds=found.sole.box
 const x0=interval(xs,found.faggio.box[0]-3),x1=interval(xs,bounds[2]+3)+1
 const z0=interval(zs,bounds[1]-3),z1=interval(zs,bounds[3]+5)+1
 const stride=2*(x1-x0+1),bare=new Float32Array(stride*(z1-z0+1))
 for(let j=z0;j<=z1;j++){
  const a=2*(j*n+x0)
  bare.set(bank.subarray(a,a+stride),(j-z0)*stride)
 }
 let last=''
 function refresh(next){
  const boxes=covers(f,next),key=JSON.stringify(boxes)
  if(last===key)return false
  last=key
  let p=0,changed=false
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const x=xs[i],z=zs[j],k=2*(j*n+i)
   let open=1,rain=1,runoff=0
   for(const [a,b,c,d,roof,thin] of boxes){
    const u=max(0,a-x,x-c),v=max(0,b-z,z-d)
    if(u>1.35||v>1.35)continue
    const r=sqrt(u*u+v*v)
    open=min(open,thin+(1-thin)*smooth(r,0,roof?1.15:.88))
    if(roof){
     rain=min(rain,smooth(r,0,.52))
     runoff=max(runoff,.25*(1-smooth(abs(r-.48),.02,.52)))
    }
   }
   const old=bank[k+1]
   bank[k]=bounded((bare[p++]+runoff)*rain)
   bank[k+1]=bare[p++]*open
   if(old!==bank[k+1])changed=true
  }
  grade(f,x0,x1,z0,z1)
  if(changed&&f===field)bankVersion++
  return true
 }
 refresh(plan)
 return refresh
}

export function snowpack({xs,zs,faces,at,up,color,bank},plan,solids,toWay){
 // Float32 coordinates are the lines actually submitted to both Three
 // and Rapier. Read positions directly, even if the ground is dug later.
 const f={xs:Float32Array.from(xs),zs:Float32Array.from(zs),n:xs.length,faces,at,bank:bank.array,i:0,j:0}
 deposit(f,up,color,solids,toWay)
 grade(f)
 const update=shelter(f,plan)
 field=f;bankVersion++
 return {
  refresh(next){if(update(next)){bank.needsUpdate=true;return true}return false},
  dispose(){if(field===f){field=null;bankVersion++}}
 }
}
