// Heights, sun, plan, deeds, saving and days, all without a picture:
//   node tests/shape.mjs
// With CASA_DESIGN=<folder> it also compares with the drawings kept there.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as site from '../src/site.js'
import * as places from '../src/places.js'
import * as plans from '../src/plans.js'
import * as keep from '../src/store.js'
import {startJourney,LIGHT} from '../src/journey.js'

const {found,apply,may,hash,trim,way,faults}=plans,{ground,earth,standing,sun,when}=site,{spots}=places
const {abs,atan2,asin,cos,floor,hypot,max,min,round,sin,tan,PI}=Math,R=PI/180,F=found.faggio,S=found.sole
const began=performance.now(),failed=[];let checks=0
const near=(a,b,e,what='')=>{checks++;assert.ok(abs(a-b)<=e+1e-9,`${what} ${+a.toFixed(4)} is not ${b} within ${e}`)}
const yes=(v,what)=>{checks++;assert.ok(v,what)},same=(a,b,what='')=>{checks++;assert.deepEqual(a,b,`${what} ${JSON.stringify(a)} is not ${JSON.stringify(b)}`)}
async function part(name,f){const t=performance.now(),n=checks;try{const say=await f();console.log('PASS',name+(say?': '+say:''),`(${checks-n} checks, ${round(performance.now()-t)} ms)`)}catch(e){failed.push(name);console.log('FAIL',name+':',e.message.split('\n').slice(0,6).join(' '))}}
// The table of heights, the found record, the regions, all places and lines and
// the months of eight seasons, each as one number.
const HEIGHTS=7539161890519476,FOUND=6290583196562047,REGIONS=6732364025261090,PLACES=2582366979290462,YEARS=8672688172348821
let dice=12345;const chance=()=>{dice=Math.imul(dice^dice>>>15,2246822519)+1013904223|0;return ((dice^dice>>>13)>>>0)/4294967296}
const n2=v=>v.toFixed(2),pct=v=>round(v*100)

