// node tests/dayMeadow.mjs [phone]     what grows, blows and calls on the slope of the new entry, by its owner
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const PHONE=process.argv[2]==='phone';if(PHONE)globalThis.casaPhone=true
const {T,world,makers,check,done,site}=await import('./stub/day.mjs')
const {air,tear}=await import('../src/day/air.js'),{cover,toWay,step,LONG}=await import('../src/day/meadow.js'),{read,phone,shared}=await import('../src/day/skins.js'),{first,trees}=await import('../src/day/trees.js'),{ear,jay,tractor,drop}=await import('../src/day/place-sound.js')
const places=await import('../src/places.js'),{found}=await import('../src/foundState.js'),{hypot,abs,min,max,exp,atan2}=Math
const LEAF='Birch leaves',[SX,SZ]=places.spots.flatStone||[22,41],eyes=[SX,site.ground(SX,SZ)+1.635,SZ]
const count=o=>{const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;return n*(Number.isFinite(g.instanceCount)?g.instanceCount:1)}
let outside
const makeLand=makers.land
makers.land=(g,p)=>{const land=makeLand(g,p);outside=new Set(land.outside);return land}
const w=world(null,{box:null});makers.land=makeLand;w.tick(.016)
const boxesNear=(x,z)=>[found.faggio.box,found.sole.box].some(b=>x>b[0]-1&&x<b[2]+1&&z>b[1]-1&&z<b[3]+1)
{
 // From the first place, looking down the slope as one wakes there.
 const wrong=[],c=new T.PerspectiveCamera(w.camera.fov||62,16/9,.05,900);c.position.set(...eyes);c.rotation.set(atan2(1.2-eyes[1],hypot(SX+1.6,SZ+4.7)),atan2(SX+1.6,SZ+4.7),0,'YXZ');c.updateMatrixWorld(true);c.updateProjectionMatrix()
 const v=new T.Vector3(),seen=(name,near,far)=>{const p=w.find(name).geometry.attributes.position;let n=0;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const d=hypot(v.x-eyes[0],v.y-eyes[1],v.z-eyes[2]);if(d<near||d>far)continue;v.project(c);if(abs(v.x)<1&&abs(v.y)<1&&v.z<1)n++}return n}
 const bark=seen('Birch posts',3,8),leaves=seen(LEAF,3,8),gate=seen('Old gate',3,10),stalks=seen('Stalks and fern leaves',1.5,8)
 if(bark<100||leaves<400)wrong.push(`the birch shows ${bark} points of bark and ${leaves} of leaves`);if(gate<200)wrong.push(`the gate shows ${gate} points`);if(stalks<60)wrong.push(`${stalks} points of stalks`)
 const d=hypot(first[0]-SX,first[1]-SZ);if(d>6||d<3)wrong.push(`the birch stands ${d.toFixed(1)} m away`)
 // The way down is in the picture too, and starts at one's feet.
 let on=0;for(let s=0;s<LONG;s+=.5){const [x,z]=step(s);v.set(x,site.ground(x,z),z).project(c);if(abs(v.x)<1&&abs(v.y)<1&&v.z<1)on++}if(on<16)wrong.push(`${on/2} m of the way can be seen`)
 check('something near by at the first look',wrong,`birch at ${d.toFixed(1)} m, ${on/2} m of the way in view`)
}
{
 // The fog opens for some breaths, so that one sees a roof, and shuts again.
 const wrong=[],thick=air({day:1,hour:10.5}).density,far=hypot(eyes[0]+1.6,eyes[1]-1.2,eyes[2]+4.7),through=s=>exp(-((thick*tear(s)*far)**2))
 const at=s=>through(s);if(at(0)>.02)wrong.push('the roof shows at once: '+at(0).toFixed(3));let best=0,when=0;for(let s=0;s<10;s+=.1)if(at(s)>best){best=at(s);when=s}
 if(best<.25||best>.75)wrong.push(`at the best of the first ten seconds ${best.toFixed(2)} of the roof comes through`);if(at(14)>.03)wrong.push('it does not close again')
 let open=0;const times=[];for(let s=10,was=false;s<600;s+=.25){const o=tear(s)<.75;if(o&&!was)times.push(s);was=o;open+=o?.25:0}const gaps=times.slice(1).map((t,i)=>t-times[i]);if(open/590>.4)wrong.push('it is open most of the time');if(new Set(gaps.map(g=>g.toFixed(0))).size<3)wrong.push('it opens like a clock: '+gaps)
 let leap=0;for(let s=0;s<200;s+=1/60)leap=max(leap,abs(tear(s+1/60)-tear(s)));if(leap>.02)wrong.push('the fog jumps by '+leap)
 check('the roof shows for a moment and is gone',wrong,`${(best*100).toFixed(0)} % of it at ${when.toFixed(1)} s, open ${(open/5.9).toFixed(0)} % of ten minutes`)
}
{
 const wrong=[],boxes=[found.faggio.box,found.sole.box],c=[0,0,0,1];let bald=0
 // What stands up keeps out of the rooms and off the way.
 for(const [name,free] of [['Stalks and fern leaves',.35],['Meadow stones',0]]){const g=w.find(name).geometry,p=g.attributes.position;let inside=0,on=0;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);if(boxes.some(b=>x>b[0]+.1&&x<b[2]-.1&&z>b[1]+.1&&z<b[3]-.1))inside++;if(free&&y-site.ground(x,z)<.2&&toWay(x,z)[0]<free*.6)on++}if(inside)wrong.push(`${name}: ${inside} points in a house`);if(on)wrong.push(`${name}: ${on} points on the way`)}
 // On the way and in the houses grass is refused, on the meadow it is not.
 for(let s=12;s<LONG-3;s+=.5){const [x,z]=step(s);cover(x,z,c);if(c[0]<.42)bald++}if(bald>LONG*.35)wrong.push(`the way is grown over in ${bald} of ${(LONG*2-30).toFixed(0)} places`)
 let grass=0,n=0;for(let x=6;x<44;x+=.7)for(let z=-20;z<40;z+=.7){if(toWay(x,z)[0]>1.2){n++;cover(x,z,c);if(c[0]<.3)grass++}}if(grass/n<.94)wrong.push(`only ${(100*grass/n).toFixed(0)} % of the meadow has grass`)
 let off=0;for(let x=-12;x<50;x+=1.37)for(let z=-28;z<55;z+=1.61){cover(x,z,c);const m=read(x,z,2);off=max(off,abs(m-c[2])*(toWay(x,z)[0]>1&&boxes.every(b=>hypot(max(b[0]-x,x-b[2],0),max(b[1]-z,z-b[3],0))>1)?1:0))}if(off>.3)wrong.push('the map says something else than the ground: '+off.toFixed(2))
 check('grass on the meadow, none on the way or in a room',wrong,`${(100*grass/n).toFixed(0)} % green or straw`)
}
{
 // Tufts take their height from a picture. Where that says something else than
 // the slope they hang in the air, and from the car one sees far uphill.
 const wrong=[],t=shared.landTall.value[0].image;let off=0,at='';const NX=t.width,NZ=t.height,X0=-50,Z0=-66
 for(let x=-48;x<76;x+=2.3)for(let z=-64;z<84;z+=2.1){const u=(x-X0)*2,v=(z-Z0)*2,i=u|0,j=v|0,f=u-i,g=v-j,h=(a,b)=>T.DataUtils.fromHalfFloat(t.data[(j+b)*NX+i+a]),y=(h(0,0)*(1-f)+h(1,0)*f)*(1-g)+(h(0,1)*(1-f)+h(1,1)*f)*g+6+.33*(z-20),d=abs(y-site.ground(x,z));if(d>off&&!boxesNear(x,z)){off=d;at=`${x.toFixed(0)}, ${z.toFixed(0)}`}}
 if(NX!==257||NZ!==305)wrong.push('the picture has another size: '+[NX,NZ]);if(off>.09)wrong.push(`at ${at} the grass stands ${off.toFixed(2)} m off the ground`)
 check('grass stands on the ground, also past the edge',wrong,`${(off*100).toFixed(1)} cm at most, at ${at}`)
}
{
 const wrong=[],r=trees();for(const [x,z,rad] of [...r.near,...r.birch])if(toWay(x,z)[0]<rad+.55)wrong.push(`a trunk stands on the way at ${x.toFixed(1)}, ${z.toFixed(1)}`)
 for(const t of [...r.near,...r.birch])if([found.faggio.box,found.sole.box].some(b=>t[0]>b[0]-.6&&t[0]<b[2]+.6&&t[1]>b[1]-.6&&t[1]<b[3]+.6))wrong.push('a tree grows through a house')
 check('trees beside the way and off the walls',wrong,`${r.near.length} in the wood, ${r.birch.length} birches, ${r.deep.length} far away`)
}
{
 // The whole land once, without the shadow. The house and the things in it are
 // other parts, so there is room left under the limits for the whole view.
 const wrong=[]
 if(PHONE!==phone)wrong.push('The wrong terrain detail was loaded')
 for(const key of ['Grey ground','Valley','Meadow stones',LEAF,'Old gate','Blades of grass leaves'])if(!outside.has(w.find(key)))wrong.push(key+' missing from the cost of the meadow')
 let tri=0,calls=0;w.scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;if(outside.has(o)){if(!o.isPoints)tri+=count(o)*(o.isInstancedMesh?o.count:1);calls++}const p=o.geometry.attributes.position.array;for(let i=0;i<p.length;i+=7)if(!Number.isFinite(p[i])){wrong.push(o.name+' has a number that is none');break}})
 const most=phone?52e4:9e5;if(tri>most)wrong.push(`${tri} triangles, ${most} are allowed`);if(calls>110)wrong.push(calls+' draws');check('not more than the page can carry',wrong,`${phone?'phone':'desktop'}: ${calls} draws, ${(tri/1e3).toFixed(0)} thousand triangles`)
}
{
 const sum=g=>{const h=createHash('sha1');for(const n of ['Tufts of grass leaves','Meadow stones','Old gate','Birch posts',LEAF,'Beech leaves','Valley','Fallen leaves']){const o=g.find(n);for(const k in o.geometry.attributes){const a=o.geometry.attributes[k].array;h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))}}return h.digest('hex')}
 const a=sum(w),v=world(null,{box:null}),b=sum(v);v.dispose();check('the same place every time',a===b?[]:['two worlds are not the same'],a.slice(0,8))
}
{
 // To the left it is heard on the left, and turning the head turns it.
 const wrong=[],o={gain:0,pan:0,cut:0};ear(0,0,0,[-10,0],8,o);const l=o.pan,g=o.gain;ear(0,0,0,[10,0],8,o);const r=o.pan;ear(0,0,Math.PI,[10,0],8,o);const t=o.pan;ear(0,0,0,[0,-10],8,o);const f=o.pan,ahead=o.cut;ear(0,0,0,[0,10],8,o);const back=o.cut;ear(0,0,0,[-40,0],8,o)
 if(!(l<-.5&&r>.5))wrong.push(`left ${l}, right ${r}`);if(!(t<-.5))wrong.push('turning round does not turn it: '+t);if(abs(f)>.01)wrong.push('ahead it sits to one side');if(!(o.gain<g*.2))wrong.push('far away it is as loud as near by');if(!(back<ahead))wrong.push('behind the head it is as bright as before it')
 for(const [n,x] of [['jay',jay(5)],['tractor',tractor(3)],['drop',drop(0,1)],['ring',drop(2,1)]]){let top=0,sum=0;for(const v of x){if(!Number.isFinite(v)){top=NaN;break}top=max(top,abs(v));sum+=v}if(!(top>.5&&top<=1))wrong.push(`${n} goes up to ${top}`);if(abs(sum/x.length)>.02)wrong.push(`${n} pushes the cone of the loudspeaker out: ${sum/x.length}`)}
 check('each sound comes from its side',wrong)
}
{
 // Ten minutes of the place with an ear that writes down what is started.
 const wrong=[],started=[];let now=0,open=0;const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){if(!Number.isFinite(v))wrong.push('a control gets '+v)},cancelScheduledValues(){}})
 class Ear{constructor(){this.sampleRate=48000;this.state='running';this.destination=this.node('end')}get currentTime(){return now}node(kind){const self=this,o=new Proxy({kind,context:self,connect:n=>n,disconnect(){}},{get(t,k){if(k in t||typeof k==='symbol')return t[k];return t[k]=param()},set(t,k,v){t[k]=v;return true}});return o}
  createBuffer(c,n,r){const d=new Float32Array(n);return {duration:n/r,length:n,numberOfChannels:c,sampleRate:r,getChannelData:()=>d,copyToChannel(x){d.set(x)}}}resume(){return Promise.resolve()}decodeAudioData(){return Promise.resolve({duration:40,length:4e4,numberOfChannels:2})}
  createBufferSource(){const o=this.node('source'),events=new EventTarget()
   o.addEventListener=events.addEventListener.bind(events)
   o.removeEventListener=events.removeEventListener.bind(events)
   o.onended=null
   let end;o.start=(t,from=0)=>{open++;if(o.loop!==true||!0)started.push([now,o.buffer?.duration,o.loop])};o.stop=t=>{end=t;ends.push([t,()=>{open--;events.dispatchEvent(new Event('ended'));o.onended?.()}])};return o}}
 const ends=[];for(const k of ['BiquadFilter','Gain','StereoPanner','DynamicsCompressor','Oscillator','Convolver','Delay','WaveShaper','Analyser','ChannelMerger','ChannelSplitter'])Ear.prototype['create'+k]=function(){const o=this.node(k);if(k==='Oscillator'){o.start=()=>{};o.stop=()=>{}}return o}
 globalThis.AudioContext=Ear;const was=globalThis.fetch;globalThis.fetch=()=>Promise.resolve({ok:true,status:200,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8)),json:()=>Promise.resolve({})})
 const sound=await import('../src/sound.js');let why='';try{sound.audioStart(false)}catch(e){why=e.message}
 if(!sound.soundBus())wrong.push('no bus: '+why);else{
  const {make}=await import('../src/day/place-sound.js'),sky=air({day:1,hour:10.5}),part=make(w,sky);w.camera.position.set(...eyes);part.tick(.016);for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,5))
  const run=(clock,s)=>{const n0=started.length,e0=[...part.events];Object.defineProperty(w.journey,'now',{configurable:true,value:{...old,...clock}});const got=[],before=now;for(;now<before+s;now+=.05){part.tick(.05);while(part.events.length&&part.events.at(-1)!==run.last){run.last=part.events.at(-1);got.push(run.last)}for(let i=ends.length;i--;)if(ends[i][0]<now)ends.splice(i,1)[0][1]()}return {got,n:started.length-n0}},old=w.journey.now
  const day=run({day:1,hour:10.5,at:0,light:'day'},600),kinds=day.got.map(e=>e[0]),at=k=>day.got.filter(e=>e[0]===k).map(e=>e[1]);if(!(at('jay')[0]<12))wrong.push('no jay in the first seconds: '+at('jay')[0]);if(!(at('bells')[0]<12))wrong.push('no bells in the first seconds')
  if(!(at('tractor')[0]<25))wrong.push('no tractor at the start');if(kinds.includes('owl'))wrong.push('an owl by day');if(open>40)wrong.push(open+' sounds are open at once')
  const gaps=at('bells').slice(1).map((t,i)=>t-at('bells')[i]),mean=gaps.reduce((a,b)=>a+b,0)/gaps.length,spread=Math.sqrt(gaps.reduce((a,b)=>a+(b-mean)**2,0)/gaps.length);if(!(spread>mean*.15))wrong.push(`the bells come like a clock, each ${mean.toFixed(0)} s`)
  const night=run({day:1,hour:21.5,at:4,light:'night'},600).got.map(e=>e[0]);if(!night.includes('owl'))wrong.push('no owl at night');if(night.some(k=>/jay|robin|tit|bells|tractor/.test(k)))wrong.push('birds or bells at night: '+night)
  part.dispose();Object.defineProperty(w.journey,'now',{configurable:true,value:old});check('a day and a night to listen to',wrong,`in ten minutes ${kinds.length} calls by day, ${night.length} by night, ${day.n} sounds started`)
 }
 if(wrong.length&&!sound.soundBus())check('a day and a night to listen to',wrong);globalThis.fetch=was
}
w.dispose()
if(!PHONE){const p=spawnSync(process.execPath,['--max-old-space-size=2048',new URL(import.meta.url).pathname.replace(/^\/(\w:)/,'$1'),'phone'],{encoding:'utf8'});console.log(p.stdout.replace(/^/gm,'  | '));if(p.status)check('the same on a phone',['see above '+p.stderr.slice(0,400)])}
done('What grows, blows and calls is in order')
