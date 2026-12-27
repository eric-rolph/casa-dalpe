// Where somebody can stay on this mountain, and where each stay is kept. The
// front page asks here what it may offer. Looking writes nothing. Only a game
// that somebody has really gone into calls `remember`.
export const journeyKey='casa-dalpe.journey.1',arrivalKey='casa-dalpe.arrival.1',legacyKey='casa-dalpe.1'
// The last of the two camps, as ever, and the last stay of all.
export const slotKey='casa-dalpe.visit',lastKey='casa-dalpe.last'
const SEASONS=['Autumn','Winter','Spring','Summer']
const shelf=()=>{try{return globalThis.localStorage}catch{return null}}
const read=(box,key)=>{try{return box.getItem(key)}catch{return null}}
const whole=n=>Number.isInteger(n)&&n>=0
// A save that cannot be read is still somebody's. It is offered without a day.
function opened(raw,tell){
 if(!raw)return null
 try{return tell(JSON.parse(raw))}catch{return {}}
}
// 32 days are a year at the camp, and the first ones lie in the middle of autumn.
const camp=s=>s.started===false?null:whole(s.day)?{day:s.day+1,season:SEASONS[Math.floor(s.day%32/8+.5)%4]}:{}
// The journey counts seasons from its first autumn on.
const houses=({days:d})=>d&&whole(d.day)?{day:d.day,season:whole(d.season)?SEASONS[d.season%4]:''}:{}
export const stays=(box=shelf())=>[['journey',journeyKey,houses],['arrival',arrivalKey,camp],['camp',legacyKey,camp]]
 .map(([id,key,tell])=>({id,key,kept:opened(read(box,key),tell)}))
// What the first line on the front page says and where it leads. With several
// stays and no word about the last one it leads nowhere: then the person is
// asked. How far somebody has come is no answer to where they were last.
export function doorstep(box=shelf()){
 const all=stays(box),kept=all.filter(s=>s.kept)
 if(!kept.length)return {all,say:'Begin',go:all[0]}
 const last=read(box,lastKey),pick=read(box,slotKey)
 const go=kept.find(s=>s.key===last)||(kept.length===1?kept[0]:!all[0].kept&&kept.find(s=>s.key===pick)||null)
 return {all,say:'Continue',go}
}
export function remember(key,box=shelf()){try{box.setItem(lastKey,key);return true}catch{return false}}
// The front page names the camp in the address, so that the right one opens
// even where nothing can be kept.
export const asked=(search=globalThis.location?.search||'')=>({arrival:arrivalKey,camp:legacyKey})[new URLSearchParams(search).get('stay')]||null
