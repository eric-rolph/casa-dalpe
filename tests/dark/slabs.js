import {cover,spots,slopes,DOTS} from '../../src/daylight.js'

// The slabs of an old roof as a list, for the trial of the light. The numbers
// are those of the plan: how much of a course shows, how wide the slabs are,
// how many have gone. Outlines lie in the frame of slopes(): u along the eaves,
// v up the slope.
const {min,max,cos,PI}=Math
export const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const form={faggio:{lap:2,thick:[.022,.045]},sole:{lap:2.25,thick:[.035,.065]}}
export function roof(home,c,side){
 const f=slopes(home,c)[side],s=c.roof.skin,o=form[home],r=dice(s.seed*31+side),q=(a,b)=>a+(b-a)*r(),slabs=[],V=f.up
 let v=-.06,row=0
 while(v<V-.05){
  const e=min(q(...s.course),V-v),L0=e*o.lap;let u=-q(0,.2)
  while(u<f.len){
   let w=q(...s.wide);if(f.len-u-w<.2)w=f.len-u
   const L=L0*q(.92,1.12),gap=q(.003,.02),skew=q(-.025,.025),drop=q(-.03,.03),a=u+gap/2,b=u+w-gap/2,lo=v+drop,hi=lo+L,c=()=>q(.02,.13)*min(w,L),[c0,c1,c2,c3]=[c(),c(),c(),c()]
   const pts=[[a+c0,lo],[(a+b)/2,lo-q(0,.015)],[b-c1,lo],[b,lo+c1*.8],[b-skew,hi-c2],[b-c2,hi],[a+c3,hi],[a+skew,hi-c3],[a,lo+c0*.8]]
   const slab={row,pts,t:q(...o.thick),tone:r()};if(r()>=s.gone)slabs.push(slab)
   u+=w
  }
  v+=e;row++
 }
 // Poles go up the slope, thinner ones lie across them and carry the slabs.
 const bars=[]
 for(let u=.12;u<f.len;u+=q(.72,.95)){const w=q(.085,.12);bars.push({across:false,at:u,w,sag:q(-.02,.02)})}
 for(let v=.05,k=0;v<V;v+=q(.24,.33),k++){const w=q(.045,.07);bars.push({across:true,at:v,w,sag:q(-.012,.012)})}
 const strip=b=>b.across?[[0,b.at-b.w/2],[f.len,b.at-b.w/2+b.sag],[f.len,b.at+b.w/2+b.sag],[0,b.at+b.w/2]]:[[b.at-b.w/2,0],[b.at+b.w/2,0],[b.at+b.w/2+b.sag,V],[b.at-b.w/2+b.sag,V]]
 // No bare spot is larger than sixty square centimetres: somebody has pushed a
 // stone in there from inside. Three under the torn cloth were left.
 const w=Math.ceil(f.len*DOTS),h=Math.ceil(V*DOTS),pic=cover(w,h);for(const s of slabs)pic.lay(s.pts)
 let left=home==='faggio'&&side===0?3:0,shut=0
 const cloth=c.roof.cloth,wx=u=>f.at[0]+u
 for(const g of spots(pic.picture(),w,h)){
  if(g.A<.006||g.v>V-.04||g.v<.24||g.u<.1||g.u>f.len-.1)continue
  if(left&&cloth&&wx(g.u)>cloth[0]+.7&&wx(g.u)<cloth[2]&&g.v>.6&&g.v<V-.4){left--;if(g.A<.02)continue}
  const [x0,y0,x1,y1]=g.box,m=.03+.02*r(),k=.72+.2*r();slabs.push({row:-1,t:.028,tone:r(),pts:[[x0-m,y0-m],[x1+m*.6,y0-m*.7],[x1+m,y0+(y1-y0)*k],[x1-.01,y1+m],[x0-m*.4,y1+m*.8]]});shut++
 }
 return {f,slabs,bars,strips:bars.map(strip),shut}
}
// A wall of loose stones in an opening, with ten places one can see through.
export function filling(o,seed,n=10){
 const r=dice(seed),q=(a,b)=>a+(b-a)*r(),out=[]
 for(let i=0;out.length<n&&i<400;i++){
  const w=q(.012,.034),h=q(.010,.026),u=q(-o.hu+.04,o.hu-.04),v=q(-o.hv+.04,o.hv-.03)
  if(out.every(p=>Math.hypot(p.u-u,p.v-v)>.085))out.push({u,v,w,h})
 }
 return out
}
// Boards of an old door leaf: where each begins and ends, and the light between.
export function leaf(o,seed,boards=5){
 const r=dice(seed),q=(a,b)=>a+(b-a)*r(),cracks=[],W=2*o.hu
 for(let i=1;i<boards;i++)cracks.push({u:-o.hu+W*i/boards+q(-.012,.012),v:q(-.03,.03),w:q(.003,.009),h:2*o.hv*q(.86,.98)})
 cracks.push({u:-o.hu+.006,v:0,w:.010,h:2*o.hv},{u:o.hu-.005,v:0,w:.008,h:2*o.hv},{u:0,v:-o.hv+.009,w:W,h:.018},{u:0,v:o.hv-.005,w:W,h:.009})
 return cracks
}
