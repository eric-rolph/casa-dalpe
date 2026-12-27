import * as T from 'three'
import {Joinery,tint,black,bright,steel,strap,clip} from './joinery.js'

// The shapes of the doors, shutters, casements and their ironwork.
const {sin,cos,PI,exp,max,min,hypot}=Math
const smooth=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp
export const windows=[
 {key:'west',turn:0,at:[-2.38,0,2.8],sill:1,h:1.5,w:1.25,slot:1,chink:0},
 {key:'east',turn:0,at:[2.38,0,2.8],sill:1,h:1.5,w:1.25,slot:2,chink:1},
 {key:'rear',turn:PI,at:[0,0,-2.8],sill:1.25,h:1.25,w:1.3,slot:3,chink:-1},
 {key:'side',turn:PI/2,at:[4,0,0],sill:1,h:1.5,w:1.26,slot:4,chink:2}
]
export const hatches=[{key:'west',turn:-PI/2,at:[-4,0,0],slot:5},{key:'east',turn:PI/2,at:[4,0,0],slot:6}]
// Place a point of a wall in the cabin.
export const onWall=(w,x,y,z)=>{const c=cos(w.turn),s=sin(w.turn);return [x*c+z*s+w.at[0],y+w.at[1],z*c-x*s+w.at[2]]}
const larch=0x9a6b47,oak=0x8a6543,grey=0x94836f

