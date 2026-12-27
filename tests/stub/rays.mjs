// Looks along a line through a scene without a graphics card. All triangles of
// all meshes that can be seen go into one list, and boxes in boxes find the
// few that a line can meet. For sight lines, openings, holes and light.
import * as T from 'three'
const {abs,max,min}=Math
export function rays(scene,wanted=()=>true){
 scene.updateMatrixWorld(true)
 const tri=[],turn=[],tone=[],who=[],names=[],v=new T.Vector3(),m=new T.Matrix3()
 scene.traverseVisible(o=>{
  if(!o.isMesh||o.material.transparent||o.geometry.isInstancedBufferGeometry||!wanted(o))return
  const g=o.geometry,p=g.attributes.position,c=g.attributes.color,q=g.attributes.normal,ix=g.index?.array,n=ix?ix.length:p.count,id=names.push(o)-1;m.getNormalMatrix(o.matrixWorld)
  for(let i=0;i<n;i++){const k=ix?ix[i]:i;v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld);tri.push(v.x,v.y,v.z);v.fromBufferAttribute(q,k).applyMatrix3(m).normalize();turn.push(v.x,v.y,v.z);tone.push(c?c.getX(k):o.material.color?.r??.5);if(i%3===0)who.push(id)}
 })
 const N=who.length,P=new Float64Array(tri),mid=new Float32Array(3*N),order=Uint32Array.from({length:N},(_,i)=>i)
 for(let i=0;i<N;i++)for(let k=0;k<3;k++)mid[3*i+k]=(min(P[9*i+k],P[9*i+3+k],P[9*i+6+k])+max(P[9*i+k],P[9*i+3+k],P[9*i+6+k]))/2
 // Each box: its corners, then where its pieces begin and how many, or its first child.
 const box=[],kids=[]
 const build=(from,to)=>{
  const me=kids.length/2;kids.push(0,0);const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],m=[1e9,1e9,1e9,-1e9,-1e9,-1e9]
  for(let j=from;j<to;j++){const i=order[j];for(let k=0;k<3;k++){for(let c=0;c<3;c++){const u=P[9*i+3*c+k];if(u<b[k])b[k]=u;if(u>b[3+k])b[3+k]=u}const u=mid[3*i+k];if(u<m[k])m[k]=u;if(u>m[3+k])m[3+k]=u}}
  box.push(...b)
  if(to-from<=4){kids[2*me]=from;kids[2*me+1]=to-from;return me}
  let ax=0;for(let k=1;k<3;k++)if(m[3+k]-m[k]>m[3+ax]-m[ax])ax=k
  // Cut where the two halves have the least surface, among sixteen places.
  const S=16,w=(m[3+ax]-m[ax])/S||1,bins=Array.from({length:S},()=>[0,1e9,1e9,1e9,-1e9,-1e9,-1e9])
  for(let j=from;j<to;j++){const i=order[j],e=bins[min(S-1,(mid[3*i+ax]-m[ax])/w|0)];e[0]++;for(let k=0;k<3;k++)for(let c=0;c<3;c++){const u=P[9*i+3*c+k];if(u<e[1+k])e[1+k]=u;if(u>e[4+k])e[4+k]=u}}
  const area=e=>{const x=e[4]-e[1],y=e[5]-e[2],z=e[6]-e[3];return e[0]?x*y+y*z+z*x:0},add=(a,b)=>[a[0]+b[0],min(a[1],b[1]),min(a[2],b[2]),min(a[3],b[3]),max(a[4],b[4]),max(a[5],b[5]),max(a[6],b[6])]
  const L=[bins[0]],R=[];for(let i=1;i<S;i++)L[i]=add(L[i-1],bins[i]);R[S-1]=bins[S-1];for(let i=S-2;i>=0;i--)R[i]=add(R[i+1],bins[i])
  let cut=-1,least=1e18;for(let i=0;i<S-1;i++)if(L[i][0]&&R[i+1][0]){const k=L[i][0]*area(L[i])+R[i+1][0]*area(R[i+1]);if(k<least){least=k;cut=i}}
  let at=from
  if(cut<0)at=from+to>>1
  else for(let j=from;j<to;j++){const i=order[j];if(min(S-1,(mid[3*i+ax]-m[ax])/w|0)<=cut){order[j]=order[at];order[at++]=i}}
  build(from,at);kids[2*me]=build(at,to);kids[2*me+1]=0
  return me
 }
 if(N)build(0,N)
 const B=new Float32Array(box),K=new Int32Array(kids),stack=new Int32Array(256),hit={t:0,i:-1,u:0,v:0,name:'',tone:0}
 for(let i=0;i<B.length;i++)B[i]+=i%6<3?-1e-5:1e-5
 // The first thing on the way, within `far`. With `any` whatever it is.
 function cast(ox,oy,oz,dx,dy,dz,far=1e9,any=false){
  const ix=1/(dx||1e-12),iy=1/(dy||1e-12),iz=1/(dz||1e-12);let best=far,found=-1,n=0,bu=0,bv=0;stack[n++]=0
  while(n){
   const b=stack[--n],q=6*b
   let a0=(B[q]-ox)*ix,a1=(B[q+3]-ox)*ix;if(a0>a1){const s=a0;a0=a1;a1=s}
   let b0=(B[q+1]-oy)*iy,b1=(B[q+4]-oy)*iy;if(b0>b1){const s=b0;b0=b1;b1=s}
   let c0=(B[q+2]-oz)*iz,c1=(B[q+5]-oz)*iz;if(c0>c1){const s=c0;c0=c1;c1=s}
   if(max(a0,b0,c0,0)>min(a1,b1,c1,best))continue
   const m=K[2*b+1]
   if(!m){const l=b+1,r=K[2*b];stack[n++]=r;stack[n++]=l;continue}
   for(let j=K[2*b];j<K[2*b]+m;j++){
    const i=order[j],k=9*i,ex=P[k+3]-P[k],ey=P[k+4]-P[k+1],ez=P[k+5]-P[k+2],fx=P[k+6]-P[k],fy=P[k+7]-P[k+1],fz=P[k+8]-P[k+2]
    const px=dy*fz-dz*fy,py=dz*fx-dx*fz,pz=dx*fy-dy*fx,det=ex*px+ey*py+ez*pz;if(abs(det)<1e-14)continue
    const s=1/det,tx=ox-P[k],ty=oy-P[k+1],tz=oz-P[k+2],u=(tx*px+ty*py+tz*pz)*s;if(u<0||u>1)continue
    const rx=ty*ez-tz*ey,ry=tz*ex-tx*ez,rz=tx*ey-ty*ex,w=(dx*rx+dy*ry+dz*rz)*s;if(w<0||u+w>1)continue
    const t=(fx*rx+fy*ry+fz*rz)*s;if(t>1e-6&&t<best){best=t;found=i;bu=u;bv=w;if(any)return true}
   }
  }
  if(any)return false
  if(found<0)return null
  hit.t=best;hit.i=found;hit.mesh=names[who[found]];hit.name=hit.mesh.name;hit.u=bu;hit.v=bv;hit.tone=tone[3*found]*(1-bu-bv)+tone[3*found+1]*bu+tone[3*found+2]*bv;return hit
 }
 const normal=(i,out=[0,0,0])=>{const k=9*i,a=P[k+3]-P[k],b=P[k+4]-P[k+1],c=P[k+5]-P[k+2],d=P[k+6]-P[k],e=P[k+7]-P[k+1],f=P[k+8]-P[k+2],x=b*f-c*e,y=c*d-a*f,z=a*e-b*d,l=Math.hypot(x,y,z)||1;out[0]=x/l;out[1]=y/l;out[2]=z/l;return out}
 // The way a corner of the mesh looks, smoothed between the three.
 const smooth=(h,out=[0,0,0])=>{const k=9*h.i,a=1-h.u-h.v;for(let i=0;i<3;i++)out[i]=turn[k+i]*a+turn[k+3+i]*h.u+turn[k+6+i]*h.v;const l=Math.hypot(...out)||1;for(let i=0;i<3;i++)out[i]/=l;return out}
 // Whether one sees from a to b. `short` leaves out the last bit of the way.
 const sees=(a,b,short=.03)=>{const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d);return !cast(...a,d[0]/l,d[1]/l,d[2]/l,l-short,true)}
 return {cast,sees,normal,smooth,count:N,tri:P,who,names}
}
