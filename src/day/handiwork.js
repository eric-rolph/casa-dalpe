import * as T from 'three'
import {grasp} from '../grasp.js'
import {reach} from './reach.js'
import {windAt,breeze} from './forecast.js'
import {shelter} from './rain.js'

// The hands on the page. What a part hands over is a thing from then on: it
// can be taken, put, leant, lent, and it lies there tomorrow.
const {hypot,min}=Math
export function make(game){
 const dry={snow:0,rain:0},own=Object.create(game),state={day:game.journey?.now.day||1}
 if(!game.weather)own.weather=()=>dry
 const hands=game.hands=reach({game:own,state,save(){},sound:game.sound,walk:game.walk}),{journey}=game
 // The arms belong to the camera and are released when the page closes.
 const before=new Set(game.scene.children)
 grasp({game,hands,walk:game.walk})
 // Keep the shared grips, gloves, knit materials and depth hooks. Only
 // replace the sleeve vertex update on this page's own two arms.
 const {left,right}=hands.limbs
 for(const {sleeve} of [left,right]){
  const g=sleeve.mesh.geometry
  if(g.attributes.position.count===(N+1)*W)sleeve.draw=deform(g)
 }
 const arms=game.scene.children.filter(o=>!before.has(o))
 for(const arm of arms)arm.visible=false
 // A hung enameled cup and the grass meet the same passing gust.
 const air=game.world={
  now:0,emit(){},
  wind(p,out){return windAt(breeze,p,shelter(game,p.x,p.y,p.z)?.06:1,out)},
  tick(){}
 }
 hands.elements=air
 // Whoever leaves the page with something in the hand has laid it down. The
 // store writes itself in the same moment, so this has to come before it.
 const leave=()=>{if(document.visibilityState==='hidden'||!document.visibilityState)hands.settle()},away=()=>hands.settle()
 document.addEventListener('visibilitychange',leave);addEventListener('pagehide',away)
 // ── What it is worth ───────────────────────────────────────────────
 // Work moves the light, in minutes. What counts is how far a thing was carried
 // and how heavy it is, so that taking a cup up and down brings no evening.
 // What is heavy or leans took some care besides. This goes for the things of
 // every part, and nobody else need say it.
 hands.on('take',t=>{const p=t.root.position;t.went=t.went||[0,0,0];t.went[0]=p.x;t.went[1]=p.y;t.went[2]=p.z})
 hands.on('place',t=>{
  const a=t.went,p=t.root.position;if(!a||t.brief)return
  const d=hypot(p.x-a[0],p.y-a[1],p.z-a[2]);if(d>.4)journey?.worked(min(1.4,.05+.018*d*(1+t.mass/8)+(t.leans?.15:0)+(t.mass>6?.15:0)))
 })
 // A door that is opened for the first time on a day lets a day in.
 const opened=new Map()
 hands.on('rest',t=>{if(!t.falls||t.latched||Math.abs(t.value)<.6)return;const day=journey?.now.day,again=opened.get(t.id)===day;opened.set(t.id,day);journey?.worked(again?.02:.4)})
 let time=0
 return {
  tick(dt){game.world.now=time+=dt;hands.tick(dt,time,true,{})},
  refresh(){state.day=journey?.now.day||1;hands.sync()},
  dispose(){document.removeEventListener('visibilitychange',leave);removeEventListener('pagehide',away);hands.dispose()
   for(const arm of arms){
    arm.removeFromParent()
    arm.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const mat of [o.material].flat())mat.dispose()}})
   }
  }
 }
}