// ── Door ───────────────────────────────────────────────────────────────
export const door={pin:[-.811,0,2.336],x0:-.776,x1:.8,y0:.172,y1:2.326,wide:2.862,length:1.61,ring:[.63,1.1,2.35],bar:[.47,1.16,2.262]}
export function doorLeaf(A){
 const j=new Joinery(A?31:77),{x0,x1,y0,y1}=door,front=2.343,back=2.309
 // Paint goes where the hand lands, where boots land and where rain stands.
 const weather=k=>(x,y,z)=>{
  if(z<back+.004)return inner(x,y,z)
  const hand=exp(-(((x-.6)/.17)**2+((y-1.13)/.24)**2)),boot=exp(-(((x-.42)/.4)**2+((y-.33)/.13)**2))
  const edge=smooth(x,x1-.075,x1)*(.45+.35*sin(y*9+1)**2),wet=1-smooth(y,y0,y0+.52)
  return [0,clamp(k-.85*hand-.5*boot-.42*edge-.5*wet*wet,.03,1),max(z<front-.001?.5:0,.95*wet**1.6),clamp(.95*hand+.35*edge,0,1)]
 }
 const inner=(x,y)=>{
  const hand=exp(-(((x-.6)/.15)**2+((y-1.16)/.17)**2)),wet=1-smooth(y,y0,y0+.3)
  return [0,0,.5*wet*wet,.9*hand]
 }
 const stain=()=>tint(j.rand()>.45?larch:grey,j.rand(.8,1.12))
 const plank=(poly,o={})=>j.board(poly,back,front,{ease:.0055,color:stain(),look:weather(j.rand(.66,.98)),...o})
 if(A){
  // Level boards below, raking boards above, as the old village doors have.
  const mid=.956,n=5,h=(mid-y0)/n
  for(let i=0;i<n;i++)plank([[x0,y0+h*i+.0012],[x1,y0+h*i+.0012],[x1,y0+h*(i+1)-.0012],[x0,y0+h*(i+1)-.0012]])
  const g=[Math.SQRT1_2,Math.SQRT1_2],a=[-g[1],g[0]],step=.158
  for(let k=-9;k<16;k++){
   let q=[[x0,mid+.0012],[x1,mid+.0012],[x1,y1],[x0,y1]]
   const at=(x0*a[0]+mid*a[1])+k*step
   q=clip(clip(q,a,at+.0012),[-a[0],-a[1]],-(at+step-.0012))
   q=q.filter((p,i)=>hypot(p[0]-q[(i+1)%q.length][0],p[1]-q[(i+1)%q.length][1])>.004)
   if(q.length>2)plank(q,{grain:g,cell:.2})
  }
 }else{
  const n=7,w=(x1-x0)/n
  for(let i=0;i<n;i++){const a=x0+w*i,o=(i*37%5)*.0016;plank([[a+.0012,y0+o],[a+w-.0012,y0+o],[a+w-.0012,y1-o],[a+.0012,y1-o]],{cell:.17})}
 }
 // Ledges and a brace carry the boards from behind. They stop short of the
 // pin so the leaf can fold back against the wall.
 const dusty=(x,y,z)=>inner(x,y,z)
 for(const y of [.4,1.24,2.035])j.rect(-.565,y-.074,x1-.05,y+.074,2.274,back,{ease:.006,color:tint(oak,j.rand(.85,1.05)),look:dusty})
 const brace=(a,b,w)=>{const d=[b[0]-a[0],b[1]-a[1]],l=hypot(...d),n=[-d[1]/l*w,d[0]/l*w];return [[a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]],[b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]]}
 for(const [lo,hi] of [[.474,1.166],[1.314,1.961]])j.board(clip(clip(brace([-.56,lo-.03],[.70,hi+.03],.058),[0,1],lo),[0,-1],-hi),2.277,back,{ease:.005,color:tint(larch,.93),look:dusty,grain:[1.26,hi-lo]})
 // Dust and flour of old wood along the ledge tops.
 for(const y of [.4,1.24,2.035])j.rect(-.55,y+.0745,x1-.06,y+.0755,2.276,back-.001,{ease:.0002,color:[.36,.31,.25],cell:9})
 // Straps, with the barrel round the pin.
 for(const [y,len] of [[.399,.98],[2.035,1.02]]){
  j.board(strap(-.80,-.80+len,y,.062),front,front+.0065,{ease:.002,color:black,look:steel(.12,.55),cell:.3})
  j.rod([[-.811,y-.082,2.336],[-.811,y+.082,2.336]],.0345,{sides:12,look:steel(.35,.5)})
  for(let i=0;i<6;i++){const x=-.70+len*.142*i;j.nail(x,y+(i%2?.011:-.011),front+.0065,.0125);j.nail(x,y,2.2742,.009,{out:-1,look:steel(.05,.9)})}
 }
 const heads=A?[-.62,-.30,.02,.36,.70]:[0,1,2,3,4,5,6].map(i=>x0+(x1-x0)*(i+.5)/7)
 for(const y of [.40,1.24,2.035])for(const x of heads)for(const s of [-1,1])if(y===1.24||x>.28)j.nail(x+s*.03,y+s*.027,front,.0085,{look:steel(.05,.8)})
 // Rosette, keyhole plate, and the guard over the latch inside.
 const [rx,ry]=door.ring
 j.board(Array.from({length:12},(_,i)=>{const a=i*PI/6,r=.047-.007*(i%2);return [rx+r*cos(a),ry+r*sin(a)]}),front,front+.005,{ease:.0018,color:black,look:steel(.45,.3)})
 j.rod([[rx,ry,front],[rx,ry,front+.017]],.0125,{sides:10,look:steel(.7,.1)})
 const kx=.655,ky=.915
 j.board([[kx-.021,ky-.052],[kx,ky-.066],[kx+.021,ky-.052],[kx+.026,ky+.034],[kx+.012,ky+.056],[kx-.012,ky+.056],[kx-.026,ky+.034]],front,front+.0045,{ease:.0016,color:black,look:steel(.42,.35)})
 j.board(Array.from({length:8},(_,i)=>[kx+.0085*cos(i*PI/4),ky+.013+.0085*sin(i*PI/4)]),front+.0045,front+.0049,{ease:.0004,color:[.004,.004,.004],look:()=>[1,0,0,0]})
 j.board([[kx-.0038,ky-.029],[kx+.0038,ky-.029],[kx+.0028,ky+.01],[kx-.0028,ky+.01]],front+.0045,front+.0049,{ease:.0004,color:[.004,.004,.004],look:()=>[1,0,0,0]})
 for(const [x,y] of [[kx,ky+.045],[kx,ky-.053]])j.nail(x,y,front+.0045,.0065)
 // Guide strap that holds the latch bar, and two coat pegs.
 j.rod([[.74,1.105,2.274],[.74,1.107,2.246],[.74,1.215,2.246],[.74,1.217,2.274]],.0055,{sides:6})
 for(const x of [-.28,.12]){
  j.rod([[x,1.735,2.309],[x,1.742,2.252],[x,1.764,2.222]],t=>.0125-.002*t+.005*smooth(t,.8,1),{sides:9,color:tint(oak,1.1),look:()=>[0,0,0,.7]})
 }
 return j.done()
}
// The light under the hand follows the outline of a leaf and its handle, not
// every joint between its boards.
const frame=(j,x0,y0,x1,y1,a,b,t)=>{for(const q of [[x0,y0,x0+t,y1],[x1-t,y0,x1,y1],[x0,y0,x1,y0+t],[x0,y1-t,x1,y1]])j.rect(...q,a,b,{ease:.005,cell:9})}
export function doorEdge(){
 const j=new Joinery(1),{x0,x1,y0,y1}=door,[x,y,z]=door.ring,R=.05
 frame(j,x0,y0,x1,y1,2.309,2.344,.024)
 j.rod(Array.from({length:18},(_,i)=>{const a=i*PI/9+PI/2;return [x+R*cos(a),y-R+R*sin(a)+.004,z+.011+.006*(1-sin(a))]}),.0066,{sides:7,closed:true})
 j.rect(door.bar[0]-.03,door.bar[1]-.013,door.bar[0]+.4,door.bar[1]+.013,2.25,2.257,{ease:.002,cell:9})
 return j.done()
}
export function shutterEdge(w,s){
 const j=new Joinery(1,w.turn,w.at),y0=shutterFoot(w),y1=w.sill+w.h-.08,a=s*.008,b=s*(w.w/2-.012),py=y0+.52
 frame(j,min(a,b),y0,max(a,b),y1,.082,.1175,.018)
 j.rod([[s*.075,py-.05,.083],[s*.075,py-.05,.058],[s*.075,py-.036,.05],[s*.075,py+.036,.05],[s*.075,py+.05,.058],[s*.075,py+.05,.083]],.0056,{sides:7})
 return j.done()
}
// Pegs in the shut position, for coats and lanterns.
export const coatPegs=[[-.28,1.762,2.226],[.12,1.762,2.226]]
export function latchRing(){
 const j=new Joinery(5),[x,y,z]=door.ring,R=.05
 j.rod(Array.from({length:18},(_,i)=>{const a=i*PI/9+PI/2;return [x+R*cos(a),y-R+R*sin(a)+.004,z+.011+.006*(1-sin(a))]}),i=>.0062,{sides:8,closed:true,look:(px,py)=>[1,0,.1,clamp(.95-(py-y+.1)*6,.25,1)]})
 return j.done()
}
export function latchBar(){
 const j=new Joinery(6),[x,y,z]=door.bar
 j.board([[x-.03,y-.013],[x+.40,y-.0115],[x+.40,y+.0115],[x-.03,y+.013]],z-.0045,z+.0045,{ease:.0016,look:(a)=>[1,0,.1,a>.74?.9:.45],color:black})
 j.rod([[x,y,z-.012],[x,y,z+.012]],.011,{sides:8,look:steel(.6)})
 // Thumb lift, polished bright.
 j.rod([[x+.165,y,z],[x+.165,y+.004,z-.03],[x+.165,y+.014,z-.052],[x+.165,y+.006,z-.066]],.0062,{sides:8,look:steel(1,0)})
 return j.done()
}

