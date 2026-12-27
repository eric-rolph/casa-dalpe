import {found} from './foundState.js'
import {HUE,SKIN} from './day/stone.js'

// The stone roofs, slab by slab. Every slab has a number, an outline of nine
// corners, a thickness and a weight, and it lies on the poles and on the ones
// below it as far as its own shape lets it. The light that comes through a
// roof is what the slabs leave open. None of it is painted on.
const {abs,ceil,cos,floor,max,min,PI,round,sin,tan}=Math,RAD=PI/180
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const STONE=2750
// They sink into poles and wall heads by a finger's breadth, or a line of sky
// would show under every one of them.
const SUNK=.012
// A spot of daylight is never larger than the palm of a hand, in square
// metres. Only under the torn cloth lie real holes, one slab each.
export const SPOT=.006,HOLES=3

// ── The two slopes ───────────────────────────────────────────────────
// u runs along the ridge, v from the eave up to it, and h stands on the slope.
// At h = 0 are the backs of the poles and the heads of the walls.
// Between two walls that carry it an old ridge hangs, on five metres by three
// fingers. The poles go down with it, from nothing at the eave.
function sag(c,at){
 const along=c.ridge==='x',[a,b,p,q]=c.box,w=c.wall,ends=[(along?a:b)+w,...c.cross?c.cross.z:[],(along?p:q)-w]
 for(let i=0;i<ends.length;i+=2)if(at>ends[i]&&at<ends[i+1]){const l=ends[i+1]-ends[i];return .012*l*sin((at-ends[i])/l*PI)**2}
 return 0
}
export function slopes(c){
 const [a,b,p,q]=c.box,t=tan(c.pitch*RAD),co=cos(c.pitch*RAD),si=sin(c.pitch*RAD),along=c.ridge==='x',o=c.over,V=((along?q-b:p-a)/2+o.side)/co
 // Large slabs stick out half a hand beyond the last pole, small ones end there.
 const lip=max(0,(c.roof.skin.course[0]-.2)/2),[from,to]=along?[a-o.gable,p+o.gable]:[b-o.valley-lip,q+o.hill]
 return [0,1].map(side=>{
  const s=side?-1:1,edge=(side?along?q:p:along?b:a)-s*o.side,y=c.eave-o.side*t
  return {side,V,len:to-from,
   at(u,v,h,out=[0,0,0]){const w=edge+s*(v*co-h*si);out[0]=along?from+u:w;out[1]=y+v*si+h*co-sag(c,from+u)*v/V;out[2]=along?w:from+u;return out},
   // The other way round, for a point of the plan.
   uv:(x,z)=>along?[x-from,s*(z-edge)/co]:[z-from,s*(x-edge)/co]}
 })
}

// ── What is bare ─────────────────────────────────────────────────────
// A slope as a sheet of small squares, a centimetre wide, which count how many
// slabs lie on them.
const FINE=100
function sheet(f){
 // It ends where the last slab ends. A line more, and every hole under the ridge
 // would be open to the gable.
 const w=ceil(f.len*FINE),h=round((f.V-.004)*FINE),n=new Uint8Array(w*h),seen=new Int32Array(w*h);let turn=0
 function put(s,add=1){
  let lo=Infinity,hi=-Infinity;for(const p of s.pts){lo=min(lo,p[1]);hi=max(hi,p[1])}
  for(let j=max(0,ceil(lo*FINE-.5)),e=min(h-1,floor(hi*FINE-.5));j<=e;j++){
   const y=(j+.5)/FINE;let l=Infinity,r=-Infinity
   for(let i=0,k=s.pts.length-1;i<s.pts.length;k=i++){const [x0,y0]=s.pts[k],[x1,y1]=s.pts[i];if(y0>y!==y1>y){const x=x0+(x1-x0)*(y-y0)/(y1-y0);l=min(l,x);r=max(r,x)}}
   for(let i=max(0,ceil(l*FINE-.5)),e=min(w-1,floor(r*FINE-.5));i<=e;i++)n[j*w+i]+=add
  }
 }
 // The bare spots, largest first. What is open to the side of a gable is none.
 function spots(u0=0,u1=f.len,v0=0,v1=f.V){
  const out=[],i0=max(0,floor(u0*FINE)),i1=min(w-1,ceil(u1*FINE)),j0=max(0,floor(v0*FINE)),j1=min(h-1,ceil(v1*FINE));turn++
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const k=j*w+i;if(n[k]||seen[k]===turn)continue
   const row=[k];seen[k]=turn;let size=0,rim=false,su=0,sv=0,top=0,low=h
   while(row.length){
    const c=row.pop(),x=c%w,y=c/w|0;size++;su+=x;sv+=y;top=max(top,y);low=min(low,y)
    if(!x||x===w-1)rim=true
    for(const d of [x<w-1&&1,x&&-1,y<h-1&&w,y&&-w])if(d&&!n[c+d]&&seen[c+d]!==turn){seen[c+d]=turn;row.push(c+d)}
   }
   if(!rim)out.push({side:f.side,area:size/FINE/FINE,u:(su/size+.5)/FINE,v:(sv/size+.5)/FINE,low:low/FINE,top:(top+1)/FINE})
  }
  return out.sort((a,b)=>b.area-a.area)
 }
 return {put,spots}
}