// Follow buildSleeve in ../hand.js exactly. The first rings are spaced
// in metres from the wrist. The final twelve follow the shoulder.
const {sin,cos,PI,abs,max,exp,sqrt}=Math
const {lerp,smoothstep:ramp}=T.MathUtils
const rings=[0,.003,.006,.010,.014,.018,.023,.029,.036,.044,.052,.060,.068,.076,.085,.095,.107,.121,.136,.151,.166,.179]
for(let s=.187;s<.372;s+=.0078)rings.push(s)
const fixed=rings.length,last=rings[fixed-1],N=fixed+11,K=32,W=K+1
// The grid, yarn and undisturbed folds are shared between both arms.
// Recalculate only the part of the pattern that depends on the joint.
const cs=new Float32Array(W),sn=new Float32Array(W),rib=new Float64Array(W)
const yarn=new Float64Array(fixed*W)
for(let j=0;j<W;j++){
 const h=2*PI*j/K
 cs[j]=cos(h);sn[j]=sin(h);rib[j]=.016*cos(15*h)
 for(let i=0;i<fixed;i++)yarn[i*W+j]=drape(h,rings[i])
}
function drape(h,s){return .0016*sin(2*h+s*31+1.1)+.0012*sin(3*h-s*44)}
const square=x=>x*x
const width=s=>.0355+.0185*ramp(s,.09,.215)+.0055*ramp(s,.31,.50)
const pattern=rings.map(s=>{
 const turn=ramp(s,.001,.014),wool=ramp(s,.060,.092),fold=exp(-square((s-.071)/.0075))
 const roll=.0021*exp(-square((s-.017)/.0055))
 const slack=.0030*exp(-square((s-.094)/.010))+.0018*exp(-square((s-.121)/.011))
 const rad=lerp(.0215+.0135*turn+roll,width(s)+slack,wool),wide=ramp(s,0,.13)
 return {wool,fold,rad,light:.46+.52*turn-.26*fold,depth:lerp(.87,.98,wide),breadth:lerp(1.07,1.02,wide),lead:ramp(s,.02,.10)}
})

