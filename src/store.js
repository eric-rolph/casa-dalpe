import {found} from './foundState.js'
import {apply,clean,faults,may,roomOf,spot,stepOut,trim} from './plans.js'
import {follow,limits,lost,standing} from './site.js'
import {journeyKey} from './stays.js'

// What is kept: an ordered list of deeds, where every thing lies, how the day
// stands and where somebody stood. The house itself is never kept. It is built
// again from the found state and the deeds.
export const KEY=journeyKey
// The game before this one has its own two. They are looked at so that the
// title can offer the way back, and never written.
const BEFORE=['casa-dalpe.1','casa-dalpe.arrival.1']
const {round,max,min,hypot}=Math,mm=v=>round(v*1e3)/1e3,fine=v=>round(v*1e4)/1e4
const shelf=()=>{try{return globalThis.localStorage}catch{return null}}
export const oldGame=(box=shelf())=>{try{return BEFORE.some(k=>box.getItem(k)!=null)}catch{return false}}

// ── Things ───────────────────────────────────────────────────────────
// In a hand, leaning, fixed by a second thing, or simply lying there.
export const STATES=['held','leaning','lying','fixed']
const row=(n,v)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const name=v=>typeof v==='string'&&/^[\w. -]{1,40}$/.test(v)&&!Object.hasOwn(Object.prototype,v)
// Whoever makes a thing asks this first, for what has another name is never kept.
export {name as named}
function thingOf(t){
 if(!t||typeof t!=='object'||!name(t.kind)||!row(3,t.at))return null
 const turn=row(4,t.turn)&&hypot(...t.turn)>.5?t.turn.map(fine):[0,0,0,1]
 const out={kind:t.kind,at:t.at.map(mm),turn,state:STATES.includes(t.state)?t.state:'lying',held:null}
 if(out.state==='held')out.held=Number.isFinite(t.held)?t.held:1
 // What holds a fixed thing: a wedge, a peg, a stone, lime. Without that it leans.
 if(out.state==='fixed'){if(name(t.by))out.by=t.by;else out.state='leaning'}
 if(name(t.on))out.on=t.on
 // Its own small state, as its maker wants it: how full, how far open.
 if(t.keep!==undefined)out.keep=structuredClone(t.keep)
 return out
}
// After a reload no hand holds anything. What was in the air comes to rest on
// whatever is below it, or at the feet of whoever carried it, and a thing that
// fell out of the world lies where it can be found.
const under={y:0,id:'',surface:''}
export function settle(things,walk){
 const moved=[],feet=walk||{x:26,y:14.5,z:50}
 for(const [id,t] of Object.entries(things)){
  let [x,y,z]=t.at,was=t.state
  if(was==='held'){t.state='lying';t.held=null;standing(x,y,z,0,under)}
  else if(!lost(x,y,z))continue
  else{x=max(limits.x[0]+.5,min(limits.x[1]-.5,x));z=max(limits.z[0]+.5,min(limits.z[1]-.5,z));standing(x,y,z,.05,under);if(was==='fixed'){t.state='leaning';delete t.by}}
  // Not in the middle of a wall, and not on a roof somebody reached under.
  if(under.surface==='wall'||under.y>y+.05&&was==='held'){x=feet.x;z=feet.z;standing(x,feet.y,z,.42,under)}
  t.at=[mm(x),mm(under.y),mm(z)];delete t.on;moved.push(id)
 }
 // What stood on something that is gone stands by itself.
 for(const t of Object.values(things))if(t.on&&!Object.hasOwn(things,t.on))delete t.on
 return moved
}

