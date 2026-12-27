import * as T from 'three'
import {grit} from './joinsWear.js'
const {min,max,hypot,sin,cos,PI,abs}=Math,turn=2*PI
const palette=new Map()
export function shade(c,k=1){
 if(Array.isArray(c))return c.map(v=>v*k)
 let rgb=palette.get(c)
 if(!rgb){rgb=new T.Color(c).toArray();palette.set(c,rgb)}
 return rgb.map(v=>v*k)
}
export const shift=(p,x=0,y=0,d=0)=>[p[0]+x,p[1]+y,p[2]+d]
export const along=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))
const dir=(x,y,z)=>{const n=hypot(x,y,z)||1;return [x/n,y/n,z/n]}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
export const basis=(a,b)=>{
 const p=dir(b[0]-a[0],b[1]-a[1],b[2]-a[2]),u=dir(...cross(p,abs(p[1])>.86?[1,0,0]:[0,1,0]))
 return [u,cross(p,u)]
}
// All cuts in mm, x along the joint, height from the bottom, depth into it.
export function stock(seed=1){
 let i=0,part=0
 const p=[],paint=[],tag=[],index=[]
 const dice=()=>grit(seed,++i,13)/4294967296
 const point=(q,c,m)=>{
  p.push(q[0],q[1]-260,-q[2]-46)
  paint.push(c[0],c[1],c[2]);tag.push(m+16*part)
 }
 function tri(a,b,c,r,m=0){
  const n=tag.length,v=shade(r)
  point(a,v,m);point(b,v,m);point(c,v,m);index.push(n,n+1,n+2)
 }
 function quad(a,b,c,d,r,m=0){
  const n=tag.length,v=shade(r)
  point(a,v,m);point(b,v,m);point(c,v,m);point(d,v,m);index.push(n,n+1,n+2,n,n+2,n+3)
 }
 function seam(u,v,c,m=0,closed=true,k=.06){
  for(let j=0;j<(closed?u.length:u.length-1);j++){
   const a=(j+1)%u.length
   quad(u[j],u[a],v[a],v[j],shade(c,1+k*(dice()-.5)),m)
  }
 }
 function fan(p,r,c,m=0){
  for(let j=0;j<r.length;j++)tri(p,r[j],r[(j+1)%r.length],c,m)
 }
 function rod(a,b,r,c,m=1,s=7,t=r,caps=true){
  const [u,v]=basis(a,b)
  function end(q,f){
   return Array.from({length:s},(_,i)=>{
    const h=i*turn/s
    return q.map((x,j)=>x+f*(cos(h)*u[j]+sin(h)*v[j]))
   })
  }
  const one=end(a,r),two=end(b,t)
  seam(one,two,c,m)
  if(caps){fan(a,one,shade(c,.82),m);fan(b,two,shade(c,1.08),m)}
 }
 function wire(path,r,c,m=1,s=5){
  let last
  for(let i=0;i<path.length;i++){
   const a=path[i],e=path[max(0,i-1)],f=path[min(path.length-1,i+1)]
   const [u,v]=basis(e,f),rr=Array.isArray(r)?r[i]:r
   const ring=Array.from({length:s},(_,j)=>{
    const h=j*turn/s
    return a.map((x,k)=>x+rr*(cos(h)*u[k]+sin(h)*v[k]))
   })
   if(last){
    // Match the join when a bend changes its pair of axes.
    let best=Infinity,offset=0
    for(let j=0;j<s;j++){
     const d=ring[j].reduce((n,v,k)=>n+(last[0][k]-v)**2,0)
     if(d<best){best=d;offset=j}
    }
    ring.push(...ring.splice(0,offset));seam(last,ring,c,m)
   }else fan(a,ring,c,m)
   if(i===path.length-1)fan(a,ring,c,m)
   last=ring
  }
 }
 function lathe(x,z,profile,c,m=0,s=10){
  let last
  for(const [y,w,d=w,ox=0,oz=0] of profile){
   const q=Array.from({length:s},(_,i)=>[x+ox+w*cos(i*turn/s),y,z+oz+d*sin(i*turn/s)])
   if(last){
    if(!w)fan(q[0],last,c,m)
    else if(last.length===1)fan(last[0],q,c,m)
    else seam(last,q,c,m)
   }
   last=w?q:[q[0]]
  }
 }
 function oval(x,y,z,w,h,d,c,m=0,s=9,r=5){
  const profile=[]
  for(let i=0;i<=r;i++){
   const t=PI*i/r,k=i===r?0:sin(t)
   profile.push([y-h*cos(t),w*k,d*k])
  }
  lathe(x,z,profile,c,m,s)
 }
 function slab(x,y,z,w,h,d,c,m=0,r=.35,lean=0){
  const W=w/2,H=h/2,D=d/2
  function ring(t,lo){
   const a=W-lo,b=D-lo,q=min(a,b,r)*.8
   return [[-a+q,-b],[a-q,-b],[a,-b+q],[a,b-q],[a-q,b],[-a+q,b],[-a,b-q],[-a,-b+q]].map(([u,v])=>[x+u,y+t+lean*u,z+v])
  }
  if(!r){
   const a=[x-W,y-H-lean*W,z-D],b=[x+W,y-H+lean*W,z-D],c0=shift(b,0,0,d),e=shift(a,0,0,d)
   const low=[a,b,c0,e],hi=low.map(v=>shift(v,0,h))
   seam(low,hi,c,m);quad(...low,shade(c,.74),m);quad(...hi,shade(c,1.02),m);return
  }
  const f=min(.44*h,.19*w,.19*d,r),a=ring(-H,f),b=ring(-H+f,0),q=ring(H-f,0),p=ring(H,f)
  seam(a,b,shade(c,.73),m);seam(b,q,c,m);seam(q,p,shade(c,1.08),m)
  fan([x,y-H,z],a,shade(c,.68),m);fan([x,y+H,z],p,c,m)
 }
 function end(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(paint,3))
  geo.setAttribute('grain',new T.Float32BufferAttribute(tag,1))
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox()
  return geo
 }
 return {tri,quad,fan,rod,seam,lathe,slab,wire,oval,dice,end,set part(k){part=k},get size(){return index.length/3}}
}
