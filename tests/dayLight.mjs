// node tests/dayLight.mjs [folder]     the light of the new entry, by its owner
// With the folder of the drawings the finished homes are built as well.
import fs from 'node:fs'
import v8 from 'node:v8'
import vm from 'node:vm'
import {world,check,done,drawer,onward} from './stub/day.mjs'
import {found} from '../src/foundState.js'
import {hours,make,EYE,wanted,cover,spots,light,slots,DOTS,PANES} from '../src/daylight.js'
import {apply,way} from '../src/plans.js'
import {roof,filling,leaf} from './dark/slabs.js'
import * as T from 'three'
const {abs}=Math
{
 const w=world(null,{box:drawer()}),wrong=[],s=w.renderer.shadowMap,suns=w.scene.children.filter(o=>o.isDirectionalLight),key=suns[0],was=key.position.clone()
 if(suns.filter(l=>l.color.r+l.color.g+l.color.b>0).length!==1)wrong.push('a second sun lights everything twice')
 if(s.autoUpdate)wrong.push('the shadows are drawn in every frame');s.needsUpdate=false;w.shadow.ask([1,1],1);if(!s.needsUpdate)wrong.push('nobody hears shadow.ask')
 // Up to a point and a half to both sides, on a wall that the sun only grazes.
 const c=key.shadow.camera,point=(c.right-c.left)/key.shadow.mapSize.x;if(!(key.shadow.normalBias>1.5*Math.SQRT2*point))wrong.push(`walls in the sun get stripes: ${key.shadow.normalBias.toFixed(3)} m off, a point is ${point.toFixed(3)} m`)
 // The first day may begin in fog, so the brightest of the day counts.
 onward(w);w.journey.worked(30);let redrawn=0,n=0,noon=0;for(let i=0;i<500*30;i++){s.needsUpdate=false;w.tick(1/30);redrawn+=s.needsUpdate;noon=Math.max(noon,key.intensity);n++}
 if(w.journey.now.light!=='night'||key.intensity||!(noon>1)||key.position.distanceTo(was)<20)wrong.push(`after the day it is ${w.journey.now.light}, the sun has ${key.intensity}`)
 if(redrawn>n/3)wrong.push(`the shadows are drawn ${redrawn} times in ${n} frames`)
 check('the light goes with the clock',wrong,`${redrawn} shadows in ${n} frames from morning to night`)
}
// ── The rooms, in lux, with the roofs as they lie ──
const V=(x,y,z)=>new T.Vector3(x,y,z),now={month:10,hour:10.5},shadowMap={},scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.043,240),game={scene,camera,renderer:{shadowMap},journey:{now},name(){},find(){}}
const part=make(game,found),run=(s,each)=>{for(let i=0;i<s*60;i++){each?.(i);part.tick(1/60)}},look=(a,b)=>{camera.position.set(...a);camera.lookAt(...b);camera.updateMatrixWorld(true)},bare=[]
run(.4)
for(const home of ['faggio','sole'])for(const side of [0,1]){const r=roof(home,found[home],side);bare.push([home+side,...game.daylight.roof(home,side,r.slabs,r.strips)])}
for(const o of game.daylight.rooms().flatMap(r=>r.openings)){if(o.filled)game.daylight.fill(o.id,filling(o,o.at*100|0,10));else if(o.leaf&&!o.next)game.daylight.fill(o.id,leaf(o,o.at*70|0))}
const room=(h,n)=>game.daylight.rooms().find(r=>r.home===h&&r.name===n),lux=(r,p,n)=>{const e=r.at(V(...p),V(...n));return (.3*e[0]+.6*e[1]+.1*e[2])*game.daylight.hour().lux},up=room('faggio','up'),door=up.openings.find(o=>o.leaf&&!o.next).id
look([-4,.86,-4],[-7,0,-6]);now.hour=12;run(3)
{
 const wrong=[],inn=(n,v,a,b)=>{if(!(v>=a&&v<=b))wrong.push(`${n} has ${v.toPrecision(3)}, not ${a} to ${b}`);return v.toPrecision(3)}
 const shut=inn('the floor with the door shut',lux(up,[-5,-.7,-4.8],[0,1,0]),8,45),dark=inn('the darkest corner',lux(up,[-7.1,-.6,-6.5],[1,0,0]),2,25)
 game.daylight.mix(door,1);run(3);const open=inn('the floor with the door open',lux(up,[-5,-.7,-4.2],[0,1,0]),40,260)
 if(!(open>1.8*shut))wrong.push('an open door hardly helps')
 for(const r of game.daylight.rooms())if(r.light.some(v=>!(v>=0&&v<9)))wrong.push(r.home+'.'+r.name+' has light that is no number')
 game.daylight.mix(door,0);run(3);check('a closed room by day',wrong,`floor ${shut} lux, corner ${dark}, with the door open ${open}`)
}
{
 // From the meadow into the dark and back again.
 const wrong=[],e=light.dayEye.value;look([12,2.2,2],[0,1,-3]);run(3);const out=e[0];look([-4,.86,-4],[-7,0,-6]);let t=0;const first=[];run(4,i=>{first.push(e[0]);if(!t&&e[0]>.5*wanted(1/400))t=i/60})
 const wide=e[0];look([12,2.2,2],[0,1,-3]);let back=0;run(2,i=>{if(!back&&e[0]<out*1.4)back=i/60})
 if(!(abs(out-1/(1+.052*game.daylight.hour().sun))<.1))wrong.push('out of doors the eye stands at '+out.toFixed(2));if(!(wide>8&&wide<=EYE.most))wrong.push('in the dark it opens to '+wide.toFixed(1))
 if(first.some((v,i)=>i&&v<first[i-1]*.995))wrong.push('it wavers');if(!(t>.5&&t<2.6))wrong.push(`it takes ${t.toFixed(2)} s to open`);if(!(back>0&&back<.7))wrong.push(`it takes ${back.toFixed(2)} s to close`)
 check('the eye',wrong,`${out.toFixed(2)} outside, ${wide.toFixed(1)} in the dark, opens in ${t.toFixed(2)} s, closes in ${back.toFixed(2)} s`)
}
{
 // A lantern that walks: four lamps always, one shadow, never two suns at once.
 const wrong=[],c=game.lamps.claim('hand'),more=[0,1,2,3,4].map(i=>game.lamps.claim('other '+i,.2)),keys=scene.children.filter(o=>o.isDirectionalLight),points=()=>scene.children.filter(o=>o.isPointLight)
 let both=0,cube=0;more.forEach((m,i)=>m.at.set(i*2-6,.4,-3));look([-4,.86,-4],[-7,0,-6])
 for(let i=0;i<360;i++){for(const l of [...keys,points()[0]])l.shadow.needsUpdate=false;now.hour=12+i/90;c.at.set(-5+Math.sin(i/60)*1.2,.2,-4.6+Math.cos(i/47));part.tick(1/60);if(points().length!==4)wrong.push('there are '+points().length+' lamps');both+=keys.every(l=>l.shadow.needsUpdate);cube+=points()[0].shadow.needsUpdate}
 if(both)wrong.push(`near and far in one frame, ${both} times`);if(!cube)wrong.push('the lantern throws no shadow');if(points()[0].position.distanceTo(c.at)>.02)wrong.push('the shadow is not the one of the lantern in the hand')
 if(more.filter(m=>m.light).length!==3)wrong.push('the other lamps do not go to the nearest three');for(const m of [c,...more])m.free();run(.1);if(points().some(l=>l.intensity))wrong.push('a lamp that nobody holds burns')
 check('four lamps',wrong.slice(0,4),`${cube} shadows of the lamp in 360 frames`)
}
{
 // A gap of two by three centimetres comes out as such.
 const wrong=[],c=cover(200,100);c.lay([[0,0],[200/DOTS,0],[200/DOTS,100/DOTS],[0,100/DOTS]]);const none=spots(c.picture(),200,100).length,d=cover(200,100);d.lay([[0,0],[.5,0],[.5,1],[0,1]]);d.lay([[.52,0],[2,0],[2,1],[.52,1]]);d.lay([[.5,.03],[.52,.03],[.52,1],[.5,1]])
 const one=spots(d.picture(),200,100);if(none)wrong.push('a closed roof has gaps');if(one.length!==1||abs(one[0].A*1e4-6)>1)wrong.push(`a gap of 6 cm2 has ${one.map(q=>(q.A*1e4).toFixed(1))}`)
 for(const [id,...q] of bare)if(q.filter(h=>h.A>.0065).length>(id==='faggio1'?3:0))wrong.push(id+' has holes where the rain comes in')
 check('gaps in the roof',wrong,bare.map(([id,...q])=>`${id} ${q.length}`).join(', '))
}
// ── A house that changes ──
// A page of its own, with the head at one place, and what a maker of houses
// hands over: the slabs of the roofs and what is left open between stones.
function bench(plan=found,at=[-4,.86,-4],to=[-7,0,-6],hour=12,more){
 const now={month:10,day:5,hour},scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.043,240),game={scene,camera,renderer:{shadowMap:{}},journey:{now},name(){},find(){}},look=(a,b)=>{camera.position.set(...a);camera.lookAt(...b);camera.updateMatrixWorld(true)};look(at,to)
 const part=make(game,plan,more),b={now,scene,camera,game,part,look,ms:0,run(s,each){for(let i=0;i<s*60;i++){each?.(i);const t=performance.now();part.tick(1/60);b.ms=Math.max(b.ms,performance.now()-t)}},rooms:()=>game.daylight.rooms(),room:(h,n)=>b.rooms().find(r=>r.home===h&&r.name===n),lux:(r,p,n)=>{const e=r.at(V(...p),V(...n));return (.3*e[0]+.6*e[1]+.1*e[2])*game.daylight.hour().lux},floor:()=>b.lux(b.room('faggio','up'),[-5.25,-.7,-4.7],[0,1,0])};return b
}
const gaps=b=>{for(const o of b.rooms().flatMap(r=>r.openings)){if(o.filled)b.game.daylight.fill(o.id,filling(o,o.at*100|0,10));else if(o.leaf&&!o.next)b.game.daylight.fill(o.id,leaf(o,o.at*70|0))}}
const dress=b=>{for(const home of ['faggio','sole'])for(const side of [0,1]){const r=roof(home,found[home],side);b.game.daylight.roof(home,side,r.slabs,r.strips)}gaps(b)}
const other=(plan,...c)=>{plan=structuredClone(plan);for(const [id,o] of c)Object.assign(plan[id[0]==='F'?'faggio':'sole'].open[id],o);return plan}
const eye=light.dayEye.value,walls=Object.entries({...found.faggio.open,...found.sole.open}).filter(([,o])=>!Array.isArray(o.at))
{
 // Every opening as large as it may be, with every leaf, and small again.
 const wrong=[],b=bench();b.run(.1);dress(b);b.run(1);let plan=found,n=0,most=0
 const step=(plan,what)=>{try{b.part.refresh({},plan);b.run(2/60);gaps(b);b.run(3/60);n++;most=Math.max(most,...b.rooms().map(r=>light.dayBox.value[r.k*28+14]+light.dayBox.value[r.k*28+15]))}catch(e){wrong.push(what+': '+e.message);return false}return true}
 all:for(const [id,o] of walls)for(const c of [{size:o.max,leaf:'plank'},{size:[o.max[0]*.8,o.max[1]*.83],leaf:'filled'},{size:o.max,leaf:'glass'},{size:o.size,leaf:'board'},{size:o.max,leaf:'old'}])if(!step(plan=other(plan,[id,c]),id+' '+c.leaf))break all
 if(process.argv[2])for(const [name,goal] of Object.entries(JSON.parse(fs.readFileSync(process.argv[2]+'/homes.json','utf8')).homes)){const deeds=way(goal);let was='';for(let k=1;k<=deeds.length;k++){const plan=apply(found,deeds.slice(0,k)),is=JSON.stringify([plan.faggio.open,plan.sole.open]);if(is!==was&&!step(plan,name+' '+k))break;was=is}}
 // A phone may have 224 vectors for a material, and the stone takes 100 of its own.
 const mine=(light.dayBox.value.length+light.dayPane.value.length)/4;if(mine>115)wrong.push(`the shader takes ${mine} vectors for the rooms`)
 if(most<PANES-4)wrong.push(`only ${most} of ${PANES} panes were ever hung`)
 const {width,height}=light.dayGaps.value[0].image,list=[...slots.values()];for(const [i,q] of list.entries()){if(q.x<8||q.y<8||q.x+q.w>width-8||q.y+q.h>height-8)wrong.push('a picture lies over the edge');for(const p of list.slice(0,i))if(q.x<p.x+p.w+8&&p.x<q.x+q.w+8&&q.y<p.y+p.h+8&&p.y<q.y+q.h+8)wrong.push('two pictures lie on each other')}
 check('openings change as often as one likes',wrong.slice(0,4),`${n} changes, up to ${most} of ${PANES} pictures of gaps in ${width} x ${height} points`);b.part.dispose()
}
{
 // One stands in the shut room, and something is built in the other house, then
 // in this one. And afterwards the light is the same as in a new page.
 const wrong=[],b=bench();b.run(.1);dress(b);b.run(5);const wide=eye[0],lit=b.floor(),one=other(found,['S.pass.door',{leaf:'plank'}]),two=other(one,['F.wood.light',{leaf:'glass'}]);let least=99,step=0,was=lit
 const watch=()=>{least=Math.min(least,eye[0]);const v=b.floor();step=Math.max(step,abs(v/was-1));was=v;if(b.game.daylight.find(b.camera.position)<0)wrong.push('the head is out of doors')}
 b.part.refresh({},one);gaps(b);b.run(2,watch);if(least<wide*.97)wrong.push(`a door in the other house closes the eye from ${wide.toFixed(1)} to ${least.toFixed(1)}`);if(step>.02)wrong.push(`and the light of this room jumps by ${(step*100).toFixed(0)} percent`)
 const before=b.floor(),still=step;least=99;b.part.refresh({},two);gaps(b);b.run(3,watch);if(least<wide*.6)wrong.push(`a window in this room closes the eye to ${least.toFixed(1)}`);if(!(b.floor()>before*1.1))wrong.push('a new window gives no light')
 const c=bench(two);c.run(.1);dress(c);c.run(3);let far=0;for(const [i,r] of b.rooms().entries()){const s=c.rooms()[i];if(r.k!==s.k||r.sets.length!==s.sets.length)wrong.push(r.name+' has other openings than in a new page');for(let j=0;j<r.light.length;j++)far=Math.max(far,abs(r.light[j]-s.light[j])/(s.mean+s.light[j]))}
 if(far>.03)wrong.push(`the light is up to ${(far*100).toFixed(1)} percent another one than in a new page`)
 check('a deed leaves the light on',wrong.slice(0,4),`eye ${least.toFixed(1)} of ${wide.toFixed(1)}, largest step from the other house ${(still*100).toFixed(1)} %, like a new page to ${(far*100).toFixed(2)} %`)
 // Work comes in slices. Other programs stop this one now and then, so of five
 // runs the quickest counts.
 {const wrong=[];let ms=1e9;for(let i=0;i<5;i++){b.ms=0;const t=performance.now();b.part.refresh({},i%2?two:found);const first=performance.now()-t;b.run(1.5);ms=Math.min(ms,Math.max(first,b.ms))}if(ms>12)wrong.push(`a step takes ${ms.toFixed(0)} ms`);check('and nobody waits for it',wrong,`longest step ${ms.toFixed(1)} ms`)}
 b.part.dispose();c.part.dispose()
}
{
 // One slab of three hundred is pushed back.
 const wrong=[],b=bench();b.run(.1);dress(b);b.run(3);const r=roof('faggio',found.faggio,0),d=b.game.daylight,first=d.roof('faggio',0,r.slabs,r.strips),slot=slots.get('faggio0'),{data,width}=light.dayGaps.value[0].image,cut=()=>{const a=[];for(let y=0;y<slot.h;y++)a.push(...data.subarray((slot.y+y)*width+slot.x,(slot.y+y)*width+slot.x+slot.w));return Buffer.from(a)}
 const gone=r.slabs.findIndex(s=>s.row>2&&d.roof('faggio',0,r.slabs.filter(q=>q!==s),r.strips).length>first.length);d.roof('faggio',0,r.slabs,r.strips)
 const g=first[0],[x0,y0,x1,y1]=g.box,push=[...r.slabs,{pts:[[x0-.05,y0-.05],[x1+.05,y0-.05],[x1+.05,y1+.05],[x0-.05,y1+.05]]}],pull=r.slabs.filter((s,i)=>i!==gone);let ms=1e9
 for(let i=0;i<7;i++){for(const l of [push,r.slabs]){const t=performance.now();d.roof('faggio',0,l,r.strips);ms=Math.min(ms,performance.now()-t)}}
 const closed=d.roof('faggio',0,push,r.strips);if(closed.some(q=>q.at===g.at)||closed.length>=first.length)wrong.push('the spot is still open')
 const open=d.roof('faggio',0,pull,r.strips),picture=cut(),c=bench();c.run(.1);const anew=c.game.daylight.roof('faggio',0,pull,r.strips);if(!picture.equals(cut()))wrong.push('the picture is not the one of a new page')
 if(anew.length!==open.length||anew.some((q,i)=>abs(q.A-open[i].A)>1e-9))wrong.push(`${open.length} gaps, in a new page ${anew.length}`);if(ms>4)wrong.push(`it takes ${ms.toFixed(1)} ms`)
 check('one slab is pushed back',wrong,`${ms.toFixed(2)} ms, ${first.length} gaps, one slab less ${open.length}`);b.part.dispose();c.part.dispose()
}
{
 // Glass lets the day in, whoever says what about a door.
 const wrong=[],lux=leaf=>{const b=bench(other(found,...['F.pass.door','F.valley.eye','F.wood.light'].map(id=>[id,{leaf}])));b.run(.1);dress(b);for(const [id] of walls)b.game.daylight.mix(id,0);b.run(3);const v=b.floor();b.part.dispose();return v},hole=lux('hole'),boards=lux('plank'),say=[]
 for(const k of ['glass','pane','sash','bar']){const v=lux(k);say.push(`${k} ${v.toFixed(0)}`);if(!(v>.7*hole&&v<hole))wrong.push(`${k} gives ${v.toFixed(1)} lux, a hole ${hole.toFixed(1)}`)}
 if(!(boards<.7*hole))wrong.push('boards let light through');check('windows',wrong,`hole ${hole.toFixed(0)} lux, ${say.join(', ')}, boards ${boards.toFixed(0)}`)
}
{
 // The first morning: fog, and no shadow with an edge. Numbers of the land.
 const wrong=[],smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},air=({day,hour},out={})=>{out.sun=day===1?smooth(hour,11.4,13.1):1;return out},b=bench(found,[1,1.6,2],[0,1,-3],10,{air}),key=b.scene.children.find(o=>o.isDirectionalLight),had=()=>b.game.daylight.seen().near
 b.run(1);const clear=key.intensity;b.now.day=1;b.run(.1);const n=had();b.run(4,i=>{b.now.hour=10+i/300;b.game.shadow.ask([1,2],1)});if(key.intensity>.01)wrong.push('the sun shines through the fog');if(had()!==n)wrong.push('and a shadow is drawn for it')
 b.now.hour=13.5;b.run(1);const later=key.intensity;if(!(later>1&&clear>1))wrong.push(`later it does not come out: ${later}`)
 check('fog on the first morning',wrong,`sun 0 at ten, ${later.toFixed(1)} after one, on another day ${clear.toFixed(1)}`);b.part.dispose()
}
{
 // Whoever wakes up in the room sees it, and both shadows get their turn.
 const wrong=[],b=bench();b.part.tick(1/60);const first=eye[0];b.run(3);if(!(first>.8*eye[0]))wrong.push(`the eye begins at ${first.toFixed(1)} and goes to ${eye[0].toFixed(1)}`)
 const s=b.game.daylight.seen(),near=s.near,far=s.far;b.run(10,i=>{b.now.hour=9+i/300;b.game.shadow.ask([-3,-4],1)});const e=b.game.daylight.seen();if(e.far-far<10)wrong.push(`the far shadow is drawn ${e.far-far} times while the sun goes on two hours`)
 check('the first picture, and shadows in turn',wrong,`eye ${first.toFixed(1)}, near ${e.near-near}, far ${e.far-far}`)
 // The page draws once more after everything is gone.
 const after=[],old=b.scene.background;b.part.dispose();try{for(let i=0;i<60;i++)b.part.tick(1/60)}catch(e){after.push(e.message)}if(b.scene.background!==null||old===null)after.push('the background is not what it was');check('a tick after dispose',after)
}
{
 // Nothing new in a frame, or the page stops now and then to clear it away.
 v8.setFlagsFromString('--expose-gc');const gc=vm.runInNewContext('gc'),wrong=[],b=bench(),say=[];b.run(.1);dress(b);b.run(3);const c=b.game.lamps.claim('hand'),used=()=>process.memoryUsage().heapUsed
 const count=(each,tick=true)=>{for(let i=0;i<600;i++){each(i);if(tick)b.part.tick(1/60)}gc();let sum=0,last=used();for(let i=0;i<2000;i++){each(i);if(tick)b.part.tick(1/60);const h=used();if(h>last)sum+=h-last;last=h}return sum/2000/1024},none=count(()=>{},false)
 for(const [name,most,at,each] of [['on the meadow',2.5,[12,2.2,2],()=>c.power=0],['in the shut room',2.5,[-4,.86,-4],()=>c.power=0],['with a lantern',2.5,[-4,.86,-4],i=>{c.power=1;b.now.hour=17.86;c.at.set(-5+Math.sin(i/60)*1.2,.2,-4.6+Math.cos(i/47))}]]){b.look(at,[-7,0,-6]);const k=Math.max(0,count(each)-none);say.push(`${name} ${k.toFixed(1)}`);if(k>most)wrong.push(`${name} ${k.toFixed(1)} kB in every frame`)}
 check('it leaves no litter',wrong,say.join(', ')+' kB a frame');b.part.dispose()
}
done('The light holds')