// ── Shutters ───────────────────────────────────────────────────────────
export const shutterPin=(w,s)=>[s*(w.w/2+.003),0,.1]
export const shutterFoot=w=>w.sill+(w.turn?.112:.165)
export function shutterLeaf(w,s,A){
 const j=new Joinery(100+w.slot*9+s*3+(A?40:0),w.turn,w.at),H=w.w/2+.003,y0=shutterFoot(w),y1=w.sill+w.h-.08
 const inner=.006,outer=H-.013,pitch=(outer-inner)/5,X=a=>s*a,stain=A?0x936747:0x8b7a63
 const poly=p=>s>0?p:p.map(([a,b])=>[a,b]).reverse()
 const face=k=>(x,y,z)=>{
  const a=Math.abs(x),low=1-smooth(y,y0,y0+.3),hand=exp(-(((a-inner-.07)/.075)**2+((y-(y0+.52))/.17)**2))
  // The outer face shelters against the wall all summer and keeps its paint.
  const out=z>.1
  return [0,A?0:clamp((out?k+.12:k-.18)-.5*low*low-.7*hand,.04,1),max(z>.0835&&z<.1165?.42:0,(out?.55:.8)*low**1.5),.85*hand]
 }
 for(let i=0;i<5;i++){
  const a=inner+pitch*i+.002,b=inner+pitch*(i+1)-.002,o=j.rand(-.004,.004),k=j.rand(.5,.92)
  j.board(poly([[X(a),y0+o],[X(b),y0+o],[X(b),y1+o*.7],[X(a),y1+o*.7]]),.083,.117,{ease:.0045,color:tint(stain,j.rand(.74,1.16)),look:face(k),cell:.21})
 }
 const rails=[y0+.18,y1-.165],lath=face(.7)
 for(const y of rails)j.board(poly([[X(.032),y-.043],[X(outer-.028),y-.043],[X(outer-.028),y+.043],[X(.032),y+.043]]),.0565,.083,{ease:.005,color:tint(stain,.84),look:lath})
 // The brace props the free side from the hinge side below.
 const a=[X(outer-.075),rails[0]+.02],b=[X(.085),rails[1]-.02],d=[b[0]-a[0],b[1]-a[1]],l=hypot(...d),n=[-d[1]/l*.033,d[0]/l*.033]
 let q=[[a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]],[b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]]
 q=clip(clip(q,[0,1],rails[0]+.044),[0,-1],-(rails[1]-.044))
 j.board(q,.0595,.083,{ease:.004,color:tint(stain,.9),look:lath,grain:d})
 for(const y of rails){
  const p=strap(X(H-.004),X(H-.40),y,.036)
  j.board(p,.0505,.0565,{ease:.0018,color:black,look:steel(.08,.7),cell:.3})
  j.board([[X(H)-.0125,y-.018],[X(H)+.0125,y-.018],[X(H)+.0125,y+.018],[X(H)-.0125,y+.018]],.0505,.098,{ease:.002,color:black,look:steel(.1,.7)})
  j.rod([[X(H),y-.052,.1],[X(H),y+.052,.1]],.0165,{sides:10,look:steel(.3,.6)})
  for(let i=0;i<3;i++){const x=X(H-.075-.115*i);j.nail(x,y+(i%2?.007:-.007),.0505,.0095,{out:-1});j.nail(x,y,.117,.0075,{look:steel(.05,.8)})}
  for(let i=0;i<2;i++)j.nail(X(.09+.12*i),y,.0565,.008,{out:-1,look:steel(.05,.8)})
 }
 // A pull of bent rod, bright from use, and the eye the wall dog leans on.
 const px=X(.075),py=y0+.52
 j.rod([[px,py-.05,.083],[px,py-.05,.058],[px,py-.036,.05],[px,py+.036,.05],[px,py+.05,.058],[px,py+.05,.083]],.0052,{sides:7,look:steel(.75,.1)})
 return j.done()
}
// The S-shaped dog turns on a spike in the wall and holds a leaf folded back.
export const dogOrigin=[0,1.3,3.6]
export function dogShape(){
 // Drawn as if out on the wall, so the surface shader lets it weather.
 const j=new Joinery(12,0,dogOrigin)
 j.rod(Array.from({length:15},(_,i)=>{const t=i/7-1,k=Math.abs(t);return [.021*sin(t*PI)*(k>.5?1.35:1),t*.078,0]}),t=>.0048+.0052*sin(PI*t)+.002*(Math.abs(t-.5)>.42?1:0),{sides:7,look:(x,y)=>[1,0,.5,Math.abs(y)>.05?.55:.12]})
 j.rod([[0,0,-.055],[0,0,.016]],.0065,{sides:7})
 j.nail(0,0,.012,.013)
 return j.done()
}
export const dogAt=(w,s)=>[s*(w.w/2+.003+.47),shutterFoot(w)-.012,.133]

