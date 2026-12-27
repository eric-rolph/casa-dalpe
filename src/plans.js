import {found} from './foundState.js'
import {ground,wallHead,within} from './site.js'
import {coil,hose,length,spots,tall} from './places.js'
export {found}

// The two cabins as one record, and what hands may do to it. The found state
// is part of the program. Everything that was changed is a list of deeds, and
// the record of today is the found one with the deeds laid over it.
//
// A deed belongs to one place: a slot, a face, a room, a roof. Deeds of
// different places never write the same line of the record, so it does not
// matter who was first. At the same place the later one counts.
const {abs,hypot,max,min,round}=Math,list=s=>s.split(' '),homes=['faggio','sole'],LETTER={F:'faggio',S:'sole'}
export const homeOf=id=>LETTER[id?.[0]]
const cabin=(plan,id)=>plan[homeOf(id)]
export const roomOf=(plan,id)=>cabin(plan,id)?.rooms[id.slice(2)]
export const slotOf=(plan,id)=>{const c=cabin(plan,id);return c&&(own(c.open,id)||own(c.cross?.open,id))}
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined
const sky=o=>Array.isArray(o.at)

// ── Words ────────────────────────────────────────────────────────────
const LEAF=list('hole old plank bar board pane sash deep glass'),OUTER=list('none plank layered half one two scuretto slats'),FRAME=list('none white painted')
const FACE=[...Object.keys(found.faggio.walls),...Object.keys(found.sole.walls)]
const THINGS={ // what stands or hangs about the place, and what it can be
 home:homes,other:list('left guests workshop day garden'),begin:list('key basket tools'),
 mark:list('none date stone niche painting'),notches:list('none chamfer grooves initials'),
 earth:list('own white cream ochre grey'),timber:list('silver oil dark grey char'),paint:list('none ox-red grey-green grey-blue'),
 table:list('planks slab'),wash:list('bowl trough shower tub room'),june:list('tent other stay'),wood:list('eave free crossed'),kitchen:null,privy:null,
 lights:list('lantern carried candles window'),cloth:list('hemp wool canvas undyed brick indigo moss mustard walnut plain stripe check ribbon'),
 use:list('sleep cook sit wash work store guests animals garden')}
const PLANT={tree:list('none birch plum'),climber:list('none hop beans rose'),garden:list('none beds square herbs wild walls')}
const ENDS=list('old-tap tap trunk tub barrel inside')

// Every kind of deed with its fields. A question mark: may be left out.
const num=v=>Number.isFinite(v)&&abs(v)<1e3,nums=(n,v)=>Array.isArray(v)&&v.length===n&&v.every(num),flat=v=>v===null
const fits={
 num,count:v=>Number.isInteger(v)&&v>=0&&v<1e9,flag:v=>typeof v==='boolean',pair:v=>nums(2,v),size:v=>nums(2,v)&&v[0]>0&&v[1]>0,triple:v=>nums(3,v),box:v=>nums(4,v)&&v[0]<v[2]&&v[1]<v[3],
 spot:v=>nums(2,v)||nums(4,v),name:v=>typeof v==='string'&&/^[\w. -]{1,40}$/.test(v),range:v=>typeof v==='string'&&/^\d{1,3}-\d{1,3}$/.test(v),
 home:v=>homes.includes(v),slot:v=>typeof v==='string'&&!!slotOf(found,v),room:v=>typeof v==='string'&&!!roomOf(found,v)&&Object.hasOwn(cabin(found,v).rooms,v.slice(2)),face:v=>FACE.includes(v),
 words:v=>Array.isArray(v)&&v.length<9&&v.every(w=>typeof w==='string'&&/^[\w-]{1,24}$/.test(w)),
 beam:v=>flat(v)||num(v?.z)&&num(v.y)&&num(v.size),fill:v=>num(v?.y)&&fits.slot(v.drain)&&Array.isArray(v.struts)&&v.struts.length<5&&v.struts.every(num),
 gallery:v=>flat(v)||fits.face(v?.face)&&num(v.from)&&num(v.to)&&num(v.y)&&num(v.wide)}
const KINDS={
 open:{slot:'slot',size:'size',sill:'num?',lintel:list('old long ?'),posts:'flag?'},
 close:{slot:'slot'},
 leaf:{slot:'slot',leaf:[...LEAF,'?'],outer:[...OUTER,'?'],frame:[...FRAME,'?']},
 lime:{face:'face?',depth:list('dry recessed flush full islands ?'),room:'room?',inside:list('dry recessed white band boards half soot ?'),ceiling:list('found white open ?'),at:'triple?'},
 strip:{home:'home',slabs:'range?'},
 frame:{home:'home?',room:'room?',kind:list('ring none cloth boards lime'),box:'box?',height:'num?',state:list('stands used ?')},
 prop:{home:'home',at:'pair',level:'num',gone:'flag?'},
 beam:{home:'home',at:'num',kind:list('half new'),posts:'flag?'},
 upper:{face:'face',kind:list('stone boards glass')},
 skin:{home:'home',slabs:'range?',mend:'flag?',under:list('poles boards ?'),look:list('mixed sorted part ?'),moss:list('kept brushed ?'),edge:list('thin deep ?'),ridge:list('stand ?'),rain:list('drip larch ?'),cloth:'flag?'},
 flue:{home:'home',kind:list('none pipe piers stump'),top:'num?',from:list('up down ?')},
 floor:{room:'room',kind:list('earth edge planks larch slabs'),gap:'box?',fill:'fill?'},
 levels:{home:'home',kind:list('slope ladder stair steel'),at:'spot?'},
 front:{kind:list('bench work kitchen porch ?'),floor:'box?',column:'triple?',pier:'triple?',beam:'beam?',gallery:'gallery?'},
 join:{kind:list('sky roof'),beams:'pair?',edge:'pair?',paved:list('steps slabs ?')},
 fire:{room:'room',kind:list('none ring little cook hearth oven'),at:'box?',base:list('ground slabs pier ?')},
 water:{end:[...ENDS,'?'],at:'pair?',runs:'flag?',gone:'flag?',drain:'flag?'},
 path:{paths:list('trodden stepping slabs ?'),yard:list('grass stepping terrace earth ?')},
 bed:{room:'room',kind:list('none sack plain iron box'),at:'box?',wakes:'slot?'},
 plant:{plant:Object.keys(PLANT),kind:[...new Set(Object.values(PLANT).flat())],at:'pair?',box:'box?',edge:list('none slabs wall hurdle ?')},
 meadow:{grass:list('mown grazed left ?'),birches:list('kept thinned cleared ?')},
 put:{thing:'name?',at:'pair?',rule:'num?',y:'num?',gone:'flag?',what:[...Object.keys(THINGS),'?'],is:'name?',are:'words?',room:'room?'}}