// ── The store ────────────────────────────────────────────────────────
export function openStore({box=shelf(),key=KEY}={}){
 const s={deeds:[],things:{},days:null,walk:null}
 // Old cards and first-day saves predate the pantry and household. Reuse
 // each open book when loading, so an interrupted gesture keeps its owner.
 const books={},defaults=new Map(),plain=v=>!!v&&Object.getPrototypeOf(v)===Object.prototype
 function book(id,seed={}){
  if(!name(id)||!plain(seed))throw TypeError('Invalid book')
  const values=books[id]??={},start=defaults.get(id)??{}
  for(const k of Object.keys(seed))if(name(k)){
   if(!Object.hasOwn(start,k))start[k]=structuredClone(seed[k])
   if(!Object.hasOwn(values,k))values[k]=structuredClone(start[k])
  }
  defaults.set(id,start)
  return values
 }
 function replace(data){
  for(const [k,v] of Object.entries(books)){
   for(const field of Object.keys(v))delete v[field]
   if(!defaults.has(k))delete books[k]
  }
  if(plain(data))for(const [k,v] of Object.entries(data))if(name(k)&&plain(v)){
   const out=books[k]??={}
   for(const key of Object.keys(v))if(name(key))out[key]=v[key]
  }
  for(const [id,d] of defaults)book(id,d)
 }
 let plan=found,dirty=0,trouble=null
 const ears=new Set(),again=()=>{plan=apply(found,s.deeds);follow(plan)}
 // A deed is done, or it is refused with a word for the tests. It always says
 // whose hand it was. A thing it was made of is no longer lying about.
 function deed(d,{month}={}){
  if(!Number.isInteger(d?.by)||d.by<1)throw Error('A deed needs the hand that did it: by')
  const yes=may(plan,d,month);if(yes!==true)return yes
  const one=clean(d);one.n=(s.deeds.at(-1)?.n||0)+1;one.day??=s.days?.day??1
  if(one.from)delete s.things[one.from]
  s.deeds=trim([...s.deeds,one],spot(one));again();touch()
  for(const f of ears)f(one,plan)
  return true
 }
 const thing=id=>Object.hasOwn(s.things,id)?s.things[id]:null
 function put(id,t){
  if(!name(id))return null
  const kept=thingOf({...thing(id),...t});if(!kept)return null
  s.things[id]=kept;touch();return kept
 }
 const drop=id=>{const was=thing(id);if(was){delete s.things[id];touch()}return !!was}

 // ── Saving ──────────────────────────────────────────────────────────
 // Every change marks the store, and `tick` writes it half a second later. When
 // the page is hidden or left, whoever holds the store calls `write` at once.
 const touch=()=>{dirty=dirty||.5}
 const text=()=>JSON.stringify({v:1,deeds:s.deeds,things:s.things,days:s.days,walk:s.walk,...(Object.keys(books).length?{books}:{})})
 function write(){
  dirty=0
  try{box.setItem(key,text());trouble=null;return true}catch(e){trouble=e?.name||'Error';return false}
 }
 function tick(dt){if(dirty>0&&(dirty-=dt)<=0)write()}
 // A deed that lacks its place or its size was never done by a hand, and the
 // house could not be built with it.
 const lacks=new Set(['words','place','room','box','top','kind'])
 function read(raw){
  let t;try{t=JSON.parse(raw,(k,v)=>k==='__proto__'||k==='prototype'||k==='constructor'?undefined:v)}catch{return null}
  if(t?.v!==1||!Array.isArray(t.deeds)||!t.things||typeof t.things!=='object')return null
  const deeds=t.deeds.map(clean).filter(d=>d&&!lacks.has(may(found,d))).map(stepOut),things={}
  for(const [id,o] of Object.entries(t.things)){const one=name(id)&&thingOf(o);if(one)things[id]=one}
  const w=t.walk,walk=w&&[w.x,w.y,w.z].every(Number.isFinite)?{x:w.x,y:w.y,z:w.z,yaw:Number.isFinite(w.yaw)?w.yaw:0,pitch:Number.isFinite(w.pitch)?w.pitch:0}:null
  return {deeds,things,days:t.days&&typeof t.days==='object'?t.days:null,walk,books:t.books}
 }
 // Answers whether there was something to go on with. A text that cannot be
 // read is laid aside, not thrown away.
 function load(){
  let raw=null;try{raw=box.getItem(key)}catch(e){trouble=e?.name||'Error'}
  if(!raw)return false
  const t=read(raw)
  if(!t){try{box.setItem(key+'.torn',raw)}catch{}return false}
  replace(t.books);delete t.books;Object.assign(s,t);again()
  // Whoever sat or lay stands up beside the place, on a floor that is there.
  if(s.walk){const w=s.walk;if(lost(w.x,w.y,w.z)){w.x=26;w.z=50;w.y=20}standing(w.x,w.y,w.z,.42,under);if(under.surface==='wall'){w.x=26;w.z=50;standing(26,20,50,0,under)}w.y=under.y;const r=roomOf(plan,under.id);w.room=r?under.id:'';w.level=r?r.level:1}
  settle(s.things,s.walk)
  return true
 }
 const clear=()=>{s.deeds=[];s.things={};s.days=s.walk=null;replace();again();dirty=0;try{box.removeItem(key)}catch{}}
 return {
  deed,thing,put,drop,tick,write,load,clear,text,touch,book,
  hear(f){ears.add(f);return ()=>ears.delete(f)},
  get plan(){return plan},get deeds(){return s.deeds},get things(){return s.things},get trouble(){return trouble},
  get days(){return s.days},set days(v){s.days=v;touch()},
  get walk(){return s.walk},set walk(v){s.walk=v&&{x:mm(v.x),y:mm(v.y),z:mm(v.z),yaw:fine(v.yaw||0),pitch:fine(v.pitch||0)};touch()}
 }
}

// ── A home as a letter ───────────────────────────────────────────────
// The deeds are enough to build the same house somewhere else, so a home fits
// into a line of text. Who did it and when stays at home. The first letter
// tells how the rest is packed: p plain, z squeezed.
const CARD=48e3,ROOM=4e5
const pack=b=>{let t='';for(let i=0;i<b.length;i+=4096)t+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
const unpack=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
async function through(bytes,machine,most=Infinity){
 const parts=[];let n=0;const flow=new Blob([bytes]).stream().pipeThrough(machine).getReader()
 for(;;){const {done,value}=await flow.read();if(done)break;n+=value.length;if(n>most){flow.cancel().catch(()=>{});throw Error('too long')}parts.push(value)}
 const out=new Uint8Array(n);let at=0;for(const p of parts){out.set(p,at);at+=p.length}
 return out
}
export async function writeCard(deeds){
 const plain=new TextEncoder().encode(JSON.stringify([1,deeds.map(({n,day,by,...d})=>d)]))
 if(typeof CompressionStream==='undefined')return 'p'+pack(plain)
 try{return 'z'+pack(await through(plain,new CompressionStream('deflate-raw')))}catch{return 'p'+pack(plain)}
}
// Everything in a letter from somebody else is looked at word by word. The
// house is then built once more from the ground, and what hands could not have
// done is left out. Null: there is no home in it.
export async function readCard(card){
 if(typeof card!=='string'||card.length>CARD||!/^[pz][\w-]+$/.test(card))return null
 try{
  let bytes=unpack(card.slice(1));if(card[0]==='z')bytes=await through(bytes,new DecompressionStream('deflate-raw'),ROOM)
  const t=JSON.parse(new TextDecoder().decode(bytes))
  if(t?.[0]!==1||!Array.isArray(t[1])||t[1].length>600)return null
  const said=t[1].map(d=>clean({...d,by:undefined,n:undefined,day:undefined})).filter(Boolean)
  const {deeds,plan}=faults(apply(found,said),{strict:true})
  return deeds.length?{deeds,plan}:null
 }catch{return null}
}