// ── The slope ────────────────────────────────────────────────────────
await part('heights against a plain second way to draw the curve',()=>{
 // The same curve in its shortest form, written down a second time. It reads
 // its points from the slope itself, where the curve has to go through them.
 const X=[-34,-24,-18,-12,-8.3,-5,-2.6,-1.35,-.1,4.7,8,14,22,30,42,56],Z=[-66,-48,-34,-24,-16,-12,-9,-6.5,-4.5,-2.2,0,1.5,4,7,12,18,26,34,42,50,64]
 const slopes=(U,V)=>{const n=U.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((V[i+1]-V[i])/(U[i+1]-U[i]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++){const a=U[i]-U[i-1],b=U[i+1]-U[i];m[i]=d[i-1]*d[i]<=0?0:3*(a+b)/((2*b+a)/d[i-1]+(b+2*a)/d[i])}return m}
 const at=(U,V,m,u)=>{let i=0;while(i<U.length-2&&u>U[i+1])i++;const h=U[i+1]-U[i],t=(u-U[i])/h;return V[i]*(1+2*t)*(1-t)**2+m[i]*h*t*(1-t)**2+V[i+1]*t*t*(3-2*t)+m[i+1]*h*t*t*(t-1)}
 const rows=Z.map(z=>X.map(x=>ground(x,z))),M=rows.map(r=>slopes(X,r));let worst=0
 for(let i=0;i<4e4;i++){const x=-34+90*chance(),z=-66+130*chance(),col=rows.map((r,j)=>at(X,r,M[j],x));worst=max(worst,abs(at(Z,col,slopes(Z,col),z)-ground(x,z)))}
 yes(worst<1e-9,'difference '+worst)
 // All 336 heights in one number. Whoever corrects a height on purpose writes
 // the new number here, and nobody corrects one without noticing.
 same(plans.stamp(Z.map(z=>X.map(x=>ground(x,z).toFixed(3)).join()).join(';')),HEIGHTS,'a height has moved; if that was meant, the first number is the new one')
 for(const [x,z,y] of [[-34,64,17.4],[56,64,14.6],[-18,-24,-9.8],[-1.35,-4.5,-1.65],[4.7,0,-.1],[8,-6.5,-.8],[-8.3,-12,-3.7],[22,42,14.3],[-5,7,2.2],[56,-66,-41.3],[-.1,1.5,-.02],[14,18,5.6]])near(ground(x,z),y,1e-9,`table ${x},${z}`)
 return 'largest difference '+worst.toExponential(1)+' m'
})
await part('named spots',()=>{
 for(const [name,y] of Object.entries({car:14.5,brow:14.35,flatStone:14.15,secondStone:-8,cornerSole:.4,bendWood:10.5,bendMeadow:4.45,slabHeap:.9,slabHeapFar:1.25,passageHead:0,passageFoot:-2.95,terrace:-.78,tub:-1.3,spring:4.05,deadTap:.2,roundTent:1.7,farPath:11.8,sheetPole:-2.4,bench:.36,faggioUp:-.75,faggioDown:-2.8,soleHill:0,soleView:0,soleDeep:-2.35,soleLow:-2.35}))near(places.place(name).y,y,.055,name)
 same(plans.stamp(JSON.stringify([spots,places.path,places.brook,places.coil,places.hoses,places.hose(1,2),places.NEAR,places.pictures,places.clearing])),PLACES,'a place or a line has moved; if that was meant, the first number is the new one')
 for(const name in spots){const p=places.place(name);yes(site.within(p.x,p.z,.3),name+' is outside the limits');yes(!site.lost(p.x,p.y,p.z),name+' counts as lost')}
 same(site.limits,{x:[-34,58],z:[-34,62]},'limits')
 // Lost is half a metre under the lowest thing at a place, outside as well as
 // in a stable, and a cup held anywhere above the soil is not.
 for(const [x,z] of [[26,50],[7,4.5],[-18,-33.9],[18,-22],[-5.25,-4.7],[2.25,-2.9],[2.25,-7],[-1.3,-4]]){const y=earth(x,z);for(const h of [-.45,0,.6,1.2,1.7])yes(!site.lost(x,y+h,z),`${h} above ${x}, ${z} counts as lost`);yes(site.lost(x,y-.55,z),`nothing is lost under ${x}, ${z}`)}
 yes(site.lost(58.1,20,0)&&site.lost(0,20,-34.1)&&site.lost(0,NaN,0),'outside nothing is lost')
 near(ground(...places.brook[0]),3.7,.05,'brook head');near(ground(...places.brook[1]),-15.4,.05,'brook foot')
 for(const z of [12,8,4,0,-4,-8,-12,-18,-26])yes(ground(-18,z)>ground(-18,z-2),'brook runs uphill at '+z)
 yes(places.toHouses(-1.3,1.2)<places.NEAR&&places.toHouses(4.5+11.9,-4)<places.NEAR&&places.toHouses(4.5+12.1,-4)>places.NEAR&&places.toHouses(-5,-5)===0,'distance to the houses')
})
await part('path and hoses',()=>{
 const head=places.path.slice(0,11),l=places.length(head),fall=ground(...head[0])-ground(...head[10])
 near(l,83.2,.3,'length');near(fall,14.5,.1,'fall');near(l/2.16,38,1,'seconds empty');near(l/1.2,70,1,'seconds loaded')
 let steep=0,pass=0;const all=places.length(places.path)
 for(let s=0;s<=all;s+=.1){const [x,z]=places.along(places.path,s);steep=max(steep,site.lean(x,z));if(s>l){const [a,b]=places.along(places.path,min(all,s+.1));if(hypot(a-x,b-z)>.05)pass=max(pass,(ground(x,z)-ground(a,b))/hypot(a-x,b-z))}}
 yes(steep<42,'the path is steeper than 42 degrees: '+steep);near(pass,.46,.01,'steepest in the passage')
 let worst=0;for(let x=-33.5;x<56;x+=.5)for(let z=-33.5;z<62;z+=.5)if(earth(x,z)===ground(x,z))worst=max(worst,site.lean(x,z))
 yes(worst<42,'somewhere outside it is steeper than 42 degrees: '+worst)
 const say=[]
 for(const [name,want] of [['passage',19],['gable',24],['tub',35]]){
  const line=places.hoses[name],long=places.length(line);near(long,want,.6,name);yes(long<=places.coil,name+' longer than the coil')
  let last=Infinity;for(let s=0;s<=long+.1;s+=.25){const y=ground(...places.along(line,s));yes(y<last+.005,`hose ${name} climbs at ${s}`);last=y}
  say.push(name+' '+long.toFixed(1))
 }
 return `car to passage ${l.toFixed(1)} m, steepest on the path ${steep.toFixed(0)} and anywhere ${worst.toFixed(0)} degrees, passage ${pct(pass)} percent, hoses ${say.join(', ')}`
})
await part('grid of half a metre',()=>{
 const t=performance.now(),g=site.heights(),ms=performance.now()-t;same([g.nx*g.nz,g.y.length],[48285,48285])
 for(let i=0;i<2000;i++){const a=floor(chance()*g.nx),b=floor(chance()*g.nz);near(g.y[b*g.nx+a],ground(g.x+a*g.step,g.z+b*g.step),1e-5,'grid')}
 let worst=0;for(let i=0;i<1e5;i++){const x=-33+88*chance(),z=-65+128*chance(),u=(x-g.x)/g.step,v=(z-g.z)/g.step,a=floor(u),b=floor(v),p=u-a,q=v-b,Y=(i,j)=>g.y[j*g.nx+i];worst=max(worst,abs((Y(a,b)*(1-p)+Y(a+1,b)*p)*(1-q)+(Y(a,b+1)*(1-p)+Y(a+1,b+1)*p)*q-ground(x,z)))}
 yes(worst<.03,'between the points '+worst);return `48,285 heights in ${ms.toFixed(1)} ms, between its points at most ${(worst*100).toFixed(1)} cm off`
})

// ── The cabins in the slope ──────────────────────────────────────────
const rooms=[['F.up',F.rooms.up,F],['F.down',F.rooms.down,F],['S.deep',S.rooms.deep,S],['S.low',S.rooms.low,S],['S.hill',S.rooms.hill,S],['S.view',S.rooms.view,S]]
const hit4=(a,b,e=1e-6)=>a[0]<b[2]-e&&a[2]>b[0]+e&&a[1]<b[3]-e&&a[3]>b[1]+e
await part('earth, floors and the mesh',()=>{
 site.follow(found);const say=[]
 for(const [name,r,c] of rooms){
  let over=0,n=0;const y=c.floors[r.level]
  for(let x=r.box[0]+.05;x<r.box[2];x+=.1)for(let z=r.box[1]+.05;z<r.box[3];z+=.1){n++;if(ground(x,z)>y)over++;yes(earth(x,z)<=y+1e-9,`${name}: earth above the floor`)
   near(standing(x,y,z,0).y,y,1e-9,name);same(standing(x,y,z,0).id,name)}
  near(over/n,{'F.up':.42,'F.down':1,'S.deep':1,'S.low':.9,'S.hill':0,'S.view':0}[name],.015,name+' slope above the floor');say.push(name+' '+pct(over/n))
 }
 // All of the ground round the houses, in three densities side by side.
 let cells=0
 for(const [x0,z0,x1,z1,step] of [[-16,-16,0,0,.5],[0,-16,16,0,1],[-16,0,0,16,2],[0,0,16,16,1],[-16,-16,16,16,.5],[-8,-10,8,6,.25]]){
  const {at,index}=site.tile(x0,z0,x1,z1,step);let a=0
  for(let i=0;i<index.length;i+=3){
   const p=[0,1,2].map(k=>[at[index[i+k]*3],at[index[i+k]*3+1],at[index[i+k]*3+2]]),b=[min(...p.map(v=>v[0])),min(...p.map(v=>v[2])),max(...p.map(v=>v[0])),max(...p.map(v=>v[2]))]
   for(const [name,r] of rooms)if(hit4(b,r.box,1e-4))assert.fail(`a triangle of the slope lies in ${name}`)
   const area=((p[1][2]-p[0][2])*(p[2][0]-p[0][0])-(p[1][0]-p[0][0])*(p[2][2]-p[0][2]))/2;if(!(area>0))assert.fail('a triangle looks down');a+=area;cells++
  }
  const holes=site.cuts().reduce((s,{box:b})=>s+max(0,min(b[2],x1)-max(b[0],x0))*max(0,min(b[3],z1)-max(b[1],z0)),0)
  near(a,(x1-x0)*(z1-z0)-holes,.01,'area of the tile')
 }
 for(const {home,box,y,door} of site.cuts()){if(door)continue;const c=found[home];yes(y<=c.floors[0]&&y>c.floors[0]-.1,'soil of '+home);for(const r of Object.values(c.rooms))yes(box[0]<r.box[0]-.2&&box[1]<r.box[1]-.2&&box[2]>r.box[2]+.2&&box[3]>r.box[3]+.2,'the cut runs inside the wall')}
 // No doorway is half full of earth, also not when it is made larger.
 for(const c of [F,S])for(const [id,o] of Object.entries(c.open)){
  if(Array.isArray(o.at))continue
  const [a,b,p,q]=c.box,face=id.split('.')[1],at={pass:[c===F?p-.05:a+.05,o.at],wood:[a+.05,o.at],field:[p-.05,o.at],hill:[o.at,q-.05],valley:[o.at,b+.05]}[face]
  yes(o.leaf==='filled'||standing(at[0],-99,at[1]).id===id,id+' is not where it was looked for');yes(earth(...at)<=min(plans.largest(id).lo,o.sill),'earth stands in '+id)
 }
 same(site.cuts().filter(c=>c.door).length,4)
 // What a foot meets: terrace, threshold, floor; the bench; the grass behind.
 const steps=[[-1.7,-3.75],[-2.2,-3.75],[-3,-3.75],[-3.5,-3.75]].map(([x,z],i,a)=>a[i]=standing(x,i?-.75:ground(x,z),z).id);same(steps,['ground','terrace','F.pass.door','F.up'])
 same(standing(2,.4,.2).id,'bench');same(standing(-5,-2.5,-5).id,'F.down');same(standing(1.15,.1,-5.4).id,'S.in.door');same(standing(-7.6,1.9,-5).surface,'wall')
 return `slope above the floor without the cut, percent: ${say.join(', ')}; ${cells} triangles`
})

await part('every way in and out on foot',()=>{
 // Five centimetres at a time, up at most 42 and down at most 60.
 const stroll=(name,line,y)=>{
  const all=places.length(line);let up=0,down=0,steep=0,lx=line[0][0],lz=line[0][1]
  for(let s=0;s<=all+.049;s+=.05){const [x,z]=places.along(line,min(s,all)),n=standing(x,y,z);if(n.surface==='wall')assert.fail(`${name}: a wall at ${n2(x)}, ${n2(z)}`);yes(n.y-y<=site.STEP&&y-n.y<=.6,`${name}: ${n2(n.y-y)} at ${n2(x)}, ${n2(z)}`);up=max(up,n.y-y);down=max(down,y-n.y);if(n.id==='ground')steep=max(steep,site.lean(x,z));y=n.y;lx=x;lz=z}
  yes(steep<42,name+' is too steep');return y}
 const ways={ // from the passage or the meadow to the middle of a room
  'F.up':[[-1.3,1.2],[-1.35,-1.2],[-1.75,-2.5],[-1.9,-3.75],[-5,-3.75]],'F.down':[[-1.3,1.2],[-.75,-1.2],[-.72,-5.95],[-4,-5.95]],'S.hill':[[-1.3,1.2],[-1.35,-1.55],[2,-1.55]],'S.view':[[-1.3,1.2],[-1.35,-1.55],[1.15,-1.55],[1.15,-7]],
  'S.deep':[[-1.3,1.2],[-.75,-1.2],[-.72,-4.45],[2,-4.45]],'S.low':[[-1.3,1.2],[-.75,-1.2],[-.72,-7.15],[2,-7.15]],'S.hill by the meadow':[[9,2],[8,-3.65],[2,-3.65]]}
 for(const [id,line] of Object.entries(ways)){const y=stroll(id,line,ground(...line[0])),[x,z]=line.at(-1);same(standing(x,y,z).id,id.split(' ')[0]);near(stroll(id+' and back',[...line].reverse(),y),ground(...line[0]),.02)}
 stroll('the way down',places.path,ground(...spots.car));stroll('the way up',[...places.path].reverse(),ground(...places.path.at(-1)));return Object.keys(ways).length+' ways into six rooms and back, and the path both ways'
})

// ── Sun and sight ────────────────────────────────────────────────────
const roofOf=(c,x,z,plus=.2)=>c.eave+plus+tan(c.pitch*R)*(c.ridge==='x'?(c.box[3]-c.box[1])/2-abs(z-(c.box[1]+c.box[3])/2):(c.box[2]-c.box[0])/2-abs(x-(c.box[0]+c.box[2])/2))
const inBox=(b,x,z,e=0)=>x>b[0]+e&&x<b[2]-e&&z>b[1]+e&&z<b[3]-e
const bare=(x,z)=>ground(max(-34,min(56,x)),min(64,z)),leaf=(x,z)=>places.wooded(x,z)?12:inBox(places.clearing,x,z)?.4:0
function shade(p,d){
 for(let s=.4;s<140;s+=s<14?.2:.5){const x=p[0]+d[0]*s,y=p[1]+d[1]*s,z=p[2]+d[2]*s
  if(y>30)return false
  if(s<30)for(const c of [F,S])if(inBox(c.box,x,z)&&y<roofOf(c,x,z))return true
  if(y<bare(x,z)+leaf(x,z))return true}
 return false}
const OCT=10,DEC=when(12,21),JUN=when(6,21),clock=h=>{const m=round(h*12)*5;return floor(m/60)+':'+String(m%60).padStart(2,'0')},five=t=>{const [h,m]=t.split(':').map(Number);return h+m/60}
await part('sun table',()=>{
 near(sun(DEC,12).height,22.1,.1,'noon in December');near(sun(DEC,12).height,90-44.5-23.44,.03);near(sun(JUN,12).height,68.9,.1);near(sun(OCT,12).height,37,.1)
 near(hypot(...sun(3.3,9.7).dir),1,1e-12);const noon=sun(OCT,12).dir;near(atan2(noon[0],noon[2])/R,20,1e-6,'true south')
 yes(sun(OCT,8).dir[0]>0&&sun(OCT,16).dir[0]<0,'the sun rises over the meadow');for(const m of [1,4,10,12.5]){const [a,b]=site.daylight(m);near(sun(m,a).height,0,.01);near(sun(m,b).height,0,.01)}
 let own=-9,rim=-9;for(let s=2;s<66;s+=.5)for(const a of [0,20]){const x=2.25+sin(a*R)*s,z=.4+cos(a*R)*s;if(z>64||x>56)break;own=max(own,atan2(ground(x,z)-1.2,s)/R)}
 near(own,17.4,.2,'own slope from the bench')
 const table={
  bench:[[2.25,.55,.35],[0,0,1],['7:35-15:50','8:25-13:40','9:45-16:30']],sill:[[-.15,.3,-1.55],[-1,0,0],['13:20-15:45','13:35-13:45','12:45-16:20']],
  meadow:[[4.65,1,-3.65],[1,0,0],['6:40-12:50','8:20-13:05','4:25-12:15']],terrace:[[-2.5,.2,-3.75],[1,0,0],['10:15-12:50','11:05-13:05','8:05-12:15']],
  valley:[[2.25,1.8,-9.2],[0,0,-1],['6:40-7:05','','4:25-9:05']],tub:[[9,-.7,-8],[0,1,0],['6:55-15:20','8:20-14:00','4:40-16:25']],tent:[[41,3.2,10],[0,1,0],['6:55-15:55','8:30-13:45','4:40-18:30']]}
 const say=[]
 for(const [name,[p,n,want]] of Object.entries(table))[OCT,DEC,JUN].forEach((m,k)=>{
  const runs=[];for(let i=0;i<=396;i++){const h=4+i/24,{dir:d,height}=sun(m,h);if(height<.6||n[0]*d[0]+n[1]*d[1]+n[2]*d[2]<.05||shade(p,d))continue;const last=runs.at(-1);if(last&&h-last[1]<.3)last[1]=h;else runs.push([h,h])}
  const main=runs.sort((a,b)=>b[1]-b[0]-a[1]+a[0])[0],got=main&&main[1]>main[0]||want[k]?main:null
  if(!want[k]){yes(!main||main[1]-main[0]<.1,name+' has sun in month '+m);say.push(name+' none');return}
  const [a,b]=want[k].split('-').map(five);near(got[0],a,.09,`${name} begins`);near(got[1],b,.09,`${name} ends`);if(k===0)say.push(name+' '+got.map(clock).join('-'))
 })
 return 'October '+say.filter((s,i)=>!s.endsWith('none')).join(', ')
})
const eye=(x,z)=>[x,ground(x,z)+1.635,z]
// The first thing a look meets: grass, one of the two cabins, or the sky.
function meets(e,d,far=70){
 for(let s=.3;s<far;s+=.06){const x=e[0]+d[0]*s,y=e[1]+d[1]*s,z=e[2]+d[2]*s
  for(const c of [F,S])if(inBox(c.box,x,z)&&y<roofOf(c,x,z)){
   if(y>roofOf(c,x,z)-.25)return c===F?'F.roof':'S.roof'
   const b=c.box,o=[x-b[0],b[2]-x,z-b[1],b[3]-z],k=o.indexOf(min(...o));return (c===F?'F.':'S.')+['west','east','valley','hill'][k]}
  if(y<ground(x,z))return 'grass'}
 return 'sky'}
await part('what is seen from the stones',()=>{
 const say=[]
 // From the car no house, from the brow both roofs a good way over the grass.
 const over=(name)=>{const e=eye(...spots[name]);return [[-7.6,1.96,-4.7],[-2.7,1.96,-4.7],[2.25,2.87,-.1],[2.25,2.87,-8.9]].map(p=>{let free=Infinity;for(let t=.02;t<.97;t+=.004){const x=e[0]+(p[0]-e[0])*t,z=e[2]+(p[2]-e[2])*t;if(inBox(F.box,x,z,-.4)||inBox(S.box,x,z,-.4))break;free=min(free,e[1]+(p[1]-e[1])*t-ground(x,z))}return free})}
 yes(over('car').every(v=>v<0),'a roof shows from the car');yes(over('brow').every(v=>v>.85),'a roof hides from the brow');yes(over('flatStone').every(v=>v>1.4),'a roof hides from the flat stone')
 say.push('over the grass from the brow '+over('brow').map(n2).join(' '))
 // The corner stones: which openings are free, and how far apart.
 const clear=(e,p)=>{for(let t=.01;t<.995;t+=.004){const x=e[0]+(p[0]-e[0])*t,y=e[1]+(p[1]-e[1])*t,z=e[2]+(p[2]-e[2])*t;if(y<ground(x,z))return false;for(const c of [F,S])if(inBox(c.box,x,z,.01)&&y<2)return false}return true}
 const seen=(spot,id)=>{const o=plans.slotOf(found,id),e=eye(...spots[spot]),q=u=>id.startsWith('S.hill')?[u,0,.02]:[id[0]==='S'?-.02:-2.68,0,u];let n=0;for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){const p=q(o.at+(i/6-.5)*o.size[0]);p[1]=o.sill+o.size[1]*j/6;if(clear(e,p))n++}const m=q(o.at);return {part:n/49,at:atan2(m[2]-e[2],m[0]-e[0])/R}}
 const a=seen('cornerSole','S.pass.door'),b=seen('cornerSole','S.hill.hay');same([a.part,b.part],[1,1]);near(abs(a.at-b.at),33,1,'angle between door and hay door')
 same([seen('cornerFaggio','F.pass.door').part,seen('cornerFaggio','F.pass.gable').part],[1,1])
 // How much of all that is house is the valley gable of the long cabin.
 const gable=spot=>{
  const e=eye(...spots[spot]),count={},c=atan2(-1.6-e[0],-4.7-e[2]),h=hypot(-1.6-e[0],-4.7-e[2]),up=atan2(-.2-e[1],h)
  for(let i=-120;i<=120;i++)for(let j=-60;j<=60;j++){const p=c+i*.225*R,q=up+j*.2*R,w=meets(e,[sin(p)*cos(q),sin(q),cos(p)*cos(q)]);if(/^[FS]/.test(w))count[w]=(count[w]||0)+1}
  const sum=f=>Object.entries(count).filter(([k])=>f.test(k)).reduce((s,[,v])=>s+v,0),v=count['S.valley']||0
  return [v/sum(/./),v/sum(/^S/)]
 }
 same(gable('flatStone'),[0,0]);const second=gable('secondStone');near(second[0],.41,.03,'gable among both cabins');near(second[1],.49,.03,'gable of the long cabin');say.push(`from the second stone the valley gable is ${pct(second[0])} percent of both cabins, ${pct(second[1])} of its own`)
 // The long cabin before the short one, from the brow downwards.
 const hid=at=>{const e=eye(...at);let n=0,k=0;for(let u=-7.8;u<=-2.5;u+=.5)for(const z of [-2,-3.4,-4.7]){k++;const p=[u,1.1+(-2-z)*.4,z];for(let t=0;t<1;t+=.004){const x=e[0]+(p[0]-e[0])*t,y=e[1]+(p[1]-e[1])*t,w=e[2]+(p[2]-e[2])*t;if(x>-.2&&x<4.7&&w>-9.3&&w<1&&y<roofOf(S,x,w)||y<ground(x,w)){n++;break}}}return n/k}
 same([spots.brow,spots.flatStone,spots.bendWood].map(hid),[0,0,0]);const later=[spots.bendMeadow,[17,11],[9,6.5]].map(hid);yes(later.every(v=>v>.38&&v<.71),'cover '+later);say.push('short roof covered from the second bend on '+later.map(pct).join(' ')+' percent')
 return say.join('; ')
})

