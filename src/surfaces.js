import {meets as meetsRect,recess,subtract} from './day/frameCuts.js'
import {BODY} from './contract.js'
import {footing} from './day/snowpack.js'
import {ground,lean,limits,standing,wallHead} from './site.js'
import {brook,path,wooded} from './places.js'

// Where a body finds room. site.js says how high it is at a place. Here stands
// what is in the way: walls with a foot and a head of their own, lintels, the
// floor overhead, edges. All of it is read off the plan. A person, the cat and
// whatever is wheeled along ask the same questions with another size.
//
// A body is round. It steps up and down by so much, and what hangs lower than
// `low` above its feet it cannot pass, however deep it ducks.
const {abs,atan,ceil,cos,floor,hypot,max,min,round,sin,tan,PI}=Math,RAD=PI/180
export const PERSON={radius:BODY.radius,up:BODY.up,down:BODY.down,slope:BODY.slope,low:1.2,leap:0,far:0}
export const CAT={radius:.11,up:.3,down:.45,slope:60,low:.27,leap:1.2,far:1.05}
// An eye keeps this much below a beam. Seen from outside, what hangs lower than
// SILL above the feet is a thing to walk against and not one to duck under.
const CLEAR=.2,HEAD=.1,POLES=.16,SILL=.95,EYE=1.635
// Leaves that nobody walks or climbs through.
const SHUT=new Set('filled shut sky bar board pane sash deep'.split(' '))
const has=(b,x,z)=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]
// How far a round body reaches into a box, seen from above. Below nought it is
// free, and inside the box it goes on growing towards the middle.
const into=(b,x,z,r)=>{const u=max(b[0]-x,x-b[2]),v=max(b[1]-z,z-b[3]);return r-(u>0&&v>0?hypot(u,v):max(u,v))}
// How far along a way the box begins, nought when one stands in it.
function meets(b,x,z,ux,uz,r){
 const u=abs(ux)<1e-9?1e-9:ux,v=abs(uz)<1e-9?1e-9:uz
 const s=(b[0]-r-x)/u,t=(b[2]+r-x)/u,p=(b[1]-r-z)/v,q=(b[3]+r-z)/v
 const a=max(0,min(s,t),min(p,q));return a<=min(max(s,t),max(p,q))?a:Infinity
}

// Fixed lights hang at a measured offset from the outside face. Positive
// is out into the weather. An old light can share a jamb with a glazed
// gable. Only the part of its sash still in stone is fitted a second time.
const fixed=new Set(['pane','sash','deep'])
const door=id=>/\.(door|stable(?:-\d)?)$/.test(id)
const shut=(id,o)=>SHUT.has(o.leaf)||o.leaf==='glass'&&!door(id)
const paneBox=g=>[g.at[0],g.y[0],g.at[1],g.y[1]]
const slotBox=o=>[o.at-o.size[0]/2,o.sill,o.at+o.size[0]/2,o.sill+o.size[1]]
export function glazing(c,id,o){
 const g=c.upper?.pane
 if(g?.face===id)return {depth:.058,rects:[paneBox(g)]}
 if(!o||!fixed.has(o.leaf)&&(o.leaf!=='glass'||door(id)))return null
 const rect=slotBox(o)
 return {depth:o.leaf==='deep'?-.49:-.32,rects:g&&id.startsWith(g.face+'.')?subtract(rect,paneBox(g)):[rect]}
}

// ── A cabin, taken apart into what is in the way ─────────────────────
// First cut to the union of all openings. In the 50 mm where Sole's eye
// meets the large pane there is no extra lip half way up the wall.
function pieces(box,open,head,out,reveals=null,upper=null){
 const k=box[2]-box[0]>box[3]-box[1]?0:1
 const gaps=open.map(slotBox)
 if(upper)gaps.push(paneBox(upper))
 gaps.sort((a,b)=>a[1]-b[1])
 const cuts=[box[k],box[k+2],...gaps.flatMap(g=>[g[0],g[2]])].filter(v=>v>=box[k]&&v<=box[k+2]).sort((a,b)=>a-b)
 for(let i=1;i<cuts.length;i++){
  const u=cuts[i-1],v=cuts[i],m=(u+v)/2;if(v-u<1e-6)continue
  const b=[...box];b[k]=u;b[k+2]=v
  const top=head(b)
  let foot=-Infinity,sill=-Infinity
  for(const [l,y,r,t] of gaps)if(l<m&&r>m&&y<top){
   if(y>foot){
    out.push({box:b,low:foot,high:y,sill})
    sill=y
    if(upper&&m>upper.at[0]&&m<upper.at[1])reveals.push({box:b,y,id:upper.face+'.upper',face:upper.face+'.'})
   }
   foot=max(foot,t)
  }
  if(top>foot)out.push({box:b,low:foot,high:top,sill})
 }
}
function stopGlass(box,name,home,light,walls,screens){
 const along=name==='hill'||name==='valley',j=along?1:0
 const high=name==='hill'||name==='field'||name==='pass'&&home==='faggio'
 const at=box[j+(high?2:0)]+(high?light.depth:-light.depth)
 for(const [u,low,v,top] of light.rects){
  const b=along?[u,at-.005,v,at+.005]:[at-.005,u,at+.005,v]
  const glass={box:b,low,high:top,sill:-Infinity,glass:true,axis:j,at}
  walls.push(glass);screens.push(glass)
 }
}