// V8 allocates temporary storage per three-argument hypot call. These
// are bounded metre-space differences on a forearm, safe to square.
function normals(p,n){
 for(let i=0;i<=N;i++)for(let j=0;j<K;j++){
  const k=3*(i*W+j),r=k+3,l=j?k-3:k+3*(K-1),f=i===N?k:k+3*W,s=i?k-3*W:k
  const ax=p[r]-p[l],ay=p[r+1]-p[l+1],az=p[r+2]-p[l+2]
  const bx=p[f]-p[s],by=p[f+1]-p[s+1],bz=p[f+2]-p[s+2]
  let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax
  const opposite=k+(j<K/2?1:-1)*3*K/2
  const inward=x*(p[k]-p[opposite])+y*(p[k+1]-p[opposite+1])+z*(p[k+2]-p[opposite+2])<0
  const m=(sqrt(x*x+y*y+z*z)||1)*(inward?-1:1)
  x/=m;y/=m;z/=m
  n[k]=x;n[k+1]=y;n[k+2]=z
  if(!j){const end=k+3*K;n[end]=x;n[end+1]=y;n[end+2]=z}
 }
}
function deform(g){
 const {position,normal,color,uv:tex}=g.attributes
 const p=position.array,n=normal.array,c=color.array,uv=tex.array
 const lean=new Float32Array(N+1),line=new Float64Array(6)
 // Transport a frame along the bent arm without allocating local vectors
 // at either sample. The contact end follows the glove, even at a turn.
 function draw(wrist,back,top,elbow,shoulder,lead=0){
  let dx=elbow.x-wrist.x,dy=elbow.y-wrist.y,dz=elbow.z-wrist.z
  let ex=shoulder.x-elbow.x,ey=shoulder.y-elbow.y,ez=shoulder.z-elbow.z
  const l1=sqrt(dx*dx+dy*dy+dz*dz),l2=sqrt(ex*ex+ey*ey+ez*ez),a=1/(l1||1),b=1/(l2||1)
  dx*=a;dy*=a;dz*=a;ex*=b;ey*=b;ez*=b
  const crook=ramp(1-(dx*ex+dy*ey+dz*ez),.02,.8),end=l1+max(l2,.14)+.03
  const bend=min(.062,l1*.4,l2*.4)
  let ux=top.x,uy=top.y,uz=top.z
  for(let i=0;i<=N;i++){
   const low=i<fixed,s=low?rings[i]:last+(end-last)*(i-fixed+1)/(N-fixed+1)
   for(let j=0;j<=3;j+=3){
    const t=j?s+.004:s,atWrist=t<l1-bend
    let m=0,r=0
    if(atWrist)m=t
    else if(t>l1+bend||!bend)r=t-l1
    else{
     const k=(t-l1+bend)/(2*bend)
     m=-bend*(1-k)*(1-k);r=bend*k*k
    }
    const base=atWrist?wrist:elbow,w=t*exp(-square(t/.072))
    line[j]=base.x+dx*m+ex*r+back.x*w-dx*w
    line[j+1]=base.y+dy*m+ey*r+back.y*w-dy*w
    line[j+2]=base.z+dz*m+ez*r+back.z*w-dz*w
   }
   let x=line[3]-line[0],y=line[4]-line[1],z=line[5]-line[2]
   const inv=1/(sqrt(x*x+y*y+z*z)||1)
   x*=inv;y*=inv;z*=inv
   let vx=y*uz-z*uy,vy=z*ux-x*uz,vz=x*uy-y*ux
   const iv=1/(sqrt(vx*vx+vy*vy+vz*vz)||1)
   vx*=iv;vy*=iv;vz*=iv
   ux=vy*z-vz*y;uy=vz*x-vx*z;uz=vx*y-vy*x
   const iu=1/(sqrt(ux*ux+uy*uy+uz*uz)||1)
   ux*=iu;uy*=iu;uz*=iu

   const cloth=pattern[min(i,fixed-1)],wool=cloth.wool,rad=low?cloth.rad:width(s)
   const d=s-l1,near=exp(-square(d/.070)),tip=.0065*crook*exp(-square(d/.034))
   const u=(ex-dx)*ux+(ey-dy)*uy+(ez-dz)*uz,v=(ex-dx)*vx+(ey-dy)*vy+(ez-dz)*vz
   const im=sqrt(u*u+v*v)||1
   lean[i]=1-.36*lead*cloth.lead
   for(let j=0;j<=K;j++){
    const k=i*W+j,h=cs[j],f=sn[j]
    const side=(h*u+f*v)/im,turn=(f*u-h*v)/im,inside=max(0,side),outside=max(0,-side)
    const ridge=abs(cos(PI*(d/.0265+.55*turn*(1+.5*turn))))
    const crease=near*(.16+.84*inside*inside)*(.30+.70*crook)*wool
    const pleat=(ridge-.62)*.0125*crease,hang=wool*(low?yarn[k]:drape(2*PI*j/K,s))*(1-.7*near)
    const sag=wool*.0032*max(0,-(uy*h+vy*f))
    const radius=rad*(1+rib[j]*(1-wool))-.0028*cloth.fold+pleat+hang+tip*outside*outside+sag
    const cu=h*radius*cloth.depth,cv=f*radius*cloth.breadth
    p[3*k]=line[0]+ux*cu+vx*cv;p[3*k+1]=line[1]+uy*cu+vy*cv;p[3*k+2]=line[2]+uz*cu+vz*cv
    const light=cloth.light*(.93+.07*h)*(1-crease*(.52*(1-ridge)**1.4+.10*inside))
    c[3*k]=c[3*k+1]=c[3*k+2]=light;uv[2*k+1]=.627+s*3.74
   }
  }
  normals(p,n)
  // Keep the original depth bias over a table without changing the normal.
  if(lead>.01)for(let i=0,k=0;i<=N;i++)for(let j=0;j<=K;j++,k+=3){p[k]*=lean[i];p[k+1]*=lean[i];p[k+2]*=lean[i]}
  position.needsUpdate=normal.needsUpdate=color.needsUpdate=tex.needsUpdate=true
 }
 return draw
}