export const kinds=Object.keys(KINDS)
// Who did it, when, and out of what. The record does not know these. They go
// on counting for years, and one that cannot be read costs nobody the deed.
const ABOUT={n:'count?',day:'count?',by:'count?',from:'name?'}
// A deed as it may be kept, without anything that does not belong in one, or
// null. A home that came as a letter passes through here word by word.
export function clean(deed){
 const kind=typeof deed?.do==='string'&&own(KINDS,deed.do);if(!kind)return null
 const out={do:deed.do}
 for(const form of [kind,ABOUT])for(const [k,t] of Object.entries(form)){
  const v=own(deed,k),maybe=Array.isArray(t)?t.at(-1)==='?':t.endsWith('?')
  // Only a gallery is taken away by saying null.
  if(v===undefined||v===null&&maybe&&t!=='gallery?'){if(maybe)continue;return null}
  if(Array.isArray(t)?v==='?'||!t.includes(v):!fits[maybe?t.slice(0,-1):t](v)){if(t==='count?')continue;return null}
  out[k]=typeof v==='object'?structuredClone(v):v
 }
 return spot(out)?out:null
}
// One gets into a stable over a lower threshold, but not out again: the grass
// before it stays where it is, and a leg goes up no further than BODY.up. A save
// that has it lower gets the threshold back, under the same lintel.
export const STEPS={'F.pass.stable':-2.5,'S.pass.stable-1':-1.9}
export function stepOut(d){
 const low=d.do==='open'?own(STEPS,d.slot):undefined;if(low===undefined||!d.size)return d
 const o=slotOf(found,d.slot),top=d.sill===undefined?o.sill+o.size[1]:d.sill+d.size[1]
 if(top-d.size[1]>=low-1e-6)return d
 return {...d,size:[d.size[0],Math.round((top-low)*1e3)/1e3],...(d.sill===undefined?{}:{sill:low})}
}
// The place a deed belongs to.
export function spot(d){
 switch(d.do){
  case 'open':case 'close':case 'leaf':return 'slot '+d.slot
  case 'lime':return d.face||d.room?'lime '+(d.face||d.room):null
  case 'strip':case 'skin':return 'roof '+d.home
  case 'frame':return d.room?'winter '+homeOf(d.room):d.home?'frame '+d.home:null
  case 'prop':return 'prop '+d.home+' '+d.at.join()
  case 'beam':return 'beam '+d.home+' '+d.at
  case 'upper':return 'upper '+d.face
  case 'flue':case 'levels':return d.do+' '+d.home
  case 'floor':case 'fire':case 'bed':return d.do+' '+d.room
  case 'front':return d.gallery!==undefined?'gallery':d.kind?'front':null
  case 'join':return 'join'
  case 'water':return d.end?'water '+d.end:d.drain===undefined?null:'drain'
  case 'path':return d.paths?'paths':d.yard?'yard':null
  case 'plant':return 'plant '+d.plant
  case 'meadow':return d.grass?'grass':d.birches?'birches':null
  case 'put':return d.thing?'thing '+d.thing:d.what?'set '+d.what+(d.room?' '+d.room:''):null
 }
 return null
}