// ── The plan ─────────────────────────────────────────────────────────
const roof=(c,u)=>c.eave+tan(c.pitch*R)*((c===F?5:4.5)/2-abs(u-(c===F?-4.7:2.25)))
const no=(plan,deed,word,month)=>{checks++;assert.equal(may(plan,deed,month),word,JSON.stringify(deed))},ok=(plan,deed,month)=>no(plan,deed,true,month)
// Puts deeds down one after the other and minds what is possible.
const build=(plan,deeds)=>deeds.reduce((p,d)=>{ok(p,d);return apply(p,[d])},plan)
const strip=home=>[{do:'strip',home,slabs:home==='sole'?'0-245':'0-314'},{do:'frame',home,kind:'ring'}]
await part('measures of the two cabins',()=>{
 const inner=c=>[c.box[2]-c.box[0]-2*c.wall,c.box[3]-c.box[1]-2*c.wall].map(n2).join();same([inner(F),inner(S)],['4.00,3.90','3.40,7.90'])
 near(roof(F,-4.7),1.96,.005);near(roof(S,2.25),2.87,.005);same([F.floors,S.floors,F.deck,S.deck],[[-2.8,-.75],[-2.35,0],.2,.22])
 near(F.eave-F.firm.y,.75,.005);near(roof(F,-4.7)-F.firm.y,1.76,.005);near(S.eave-S.firm.y,1,.005);near(roof(S,2.25)-S.firm.y,1.82,.005)
 near(site.wallHead(F,-5,-4.7),roof(F,-4.7),1e-9);near(site.wallHead(S,.35,-3),roof(S,.35),1e-9)
 // Slabs reach over the walls: their area, and their weight at 450 kilos a metre.
 const area=(c,len,wide)=>len*wide/cos(c.pitch*R),f=area(F,5.1+2*F.over.gable,5+2*F.over.side),s=area(S,9+S.over.hill+S.over.valley,4.5+2*S.over.side)
 near(f,33,.6);near(s,54,.6);near(f*.45,15,.5);near(s*.45,24,.5)
 near(ground(-5.95+3.45,-5.95)-F.open['F.pass.stable'].sill,.28,.02,'sill of the short stable under the grass');near(ground(-.2,-4.45)-S.open['S.pass.stable-1'].sill,.12,.02,'sill of the deep stable under the grass')
 // Under the ridge beam there is room for a header above the large pane.
 near(roof(S,2.25)-.24-(1.9+.24),.49,.01,'ridge beam above the header')
 // All the walls that lime can reach, outside from the grass up and inside on
 // both levels, less the openings, in cells of six centimetres.
 let lime=0;const e=.05
 const edge=(b,d,f)=>{for(let x=b[0]+e/2;x<b[2];x+=e)for(const [z,o] of [[b[1],-d],[b[3],d]])lime+=e*max(0,f(x,z,x,z+o));for(let z=b[1]+e/2;z<b[3];z+=e)for(const [x,o] of [[b[0],-d],[b[2],d]])lime+=e*max(0,f(x,z,x+o,z))}
 for(const c of [F,S]){edge(c.box,.05,(x,z,a,b)=>site.wallHead(c,x,z)-ground(a,b));for(const r of Object.values(c.rooms))edge(r.box,0,(x,z)=>(r.level?site.wallHead(c,x,z):c.floors[1]-c.deck)-c.floors[r.level])
  for(const o of Object.values({...c.open,...c.cross?.open}))if(!Array.isArray(o.at))lime-=2*o.size[0]*o.size[1]}
 near(lime/.0036,86e3,4500,'cells of lime')
 return `roofs ${f.toFixed(1)} and ${s.toFixed(1)} m2, ${(f*.45).toFixed(1)} and ${(s*.45).toFixed(1)} t, ${round(lime/3.6)} thousand cells of lime`
})
await part('the found record and its number',()=>{
 same(hash(found),FOUND,'the found record has changed; if that was meant, the first number is the new one')
 // The number has to see every single line, or no test below sees it either.
 const lines=[];(function walk(o,p){if(o&&typeof o==='object')for(const k of Object.keys(o))walk(o[k],[...p,k]);else lines.push(p)})(found,[])
 const want=hash(found);for(const p of lines){if(p[0]==='name')continue;const r=structuredClone(found);let o=r;for(const k of p.slice(0,-1))o=o[k];const k=p.at(-1),v=o[k];o[k]=typeof v==='number'?v+.001:typeof v==='boolean'?!v:v===null?0:v+'x';yes(hash(r)!==want,'the number does not see '+p.join('.'))}
 return lines.length+' lines'
})
await part('regions of the wall',()=>{
 // Region and dice of an opening stay for ever, or old houses get new walls.
 same(plans.stamp(JSON.stringify(plans.regions.map(r=>[r.slots,r.wall,r.box.map(v=>+v.toFixed(3)),r.seed]))),REGIONS,'a region or its dice have changed; if that was meant, the first number is the new one')
 same(plans.regions.filter(r=>r.slots.length>1).map(r=>r.slots.join()),['F.pass.door,F.pass.gable','S.pass.door,S.pass.slit','S.valley.eye,S.valley.hay'])
 same(new Set(plans.regions.map(r=>r.seed)).size,plans.regions.length);const all=[F,S].flatMap(c=>Object.entries(c.open)).filter(([,o])=>!Array.isArray(o.at))
 for(const [id,o] of all){
  const r=plans.regionOf(id),l=plans.largest(id),floor=(id[0]==='F'?F:S).floors[(id[0]==='F'?F:S).rooms[o.room].level]
  yes(l.lo>=floor+.02-1e-9,id+' reaches below its floor');yes(r.box[0]<=l.a-.25+1e-9&&r.box[2]>=l.b+.25-1e-9&&r.box[1]<=l.lo-.1+1e-9&&r.box[3]>=l.hi+.3-1e-9,id+' is larger than its region')
  yes(r.box[0]<=o.at-o.size[0]/2&&r.box[1]<=o.sill&&r.box[3]>=o.sill+o.size[1],id+' as found is outside its region')
 }
 // The patch knows both openings, and one that is shut again leaves the wall
 // exactly as it was.
 const p=build(found,[{do:'open',slot:'S.pass.slit',size:[.45,.6]},{do:'close',slot:'S.pass.slit'},{do:'open',slot:'S.pass.slit',size:[.16,.55]}])
 same(plans.patch(p,'S.pass.slit'),plans.patch(found,'S.pass.slit'));same(hash(p),hash(found));return plans.regions.length+' regions for '+all.length+' openings'
})
await part('openings: what is possible',()=>{
 const open=(slot,size,more)=>({do:'open',slot,size,...more})
 // Every opening may stand at its largest once its neighbours are shut.
 for(const c of [F,S])for(const [id,o] of Object.entries(c.open)){
  if(Array.isArray(o.at)){ok(found,open(id,o.max));no(found,open(id,[.8,1.1]),'size');continue}
  let p=found;for(const [k,e] of Object.entries(c.open))if(k!==id&&plans.wallOf(k)===plans.wallOf(id)&&!['filled','shut'].includes(e.leaf))p=apply(p,[{do:'close',slot:k}])
  const f=plans.largest(id),h=min(o.max[1],f.hi-f.lo),d=open(id,[o.max[0],h],{sill:+max(f.lo,f.hi-h).toFixed(4)});if(o.max[0]>1.11)d.lintel='long';if(may(p,d)==='ridge')d.posts=true
  ok(p,d);no(p,{...d,size:[o.max[0]+.02,h]},'size');no(p,{...d,sill:d.sill-.05,size:[d.size[0],.3]},f.lo-.05<c.floors[c.rooms[o.room].level]+.019?'floor':d.sill-.05<min(f.lo,o.sill)-.011?'region':true)
 }
 no(found,open('S.in.door',[.8,1.7]),'fixed');no(found,{do:'close',slot:'S.in.door'},'fixed');no(found,open('S.nowhere',[.5,.5]),'words')
 no(found,open('S.hill.hay',[1.3,1.4],{sill:.5}),'long lintel');no(found,open('S.hill.hay',[1.5,1.4],{sill:.5,lintel:'long'}),'ridge');ok(found,open('S.hill.hay',[1.5,1.4],{sill:.5,lintel:'long',posts:true}))
 ok(found,open('S.hill.hay',[1.1,1.35],{sill:.75}));no(found,open('S.hill.hay',[1.1,1.5],{sill:.75}),'wall head');no(found,open('F.pass.gable',[.45,.38]),'ridge');ok(found,open('F.pass.door',[.95,1.72]))
 ok(apply(found,strip('faggio')),open('F.pass.gable',[.45,.38]));no(found,open('S.valley.hay',[1,1.75],{sill:.02,posts:true}),'neighbour');ok(apply(found,[{do:'close',slot:'S.valley.eye'}]),open('S.valley.hay',[1,1.75],{sill:.02,posts:true}))
 // One large pane in the whole place, and one long lintel.
 const one=build(found,[open('S.hill.hay',[1.5,1.4],{sill:.5,lintel:'long',posts:true}),{do:'leaf',slot:'S.hill.hay',leaf:'pane'}])
 no(build(one,[open('S.valley.hay',[.8,1],{sill:.05})]),{do:'leaf',slot:'S.valley.hay',leaf:'pane'},'one pane');no(one,open('S.pass.door',[.88,1.76],{lintel:'long'}),'one long lintel')
 no(found,{do:'leaf',slot:'S.pass.door',leaf:'pane'},'pane size');ok(found,{do:'leaf',slot:'S.field.eye',leaf:'pane'});no(found,{do:'leaf',slot:'S.valley.low',leaf:'plank'},'filled')
 near(1.5+2*.25,2,1e-9,'long lintel with its bearing')
})
await part('what else hands can and cannot do',()=>{
 // Winter rooms: a hand of air behind the boards, not behind the stove.
 const box=(room,b,kind='boards')=>({do:'frame',room,kind,box:b,height:1.9})
 ok(found,box('F.up',[-7.15,-6.55,-4.35,-2.85]));ok(found,box('S.view',[.65,-8.35,3.85,-5.65]));ok(found,box('F.down',F.rooms.down.box,'lime'));ok(found,box('S.low',S.rooms.low.box,'lime'));ok(found,box('S.view',[1.8,-7.65,3.8,-5.65],'cloth'))
 no(found,box('F.up',[-7.2,-6.55,-4.35,-2.85]),'stone');no(found,box('S.view',[.65,-8.45,3.85,-5.65]),'stone');no(found,box('S.view',[.65,-8.35,3.85,-5]),'room')
 // Props from below, one above the other.
 const low={do:'prop',home:'sole',at:[2.25,-3],level:0},high={...low,level:1};no(found,high,'lower prop first');const propped=build(found,[low,high]);same(propped.sole.roof.props,[[2.25,-3]]);ok(propped,{do:'beam',home:'sole',at:1,kind:'half'});no(found,{do:'beam',home:'sole',at:1,kind:'half'},'no prop');no(found,{...low,at:[2.25,-5.4]},'room')
 // An opened roof: ring, frame, walls, then the skin.
 no(found,{do:'upper',face:'S.valley',kind:'boards'},'no frame');no(found,{do:'frame',home:'sole',kind:'ring'},'roof on');const bare=build(found,strip('sole'))
 same([bare.sole.roof.state,bare.sole.upper.kind,bare.sole.upper.faces],['gone','none',['S.pass','S.field','S.valley']]);no(bare,{do:'strip',home:'sole'},'no roof');no(apply(found,strip('sole').slice(0,1)),{do:'skin',home:'sole',slabs:'0-245'},'no frame');ok(bare,{do:'skin',home:'sole',slabs:'0-245',under:'boards'});no(bare,{do:'upper',face:'S.hill',kind:'boards'},'stays');no(bare,{do:'upper',face:'S.field',kind:'glass'},'gable')
 // Chimneys, and smoke without one.
 const pipe=(home,top,more)=>({do:'flue',home,kind:'pipe',top,from:'up',...more});ok(found,pipe('faggio',2.6));no(found,pipe('faggio',2.5),'too low');ok(found,pipe('sole',3.5));no(found,pipe('sole',3.4),'too low')
 no(build(found,[{do:'put',what:'use',room:'S.hill',are:['store']}]),pipe('sole',3.5,{from:'down'}),'hay')
 const fire=(room,kind,at,base)=>({do:'fire',room,kind,at,base}),pit=fire('F.down','hearth',[-6.8,-5.3,-5.8,-4.3],'ground');no(found,pit,'smoke');const half=apply(found,[{do:'floor',room:'F.up',kind:'planks',gap:[-7.25,-6.65,-5.2,-2.75]}]);ok(half,pit);no(apply(half,[pit]),{do:'floor',room:'F.up',kind:'planks'},'smoke');no(apply(found,[{do:'floor',room:'F.up',kind:'planks',gap:[-7.25,-6.65,-6.2,-2.75]}]),pit,'smoke');no(half,{...pit,kind:'little'},'smoke')
 const warm=apply(found,[pipe('faggio',2.6),pipe('sole',3.5)]);ok(warm,fire('S.view','little',[2.8,-6.2,3.3,-5.65],'slabs'));no(warm,fire('S.hill','hearth',[2.8,-5.2,3.3,-4.7],'slabs'),'pier');ok(warm,fire('S.hill','hearth',[2.8,-5.2,3.3,-4.7],'pier'));no(warm,fire('S.hill','little',[1.9,-5.2,2.4,-4.7],'slabs'),'niche');no(warm,fire('S.hill','little',[2.8,-5.2,3.3,-4.7],'ground'),'boards');no(apply(warm,[fire('S.view','little',[2.8,-6.2,3.3,-5.65],'slabs')]),pipe('sole',3.5,{kind:'none'}),'fire')
 // Porch and passage roof.
 const porch={do:'front',kind:'porch',floor:[.1,.1,4.4,2.3],column:[3.95,2,.29],pier:[.35,2,.55],beam:{z:2,y:2.01,size:.24}};ok(found,porch);no(found,{...porch,beam:{z:2,y:2.1,size:.24}},'roof');no(found,{...porch,column:[3.95,1.6,.29]},'under the beam');near(roof(S,3.95)-.24,2.01,.005,'beam under the porch roof')
 ok(found,{do:'front',gallery:{face:'S.field',from:-9,to:-4.2,y:-.1,wide:.9}});no(found,{do:'front',gallery:{face:'S.pass',from:-9,to:-4.2,y:-.1,wide:.9}},'meadow wall');same(hash(apply(found,[{do:'front',gallery:{face:'S.field',from:-9,to:-4.2,y:-.1,wide:.9}},{do:'front',gallery:null}])),hash(found))
 const over={do:'join',kind:'roof',beams:[-2.95,-5.6],edge:[-2.65,-5.9]};ok(found,over);no(found,{...over,beams:[-2.5,-5.6]},'pockets');no(build(found,[{do:'open',slot:'F.pass.gable',size:[.4,.36]}]),over,'gable open');no(apply(found,[over]),{do:'open',slot:'F.pass.gable',size:[.4,.36]},'passage roof')
 // Earth in the short cabin wants the sky, a drain and two struts.
 const fill={do:'floor',room:'F.up',kind:'planks',fill:{y:-.75,drain:'F.valley.low',struts:[-5.8,-4.6]}};no(found,fill,'roof on');const off=apply(found,strip('faggio').slice(0,1));no(off,fill,'stable door');no(apply(off,[{do:'close',slot:'F.pass.stable'}]),fill,'drain')
 const ready=build(off,[{do:'close',slot:'F.pass.stable'},{do:'leaf',slot:'F.valley.low',leaf:'hole'}]);ok(ready,fill);no(ready,{...fill,fill:{...fill.fill,struts:[-5]}},'struts');no(apply(ready,[fill]),{do:'close',slot:'F.valley.low'},'drain')
 // Water runs down, and forty metres are forty metres.
 const water=(end,at)=>({do:'water',end,at,runs:true});ok(found,water('trunk',[-1.3,1.8]));ok(found,water('tub',[9,-8]));no(found,water('barrel',[26,-20]),'hose');no(found,water('trunk',[0,14]),'uphill');same(build(found,[water('trunk',[-1.3,1.8])]).site.water.ends.map(e=>e.kind),['trunk'])
 // Trees, lime in the frost, beds in the dark.
 no(found,{do:'plant',plant:'tree',kind:'birch',at:[20,40]},'sun');ok(found,{do:'plant',plant:'tree',kind:'birch',at:[13,-14]});no(found,{do:'plant',plant:'garden',kind:'beds',box:[1,-8,6,-3]},'house')
 no(found,{do:'lime',face:'S.pass',depth:'flush'},'frost',11);ok(found,{do:'lime',face:'S.pass',depth:'flush'},7);ok(found,{do:'lime',room:'F.down',inside:'white'},1)
 no(found,{do:'bed',room:'S.view',kind:'plain',at:[.6,-8.4,1.5,-6.4],wakes:'F.wood.light'},'dark');ok(found,{do:'bed',room:'S.view',kind:'plain',at:[.6,-8.4,1.5,-6.4],wakes:'S.field.eye'})
 for(const d of [null,{},{do:'fly'},{do:'open'},{do:'open',slot:'S.hill.hay',size:[NaN,1]},{do:'open',slot:'__proto__',size:[1,1]},{do:'put',thing:'x'.repeat(99),at:[0,0]},{do:'skin',home:'castle'}])yes(may(found,d)!==true,'nonsense is possible: '+JSON.stringify(d))
})
await part('every no is said once',()=>{
 const plus=(...d)=>apply(found,d),open=(slot,size,more)=>({do:'open',slot,size,...more}),fire=(room,at,more)=>({do:'fire',room,kind:'little',at,base:'slabs',...more}),bed=(room,at,more)=>({do:'bed',room,kind:'plain',at,wakes:'S.field.eye',...more})
 // No opening of these houses may grow so large that it comes near a corner, a
 // niche or a ridge without stones beside it. So the rules are asked about
 // houses in which it may.
 const large=(slot,max,plan=found)=>{const p=structuredClone(plan);plans.slotOf(p,slot).max=max;return p}
 no(large('S.field.eye',[2,1]),open('S.field.eye',[1.9,.5],{lintel:'long'}),'corner');ok(large('S.field.eye',[2,1]),open('S.field.eye',[1.7,.5],{lintel:'long'}))
 const near=structuredClone(found);near.faggio.niche.at=-4.2;near.faggio.niche.y=1.4;no(near,open('F.pass.door',[.86,1.72],{sill:-.73}),'niche')
 // Stones have to lie under both ends of a lintel, twenty centimetres for the
 // old one and twenty-five for a new one. Nearer to the eave they are missing.
 const hay=(at,wide)=>{const p=large('S.hill.hay',[1.5,1.7]);p.sole.open['S.hill.hay'].at=at;return may(p,open('S.hill.hay',[wide,1.62],{sill:.48,posts:true}))}
 same([hay(1.4,1.1),hay(1.35,1.1),hay(1.46,1.105),hay(1.4,1.105)],[true,'wall head',true,'wall head'],'the ends of a lintel')
 const fill={do:'floor',room:'F.up',kind:'planks',fill:{y:-.75,drain:'F.valley.low',struts:[-5.8,-4.6]}},filled=plus(...strip('faggio'),{do:'close',slot:'F.pass.stable'},{do:'leaf',slot:'F.valley.low',leaf:'hole'},fill)
 const pit={do:'fire',room:'F.down',kind:'hearth',at:[-6.8,-5.3,-5.8,-4.3],base:'ground'},smoky=plus({do:'floor',room:'F.up',kind:'planks',gap:[-7.25,-6.65,-5.2,-2.75]},pit,...strip('faggio')),pipe={do:'flue',home:'sole',kind:'pipe',top:3.5,from:'up'},stove=[2.8,-6.2,3.3,-5.65]
 const warm=plus(pipe,fire('S.view',stove)),slept=plus(pipe,bed('S.view',[.7,-8.3,1.6,-6.3])),stairs=plus(pipe,{do:'levels',home:'sole',kind:'ladder',at:[2.9,-6.1]}),holed=plus({do:'floor',room:'S.view',kind:'planks',gap:[.55,-8.45,1.55,-7.45]}),bare=plus(...strip('sole')),built=plus(...strip('sole'),{do:'upper',face:'S.valley',kind:'boards'})
 const F1=F.niche,at=[-3.25-.02,F1.y,F1.at]
 for(const [word,plan,deed] of [
  ['fill',filled,open('F.pass.stable',[.78,1.5])],['sky',found,{do:'leaf',slot:'F.sky.hill',leaf:'pane'}],['nothing',found,{do:'leaf',slot:'S.pass.door'}],['nothing',found,{do:'lime',face:'S.pass'}],['nothing',found,{do:'lime',room:'S.hill'}],
  ['niche',found,{do:'lime',room:'F.up',inside:'white',at}],[true,found,{do:'lime',room:'F.up',inside:'white',at:[at[0],at[1],-3.9]}],['niche',found,{do:'lime',room:'S.hill',inside:'white',at:[2.4,1.6,-5.18]}],
  ['no roof',bare,{do:'skin',home:'sole',mend:true}],['no roof',bare,{do:'skin',home:'sole',look:'part'}],['roof on',found,{do:'skin',home:'sole',under:'boards'}],['smoke',smoky,{do:'skin',home:'faggio',slabs:'0-314',under:'boards'}],[true,smoky,{do:'skin',home:'faggio',slabs:'0-314'}],
  ['kind',found,{do:'frame',home:'sole',kind:'boards'}],['kind',found,{do:'frame',room:'S.view',kind:'ring'}],['in use',built,{do:'frame',home:'sole',kind:'none'}],['one pane',apply(built,[open('S.hill.hay',[1.5,1.4],{sill:.5,lintel:'long',posts:true}),{do:'leaf',slot:'S.hill.hay',leaf:'pane'}]),{do:'upper',face:'S.valley',kind:'glass'}],[true,bare,{do:'frame',home:'sole',kind:'none'}],['box',found,{do:'frame',room:'S.view',kind:'boards'}],
  ['nothing',found,{do:'prop',home:'sole',at:[2.25,-3],level:0,gone:true}],['purlin',bare,{do:'beam',home:'sole',at:5,kind:'new'}],['top',found,{do:'flue',home:'sole',kind:'pipe'}],
  ['room',found,{do:'floor',room:'S.hill',kind:'planks',gap:[1,-6,2,-3]}],['weight',found,{do:'floor',room:'S.hill',kind:'slabs'}],['fill',found,{...fill,room:'S.hill'}],['in use',slept,{do:'floor',room:'S.view',kind:'planks',gap:[.55,-8.45,1.55,-7.45]}],
  ['place',found,{do:'levels',home:'sole',kind:'ladder'}],['room',found,{do:'levels',home:'sole',kind:'ladder',at:[9,9]}],['bed',slept,{do:'levels',home:'sole',kind:'ladder',at:[1,-7]}],['fire',warm,{do:'levels',home:'sole',kind:'ladder',at:[3,-6]}],['porch',found,{do:'front',kind:'porch'}],
  ['place',warm,fire('S.view')],['room',warm,fire('S.view',[2.8,-6.2,4.3,-5.65])],['bed',slept,fire('S.view',[1,-7,1.5,-6.5])],['stair',stairs,fire('S.view',stove)],
  ['place',found,bed('S.view')],['room',found,bed('S.view',[0,-8,1,-6])],['gap',holed,bed('S.view',[.7,-8.3,1.6,-6.3])],['fire',warm,bed('S.view',[2.4,-6.6,3.3,-5.7])],['stair',stairs,bed('S.view',[2.4,-6.6,3.3,-5.7])],
  ['place',found,{do:'water',end:'tub'}],['kind',found,{do:'plant',plant:'tree',kind:'hop',at:[13,-14]}],['place',found,{do:'plant',plant:'garden',kind:'beds'}],['fill',found,{do:'plant',plant:'garden',kind:'walls',box:[-7,-6,-4,-3]}],[true,filled,{do:'plant',plant:'garden',kind:'walls',box:[-7,-6,-4,-3]}],['place',found,{do:'plant',plant:'tree',kind:'plum'}],['place',found,{do:'plant',plant:'tree',kind:'plum',at:[70,0]}],
  ['room',found,{do:'put',what:'use',are:['cook']}],['kind',found,{do:'put',what:'lights',are:['neon']}],['kind',found,{do:'put',what:'mark',are:['date']}],['place',found,{do:'put',what:'kitchen'}],['kind',found,{do:'put',what:'home',is:'castle'}],['kind',found,{do:'put',what:'lights',is:'lantern'}],
  ['place',found,{do:'put',thing:'chest',rule:5}],['place',found,{do:'put',thing:'chest',at:[1,1]}],['place',found,{do:'put',thing:'chest',at:[1,1],rule:9}],['niche',found,{do:'put',thing:'shelf',at:[-3.4,F1.at],rule:5,y:F1.y}],['wall',found,{do:'put',thing:'chest',at:[-7.6,-5],rule:5}],[true,found,{do:'put',thing:'spare slab B-1.2',at:[1,1],rule:1}]
 ])no(plan,deed,word)
})
await part('distances the drawings promise',()=>{
 const clear=(c,wall,n)=>{let best=[Infinity,''],large=[Infinity,''];for(const [id,o] of Object.entries(wall==='cross'?c.cross.open:c.open)){if(wall!=='cross'&&id.split('.')[1]!==wall)continue
  const d=(a,b,lo,hi)=>hypot(max(a-n.at,n.at-b,0),max(lo-n.y,n.y-hi,0))-n.front/2,v=d(o.at-o.size[0]/2,o.at+o.size[0]/2,o.sill,o.sill+o.size[1]);if(v<best[0])best=[v,id];if(wall!=='cross'){const l=plans.largest(id),w=d(l.a,l.b,l.lo,l.hi);if(w<large[0])large=[w,id]}}return [best,large]}
 const [a,b]=clear(F,'pass',F.niche),[c]=clear(S,'cross',S.niche);yes(min(a[0],b[0],c[0])>F.niche.free,'an opening comes nearer than the record allows')
 near(S.flue.box[0]-S.niche.at,.67,.005);near(F.niche.at-F.flue.box[3],1.05,.005)
 // The small roof over the passage, on its two beams in the old pockets.
 const t=tan(20*R),foot=1+.18+.1,under=z=>foot+(1.325-abs(z+4.275))*t,top=under(-4.275)+.12,eave=2.05-.22*t,walk=z=>ground(-1.35,z)
 near(top,1.88,.01,'ridge over the passage');near(eave-top,.09,.01,'under the eave of the long cabin');near(1-walk(-2.95),1.98,.02,'room under the upper beam');near(1-walk(-5.6),3.14,.03,'room under the lower beam')
 const door=S.open['S.pass.door'],slit=S.open['S.pass.slit'];near(door.at-door.size[0]/2+2.65,.66,.01,'door to the edge');near(slit.at-slit.size[0]/2+2.65,.12,.01,'slit to the edge')
 // Had the short roof simply run on, its ridge would end in the other eave.
 const run=roof(F,-4.7)+.2-eave;yes(run>.15&&run<.25,'the short roof would run on by '+run)
 return `openings ${n2(a[0])} (${a[1]}), at their largest ${n2(b[0])} (${b[1]}), inner door ${n2(c[0])}; passage ridge ${n2(top)}, eave ${n2(eave)}`
})
await part('sun in the short cabin without a roof',()=>{
 const inner=[-7.25,-6.65,-3.25,-2.75],say=[]
 const dark=(p,d)=>{for(let s=.2;s<140;s+=s<14?.1:.5){const x=p[0]+d[0]*s,y=p[1]+d[1]*s,z=p[2]+d[2]*s;if(y>30)return false
  if(inBox(F.box,x,z)){if(!inBox(inner,x,z)&&y<(x>-3.25?1:.2))return true}else if(y<bare(x,z))return true
  if(inBox(S.box,x,z)&&y<roofOf(S,x,z)||y<bare(x,z)+(leaf(x,z)||-99))return true}return false}
 for(const [y,want] of [[-.75,[7.5,4.3,3.4]],[-2.8,[3.3,.9,.2]]])[JUN,when(3,21),OCT].forEach((m,k)=>{let sum=0;for(const x of [-6.6,-5.25,-3.9])for(const z of [-6,-4.7,-3.4])for(let h=4;h<=20.5;h+=1/12){const {dir:d,height}=sun(m,h);if(height>1.15&&!dark([x,y+.3,z],d))sum+=1/12/9}near(sum,want[k],.12,'hours on '+y);say.push(sum.toFixed(1))})
 return 'June, March, October on the upper earth '+say.slice(0,3).join(' ')+', on the stable floor '+say.slice(3).join(' ')+' hours'
})

