import {bed,plate,slopes} from '../slabs.js'
import {meets,outside,prism,subtract} from './frameCuts.js'

const {min,max,cos,sin,PI}=Math
export function roofLights(c){
 const sky=[]
 for(const o of Object.values(c.open)){
  if(o.leaf!=='sky'||!Array.isArray(o.at))continue
  const sides=slopes(c),f=sides[sides[0].uv(...o.at)[1]<=sides[0].V?0:1]
  const [u,v]=f.uv(...o.at),w=o.size[0]/2,h=o.size[1]/2
  const rect=[u-w,v-h,u+w,v+h],origin=f.at(0,0,0)
  const axis=c.ridge==='x'?0:2,k=c.pitch*PI/180,S=sin(k),C=cos(k)*(f.side?-1:1)
  // Use the normal of the pitch, not a vertical extrusion through the
  // slabs. Cover the small downhill displacement of the old bowed ridge.
  const project=(p,i)=>i===0?p[axis]-origin[axis]:(p[1]-origin[1])*S+(p[2-axis]-origin[2-axis])*C
  const cut=prism([u-w-.004,v-h-.021,u+w+.004,v+h+.004])
  sky.push({f,rect,project,cut})
 }
 return sky
}

export function openingsIn(areas,lights){
 for(const {rect} of lights)areas=areas.flatMap(r=>subtract(r,rect))
 return areas
}
export function mask(points,lights){
 let polygons=[points]
 for(const light of lights)polygons=polygons.flatMap(p=>outside(p,prism(light.rect)))
 return polygons
}
export function lifted(points,lights){
 if(!lights.length)return false
 const u=points.map(p=>p[0]),v=points.map(p=>p[1])
 const bounds=[min(...u),min(...v),max(...u),max(...v)]
 return lights.some(({rect})=>meets(bounds,rect,.018))
}

// there() retains each numbered stone whose centre is outside the light.
// Dress just the overlapping edges. Keep contiguous vertices per stone
// and preserve the original winding, grain callbacks and order for hands.
export function fittedPlate(put,f,s,tone,sky){
 const light=sky.find(q=>q.f.side===s.side&&meets([s.a,s.lo,s.b,s.hi],q.rect,.095))
 if(!light)return plate(put,f,s,tone)
 plate({...put,tri(a,b,c,k){
  for(const p of outside([a,b,c],light.cut,light.project)){
   for(let i=2;i<p.length;i++)put.tri(p[0],p[i-1],p[i],k)
  }
 }},f,s,tone)
}

// Cut a bedding block as closed smaller blocks. Every block has its first
// four corners on one plane of a slope. Interpolate on the existing faces
// to preserve the little gaps, the thickness and the roof's sag.
export function fittedBed(put,c,home,tone,sky){
 if(!sky.length)return bed(put,c,home,tone)
 const j=c.ridge==='x'?2:0,mid=(c.box[j/2]+c.box[2+j/2])/2
 bed({...put,body(p,k){
  const side=p[0][j]>mid?1:0,light=sky.find(q=>q.f.side===side)
  if(!light)return put.body(p,k)
  const {project,cut}=light,[,x,X]=cut[0],[,y,Y]=cut[1]
  const a=project(p[0],0),b=project(p[1],0)
  const l=min(project(p[0],1),project(p[1],1)),h=max(project(p[2],1),project(p[3],1))
  const rect=[x,y-.012,X,Y+.012],box=[a,l,b,h]
  if(!meets(rect,box))return put.body(p,k)
  const at=(i,u,v)=>{
   const t=(u-a)/(b-a),s=(v-l)/(h-l)
   return p[i].map((w,j)=>(1-s)*(w*(1-t)+p[i+1][j]*t)+s*(p[i+3][j]*(1-t)+p[i+2][j]*t))
  }
  for(const [u,v,r,t] of subtract(box,rect))if(r-u>.002&&t-v>.002)
   put.body([0,4].flatMap(i=>[at(i,u,v),at(i,r,v),at(i,r,t),at(i,u,t)]),k)
 }},c,home,tone)
}