// ── Laying the deeds over the found state ────────────────────────────
const SLABS={faggio:315,sole:246},SKIN=['under','look','moss','edge','ridge','rain']
const whole=d=>{if(!d.slabs)return true;const [a,b]=d.slabs.split('-').map(Number);return a===0&&b>=SLABS[d.home]-1}
// The glazed gables. The post under the ridge stands beside the pane.
export const GLASS={'S.valley':{at:[2.35,3.85],y:[.45,1.85],post:2.25,door:[.75,1.55]},'F.wood':{at:[-4.55,-3.05],y:[-.45,.95],post:-4.7,door:null}}
// Without a sill of its own an opening hangs from the old lintel.
const hang=(f,h)=>round((f.sill+f.size[1]-h)*1e3)/1e3
const swap=(all,same,one)=>{const i=all.findIndex(same);if(i>=0)all.splice(i,1);if(one)all.push(one)}
const DO={
 open(p,d){
  const o=slotOf(p,d.slot),f=slotOf(found,d.slot)
  o.size=[...d.size];o.outer=o.frame='none'
  if(sky(o)){o.leaf='sky';return}
  o.sill=d.sill??hang(f,d.size[1]);o.lintel=d.lintel||'old';o.leaf='hole'
 },
 // The stones go back as they lay, whatever the hole had become.
 close(p,d){
  const o=slotOf(p,d.slot),f=slotOf(found,d.slot)
  o.size=[...f.size];o.leaf=sky(o)?'shut':'filled';if(!sky(o)){o.sill=f.sill;o.lintel=f.lintel}
  o.outer=o.frame='none'
 },
 leaf(p,d){const o=slotOf(p,d.slot);for(const k of ['leaf','outer','frame'])if(d[k])o[k]=d[k]},
 lime(p,d){
  if(d.face){if(d.depth)cabin(p,d.face).walls[d.face]=d.depth;return}
  const r=roomOf(p,d.room);if(d.inside)r.inside=d.inside;if(d.ceiling)r.ceiling=d.ceiling
 },
 // A few slabs lifted leave a gap, `off`. All of them lifted: the roof is
 // gone, and whatever was done to it went with it.
 strip(p,d){
  const r=p[d.home].roof
  if(!whole(d)){r.off=d.slabs;return}
  for(const k of SKIN)r[k]=found[d.home].roof[k]
  delete r.off;delete r.on;r.state='gone';if('cloth' in r)r.cloth=null
 },
 // Slabs close the gap, or lie on a new roof as far as `on`. Without slabs it
 // is only boards, or another look.
 skin(p,d){
  const r=p[d.home].roof
  if(d.slabs&&(r.state==='gone'||r.on&&!r.off)){r.state='new';if(whole(d))delete r.on;else r.on=d.slabs}
  else if(d.slabs||d.mend){if(r.state==='found')r.state='mended';delete r.off}
  for(const k of SKIN)if(d[k])r[k]=d[k]
  if('cloth' in r&&(d.cloth===false||r.state!=='found'))r.cloth=null
 },
 frame(p,d,bag){
  if(!d.room){bag.frame[d.home]=d.kind;return}
  cabin(p,d.room).winter=d.kind==='none'?null:{kind:d.kind,room:d.room.slice(2),box:d.box,height:d.height,state:d.state||'stands'}
 },
 // Two numbers: it stands from the stable to the roof. A nought behind them:
 // so far only up to the floor.
 prop(p,d){swap(p[d.home].roof.props,q=>q[0]===d.at[0]&&q[1]===d.at[1],d.gone?null:d.level?[...d.at]:[...d.at,0])},
 beam(p,d){const r=p[d.home].roof;r.beams??=[];swap(r.beams,b=>b[0]===d.at,[d.at,d.kind])},
 upper(p,d,bag){bag.upper[d.face]=d.kind},
 flue(p,d){Object.assign(p[d.home].flue,d.kind==='none'?{state:'none',top:null,from:null}:{state:d.kind,top:d.top,from:d.from})},
 floor(p,d){const r=roomOf(p,d.room);r.floor=d.kind;delete r.gap;if(d.gap)r.gap=[...d.gap];if(r.level)cabin(p,d.room).fill=d.fill?structuredClone(d.fill):null},
 levels(p,d){p[d.home].levels=[{kind:d.kind,at:d.kind==='slope'?null:d.at??null}]},
 front(p,d){
  if(d.gallery!==undefined){p.site.gallery=d.gallery&&{...d.gallery};return}
  p.site.front={kind:d.kind,floor:d.floor??null,column:d.column??null,pier:d.pier??null,beam:d.beam??null}
 },
 join(p,d){const w=p.site.passage;p.site.passage={kind:d.kind,beams:d.beams??null,edge:d.edge??null,paved:d.paved||w.paved}},
 fire(p,d){const room=d.room.slice(2);swap(cabin(p,d.room).fires,f=>f.room===room,d.kind==='none'?null:{room,kind:d.kind,at:d.at,base:d.base})},
 bed(p,d){const room=d.room.slice(2);swap(cabin(p,d.room).beds,b=>b.room===room,d.kind==='none'?null:{room,kind:d.kind,at:d.at,wakes:d.wakes})},
 water(p,d){const w=p.site.water;if(!d.end){w.drain=d.drain;return}swap(w.ends,e=>e.kind===d.end,d.gone?null:{kind:d.end,at:d.at,runs:!!d.runs})},
 path(p,d){if(d.paths)p.site.paths=d.paths;else p.site.yard=d.yard},
 plant(p,d){p.site[d.plant]=d.kind==='none'?null:d.plant==='garden'?{kind:d.kind,edge:d.edge||'none',box:d.box}:{kind:d.kind,at:d.at}},
 meadow(p,d){if(d.grass)p.site.meadow=d.grass;else p.site.birches=d.birches},
 put(p,d){
  const s=p.site
  if(d.thing){swap(s.things,t=>t.thing===d.thing,d.gone?null:{thing:d.thing,at:d.at,rule:d.rule,y:d.y??null});return}
  if(d.what==='use'){roomOf(p,d.room).use=[...d.are];return}
  const old=d.what==='timber'?found.site.look.wood:d.what in found.site.look&&d.what!=='wood'?found.site.look[d.what]:found.site[d.what]
  const v=d.gone?structuredClone(old):THINGS[d.what]===null?d.what==='privy'?d.at:{at:d.at}:d.are?[...d.are]:['table','wash','june','wood'].includes(d.what)?{kind:d.is,at:d.at??null}:d.is
  if(['earth','paint','cloth'].includes(d.what))s.look[d.what]=v
  else if(d.what==='timber')s.look.wood=v
  else s[d.what]=v
 }}