// ── A whole home out of deeds ────────────────────────────────────────
// Nobody has drawn this one: both roofs opened, a glazed gable in the long
// cabin and one of boards in the short, so every kind of deed is in it.
const HOME=[...strip('sole'),{do:'upper',face:'S.valley',kind:'glass'},{do:'upper',face:'S.pass',kind:'stone'},{do:'upper',face:'S.field',kind:'boards'},{do:'skin',home:'sole',slabs:'0-245',under:'boards',look:'sorted',edge:'thin',rain:'larch'},
 {do:'close',slot:'S.valley.eye'},{do:'open',slot:'S.hill.hay',size:[1.1,1.35],sill:.75},{do:'leaf',slot:'S.hill.hay',leaf:'sash',outer:'two',frame:'white'},{do:'leaf',slot:'S.pass.door',leaf:'plank',from:'paintedDoor'},{do:'open',slot:'S.sky.field',size:[.7,1.1]},
 {do:'flue',home:'sole',kind:'piers',top:3.5,from:'down'},{do:'floor',room:'S.hill',kind:'larch'},{do:'floor',room:'S.deep',kind:'slabs'},{do:'fire',room:'S.hill',kind:'cook',at:[2.8,-5.2,3.3,-4.7],base:'pier'},{do:'fire',room:'S.view',kind:'little',at:[2.8,-6.2,3.3,-5.65],base:'slabs'},
 {do:'frame',room:'S.view',kind:'boards',box:[.65,-8.35,3.85,-5.65],height:1.9,state:'used'},{do:'levels',home:'sole',kind:'ladder',at:[3.6,-.9]},{do:'bed',room:'S.view',kind:'plain',at:[.7,-8.3,1.6,-6.3],wakes:'S.field.eye'},{do:'lime',room:'S.hill',inside:'white',ceiling:'white'},{do:'lime',face:'S.pass',depth:'flush'},
 ...strip('faggio'),{do:'upper',face:'F.hill',kind:'boards'},{do:'upper',face:'F.wood',kind:'boards'},{do:'upper',face:'F.valley',kind:'boards'},{do:'skin',home:'faggio',slabs:'0-314'},{do:'prop',home:'faggio',at:[-5.2,-4.7],level:0},{do:'prop',home:'faggio',at:[-5.2,-4.7],level:1},{do:'beam',home:'faggio',at:1,kind:'half'},
 {do:'join',kind:'roof',beams:[-2.95,-5.6],edge:[-2.65,-5.9],paved:'slabs'},{do:'front',kind:'porch',floor:[.1,.1,4.4,2.3],column:[3.95,2,.29],pier:[.35,2,.55],beam:{z:2,y:2.01,size:.24}},{do:'front',gallery:{face:'S.field',from:-9,to:-4.2,y:-.1,wide:.9}},
 {do:'water',end:'trunk',at:[-1.3,1.8],runs:true},{do:'water',end:'inside',at:[1,-4.6],runs:true},{do:'water',drain:true},{do:'path',paths:'stepping'},{do:'path',yard:'terrace'},{do:'plant',plant:'tree',kind:'plum',at:[6,-14]},{do:'plant',plant:'climber',kind:'hop',at:[4.8,1]},{do:'plant',plant:'garden',kind:'beds',box:[6,-7,11,-3],edge:'slabs'},{do:'meadow',grass:'mown'},{do:'meadow',birches:'thinned'},
 {do:'put',what:'home',is:'sole'},{do:'put',what:'other',is:'workshop'},{do:'put',what:'begin',is:'basket'},{do:'put',what:'kitchen',at:[1,-4]},{do:'put',what:'table',is:'slab',at:[2,-3]},{do:'put',what:'wash',is:'bowl',at:[1,-1]},{do:'put',what:'privy',at:[-12,-9]},{do:'put',what:'june',is:'tent',at:[41,10]},{do:'put',what:'wood',is:'eave',at:[5,-3]},{do:'put',what:'lights',are:['lantern','window']},{do:'put',what:'mark',is:'date'},{do:'put',what:'notches',is:'grooves'},{do:'put',what:'earth',is:'ochre'},{do:'put',what:'timber',is:'oil'},{do:'put',what:'paint',is:'ox-red'},{do:'put',what:'cloth',are:['wool','moss','stripe']},{do:'put',what:'use',room:'S.hill',are:['cook','sit']},
 {do:'put',thing:'greyDoor',at:[2.4,1.3],rule:1,y:.74},{do:'put',thing:'oldBeam',at:[2.2,2],rule:6,y:2.01},{do:'put',thing:'tub',at:[8.4,-8.2],rule:5,y:-1.2}]