// Behind the joiner's plate is a shallow pocket, never a passage. Keep
// the back and front in the hand survey without making the wearer duck
// under the top of the recess as though it were a door.
function pocket(c,face,walls,from){
 const cut=recess(c,'wall.'+face)
 if(!cut)return
 const {rect:r,depth,at,pass}=cut,[a,b]=r,k=pass?1:0,j=1-k,s=pass?1:-1
 for(let i=walls.length-1;i>=from;i--){
  const w=walls[i],q=w.box
  if(w.glass)continue
  const area=[q[k],w.low,q[k+2],w.high]
  if(!meetsRect(area,r))continue
  const inner=[max(a,area[0]),max(b,w.low),min(r[2],area[2]),min(r[3],w.high)]
  const slab=([l,low,u,high],lo=q[j],hi=q[j+2])=>{
   const box=pass?[lo,l,hi,u]:[l,lo,u,hi]
   return {...w,box,low,high,pocket:true}
  }
  const rear=at+s*depth
  const back=pass?slab(inner,rear,q[j+2]):slab(inner,q[j],rear)
  const cover=slab(inner,min(at,at-s*.004),max(at,at-s*.004))
  walls.splice(i,1,...subtract(area,r).map(p=>slab(p)),back,cover)
 }
}
function take(home,c){
 const faces=Object.keys(c.walls||{});if(!faces.length)return null
 const [a,b,p,q]=c.box,w=c.wall,over=c.over,side={pass:home==='faggio'?[p-w,b,p,q]:[a,b,a+w,q],wood:[a,b,a+w,q],field:[p-w,b,p,q],hill:[a,q-w,p,q],valley:[a,b,p,b+w]}
 const up=c.upper,taken=up.kind==='found'?[]:up.kind==='none'?up.faces:c.firm.faces.filter(f=>!up.faces.includes(f)),walls=[],lids=[]
 const roof=([x0,z0,x1,z1])=>max(wallHead(c,x0,z0),wallHead(c,x1,z1),wallHead(c,(x0+x1)/2,(z0+z1)/2))
 const screens=[],reveals=[]
 for(const f of faces){
  const name=f.split('.')[1],box=side[name],open=[],from=walls.length
  for(const [id,o] of Object.entries(c.open)){
   if(!id.startsWith(f+'.')||Array.isArray(o.at))continue
   const light=glazing(c,id,o)
   if(light)stopGlass(box,name,home,light,walls,screens)
   if(light||!shut(id,o))open.push(o)
  }
  const pane=up.pane?.face===f?up.pane:null
  if(pane)stopGlass(box,name,home,glazing(c,f),walls,screens)
  pieces(box,open,taken.includes(f)?()=>c.firm.y:roof,walls,reveals,pane)
  pocket(c,name,walls,from)
 }
 if(c.cross){
  const from=walls.length
  pieces([a+w,c.cross.z[0],p-w,c.cross.z[1]],Object.entries(c.cross.open).filter(([id,o])=>!shut(id,o)).map(([,o])=>o),roof,walls)
  pocket(c,'cross',walls,from)
 }
 for(const e of walls)if(e.low>-Infinity&&!e.glass&&!e.pocket)lids.push({box:e.box,low:e.low,sill:e.sill})
 // The upper floor, as seen from the stable. A hole in it leaves four strips.
 for(const r of Object.values(c.rooms))if(r.level===1&&!c.fill){
  const [x0,z0,x1,z1]=r.box,g=r.gap,low=c.floors[1]-c.deck
  for(const s of g?[[x0,z0,g[0],z1],[g[2],z0,x1,z1],[g[0],z0,g[2],g[1]],[g[0],g[3],g[2],z1]]:[r.box])if(s[2]>s[0]&&s[3]>s[1])lids.push({box:s,low,sill:-Infinity})
 }
 // The middle of each opening that is no door, for whoever jumps.
 const sills=[]
 for(const [id,o] of Object.entries(c.open))if(!Array.isArray(o.at)&&!shut(id,o)){const s=side[id.split('.')[1]],flat=s[2]-s[0]>s[3]-s[1];sills.push(flat?[o.at,o.sill,(s[1]+s[3])/2]:[(s[0]+s[2])/2,o.sill,o.at])}
 const rooms=Object.entries(c.rooms).map(([name,r])=>({id:(home==='faggio'?'F.':'S.')+name,box:r.box,y:c.fill&&r.level?c.fill.y:c.floors[r.level]}))
 const along=c.ridge==='x',out=along?[a-over.gable,b-over.side,p+over.gable,q+over.side]:[a-over.side,b-over.valley,p+over.side,q+over.hill]
 // Match timber.climb's leaning rails. Only the slice beside the
 // body can catch it, leaving the upper landing and both grips clear.
 const run=c.levels?.find(l=>l.kind==='ladder'&&l.at)
 let ladder=null
 if(run){
  const [x,z]=run.at,low=c.floors[0],high=c.floors[1]+.9
  ladder={box:[x-.242,z,x+.242,z+.62],low,high,z,lean:.62/(high-low)}
 }
 return {c,box:c.box,walls,lids,sills,rooms,reveals,screens,ladder,eaves:c.roof.state==='gone'&&c.roof.under!=='boards'?null:out,near:[a-1.3,b-1.3,p+1.3,q+1.3]}
}

