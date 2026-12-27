// node tests/tableLife.mjs — no browser, timers, filesystem or renderer.
import assert from 'node:assert/strict'
import {openStore} from '../src/store.js'
import {startJourney} from '../src/journey.js'
import {daily} from '../src/day/daily.js'
import {tableLife} from '../src/day/tableLife.js'
import {resolve,dishes,steps,food,seeds,crocks,returns,signature} from '../src/day/tableRecipes.js'

function cottage(text){
 const box={getItem:()=>text,setItem(k,s){text=s}}
 const store=openStore({box})
 if(text)assert(store.load())
 const journey=startJourney({kept:store.days}),d=daily(store),events=[]
 for(const name of ['picked','watered','cooked','served','tasted','invited','stirred'])d.on(name,v=>events.push([name,v]))
 const life=tableLife({daily:d,journey,store},()=>{})
 return {life,d,journey,events,keep(){store.days=journey.keep();store.write();life.dispose();d.dispose();return text}}
}

const byKey=new Set([...seeds,...crocks,...returns.flat(),'bread'])
assert.equal(dishes.length,57)
for(const p of dishes.slice(0,40))for(const k of p.items)assert(byKey.has(k),k)
for(const p of dishes){
 const q=resolve([...p.items].reverse())
 assert.equal(q.page,p.i,p.name)
 assert.equal(q.key,p.form)
 assert.equal(q.id,signature(p.items))
 assert(q.items.every(k=>Object.hasOwn(food,k)))
}
assert.equal(new Set(dishes.map(p=>signature(p.items))).size,dishes.length)
assert.equal(resolve(['apple','lemon']).page,-1)
assert.equal(resolve(['lemon','apple','apple']).page,5)
assert.equal(resolve(['porcini','thyme']).pair,'Under the trees')
assert.deepEqual(resolve(['sage','potato','leek','toma']).extra,['leek'])
assert.equal(resolve(['gravel']),null)
assert.equal(resolve([]),null)

// A real first autumn, a dry spell and a very long absence. No amount of
// light passing without a night opens a flower. Dew is enough in time.
{
 const {life:l,d,journey:j,events}=cottage()
 assert.equal(l.stage(0).phase,'ripe')
 assert(l.bed(0));assert.equal(d.count('bean'),3)
 assert(l.seed('beet'));assert(l.bed(0))
 assert(l.seed('squash'));assert(l.bed(1))
 assert(l.bed(0));assert.equal(l.s.rain,0)
 assert.equal(l.stage(0).phase,'sprout')
 assert(l.bed(1));assert(!l.s.rows[1].wet)
 j.tick(1200);assert.equal(l.stage(0).phase,'sprout')
 j.night();assert.equal(l.stage(0).phase,'ripe');assert.equal(l.stage(1).phase,'bloom')
 assert(l.bed(0));assert.equal(d.count('beet'),4) // October and soil after beans
 assert.equal(events.filter(e=>e[0]==='watered').length,1)
 assert(l.cover(0));j.night();assert.equal(l.stage(1).phase,'ripe')
 assert(l.cover(0));assert.equal(l.stage(1).phase,'ripe')
 for(let i=0;i<5;i++)j.drive()
 assert.equal(l.stage(1).phase,'ripe')
 assert(l.bed(1));assert.equal(d.count('squash'),3) // seed kept its autumn yield
 assert.equal(l.stage(1).phase,'earth')
}
{
 const {life:l,d,journey:j}=cottage()
 d.give('water')
 for(const i of [1,4,5]){
  assert(l.seed('tomato'));assert(l.bed(i));assert(l.bed(i))
 }
 assert.equal(d.count('water'),0);assert.equal(l.s.can,0);assert.equal(l.s.rain,1)
 j.drive();assert.equal(j.now.season,'winter')
 assert(l.bed(1));assert(l.bed(1));assert(l.bed(1))
 assert.equal(l.stage(1).phase,'sprout')
 j.night();assert.equal(l.stage(1).phase,'bloom')
 j.night();assert.equal(l.stage(1).phase,'ripe')
 j.drive();j.drive();assert.equal(j.now.season,'summer')
 assert(j.missing('summer').includes('supper or bed'))
 assert(l.seed('mint'));assert(l.bed(0));assert(l.bed(0))
 assert(!j.missing('summer').includes('supper or bed'))
}

// Undo returns only reservations from the shared bag. One apple cannot
// pay for two. The spoon recalls the same order after the house reloads.
{
 let c=cottage()
 c.d.give('apple',2)
 for(const k of ['apple','lemon','apple'])assert(c.life.add(k))
 assert(c.life.spoon());assert(c.life.chop())
 c=cottage(c.keep())
 const {life:l,d}=c
 assert.equal(l.s.cuts,1)
 assert.deepEqual(l.s.board,['apple','lemon','apple'])
 assert(l.putBack(true));assert.equal(d.count('apple'),2);assert.equal(d.count('lemon'),0)
 assert(d.take('apple'));assert(!l.spoon());assert.equal(d.count('apple'),1);assert.deepEqual(l.s.board,[])
 d.give('apple');assert(l.spoon());assert.equal(d.count('apple'),0)
 assert(!l.add('apple'));assert(!l.add('timber'))
 for(let i=0;i<3;i++)assert(l.chop())
 assert(l.pan());assert(!l.add('milk'))
 c=cottage(c.keep())
 assert.equal(c.life.s.heat,1);assert.equal(c.life.next(),'stir')
 assert(c.life.pan());assert(c.life.pan());assert.equal(c.d.count('jam'),2)
 assert(c.life.dine(false));assert(c.life.dine(true));assert.equal(c.d.count('jam'),0)
 assert(!c.life.plate());assert(!c.life.dine(false))
}

