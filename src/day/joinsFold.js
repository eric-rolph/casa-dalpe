import {stock,shift,shade,along} from './joinsStock.js'

const {max,min,cos,sin,PI}=Math
export function setOf(w,i){
 if(!w.flare||w.day<=w.flare||!w.care[i]||w.strike>=3||w.visit[i]<2)return -1
 if(i)return w.out&&w.choice!==3?(w.out===1?1:4):-1
 const n=w.day-w.flare
 return n>=36?4:n>=20?3:n>=12?2:n>=7&&w.out!==1?1:0
}
export const scale=(n,w)=>[58,56,61,min(40,34+Math.floor(w.day/32)),52][n]??58

// Tapered sections follow the centres of the folds. Origin at floor contact.
export function folds(w,i,k=setOf(w,i)){
 if(k<0)return null
 const s=stock(78+k),{oval,wire,rod,seam,lathe,slab,tri}=s
 const u=scale(k,w)/58,broad=k===2?1.19:k===1?.81:1,held=k===4,low=k===1
 const pigment=[0x776353,0x706451,0x825335,0x913b28,0x503931][k]
 const light=[0xb8ab85,0xb99978,0x8f8466,0xbb9359,0x9b8d71][k]
 const dark=[0x493930,0x53483a,0x493833,0x63432e,0x5c5551][k],skin=0xb37b52
 const base=i?[164,0,127]:low?[299,342,168]:held?[173,214,45]:k===0?[85,0,188]:k===2?[149,0,154]:[106,0,136]
 function f(x,h,d=0){
  if(low&&!i)return shift(base,h-8,x*.7,d)
  return shift(base,u*x,u*h,u*d)
 }
 const bend=held?-13:0
 for(const a of [-1,1]){
  const boot=f(a*3.9,1.48,held?12:a===1?1:-.9),shin=f(a*3.65,15.2+bend*.2,held?10:a===1?1:-.9),hip=f(a*3,28+bend)
  oval(...boot,2.3*u,1.5*u,4*u,0x48342a,0,9,5)
  wire([boot,along(boot,shin,.5),shin,along(hip,shin,.59),hip],[1.57,1.71,2.3,2.66,2.92].map(x=>x*u),dark,3,8)
  rod(along(boot,shin,.19),along(boot,shin,.26),1.94*u,light,3,9)
 }
 if(held)for(const z of [-4,4]){
  rod(shift(base,-6,0,z),shift(base,-6,13,z),1.4,0x815637)
  rod(shift(base,6,0,z),shift(base,6,13,z),1.4,0x704d31)
  slab(...shift(base,0,13,z),15,2,8,0x96714a,1,.57)
 }
 let last
 for(const [h,r,d,q,o] of [[24,6.6,4.3,0,0],[25,6.3,4,0,0],[31,5,3.7,0,0],[33,5.3,3.8,0,0],[37,5.8,4.4,0,.7],[43,6.8,4.5,-1,1],[46,7,4,-.6,1.5],[48,3.2,2.7,0,2]]){
  const next=[]
  for(let j=0;j<19;j++){
   const a=2*PI*j/19,v=.38*cos(7*a+.09*h)
   next.push(f(q+(r+v)*cos(a)*broad,h+bend+.31*sin(4*a),o+(d+v)*sin(a)))
  }
  if(last)seam(last,next,h===33?dark:shade(pigment,h<30?.86:1),3)
  last=next
 }
 rod(f(0,46+bend,1),f(0,51+bend,2),2.2*u,skin,3,10)
 oval(...f(-.15,53.1+bend,2.7),3.45*u,4.5*u,3.75*u,skin,3,13,8)
 oval(...f(-.25,54+bend,1.5),3.95*u,4.04*u,3.85*u,k===4?0x948579:dark,3,15,8)
 for(let j=-3;j<4;j++)wire([f(j*.88,56+bend,1),f(j,54+bend,-1),f(j*.86,51+bend,-1)],.41*u,k===4?0xb5a990:0x473121,3,4)
 if(k===4||k===3)oval(...f(0,51+bend,-1),2.34*u,2.1*u,2.8*u,light,3)
 wire([f(-4,47+bend,2),f(-3,46+bend,-2),f(0,46+bend,-3.5),f(4,47+bend,-1),f(5,47+bend,2)],1.6*u,light,3)
 for(const a of [-1,1]){
  const joint=f(a*6*broad,44+bend,1),elbow=f(a*8*broad,34+bend,3),end=f(a*(held?3:6),33+bend,11)
  wire([joint,along(joint,elbow,.5),elbow],[2.8*u,2.42*u,2.34*u],pigment,3,9)
  if(a===1&&!low)s.part=3
  wire([elbow,along(elbow,end,.6),end],[2.4*u,1.95*u,1.42*u],pigment,3,9)
  rod(along(elbow,end,.71),along(elbow,end,.87),1.94*u,light,3,9)
  oval(...end,1.63*u,1.77*u,2.14*u,skin,3,8,5)
  if(a===1){
   const tip=shift(end,2,7,6)
   rod(end,tip,.51,0x815936,1,5,.34)
   tri(tip,shift(tip,.48,1),shift(tip,-.48,1.46),0x453629)
   if(!low)base.push(...elbow)
  }
  s.part=0
 }
 if(!i&&k===0){
  slab(91,42,204,18,23,1.5,0xc1965b,1,.3)
  for(let j=0;j<5;j++)rod([85+j*3,36,203],[86+j*3,44,203],.33,0x483220)
 }else if(k===2)rod([126,1,169],[168,1,169],.8,0x8a744e)
 if(i&&k===4)lathe(154,142,[[1,0],[2,4],[8,6],[8,4],[4,0]],pigment,3)
 return {geometry:s.end(),pivot:base.slice(3),base:base.slice(0,3),k}
}