const rank=all=>(a,b)=>all.indexOf(a)-all.indexOf(b)
const THING=found.site.things.map(t=>t.thing)
export function apply(base,deeds){
 const p=structuredClone(base),bag={frame:{},upper:{}},places=new Map(),used=new Set()
 for(const d of deeds){const s=spot(d);if(!s||!DO[d.do])continue;if(places.has(s))places.get(s).push(d);else places.set(s,[d])}
 for(const s of [...places.keys()].sort()){
  const here=places.get(s);for(const d of here)DO[d.do](p,d,bag)
  // A door that hangs in a wall is no longer a thing that leans somewhere.
  for(const d of here)if(d.do==='leaf'&&d.from&&d===here.findLast(e=>e.do!=='leaf'||e.leaf))used.add(d.from)
 }
 for(const home of homes){
  const c=p[home],up=c.upper,on={}
  if(up.kind!=='found'&&up.kind!=='none')for(const f of up.faces)on[f]=up.pane?.face===f?'glass':up.mix?.[f]||up.kind
  const ring=bag.frame[home]||(up.kind==='found'?null:up.kind==='none'&&!up.frame?'none':'ring')
  for(const f of c.firm.faces)if(bag.upper[f])on[f]=bag.upper[f]
  const shut=c.firm.faces.filter(f=>on[f]),firm=shut.find(f=>on[f]!=='glass'),y=c.firm.y
  if(shut.length){
   const kind=firm?on[firm]:'glass',pane=shut.find(f=>on[f]==='glass'),mix=Object.fromEntries(shut.filter(f=>on[f]!==kind&&on[f]!=='glass').map(f=>[f,on[f]]))
   c.upper={kind,faces:shut,y,pane:pane?{face:pane,...GLASS[pane]}:null}
   if(Object.keys(mix).length)c.upper.mix=mix
  }else if(ring){c.upper={kind:'none',faces:[...c.firm.faces],y,pane:null};if(ring==='ring')c.upper.frame=true}
  const by=Object.keys(c.rooms),room=(a,b)=>rank(by)(a.room,b.room)
  c.fires.sort(room);c.beds.sort(room);c.roof.props.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);c.roof.beams?.sort((a,b)=>a[0]-b[0])
 }
 const s=p.site,w=s.water
 // The dead tap in the grass is no answer once water runs somewhere else.
 if(w.ends.some(e=>e.kind!=='old-tap'))w.ends=w.ends.filter(e=>e.kind!=='old-tap'||e.runs)
 w.ends.sort((a,b)=>rank(ENDS)(a.kind,b.kind))
 const seat=t=>{const i=THING.indexOf(t.thing);return i<0?99:i}
 s.things=s.things.filter(t=>!used.has(t.thing)).sort((a,b)=>seat(a)-seat(b)||(a.thing<b.thing?-1:1))
 return p
}
// A list without the deeds that a later one at the same place has undone. No
// rule says which: an older deed is left out if the place looks the same
// without it. With `only` nothing but that place is looked at.
export function trim(deeds,only){
 const rows=new Map(),out=new Set()
 for(const d of deeds){const s=spot(d);if(only&&s!==only)continue;if(rows.has(s))rows.get(s).push(d);else rows.set(s,[d])}
 for(let row of rows.values()){
  if(row.length<2)continue
  const want=hash(apply(found,row))
  for(const d of row.slice(0,-1)){const less=row.filter(e=>e!==d);if(hash(apply(found,less))===want){row=less;out.add(d)}}
 }
 return deeds.filter(d=>!out.has(d))
}
// One number for a whole record. Notes do not count.
const plain=(v,skip)=>Array.isArray(v)?'['+v.map(x=>plain(x,skip)).join()+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>k!=='note'&&!skip.includes(k)&&v[k]!==undefined).sort().map(k=>k+':'+plain(v[k],skip)).join()+'}':JSON.stringify(v)
export function stamp(text){
 let a=0xdeadbeef,b=0x41c6ce57
 for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909)
 return 4294967296*(2097151&b)+(a>>>0)
}
export const hash=(plan,...skip)=>stamp(plain(plan,['name',...skip]))

// ── Openings ─────────────────────────────────────────────────────────
// A lintel by the width it carries, and how far it lies on the stones beside.
const LONG=1.11,BEAR=.2,NEW=.25
export const lintelOf=(w,kind)=>kind==='long'?.24:w<.5?.1:w<1?.14:.18
export const wallOf=id=>id.split('.').slice(0,2).join('.')
const across=id=>/\.(pass|wood|field)\b/.test(id) // the wall runs along z
export const isGable=(c,id)=>/\.(hill|valley)\b/.test(id)?c.ridge==='z':/\.(pass|wood|field)\b/.test(id)&&c.ridge==='x'
const ends=(c,id)=>{const [a,b,p,q]=c.box,w=id.split('.')[1];return w==='pass'?c.ridge==='x'?p:a:w==='wood'?a:w==='field'?p:w==='hill'?q:b}
// How high the stones reach at a point of a wall, for a room above or below.
const roofline=(c,id,level,u)=>level?across(id)?wallHead(c,ends(c,id),u):wallHead(c,u,ends(c,id)):c.floors[1]-.06
const frameOf=(o,size=o.size,sill=o.sill)=>({a:o.at-size[0]/2,b:o.at+size[0]/2,lo:sill,hi:sill+size[1]})
// The largest frame keeps the head it was found with and grows downwards, but
// never below the floor.
export function largest(id){
 const o=slotOf(found,id),floor=cabin(found,id).floors[roomOf(found,id[0]+'.'+o.room).level]+.02
 const sill=max(floor,o.sill+o.size[1]-o.max[1]);return frameOf(o,o.max,sill)
}
// Every slot has a region of the wall that is taken down and laid again as one
// patch, always from the found wall and with the same dice. Slots that reach
// into each other share a region.
export const regions=(()=>{
 const all=[]
 for(const home of homes)for(const [id,o] of Object.entries(found[home].open)){
  if(sky(o))continue
  const f=largest(id),was=frameOf(o);all.push({slots:[id],wall:wallOf(id),box:[f.a-.25,min(f.lo,was.lo)-.1,f.b+.25,max(f.hi,was.hi)+.3]})
 }
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
  const a=all[i],b=all[j]
  if(a.wall!==b.wall||a.box[0]>=b.box[2]||a.box[2]<=b.box[0]||a.box[1]>=b.box[3]||a.box[3]<=b.box[1])continue
  a.slots.push(...b.slots);a.box=[min(a.box[0],b.box[0]),min(a.box[1],b.box[1]),max(a.box[2],b.box[2]),max(a.box[3],b.box[3])]
  all.splice(j,1);j=i
 }
 return all.map(r=>({...r,seed:stamp(r.slots[0])%2147483647}))
})()
export const regionOf=id=>regions.find(r=>r.slots.includes(id))
// What the mason lays in a region: its dice and the frames that stay free.
export const patch=(plan,id)=>{const r=regionOf(id);return {...r,frames:r.slots.map(s=>{const o=slotOf(plan,s);return {id:s,...frameOf(o),leaf:o.leaf,lintel:lintelOf(o.size[0],o.lintel)}})}}