let goal
await part('a home with a glazed gable, one deed after the other',()=>{
 goal=build(found,HOME);const kinds=new Set(HOME.map(d=>d.do));same(plans.kinds.filter(k=>!kinds.has(k)),[],'kinds without a test')
 same([goal.sole.upper.kind,goal.sole.upper.pane.face,goal.sole.upper.mix],['stone','S.valley',{'S.field':'boards'}]);same(goal.sole.upper.faces,S.firm.faces);yes(!goal.sole.upper.frame&&goal.faggio.upper.kind==='boards','the frame is filled')
 const g=plans.GLASS['S.valley'],p=goal.sole.upper.pane;same([p.at,p.y,p.post,g.door],[[2.35,3.85],[.45,1.85],2.25,[.75,1.55]]);near(p.at[1]-p.at[0],1.5,1e-9);near(p.y[1]-p.y[0],1.4,1e-9);near(plans.GLASS['F.wood'].at[1]-plans.GLASS['F.wood'].at[0],1.5,1e-9)
 no(goal,{do:'leaf',slot:'S.field.eye',leaf:'pane',frame:'none'},true);no(apply(goal,[{do:'open',slot:'S.hill.hay',size:[1.1,1.35],sill:.75}]),{do:'leaf',slot:'S.hill.hay',leaf:'pane'},'one pane');no(goal,{do:'upper',face:'S.valley',kind:'boards'},true)
 yes(!goal.site.things.some(t=>t.thing==='paintedDoor'),'the door hangs and still leans');same(goal.site.things.filter(t=>t.thing==='tub').length,1)
 same(Object.keys(goal.sole),Object.keys(found.sole));same(Object.keys(goal.site),Object.keys(found.site));same(hash(found),hash(apply(found,[])));same(hash(apply(goal,[])),hash(goal),'laying nothing over it changes the record')
 // The record alone is enough to find a way there.
 const back=faults(goal);same(back.bad,[]);same(hash(back.plan),hash(goal));const kb=JSON.stringify(HOME.map((d,i)=>({n:i+1,day:20,by:1,...d}))).length/1024;yes(kb>1&&kb<8);return `${HOME.length} deeds, ${kb.toFixed(1)} kB with day and hand`
})
await part('fifty random orders',()=>{
 // Also with changes of mind at the same place, which keep their own order,
 // and with two fires, two beds and two props in one cabin.
 const all=[{do:'fire',room:'S.deep',kind:'little',at:[1,-2,1.5,-1.5],base:'ground'},{do:'bed',room:'S.hill',kind:'iron',at:[.7,-4,1.6,-2],wakes:'S.field.door'},{do:'prop',home:'faggio',at:[-6.2,-4.7],level:0},{do:'beam',home:'faggio',at:0,kind:'new'},{do:'open',slot:'S.hill.hay',size:[.9,1]},{do:'leaf',slot:'S.hill.hay',leaf:'plank'},{do:'skin',home:'sole',slabs:'0-40',mend:true,look:'part'},{do:'lime',face:'S.pass',depth:'dry'},{do:'open',slot:'S.pass.slit',size:[.45,.6]},{do:'close',slot:'S.pass.slit'},{do:'fire',room:'S.view',kind:'little',at:[2.8,-6.2,3.3,-5.65],base:'slabs'},...HOME,{do:'open',slot:'S.pass.slit',size:[.3,.6]},{do:'leaf',slot:'S.hill.hay',outer:'none'},{do:'fire',room:'S.view',kind:'none'}]
 const want=hash(apply(found,all)),lists=new Map();for(const d of all){const s=plans.spot(d);lists.has(s)?lists.get(s).push(d):lists.set(s,[d])}
 let moved=0
 for(let k=0;k<50;k++){const queues=[...lists.values()].map(l=>[...l]),out=[];while(queues.length){const i=floor(chance()*queues.length);out.push(queues[i].shift());if(!queues[i].length)queues.splice(i,1)}if(out.some((d,i)=>d!==all[i]))moved++;same(hash(apply(found,out)),want,'another order');same(hash(apply(found,trim(out))),want,'a trimmed list')}
 same(moved,50);const short=trim(all);yes(short.length<all.length&&!short.some(d=>d.size?.[1]===1),'nothing was dropped')
 yes(hash(apply(found,all.slice(0,-1)))!==want&&hash(goal)!==want,'the number does not see a change');return `${lists.size} places, ${all.length} deeds, ${short.length} after trimming`
})

