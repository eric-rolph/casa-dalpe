import {daylight} from './site.js'

// Day, light and season. There is no list of tasks in here: a piece of work
// that is finished says how long it took and moves the light a little. At a few
// places the light, or a whole season, stands still until something is true.
// Whoever knows that something says so with `wait`, and nobody else asks.
const {max,min,floor}=Math

// ── The day ──────────────────────────────────────────────────────────
// 0 morning, 1 gold, 2 evening, 3 blue hour, 4 night. Work carries the light
// from morning to evening: one large piece does it, or three small ones. From
// there it goes on by itself, in three to four minutes.
const NAMES=['morning','gold','evening','blue','night'],DAY=9,DUSK=100
// Where the light waits it does not stand like a picture. It drifts on, slower
// and slower, and never by more than this.
const DRIFT=.3
// The gold of the first day is not for hurrying through, with a cup in the hand.
const GOLD=240
// What the light waits for. Everything in the outer list has to be true, and
// of an inner list one thing is enough. A part of the game that is not there
// asks for nothing: only lists count of which somebody has taken on a thing.
export const LIGHT={gold:[['cup'],['lantern']],evening:[['supper','lamp','in']],blue:[['light']]}

// ── The year ─────────────────────────────────────────────────────────
// How many nights a picture usually takes, and which month it is meanwhile. A
// whole number is the middle of a month, and thirteen is January again.
const YEAR=[
 {name:'autumn',wait:[['door'],['stove'],['wood']],as:'snow',cap:10,help:8,months:[[8,10,10.5]]},
 {name:'winter',wait:[['warm']],nights:4,months:[[3,11,11.4],[5,13,13.5],[4,14.2,15.2]]},
 {name:'spring',wait:[['water']],nights:2,months:[[6,16,17.4]]},
 {name:'summer',wait:[['supper','bed'],['roof']],months:[[6,18,19.4],[6,19.7,20.4]]},
 {name:'autumn',wait:[['slabs','harvest','wood']],months:[[7,21,23.3]]},
 {name:'winter',wait:[['warm']],nights:4,months:[[7,24.2,27.2]]}]
export const LEAST=6,CAP=14,LARGE=20
// The first autumn ends with the first snow and never comes back. After the
// second one the year goes round.
const chapter=i=>i<YEAR.length?YEAR[i]:YEAR[2+(i-2)%4]
// These must be true at the moment they are asked for. Everything else is an
// event: once it has happened it counts until the day or the season is over.
// Going in counts in the evening only, so nobody listens for it before.
const NOW=new Set(['gold.lantern','blue.light','snow.door','snow.wood','summer.roof'])