// ── May it be done? ──────────────────────────────────────────────────
// The hands ask while a thing is held to the wall. True, or a word for the
// tests: if the answer is no, the thing simply does not catch.
const inside=(a,b,e=.011)=>a[0]>=b[0]-e&&a[1]>=b[1]-e&&a[2]<=b[2]+e&&a[3]<=b[3]+e
const meets=(a,b)=>a[0]<b[2]-.01&&a[2]>b[0]+.01&&a[1]<b[3]-.01&&a[3]>b[1]+.01
const bay=a=>a.length===4?a:[a[0]-.3,a[1]-.3,a[0]+.3,a[1]+.3]
const bigPane=o=>o.leaf==='pane'&&(o.size[0]>.7||o.size[1]>.9)
const panes=(plan,but)=>homes.reduce((n,h)=>n+(plan[h].upper.pane&&plan[h].upper.pane.face!==but?1:0)+Object.entries(plan[h].open).filter(([k,o])=>k!==but&&bigPane(o)).length,0)
// Smoke without a chimney rises through half an open floor and out between the
// slabs, as long as they lie on poles.
const area=b=>(b[2]-b[0])*(b[3]-b[1])
const smoke=(c,r)=>c.roof.under==='poles'&&Object.values(c.rooms).some(u=>u.level&&u.gap&&u.box[1]===r.box[1]&&area(u.gap)>=area(u.box)*.5-.01)
// A part of the wall that stays as it is.
export function kept(c,x,y,z){
 const n=c.niche,off=n.wall==='cross'?z-c.cross.z[1]:c.box[2]-c.wall-x,u=n.wall==='cross'?x:z
 return off>-.05&&off<.3&&hypot(u-n.at,y-n.y)<n.free+n.front/2
}
const ASK={
 open(p,d){
  const c=cabin(p,d.slot),o=slotOf(p,d.slot),f=slotOf(found,d.slot),[w,h]=d.size
  if(!own(c.open,d.slot))return 'fixed'
  if(w>o.max[0]+.001||h>o.max[1]+.001)return 'size'
  // The frame of a roof window can stand before the slabs are laid round it.
  if(sky(o))return true
  if(d.slot==='F.pass.gable'&&p.site.passage.kind==='roof')return 'passage roof'
  if(c.fill&&d.slot==='F.pass.stable')return 'fill'
  const sill=d.sill??hang(f,h),q=frameOf(o,d.size,sill),room=c.rooms[o.room],level=room.level,side=across(d.slot)?1:0
  if(sill<c.floors[level]+.019)return 'floor'
  // Outside its region nobody will ever lay the wall again.
  if(sill<min(largest(d.slot).lo,f.sill)-.011)return 'region'
  if(q.a<room.box[side]+.079||q.b>room.box[side+2]-.079)return 'corner'
  const long=d.lintel==='long',fresh=long||w>f.size[0]+.001,bear=fresh?NEW:BEAR,L=lintelOf(w,d.lintel)
  if(w>LONG&&!long)return 'long lintel'
  if(long&&homes.some(k=>Object.entries(p[k].open).some(([id,e])=>id!==d.slot&&e.lintel==='long')))return 'one long lintel'
  if(q.hi>largest(d.slot).hi+.011||q.hi+L>min(roofline(c,d.slot,level,q.a-bear),roofline(c,d.slot,level,q.b+bear))+.005)return 'wall head'
  const mid=c.ridge==='x'?(c.box[1]+c.box[3])/2:(c.box[0]+c.box[2])/2
  if(fresh&&level&&!d.posts&&c.roof.state!=='gone'&&isGable(c,d.slot)&&mid>q.a-bear&&mid<q.b+bear)return 'ridge'
  for(const [id,e] of Object.entries(c.open)){
   if(id===d.slot||sky(e)||e.leaf==='filled'||wallOf(id)!==wallOf(d.slot))continue
   const g=frameOf(e);if(q.a-.199<g.b&&q.b+.199>g.a&&q.lo-.02<g.hi+lintelOf(e.size[0],e.lintel)&&q.hi+L>g.lo-.02)return 'neighbour'
  }
  const n=c.niche
  if(d.slot.split('.')[1]===n.wall&&hypot(max(q.a-n.at,n.at-q.b,0),max(q.lo-n.y,n.y-q.hi,0))-n.front/2<n.free)return 'niche'
  return true
 },
 close(p,d){
  const c=cabin(p,d.slot),o=slotOf(p,d.slot)
  return !own(c.open,d.slot)?'fixed':o.leaf==='filled'||o.leaf==='shut'?'filled':c.fill?.drain===d.slot?'drain':true
 },
 leaf(p,d){
  const o=slotOf(p,d.slot)
  if(sky(o))return 'sky'
  if(o.leaf==='filled')return 'filled'
  if(!d.leaf&&!d.outer&&!d.frame)return 'nothing'
  if(bigPane({...o,...d})){if(o.size[0]>1.5||o.size[1]>1.4)return 'pane size';if(panes(p,d.slot))return 'one pane'}
  return true
 },
 lime(p,d,month){
  if(d.at&&kept(cabin(p,d.face||d.room),...d.at))return 'niche'
  if(d.face&&month!==undefined&&(month<4.5||month>=9.5))return 'frost'
  return d.face?d.depth?true:'nothing':d.inside||d.ceiling?true:'nothing'
 },
 strip:(p,d)=>p[d.home].roof.state==='gone'&&p[d.home].roof.under!=='boards'?'no roof':true,
 skin(p,d){
  const c=p[d.home],r=c.roof
  if(r.state==='gone'){if(d.mend||!d.slabs&&d.under!=='boards')return 'no roof';if(c.upper.kind==='found'||c.upper.kind==='none'&&!c.upper.frame)return 'no frame'}
  else if(d.under==='boards'&&r.under!=='boards')return 'roof on'
  if(d.under==='boards'&&c.fires.length&&c.flue.state==='none')return 'smoke'
  return true
 },
 frame(p,d){
  if(!d.room){
   const c=p[d.home];if(d.kind!=='ring'&&d.kind!=='none')return 'kind'
   return c.roof.state!=='gone'?'roof on':d.kind==='none'&&(!['found','none'].includes(c.upper.kind)||c.roof.under==='boards')?'in use':true
  }
  if(d.kind==='none')return true
  if(d.kind==='ring')return 'kind'
  const c=cabin(p,d.room),r=roomOf(p,d.room).box;if(!d.box||!d.height)return 'box'
  if(!inside(d.box,r))return 'room'
  // Boards and cloth keep a hand free of the stone, except on the side where
  // the wall stays bare behind the stove.
  if(d.kind!=='lime'){
   const bare=c.cross?c.cross.z.includes(r[1])?1:3:2
   for(let i=0;i<4;i++)if(i!==bare&&abs(d.box[i]-r[i])<.095)return 'stone'
  }
  return true
 },
 prop(p,d){
  const c=p[d.home],r=c.roof.props.find(q=>q[0]===d.at[0]&&q[1]===d.at[1])
  if(d.gone)return r?true:'nothing'
  if(!Object.values(c.rooms).some(m=>m.level===1&&inside([...d.at,...d.at],m.box)))return 'room'
  return d.level&&!r?'lower prop first':true
 },
 beam(p,d){const c=p[d.home];return ![0,1,2].includes(d.at)?'purlin':d.posts||c.roof.state==='gone'||c.roof.props.some(q=>q.length===2)?true:'no prop'},
 upper(p,d){
  const c=cabin(p,d.face),up=c.upper
  if(!c.firm.faces.includes(d.face))return 'stays'
  if(up.kind==='found'||up.kind==='none'&&!up.frame)return 'no frame'
  if(d.kind==='glass'){if(!GLASS[d.face])return 'gable';if(panes(p,d.face))return 'one pane'}
  return true
 },
 flue(p,d){
  const c=p[d.home]
  if(d.kind==='none')return c.fires.some(f=>f.kind!=='hearth'&&f.kind!=='ring'||c.rooms[f.room].level||!smoke(c,c.rooms[f.room]))?'fire':true
  if(!d.from||d.top===undefined)return 'top'
  // Two hands of slabs lie on the poles, and four more must stay above them.
  if(d.top<c.eave+wallRise(c)+.6-.001)return 'too low'
  const hay=c.rooms[d.home==='faggio'?'up':'hill'].use.includes('store')
  return d.from==='down'&&d.kind==='pipe'&&hay?'hay':true
 },
 floor(p,d){
  const c=cabin(p,d.room),r=roomOf(p,d.room)
  if(d.gap){
   if(!inside(d.gap,r.box))return 'room'
   for(const e of [...c.beds,...c.fires])if(e.room===d.room.slice(2)&&meets(e.at,d.gap))return 'in use'
  }
  // Nobody lays boards over an open fire that has no other way out.
  if(r.level&&c.flue.state==='none'&&!(d.gap&&area(d.gap)>=area(r.box)*.5-.01)&&c.fires.some(f=>c.rooms[f.room].box[1]===r.box[1]))return 'smoke'
  if(!d.fill)return r.level&&d.kind!=='planks'&&d.kind!=='larch'?'weight':true
  if(!r.level||homeOf(d.room)!=='faggio')return 'fill'
  if(c.roof.state!=='gone')return 'roof on'
  if(c.open['F.pass.stable'].leaf!=='filled')return 'stable door'
  if(c.open[d.fill.drain]?.leaf!=='hole')return 'drain'
  return d.fill.struts.length<2?'struts':true
 },
 levels(p,d){
  const c=p[d.home];if(d.kind==='slope')return true
  if(!d.at)return 'place'
  const at=bay(d.at),up=Object.entries(c.rooms).find(([,r])=>r.level===1&&inside(d.at.length===4?d.at:[...d.at,...d.at],r.box))
  if(!up)return 'room'
  return c.beds.some(b=>b.room===up[0]&&meets(b.at,at))?'bed':c.fires.some(f=>f.room===up[0]&&meets(f.at,at))?'fire':true
 },
 front(p,d){
  if(d.gallery!==undefined)return !d.gallery||d.gallery.face==='S.field'?true:'meadow wall'
  if(d.kind!=='porch')return true
  if(!d.column||!d.pier||!d.beam||!d.floor)return 'porch'
  const top=d.beam.y+d.beam.size
  return [d.column,d.pier].some(k=>abs(k[1]-d.beam.z)>.05)?'under the beam':top>min(wallHead(p.sole,d.column[0],0),wallHead(p.sole,d.pier[0],0)+.1)+.01?'roof':true
 },
 join(p,d){
  if(d.kind==='sky')return true
  const at=found.sole.holes['S.pass'].at
  return p.faggio.open['F.pass.gable'].leaf!=='filled'?'gable open':!d.beams||d.beams.some((z,i)=>abs(z-at[i])>.01)?'pockets':true
 },
 fire(p,d){
  if(d.kind==='none')return true
  const c=cabin(p,d.room),name=d.room.slice(2),r=roomOf(p,d.room),n=c.niche;if(!d.at||!d.base)return 'place'
  if(!inside(d.at,r.box))return 'room'
  if(c.flue.state==='none'&&(d.kind!=='hearth'&&d.kind!=='ring'||r.level||!smoke(c,r)))return 'smoke'
  if(r.level){
   if(d.base==='ground')return 'boards'
   if((d.kind==='hearth'||d.kind==='cook'||d.kind==='oven')&&d.base!=='pier')return 'pier'
   if(n.room===name){const k=n.wall==='cross'?0:1,near=n.wall==='cross'?d.at[1]<c.cross.z[1]+.5:d.at[2]>c.box[2]-c.wall-.5;if(near&&max(d.at[k]-n.at,n.at-d.at[k+2])-n.front/2<n.free)return 'niche'}
  }
  return c.beds.some(b=>b.room===name&&meets(b.at,d.at))?'bed':c.levels.some(l=>l.at&&r.level&&meets(bay(l.at),d.at))?'stair':true
 },
 bed(p,d){
  if(d.kind==='none')return true
  const c=cabin(p,d.room),name=d.room.slice(2),r=roomOf(p,d.room);if(!d.at||!d.wakes)return 'place'
  if(!inside(d.at,r.box))return 'room'
  if(homeOf(d.wakes)!==homeOf(d.room))return 'dark'
  if(r.gap&&meets(r.gap,d.at))return 'gap'
  return c.fires.some(f=>f.room===name&&meets(f.at,d.at))?'fire':c.levels.some(l=>l.at&&r.level&&meets(bay(l.at),d.at))?'stair':true
 },
 water(p,d){
  if(!d.end||d.gone||d.end==='old-tap')return true
  if(!d.at)return 'place'
  const [x,z]=d.at;return !within(x,z)||length(hose(x,z))>coil?'hose':ground(x,z)>ground(...spots.spring)-.5?'uphill':true
 },
 plant(p,d){
  if(!PLANT[d.plant].includes(d.kind))return 'kind'
  if(d.kind==='none')return true
  if(d.plant==='garden')return !d.box?'place':d.kind==='walls'?p.faggio.fill?true:'fill':homes.some(h=>meets(d.box,p[h].box))?'house':true
  if(!d.at||!within(...d.at))return 'place'
  return d.kind==='birch'&&!tall(...d.at)?'sun':true
 },
 put(p,d){
  if(d.what){
   if(d.gone)return true
   const w=THINGS[d.what];if(d.what==='use'&&!d.room)return 'room'
   if(d.are)return w&&['lights','cloth','use'].includes(d.what)&&d.are.every(v=>w.includes(v))?true:'kind'
   if(!w)return d.at?true:'place'
   return w.includes(d.is)&&!['lights','cloth','use'].includes(d.what)?true:'kind'
  }
  if(d.gone)return true
  if(!d.at||!within(...d.at)||!(d.rule>=1&&d.rule<=8))return 'place'
  const [x,z]=d.at
  for(const h of homes){
   const c=p[h],[a,b,q,e]=c.box
   if(!(x>a&&x<q&&z>b&&z<e))continue
   if(d.y!==undefined&&kept(c,x,d.y,z))return 'niche'
   if(!Object.values(c.rooms).some(r=>inside([x,z,x,z],r.box)))return 'wall'
  }
  return true
 }}
