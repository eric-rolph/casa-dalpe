import {cut,hemp,hingeRope,iron,oak,old,red,sap} from './dwellingCraft.js'
import {stairRun} from './dwellingFlights.js'

// Counterbored dog and the rope hanging from its eye. Both faces of the
// old floor can operate the very same pegs.
export function cleat(k,n=0){
 k.wood([-.147,-.022,0],[.147,-.022,0],.083,.038,old,2)
 for(const x of [-.105,.105]){
  k.rod([x,-.055,0],[x,.007,0],.011,iron)
  k.box(x,.009,0,.019,.008,.017,iron)
 }
 k.rod([-.052,.008,0],[.052,.008,0],.019,oak)
 for(let i=0;i<4;i++)k.box(-.041+.027*i,.028,0,.012,.006,.021,i<n?cut:hemp)
 k.loop(0,.034,0,.049,.036,.006,hemp)
}
// This grab is a new crosspiece. The old rungs need not coincide
// with either hand height. Lash it over both leaning stiles.
export function gripRope(k,lean){
 k.wood([-.24,-.017,-.009],[.24,-.017,-.009],.036,.037,old,1)
 for(const x of [-.21,.21])for(const dx of [-.012,0,.012]){
  const a=x+dx
  k.rod([a,-.044,.014],[a,.016,.014],.0048,hemp)
  for(const y of [-.041,.013])k.rod([a,y,.014],[a,y,-.078-y*lean],.0048,hemp)
  k.rod([a,-.041,-.078+.041*lean],[a,.013,-.078-.013*lean],.0048,hemp)
 }
 hingeRope(k,0)
}
export function pendant(k,h,deck){
 k.wood([-.102,h,0],[.102,h,0],.056,.055,old,1)
 for(const x of [-.073,.073]){
  k.rod([x,h-.035,0],[x,h+deck,0],.008,iron)
  k.box(x,h-.031,0,.025,.01,.025,iron)
 }
 for(const x of [-.036,.036])k.rod([x,h,0],[x,.073,.013],.007,hemp)
 hingeRope(k,0)
}

// A removable cross brace across a stair under boards that are still
// whole. The struts and lashing stay until the new opening is cut.
export function brace(k,c){
 const {box,along,from}=stairRun(c.levels[0].at)
 const y=c.floors[0],a=box[along?1:0],b=box[along?3:2]
 const at=(u,v,s=0)=>along?[from+.09+s,y+v,u]:[u,y+v,from+.09+s]
 for(const x of [a+.038,b-.038]){
  k.wood(at(x,.18),at(x,1.09),.052,.062,old,2)
  k.wood(at(x,1.01),at(x,.39,.31),.045,.047,oak)
  for(let i=0;i<3;i++)k.rod(at(x-.05,.87+i*.013,-.065),at(x+.05,.87+i*.013,-.065),.008,hemp)
 }
 k.wood(at(a,.88,-.042),at(b,.88,-.042),.056,.083,sap,3)
}

// Work one edge of the hatch per stroke. When the opening already
// belongs to the house, cinch the timber to its edge without sawing.
export function score(k,c,j,op){
 const Y=c.floors[1],f=op.deeds.find(d=>d.do==='floor')
 const flight=op.deeds.find(d=>d.do==='levels')
 if(!flight?.at)return
 if(!f?.gap){
  const [x,z]=flight.at
  const g=Object.values(c.rooms).find(r=>r.level&&r.gap&&
   x>=r.gap[0]&&x<=r.gap[2]&&z>=r.gap[1]&&z<=r.gap[3])?.gap
  if(!g)return
  if(flight.kind!=='ladder'){
   const {box,along,to}=stairRun(flight.at)
   const a=box[along?1:0],b=box[along?3:2]
   const at=(u,h,d)=>along?[to+d,Y+h,u]:[u,Y+h,to+d]
   k.wood(at(a,-.085,.035),at(b,-.085,.035),.072,.098,old,2)
   for(let n=0;n<=j.k;n++){
    const u=a+(b-a)*(n+1)/(j.n+1)
    k.rod(at(u,.024,.14),at(u,.024,-.04),.009,hemp)
    k.rod(at(u,.024,-.04),at(u,-.136,-.04),.009,hemp)
    k.rod(at(u,-.136,-.04),at(u,-.136,.08),.009,hemp)
   }
   return
  }
  const edge=Math.abs(g[0]-x)<Math.abs(g[2]-x)?g[0]:g[2],d=edge>x?1:-1
  k.wood([edge+d*.044,Y-.086,z+.04],[edge+d*.044,Y-.086,z+.74],.08,.137,old,2)
  for(let i=0;i<=j.k;i++){
   const v=z+.21+i*.055
   k.rod([edge+d*.18,Y+.017,v],[x,Y+.017,v],.008,hemp)
   k.rod([x,Y+.017,v],[x,Y-.27,v],.008,hemp)
   k.rod([x,Y-.27,v],[edge+d*.05,Y-.22,v],.008,hemp)
  }
  return
 }
 const [a,b,x,z]=f.gap,P=[[a,b],[x,b],[x,z],[a,z]]
 for(let i=0;i<4;i++){
  const [u,v]=P[i],[U,V]=P[(i+1)%4]
  const driven=i<j.k
  k.rod([u,Y+.012,v],[U,Y+.012,V],driven?.008:.004,driven?cut:hemp)
  k.rod([u,Y-c.deck-.008,v],[U,Y-c.deck-.008,V],.005,driven?old:hemp)
  k.rod([u,Y-c.deck-.018,v],[u,Y+(driven?.013:.047),v],.008,iron)
  if(!driven)continue
  const dx=U-u,dz=V-v
  for(let n=1;n<=3;n++){
   const X=u+dx*n/4,Z=v+dz*n/4
   k.wood([X,Y+.018,Z],[X+.05,Y+.034,Z+.025],.018,.012,n===1?red:sap)
  }
 }
 if(j.k){
  const h=Y+.011+.034*j.k
  k.wood([a+.078,Y+.017,b+.045],[a+.078,h,z-.045],.104,.031,old,2)
  k.box(a+.078,h-.039,z-.11,.12,.034,.058,oak)
 }
}