// Every named dish, in reverse assembly order, through real debits and
// the complete sequence of saved strokes. Includes five-ingredient dishes.
{
 const {life:l,d,events}=cottage()
 for(const p of dishes){
  for(const k of [...p.items].reverse()){if(!crocks.includes(k))d.give(k);assert(l.add(k))}
  assert.equal(l.current().page,p.i)
  for(const k of p.items)assert(l.chop(),k)
  for(const step of steps[p.form]){assert.equal(l.next(),step);assert(l.pan())}
  assert.equal(l.plate().key,p.form)
  assert.equal(d.count(p.form),2)
  assert(l.dine(true));assert(l.dine(false))
  assert.equal(d.count(p.form),0)
 }
 assert.equal(Object.keys(l.s.pages).length,dishes.length)
 assert.equal(l.s.mixes.length,24)
 assert.equal(events.filter(e=>e[0]==='cooked').length,dishes.length)
 assert.deepEqual(d.bag,{})
}

// A second pass through the forty camp traditions from an EMPTY pantry.
// No external give(), invented visit, save edit or free supply of fruit.
// The only incoming food is harvest, a measured crock or an opened parcel.
{
 const {life:l,d,journey:j}=cottage()
 function batch(keys){
  for(const key of keys)assert(l.add(key),'missing '+key)
  for(const key of keys)assert(l.chop(),key)
  const form=l.current().key
  for(const k of steps[form])assert(l.pan(),k)
  return l.s.last
 }
 function grow(key){
  assert.equal(l.stage(1).phase,'earth')
  assert(l.seed(key));assert(l.bed(1))
  for(let n=0;n<5&&l.stage(1).phase!=='ripe';n++)j.night()
  assert.equal(l.stage(1).phase,'ripe',key)
  assert(l.bed(1))
 }
 function source(key,amount){
  if(crocks.includes(key))return
  for(let n=0;n<2*returns.length*amount+1&&d.count(key)<amount;n++){
   if(seeds.includes(key))grow(key)
   else if(key==='bread'){
    source('rye',1);assert.equal(batch(['rye']).key,'bread')
   }else if(l.s.parcel.length)assert(l.parcel())
   else{
    assert.equal(batch(['onion']).key,'soup')
    assert(l.dine(true));assert(l.dine(false))
   }
  }
  assert(d.count(key)>=amount,key)
 }
 for(const p of dishes.slice(0,40)){
  for(const k of new Set(p.items))source(k,p.items.filter(q=>q===k).length)
  assert.equal(batch(p.items).page,p.i)
  assert(l.dine(true));assert(l.dine(false))
 }
 assert(dishes.slice(0,40).every(p=>l.s.pages[p.i]))
 assert(l.s.loaves>0)
 const latest=l.s.mixes[0].id
 assert(l.spoon(true));assert.equal(signature(l.s.spoon),latest)
 assert(l.spoon(true));assert.equal(signature(l.s.spoon),l.s.mixes[1].id)
 console.log('tableLife: 57 named dishes, all 40 camp traditions from an empty pantry, seed to supper in',j.now.day,'journey days')
}

// If the bowl was put out before its guest reached the house, the dish
// still belongs to their next visit. A tied spoon takes precedence.
{
 let c=cottage()
 for(const key of ['bean','onion','rice']){
  if(key==='bean')assert(c.life.bed(0))
  assert(c.life.add(key))
  if(key==='bean')assert.equal(c.life.suggestion(),'rice')
 }
 assert.equal(c.life.suggestion(),null)
 for(let i=0;i<6;i++)assert(c.life.pan())
 assert(c.life.dine(true))
 c.d.emit('welcomed',{id:'teresa'})
 assert.deepEqual(c.life.s.familiar.teresa,['bean','onion','rice'])
 c.d.emit('departed',{id:'teresa'})
 assert(c.life.add('potato'));for(let i=0;i<4;i++)assert(c.life.pan())
 assert.deepEqual(c.life.remembered(),['potato'])
 c=cottage(c.keep())
 c.d.emit('welcomed',{id:'teresa'})
 assert.deepEqual(c.life.remembered(),['bean','onion','rice'])
 const n=c.d.count('bean')
 assert(c.life.spoon());assert.equal(c.d.count('bean'),n-1)
 assert(c.life.putBack(true));assert.equal(c.d.count('bean'),n)
 assert(c.life.add('toma'));assert(c.life.spoon());assert(c.life.putBack(true))
 assert.deepEqual(c.life.remembered(),['toma'])
 c.d.emit('joined',{id:'teresa'});c.journey.night()
 assert.equal(c.life.s.joined,'teresa')
 c.d.emit('parted',{id:'teresa'})
 assert.equal(c.life.s.joined,'')
}