// Four sections on either side of the ring, measured from its base on the plank.
// Grain stores the section, then the moving part. Both postures share the hem.
export function bank(w){
 const s=stock(692),points=[],pigment=[0x936e47,0x703b2e,0x635645,0x967b5d]
 const {oval,wire,rod,lathe}=s
 for(let j=0;j<4;j++){
  const z=j===0||j===3?167:214,x=[-224,-187,193,231][j]
  const u=scale([0,3,2,4][j],w)/58,b=0x453125,c=pigment[j]
  const t=(a,y,d)=>[x+a*u,260+y*u,z-46+d*u],a=x<0?1:-1
  points.push([x,z,43*u,a])
  s.part=2*j
  for(const q of [-1,1]){
   oval(...t(3.8*q,1.52,1),2.3*u,1.52*u,4*u,b,0,7,4)
   wire([t(3.8*q,2,0),t(3.9*q,14,1.7),t(3*q,25,0)],[1.4*u,2*u,2.9*u],b,0,6)
  }
  lathe(x,z-46,[[19,8,5],[20,8,5],[27,6,4.1],[33,5,4],[35,5.4,4.3],[42,7,4],[45,6,4],[47,3,2]]
    .map(([y,r,d])=>[260+u*y,r*u,d*u]),c,0,9)
  oval(...t(0,33,0),5.65*u,1.1*u,4.3*u,b,0,9,3)
  oval(...t(a,52,2),4.1*u,5.1*u,4.2*u,0xbc8353,0,9,5)
  oval(...t(.3*a,53,.7),4.53*u,4.43*u,4.25*u,j===3?0xac9683:b,0,9,5)
  oval(...t(0,46,0),5.6*u,2.2*u,3.8*u,j===1?0xbe883b:0x947e60,0,9,4)
  wire([t(-6*a,43,1),t(-8*a,34,1),t(-7*a,27,4)],[2.65*u,2.3*u,1.4*u],c,0,7)
  s.part=2*j+1
  wire([t(a*5,43,1),t(a*8,35,3),t(a*11,32,9)],[2.66*u,2.1*u,1.43*u],c,0,7)
  oval(...t(a*11,32,9),1.71*u,1.91*u,1.56*u,0xb77d50,0,7,4)
  rod(t(a*10,30,9),t(a*16,38,9),.67*u,0xddae68,0,5,.38*u)
 }
 const g=s.end(),p=g.attributes.position,r=g.attributes.grain,next=p.clone()
 for(let i=0;i<p.count;i++){
  const id=Math.floor(r.getX(i)/16),j=id>>1,[x,z,h,a]=points[j]
  let u=p.getX(i)-x,v=p.getY(i),d=p.getZ(i)+z
  if(id%2){
   const t=(j===1?.58:j===3?.34:.88)*a,c=cos(t),s=sin(t)
   const q=u-5*a,y=v-h
   u=5*a+q*c-y*s;v=h+q*s+y*c
  }
  const t=a*Math.max(0,Math.min(1,(v-9)/34))*.91
  next.setXYZ(i,x+u*cos(t)+d*sin(t),v,-z+d*cos(t)-u*sin(t))
 }
 g.morphAttributes.position=[next]
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