// ── The open questions ───────────────────────────────────────────────
// `game` lends the lists of solid blocks and of other obstacles, which change
// while one plays: [x1,z1,x2,z2,h,owner,low,high], and f(x,z,r,y), which says
// whether a round body touches it there.
export function surfaces({solids=[],obstacles=[]},plan){
 let homes=[],shelves=[],version=0
 const extra=[]

 // ── What was put down ───────────────────────────────────────────────
 // Blocks and added surfaces are filed in squares of a metre, each also in the
 // squares it nearly touches. So a body asks only what lies round it, however
 // many posts stand on the meadow. A block that was moved in its place, hidden
 // or shown is noticed by `look`, once a picture and before a search goes on.
 // Every square remembers when something in it last changed.
 const PAD=.3,X0=limits.x[0]-1,Z0=limits.z[0]-1,WIDE=ceil(limits.x[1]-X0)+1,DEEP=ceil(limits.z[1]-Z0)+1,squares=[],none={blocks:[],extra:[],when:0},filed=new Map()
 let count=0,tail,sweep=0,moves=0
 const col=x=>max(0,min(WIDE-1,floor(x-X0))),row=z=>max(0,min(DEEP-1,floor(z-Z0)))
 function file(b,list,what){
  const [i0,j0,i1,j1]=[col(b[0]-PAD),row(b[1]-PAD),col(b[2]+PAD),row(b[3]+PAD)];moves++
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=squares[j*WIDE+i]??={blocks:[],extra:[],when:0};c.when=moves;c[list].push(what)}
  return [i0,j0,i1,j1]
 }
 function unfile([i0,j0,i1,j1],list,what){
  moves++
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=squares[j*WIDE+i],k=c[list].indexOf(what);c.when=moves;if(k>=0)c[list].splice(k,1)}
 }
 function look(){
  let n=0;sweep++;count=solids.length;tail=solids[count-1]
  for(const s of solids){
   let r=filed.get(s);const seen=s[5]?.visible!==false
   if(r&&r.sweep!==sweep)n++
   if(!r){r={at:[],in:null,seen,sweep};filed.set(s,r);n++}
   else{r.sweep=sweep;const a=r.at;if(r.seen===seen&&a[0]===s[0]&&a[1]===s[1]&&a[2]===s[2]&&a[3]===s[3]&&a[4]===s[6]&&a[5]===s[7])continue;unfile(r.in,'blocks',s)}
   const a=r.at;a[0]=s[0];a[1]=s[1];a[2]=s[2];a[3]=s[3];a[4]=s[6];a[5]=s[7];r.seen=seen;r.in=file(s,'blocks',s)
  }
  if(filed.size>n)for(const [s,r] of filed)if(r.sweep!==sweep){unfile(r.in,'blocks',s);filed.delete(s)}
 }
 const at=(x,z)=>{if(solids.length!==count||solids[count-1]!==tail)look();return squares[row(z)*WIDE+col(x)]||none}
 function follow(next){
  homes=['faggio','sole'].map(h=>take(h,next[h])).filter(Boolean);shelves=[];version++
  for(const s of homes.length?[next.faggio.terrace,next.sole.bench]:[])if(s)shelves.push({box:s.box,top:s.top})
 }
 follow(plan)
 // Walls, terrace, bench and door steps stand in the list of blocks as well, for
 // whoever asks nothing else. Here the plan has them already, and it knows how
 // the sill of a low door counts. So such a block is not asked.
 const there=s=>s[5]?.visible!==false&&!s[5]?.userData?.known

 // The highest surface under a foot, as in site.js, and besides that whatever
 // was put there later: a deck, a stair, a low crate.
 function stand(x,y,z,up=PERSON.up,out={y:0,id:'',surface:''}){
  standing(x,y,z,up,out)
  if(out.id==='ground')out.y=footing(x,z,out.y)
  const lid=y+up+1e-6
  // The upper pane is infill, absent from site.js's slot table. Offer
  // its stone sill here, before loose blocks and additional surfaces.
  if(out.surface==='wall'||out.surface==='stone')for(const h of homes)if(h.reveals.length&&has(h.box,x,z)){
   let pick=null
   for(const r of h.reveals)if(has(r.box,x,z)&&(!pick||(r.y<=lid?r.y>pick.y||pick.y>lid:r.y<pick.y)))pick=r
   if(pick&&(out.surface==='wall'||out.id.startsWith(pick.face))){
    out.y=pick.y;out.id=pick.id;out.surface='stone'
   }
  }
  const near=at(x,z)
  for(const e of near.extra)if(has(e.box,x,z)){const h=top(e,x,z);if(h<=lid&&(h>out.y||out.y>lid)){out.y=h;out.id=e.id;out.surface=e.surface}}
  for(const s of near.blocks){const h=s[7];if(h<=lid&&(h>out.y||out.y>lid)&&x>=s[0]&&x<=s[2]&&z>=s[1]&&z<=s[3]&&there(s)){out.y=h;out.id=s[5]?.name||'block';out.surface=s[5]?.userData?.surface||'wood'}}
  return out
 }
 // {box:[x0,z0,x1,z1], y:number or y(x,z), low:the same, id, surface}. `low` is
 // the underside of a deck or a landing that one gets under. Without it the
 // thing is closed down to the ground, as a stair of stone is. Gives back the
 // way to take it away again.
 // A leaf bed, for example, can change height without being reinstalled.
 // Never reuse a standing survey in reach of a height function.
 const changing=new Set()
 function stable(x,z){
  for(const e of changing){
   const b=e.box
   if(x>=b[0]-2&&x<=b[2]+2&&z>=b[1]-2&&z<=b[3]+2)return NaN
  }
  return version+moves
 }
 function add(s){
  extra.push(s);version++;const where=file(s.box,'extra',s)
  if(typeof s.y==='function'||typeof s.low==='function')changing.add(s)
  return ()=>{const i=extra.indexOf(s);if(i>=0){extra.splice(i,1);changing.delete(s);version++;unfile(where,'extra',s)}}
 }
 const top=(e,x,z)=>typeof e.y==='number'?e.y:e.y(x,z),under=(e,x,z)=>typeof e.low==='function'?e.low(x,z):e.low??-Infinity

 // How deep a body at this place is in a wall, and how deep in a ledge that is
 // too high for its step. `from` is the height it comes from: whoever steps
 // down from a ledge is not held by it.
 let hard=0,edge=0,soft=0,by=null
 // The head goes under a lintel when both feet are on the sill. Where the grass
 // before a low door is higher than the sill, the sill is what counts.
 const headroom=(w,y,who)=>(w.sill<y&&w.sill>=y-who.down?w.sill:y)+who.low
 function press(x,y,z,who,from=y){
  const r=who.radius,knee=max(y,from)+who.up,head=y+who.low,near=at(x,z);by=null;edge=-Infinity;soft=0
  hard=r+max(limits.x[0]-x,x-limits.x[1],limits.z[0]-z,z-limits.z[1])
  for(const h of homes){
   if(!has(h.near,x,z))continue
   for(const w of h.walls)if(w.glass?w.high>min(y,from)&&w.low<head:w.high>knee&&w.low<headroom(w,y,who)){const d=into(w.box,x,z,r);if(d>hard){hard=d;by=w}}
   const l=h.ladder
   if(l&&y<l.high&&head>l.low){
    l.box[1]=l.z+max(0,l.high-head)*l.lean-.032
    l.box[3]=l.z+min(.62,(l.high-y)*l.lean)+.032
    const d=into(l.box,x,z,r)
    if(d>hard){hard=d;by=l}
   }
   // From the slope behind the small cabin the eave is at the height of a belt.
   if(h.eaves&&!has(h.box,x,z)){const e=h.eaves,u=wallHead(h.c,max(e[0],min(e[2],x)),max(e[1],min(e[3],z)));if(u<head&&u+.3>knee){const d=into(e,x,z,r);if(d>hard){hard=d;by=h}}}
  }
  for(const s of shelves)if(s.top>knee)edge=max(edge,into(s.box,x,z,r))
  // The side of a stair, and the rim of a deck at the height of the body.
  for(const e of r>PAD?extra:near.extra){
   const b=e.box;if(x<=b[0]-r||x>=b[2]+r||z<=b[1]-r||z>=b[3]+r)continue
   const u=max(b[0],min(b[2],x)),v=max(b[1],min(b[3],z));if(top(e,u,v)>knee&&under(e,u,v)<head)edge=max(edge,into(b,x,z,r))
  }
  for(const s of r>PAD?solids:near.blocks){
   if(x<s[0]-r||x>s[2]+r||z<s[1]-r||z>s[3]+r||!(s[7]>knee)||!(s[6]<head)||!there(s))continue
   const d=into(s,x,z,r);if(d>hard){hard=d;by=s[5]||s}
  }
  if(hard<=0)for(const f of obstacles)if(f(x,z,r,y)){soft=.1;by=f;break}
  return max(hard,edge,soft)
 }
 // An obstacle says only yes or no. How deep a body is in it shows the largest
 // body that would still be free there. If even the middle is inside, it is the
 // way to the nearest rim that counts.
 const DOT=.005
 function depth(f,x,z,r,y){
  let free=0,full=r
  if(!f(x,z,DOT,y)){for(let i=0;i<15;i++){const m=(free+full)/2;if(f(x,z,m,y))full=m;else free=m}return r-full}
  let best=1.5
  for(let a=0;a<16;a++){
   const c=cos(a*PI/8),n=sin(a*PI/8);let s=.1;while(s<best&&f(x+c*s,z+n*s,DOT,y))s+=.1
   if(s>=best)continue
   free=s;full=s-.1;for(let i=0;i<13;i++){const m=(free+full)/2;if(f(x+c*m,z+n*m,DOT,y))full=m;else free=m}best=min(best,free)
  }
  return r+best
 }
 // Whoever is in an obstacle that came up to them gets out of it, and not deeper.
 function yields(x0,y0,z0,x,y,z,r){
  for(const f of obstacles)if(f(x,z,r,y)&&!(f(x0,z0,r,y0)&&depth(f,x,z,r,y)<=depth(f,x0,z0,r,y0)+3e-5)){by=f;return false}
  return true
 }
 const size={radius:0,up:PERSON.up,low:PERSON.low}
 const blocked=(x,y,z,r)=>{size.radius=r;return press(x,y,z,size)>0}
 // How deep a person stands in walls or blocks. A ledge one came down from and
 // what moves about by itself are not counted.
 const stuck=(x,y,z)=>{press(x,y,z,PERSON);return hard}

 // One short step. Gives the height of the feet after it, or NaN. Whoever is
 // already in something, because a door was closed on them or the ledge they
 // came from is now beside their knees, may always move out of it.
 const foot={y:0,id:'',surface:''}
 // Degrees, of the meadow or of a ramp. All else is level, and its edges are steps.
 const steep=(id,x,z)=>{
  if(id==='ground')return lean(x,z)
  const e=extra.find(e=>e.id===id);return typeof e?.y==='function'?atan(hypot(e.y(x+.01,z)-e.y(x-.01,z),e.y(x,z+.01)-e.y(x,z-.01))/.02)/RAD:0
 }
 function pass(x0,y0,z0,x,z,who=PERSON){
  stand(x,y0,z,who.up,foot);const y=foot.y,rise=y-y0
  if(foot.surface==='wall'||rise>who.up+1e-6||-rise>who.down+1e-6)return NaN
  if(rise&&abs(rise)>tan(who.slope*RAD)*hypot(x-x0,z-z0)&&steep(foot.id,x,z)>who.slope)return NaN
  // The contact at a fixed light is only a centimetre deep. A small
  // animal or a long stride can cross it between two samples. Check the
  // segment too, leaving an escape for a body already in the new sash.
  for(const h of homes)if(h.screens.length)for(const g of h.screens){
   const a=g.axis?z0:x0,b=g.axis?z:x
   if((a-g.at)*(b-g.at)>=0||abs(a-g.at)<.005)continue
   const t=(g.at-a)/(b-a)
   if(min(y0,y)<g.high&&max(y0,y)+who.low>g.low&&into(g.box,x0+t*(x-x0),z0+t*(z-z0),who.radius)>=0){by=g;return NaN}
  }
  if(press(x,y,z,who,y0)<=0)return y
  const h=hard,e=edge,b=by;press(x0,y0,z0,who);const ok=(h<=0||h<=hard+1e-9)&&(e<=0||e<=edge+1e-9);by=b
  return ok&&yields(x0,y0,z0,x,y,z,who.radius)?y:NaN
 }

 // The nearest place where a body is free, for one who stands where there are
 // stones now. At about the same height first, else at any. `open` asks for a
 // place under the sky.
 function free(x,y,z,open=false,who=PERSON,local=4){
  // Prefer a nearby landing over distant furniture of the same height
  // when a return position is exactly on the top of a new wall.
  for(const most of [who.down,Infinity])for(let r=0;r<(most===Infinity?4:local);r+=.04)for(let a=0,n=r?ceil(r*105):1;a<n;a++){
   const u=x+r*cos(2*PI*a/n),v=z+r*sin(2*PI*a/n);stand(u,y,v,who.up,foot);const f=foot.y
   if(foot.surface!=='wall'&&abs(f-y)<=most&&press(u,f,v,who)<=0&&!(open&&room(u,f,v)))return {x:u,y:f,z:v}
  }
  return null
 }

 // What hangs over a head at this place.
 function lid(x,y,z){
  let best=Infinity;const least=y+SILL
  for(const h of homes){
   if(!has(h.near,x,z))continue
   for(const l of h.lids)if(l.low>least&&l.low<best&&into(l.box,x,z,HEAD)>0)best=l.low
   if(h.eaves&&has(h.eaves,x,z)){const u=wallHead(h.c,x,z)-(has(h.box,x,z)?POLES:0);if(u>least&&u<best)best=u}
  }
  const near=at(x,z)
  for(const e of near.extra){const l=under(e,x,z);if(l>least&&l<best&&into(e.box,x,z,HEAD)>0)best=l}
  for(const s of near.blocks)if(s[6]>least&&s[6]<best&&into(s,x,z,HEAD)>0&&there(s))best=s[6]
  return best
 }
 // How high an eye may be here on its way. What hangs `far` ahead counts for
 // nothing yet, and from there on more and more, so that one is down when one
 // gets there. Nothing counts that lies behind a wall, and nobody ducks for a
 // window.
 const BACK=.14
 const slope=(h,x,z,least)=>{if(!has(h.eaves,x,z))return Infinity;const u=wallHead(h.c,x,z)-(has(h.box,x,z)?POLES:0);return u>least?u-CLEAR:Infinity}
 const reach=(box,x,z,ux,uz)=>max(0,meets(box,x-ux*BACK,z-uz*BACK,ux,uz,HEAD)-BACK)
 // roof: how high the eye may be under the lowest thing that `brow` just saw.
 let roof=Infinity
 const hangs=(box,low,x,y,z,ux,uz,far,stop)=>{const t=reach(box,x,z,ux,uz),k=t/far;if(t<=stop)roof=min(roof,low-CLEAR);return t<=stop?low-CLEAR+max(0,y+EYE+.03-low+CLEAR)*k*k*(3-2*k):Infinity}
 function brow(x,y,z,ux,uz,far){
  let stop=far,best=Infinity;const least=y+SILL;roof=Infinity
  for(const h of homes){
   if(!has(h.near,x,z))continue
   for(const w of h.walls)if(w.high>y+PERSON.up&&w.low<headroom(w,y,PERSON))stop=min(stop,meets(w.box,x,z,ux,uz,0))
   for(const l of h.lids)if(l.low>least&&l.sill<y+.52)best=min(best,hangs(l.box,l.low,x,y,z,ux,uz,far,stop))
   if(h.eaves){best=min(best,slope(h,x,z,least));const t=min(.4,stop);best=min(best,slope(h,x+ux*t,z+uz*t,y+PERSON.low))}
  }
  // Don't duck under the next tread while ascending the same stair.
  // A person passing below still sees the underside.
  let support
  for(const e of at(x,z).extra){
   if((e.id==='dw.stair.sole'||e.id==='dw.stair.faggio')&&has(e.box,x,z)&&abs(top(e,x,z)-y)<.001){
    support=e.id;break
   }
  }
  let last=null
  for(let t=0;t<far+.3;t+=.3){
   const near=at(x+ux*t,z+uz*t);if(near===last)continue;last=near
   for(const s of near.blocks)if(s[6]>least&&s[6]<y+2.2&&there(s))best=min(best,hangs(s,s[6],x,y,z,ux,uz,far,stop))
   // The underside of a stair falls or rises along the way.
   for(const e of near.extra)if(e.low!==undefined){
    if(support&&e.id===support)continue
    const b=e.box,t=reach(b,x,z,ux,uz);if(!(t<=far))continue
    const low=s=>under(e,max(b[0],min(b[2],x+ux*s)),max(b[1],min(b[3],z+uz*s))),l=min(low(t),low(t+.4))
    if(l>least&&l<y+2.2)best=min(best,hangs(b,l,x,y,z,ux,uz,far,stop))
   }
  }
  roof=min(roof,best);return best
 }
 // The room at a place, also on the step stone inside its door. In the doorway
 // between two rooms it is still the one that was left, and on the threshold
 // to the open air one is out.
 function room(x,y,z,was=''){
  for(const h of homes){
   if(!has(h.box,x,z))continue
   let id='',top=-Infinity
   for(const r of h.rooms)if(r.y<=y+.05&&r.y>top&&has(r.box,x,z)){top=r.y;id=r.id}
   if(id)return id
   if(h.c.cross&&z>=h.c.cross.z[0]&&z<=h.c.cross.z[1])return was
  }
  return ''
 }

 // ── What a sole finds ───────────────────────────────────────────────
 // In the words of the old step sounds: wood stone trail grass leaves gravel
 // water snow.
 const off=(line,x,z)=>{let d=Infinity;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,e]=line[i],u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));d=min(d,hypot(x-a-u*t,z-b-v*t))}return d}
 function sole(at,x,z,month=10,snow=0){
  if(at.surface==='stone'||at.surface==='wall'||at.surface==='slate')return 'stone'
  if(at.surface==='soil')return 'trail'
  if(at.surface!=='turf')return at.surface==='gravel'||at.surface==='water'||at.surface==='snow'?at.surface:'wood'
  if(off(brook,x,z)<.35)return 'water'
  if(snow>.02)return 'snow'
  if(off(path,x,z)<.42)return 'trail'
  const m=((month-1)%12+12)%12+1
  return wooded(x,z)&&(m>9.4||m<3.4)?'leaves':'grass'
 }

 // ── Finding a way ───────────────────────────────────────────────────
 // A search on a net of 25 cm towards one goal. A place in the net can have
 // four heights, one above the other. It works for a millisecond at a time:
 //   const w=ways.seek(from,to,CAT)      from, to: {x,y,z}
 //   if(w.work(1))… w.path               null when there is no way
 // The path is a list of {x,y,z}, and `leap` marks a point that is reached by
 // a jump. Whoever does not want the answer any more says w.drop().
 const NET=.25,NX=round((limits.x[1]-limits.x[0])/NET)+1,NZ=round((limits.z[1]-limits.z[0])/NET)+1,FLOORS=4,PERCH=NX*NZ*FLOORS,MOST=PERCH+256
 const spare=[],TURN=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
 const desk=()=>spare.pop()||{seen:new Int32Array(MOST),y:new Float32Array(MOST),cost:new Float32Array(MOST),from:new Int32Array(MOST),round:0,at:[],key:[]}
 function push(d,i,f){const {at,key}=d;let n=at.length;at.push(i);key.push(f);while(n){const p=n-1>>1;if(key[p]<=f)break;at[n]=at[p];key[n]=key[p];n=p}at[n]=i;key[n]=f}
 function pull(d){
  const {at,key}=d,top=at[0],i=at.pop(),f=key.pop(),n=at.length;if(!n)return top
  let k=0;for(;;){let c=2*k+1;if(c>=n)break;if(c+1<n&&key[c+1]<key[c])c++;if(key[c]>=f)break;at[k]=at[c];key[k]=key[c];k=c}
  at[k]=i;key[k]=f;return top
 }
 // Places a cat jumps to that are smaller than the net: the sill of an open
 // window, the bench, the top of a block.
 function perches(){
  const out=homes.flatMap(h=>h.sills)
  for(const s of shelves)out.push([(s.box[0]+s.box[2])/2,s.top,(s.box[1]+s.box[3])/2])
  for(const s of solids)if(Number.isFinite(s[7])&&there(s))out.push([(s[0]+s[2])/2,s[7],(s[1]+s[3])/2])
  for(const e of extra){const x=(e.box[0]+e.box[2])/2,z=(e.box[1]+e.box[3])/2;out.push([x,top(e,x,z),z])}
  return out.slice(0,MOST-PERCH)
 }
 // A jump goes up beside the thing and then over it, or out and then down.
 function flies(a,b,who){
  const top=max(a[1],b[1])+.03,d=hypot(b[0]-a[0],b[2]-a[2]),n=max(2,ceil(d/.08))
  if(lid(a[0],a[1],a[2])<top+who.low)return false
  for(let i=0;i<=n;i++){const t=i/n;if(press(a[0]+(b[0]-a[0])*t,top,a[2]+(b[2]-a[2])*t,who)>0)return false}
  return true
 }
 const below={y:0,id:'',surface:''}
 function* line(a,b,who){
  const d=hypot(b.x-a.x,b.z-a.z),n=max(1,ceil(d/.09));let x=a.x,y=a.y,z=a.z
  for(let i=1;i<=n;i++){const u=a.x+(b.x-a.x)*i/n,v=a.z+(b.z-a.z)*i/n;y=pass(x,y,z,u,v,who);if(!(y===y))return false;x=u;z=v;if(i%24===0)yield}
  return abs(y-b.y)<.05
 }
 function* find(from,to,who,near,found){
  const d=desk(),{seen,y:Y,cost,from:back}=d
  if(d.round>1e9){seen.fill(0);d.round=0}
  const open=2*++d.round,shut=open+1;d.at.length=d.key.length=0
  // A little wider than the body, so that nobody brushes along every corner.
  const wide={...who,radius:who.radius+.005,up:who.up-(who.leap?0:.018)},perch=who.leap?perches():[]
  const X=i=>i<PERCH?limits.x[0]+NET*((i/FLOORS|0)%NX):perch[i-PERCH][0],Z=i=>i<PERCH?limits.z[0]+NET*((i/FLOORS|0)/NX|0):perch[i-PERCH][2]
  const slot=(ix,iz,y)=>{const i=(iz*NX+ix)*FLOORS;for(let k=i;k<i+FLOORS;k++){if(seen[k]<open){seen[k]=open;Y[k]=y;cost[k]=Infinity;return k}if(abs(Y[k]-y)<.06)return k}return -1}
  // Uphill is longer than it looks, and downhill a little.
  const toll=(s,rise)=>s+(rise>0?1.4*rise:-.5*rise)
  const left=(x,z)=>hypot(x-to.x,z-to.z),offer=(i,c,p)=>{if(i>=0&&seen[i]===open&&c<cost[i]-1e-4){cost[i]=c;back[i]=p;push(d,i,c+1.15*toll(left(X(i),Z(i)),to.y-Y[i]))}}
  try{
   for(let k=0;k<perch.length;k++){seen[PERCH+k]=open;Y[PERCH+k]=perch[k][1];cost[PERCH+k]=Infinity}
   const cx=round((from.x-limits.x[0])/NET),cz=round((from.z-limits.z[0])/NET)
   // Leaving a narrow space needs the same reach as the final approach.
   // Widen the search only when the near square has no clear step.
   for(let ring=2;ring<=6&&!d.at.length;ring++){
    for(let a=-ring;a<=ring;a++)for(let b=-ring;b<=ring;b++){
     if(ring>2&&abs(a)!==ring&&abs(b)!==ring)continue
     const ix=cx+a,iz=cz+b;if(ix<0||iz<0||ix>=NX||iz>=NZ)continue
     const p={x:limits.x[0]+ix*NET,z:limits.z[0]+iz*NET},distance=hypot(p.x-from.x,p.z-from.z)
     let x=from.x,y=from.y,z=from.z
     const steps=ring===2?4:ceil(distance/.07)
     for(let i=1;i<=steps;i++){const u=from.x+(p.x-from.x)*i/steps,v=from.z+(p.z-from.z)*i/steps;y=pass(x,y,z,u,v,who);x=u;z=v;if(!(y===y))break}
     if(y===y)offer(slot(ix,iz,y),toll(distance,y-from.y),-1)
    }
    if(ring>2)yield
   }
   // A clear spot can be narrower than the search grid, as between a
   // hearth and a wall. Try the actual last footstep as well as grid nodes.
   let end=-1,n=0,lastStep=null
   const beside=()=>{
    const clear={...wide,radius:wide.radius+.025}
    for(let r=.04;r<=Math.min(.5,near)+1e-9;r+=.04)for(let i=0;i<16;i++){
     const x=to.x+r*cos(i*PI/8),z=to.z+r*sin(i*PI/8)
     stand(x,to.y,z,wide.up,below)
     if(below.surface!=='wall'&&abs(below.y-to.y)<.45&&press(x,below.y,z,clear)<=0)return {x,y:below.y,z,leap:false}
    }
    return null
   }
   let finish
   while(d.at.length){
    const i=pull(d);if(seen[i]!==open)continue
    seen[i]=shut;if(++n%3===0)yield
    const x=X(i),y=Y[i],z=Z(i),c=cost[i]
    if(abs(y-to.y)<.45){
     const distance=left(x,z)
     if(distance<=near){end=i;break}
     if(distance<1.55&&near>0&&!who.leap){
      if(finish===undefined)finish=press(to.x,to.y,to.z,wide)>0?beside():null
      if(finish&&(yield* line({x,y,z},finish,wide))){end=i;lastStep=finish;break}
     }
    }
    let stuck=false
    const ix=round((x-limits.x[0])/NET),iz=round((z-limits.z[0])/NET),grid=i<PERCH
    if(grid)for(const [a,b] of TURN){
     const u=ix+a,v=iz+b;if(u<0||v<0||u>=NX||v>=NZ)continue
     const p=limits.x[0]+u*NET,q=limits.z[0]+v*NET,m=pass(x,y,z,(x+p)/2,(z+q)/2,wide),e=m===m?pass((x+p)/2,m,(z+q)/2,p,q,wide):m
     if(e===e)offer(slot(u,v,e),c+toll(a&&b?NET*1.41421:NET,e-y),i);else stuck=true
    }
    if(!who.leap||grid&&!stuck)continue
    // Where walking ends: up or down to another floor, or on to a perch.
    const a=[x,y,z],r=ceil(who.far/NET)
    const jump=(k,p)=>{const s=hypot(p[0]-x,p[2]-z),h=p[1]-y;if(s<=who.far&&abs(h)<=who.leap&&c+1.5*s+2*abs(h)+.6<(cost[k]??Infinity)&&flies(a,p,who))offer(k,c+1.5*s+2*abs(h)+.6,i)}
    for(const [p,q] of grid?TURN:TURN.concat([[0,0]]))for(let k=grid?1:0;k<=r;k++){
     const u=ix+p*k,v=iz+q*k;if(u<0||v<0||u>=NX||v>=NZ)continue
     const e=limits.x[0]+u*NET,f=limits.z[0]+v*NET
     for(const up of [who.leap,who.up]){
      stand(e,y,f,up,below);if(below.surface==='wall'||abs(below.y-y)>who.leap||grid&&abs(below.y-y)<=who.up)continue
      const j=slot(u,v,below.y);if(j>=0&&seen[j]===open)jump(j,[e,below.y,f])
     }
     if(!p&&!q)break
    }
    for(let k=0;k<perch.length;k++)if(seen[PERCH+k]===open)jump(PERCH+k,perch[k])
    yield
   }
   found.count=n
   if(end<0)return null
   const raw=[];for(let i=end;i>=0;i=back[i])raw.push({x:X(i),y:Y[i],z:Z(i),leap:i>=PERCH||back[i]>=PERCH||back[i]>=0&&hypot(X(i)-X(back[i]),Z(i)-Z(back[i]))>NET*1.5||back[i]>=0&&abs(Y[i]-Y[back[i]])>who.down+.05})
   raw.push({x:from.x,y:from.y,z:from.z,leap:false});raw.reverse()
   if(lastStep)raw.push(lastStep)
   const last=raw.at(-1),goal={x:to.x,y:last.y,z:to.z,leap:false};stand(to.x,last.y,to.z,who.up,below);goal.y=below.y
   if(!lastStep&&left(last.x,last.z)>.01&&(yield* line(last,goal,who)))raw.push(goal)
   // The net gives corners. As much as possible is walked straight on.
   const out=[raw[0]];let i=0
   while(i<raw.length-1){
    if(raw[i+1].leap){out.push(raw[++i]);continue}
    let far=i+1;while(far+1<raw.length&&!raw[far+1].leap&&far-i<56)far++
    let good=i+1,bad=far+1,hop=2
    while(good<far){const k=min(far,i+hop);if(!(yield* line(raw[i],raw[k],wide))){bad=k;break}good=k;hop*=2;yield}
    while(bad-good>1){const k=good+bad>>1;if(yield* line(raw[i],raw[k],wide))good=k;else bad=k;yield}
    out.push(raw[good]);i=good
   }
   return out
  }finally{spare.push(d)}
 }
 // A way that was found holds as long as nothing beside it was put down, shut or
 // moved since. Only the pieces where something was are walked once more.
 function holds(path,since,who){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],n=max(1,ceil(hypot(b.x-a.x,b.z-a.z)/.09));let same=true
   for(let k=0;same&&k<=n;k++)same=at(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n).when<=since
   if(same)continue
   if(b.leap){if(!flies([a.x,a.y,a.z],[b.x,b.y,b.z],who))return false;continue}
   let x=a.x,y=a.y,z=a.z
   for(let k=1;k<=n;k++){const u=a.x+(b.x-a.x)*k/n,v=a.z+(b.z-a.z)*k/n;y=pass(x,y,z,u,v,who);if(!(y===y))return false;x=u;z=v}
  }
  return true
 }
 function seek(from,to,who=PERSON,near=.3){
  const start=()=>{since=moves;return find({...from},to,who,near,w)};let run,was,since=0,again=0
  const w={done:false,path:null,count:0,drop(){run?.return();w.done=true},work(ms=1){
   if(w.done)return true
   // A door was walled up meanwhile, or a stair came, so everything is looked
   // at anew. Smaller things move all the time, a leaf, a barrow. What they
   // changed is seen at the end, and then it begins again if it has to.
   look();if(was!==version){run?.return();run=start();was=version}
   const end=performance.now()+ms;let r
   do r=run.next();while(!r.done&&performance.now()<end)
   if(!r.done)return false
   const path=r.value||null
   const holding=since===moves||path&&holds(path,since,who)
   if(!holding&&again<(path?6:1)){again++;run=start();return false}
   w.path=holding?path:null;return w.done=true
  }}
  return w
 }
 return {follow,look,stuck,free,stand,add,stable,blocked,press,pass,lid,brow,room,sole,seek,get fixtures(){return extra.map(({box,id,low,y})=>({box:[...box],id,low,y}))},get hit(){return by},get roof(){return roof},get walls(){return homes.flatMap(h=>h.walls)},get lids(){return homes.flatMap(h=>h.lids)}}
}

// ── Things on a slope ────────────────────────────────────────────────
// Grass gives way under whatever rolls and holds it. A mug on a meadow of 20
// degrees stops after a turn or two, and on a floor it rolls as it did. Called
// once for each step of the physics, for a body that touches `surface`. The
// numbers are shares of its weight: 20 degrees pull with .34 of it.
const HOLDS={turf:.52,soil:.46,snow:.7,gravel:.4}
export function rub(body,surface,h){
 const k=HOLDS[surface];if(!k||!h)return false
 const v=body.linvel(),s=hypot(v.x,v.y,v.z);if(s>4)return false
 const w=body.angvel(),less=max(0,1-9.81*k*h/max(s,1e-6))
 if(s>1e-6){body.setLinvel({x:v.x*less,y:v.y*less,z:v.z*less},false);body.setAngvel({x:w.x*less,y:w.y*less,z:w.z*less},false)}
 return true
}
