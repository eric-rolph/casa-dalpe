import assert from 'node:assert/strict'
import {fresh,harvest,growing,regrow,seasons} from '../src/life.js'
import {whispers,letters,ledger} from '../src/kitchenLore.js'
import {crops} from '../src/seedling.js'
import {comforts,count,cupboard,discover,found,indexOf,keyFor,missing,pages,produce,
 resolve,signature,source,staples,stored,taste,unpack} from '../src/ricette.js'

const perks={
 soup:'wall',pasta:'wall',risotto:'wall',tea:'pick',jam:'pick',salad:'pick',
 gnocchi:'beam',polenta:'beam',skillet:'beam',cake:'walk',tart:'walk',pancake:'walk'
}
const reload=s=>JSON.parse(JSON.stringify(s))
function stock(s,items){
 for(const n of items)if(!staples.includes(n))s.pantry[n]=(s.pantry[n]||0)+1
}
function cook(s,mix){
 const spent=[]
 assert(discover(s,mix,i=>{
  assert(s.pantry[crops[i]]>0)
  s.pantry[crops[i]]--
  spent.push(crops[i])
 }))
 assert.deepEqual(spent,mix.items.filter(n=>crops.includes(n)))
}

// Each ingredient can stand alone, pair with any other or be doubled.
assert.equal(produce.length,83)
assert.equal(new Set(produce).size,83)
assert.deepEqual(produce,[...staples,...harvest.flat(),...crops.filter(Boolean)])
for(const items of [[],['Stone'],['Egg','Stone'],Array(6).fill('Egg')]){
 assert.throws(()=>resolve(items),/Invalid cooking basket/)
}
const discoveries=new Set()
let pairs=0
for(const [i,n] of produce.entries()){
 assert.equal(indexOf(n),i)
 assert.equal(resolve([n]).key,String(i))
 for(const m of produce.slice(i)){
  const items=Object.freeze([n,m]),mix=resolve(items)
  assert.deepEqual(mix.items,items)
  assert.deepEqual(unpack(mix.key),items)
  assert.deepEqual(resolve([m,n]),{...mix,items:[m,n]})
  assert(mix.name && comforts[mix.perk] && mix.perk===perks[mix.form])
  assert(Number.isInteger(mix.color) && mix.color>=0 && mix.color<=0xffffff)
  if(mix.pairing){
   assert(mix.page===-1&&mix.perk!==mix.second)
   discoveries.add(mix.pairing)
   const pot=fresh()
   stock(pot,mix.items);cook(pot,mix)
   taste(pot,mix.key)
   const effects={beam:pot.lift,wall:pot.gravel,pick:pot.ricette.pick,walk:pot.ricette.walk+1}
   assert.equal(effects[mix.perk],mix.strength)
   assert.equal(effects[mix.second],1)
  }
  pairs++
 }
}

assert.equal(discoveries.size,12)
assert.equal(resolve(['Horse mint','Oregano']).pairing,null)
assert.equal(resolve(['Yellow peppers','Oregano']).pairing,'Sun garden')
// Directions follow the live season and distinguish a picked patch from a missing crop.
const trail=fresh()
for(const n of staples){
 assert.equal(stored(trail,n),Infinity)
 assert.deepEqual(source(trail,n),{text:'Camp staple'})
}
for(const n of crops.filter(Boolean))assert.deepEqual(source(trail,n),{text:'Grow in the kitchen garden',to:'garden'})
for(const [season,patches] of growing.entries())for(const [i,n] of patches.entries()){
 trail.day=season*8
 const here={text:'Forage · patch '+(i+1),to:'pick'+i}
 assert.deepEqual(source(trail,n),here)
 trail.harvest[i]=trail.day
 assert.deepEqual(source(trail,n),{text:'Back tomorrow · patch '+(i+1)})
 trail.day++
 assert.deepEqual(source(trail,n),here)
 trail.day+=8
 assert.deepEqual(source(trail,n),{text:seasons[season]+' · Beech trail'})
}

