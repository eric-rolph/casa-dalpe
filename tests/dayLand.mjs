// node tests/dayLand.mjs      ground and boxes of the new entry, by their owner
import v8 from 'node:v8'
import vm from 'node:vm'
import {T,site,found,world,makers,check,done} from './stub/day.mjs'
import {rays} from './stub/rays.mjs'
import {FACES,lay,slopes,SPOT,there} from '../src/slabs.js'
import {apply,may,slotOf} from '../src/plans.js'
import * as places from '../src/places.js'
import {finish,houses} from '../src/day/houses.js'
import {air,make} from '../src/day/landscape.js'
// The land and the houses with what lay there on the first day. The later parts
// have suites of their own, and are neither ground nor wall.
for(const k of ['road','winter','dwelling','path','table','company','joins','tandem'])delete makers[k]
const w=world(null,{box:null}),{abs,atan2,cos,hypot,max,min,PI,sin,tan}=Math,RAD=PI/180,EYE=1.635,homes=['faggio','sole'],{pictures,path,spots}=places,L={faggio:'F',sole:'S'}
w.tick(1/60);finish(w)
const all=[];w.scene.traverse(o=>{if(o.isMesh)all.push(o)})
const cm=v=>(100*v).toFixed(1)+' cm',tris=o=>(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3,group=(o,n)=>{for(;o;o=o.parent)if(o.name===n)return true;return false}
// The corners of a mesh where they stand in the world, three to a triangle.
const corners=o=>{o.updateWorldMatrix(true,false);const p=o.geometry.attributes.position,ix=o.geometry.index?.array,n=ix?ix.length:p.count,out=[],v=new T.Vector3();for(let i=0;i<n;i++){v.fromBufferAttribute(p,ix?ix[i]:i).applyMatrix4(o.matrixWorld);out.push([v.x,v.y,v.z])}return out}
const gap=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],minus=(a,b)=>a.map((v,i)=>v-b[i])
const bare=w.scene,only=f=>rays(bare,f)
const doorless=o=>!/^Door |^Loose/.test(o.name)
// What stands before the body of a wall is open behind, and so are lime and
// webs. tests/dayHouse.mjs looks at them. Here the bodies count.
const skin=o=>/^Stones [FS]|^Rubble|^Old lime|^Webs/.test(o.name)
// Closed: each edge is walked once in both directions.
function open(list){
 const seen=new Map(),key=p=>p.map(v=>Math.round(v*5000)).join()
 for(const p of list)for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){const a=key(p[i+k]),b=key(p[i+(k+1)%3]);if(a===b)continue;const s=a<b?1:-1,e=s>0?a+' '+b:b+' '+a;seen.set(e,(seen.get(e)||0)+s)}
 return [...seen].filter(([,n])=>n)
}
// Two faces in one plane that look the same way and lie on each other. Slabs
// are split by hand and lie as they come: there a thumb's breadth is let pass.
function doubled(list){
 const planes=new Map(),out=[]
 for(const [name,p] of list)for(let i=0;i<p.length;i+=3){
  const n=gap(minus(p[i+1],p[i]),minus(p[i+2],p[i])),l=hypot(...n);if(l<1e-6)continue
  const u=n.map(v=>v/l),d=u[0]*p[i][0]+u[1]*p[i][1]+u[2]*p[i][2],key=u.map(v=>Math.round(v*400)).join()+' '+Math.round(d*1500);if(!planes.has(key))planes.set(key,[]);planes.get(key).push([name,p.slice(i,i+3),u])
 }
 for(const g of planes.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
  const [m,a,u]=g[i],[n,b]=g[j],k=abs(u[0])>.6?[1,2]:abs(u[1])>.6?[0,2]:[0,1],flat=t=>{const q=t.map(p=>[p[k[0]],p[k[1]]]),s=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);return s<0?[q[0],q[2],q[1]]:q}
  let q=flat(a);const c=flat(b)
  for(let e=0;e<3&&q.length;e++){const [p0,p1]=[c[e],c[(e+1)%3]],side=p=>(p1[0]-p0[0])*(p[1]-p0[1])-(p1[1]-p0[1])*(p[0]-p0[0]),r=[];for(let i=0;i<q.length;i++){const s=q[i],t=q[(i+1)%q.length],a=side(s),b=side(t);if(a>=0)r.push(s);if(a*b<0){const f=a/(a-b);r.push([s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f])}}q=r}
  let area=0;for(let i=1;i<q.length-1;i++)area+=((q[i][0]-q[0][0])*(q[i+1][1]-q[0][1])-(q[i][1]-q[0][1])*(q[i+1][0]-q[0][0]))/2
  if(area>(/^Slabs/.test(m)?6e-4:1e-4))out.push(`${m} and ${n} lie on each other at ${a[0].map(v=>v.toFixed(2))}, ${(1e4*area).toFixed(0)} cm2`)
 }
 return out
}
const walls=(home,s=w)=>{const out=[];s.scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('Wall '+L[home])&&!/cross/.test(o.name))out.push(o)});return out}
const inside=home=>all.filter(o=>group(o,'Grey '+home))
// Where a wall lies: a point in it from its place along, its height and depth.
function face(home,name){const c=found[home],[a,b,p,q]=c.box;return name==='hill'?(u,y,d)=>[u,y,q-d]:name==='valley'?(u,y,d)=>[u,y,b+d]:name==='in'?(u,y,d)=>[u,y,c.cross.z[1]-d]:name==='wood'||name==='pass'&&home==='sole'?(u,y,d)=>[a+d,y,u]:(u,y,d)=>[p-d,y,u]}
const way=(P,...d)=>{const o=P(0,0,0),q=P(...d);return minus(q,o)}