await part('houses thrown together',async()=>{
 // Deeds in any order, as somebody without a plan would do them. Whatever was
 // possible has to come out the same trimmed, found again from the record
 // alone, and read from a card.
 const pit={do:'fire',room:'F.down',kind:'hearth',at:[-6.8,-5.3,-5.8,-4.3],base:'ground'},open=(slot,o)=>({do:'open',slot,size:[.1+(o.max[0]-.1)*chance(),.1+(o.max[1]-.1)*chance()].map(v=>round(v*100)/100),posts:true}),slots=[F,S].flatMap(c=>Object.entries(c.open)).filter(([,o])=>!Array.isArray(o.at))
 const more=[pit,{...pit,kind:'none'},{do:'floor',room:'F.up',kind:'planks',gap:[-7.25,-6.65,-5.2,-2.75]},{do:'floor',room:'F.up',kind:'planks'},{do:'floor',room:'S.view',kind:'planks',gap:[.55,-8.45,1.55,-7.45]},{do:'strip',home:'sole',slabs:'0-30'},{do:'strip',home:'sole'},{do:'frame',home:'sole',kind:'none'},{do:'frame',home:'faggio',kind:'none'},{do:'skin',home:'sole',under:'boards'},{do:'skin',home:'sole',mend:true},{do:'skin',home:'sole',look:'part'},{do:'skin',home:'faggio',slabs:'0-90'},{do:'skin',home:'faggio',moss:'brushed'},
  {do:'flue',home:'sole',kind:'none'},{do:'flue',home:'faggio',kind:'pipe',top:2.6,from:'up'},{do:'fire',room:'S.view',kind:'none'},{do:'bed',room:'S.view',kind:'none'},{do:'bed',room:'F.up',kind:'sack',at:[-7,-4,-6,-3],wakes:'F.valley.eye'},{do:'prop',home:'faggio',at:[-5.2,-4.7],level:1,gone:true},{do:'levels',home:'sole',kind:'slope'},{do:'water',end:'old-tap',gone:true},{do:'water',end:'trunk',gone:true},{do:'water',end:'tap',at:[1,-4.6],runs:false},{do:'join',kind:'sky'},{do:'front',gallery:null},{do:'plant',plant:'tree',kind:'none'},{do:'put',what:'lights',gone:true},{do:'put',what:'wash',gone:true},{do:'put',thing:'tub',gone:true},{do:'frame',room:'S.view',kind:'none'}]
 let done=0,refused=0;const pool=[...HOME,...more]
 for(let k=0;k<25;k++){
  const all=[];let kept=[],plan=found
  for(let i=0;i<110;i++){const r=chance(),[id,o]=slots[floor(chance()*slots.length)],d=r<.12?open(id,o):r<.18?{do:'close',slot:id}:r<.26?{do:'leaf',slot:id,leaf:['hole','plank','sash','pane'][floor(chance()*4)]}:pool[floor(chance()*pool.length)];if(may(plan,d)!==true){refused++;continue}all.push(d);kept=trim([...kept,d],plans.spot(d));plan=apply(found,kept);done++}
  same(hash(apply(found,all)),hash(plan),'trimmed on the way');const {bad,plan:again}=faults(plan);same(bad,[]);same(hash(again),hash(plan),'found again');same(hash((await keep.readCard(await keep.writeCard(kept))).plan),hash(plan),'read from a card')
 }
 return `25 houses, ${done} deeds done and ${refused} refused`
})

// ── Saving ───────────────────────────────────────────────────────────
// A shelf that remembers what was written to it.
const shelf=(first={})=>{const m=new Map(Object.entries(first)),wrote=new Set();return {m,wrote,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){wrote.add(k);m.set(k,String(v))},removeItem(k){wrote.add(k);m.delete(k)}}}
const OLD={'casa-dalpe.1':'{"old":1}','casa-dalpe.arrival.1':'{"old":2}','casa-dalpe.visit':'3','casa-dalpe.together.v1':'4'}
const untouched=box=>{for(const k in OLD)same(box.m.get(k),OLD[k],'the old game: '+k);for(const k of box.wrote)yes(k.startsWith(keep.KEY),'wrote '+k)}
await part('the cup test, as far as it goes without hands',()=>{
 const cups={seat:[25.4,ground(25.4,50.6)+.62,50.6],birch:[26.4,0,49.2]};for(const k of ['brow','flatStone','bendWood','bendMeadow','slabHeap','bench','cornerSole','passageHead','passageFoot','terrace','faggioUp','soleHill','soleView','faggioDown','soleDeep','soleLow','tub','secondStone']){const p=places.place(k);cups[k]=[p.x,p.y,p.z]}
 cups.birch[1]=ground(26.4,49.2);const box=shelf(OLD),a=keep.openStore({box});same(a.load(),false)
 a.put('car',{kind:'car',at:[25.4,ground(25.4,50.6),50.6],state:'fixed',by:'stone'})
 for(const [k,at] of Object.entries(cups))a.put('cup-'+k,{kind:'cup',at,turn:[0,.7071,0,.7071],state:'lying',on:k==='seat'?'car':undefined})
 for(let i=0;i<600;i++)a.tick(1/60);untouched(box);const b=keep.openStore({box});yes(b.load(),'nothing was saved');let far=0
 for(const [k,at] of Object.entries(cups)){const t=b.thing('cup-'+k);yes(t&&t.state==='lying',k);far=max(far,hypot(t.at[0]-at[0],t.at[1]-at[1],t.at[2]-at[2]))}
 yes(far<.02,'a cup moved by '+far);same(Object.keys(b.things).length,21);return `${Object.keys(cups).length} cups, moved at most ${(far*1000).toFixed(1)} mm`
})
// What hands were doing when the page was closed, for each of the 29 actions
// of the day: where somebody stood, what was in the hand and how far above the
// ground, and what stood half finished beside it.
const ACTIONS=[
 ['push ferns','passageHead',{},{}],['stand up','bench',{},{},.5],['carry the lamp','bendWood',{lantern:[.3,.9]},{}],
 ['take a thing','slabHeap',{slab:[.4,.35]},{}],['lift out of the trailer','car',{crate:[.6,1.1]},{}],['set down','terrace',{cup:[.3,.05]},{}],['set on the flame','bench',{moka:[.1,.5]},{ring:{lit:1}}],['hang on a nail','soleHill',{lantern:[.5,1.7]},{}],
 ['car door','car',{},{carDoor:{open:.4}}],['meadow door','soleHill',{},{meadowDoor:{open:.5}}],['shoulder against the door','terrace',{},{upperDoor:{open:.1}}],['sheet','cornerSole',{sheet:[.6,1.2,{hung:.5}]},{}],['barrow','bendMeadow',{barrow:[.9,.3]},{}],['tent rods','roundTent',{rod:[.5,.8]},{tent:{up:.5}}],['tent flap','roundTent',{},{tent:{up:1,flap:.4}}],['lamp glass and wick','faggioUp',{match:[.3,1]},{lantern:{glass:.7,lit:0}}],['cup to the mouth','bench',{cup:[.05,1.2,{full:.6}]},{}],
 ['fill at the canister','bench',{moka:[.3,.4,{water:.5}]},{canister:{full:.9,tap:1}}],['screw the moka','bench',{mokaTop:[.2,.9]},{moka:{turns:.5}}],['pour','bench',{moka:[.2,.6,{full:.5}]},{cup:{full:.5}}],['wick','faggioDown',{},{lantern:{wick:.4,lit:1}}],
 ['match','bench',{match:[.2,.9,{burnt:.3}]},{ring:{lit:0}}],['spoon','bench',{spoon:[.2,.8,{coffee:1}]},{}],['broom','faggioUp',{broom:[.6,.5]},{}],['pan','cornerSole',{pan:[.4,.8]},{}],['rinse','deadTap',{pan:[.3,.6,{dirt:.5}]},{}],['palm along the beam','soleDeep',{},{}],
 ['sit','car',{},{},.6],['lie','roundTent',{},{},.3]]
