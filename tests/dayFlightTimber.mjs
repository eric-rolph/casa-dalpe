import assert from 'node:assert/strict'
import {fittedFloor} from '../src/day/frameTimber.js'

// Stream one deck into a bounded counter. A separating-axis test in
// plan catches even a long joist with both endpoints outside the hole.
export function checkDeck(c,r){
 const [a,b,x,z]=r.gap,eps=.0006
 const sides=[0,0,0,0]
 const U=(a+x)/2,V=(b+z)/2,W=(x-a)/2-eps,D=(z-b)/2-eps
 let hash=2166136261,n=0
 function separates(p,q,t){
  const i=p[2]-q[2],j=q[0]-p[0],P=i*(p[0]-U)+j*(p[2]-V),T=i*(t[0]-U)+j*(t[2]-V)
  const s=W*Math.abs(i)+D*Math.abs(j)
  return Math.min(P,T)>s||Math.max(P,T)<-s
 }
 function tri(A,B,C){
  assert(++n<75000)
  for(const v of [A,B,C]){
   assert(Number.isFinite(v[0]+v[1]+v[2]))
   for(let i=0;i<3;i++)hash=Math.imul(hash^Math.round(v[i]*1e5),16777619)
   if(v[1]>r.high-.055||v[1]<r.high-c.deck-.003)continue
   for(let i=0;i<4;i++){
    const at=v[i%2?0:2]
    if(Math.abs(v[i%2?2:0]-r.gap[i])<.005&&at>r.gap[1-i%2]+.01&&at<r.gap[3-i%2]-.01)sides[i]++
   }
  }
  if(Math.max(A[0],B[0],C[0])<=a+eps||Math.min(A[0],B[0],C[0])>=x-eps||
   Math.max(A[2],B[2],C[2])<=b+eps||Math.min(A[2],B[2],C[2])>=z-eps)return
  assert(separates(A,B,C)||separates(B,C,A)||separates(C,A,B),'timber in void')
 }
 fittedFloor({skin(){},tri,soft:q=>tri(...q)},c,r.upper.slice(2))
 assert(n>100&&sides.every(n=>n>2),'missing edge bearing')
 return hash>>>0
}