// Everything on the hill grows somewhere, once.
for(const [season,patches] of growing.entries())assert.deepEqual([...patches].sort(),[...harvest[season]].sort())
// A save from before the trees kept their species. Nothing in it gets lost.
{
 const old=regrow({pantry:{'Wild quince':2,Barberries:1,'Bay leaves':3,Porcini:4},book:{Apricot:true,Porcini:true},plates:{'Quince cheese':2,'Marjoram torta':1},dish:'Pears in wine',ricette:{basket:['Walnuts','Butter','Peppermint'],pages:{0:{name:'x',variations:{'0.1.10':1}}}}})
 assert.deepEqual(old.pantry,{Barberries:3,'Genepì':3,Porcini:4})
 assert.deepEqual(old.book,{'Briançon plums':true,Porcini:true})
 assert.deepEqual(old.plates,{'Barberry jelly':2,'Yarrow torta':1})
 assert.equal(old.dish,'Milk cap potatoes')
 assert.deepEqual(old.ricette,{basket:['Stone pine nuts','Butter','Horse mint'],pages:{0:{name:'x',variations:{'0.1.10':1}}}})
 assert.deepEqual(regrow(structuredClone(old)),old)
 for(const n of [...Object.keys(old.pantry),...old.ricette.basket,...Object.keys(old.book)])assert(produce.includes(n),n)
}

// These page numbers and ingredient IDs are written to saves.
const keys=`0.1.10 4.7.12 2.3.5 7.10.13 0.6 12.12.13 3.7.8 2.3.11 1.4.5.9 5.10.14
 5.7.9.12 4.5.7.8.9 2.6.11 0.8.9 0.4.8.9 0.1.2.4.5 3.5.15 4.7.24 7.13.16 0.14.18
 5.9.20 7.17.25 8.14.38 4.9.31 1.2.29 12.13.42 5.14.47 7.13.48 4.13.44 1.9.43
 4.9.58 5.9.70 0.3.57 13.64 2.6.71 2.5.72 0.12.73 1.9.74 5.9.10.80 2.71.77.78.79`.split(/\s+/)
function* orders(items){
 if(!items.length)yield []
 for(const n of new Set(items)){
  const rest=items.slice()
  rest.splice(rest.indexOf(n),1)
  for(const tail of orders(rest))yield [n,...tail]
 }
}
const legacy={...fresh(),book:{oldRecipe:true},plates:{oldDish:2}}
delete legacy.ricette
assert.equal(count(legacy),0)
assert.equal(pages.length,40)
assert.deepEqual(new Set(pages.map(p=>p.form)),new Set(Object.keys(perks)))
let permutations=0
for(const [i,p] of pages.entries()){
 assert(!found(legacy,p))
 assert.equal(p.i,i)
 assert.equal(keyFor(p.items),keys[i])
 assert(p.hint && p.name)
 const mix=resolve(p.items)
 assert.deepEqual([mix.page,mix.name,mix.form,mix.perk],[i,p.name,p.form,perks[p.form]])
 for(const items of orders(p.items)){
  assert.deepEqual(resolve(Object.freeze(items)),{...mix,items})
  permutations++
 }
 stock(legacy,p.items)
 cook(legacy,mix)
 assert(found(legacy,p))
 assert.equal(count(legacy),i+1)
}
const saved=reload(legacy)
assert.deepEqual(saved.book,{oldRecipe:true})
assert.deepEqual(saved.plates,{oldDish:2})
assert(Object.values(saved.pantry).every(n=>n===0))
for(const p of pages){
 assert(found(saved,p))
 assert.equal(taste(saved,keys[p.i]).page,p.i)
 assert.equal(taste(saved,keys[p.i]),false)
}
assert.deepEqual(saved.ricette.packed,{})