export function startJourney({kept=null}={}){
 const s={day:1,light:0,goal:0,season:0,nights:0,skip:0,done:{},warm:{},asked:false}
 if(kept)for(const k in s)if(typeof kept[k]===typeof s[k]&&kept[k]!==null)s[k]=typeof s[k]==='object'?{...kept[k]}:s[k]===!!s[k]?!!kept[k]:Number.isFinite(kept[k])?kept[k]:s[k]
 s.light=max(0,min(4,s.light));s.goal=max(s.light,min(4,s.goal));s.season=max(0,floor(s.season));s.day=max(1,floor(s.day));s.nights=max(0,floor(s.nights))
 const asks=new Map(),ears=new Set()
 const tell=(what,more)=>{for(const f of ears)f(what,more)}
 const year=()=>chapter(s.season),as=c=>c.as||c.name

 // ── Waiting ─────────────────────────────────────────────────────────
 const yes=(name,part)=>{
  const id=name+'.'+part
  if(s.done[id])return true
  const f=asks.get(id);if(!f||!f())return false
  if(!NOW.has(id))s.done[id]=1
  return true
 }
 // `wait('gold.cup',fn)` answers for one part, `wait('gold',fn)` for all of it.
 // The light asks on every frame at a threshold. Keep the names once,
 // but consult the current requests every time a person gets to it.
 const gates=NAMES.map(n=>LIGHT[n]?.map(g=>g.map(p=>n+'.'+p)))
 const missing=(name,groups)=>asks.has(name)?asks.get(name)()?[]:[name]:groups.filter(g=>!g.some(p=>yes(name,p))).map(g=>g.join(' or '))
 // Light nobody has a word for does not stand still for ever. The gold of the
 // first day is the only one that waits.
 const holds=at=>{
  const name=NAMES[at],groups=gates[at]
  if(!groups||s.done[name]||s.day>1&&name==='gold')return false
  if(asks.has(name)){if(!asks.get(name)())return true}
  else{
   let known=false,missing=false
   for(let i=0;i<groups.length;i++){
    const g=groups[i]
    let requested=false,ok=false
    for(let j=0;j<g.length;j++){
     const id=g[j],test=asks.get(id)
     if(test){requested=true;known=true}
     if(ok)continue
     if(s.done[id])ok=true
     else if(test&&test()){ok=true;if(!NOW.has(id))s.done[id]=1}
    }
    if(requested&&!ok)missing=true
   }
   if(!known)return false
   if(missing)return true
  }
  s.done[name]=1;return false
 }

 // ── The light ───────────────────────────────────────────────────────
 let stands=false,since=0
 function listen(){
  if(s.day===1)yes('gold','cup')
  const c=year();if(!c.nights)for(const g of c.wait)for(const p of g)if(!NOW.has(as(c)+'.'+p))yes(as(c),p)
 }
 // sitting lets the light go on, rest is how much of it passes in a second for
 // whoever lies down, and creep how much passes anyway. Without them it moves by
 // work alone.
 function tick(dt,{sitting=false,rest=0,creep=0}={}){
  if((since+=dt)>.4){since=0;listen()}
  if(s.goal<2)s.goal=min(2,s.goal+dt*((sitting?2/60/DAY:0)+rest+creep))
  const was=floor(s.light),in1=s.light-was
  // One step at a time, and exactly onto it, so that no wait is ever jumped
  // over: a sum of many small steps can end a hair before the mark.
  if(was<4&&in1<=DRIFT&&holds(was)){stands=true;if(creep)s.light=min(was+DRIFT,s.light+dt*creep*(1-in1/DRIFT));s.goal=s.light;return}
  stands=false
  // On the first day the gold light goes on to evening once it is let go.
  if(s.day===1&&s.light>=1&&s.light<2)s.goal=2
  if(s.light>=2)s.goal=4
  const speed=max(rest,s.light>=2?1/DUSK:s.day===1&&s.light>=1?1/GOLD:1/30),next=min(s.goal,s.light+dt*speed,was+1)
  s.light=next>was+1-1e-9?was+1:next
  if(s.light===was+1)tell('light',NAMES[was+1])
 }
 // Finished work, in minutes. It never brings more than the evening: at night
 // one can go on by lantern, and nobody is sent to bed.
 function worked(minutes){if(minutes>0&&s.light<2)s.goal=min(2,s.goal+2*minutes/DAY)}

 // ── Nights ──────────────────────────────────────────────────────────
 const limit=c=>c.cap||(asks.get('large')?.()?LARGE:CAP)
 function counted(c){
  // Nights in the warm place, days of running water: they add up.
  if(!c.nights)return missing(as(c),c.wait)
  const id=as(c),ok=asks.has(id)?asks.get(id)():c.wait.every(g=>g.some(p=>asks.get(id+'.'+p)?.()))
  if(ok)s.warm[id]=(s.warm[id]||0)+1
  return (s.warm[id]||0)>=c.nights?[]:[id]
 }
 const turn=(skip=0)=>{s.season++;s.nights=0;s.skip=skip;s.warm={};s.asked=false;for(const k in s.done)delete s.done[k];tell('season',year().name)}
 // Every bed ends the day, the back seat too, at any hour. What it returns is
 // seen in the morning.
 function night(){
  const c=year(),open=counted(c)
  s.day++;s.nights++;s.light=s.goal=0
  for(const k in s.done)if(/^(gold|evening|blue)\b/.test(k))delete s.done[k]
  const over=s.nights>=limit(c)||s.nights>=LEAST&&!open.length
  // Somebody comes up in the morning with what is still missing for the snow.
  const help=!over&&c.help&&s.nights>=c.help&&!s.asked&&open.length?open:null
  if(help)s.asked=true
  if(over)turn()
  const out={day:s.day,season:year().name,turned:over,snow:over&&c.as==='snow',help}
  tell('night',out);return out
 }
 // The key in the car. Who drives away in the first autumn comes back in the
 // snow of January, at night.
 function drive(){
  const first=s.season===0
  s.day++;turn(first?YEAR[1].months[0][0]:0);for(const k in s.done)delete s.done[k]
  s.light=s.goal=first?4:0
  const out={day:s.day,season:year().name,turned:true,snow:first,help:null}
  tell('night',out);return out
 }

 // ── What time it is ─────────────────────────────────────────────────
 // Asked for in every picture, so nothing new is made for the answer.
 function month(){
  const all=year().months;let n=s.nights+s.skip,m=0
  for(let i=0;i<all.length;i++){const q=all[i];m=q[2];if(n<q[0]){m=q[1]+(q[2]-q[1])*n/q[0];break}n-=q[0]}
  return (m-1)%12+1
 }
 const at=new Float64Array(5);let rise=0,set=0,sunOf=-1
 function hour(m){
  if(m!==sunOf){sunOf=m;[rise,set]=daylight(m)}
  at[0]=s.day===1?10.5:rise+.7;at[1]=set-2;at[2]=set-.6;at[3]=set+.35;at[4]=set+1.6;const i=min(3,floor(s.light))
  return at[i]+(at[i+1]-at[i])*(s.light-i)
 }
 const now={day:1,month:10,hour:10.5,light:'morning',at:0,season:'autumn',year:1,nights:0,stands:false}
 return {
  worked,tick,night,drive,
  wait(name,done){asks.set(name,done);return ()=>{if(asks.get(name)===done)asks.delete(name)}},
  hear(f){ears.add(f);return ()=>ears.delete(f)},
  // One record that is filled in again at every question. Do not keep it.
  get now(){
   now.day=s.day;now.month=month();now.hour=hour(now.month);now.at=s.light;now.light=NAMES[floor(s.light)]
   now.season=year().name;now.year=1+floor(s.season/4);now.nights=s.nights;now.stands=stands
   return now
  },
  // What a season or the light still waits for, for tests and for the neighbour.
  missing(name){const c=year();return LIGHT[name]?missing(name,LIGHT[name]):name===as(c)&&!c.nights?missing(name,c.wait):[]},
  keep:()=>({...s,done:{...s.done},warm:{...s.warm}})
 }
}
