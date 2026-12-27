import {BEAM,POLE,TONE,floor,rafters} from '../timber.js'
import {wallHead} from '../site.js'
import {slopes} from '../slabs.js'
import {log,plank} from './wood.js'
import {SKIN} from './stone.js'

const {abs,min,max}=Math
const between=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))

// A saw cut across a log. The old ends keep the local bend, shade and
// transform of their parent beam. Both new end faces are closed.
function lengths(put,a,b,r,o,l,h,cuts){
 let parts=[[l,h]]
 for(const [s,t] of cuts)parts=parts.flatMap(([u,v])=>s>=v||t<=u?[[u,v]]:[[u,min(v,s)],[max(u,t),v]])
 const fraction=u=>(u-l)/(h-l)
 for(const [u,v] of parts)if(v-u>.018){
  const i=fraction(u),j=fraction(v)
  if(i===0&&j===1){log(put,a,b,r,o);continue}
  const shade=o.shade?(p,t)=>o.shade(p,i+(j-i)*t):null
  log(put,between(a,b,i),between(a,b,j),r*(1-i*o.taper),{...o,shade,taper:(j-i)*o.taper/(1-i*o.taper)})
 }
}

export function fittedFloor(put,c,name){
 const room=c.rooms[name],gap=room.gap
 if(!room.level||!gap)return floor(put,c,name)
 // The boards are already scribed to the opening. The joists span the
 // shorter side of the room, perpendicular to the boards.
 const [x,z,X,Z]=room.box,run=X-x>=Z-z?1:0,across=1-run
 const a=gap[run],b=gap[run+2],l=gap[across],h=gap[across+2]
 const y=c.floors[room.level],bottom=y-c.deck,T=c.deck-.033
 const W=.118,head=.111,A=room.box[run]-.12,B=room.box[run+2]+.12
 function fitLog(out,p,q,r,o){
  const at=p[across*2]
  if(at<l-W-r-.014||at>h+W+r+.014)return log(out,p,q,r,o)
  lengths(out,p,q,r,o,A,B,[[a-head+.005,b+head-.005]])
 }
 floor({...put,fitLog},c,name)
 // Trimmers bear in the original wall pockets. The headers land between
 // their inside faces. A short housing lets the old joist ends bear on them.
 const P=run?(s,w,t)=>[w,bottom+t,s]:(s,w,t)=>[s,bottom+t,w]
 const options={n:0,tone:TONE.larch*.79,layer:SKIN.brown,back:SKIN.black,bevel:.004,step:.62}
 for(const u of [l-W,h])plank(put,(s,w,t)=>P(A+s,u+w,t),B-A,W,T,{...options,n:Math.round(257*u)})
 for(const v of [a-head,b])plank(put,(s,w,t)=>P(v+w,l+s,t),h-l,head,T,{...options,n:Math.round(311*v)})
}

export function ridgeSpan(c){
 const kind=c.roof.beams?.find(([i])=>i===1)?.[1]
 if(!kind)return null
 const [a,b,x,z]=c.box,F=c.ridge==='x',start=F?a:b,end=F?x:z
 return [start,kind==='half'?(start+end)/2:end]
}

// The finished oak and its iron dogs are already visible in dwellingFinish.
// Supply a physical core for their span even while the roof is stripped.
export function ridgeCore(put,c,[from,to]){
 const [a,b,x,z]=c.box,F=c.ridge==='x',m=F?(b+z)/2:(a+x)/2
 const y=wallHead(c,F?from:m,F?m:from)-.21
 if(F)put.box(from,y-.0965,m-.086,to,y+.0965,m+.086,TONE.larch)
 else put.box(m-.086,y-.0965,from,m+.086,y+.0965,to,TONE.larch)
}