{
 // The ground that is drawn is the one that everybody asks for.
 const wrong=[],o=w.find('Grey ground'),p=o.geometry.attributes.position,{x:[x0,x1],z:[z0,z1]}=site.limits,s=only(m=>m===o),both=only(m=>/^G.*ground|^Ground/.test(m.name));let worst=0,holes=0,n=0,between=0
 for(const i of o.geometry.index.array)worst=max(worst,abs(p.getY(i)-site.ground(p.getX(i),p.getZ(i))))
 if(worst>1e-5)wrong.push(`a corner of the mesh lies ${worst.toFixed(3)} m off`)
 // Between the corners it is flat. The cut under a cabin is open.
 for(let i=0;i<9000;i++){
  const x=x0+.01+(x1-x0-.02)*((i*.618034)%1),z=z0+.01+(z1-z0-.02)*((i*.754878)%1),h=s.cast(x,40,z,0,-1,0),cut=site.cuts().some(({box:[a,b,c,d]})=>x>a&&x<c&&z>b&&z<d)
  if(!h!==cut){holes++;continue}
  if(h){n++;between=max(between,abs(40-h.t-site.earth(x,z)))}
 }
 if(holes)wrong.push(holes+' places have a hole, or none where the cabin is cut in');if(between>.045)wrong.push(`between the corners it is ${between.toFixed(3)} m off`)
 // It goes on beyond the limits without a gap.
 for(let i=0;i<400;i++){const t=i/400*2*PI,x=12+90*cos(t),z=14+90*sin(t);if(!both.cast(x,90,z,0,-1,0)){wrong.push('beyond the limits there is a hole');break}}
 for(const [x,z] of [[x0,3],[x1,3],[10,z0],[10,z1]])for(const e of [-1e-4,1e-4])if(!both.cast(x+(x===10?0:e),90,z+(x===10?e:0),0,-1,0))wrong.push('the ground gapes at the limits')
 check('the grey ground is the slope of site.js',wrong,`${tris(o)} triangles, at most ${(1000*between).toFixed(0)} mm off at ${n} places`)
}
{
 // Closed masonry, one skin, turned outward.
 const wrong=[];let n=0,edges=0
 for(const home of homes){
  const list=walls(home).map(corners),bad=open(list);n+=list.reduce((n,p)=>n+p.length/3,0);if(bad.length)wrong.push(`${home}: ${bad.length} edges are open, the first at ${bad[0][0].split(' ').map(s=>s.split(',').map(v=>v/5000)).join(' to ')}`)
  let v=0;for(const p of list)for(let i=0;i<p.length;i+=3){const c=gap(p[i+1],p[i+2]);v+=(p[i][0]*c[0]+p[i][1]*c[1]+p[i][2]*c[2])/6}
  if(!(v>10))wrong.push(home+' is turned inside out: '+v.toFixed(1)+' m3')
 }
 for(const o of all)if(/^(Wall S.cross|Floor|Poles|Bedding|Slabs|Door|Loose|Terrace|Bench|Step|Passage|Flat|Tub|Slab heap|Spring|Dead|Torn)/.test(o.name)){const bad=open([corners(o)]);edges++;if(bad.length&&o.name!=='Torn cloth')wrong.push(`${o.name}: ${bad.length} edges are open`)}
 check('the walls of a cabin are one closed skin, and every other piece too',wrong,`${n} triangles in the walls, ${edges} other pieces`)
 const twice=homes.flatMap(h=>doubled(inside(h).filter(o=>!/^Slabs|^Torn/.test(o.name)&&!skin(o)).map(o=>[o.name,corners(o)]))).concat(doubled(all.filter(o=>group(o,'Stones about')||/^Wall|^Cut/.test(o.name)).map(o=>[o.name,corners(o)])),doubled(all.filter(o=>/^Slabs/.test(o.name)).map(o=>[o.name,corners(o)])))
 check('no face lies on another',twice.filter((s,i,a)=>a.findIndex(t=>t.split(' at ')[0]===s.split(' at ')[0])===i),twice.length?twice.length+' pairs':'')
}
const solid=only(o=>doorless(o)&&!skin(o)&&!/^Fog|^Window/.test(o.name)),masonry=only(o=>/^Wall/.test(o.name))
{
 // Measures. In the middle of each opening one looks to all four sides.
 const wrong=[];let n=0,worst=0
 const near=(what,is,want)=>{n++;worst=max(worst,abs(is-want));if(!(abs(is-want)<=.01))wrong.push(`${what}: ${is.toFixed(3)} instead of ${want.toFixed(3)}`)}
 for(const home of homes){
  const c=found[home],[a,b,p,q]=c.box
  for(const [id,o] of Object.entries({...c.open,...c.cross?.open})){
   if(Array.isArray(o.at))continue
   const P=face(home,id.split('.')[1]),y=o.sill+o.size[1]/2,at=d=>P(o.at,y,d),out=way(P,0,0,-1),h=(d,dir)=>masonry.cast(...at(d),...way(P,...dir))?.t
   if(o.leaf==='filled'){if([[.03,.03],[-.05,.02],[.01,-.07],[.06,-.05],[-.02,.09]].filter(([e,f])=>!masonry.cast(...P(o.at+e,y+f,-1),...out.map(v=>-v),2.4)).length>1)wrong.push(id+' is open')
    for(const e of [-.06,.6]){near(id+' left',masonry.cast(...P(o.at,o.sill+o.size[1]+.04,e<0?-.4:c.wall+.4),...(e<0?out.map(v=>-v):out))?.t??9,.385)}continue}
   for(const d of [.06,.27,(id[2]==='i'?.45:.55)-.06]){near(id+' to the left',h(d,[-1,0,0]),o.size[0]/2);near(id+' to the right',h(d,[1,0,0]),o.size[0]/2);near(id+' head',h(d,[0,1,0]),o.size[1]/2);near(id+' sill',h(d,[0,-1,0]),o.size[1]/2)}
   if(o.leaf!=='bar'&&masonry.cast(...at(-.5),...out.map(v=>-v),1.4))wrong.push(id+' is not free')
  }
  // Outside, inside, floors, wall heads.
  const m=(a+p)/2,k=(b+q)/2,y=c.floors[1]+.42
  for(const [x,z,dx,dz,want] of [[a-2,k-1.7,1,0,2],[p+2,k-1.7,-1,0,2],[m+1.4,b-2,0,1,2],[m+1.4,q+2,0,-1,2]])near(`${home} from outside`,masonry.cast(x,y,z,dx,0,dz)?.t,want)
  for(const [name,r] of Object.entries(c.rooms)){
   const [x0,z0,x1,z1]=r.box,u=(x0+x1)/2+.11,v=(z0+z1)/2+.07,h=c.floors[r.level]+.75

   // On the highest of five places, for a floor of stones has joints.
   near(L[home]+'.'+name+' floor',min(...[[0,0],[.03,0],[-.03,0],[0,.04],[0,-.04]].map(([e,f])=>solid.cast(u+e,h,v+f,0,-1,0)?.t??9)),.75)
   for(const [dx,dz,want] of [[1,0,x1-u],[-1,0,u-x0],[0,1,z1-v],[0,-1,v-z0]]){const g=masonry.cast(u+(dz?.55:0),c.floors[r.level]+(home==='sole'?1.9:1.85),v-(dx?.62:0),dx,0,dz);near(`${L[home]}.${name} ${dx||dz>0?'+':'-'}`,g?.t,want)}
  }
  for(const [x,z] of [[a+.1,k+1.1],[p-.1,k+1.1],[m+.7,b+.2],[m-1,q-.2],[a+.4,k-1.9]])near(home+' wall head',8-masonry.cast(x,8,z,0,-1,0)?.t,site.wallHead(c,x,z))
 }
 check('openings, rooms, floors and wall heads are those of the plan',wrong.slice(0,12),`${n} measures, at most ${(1000*worst).toFixed(1)} mm off`)
}
{
 // A floor is closed: from above one looks through a joint, and never through
 // the place of a board. Every upper room, as found and with another floor.
 const wrong=[],more=[]
 const scan=(what,c,home,name,s)=>{
  const r=c.rooms[name],[a,b,p,q]=r.box,alongX=p-a>=q-b,y=c.floors[1]+.3,g=r.gap;let free=0,n=0,worst=0,at=0
  for(let v=(alongX?a:b)+.03;v<(alongX?p:q)-.02;v+=.09){let run=0;for(let u=(alongX?b:a)+.012;u<(alongX?q:p)-.012;u+=.004){const [x,z]=alongX?[v,u]:[u,v];if(g&&x>g[0]-.01&&x<g[2]+.01&&z>g[1]-.01&&z<g[3]+.01){run=0;continue}n++;if(s.cast(x,y,z,0,-1,0,.36,true))run=0;else{free++;run+=.004;if(run>worst){worst=run;at=u}}}}
  if(worst>.015)wrong.push(`${what} ${L[home]}.${name}: a strip ${cm(worst)} wide is open, at ${at.toFixed(2)}`);if(free/n>.035)wrong.push(`${what} ${L[home]}.${name}: ${(100*free/n).toFixed(1)} percent of the floor is open`)
  if(what==='found')more.push(`${L[home]}.${name} ${(100*free/n).toFixed(1)} %`)
 }
 const other=apply(found,[{by:1,do:'floor',room:'S.hill',kind:'larch',gap:[.6,-4.7,1.4,-1.9]},{by:1,do:'floor',room:'S.view',kind:'larch'},{by:1,do:'floor',room:'F.up',kind:'larch'}])
 for(const [what,plan] of [['found',found],['new floors',other]]){const g=world(null,{box:null}),mine=[];g.scene.traverse(o=>{if(o.isMesh)mine.push(o)});const part=houses(g,plan),s=rays(g.scene,o=>/^(Floor|Loose)/.test(o.name)&&!mine.includes(o));for(const home of homes)for(const [name,r] of Object.entries(plan[home].rooms))if(r.level)scan(what,plan[home],home,name,s);part.dispose();g.dispose()}
 check('no floor has a hole',wrong,'open joints: '+more.join(', '))
}
{
 // Walls reach into the ground, the ground reaches the walls, and stays out.
 const wrong=[],ground=only(o=>/^Grey ground|^Cut/.test(o.name)),earth=only(o=>/^Grey ground|^Cut|^Trodden|^Brook/.test(o.name));let n=0,low=9,doorways=0
 for(const home of homes){
  const c=found[home],[a,b,p,q]=c.box,foot=min(...walls(home).flatMap(corners).map(v=>v[1]))
  for(let i=0;i<120;i++){
   const t=i/120*4,k=t%1,[x,z,dx,dz]=t<1?[a+(p-a)*k,b,0,1]:t<2?[p,b+(q-b)*k,-1,0]:t<3?[a+(p-a)*k,q,0,-1]:[a,b+(q-b)*k,1,0],y=site.ground(x,z);n++;low=min(low,y-foot)
   if(foot>y-.2)wrong.push(`${home} hangs in the air at ${x.toFixed(1)} ${z.toFixed(1)}`)
   const x1=x-dx*.012,z1=z-dz*.012,g=ground.cast(x1,y+1,z1,0,-1,0);if(!g||abs(y+1-g.t-site.ground(x1,z1))>.045)wrong.push(`no ground at the wall, ${x.toFixed(2)} ${z.toFixed(2)}`)
  }
  for(const [name,r] of Object.entries(c.rooms)){const [x0,z0,x1,z1]=r.box;for(let i=0;i<60;i++){const x=x0+.02+(x1-x0-.04)*((i*.618)%1),z=z0+.02+(z1-z0-.04)*((i*.7549)%1),g=earth.cast(x,c.floors[r.level]+1.9,z,0,-1,0);if(g){wrong.push(`${g.name} lies in ${name}`);break}}}
  // Nor in a doorway or a window, over its whole depth. The path runs close by.
  for(const [id,o] of Object.entries({...c.open,...c.cross?.open})){
   if(Array.isArray(o.at)||o.leaf==='filled')continue
   const P=face(home,id.split('.')[1]);doorways++;let hit=null,high=0;for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){const p=P(o.at+(o.size[0]-.02)*(i/12-.5),o.sill+o.size[1]-.01,.01+(c.wall-.02)*j/12),g=earth.cast(...p,0,-1,0,o.size[1]-.005);if(g&&o.size[1]-g.t>high){high=o.size[1]-g.t;hit=g.name}}
   if(hit)wrong.push(`${hit} stands ${cm(high)} above the sill of ${id}`)
  }
  // Water and stones of the meadow would come out inside.
  const [x0,z0,x1,z1]=c.box;for(const o of ['Brook','Puddle leaves','Meadow stones','Old gate'])for(const p of corners(w.find(o)))if(p[0]>x0+.001&&p[0]<x1-.001&&p[2]>z0+.001&&p[2]<z1-.001){wrong.push(`${o} runs through ${home}`);break}
 }
 check('walls and ground meet everywhere, and no earth lies in a room or a doorway',wrong.slice(0,8),`${n} places, at least ${cm(low)} deep, ${doorways} doorways and windows`)
}
{
 // Nobody sees the back of a face, or out of the world, from any place where
 // one can be.
 const wrong=[],out=[0,0,0];let n=0
 const eyes=[...homes.flatMap(h=>Object.entries(found[h].rooms).flatMap(([k,r])=>{const [a,b,c,d]=r.box,y=found[h].floors[r.level];return [[a+.3,y+1.3,b+.3],[c-.3,y+1.1,d-.3],[(a+c)/2,y+1.6,(b+d)/2],[a+.2,y+.3,d-.2]].map(e=>[L[h]+'.'+k,e])})),...[[-1.3,1.2],[-1.2,-9.4],[-.9,-4],[2.2,2.4],[8,-6],[-9.2,-5],[-5,1.4],[2,-11],[22,41],[18,-22],[-20,0],[50,10]].map(([x,z])=>[`${x} ${z}`,[x,site.ground(x,z)+EYE,z]])]
 for(const [name,e] of eyes){let back=0,none=0;for(let i=0;i<2600;i++){const y=1-2*(i+.5)/2600,r=Math.sqrt(1-y*y),t=i*2.399963,dx=r*cos(t),dz=r*sin(t),h=solid.cast(...e,dx,y,dz);n++;if(!h){if(y<-.03)none++;continue}if(h.mesh.material.side===T.DoubleSide)continue;solid.normal(h.i,out);if(out[0]*dx+out[1]*y+out[2]*dz>1e-6&&h.t<60){back++;if(back===1)wrong.push(`${name}: the back of ${h.name}, ${h.t.toFixed(2)} m away`)}}if(none)wrong.push(`${name}: ${none} looks down end nowhere`)}
 check('no hole to look through behind the scenery',wrong.slice(0,8),`${eyes.length} eyes, ${n} looks`)
}
{
 // The slabs: numbers, weight, and how they lie.
 const wrong=[],more=[]
 for(const [home,count,rows,kg] of [['faggio',315,[12,13],[38,48]],['sole',246,[8,8],[125,150]]]){
  const r=lay(home),big=max(...r.slabs.map(s=>s.kg)),c=found[home];if(r.slabs.length!==count)wrong.push(`${home}: ${r.slabs.length} slabs instead of ${count}`)
  for(const s of [0,1]){const n=1+max(...r.slabs.filter(e=>e.side===s).map(e=>e.row));if(n!==rows[s])wrong.push(`${home}: ${n} rows`)}
  if(big<kg[0]||big>kg[1])wrong.push(home+': the heaviest weighs '+big.toFixed(0))
  if(r.slabs.some((s,i)=>s.n!==i))wrong.push('their numbers have gaps')
  const holes=home==='faggio'?3:0,spots=r.spots.filter(s=>s.area>SPOT+1e-6);if(spots.length!==holes||r.holes.length!==holes)wrong.push(`${home}: ${spots.length} spots are larger than a palm`)
  // Through and through: where the sheet says bare, a line passes.
  const f=slopes(c),only=rays(bare,o=>o.name==='Slabs '+home);let free=0
  for(const s of r.spots.slice(0,40)){const p=f[s.side].at(s.u,s.v,.6),q=minus(f[s.side].at(0,0,0),f[s.side].at(0,0,1));if(!only.cast(...p,...q,.7,true))free++}
  if(free<min(40,r.spots.length)*.6)wrong.push(`${home}: only ${free} of the bare spots let light through`)
  // None cuts into another by more than it is sunk into the poles.
  let cut=0;for(let i=0;i<4000;i++){const side=i%2,u=.1+(f[side].len-.2)*((i*.618034)%1),v=.05+(f[side].V-.1)*((i*.754878)%1),on=r.slabs.filter(s=>{if(s.side!==side)return false;let k=false;for(let a=0,b=8;a<9;b=a++){const [x0,y0]=s.pts[b],[x1,y1]=s.pts[a];if(y0>v!==y1>v&&u<x0+(x1-x0)*(v-y0)/(y1-y0))k=!k}return k}).sort((a,b)=>a.row-b.row);const y=s=>s.foot+(s.head-s.foot)*(v-s.lo)/(s.hi-s.lo);for(let j=1;j<on.length;j++)cut=max(cut,y(on[j-1])+on[j-1].t-y(on[j]))}
  if(cut>.003)wrong.push(`${home}: a slab lies ${cm(cut)} in another`)
  if(tris(w.find('Slabs '+home))!==FACES*count)wrong.push('the mesh has another number of slabs')
  more.push(`${home} ${count} in ${rows.join(' and ')} rows, up to ${big.toFixed(0)} kg, ${(r.slabs.reduce((n,s)=>n+s.kg,0)/1000).toFixed(1)} t, ${r.spots.length} bare spots`)
 }
 check('the slabs lie as counted',wrong,more.join('; '))
}
{
 // What one sees from where. The trees may hide more, but not less.
 const wrong=[],more=[],land=only(o=>/^Grey ground|^Ground|^Wall|^Slabs|^Torn|^Terrace|^Floor/.test(o.name)),eye=(x,z,h=EYE)=>[x,site.ground(x,z)+h,z]
 const roof=home=>{const c=found[home],out=[];for(const f of slopes(c))for(let i=0;i<12;i++)for(let j=0;j<6;j++)out.push(f.at(f.len*(i+.5)/12,f.V*(j+.5)/6,.16));return out}
 const ridge=home=>{const c=found[home],f=slopes(c)[0];return Array.from({length:9},(_,i)=>f.at(f.len*(i+.5)/9,f.V,.2))},of=(e,list)=>list.filter(p=>land.sees(e,p,.35)).length/list.length
 const shares=(e,to,lens=60)=>{const f=new T.Vector3(...minus(to,e)).normalize(),r=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0)).normalize(),u=new T.Vector3().crossVectors(r,f),k=tan(lens*RAD/2),n={};let sum=0;for(let i=0;i<260;i++)for(let j=0;j<160;j++){const a=((i+.5)/130-1)*k*1.6,b=((j+.5)/80-1)*k,d=f.clone().addScaledVector(r,a).addScaledVector(u,b).normalize(),h=land.cast(...e,d.x,d.y,d.z);if(h&&/^Wall|^Slabs|^Torn/.test(h.name)){n[h.name]=(n[h.name]||0)+1;sum++}}return {n,sum,share:k=>(n[k]||0)/(sum||1)}}
 const [cx,cz]=spots.car;for(const h of [1.2,EYE])for(const home of homes)if(of(eye(cx,cz,h),[...roof(home),...ridge(home)])>0)wrong.push('from the car one sees '+home)
 const b=eye(...spots.brow);for(const home of homes){if(of(b,ridge(home))<1)wrong.push('from the brow a ridge is hidden: '+home);const low=ridge(home).map(p=>[p[0],p[1]-1,p[2]]),g=only(o=>/^Grey ground/.test(o.name));if(low.some(p=>!g.sees(b,p,.2)))wrong.push(home+' is not a metre clear of the grass')}
 const flat=eye(...spots.flatStone),A=shares(flat,pictures.flatStone.to,pictures.flatStone.lens);if(A.share('Wall S.valley')||A.share('Wall F.valley'))wrong.push('the flat stone sees a valley gable');for(const k of ['Slabs faggio','Slabs sole','Wall S.hill'])if(!(A.share(k)>.04))wrong.push('the flat stone does not see '+k)
 const B=shares(eye(...spots.secondStone),pictures.secondStone.to,pictures.secondStone.lens),gable=B.share('Wall S.valley'),sole=Object.entries(B.n).filter(([k])=>/S\.| sole/.test(k)).reduce((n,[,v])=>n+v,0)/B.sum;if(gable<.35||gable>.6)wrong.push(`from the second stone the valley gable is ${(100*gable).toFixed(0)} percent of the houses`)
 more.push(`second stone: gable ${(100*gable).toFixed(0)} % of both, ${(100*gable/sole).toFixed(0)} % of Sole`)
 // The corner stones: both openings free, a third of a right angle apart.
 for(const [spot,ids] of [['cornerSole',['S.pass.door','S.hill.hay']],['cornerFaggio',['F.pass.door','F.pass.gable']]]){
  const e=eye(...spots[spot]),at=ids.map(id=>{const o=slotOf(found,id),home=id[0]==='F'?'faggio':'sole',P=face(home,id.split('.')[1]);let n=0;const pts=[];for(let i=0;i<7;i++)for(let j=0;j<7;j++)pts.push(P(o.at+o.size[0]*((i+.5)/7-.5),o.sill+o.size[1]*(j+.5)/7,-.02));for(const p of pts)if(solid.sees(e,p,.02))n++;if(n<49*.97)wrong.push(`${spot}: ${id} is only ${(100*n/49).toFixed(0)} percent free`);return P(o.at,o.sill+o.size[1]/2,0)}),[u,v]=at.map(p=>new T.Vector3(...minus(p,e)).normalize()),deg=u.angleTo(v)/RAD
  more.push(`${spot} ${deg.toFixed(0)} degrees`);if(spot==='cornerSole'&&abs(deg-33)>3)wrong.push(`${deg.toFixed(0)} degrees between door and gable`)
 }
 // From the second bend on the long cabin hides much of the small one.
 const alone=only(o=>/^Grey ground|^Ground|^Wall F|^Slabs f|^Torn|^Terrace/.test(o.name)),hid=[];for(let i=6;i<9;i++)for(const t of [0,.5]){const x=path[i][0]+(path[i+1][0]-path[i][0])*t,z=path[i][1]+(path[i+1][1]-path[i][1])*t;const e=eye(x,z),free=roof('faggio').filter(p=>alone.sees(e,p,.35));hid.push(1-of(e,free))}
 more.push('Sole covers '+hid.map(v=>(100*v).toFixed(0)).join(' ')+' % of Faggio on the way down');if(hid[0]<.3||max(...hid)<.55)wrong.push('Faggio is not hidden on the way down')
 // One window across the valley, from the yard and from the flat stone.
 const pane=w.find('Window across the valley').position.toArray(),there=only(o=>!/^Window|^Fog/.test(o.name));let seen=0;for(const [x,z] of [spots.flatStone,spots.tub,spots.secondStone,spots.passageFoot,[7,3]])if(there.sees(eye(x,z),pane,1))seen++;if(seen<3)wrong.push(`the window across the valley is seen from ${seen} of 5 places`)
 more.push(`${hypot(pane[0],pane[2]).toFixed(0)} m to the lit window`)
 check('sight lines',wrong,more.join('; '))
}
{
 // Where something stands is written in places.js and in the plan, and nowhere
 // else. So the trees stand where that file says, and the steps of the passage
 // go along when the terrace is another.
 const wrong=[],{oldBeech,carBirch,firstBirch,lone,birches=[]}=places,trunks=n=>w.solids.filter(s=>s[5]?.name===n).map(s=>[(s[0]+s[2])/2,(s[1]+s[3])/2]),far=(a,b)=>b?hypot(a[0]-b[0],a[1]-b[1]):9
 if(!trunks('Beech posts').some(t=>far(t,oldBeech)<.01))wrong.push('the old beech is not where places.js has it')
 const pale=trunks('Birch posts');if(!pale.some(t=>far(t,carBirch)<.01))wrong.push('the birch at the car is not where places.js has it')
 const lost=pale.filter(t=>far(t,carBirch)>.01&&![firstBirch,...lone].some(b=>far(t,b)<.01)&&!birches.some(b=>far(t,b)<5)).length;if(lost)wrong.push(`${lost} birches belong to no group in places.js`)
 const plan=structuredClone(found),at=p=>{const g=world(null,{box:null}),part=houses(g,p),b=new T.Box3().setFromObject(g.find('Passage steps')),o=[(b.min.x+b.max.x)/2,b.max.z];part.dispose();g.dispose();return o},a=at(plan);plan.faggio.terrace.box[2]-=.4;plan.faggio.terrace.box[3]-=.3;const b=at(plan)
 if(abs(a[0]-b[0]-.2)>.01||abs(a[1]-b[1]-.3)>.03)wrong.push(`the steps of the passage stay behind when the terrace changes, ${cm(a[0]-b[0])} and ${cm(a[1]-b[1])}`)
 check('trees and steps stand where places.js and the plan have them',wrong,`${pale.length} birches`)
}
{
 // The far slopes are calm. In the low sun every wave of a crest once ran down
 // to the foot as a stripe, and a mountain looked like a curtain. So at one
 // height and one distance the light may not go up and down within a hand's
 // breadth of the view: from 0 to 1, by a tenth in the mean.
 const {position:p,normal:n}=w.find('Valley').geometry.attributes,E=[2.2,1.6,.4],wrong=[],say=[]
 for(const hour of [13,14.5,16.25]){
  const s=site.sun(10,hour).dir,rows=new Map();let sum=0,m=0
  for(let i=0;i<p.count;i++){const x=p.getX(i)-E[0],y=p.getY(i)-E[1],z=p.getZ(i)-E[2],d=hypot(x,z);if(y/d<-.6)continue;const k=Math.round(d/14)+' '+Math.round(y/d*14);if(!rows.has(k))rows.set(k,[]);rows.get(k).push([Math.atan2(x,-z),max(0,n.getX(i)*s[0]+n.getY(i)*s[1]+n.getZ(i)*s[2])])}
  for(const l of rows.values())for(let i=0;i<l.length;i+=7){let lo=1,hi=0,c=0;for(const e of l)if(abs(e[0]-l[i][0])<.12){lo=min(lo,e[1]);hi=max(hi,e[1]);c++}if(c>5){sum+=hi-lo;m++}}
  say.push((sum/m).toFixed(3));if(sum/m>.1)wrong.push(`at ${hour} the sun on the far slopes changes by ${(sum/m).toFixed(2)} within 14 degrees`)
 }
 check('the far slopes have no stripes',wrong,say.join(', ')+' at 13:00, 14:30 and 16:15')
}
{
 // Feet and stones agree. Walk from the head of the passage to every place that
 // can be reached round the houses and in them, by the rule of the walk (the
 // highest thing within a step), and look down: what is drawn there lies within
 // three centimetres of what one stands on. A rim may be six centimetres off.
 const g=world(null,{box:null}),G=.07,out={y:0,id:'',surface:''},seen=new Set(),q=[],bad=new Map();for(let i=0;i<2;i++)g.tick(.016)
 for(const id of ['F.pass.door','S.field.door']){const o=g.find('Door '+id),h=o.userData.hinge;o.rotation.y=h.min||h.max}g.scene.updateMatrixWorld(true)
 const drawn=rays(g.scene,o=>o.userData.solid&&!/^Fog|^Window|leaves$|^Door|^Slabs/.test(o.name)),low=g.solids.filter(s=>Number.isFinite(s[7]))
 const foot=(x,y,z)=>{site.standing(x,y,z,.42,out);let h=out.y;for(const s of low)if(s[7]<=y+.42&&(s[7]>h||h>y+.42)&&x>=s[0]&&x<=s[2]&&z>=s[1]&&z<=s[3])h=s[7];return h}
 const go=(i,j,y)=>{const x=i*G,z=j*G,h=foot(x,y,z),k=i+','+j+','+Math.round(h*5);if(seen.has(k)||h-y>.42||y-h>.6||g.blocked(x,h,z,.245))return;seen.add(k);q.push([i,j,h])}
 const from=(x,z,near)=>{const n=q.length;go(Math.round(x/G),Math.round(z/G),site.ground(x,z));for(let e=n;e<q.length;e++){const [i,j,y]=q[e];for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(near((i+a)*G,(j+b)*G))go(i+a,j+b,y)}}
 from(...spots.passageHead,(x,z)=>x>-9&&x<10.5&&z>-11&&z<6);for(const n of ['flatStone','secondStone','slabHeapFar','spring']){const [x,z]=spots[n];from(x+1.5,z,(u,v)=>abs(u-x)<1.5&&abs(v-z)<1.4)}
 for(const [i,j,y] of q){
  let best=9,name='nothing';for(const [a,b] of [[0,0],[.06,0],[-.06,0],[0,.06],[0,-.06]]){const h=drawn.cast(i*G+a,y+.9,j*G+b,0,-1,0),d=h?.9-h.t:9;if(abs(d)<abs(best)){best=d;name=h.name}if(abs(d)<=.03)break}
  if(abs(best)>.03&&abs(best)>abs(bad.get(name)?.[0]||0))bad.set(name,[best,(i*G).toFixed(2),(j*G).toFixed(2)])
 }
 const wrong=[...bad].map(([n,[d,x,z]])=>`${n} lies ${cm(d)} above the feet at ${x},${z}`)
 // The stones one looks from are not covered by the path.
 const upper=rays(g.scene,o=>!/^Fog|^Window|leaves$/.test(o.name));for(const n of ['flatStone','secondStone','cornerSole','cornerFaggio'])for(const [a,b] of [[0,0],[.25,0],[-.25,0],[0,.2],[0,-.2]]){const [x,z]=spots[n],h=upper.cast(x+a,site.ground(x+a,z+b)+1,z+b,0,-1,0);if(!/^Flat|^Step/.test(h?.name)){wrong.push(`${h?.name} covers the ${n}`);break}}
 // Nor does one walk through the post of the dead tap.
 const [x,z]=spots.deadTap;if(!g.blocked(x,site.ground(x,z),z,.245))wrong.push('one walks through the dead tap')
 check('what one stands on is what is drawn',wrong,`${q.length} places`);g.dispose()
}
{
 // The points of light. A lantern stands or hangs in the upper room, one looks
 // from the corner stone, sixty degrees off the wall, and in at least three of
 // four joints there is a spot that the lantern reaches and the eye sees. In
 // Sole it may stand on the floor. In Faggio the filled hole is .36 high in a
 // wall of .55, and a lamp on that floor is hidden by the sill even when nothing
 // is in the hole, so there it hangs or is held. The eye meets what is drawn,
 // and the light of the lamp what throws a shadow, as on the page.
 let most=0;const wrong=[],more=[],E=1.635,STEP=.005,LATE=.004*(16-.05),dark=rays(w.scene,o=>o.castShadow&&!/^Fog|^Window|^Webs/.test(o.name)),scene=rays(w.scene,o=>!/^Fog|^Window|^Webs|^Wall/.test(o.name)),seenIn=scene
 for(const [spot,home,id,lamps] of [['cornerSole','sole','S.hill.hay',[[2,.35,-3],[3.2,.3,-4],[2.25,1,-2.5]]],['cornerFaggio','faggio','F.pass.gable',[[-5.2,.9,-4.7],[-6,.8,-4],[-5.6,.9,-4.2]]]]){
  const o=found[home].open[id],P=face(home,id.split('.')[1]),out=way(P,0,0,-1),[x,z]=spots[spot],eye=[x,site.ground(x,z)+E,z],gaps=w.find('Wall '+id.slice(0,id.lastIndexOf('.'))).userData.gaps,seen=[]
  const over=out[0]?2:0;const want=id==='S.hill.hay'?10:4;if(gaps.length!==want)wrong.push(`${id} has ${gaps.length} joints`)
  for(let u=-o.size[0]/2+STEP/2;u<o.size[0]/2;u+=STEP)for(let v=STEP/2;v<o.size[1];v+=STEP){
   const p=P(o.at+u,o.sill+v,0),d=minus(p,eye),l=hypot(...d),h=scene.cast(...eye,...d.map(c=>c/l));if(!h)continue
   seen.push({q:eye.map((c,k)=>c+d[k]/l*(h.t-.003)),n:scene.normal(h.i)})
  }
  const good=lamps.map(L=>{
   const per=gaps.map(()=>0)
   for(const {q,n} of seen){const m=minus(L,q),l=hypot(...m);if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<=0||dark.cast(...q,...m.map(c=>c/l),l-.02,true))continue;let best=0,far=9;gaps.forEach((g,i)=>{const d=hypot(q[over]-g.at[over],q[1]-g.at[1]);if(d<far){far=d;best=i}});per[best]+=STEP*STEP*1e4}
   // The shadow of the lamp begins only so far behind what throws it. Whatever
   // else of the filling lies in front of that glows by night, all its joints.
   let glow=0;for(const {q,n} of seen){const m=minus(L,q),l=hypot(...m);if((n[0]*m[0]+n[1]*m[1]+n[2]*m[2])/l<=.02||gaps.some(g=>hypot(q[over]-g.at[over],q[1]-g.at[1])<.09))continue;const h=dark.cast(...L,...m.map(c=>-c/l),l,false);if(!h||h.t>l-LATE)glow+=STEP*STEP*1e4}
   most=max(most,glow);if(glow>25)wrong.push(`${id}: with a lamp at ${L} ${glow.toFixed(0)} cm2 of its joints glow at ${spot}`)
   const n=per.filter(v=>v>=2).length;if(n<2)wrong.push(`${id}: with a lamp at ${L} one sees light in ${n} of ${want} joints from ${spot}`);return n
  })
  // The stones are rough and the joints are deep: from a lamp far to the side
  // only some of them shine, and they come and go while it is carried about.
  if(good.filter(n=>n>=want*.75).length<2)wrong.push(`${id}: only ${good.join(', ')} of ${want} joints shine from ${spot}`)
  // Where the wall says that a point of light is, the eye can see it.
  const hid=gaps.filter(g=>{const d=minus(g.at,eye),l=hypot(...d),h=scene.cast(...eye,...d.map(c=>c/l));return h&&h.t<l-.02}).length;if(hid)wrong.push(`${id}: ${hid} of the points it names are hidden from ${spot}`)
  // Inside, the other joints are closed. The outer part of a wall has the light
  // of the open air, and what lies there would shine as a white net.
  let net=0;for(const [a,b] of [[0,1.5],[-.8,2.5],[.9,1.2]])for(let u=-o.size[0]/2+.004;u<o.size[0]/2;u+=.008)for(let v=.004;v<o.size[1];v+=.008){
   const from=P(o.at+a,(home==='sole'?1.6:.95),found[home].wall+b),d=minus(P(o.at+u,o.sill+v,found[home].wall),from),l=hypot(...d),h=seenIn.cast(...from,...d.map(c=>c/l));if(!h)continue
   const n=seenIn.normal(h.i),deep=abs(from[2-over]+d[2-over]/l*h.t-P(0,0,0)[2-over]);if(deep<.1&&abs(n[2-over])>.99)net++
  }
  // A few such places are the ragged rims of the points of light themselves.
  if(net>12)wrong.push(`${id}: from the room one looks between the stones at ${net} places`)
  more.push(`${id} ${good.join(', ')} of ${want}`)
 }
 check('the joints of the filled holes shine to the corner stones',wrong,more.join('; ')+`; of the others at most ${most.toFixed(0)} cm2`)
}
{
 // Sun in the middle of October, with the houses, the wood and the slope. A
 // twig is a picture with holes, so of a crown a part of the twigs counts as
 // closed. Dead stalks take no sun worth telling.
 const crown=['Beech leaves','Birch leaves'].map(n=>{const o=w.find(n),g=o.geometry.clone(),i=o.geometry.index.array,keep=[];for(let k=0;k<i.length;k+=6)if(k/6*.618034%1<.4)for(let j=0;j<6;j++)keep.push(i[k+j]);g.setIndex(keep);const m=new T.Mesh(g,o.material);m.name=n;return m}),thin=new T.Scene();w.scene.children.length&&w.scene.updateMatrixWorld(true)
 const wrong=[],more=[],bark=only(o=>!/^Window|^Fog|^Loose|leaves$/.test(o.name));for(const m of crown)thin.add(m);const high=rays(thin),s={cast:(...a)=>bark.cast(...a)||high.cast(...a)},clock=h=>`${h|0}:${String(Math.round(h%1*60)).padStart(2,'0')}`
 const row=(name,pts,from,to,off)=>{const lit=h=>{const d=site.sun(10,h).dir;return d[1]>0?pts.filter(p=>!s.cast(...p,...d,1e9,true)).length/pts.length:0};let a=null,b=null;for(let h=5;h<20;h+=1/12)if(lit(h)>=.5){a??=h;b=h}
  more.push(`${name} ${a?clock(a):'-'} to ${b?clock(b):'-'}`);if(!a||abs(a-from)>off[0]||abs(b-to)>off[1])wrong.push(`${name}: ${a?clock(a)+' to '+clock(b):'never'} instead of ${clock(from)} to ${clock(to)}`)}
 const bench=[];for(let i=0;i<9;i++)bench.push([.8+i*.36,.42,.25]);row('bench',bench,7+35/60,15+50/60,[.6,.5])
 const o=slotOf(found,'S.pass.door');row('door of Sole',[-.3,-.1,.1,.3].flatMap(e=>[.05,.25].map(d=>[d-.05,o.sill+.02,o.at+e])),13+20/60,15+45/60,[.5,.6])
 row('meadow wall',[-1,-3,-5,-6,-8].flatMap(z=>[.6,1.3].map(y=>[4.53,y,z])),6+40/60,12+50/60,[.9,.4])
 row('door of Faggio',[-4,-3.75,-3.5].flatMap(z=>[-.4,.1,.6].map(y=>[-2.66,y,z])),10+15/60,12+50/60,[.6,.6])
 row('tub',[-.4,0,.4].map(e=>[9+e,-.6,-8]),6+55/60,15+20/60,[.9,.6])
 check('the sun in October comes and goes as planned',wrong,more.join(', '))
}
{
 // Every piece says what it is, and what it weighs on the card, seen from the
 // yard. How much it is at the worst place is measured in dayHouse.mjs.
 const wrong=[];let sum=0,calls=0;w.camera.position.set(1,1.7,5);w.camera.updateMatrixWorld(true);w.tick(0)
 for(const o of all){if(typeof o.userData.solid!=='boolean')wrong.push(o.name+' does not say whether it is solid');if(o.userData.solid&&!o.userData.surface)wrong.push(o.name+' has no surface');if(!o.name||w.find(o.name)!==o)wrong.push((o.name||'something')+' is not entered');for(const k of ['position','normal','color'])if(o.geometry.attributes[k])for(const v of o.geometry.attributes[k].array)if(!Number.isFinite(v)){wrong.push(o.name+' has a number that is none');break}sum+=min(o.geometry.drawRange.count/3,tris(o))*((o.visible?1:0)+(o.castShadow?1:0));calls+=(o.visible?1:0)+(o.castShadow?1:0)}
 if(calls>175)wrong.push(calls+' draw calls');if(sum>12e5)wrong.push(sum+' triangles')
 check('names, matter and weight',wrong,`${all.length} meshes, ${calls} draw calls with one shadow, ${(sum/1000).toFixed(0)} thousand triangles with it`)
}
{
 // One stone wall is opened: one wall is new, in a few milliseconds.
 const wrong=[],shape=()=>new Map(all.map(o=>[o.name,o.geometry])),times=[];let was=shape()
 const turn=(d,want)=>{const t=performance.now();const ok=w.store.deed(d);times.push(performance.now()-t);finish(w);if(ok!==true)wrong.push('refused: '+JSON.stringify(d)+' '+ok);const now=shape(),changed=[...now].filter(([k,g])=>was.get(k)!==g&&!k.startsWith(want.replace('Wall','Stones'))).map(([k])=>k).join();if(changed!==want+','+want.replace('Wall','Rubble')+(d.slot==='S.valley.eye'?',Webs sole':want==='Wall S.hill'?',Old lime S.hill':''))wrong.push(`${d.do} ${d.slot} makes anew: ${changed}`);was=now}
 const hay={by:1,do:'open',slot:'S.valley.hay',size:[1,1.75],sill:.02,posts:true},solids=()=>w.solids.filter(s=>s[5]?.name==='Wall S.valley').length;let before
 turn({by:1,do:'close',slot:'S.valley.eye'},'Wall S.valley');before=solids();turn(hay,'Wall S.valley');if(solids()<=before)wrong.push('the way through the new opening is not free');if(w.blocked(2.25,0,-8.75,.245))wrong.push('one cannot step into it')
 {const s=only(o=>o.name==='Wall S.valley');if(s.cast(2.25,.6,-10,0,0,1,2))wrong.push('it is still closed')}
 turn({by:1,do:'close',slot:'S.valley.hay'},'Wall S.valley');if(solids()!==before)wrong.push('old pieces are still in the way')
 for(let i=0;i<4;i++){turn(hay,'Wall S.valley');turn({by:1,do:'close',slot:'S.valley.hay'},'Wall S.valley')}
 turn({by:1,do:'open',slot:'F.pass.gable',size:[.45,.38],posts:true},'Wall F.pass');turn({by:1,do:'open',slot:'S.hill.hay',size:[1.5,1.7],lintel:'long',posts:true},'Wall S.hill')
 const med=[...times].sort((a,b)=>a-b)[times.length>>1];if(med>8)wrong.push(`an opening takes ${med.toFixed(1)} ms`)
 for(const home of homes){const bad=open(walls(home).map(corners));if(bad.length)wrong.push(`${home}: ${bad.length} open edges afterwards`)}
 check('an opening made changes one wall and nothing else',wrong,`${med.toFixed(1)} ms, the slowest ${max(...times).toFixed(1)}`)
}
// An opening at its largest. Hung as high as before it might reach below the
// floor, and then it stands on it.
function largest(h,id,deeds){
 const o=found[h].open[id],d={by:1,do:'open',slot:id,size:o.max,lintel:o.max[0]>1.11?'long':'old',posts:true}
 return may(apply(found,deeds),d)==='floor'?{...d,sill:found[h].floors[found[h].rooms[o.room].level]+.02}:d
}
{
 // Each opening alone, at its largest. What is in its way is closed first, and
 // then nothing of it may hang in the new one.
 const wrong=[];let n=0,beds=0
 for(const h of homes)for(const [id,o] of Object.entries(found[h].open)){
  if(Array.isArray(o.at)||!found[h].floors.length)continue
  const deeds=[],go=d=>{const ok=may(apply(found,deeds),d);if(ok===true)deeds.push(d);return ok},name=id.split('.')[1],d=largest(h,id,[])
  let ok=go(d);for(const k of ok==='neighbour'?Object.keys(found[h].open).filter(k=>k!==id&&k.split('.')[1]===name):[]){go({by:1,do:'close',slot:k});if((ok=go(d))===true)break}
  if(ok!==true){wrong.push(id+' is refused: '+ok);continue}
  n++;const plan=apply(found,deeds),{houses}=await import('../src/day/houses.js'),g=world(null,{box:null}),part=houses(g,plan),wall=[];g.scene.traverse(o=>{if(o.name==='Wall '+L[h]+'.'+name)wall.push(o)})
  const e=plan[h].open[id]||plan[h].cross?.open[id],mesh=wall.at(-1),s=rays(g.scene,o=>o===mesh),P=face(h,name),W=e.size[0]/2-.02
  for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){const u=e.at-W+2*W*i/12,y=e.sill+.02+(e.size[1]-.04)*j/12;if(s.cast(...P(u,y,-.5),...way(P,0,0,1),1.4)){wrong.push(`${id}: something hangs in it at ${u.toFixed(2)} ${y.toFixed(2)}`);i=j=99}}
  const twice=doubled([[mesh.name,corners(mesh)]]);if(twice.length)wrong.push(id+': '+twice[0])
  part.dispose();g.dispose()
 }
 check('nothing of an old hole hangs in a new one',wrong,`${n} openings, each at its largest`)
}
{
 // The one light across the valley comes on in the blue hour.
 const wrong=[],lone=w.find('Window across the valley'),j=w.journey,was=j.now;for(const [at,on] of [[0,false],[2.6,false],[2.8,true],[4,true]]){Object.defineProperty(j,'now',{configurable:true,value:{...was,at,light:['morning','gold','evening','blue','night'][Math.floor(at)]}});w.tick(.016);if(lone.visible!==on)wrong.push(`at ${at} the light across the valley is ${lone.visible?'on':'off'}`)}
 Object.defineProperty(j,'now',{configurable:true,get:()=>was});check('the lit window across the valley',wrong)
}
{
 // Every opening at its largest, every roof bare or half laid, ways up: still closed.
 const wrong=[],deeds=[];let n=0
 const large=homes.flatMap(h=>Object.entries(found[h].open).filter(([,o])=>!Array.isArray(o.at)).map(([id])=>largest(h,id,[])))
 for(const d of [...large,{by:1,do:'levels',home:'faggio',kind:'ladder',at:[-6.6,-3.6]},{by:1,do:'levels',home:'sole',kind:'stair',at:[.6,-4.6,1.3,-2]},{by:1,do:'prop',home:'sole',at:[2.25,-3],level:0},{by:1,do:'prop',home:'sole',at:[2.25,-3],level:1},{by:1,do:'floor',room:'S.hill',kind:'larch',gap:[.6,-4.7,1.4,-1.9]},{by:1,do:'strip',home:'faggio',slabs:'40-80'},{by:1,do:'flue',home:'sole',kind:'pipe',top:4.6,from:'up'}])if(may(apply(found,deeds),d)===true){deeds.push(d);if(d.do==='open')n++}else if(d.do!=='open')wrong.push(`${d.do} ${d.kind||''}: ${may(apply(found,deeds),d)}`)
 const plan=apply(found,deeds)
 const g=world(null,{box:null}),part=make(g,plan),more=[];g.scene.traverse(o=>{if(o.isMesh)more.push(o)})
 for(const home of homes){const mine=more.filter(o=>o.name.startsWith('Wall '+L[home])&&!/cross/.test(o.name)).slice(-4),bad=open_(mine);if(mine.length!==4||bad.length)wrong.push(`${home}: ${bad.length} open edges with every opening at its largest`)}
 for(const n of ['Ways faggio','Ways sole','Flue sole'])if(!g.find(n))wrong.push(n+' is missing')
 if(tris(g.find('Slabs faggio'))!==FACES*(315-41)||there(plan,'faggio').length!==274)wrong.push('the wrong slabs were lifted')
 part.dispose();g.dispose()
 function open_(list){return open(list.map(corners))}
 check('other plans can be built as well',wrong,`${n} of ${large.length} openings at their largest`)
}
{
 // What is gone has no name. A door that is taken out, a board under a new
 // floor, and at the end everything.
 const wrong=[],g=world(null,{box:null}),part=houses(g,found),was=['Door S.field.door','Loose board F.up','Wall F.pass','Grey sole'].map(n=>[n,g.find(n)]),bare=apply(found,[{by:1,do:'leaf',slot:'S.field.door',leaf:'hole'}])
 part.refresh(null,bare);if(slotOf(bare,'S.field.door').leaf!=='hole')wrong.push('the door is still in the plan');if(g.find('Door S.field.door'))wrong.push('a door that was taken out is still found');if(g.find('Wall F.pass')!==was[2][1])wrong.push('another piece has lost its name')
 // Somebody else may have the name by now, and keeps it.
 const other=g.name('Loose board F.up',new T.Object3D());part.dispose();for(const [n] of was)if(n!=='Loose board F.up'&&g.find(n))wrong.push(n+' is found after the end');if(g.find('Loose board F.up')!==other)wrong.push('the name was taken from somebody else')
 g.dispose();const left=[];w.scene.traverse(o=>{if(o.name&&g.find(o.name)&&g.find(o.name)!==other)left.push(o.name)});if(left.length)wrong.push(`${left.length} names are left at the end, ${left.slice(0,3)}`)
 check('names go with the things',wrong)
}
{
 // The hands get every door and every slab that is out. They are made after the
 // land, and the land ticks once before that.
 const wrong=[],hung=[],lent=[],out=new Set(['S.slab.12','F.slab.300']),g=world(null,{box:null}),{store,hands}=g,known=store.thing
 g.hands=null;const part=houses(g,found);part.tick();const o=g.find('Door F.pass.door');if(abs(abs(o.rotation.y)-1.45)>.01)wrong.push('without hands the small cabin is shut')
 store.thing=id=>out.has(id)?{id}:null;g.hands={hinge:(id,root,h)=>hung.push([id,root,h,root.rotation.y]),lend:p=>lent.push(p),get:id=>id==='S.slab.7'?{id}:null,refile(){},remove(){}};part.tick();part.tick()
 const deed=d=>{lent.length=0;const next=apply(found,[d]);part.refresh(d,next);part.tick()}
 for(const id of ['F.pass.door','S.field.door','S.in.door']){const m=hung.filter(h=>h[0]==='hinge '+id);if(m.length!==1)wrong.push(`${id} comes to the hands ${m.length} times`);else if(m[0][1]!==g.find('Door '+id)||m[0][3]!==0||m[0][2].max-m[0][2].min<1.5)wrong.push(id+' comes to the hands as it should not')}
 const names=()=>lent.map(p=>p.id).sort().join();if(names()!=='F.slab.300,S.slab.12,S.slab.7')wrong.push('after a reload the hands get '+(names()||'no slab'))
 for(const p of lent){
  // It is this slab, whole: all its corners about its own middle.
  const home=p.id[0]==='F'?'faggio':'sole',n=+p.id.split('.')[2],r=lay(home),s=r.slabs[n],q=p.mesh.geometry.attributes.position,b=new T.Box3();for(let i=p.from;i<p.from+p.count;i++)b.expandByPoint(new T.Vector3().fromBufferAttribute(q,i));const m=r.sides[s.side].at((s.a+s.b)/2,(s.lo+s.hi)/2,(s.foot+s.head)/2)
  if(p.count!==3*FACES||!b.expandByScalar(.03).containsPoint(new T.Vector3(...m))||abs(p.mass-s.kg)>1e-9)wrong.push(p.id+' is another piece of the roof')
 }
 // After a deed only the roof that was drawn anew is asked for.
 deed({by:1,do:'strip',home:'faggio',slabs:'40-80'});if(names()!=='F.slab.300')wrong.push('after a new drawing the hands get '+(names()||'no slab'));else{const q=lent[0],p=q.mesh.geometry.attributes.position,b=new T.Box3();for(let i=q.from;i<q.from+q.count;i++)b.expandByPoint(new T.Vector3().fromBufferAttribute(p,i));const s=lay('faggio').slabs[300];if(q.from!==3*FACES*(300-41)||b.isEmpty()||abs(q.mass-s.kg)>1e-9)wrong.push('after a new drawing it is another slab')}
 part.refresh(null,found);part.tick();deed({by:1,do:'close',slot:'S.pass.slit'});if(lent.length)wrong.push('a closed window lends slabs')
 part.dispose();Object.assign(g,{hands});store.thing=known;g.dispose();check('the hands get the doors and the slabs that are out',wrong,`${hung.length} doors`)
}
{
 // Doors turn on their pins, away from the wall they lie against.
 const wrong=[],more=[]
 for(const id of ['F.pass.door','S.field.door','S.in.door']){
  const o=w.find('Door '+id),h=o.userData.hinge,home=id[0]==='F'?'faggio':'sole',c=found[home],s=slotOf(found,id),P=face(home,id.split('.')[1]);o.rotation.y=0;w.tick(.016)
  const mid=P(s.at,s.sill+.8,id==='S.field.door'?.12:.4),shut=w.blocked(mid[0],s.sill,mid[2],.245);if(!shut)wrong.push(id+' closed, and one walks through')
  o.rotation.y=(h.min||h.max)*.92;o.updateMatrixWorld(true);w.tick(.016);if(w.blocked(mid[0],s.sill,mid[2],.245))wrong.push(id+' open, and one cannot pass')
  more.push(`${id} ${((h.max-h.min)/RAD).toFixed(0)} degrees, ${h.mass} kg`)
 }
 // At no angle does a leaf stand in a wall, in the earth or in a stone. That
 // goes for a leaf of planks in every other opening as well.
 const swings=(g,id)=>{
  const o=g.find('Door '+id);if(!o)return id+' has no door';const h=o.userData.hinge,r=rays(g.scene,m=>!skin(m)&&!/^Door|^Fog|^Window|leaves$|^Trodden/.test(m.name)),hit=new Set()
  for(let i=0;i<=16;i++){o.rotation.y=h.min+(h.max-h.min)*i/16;const p=corners(o);for(let k=0;k<p.length;k+=3)for(let e=0;e<3;e++){const a=p[k+e],d=minus(p[k+(e+1)%3],a),l=hypot(...d);if(l<.05)continue;const c=r.cast(...a,...d.map(v=>v/l),l);if(c&&c.t>.003&&c.t<l-.003)hit.add(c.name)}}
  return hit.size?`${id} runs into ${[...hit].join(' and ')}`:''
 }
 let n=0;for(const home of homes)for(const [id,o] of Object.entries({...found[home].open,...found[home].cross?.open})){
  if(Array.isArray(o.at))continue
  const g=world(null,{box:null});g.tick(.016);if(!g.find('Door '+id)){if(o.leaf==='filled'||o.leaf==='bar')g.store.deed({by:1,do:'open',slot:id,size:o.size,posts:true});const a=g.store.deed({by:1,do:'leaf',slot:id,leaf:'plank'});if(a!==true){wrong.push(`${id} takes no door: ${a}`);g.dispose();continue}g.tick(.016)}
  const bad=swings(g,id);if(bad)wrong.push(bad);n++;g.dispose()
 }
 more.push(`${n} openings with a leaf in each`)
 check('doors hang on their pins',wrong,more.join(', '))
}
{
 // The fog of the first morning opens while the coffee is made.
 const wrong=[],sight=h=>1.73/air({day:1,hour:h}).density
 if(sight(10.5)>32||sight(10.5)<20)wrong.push(`at first one sees ${sight(10.5).toFixed(0)} m`);if(sight(13.5)<800)wrong.push('it does not open')
 for(let h=10.5,s=0;h<14;h+=.1){const n=sight(h);if(n<s-1e-9)wrong.push('it closes again');s=n}
 check('the fog opens',wrong,`${sight(10.5).toFixed(0)} m at 10:30, ${sight(12).toFixed(0)} m at noon, ${sight(13.5).toFixed(0)} m from half past one`)
 const n=w.solids.length+w.obstacles.length;w.dispose();if(w.solids.length+w.obstacles.length)check('nothing stays in the way',[`${w.solids.length} of ${n} are left`])
}
{
 // The land ticks in every picture. With the clock held it makes nothing new,
 // and the sheets of fog still follow the clock when it goes on.
 v8.setFlagsFromString('--expose-gc');const gc=vm.runInNewContext('gc'),wrong=[],g=world(null,{box:null}),part=make(g,g.store.plan),set=hour=>Object.defineProperty(g.journey,'now',{configurable:true,value:{...now,day:1,hour}}),now=g.journey.now
 const each=n=>{gc();const a=process.memoryUsage().heapUsed;for(let i=0;i<n;i++)part.tick(.016);return (process.memoryUsage().heapUsed-a)/n}
 set(12.4);for(let i=0;i<30000;i++)part.tick(.016);const bytes=min(each(20000),each(20000),each(20000));if(bytes>8)wrong.push(`${bytes.toFixed(0)} bytes in every picture`)
 const sheet=()=>g.find('Fog sheet 0').position.y;for(const h of [12.4,13,13.6]){set(h);part.tick(.016);if(abs(sheet()-air({day:1,hour:h}).sea)>1e-9)wrong.push(`at ${h} the fog lies at ${sheet()}`)}
 const out={},same=air({day:1,hour:12.7},out),plain=air({day:1,hour:12.7});if(same!==out||['density','sea','sun','thick'].some(k=>out[k]!==plain[k]))wrong.push('air() does not fill the record it is given')
 part.dispose();g.dispose();check('the frame loop makes nothing new',wrong,`${bytes.toFixed(1)} bytes a picture`)
}
done('The land holds')