// A short supply must consume nothing, even with repeated garden and trail items.
const s=fresh(),double=resolve(['Golden carrots','Golden carrots','Porcini','Porcini','Honey'])
stock(s,['Golden carrots','Porcini'])
assert.deepEqual(missing(s,double.items),['Golden carrots','Porcini'])
stock(s,['Golden carrots'])
cupboard(s).basket=double.items.slice()
const before=reload(s)
assert.equal(discover(s,double,()=>assert.fail('Spent a carrot on an incomplete dish')),false)
assert.deepEqual(reload(s),before)
stock(s,['Porcini'])
cook(s,double)
assert.deepEqual(s.pantry,{'Golden carrots':0,Porcini:0})
assert.deepEqual(s.ricette.basket,[])

// The same page remembers a base dish, repeats and variations across a reload.
assert.equal(signature(['Apple','Lemon']),undefined)
assert.equal(signature(['Apple','Apple','Lemon','Sage']).name,'Two orchard apples')
assert.equal(signature(['Potato','Toma','Sage','Rye bread']).name,pages[0].name)
const base=resolve(pages[0].items),variant=resolve([...base.items,'Porcini'])
const first=fresh()
cupboard(first).pin=0
cook(first,base)
assert(!('pin' in first.ricette))
const again=reload(first)
again.day=4
stock(again,variant.items)
cook(again,variant)
again.day=8
cook(again,resolve(base.items.slice().reverse()))
assert.equal(count(again),1)
assert.equal(again.ricette.last,base.key)
assert.deepEqual(again.ricette.pages[0],{day:0,variations:{
 [base.key]:{day:0,last:8,count:2},[variant.key]:{day:4,last:4,count:1}
}})
assert.deepEqual(again.ricette.packed,{[base.key]:2,[variant.key]:1})
assert(taste(again,base.key))
assert(taste(again,base.key))
assert.equal(taste(again,base.key),false)
assert.deepEqual(again.ricette.packed,{[variant.key]:1})

// Improvisations fill distinct pages. Only eating grants the named comfort.
const improvisations={
 soup:'Potato',pasta:'Pasta',risotto:'Rice',tea:'Lemon',jam:'Honey',salad:'Ribbed tomatoes',
 gnocchi:'Buckwheat flour|Potato',polenta:'Buckwheat flour',skillet:'Egg',
 cake:'Buckwheat flour|Honey',tart:'Buckwheat flour|Butter|Honey',pancake:'Egg|Apple'
}
const camp={...fresh(),day:6}
const effects=()=>({wall:camp.gravel||0,beam:camp.lift||0,pick:camp.ricette?.pick||0,walk:camp.ricette?.walk})
for(const [form,list] of Object.entries(improvisations)){
 const mix=resolve(list.split('|')),expected=effects()
 assert.equal(mix.page,-1)
 assert.equal(mix.form,form)
 stock(camp,mix.items)
 cook(camp,mix)
 assert.deepEqual(effects(),expected)
 assert(camp.ricette.pages[form].variations[mix.key])
 if(perks[form]==='walk')expected.walk=camp.day
 else expected[perks[form]]+=mix.items.some(n=>!staples.includes(n))?2:1
 assert.equal(taste(camp,mix.key).form,form)
 assert.equal(taste(camp,mix.key),false)
 assert.deepEqual(effects(),expected)
 camp.day++
}
assert.equal(count(camp),12)
assert.equal(whispers.length,pages.length)
assert.equal(Object.keys(letters).length,15)
assert.equal(ledger(camp).freestyle,12)
assert.equal(ledger(again).variations,1)
assert.equal(ledger(saved).recipes,40)
assert(ledger(saved).goals.at(-1).unlocked)
assert(!ledger(again).goals.at(-1).unlocked)
assert.equal(base.strength,2)
assert.equal(variant.strength,3)
assert.deepEqual(variant.extra,['Porcini'])
const pie=resolve(pages[10].items)
cook(camp,pie);cook(camp,pie)
taste(camp,pie.key);taste(camp,pie.key)
assert.equal(camp.ricette.walk,camp.day+3)
console.log(`PASS · ${produce.length} ingredients · ${pairs} pairs · ${discoveries.size} special pairings · ${pages.length} recipes · ${permutations} orders · ${Object.keys(improvisations).length} improvised forms · sources, saves, portions and comforts`)