await part('saved in the middle of every action',()=>{
 same(ACTIONS.length,29)
 for(const [what,spot,held,beside,above=0] of ACTIONS)for(const more of [[],[{do:'open',slot:'S.hill.hay',size:[1.1,1.35],sill:.75},{do:'leaf',slot:'F.pass.door',leaf:'plank'}]]){
  const box=shelf(OLD),a=keep.openStore({box}),j=startJourney(),p=places.place(spot);for(const d of more)same(a.deed({...d,by:1}),true)
  j.worked(3);for(let i=0;i<300;i++)j.tick(1/30);a.days=j.keep();a.walk={...p,y:p.y+above,yaw:1.2,pitch:-.1}
  for(const [id,[dx,up,own]] of Object.entries(held))a.put(id,{kind:id,at:[p.x+dx*.8,p.y+up,p.z+dx*.6],turn:[.1,.2,.3,.9],state:'held',held:1,keep:own})
  for(const [id,own] of Object.entries(beside))a.put(id,{kind:id,at:[p.x-.3,p.y,p.z+.2],state:'lying',keep:own})
  a.write();untouched(box)
  const b=keep.openStore({box});same(b.load(),true,what);const w=b.walk,on=standing(w.x,w.y,w.z)
  yes(hypot(w.x-p.x,w.z-p.z)<.01&&!site.lost(w.x,w.y,w.z)&&on.surface!=='wall',what+': nowhere to stand');near(on.y,w.y,1e-3,what+' stands in the air')
  for(const id of [...Object.keys(held),...Object.keys(beside)]){
   const t=b.thing(id);yes(t&&t.state!=='held'&&t.held===null,`${what}: ${id} is still in a hand`);yes(!site.lost(...t.at)&&hypot(t.at[0]-w.x,t.at[2]-w.z)<1.2&&abs(t.at[1]-w.y)<1.2,`${what}: ${id} is out of reach`)
   if(held[id]){const s=standing(t.at[0],t.at[1],t.at[2],.01);near(s.y,t.at[1],2e-3,`${what}: ${id} hangs in the air`);yes(s.surface!=='wall',id+' in a wall')}
   same(t.keep,(held[id]?.[2])??beside[id],what+' forgets how far it was')
  }
  same(hash(b.plan),hash(a.plan));same(b.deeds.length,more.length);const k=startJourney({kept:b.days});near(k.now.at,j.now.at,1e-9);k.worked(9);for(let i=0;i<9000;i++)k.tick(1/30);yes(k.now.at>=1,what+': the day does not go on')
  // Saving what was loaded changes nothing any more.
  b.write();const c=keep.openStore({box});c.load();same(c.text(),b.text(),what+' is not steady')
 }
 site.follow(found)
})
await part('saving goes wrong, and nothing is lost by it',async()=>{
 const box=shelf(OLD),a=keep.openStore({box});assert.throws(()=>a.deed({do:'close',slot:'S.pass.slit'}),/by/);same(a.deed({do:'close',slot:'S.pass.slit',by:1}),true);same(a.deed({do:'close',slot:'S.pass.slit',by:1}),'filled')
 let heard=0;a.hear(d=>heard=d.n);same(a.deed({do:'open',slot:'S.pass.slit',size:[.3,.6],by:2}),true);same([a.deeds.length,heard,a.deeds[0].by],[1,2,2]);same(box.m.has(keep.KEY),false,'written at once');a.tick(.3);a.tick(.3);yes(box.m.has(keep.KEY),'not written after half a second')
 // A door that was a thing hangs in the wall and no longer leans about.
 a.put('greyDoor',{kind:'door',at:[1,0,-1.2],state:'leaning'});a.deed({do:'leaf',slot:'S.pass.door',leaf:'plank',from:'greyDoor',by:1});same(a.thing('greyDoor'),null)
 // Fallen off the world, fixed by nothing, standing on something that is gone.
 a.put('stone',{kind:'stone',at:[5,-40,5],state:'lying'});a.put('far',{kind:'cup',at:[300,2,5],state:'fixed',by:'peg'});a.put('loose',{kind:'board',at:[7,1,5],state:'fixed'});a.put('jar',{kind:'jar',at:[2,.9,.2],on:'nothing',state:'lying'});a.put('hat',{kind:'hat',at:[-7.6,1.2,-5],state:'held',held:1});a.walk={x:-5,y:-.75,z:-5}
 same(a.thing('loose').state,'leaning');a.write();const b=keep.openStore({box});b.load();near(b.thing('stone').at[1],ground(5,5),.002);yes(site.within(b.thing('far').at[0],5)&&b.thing('far').state==='leaning','the far cup');same(b.thing('jar').on,undefined);near(b.thing('hat').at[1],-.75,1e-3,'a hand reached into the wall')
 same([b.walk.level,b.walk.room],[1,'F.up']);same(b.thing('constructor'),null);same(b.put('__proto__',{kind:'x',at:[0,0,0]}),null)
 // Torn text is laid aside; a full or missing shelf is said, not thrown.
 const torn=shelf({[keep.KEY]:'{"v":1,"deeds":['});same(keep.openStore({box:torn}).load(),false);same(torn.m.get(keep.KEY+'.torn'),'{"v":1,"deeds":[')
 const odd=shelf({[keep.KEY]:JSON.stringify({v:1,deeds:[{do:'close',slot:'S.pass.slit',by:1,n:1},{do:'fly'},7,null],things:{a:null,b:{kind:'cup',at:[1,2]},c:{kind:'cup',at:[7,1,5]}},walk:{x:'a'}})}),o=keep.openStore({box:odd});same(o.load(),true);same([o.deeds.length,Object.keys(o.things)],[1,['c']])
 const full=keep.openStore({box:{getItem:()=>null,setItem(){throw Object.assign(Error('full'),{name:'QuotaExceededError'})},removeItem(){}}});full.deed({do:'close',slot:'S.pass.slit',by:1});same(full.write(),false);same(full.trouble,'QuotaExceededError');const none=keep.openStore({box:null});same([none.load(),none.write()],[false,false])
 same([keep.oldGame(shelf(OLD)),keep.oldGame(shelf()),keep.oldGame(null)],[true,false,false]);untouched(box);site.follow(found)
})
await part('floors follow the deeds',()=>{
 // Whoever asks standing gets the house of today, right after the deed and
 // after loading, without telling anybody.
 const box=shelf(),a=keep.openStore({box}),at=(x,y,z,id,h,surface)=>{const s=standing(x,y,z,0);same([s.id,s.surface],[id,surface],`at ${x}, ${z}`);near(s.y,h,1e-9,id)}
 at(1,0,-8,'S.view',0,'wood');at(2,-2.3,-3,'S.deep',-2.35,'soil');at(-5,-2.8,-5,'F.down',-2.8,'stone');at(2,3,-.1,'S.wall',site.wallHead(S,2,-.1),'wall');at(.2,3,-6.5,'S.wall',site.wallHead(S,.2,-6.5),'wall')
 const deeds=[{do:'floor',room:'S.view',kind:'larch',gap:[.55,-8.45,1.55,-7.45]},{do:'floor',room:'S.deep',kind:'slabs'},{do:'open',slot:'S.hill.hay',size:[1.1,1.35],sill:.75},...strip('sole'),...strip('faggio'),{do:'close',slot:'F.pass.stable'},{do:'leaf',slot:'F.valley.low',leaf:'hole'},{do:'floor',room:'F.up',kind:'planks',fill:{y:-.7,drain:'F.valley.low',struts:[-5.8,-4.6]}}]
 for(const d of deeds)same(a.deed({...d,by:1}),true,JSON.stringify(d))
 for(const turn of ['at once','after loading']){
  if(turn!=='at once'){a.write();site.follow(found);same(keep.openStore({box}).load(),true)}
  at(1,0,-8,'S.low',-2.35,'stone');at(2,0,-8,'S.view',0,'wood');at(2,-2.3,-3,'S.deep',-2.35,'stone');at(2,1,-.1,'S.hill.hay',.75,'stone');at(.2,3,-6.5,'S.wall',S.firm.y,'wall');at(-5,-.6,-5,'F.up',-.7,'soil')
 }
 site.follow(found)
})
await part('a whole house through the store, and a long life',async()=>{
 const box=shelf(OLD),a=keep.openStore({box}),again=()=>{a.write();const b=keep.openStore({box});same(b.load(),true);return b}
 for(const d of HOME)same(a.deed({...d,by:1}),true,JSON.stringify(d));same(hash(a.plan),hash(goal));let b=again();same(hash(b.plan),hash(goal),'the loaded house');same(b.deeds,a.deeds)
 // Years later: more than a thousand deeds were done, and more than a thousand
 // days have passed.
 a.days={day:1203};for(let i=0;i<1100;i++)a.deed({do:'put',what:'lights',are:[i%2?'lantern':'window'],by:1});a.deed({do:'close',slot:'S.pass.slit',by:2});yes(a.deeds.at(-1).n>1100&&a.deeds.at(-1).day===1203,'it does not count on');b=again();same([hash(b.plan),b.deeds.length,b.deeds.at(-1)],[hash(a.plan),a.deeds.length,a.deeds.at(-1)],'a long life')
 // How a thing is turned, and lime when the nights are cold.
 const t=a.put('board',{kind:'board',at:[7,1,5],turn:[.5,.5,-.5,.5],state:'leaning'});same(again().thing('board'),t);same(t.turn,[.5,.5,-.5,.5])
 same([a.deed({do:'lime',face:'F.wood',depth:'flush',by:1},{month:1}),a.deed({do:'lime',face:'F.wood',depth:'flush',by:1},{month:6})],['frost',true])
 // Deeds that lack their place, and a word where a number should be: the rest
 // of the house still stands.
 const bad=shelf({[keep.KEY]:JSON.stringify({v:1,deeds:[{do:'put',what:'use',room:'S.hill'},{do:'put',what:'use',are:['cook']},{do:'fire',room:'S.view',kind:'little'},{do:'bed',room:'S.view',kind:'plain'},{do:{},slot:'S.pass.slit'},{do:'close',slot:'S.pass.slit',by:1,n:'x',day:-3}],things:{},walk:{x:2,y:0,z:-3,yaw:{toString:1},pitch:'x'}})}),c=keep.openStore({box:bad});same(c.load(),true);same(c.deeds,[{do:'close',slot:'S.pass.slit',by:1}]);same([c.walk.yaw,c.walk.pitch,c.walk.room],[0,0,'S.hill']);same(may(c.plan,{do:'bed',room:'S.view',kind:'plain',at:[.7,-8.3,1.6,-6.3],wakes:'S.field.eye'}),true)
 site.follow(found)
})
await part('a home as a line of text',async()=>{
 const card=await keep.writeCard(HOME.map((d,i)=>({n:i+1,day:3,by:7,...d})));yes(/^z[\w-]+$/.test(card),'letters');yes(card.length<5*1024,'longer than 5 kB: '+card.length);const back=await keep.readCard(card);same(hash(back.plan),hash(goal));yes(back.deeds.every(d=>d.by===undefined&&d.day===undefined&&d.n===undefined),'the card tells who and when')
 const text=new TextDecoder().decode(await new Response(new Blob([Buffer.from(card.slice(1),'base64url')]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());yes(!/"(by|day|n)":/.test(text),'who and when stands in the letter')
 const wrap=v=>'p'+Buffer.from(JSON.stringify(v)).toString('base64url');same(hash((await keep.readCard(wrap([1,HOME]))).plan),hash(goal))
 for(const bad of [null,7,'','z','zzzz','p!!',card.slice(0,-9),'z'+card.slice(5),wrap(3),wrap([2,HOME]),wrap([1,[]]),wrap([1,[{do:'fly'}]]),'p'+'A'.repeat(6e4),wrap([1,Array(700).fill(HOME[0])])])same(await keep.readCard(bad),null,'reads nonsense')
 const part=await keep.readCard(wrap([1,[{do:'close',slot:'S.pass.slit',by:'<b>',extra:'<script>'},{do:'open',slot:'S.hill.hay',size:[9,9]},{do:'put',thing:'<img>',at:[0,0],rule:1}]]));same(part.deeds,[{do:'close',slot:'S.pass.slit'}])
 return `${HOME.length} deeds in ${card.length} letters`
})

// ── Days ─────────────────────────────────────────────────────────────
const run=(j,seconds,more)=>{for(let i=0;i<seconds*10;i++)j.tick(.1,more)}
await part('the light waits',()=>{
 const j=startJourney(),is={};for(const [k,groups] of Object.entries(LIGHT))for(const p of groups.flat()){is[k+'.'+p]=false;j.wait(k+'.'+p,()=>is[k+'.'+p])}
 same([j.now.day,j.now.month,j.now.light],[1,10,'morning']);run(j,600);same(j.now.light,'morning','time passes by itself');j.worked(30);run(j,3600);same([j.now.light,j.now.at,j.now.stands],['gold',1,true])
 // The first gold light: a cup drunk, and the lantern at the houses.
 const h=j.now.hour;is['gold.cup']=true;run(j,1200);same(j.now.at,1,'gold goes on without the lantern');is['gold.cup']=false;const lantern={at:[26,50]};j.wait('gold.lantern',()=>places.toHouses(...lantern.at)<=places.NEAR);run(j,60);same(j.now.at,1);same(j.missing('gold'),['lantern']);near(j.now.hour,h,1e-9,'the hour runs on')
 // Saved while it stands, it still knows about the cup.
 const k=startJourney({kept:JSON.parse(JSON.stringify(j.keep()))});for(const id in is)k.wait(id,()=>is[id]);run(k,300);same(k.now.at,1);is['gold.lantern']=true;run(k,5);yes(k.now.at>1,'a loaded day forgot the cup')
 lantern.at=[-1.3,1.2];run(j,300);same([j.now.light,j.now.at],['evening',2]);run(j,3600);same(j.now.at,2,'evening does not wait');is['evening.in']=true;run(j,3600);same([j.now.light,j.now.at],['blue',3],'the blue hour does not stand still');is['blue.light']=true;let t=0;while(j.now.at<4&&t<1e3){j.tick(.1);t+=.1}same(j.now.light,'night');yes(t<120,'night comes slowly')
 // Work: one large piece or three small ones, and sitting counts as well.
 for(const pieces of [[9],[3,3,3]]){const d=startJourney({kept:{day:2}});for(const m of pieces){run(d,60);yes(d.now.at<1.99,'too early');d.worked(m)}let n=0;while(d.now.at<2&&n++<900)d.tick(.1);same(d.now.at,2,'evening is not reached');let s=0;while(d.now.at<4){d.tick(.1);s+=.1}near(s/60,3.4,.2,'minutes from evening to night')}
 const s=startJourney({kept:{day:3}});run(s,9*60+40,{sitting:true});yes(s.now.at>=2,'sitting does not pass the time');same(startJourney({kept:{day:2}}).missing('gold').length,2);const g=startJourney({kept:{day:2}});g.wait('gold.cup',()=>false);g.wait('gold.lantern',()=>false);g.worked(9);run(g,90);same(g.now.at>=2,true,'gold waits on the second day')
 let last=0;const d=startJourney({kept:{day:9,nights:8}});for(let i=0;i<6000;i++){d.worked(.05);d.tick(.1);yes(d.now.hour>=last-1e-9,'the clock runs backwards');last=d.now.hour}
})
await part('nights and seasons',()=>{
 // How long the pictures last when everybody does what the drawings expect.
 const j=startJourney(),want=[['autumn',8],['winter',12],['spring',6],['summer',12],['autumn',7],['winter',7]],is={snow:0,winter:0,spring:0,summer:0,autumn:0},say=[];let n=0,s=0
 for(const id of ['snow.door','snow.stove','snow.wood'])j.wait(id,()=>is.snow);j.wait('winter.warm',()=>is.winter);j.wait('spring.water',()=>is.spring);j.wait('summer.supper',()=>is.summer);j.wait('summer.roof',()=>is.summer);j.wait('autumn.wood',()=>is.autumn)
 const early={snow:1,winter:4,spring:2,summer:1,autumn:1};for(const [name,nights] of want){same(j.now.season,name);const key=s===0?'snow':name;let first=j.now.month;for(let i=1;i<=nights;i++){is[key]=i>nights-early[key]?1:0;run(j,1);const r=j.night();n++;same(r.turned,i===nights,`${name} after ${i} nights`);same(r.snow,s===0&&i===nights)}is[key]=0;s++;say.push(`${name} ${nights} from month ${first.toFixed(1)}`)}
 same(n,52);same([j.now.season,j.now.year],['spring',2]);near(j.now.month,4,.01)
 // Alone: help after the eighth night, snow after the tenth, never before six.
 const a=startJourney(),log=[];let nights=0;for(const id of ['snow.door','snow.stove','snow.wood'])a.wait(id,()=>id==='snow.wood');for(;;){const r=a.night();nights++;if(r.help)log.push(nights,r.help);if(r.turned){log.push(nights,r.snow);break}}same(log,[8,['door','stove'],10,true])
 const b=startJourney();b.wait('snow',()=>true);let k=0;while(!b.night().turned)k++;same(k+1,6);for(const [large,cap] of [[false,14],[true,20]]){const c=startJourney({kept:{season:1,day:9}});c.wait('large',()=>large);let k=0;while(!c.night().turned)k++;same(k+1,cap)}
 // A sheet that was taken down again does not close the doorway; a stove that
 // has burned has burned.
 const c=startJourney({kept:{nights:6,day:7}});let door=true,burn=true;c.wait('snow.door',()=>door);c.wait('snow.stove',()=>burn);c.wait('snow.wood',()=>true);run(c,2);burn=false;door=false;same(c.night().turned,false);door=true;same(c.night().turned,true)
 // Four nights in the warm place need not follow each other.
 const w=startJourney({kept:{season:1,day:9}});let warm=0;w.wait('winter.warm',()=>warm++%2===0);let m=0;while(!w.night().turned)m++;same(m+1,7)
 // Eight seasons in which nothing is waited for, and eight in which nothing is
 // done: the month of every night.
 const months=ready=>{const y=startJourney(),l=[];if(ready)for(const n of ['snow.door','snow.stove','snow.wood','winter.warm','spring.water','summer.supper','summer.bed','summer.roof','autumn.slabs','autumn.harvest','autumn.wood'])y.wait(n,()=>true);for(let turns=0,i=0;turns<8&&i<200;i++){if(y.night().turned)turns++;l.push(y.now.month.toFixed(3))}return l.join()}
 same(plans.stamp(months(true)+';'+months(false)),YEARS,'a month has moved; if that was meant, the first number is the new one')
 // Nights and days that add up are still known after a break in between.
 for(const [season,name,need] of [[1,'winter.warm',4],[2,'spring.water',2]]){
  let y=startJourney({kept:{season,day:9}}),on=true;y.wait(name,()=>on);for(let i=0;i<need;i++)y.night();on=false
  y=startJourney({kept:JSON.parse(JSON.stringify(y.keep()))});y.wait(name,()=>on);let k=need;while(!y.night().turned)k++;same(k+1,6,name+' is forgotten')
  const less=startJourney({kept:{season,day:9}});let n=0;less.wait(name,()=>n<need);do n++;while(!less.night().turned);same(n,14,name+' is enough too early')
 }
 // The key in the car: January, at night. Later it simply ends a season.
 const d=startJourney({kept:{day:3,nights:2}});const r=d.drive();same([r.season,r.snow,d.now.light,d.now.month],['winter',true,'night',1]);d.night();d.drive();same([d.now.season,d.now.light],['spring','morning'])
 // Any hour is good enough for a bed, and a new day begins in the morning.
 const e=startJourney();e.worked(2);run(e,20);e.night();same([e.now.day,e.now.at,e.now.light],[2,0,'morning']);let heard='';e.hear(x=>heard+=x+' ');e.drive();yes(/season/.test(heard)&&/night/.test(heard),'nobody is told')
 return say.join(', ')
})

// ── Against the drawings ─────────────────────────────────────────────
const design=process.env.CASA_DESIGN||process.argv[2]
if(!design)console.log('SKIP the drawings: no folder was given, so the first slope program and the finished homes were not compared')
else await part('the drawings',async()=>{
 const first=await import(pathToFileURL(design+'/trials/final/site.mjs'));let worst=0;for(let i=0;i<2e5;i++){const x=-40+102*chance(),z=-70+138*chance();worst=max(worst,abs(first.ground(x,z)-ground(x,z)))}yes(worst<.005,'the slope is '+worst+' off')
 const text=readFileSync(design+'/BUILD.md','utf8'),table=JSON.parse(text.split('```json site-heights')[1].split('```')[0]);for(const [z,row] of Object.entries(table.H))row.forEach((y,i)=>near(ground(table.X[i],+z),y,1e-9,`table ${table.X[i]},${z}`))
 const homes=JSON.parse(readFileSync(design+'/homes.json','utf8')),bare=v=>Array.isArray(v)?v.map(bare):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>k!=='note').map(([k,x])=>[k,bare(x)])):v
 same(bare(homes.found),found,'the found state');same(JSON.stringify(bare(homes.found)),JSON.stringify(found),'its order');const say=[]
 for(const r of [...Object.values(homes.homes),homes.also.nearest]){
  const {bad,deeds,plan}=faults(r,{all:false}),card=await keep.writeCard(deeds),kb=JSON.stringify(deeds.map((d,i)=>({n:i+1,day:20,by:1,...d}))).length/1024
  same(hash(plan,'things'),hash(apply(r,[]),'things'),r.name+' cannot be built from its deeds');same(hash(apply(found,trim(deeds))),hash(plan),r.name+' trimmed')
  for(const t of r.site.things)yes(plan.site.things.some(u=>u.thing===t.thing&&u.rule===t.rule&&u.at.join()===t.at.join()),r.name+' lacks '+t.thing)
  for(const c of [r.faggio,r.sole])for(const b of c.beds)yes(!['filled','shut'].includes(plans.slotOf(r,b.wakes).leaf),`${r.name}: the bed wakes to a wall`)
  // One record breaks a rule: a cooking stove on slabs, without a pier.
  same(bad.map(([w,d])=>w+' '+d.room),r.name==='box'?['pier S.hill']:[],r.name);say.push(`${r.name} ${deeds.length} deeds ${kb.toFixed(1)} kB card ${(card.length/1024).toFixed(1)}`)
 }
 return `slope at most ${worst.toExponential(1)} m off; ${say.join(', ')}`
})
console.log(`${failed.length?'FAIL':'PASS'} ${checks} checks in ${((performance.now()-began)/1000).toFixed(1)} s`+(failed.length?', failed: '+failed.join('; '):''))
process.exitCode=failed.length?1:0