// ── Casements ──────────────────────────────────────────────────────────
export const sashPin=(w,s)=>[s*((w.w-.25)/2-.0015),0,-.236]
export function sash(w,s,A){
 const j=new Joinery(300+w.slot*7+s+(A?0:50),w.turn,w.at),half=(w.w-.25)/2,y0=w.sill+.1,y1=w.sill+w.h-.159
 const poly=p=>s>0?p:p.map(([x,y])=>[-x,y]).reverse()
 const c=()=>tint(A?0x8a5f41:0x7d684f,j.rand(.9,1.1)),z0=-.234,z1=-.194
 const look=(x,y,z)=>{const a=Math.abs(x),low=1-smooth(y,y0,y0+.16),hand=z<-.22?exp(-(((a-.02)/.04)**2+((y-(y0+.55))/.13)**2)):0;return [0,0,(z>-.21?.9:.45)*low*low,.9*hand]}
 const bar=(a,b,c0,d,o={})=>j.board(poly([[a,b],[c0,b],[c0,d],[a,d]]),z0,z1,{ease:.0045,color:c(),look,cell:.24,...o})
 const e=half-.003,m=.0025
 bar(m,y0,m+.044,y1);bar(e-.046,y0,e,y1)
 bar(m+.044,y0,e-.046,y0+.058);bar(m+.044,y1-.047,e-.046,y1)
 for(const k of [1,2]){const y=y0+(y1-y0)*k/3;j.board(poly([[m+.044,y-.0125],[e-.046,y-.0125],[e-.046,y+.0125],[m+.044,y+.0125]]),-.226,-.2,{ease:.005,color:c(),look,cell:.4})}
 // Weather bead outside throws rain past the sill.
 j.board(poly([[m+.004,y0+.016],[e-.004,y0+.016],[e-.004,y0+.034],[m+.004,y0+.034]]),z1,z1+.016,{ease:.006,color:tint(oak,.8),look:()=>[0,0,.7,0],cell:.3})
 if(s>0){
  // The right leaf shuts over the left and carries the latch.
  j.board([[-.013,y0+.004],[m+.013,y0+.004],[m+.013,y1-.004],[-.013,y1-.004]],z1,z1+.009,{ease:.003,color:c(),look,cell:.24})
  j.board([[-.011,y0+.45],[.011+m,y0+.45],[.011+m,y0+.66],[-.011,y0+.66]].map(([x,y])=>[x+.021,y]),z0-.0035,z0,{ease:.001,color:black,look:steel(.35,.2)})
 }
 for(const y of [y0+.17,y1-.17]){
  j.rod([[s*(half-.0045),y-.034,-.236],[s*(half-.0045),y+.034,-.236]],.0062,{sides:8,look:steel(.35,.3)})
  j.board(poly([[e-.036,y-.024],[e-.002,y-.024],[e-.002,y+.024],[e-.036,y+.024]]),z0-.002,z0,{ease:.0006,color:black,look:steel(.2,.5)})
 }
 return j.done()
}
export function pane(w,s){
 const j=new Joinery(9,w.turn,w.at),half=(w.w-.25)/2,x0=.03,x1=half-.03,y0=w.sill+.14,y1=w.sill+w.h-.195
 const p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
 j.board(s>0?p:p.map(([x,y])=>[-x,y]).reverse(),-.2165,-.2095,{ease:.0005,color:tint(0x708995),cell:9})
 const g=j.done();g.deleteAttribute('finish');return g
}
export function latchButton(){
 // A turned iron knob on a swinging tongue.
 const j=new Joinery(4)
 j.board([[-.009,-.052],[.009,-.052],[.0075,.012],[-.0075,.012]],-.0045,0,{ease:.0014,color:black,look:steel(.5,.2)})
 j.rod([[0,0,0],[0,0,-.018],[0,0,-.03],[0,0,-.036]],t=>[.0055,.0055,.013,.007][Math.round(t*3)],{sides:10,look:steel(.95,0),color:bright})
 return j.done()
}
export const buttonAt=w=>[.0225,w.sill+.1+.575,-.2375]

