// node tests/daySky.mjs     the light out of doors: sun, shade, sky, haze and fog
// Squares of the four things most of the place is made of are laid into the
// light by numbers, and what the screen shows of them is asked for.
import {world,check,done} from './stub/day.mjs'
import {hours,end} from '../src/daylight.js'
import {yard,YARD,shade} from '../src/day/sky.js'
import {curve,yardAt} from './dark/slow.mjs'
import {found} from '../src/foundState.js'
import {skin} from '../src/ware.js'
import * as T from 'three'
const {PI,abs,max,min}=Math,lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],screen=c=>{const s=curve(end(...c));return 100*lum(s)}
const SQUARES={schist:[.18,.182,.185],larch:[.155,.14,.12],boards:[.25,.22,.165],'dry grass':[.29,.25,.14]}
const at=h=>{const o=hours(h);return {...o,eye:1/(1+.052*o.sun)}},lit=(h,k,sun,up=.5)=>k.map((a,j)=>a/PI*(h.sky*(h.skyHue[j]*up+h.earth[j]*(1-up))+sun*h.sun*h.sunHue[j])*h.eye)
{
 // A wall that the sun looks at, and the one round the corner.
 const wrong=[],say=[]
 for(const [name,h] of [['noon',at(32)],['afternoon',at(16)],['evening',at(5)]])for(const [k,a] of Object.entries(SQUARES)){
  const face=name==='noon'?.8:.95,s=lit(h,a,face),d=lit(h,a,0),r=lum(s)/lum(d),blue=(d[2]/d[0])/(s[2]/s[0]);say.push([name,k,screen(s).toFixed(0),screen(d).toFixed(0),r.toFixed(1),blue.toFixed(2)])
  if(!(r>3.2&&r<9))wrong.push(`${k} at ${name}: sun to shade ${r.toFixed(1)}`);if(!(blue>1.35))wrong.push(`${k} at ${name}: the shade is not bluer, ${blue.toFixed(2)}`)
  if(!(screen(s)-screen(d)>(name==='evening'?12:20)))wrong.push(`${k} at ${name}: ${screen(s).toFixed(0)} beside ${screen(d).toFixed(0)} on the screen`);if(screen(d)<8||screen(s)>85)wrong.push(`${k} at ${name} is lost: ${screen(s).toFixed(0)}, ${screen(d).toFixed(0)}`)
 }
 check('sun and shade are two lights',wrong.slice(0,5),'');console.log('      hour       square     sun shade ratio bluer');for(const [a,b,...c] of say)console.log('      '+a.padEnd(11)+b.padEnd(10)+c.map(v=>v.padStart(5)).join(' '))
}
{
 // The sky is deep above and pale over the ridges, all day, and it never jumps.
 const wrong=[];let was=null,step=0
 for(let h=-14;h<=36;h+=.25){const o=at(h),k=lum(o.low)/lum(o.top);if(k<1.7)wrong.push(`at ${h} degrees it is flat, ${k.toFixed(2)}`);if(o.top[2]/o.top[0]<1.7)wrong.push(`at ${h} degrees it is not blue above`)
  const v=[...o.low,...o.top,o.sky,...o.sunHue.map(c=>c*o.sun)];if(was)step=max(step,...v.map((c,i)=>abs(c-was[i])/(was[i]+(i>5?1:.03))));was=v}
 if(step>.16)wrong.push(`it jumps by ${(step*100).toFixed(0)} percent in a minute`);const noon=at(32),low=at(4);if(!(low.sunHue[0]/low.sunHue[2]>2.2&&noon.sunHue[0]/noon.sunHue[2]<2))wrong.push('the sun has one colour all day')
 check('a sky with depth',wrong.slice(0,4),`at noon above ${screen(noon.top.map(v=>v*noon.eye)).toFixed(0)}, over the ridges ${screen(noon.low.map(v=>v*noon.eye)).toFixed(0)}, largest step in a minute ${(step*100).toFixed(0)} %`)
}
{
 // Between the houses there is less sky, and it gets less slowly.
 const wrong=[],share=(x,y,z)=>yardAt([x,y,z],[0,1,0])[0],open=share(14,.6,3),mid=share((found.faggio.box[2]+found.sole.box[0])/2,-1.6,(max(found.faggio.box[1],found.sole.box[1])+min(found.faggio.box[3],found.sole.box[3]))/2);let step=0,t=performance.now(),n=0,longest=0
 for(let x=-9;x<15;x+=.1)for(const z of [-9,-6,-3,0,3])step=max(step,abs(share(x+.1,.2,z)-share(x,.2,z)));if(!(open>.9))wrong.push(`on the meadow ${open.toFixed(2)}`);if(!(mid<.72&&mid>.15))wrong.push(`between the houses ${mid.toFixed(2)}`);if(step>.16)wrong.push(`an edge of ${step.toFixed(2)} in ten centimetres`)
 const all=yard(found);let e;do{const a=performance.now();e=all.next();longest=max(longest,performance.now()-a);n++}while(!e.done);if(e.value.length!==4*YARD.n[0]*YARD.n[1]*YARD.n[2]||e.value.some(v=>!(abs(v)<=1)))wrong.push('it has numbers that are none')
 check('the sky left between the houses',wrong,`meadow ${open.toFixed(2)}, passage ${mid.toFixed(2)}, largest step ${step.toFixed(2)} in 10 cm, ${n} slices, ${(performance.now()-t).toFixed(0)} ms, the longest ${longest.toFixed(1)}`)
}
{
 // The page itself: the outer stones of an open door keep the light of the sky,
 // fog and the shade behind it are one grey, and nobody sees a hole.
 const wrong=[],w=world(null),n=w.journey.now;let hour=12;Object.defineProperty(w.journey,'now',{configurable:true,get:()=>Object.assign(n,{day:4,hour,month:10})})
 for(let i=0;i<90;i++)w.tick(1/60);w.daylight.mix('F.pass.door',1);for(let i=0;i<120;i++)w.tick(1/60)
 const o=w.daylight.rooms().flatMap(r=>r.openings).find(o=>o.id==='F.pass.door'&&!o.next),h=w.daylight.hour(),say=[],rooms=w.daylight.rooms(),p=new T.Vector3(),q=new T.Vector3()
 for(const deep of [.03,.10,.2,.3]){const a=o.axis?2:0;p.setComponent(2-a,o.at+o.hu-.02);p.y=o.y;p.setComponent(a,o.out+o.side*deep);q.set(0,0,0).setComponent(2-a,-1);const k=w.daylight.find(p),inn=k<0?0:w.daylight.find.share,[up]=yardAt(p.toArray(),q.toArray()),out=h.sky*(lum(h.skyHue)*up+lum(h.earth)*(1-up)),e=inn?lum(rooms[k].at(p,q)):0,v=out*(1-inn)+e*inn;say.push(+(v/(h.sky*lum(h.skyHue))).toFixed(3))}
 if(!(say[0]>.16))wrong.push(`soot at the edge, ${say[0]}`);if(say.some((v,i)=>i&&v<say[i-1]*.25))wrong.push('the light ends at an edge')
 for(const [t,day] of [[10,1],[12,4]]){hour=t;n.day=day;for(let i=0;i<30;i++)w.tick(1/60);const b=w.scene.background;if(!(b?.isColor&&b.g>.05&&b.g<1.35))wrong.push('the sky has no colour');const f=w.scene.fog?.color;if(f&&max(abs(f.r-b.r),abs(f.g-b.g),abs(f.b-b.b))>.02)wrong.push(`fog has another colour than what lies behind it: ${f.getHexString()}, ${b.getHexString()}`)}
 if(typeof shade.call!=='string')wrong.push('nobody says what shade the fog has')
 check('the outer stones of a door',wrong,`${say.join(', ')} of the light of the sky at 3, 10, 20 and 30 cm`);w.dispose?.()
}
{
 // Everything is drawn once before the first picture, and nobody sees that.
 const wrong=[],w=world(null),state=()=>{let s='';w.scene.traverse(o=>s+=(o.visible?1:0)+(o.frustumCulled?1:0));return s},was=state(),lamps=[];w.scene.traverse(o=>{if(o.isLight&&o.castShadow)lamps.push(o)});let calls=0,hidden=0,dark=0
 for(const l of lamps)l.shadow.needsUpdate=false
 w.daylight.warm(()=>{calls++;w.scene.traverse(o=>{if(!o.visible||o.frustumCulled)hidden++});for(const l of lamps)if(!l.shadow.needsUpdate)dark++})
 if(calls!==1)wrong.push(`it is drawn ${calls} times`);if(hidden)wrong.push(`${hidden} things are left out`);if(dark)wrong.push(`${dark} shadows are left out`);if(state()!==was)wrong.push('afterwards other things are to be seen');if(lamps.some(l=>!l.shadow.needsUpdate))wrong.push('the first picture keeps the shadows of hidden things')
 check('all is drawn once before the first picture',wrong,`${was.length/2} things, ${lamps.length} shadows`);w.dispose?.()
}
{
 // The program of the small things without what nobody finds on the first day.
 // Some cards took forty seconds for the whole of it.
 const wrong=[],long=[],n=T.ShaderLib.standard
 for(const both of [false,true]){const sh={uniforms:{},vertexShader:n.vertexShader,fragmentShader:n.fragmentShader};skin(undefined,both).onBeforeCompile(sh);const f=sh.fragmentShader;long.push(f.length-n.fragmentShader.length)
  if(/wareCr/.test(f))wrong.push('the bread is still in it');if((f.match(/wareBark\(/g)||[]).length!==2)wrong.push('bark is written out more than once');let d=0;for(const c of f)d+=c==='{'?1:c==='}'?-1:0;if(d)wrong.push(`${d} brackets are open`)}
 if(max(...long)>14000)wrong.push('it is as long as before');check('the program of the small things',wrong,`${long.join(' and ')} letters more than the plain one`)
}
done('The open air')