const wallRise=c=>wallHead(c,(c.box[0]+c.box[2])/2,(c.box[1]+c.box[3])/2)-c.eave
export function may(plan,deed,month){
 const d=clean(deed);if(!d)return 'words'
 return ASK[d.do]?.(plan,d,month)??true
}

// ── The other way round ──────────────────────────────────────────────
// The deeds that lead from the found state to a finished record, in an order
// in which hands could do them. Of a drawing that names only the things it has
// a use for, `all` is false: then the others stay where they were.
const same=(a,b)=>plain(a??null,[])===plain(b??null,[])
export function way(goal,all=true){
 const out=[],go=(kind,d)=>out.push(Object.fromEntries(Object.entries({do:kind,...d}).filter(([,v])=>v!==undefined&&v!==null)))
 for(const home of homes){
  const c=goal[home],f=found[home],L=home[0].toUpperCase()+'.',r=c.roof,up=c.upper
  if(r.state==='new'||r.state==='gone')go('strip',{home,slabs:'0-'+(SLABS[home]-1)})
  if(up.kind!=='found')go('frame',{home,kind:up.kind==='none'&&!up.frame?'none':'ring'})
  if(!['found','none'].includes(up.kind))for(const face of up.faces)go('upper',{face,kind:up.pane?.face===face?'glass':up.mix?.[face]||up.kind})
  const lay={};for(const k of SKIN)if(r[k]!==f.roof[k])lay[k]=r[k]
  if(r.state==='mended')lay.mend=true
  if(r.state==='new')lay.slabs=r.on||'0-'+(SLABS[home]-1)
  if(f.roof.cloth&&!r.cloth&&r.state==='found')lay.cloth=false
  if(Object.keys(lay).length)go('skin',{home,...lay})
  if(r.off)go('strip',{home,slabs:r.off})
  for(const q of r.props){go('prop',{home,at:q.slice(0,2),level:0});if(q.length===2)go('prop',{home,at:[...q],level:1})}
  // The posts under it may be long gone.
  for(const [at,kind] of r.beams||[])go('beam',{home,at,kind,posts:true})
  for(const [slot,o] of Object.entries(c.open)){
   const was=f.open[slot],shut=o.leaf==='filled'||o.leaf==='shut'
   if(shut){if(was.leaf!==o.leaf)go('close',{slot});continue}
   if(sky(o)){go('open',{slot,size:o.size});continue}
   const cut=was.leaf==='filled'||!same(o.size,was.size)||o.sill!==was.sill||o.lintel!==was.lintel
   if(cut){const d={slot,size:o.size,sill:o.sill,lintel:o.lintel==='old'?undefined:o.lintel};if(may(goal,{do:'open',...d})==='ridge')d.posts=true;go('open',d)}
   const base=cut?{leaf:'hole',outer:'none',frame:'none'}:was,d={};for(const k of ['leaf','outer','frame'])if(o[k]!==base[k])d[k]=o[k]
   if(Object.keys(d).length)go('leaf',{slot,...d})
  }
  if(!same(c.flue.state,'none'))go('flue',{home,kind:c.flue.state,top:c.flue.top,from:c.flue.from})
  for(const [n,m] of Object.entries(c.rooms)){
   const w=f.rooms[n],room=L+n,fill=m.level&&c.fill?{y:c.fill.y,drain:c.fill.drain,struts:c.fill.struts}:null
   if(m.floor!==w.floor||m.gap||fill)go('floor',{room,kind:m.floor,gap:m.gap,fill})
   if(m.inside!==w.inside||m.ceiling!==w.ceiling)go('lime',{room,inside:m.inside===w.inside?null:m.inside,ceiling:m.ceiling===w.ceiling?null:m.ceiling})
   if(!same(m.use,w.use))go('put',{what:'use',room,are:m.use})
  }
  for(const face in c.walls)if(c.walls[face]!==f.walls[face])go('lime',{face,depth:c.walls[face]})
  for(const e of c.fires)go('fire',{room:L+e.room,kind:e.kind,at:e.at,base:e.base})
  if(!same(c.levels,f.levels))go('levels',{home,kind:c.levels[0].kind,at:c.levels[0].at})
  for(const e of c.beds)go('bed',{room:L+e.room,kind:e.kind,at:e.at,wakes:e.wakes})
  if(c.winter)go('frame',{room:L+c.winter.room,kind:c.winter.kind,box:c.winter.box,height:c.winter.height,state:c.winter.state})
 }
 const s=goal.site,f=found.site
 if(!same(s.front,f.front))go('front',s.front)
 if(s.gallery)go('front',{gallery:{face:s.gallery.face,from:s.gallery.from,to:s.gallery.to,y:s.gallery.y,wide:s.gallery.wide}})
 if(!same(s.passage,f.passage))go('join',{kind:s.passage.kind,beams:s.passage.beams,edge:s.passage.edge,paved:s.passage.paved})
 if(s.water.drain)go('water',{drain:true})
 if(!s.water.ends.length)go('water',{end:'old-tap',gone:true})
 for(const e of s.water.ends)if(!f.water.ends.some(u=>same(u,e)))go('water',{end:e.kind,at:e.at,runs:e.runs})
 if(s.paths!==f.paths)go('path',{paths:s.paths})
 if(s.yard!==f.yard)go('path',{yard:s.yard})
 for(const plant of ['tree','climber'])if(s[plant])go('plant',{plant,kind:s[plant].kind,at:s[plant].at})
 if(s.garden)go('plant',{plant:'garden',kind:s.garden.kind,edge:s.garden.edge,box:s.garden.box})
 if(s.meadow!==f.meadow)go('meadow',{grass:s.meadow})
 if(s.birches!==f.birches)go('meadow',{birches:s.birches})
 for(const what of ['home','other','begin','mark','notches'])if(s[what]!==f[what])go('put',{what,is:s[what]})
 for(const [what,k] of [['earth','earth'],['timber','wood'],['paint','paint']])if(s.look[k]!==f.look[k])go('put',{what,is:s.look[k]})
 if(s.look.cloth)go('put',{what:'cloth',are:s.look.cloth})
 if(s.lights.length)go('put',{what:'lights',are:s.lights})
 for(const what of ['table','wash','june','wood'])if(s[what])go('put',{what,is:s[what].kind,at:s[what].at})
 if(s.kitchen)go('put',{what:'kitchen',at:s.kitchen.at})
 if(s.privy)go('put',{what:'privy',at:s.privy})
 if(all)for(const t of f.things)if(!s.things.some(u=>u.thing===t.thing))go('put',{thing:t.thing,gone:true})
 for(const t of s.things)if(!f.things.some(u=>same(u,t)))go('put',{thing:t.thing,at:t.at,rule:t.rule,y:t.y})
 return out
}
// Walks that way and tells what would not have been allowed. An empty list:
// the record is a house that hands could build. If `strict`, the forbidden
// steps are not taken.
export function faults(goal,{strict=false,all=true}={}){
 const bad=[],deeds=[];let plan=found
 for(const d of way(goal,all)){const yes=may(plan,d);if(yes!==true){bad.push([yes,d]);if(strict)continue}deeds.push(d);plan=apply(found,deeds)}
 return {bad,deeds,plan}
}