// ── What stays on the wall ─────────────────────────────────────────────
export function fixtures(A){
 const j=new Joinery(A?41:87)
 // A worn oak strip under the door, hollowed where people step.
 const tread=x=>exp(-((x/.36)**2))
 for(let i=0;i<8;i++){
  const a=-.754+i*.1885,b=a+.1885,y=x=>.149-.011*tread(x)
  const P=[[a,.1],[b,.1],[b,y(b)],[a,y(a)]]
  j.board(P,2.262,2.353,{ease:.0035,color:tint(oak,.86),look:(x,v,z)=>[0,0,.7*smooth(z,2.3,2.353)*(1-.6*tread(x)),v>.13?.95*tread(x)+.1:0],grain:[1,0],cell:.2})
 }
 // Keeper for the latch bar on the jamb.
 j.board([[.822,1.095],[.846,1.095],[.846,1.235],[.822,1.235]],2.338,2.346,{ease:.0015,color:black,look:steel(.2,.4)})
 j.rod([[.834,1.114,2.342],[.834,1.122,2.262],[.834,1.142,2.247],[.834,1.176,2.25]],.0062,{sides:7,look:steel(.8,.1)})
 for(const w of windows){
  j.to(w.turn,w.at)
  for(const s of [-1,1]){
   const [px]=shutterPin(w,s),y0=shutterFoot(w),y1=w.sill+w.h-.08
   for(const y of [y0+.18,y1-.165]){
    j.rod([[px,y-.078,.1],[px,y+.068,.1]],.0098,{sides:8,look:steel(.4,.6)})
    j.rod([[px,y-.066,.1],[px-s*.012,y-.07,.075],[px-s*.026,y-.07,.0]],.0085,{sides:7,look:steel(.05,.9)})
   }
   const [dx,dy]=dogAt(w,s)
   j.rod([[dx,dy,.02],[dx,dy,.128]],.0078,{sides:7,look:steel(.05,.9)})
  }
  // Needles and grit that the draught has sorted into the corners of the sill.
  for(let i=0;i<13;i++){
   const s=i%2?1:-1,x=s*(w.w/2-.15-Math.abs(j.rand(-.09,.09))),z=j.rand(-.29,-.49),a=j.rand(0,PI),l=j.rand(.008,.017),y=w.sill+.0985
   j.rod([[x-l*cos(a),y,z-l*sin(a)],[x+l*cos(a),y+.0012,z+l*sin(a)]],.0007,{sides:3,color:tint([0x8c5a2b,0x6d4a2c,0xa77b3e][i%3]),look:()=>[0,0,0,0],caps:false})
  }
  if(A){
   // Curtain rod on two forged brackets, held by the lintel.
   const y=w.sill+w.h-.072,z=-.552,e=w.w/2+.175
   j.rod([[-e,y,z],[e,y,z]],.0075,{sides:9,look:steel(.75,.1)})
   for(const s of [-1,1]){
    j.rod([[s*e,y,z],[s*(e+.012),y,z],[s*(e+.03),y,z],[s*(e+.036),y,z]],t=>[.008,.013,.012,.005][Math.round(t*3)],{sides:9})
    j.rod([[s*(e-.045),y+.03,-.506],[s*(e-.045),y+.012,-.53],[s*(e-.045),y-.012,z-.006],[s*(e-.045),y-.002,z-.012]],.0055,{sides:7})
    j.board([[s*(e-.045)-.011,y-.005],[s*(e-.045)+.011,y-.005],[s*(e-.045)+.011,y+.06],[s*(e-.045)-.011,y+.06]],-.512,-.506,{ease:.0015,color:black,look:steel(.1,.4)})
    // The peg that keeps a tied curtain back.
    j.rod([[s*(w.w/2+.13),w.sill+.47,-.44],[s*(w.w/2+.13),w.sill+.475,-.535],[s*(w.w/2+.13),w.sill+.5,-.552]],t=>.0062+.004*smooth(t,.8,1),{sides:8,color:tint(oak,1.1),look:()=>[0,0,0,.6]})
   }
  }else{
   // Brackets for the blind roller, and the cleat its cord is wound on.
   const y=w.sill+w.h-.07,e=w.w/2+.075
   for(const s of [-1,1]){
    j.board([[s*e-.004,y-.045],[s*e+.004,y-.045],[s*e+.004,y+.045],[s*e-.004,y+.045]],-.615,-.506,{ease:.0015,color:black,look:steel(.15,.4)})
   }
   const x=w.w/2+.19,cy=w.sill+.42
   j.rod([[x,cy-.045,-.505],[x,cy-.03,-.49],[x,cy+.03,-.49],[x,cy+.045,-.505]],.0062,{sides:7,look:steel(.5,.1)})
   j.rod([[x,cy,-.44],[x,cy,-.49]],.0075,{sides:7})
  }
 }
 // Frames and pulleys of the loft hatches.
 for(const h of hatches){
  j.to(h.turn,h.at)
  for(const y of [4.02,4.48])j.rod([[.352,y-.045,-.4],[.352,y+.045,-.4]],.0085,{sides:7})
  // An eye on a long bracket leads the cord out over the room.
  const [ex,ey,ez]=hatchEye
  j.rod([[ex,ey+.05,-.43],[ex,ey+.045,-.62],[ex,ey+.03,ez+.05],[ex,ey+.017,ez]],.0065,{sides:7})
  j.rod(Array.from({length:12},(_,i)=>[ex+.016*cos(i*PI/6),ey+.016*sin(i*PI/6),ez]),.004,{closed:true,sides:6,look:steel(.7)})
 }
 return j.to(0,[0,0,0]).done()
}
export const hatchEye=[.95,4.42,-.86]
export const hatchPin=[.352,0,-.4]
export function hatchFlap(k){
 const j=new Joinery(500+k,hatches[k].turn,hatches[k].at),w=.665/3
 for(let i=0;i<3;i++)j.rect(-.333+w*i+.001,3.805,-.333+w*(i+1)-.001,4.695,-.414,-.386,{ease:.004,color:tint(grey,j.rand(.7,1)),look:(x,y,z)=>[0,0,z>-.4?.5:.1,0]})
 for(const y of [4.02,4.48]){
  j.rect(-.31,y-.04,.31,y+.04,-.436,-.414,{ease:.004,color:tint(oak,.85)})
  j.board(strap(.34,-.04,y,.034),-.4415,-.436,{ease:.0015,color:black,look:steel(.1,.6)})
  j.rod([[.352,y-.04,-.4],[.352,y+.04,-.4]],.0135,{sides:9,look:steel(.3,.4)})
 }
 // The staple the cord is tied to.
 j.rod([[-.3,4.28,-.43],[-.3,4.283,-.452],[-.3,4.317,-.452],[-.3,4.32,-.43]],.004,{sides:6})
 return j.done()
}