// The straight repair sits a little lower than the bowed old bearing.
// Scribe a tapered larch slip between the oak and the backs of the poles.
function bearing(put,c,[a,b],axis){
 const f=slopes(c)[0],start=f.at(0,0,0)[axis],peak=f.at(0,f.V,0)
 const y=wallHead(c,peak[0],peak[2])-.21+.0965,mid=peak[2-axis]
 const fall=2*POLE/Math.cos(c.pitch*Math.PI/180)
 const at=(s,w,t)=>{
  const u=a+s,h=max(.003,f.at(u-start,f.V,0)[1]-fall-y+.003)
  const top=y-.002+h*t/.04,z=mid-.074+w
  return axis?[z,top,u]:[u,top,z]
 }
 plank(put,at,b-a,.148,.04,{n:3101,tone:.09,layer:SKIN.brown,bevel:.0016,step:.26})
}

// Both cheeks carry the two new crosspieces. The tops of the old poles
// sit at h=0. The deep part of the frame takes the severed purlin. Four
// shallow weathering strips rise from the pole line to the glazed curb.
function curb(put,{f,rect:[l,a,h,b]}){
 let seed=521+f.side*719
 const stock=(at,length,w,t,trim=false)=>plank(put,at,length,w,t,{
  n:seed++,layer:trim?SKIN.silver:SKIN.brown,back:SKIN.black,
  tone:trim?.118:.081,step:.37,bevel:trim?.002:.0035})
 for(const u of [l-.128,h+.024]){
  stock((s,w,t)=>f.at(u+w,a-.215+s,t-.221),b-a+.43,.104,.218)
 }
 for(const v of [a-.133,b+.029]){
  stock((s,w,t)=>f.at(l-.025+s,v+w,t-.148),h-l+.05,.104,.145)
 }
 for(const u of [l-.054,h+.004]){
  stock((s,w,t)=>f.at(u+w,a-.059+s,t-.015),b-a+.118,.05,.147,true)
 }
 for(const v of [a-.055,b+.005]){
  stock((s,w,t)=>f.at(l-.004+s,v+w,t-.015),h-l+.008,.05,.147,true)
 }
}

export function fittedPoles(put,c,sky){
 const span=ridgeSpan(c),axis=c.ridge==='x'?0:2
 if(!span&&!sky.length&&!c.roof.beams?.length)return rafters(put,c)
 function fitLog(out,a,b,r,o){
  if(r===BEAM){
   if(!span)return log(out,a,b,r,o)
   return lengths(out,a,b,r,o,a[axis],b[axis],[span])
  }
  const pole=r<=POLE,side=o.up[2-axis]>0?1:0
  const gaps=[]
  for(const light of sky)if(light.f.side===side){
   const [l,v,h,w]=light.rect
   if(pole){
    const u=light.project(a,0),t=light.project(b,0)
    if(max(u,t)<l-r-.022||min(u,t)>h+r+.022)continue
    gaps.push([v-.132,w+.132])
   }else{
    const t=light.project(a,1)
    if(t>=v-r-.042&&t<=w+r+.042)gaps.push([l-.127,h+.127])
   }
  }
  if(!pole){
   const repair=c.roof.beams?.find(([i])=>i===side*2)?.[1]
   if(repair){
    const mid=repair==='half'?.5:1,end=between(a,b,mid),base=sky.find(s=>s.f.side===side)
    const u=p=>base?base.project(p,0):p[axis]
    lengths(out,a,end,r,{...o,layer:SKIN.brown,tone:.105,taper:.018},u(a),u(end),gaps)
    if(mid<1)lengths(out,end,b,r,o,u(end),u(b),gaps)
    return
   }
  }
  if(!gaps.length)return log(out,a,b,r,o)
  const light=sky.find(s=>s.f.side===side),j=pole?1:0
  lengths(out,a,b,r,o,light.project(a,j),light.project(b,j),gaps)
 }
 rafters({...put,fitLog},c)
 if(span)bearing(put,c,span,axis)
 for(const light of sky)curb(put,light)
}