// ── Laying ───────────────────────────────────────────────────────────
// The same dice give the same roof on every machine, and the same numbers:
// from the eave to the ridge, first the slope at the valley or the passage. A
// roof is always laid from the found state, whatever was lifted off it since.
const laid=new Map()
export function lay(home){
 if(laid.has(home))return laid.get(home)
 const c=found[home],{seed,course,wide,gone:share}=c.roof.skin,big=course[0]>=.3,lap=big?2.25:2,thick=big?[.035,.065]:[.022,.045],sides=slopes(c),all=[];let lost=0
 for(const f of sides){
  const r=dice(seed*31+f.side),q=(a,b)=>a+(b-a)*r();let v=-.06,row=0
  while(v<f.V-.05){
   const e=min(q(...course),f.V-v),last=v+e>=f.V-.05;let u=-q(0,.2)
   while(u<f.len){
    let w=q(...wide);if(f.len-u-w<.2)w=f.len-u
    let L=e*lap*q(.92,1.12);const gap=q(.003,.02),skew=abs(q(-.025,.025)),at=v+q(-.03,.03)
    // The last row runs up to the ridge, on one side over it, and keeps the rain
    // out. The rows below end earlier, or the ridge would stand half a metre high.
    // However little is left for it, it reaches down over them.
    const top=f.V+(last?f.side?-.004:.11:-.2-.017*(row%3)),lo=last?min(at,f.V-.31):at;if(last)L=max(L,top-lo)
    const nick=()=>q(.02,.13)*min(w,L),a=u+gap/2,b=u+w-gap/2,[i,j,k,l]=[nick(),nick(),nick(),nick()],hi=min(lo+L,top),up=y=>min(y,top)
    const pts=[[a+i,lo],[(a+b)/2,lo-q(0,.015)],[b-j,lo],[b,lo+j*.8],[b-skew,up(lo+L-k)],[b-max(k,skew+.004),hi],[a+max(l,skew+.004),hi],[a+skew,up(lo+L-l)],[a,lo+i*.8]]
    // The dice also say how many have slipped off in all the years. Which ones
    // they were is settled below.
    let t=(thick[0]+thick[1])/2;if(r()<share)lost++;else t=q(...thick)
    all.push({side:f.side,row,last,a,b,lo,hi,pts,t});u+=w
   }
   v+=e;row++
  }
 }
 const sheets=sides.map(sheet);for(const s of all)sheets[s.side].put(s)
 // Where the rows leave more than a palm open, the slab above reaches down. If
 // two joints stand in one line, the upper one was laid a hand further along.
 for(const f of sides)for(let i=0;i<60;i++){
  const m=sheets[f.side],o=m.spots()[0];if(!o||o.area<=SPOT)break
  const near=all.filter(s=>s.side===f.side&&s.hi>o.low&&s.lo<o.top+.1).sort((a,b)=>b.row-a.row),joint=row=>near.find(s=>s.row===row&&abs(s.a-o.u)<.05),right=near.find(s=>s.row&&joint(s.row)===s&&joint(s.row-1)),left=right&&near.find(s=>s.row===right.row&&abs(s.b-right.a)<.03)
  if(left){
   const d=.06;for(const [s,at] of [[left,[2,3,4,5]],[right,[0,6,7,8]]]){m.put(s,-1);for(const k of at)s.pts[k][0]+=d}
   left.b+=d;right.a+=d;m.put(left);m.put(right);continue
  }
  const s=near.filter(s=>s.a<o.u&&s.b>o.u&&s.lo>o.v).at(-1)
  if(!s){
   // Under the ridge nothing lies above. There the two stones are pushed together.
   const r=joint(max(...near.map(s=>s.row))),l=r&&near.find(s=>s.row===r.row&&s.b<=r.a&&r.a-s.b<.03);if(!l)break
   const d=r.a-l.b-.003;if(d<.001)break;m.put(l,-1);for(const k of [2,3,4,5])l.pts[k][0]+=d;l.b+=d;m.put(l);continue
  }
  const d=min(.1,s.lo-o.low+.01);m.put(s,-1);for(const k of [0,1,2,3,8])s.pts[k][1]-=d;s.lo-=d;m.put(s)
 }
 // A slab may be missing where the others still close the roof. Three are
 // missing where they do not, and that is why somebody spread a cloth there.
 const r=dice(seed*97),holes=[],away=new Set(),torn=c.roof.cloth,order=all.map(s=>[r(),s]).sort((a,b)=>a[0]-b[0]).map(o=>o[1])
 const without=(s,ok)=>{
  const m=sheets[s.side];m.put(s,-1);const o=m.spots(s.a-.02,s.b+.02,s.lo-.04,s.hi+.02)
  if(ok(...o)){away.add(s);return o[0]}
  m.put(s)
 }
 if(torn){
  const f=sides[1],[u0,v0]=f.uv(torn[0],torn[3]),[u1,v1]=f.uv(torn[2],torn[1]),w=c.wall+c.over.gable
  for(const s of order){
   if(holes.length===HOLES)break
   const u=(s.a+s.b)/2,v=(s.lo+s.hi)/2;if(s.side!==1||u<max(u0,w)+.35||u>u1-.35||v<max(v0,c.over.side+c.wall)+.35||v>v1-.4||holes.some(h=>abs(h.u-u)<.55))continue
   const o=without(s,(o,next)=>o?.area>.012&&o.area<.075&&!(next?.area>SPOT));if(o)holes.push(o)
  }
 }
 for(const s of order){if(away.size===lost)break;if(!away.has(s))without(s,o=>!o||o.area<=SPOT)}
 const slabs=all.filter(s=>!away.has(s)).map((s,n)=>({n,...s}))
 for(const s of slabs){
  let area=0;for(let i=0,k=8;i<9;k=i++)area+=(s.pts[k][0]*s.pts[i][1]-s.pts[i][0]*s.pts[k][1])/2
  s.kg=area*s.t*STONE
 }
 settle(slabs,sides)
 const out={sides,slabs,holes,spots:sheets.flatMap(m=>m.spots())};laid.set(home,out)
 return out
}
// Lets every slab down on the poles and on those below it. Its upper end finds
// the poles first, its lower end the backs of the rows before.
function settle(slabs,sides){
 const back=(s,v)=>s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo)+s.t
 let ridge=0
 for(const side of [1,0]){
  const rows=[];for(const s of slabs)if(s.side===side)(rows[s.row]??=[]).push(s)
  for(const [i,row] of rows.entries())for(const s of row){
   const on=[]
   for(const o of [...rows[i-1]||[],...rows[i-2]||[],...rows[i-3]||[]]){
    if(o.a>s.b-.003||o.b<s.a+.003||o.hi<=s.lo)continue
    for(const v of [max(s.lo,o.lo),min(s.hi,o.hi)])on.push([v,back(o,v)])
   }
   // What stands over the ridge lies on the last row of the other side.
   const V=sides[side].V;if(s.hi>V)on.push([V,ridge])
   // Of all the ways to lie there without cutting into another it takes one
   // that is flat and keeps its head low, as a hand would push it.
   const end=max(0,...on.filter(([v])=>v>s.hi-.02).map(o=>o[1])),rest=on.filter(([v])=>v<=s.hi-.02).map(([v,h])=>[(v-s.lo)/(s.hi-s.lo),h]);let best=9
   for(let i=0;i<45;i++){
    const head=end+i*.01,foot=max(0,...rest.map(([k,h])=>(h-head*k)/(1-k)));const k=foot+2.5*head;if(k<best){best=k;s.head=head;s.foot=foot}
   }
   if(side&&s.hi>V-.02)ridge=max(ridge,s.head+s.t)
  }
 }
}
const inside=(pts,u,v)=>{let k=false;for(let i=0,j=8;i<9;j=i++){const [x0,y0]=pts[j],[x1,y1]=pts[i];if(y0>v!==y1>v&&u<x0+(x1-x0)*(v-y0)/(y1-y0))k=!k}return k}
// Between a gable and the slabs that rise in steps over it lies a row of
// smaller stones. They fill what is open there, up to a finger or two.
export function bed(put,c,home,tone){
 const {sides,slabs}=lay(home),r=dice(c.roof.skin.seed*71),x=c.ridge==='x',[a,b,p,q]=c.box,w=c.wall,ends=[...x?[[a,a+w],[p-w,p]]:[[b,b+w],[q-w,q]],...c.cross?[c.cross.z]:[]]
 put.skin(SKIN.edge,[0,1,0],[.4,.1],SKIN.face)
 for(const f of sides){
  const from=f.at(0,0,0)[x?0:2],mine=slabs.filter(s=>s.side===f.side),low=(u,v)=>{let h=.3;for(const s of mine)if(u>s.a&&u<s.b&&v>s.lo&&v<s.hi&&inside(s.pts,u,v))h=min(h,s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo)-SUNK);return h}
  for(const [e,g] of ends){
   const u0=e-from,u1=g-from;let v=c.over.side/cos(c.pitch*RAD)
   while(v<f.V-.02){
    const n=min(f.V-.004,v+.13+.12*r()),cut=u0+.03+(u1-u0-.06)*(.35+.3*r())
    for(const [s,t] of [[u0+.02,cut],[cut+.004,u1-.02]]){
     let h=.3;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)h=min(h,low(s+(t-s)*i/4,v+(n-v)*j/4))
     // Where a slab lies on the wall itself there is no room for a stone.
     if(h>.016){const y=min(h,.17)-.003,at=[[s,v+.003],[t,v+.003],[t,n-.003],[s,n-.003]];put.body([...at.map(([u,v])=>f.at(u,v,-.03)),...at.map(([u,v])=>f.at(u,v,y))],tone*(.85+.3*r()))}
    }
    v=n
   }
  }
  // The same along the ridge, under the row that stands over it.
  if(!f.side)for(let u=.03;u<f.len-.1;){
   const n=min(f.len-.03,u+.2+.16*r()),v0=f.V-.085,v1=f.V-.014;let h=.3;for(let i=0;i<=6;i++)for(const v of [v0,(v0+v1)/2,v1])h=min(h,low(u+(n-u)*i/6,v))
   if(h>.02)put.body([-.025,h-.003].flatMap(y=>[[u+.003,v0],[n-.003,v0],[n-.003,v1],[u+.003,v1]].map(([u,v])=>f.at(u,v,y))),tone*(.85+.3*r()));u=n
  }
 }
}
// The numbers that lie on the roof of a plan. A few lifted off are `off`, a
// new roof has come as far as `on`, and a window in the slope has none.
export function there(plan,home){
 const c=plan[home],r=c.roof,{slabs,sides}=lay(home),span=t=>t?t.split('-').map(Number):null,off=span(r.off),on=span(r.on)
 if(r.state==='gone')return []
 const panes=Object.values(c.open).filter(o=>Array.isArray(o.at)&&o.leaf!=='shut').map(o=>{const f=sides.map(f=>f.uv(...o.at)),side=f[0][1]<=sides[0].V?0:1;return {side,u:f[side][0],v:f[side][1],size:o.size}})
 return slabs.filter(s=>!(off&&s.n>=off[0]&&s.n<=off[1])&&!(on&&(s.n<on[0]||s.n>on[1]))&&!panes.some(o=>o.side===s.side&&abs((s.a+s.b)/2-o.u)<o.size[0]/2&&abs((s.lo+s.hi)/2-o.v)<o.size[1]/2))
}
// One slab as a closed plate. Its outline is broken between the nine corners,
// its edge is split, and what the sun and two hundred wet winters have left on
// it grows there: crusts where it is dry and open, moss along the joints and
// towards the valley, where the sun does not come. From below it is black with
// smoke. The first corner of the first triangle is one of its own on the back.
const OUT=18
export function plate(put,f,s,tone){
 const r=dice(s.n*7919+f.side*31+13),q=(a,b)=>a+(b-a)*r(),h=v=>s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo)-SUNK,x=f.at(1,0,0)[0]!==f.at(0,0,0)[0],turn=f.side!==(x?1:0),t=s.t,fine=min(1,min(s.b-s.a,s.hi-s.lo)/.55)
 const mu=(s.a+s.b)/2,mv=(s.lo+s.hi)/2,rim=[];for(let i=0;i<9;i++){const p=s.pts[i],n=s.pts[(i+1)%9];rim.push(p,[(p[0]+n[0])/2+(mu-(p[0]+n[0])/2)*q(0,.02),(p[1]+n[1])/2+(mv-(p[1]+n[1])/2)*q(0,.02)])}
 const ring=(lift,by)=>rim.map(([u,v])=>{const d=Math.hypot(mu-u,mv-v)||1,k=by()*fine/d;const U=u+(mu-u)*k,V=v+(mv-v)*k;return f.at(U,V,h(V)+lift())})
 const low=ring(()=>0,()=>q(.001,.01)),mid=ring(()=>t*q(.35,.7),()=>0),top=ring(()=>t*q(.96,1.04),()=>q(.002,.013)),off=q(-.05,.05),c=f.at(mu+q(-.05,.05),mv+off,h(mv+off)+t+q(-.003,.004))
 const tri=turn?(a,b,c,k)=>put.tri(a,c,b,k):put.tri
 // How the weather came to it.
 const [cx,,cz]=c,north=max(0,min(1,(x?f.side?.12:.8:.35)+(-1.5-cz)*.07)),moss=r()<.2+.55*north?q(.25,.5+.45*north):0,crust=q(.3,.78),grey=tone*q(.72,1.05),at=[q(0,9),q(0,9)],bed=r()<.5?[x?1:0,.2,x?0:1]:[x?0:1,.35,x?1:0]
 const hue=k=>HUE[1].map((v,i)=>v*k*[.97,1,1.02][i])
 const near=p=>{const [u,v]=f.uv(p[0],p[2]);return max(0,1-min(abs(u-s.a),abs(u-s.b),abs(v-s.lo)*1.4)/.09)}
 put.skin(1,bed,at,0,p=>{const k=near(p);return moss&&k>.3?-moss*k:p===c?crust:crust*(1-.5*k)})
 for(let i=0,k=OUT-1;i<OUT;k=i++)tri(top[k],top[i],c,hue(grey))
 put.skin(0,[0,1,0],at,1,p=>moss?-moss*.5:crust*.4)
 for(let i=0,k=OUT-1;i<OUT;k=i++){tri(mid[k],mid[i],top[i],hue(grey*.95));tri(mid[k],top[i],top[k],hue(grey*.95));tri(low[k],low[i],mid[i],hue(grey*.6));tri(low[k],mid[i],mid[k],hue(grey*.6))}
 put.skin(1,bed,at,0,0)
 const under=f.at(mu,mv,h(mv));for(let i=0;i<OUT;i++)tri(low[(i+1)%OUT],low[i],under,hue(tone*.38))
}
// How many triangles that makes.
export const FACES=6*OUT
