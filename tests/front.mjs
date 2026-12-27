// The front page: what it offers for which saves, that looking writes nothing,
// and that every way in it leads to a page of the build. No browser.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {dom,element} from './stub/dom.mjs'
dom()
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),ok=s=>console.log('ok    '+s)
const {stays,doorstep,remember,asked,journeyKey,arrivalKey,legacyKey,slotKey,lastKey}=await import('../src/stays.js')
const {KEY}=await import('../src/store.js'),life=await import('../src/life.js'),{chosenSlot}=await import('../src/settlement.js')

// A drawer that notes who writes. Every other save on this address lies in it
// too, and all of them have to be there afterwards, letter for letter.
const OTHERS={'casa-dalpe.1.page0':'drawing','casa-dalpe.arrival.1.page3':'drawing 2','casa-dalpe.1.photos':'[1]','casa-dalpe.arrival.1.photos':'[2]','casa-dalpe.together.v1':'{"art":1}',[journeyKey+'.torn']:'{'}
function drawer(more={}){
 const m=new Map(Object.entries({...OTHERS,...more})),log=[]
 return {log,all:()=>JSON.stringify([...m].sort()),getItem:k=>m.get(k)??null,setItem(k,v){log.push(k);m.set(k,String(v))},removeItem(k){log.push('-'+k);m.delete(k)}}
}
const camp=(day,o={})=>JSON.stringify({day,started:true,...o}),houses=(day,season,o={})=>JSON.stringify({v:1,deeds:[],things:{},days:{day,season},walk:null,...o})
const J=[journeyKey],A=[arrivalKey],L=[legacyKey]
const ask=(more,say,go)=>{
 const box=drawer(more),before=box.all(),d=doorstep(box)
 assert.deepEqual([d.say,d.go?.id??null],[say,go],JSON.stringify(more));assert.equal(box.all(),before);assert.equal(box.log.length,0);return d
}

assert.equal(KEY,journeyKey)
ask({},'Begin','journey')
ask({[J]:houses(4,1)},'Continue','journey');ask({[A]:camp(2)},'Continue','arrival');ask({[L]:camp(9)},'Continue','camp')
// An old save from before `started` was kept, and one that is damaged, still belong to somebody.
ask({[L]:'{"day":3}'},'Continue','camp');ask({[A]:'{"day":'},'Continue','arrival');ask({[J]:'nothing'},'Continue','journey')
ask({[A]:camp(0,{started:false})},'Begin','journey')
ok('one Begin for a new person, and Continue for each single stay')

// Of two camps the old note tells the last one. It knows nothing of the houses.
ask({[A]:camp(2),[L]:camp(30),[slotKey]:arrivalKey},'Continue','arrival');ask({[A]:camp(2),[L]:camp(30),[slotKey]:legacyKey},'Continue','camp')
ask({[A]:camp(2),[L]:camp(30)},'Continue',null)
ask({[J]:houses(90,3),[A]:camp(2),[slotKey]:arrivalKey},'Continue',null)
for(const [key,id] of [[journeyKey,'journey'],[arrivalKey,'arrival'],[legacyKey,'camp']])ask({[J]:houses(90,3),[A]:camp(2),[L]:camp(30),[slotKey]:arrivalKey,[lastKey]:key},'Continue',id)
// The last stay was cleared, or the note is nonsense.
ask({[A]:camp(2),[lastKey]:journeyKey},'Continue','arrival');ask({[J]:houses(2,0),[A]:camp(2),[lastKey]:legacyKey},'Continue',null);ask({[lastKey]:'x'},'Begin','journey')
ok('several stays: the last one if it is known, and otherwise the person is asked')

for(let day=0;day<70;day++){const k=stays(drawer({[A]:camp(day)}))[1].kept;assert.deepEqual(k,{day:day+1,season:life.seasons[life.climate({...life.fresh(),day}).index]})}
assert.deepEqual([0,1,2,3,4,5,6,7].map(n=>stays(drawer({[J]:houses(5,n)}))[0].kept.season),['Autumn','Winter','Spring','Summer','Autumn','Winter','Spring','Summer'])
assert.deepEqual(stays(drawer({[J]:JSON.stringify({v:1,deeds:[],things:{},days:null})}))[0].kept,{})
const shut={getItem(){throw Error('shut')},setItem(){throw Error('shut')}}
for(const box of [null,shut]){assert.equal(doorstep(box).say,'Begin');assert.equal(remember(arrivalKey,box),false)}
ok('days and seasons as the games count them, and a browser that keeps nothing')

// The address names the camp, also where nothing can be kept.
assert.deepEqual(['?stay=arrival','?review&stay=camp','?stay=else',''].map(asked),[arrivalKey,legacyKey,null,null])
{
 const was=location.search,box=drawer({[slotKey]:legacyKey,[L]:camp(1)}),mine=globalThis.localStorage;globalThis.localStorage=box
 location.search='?stay=arrival';assert.equal(chosenSlot(),arrivalKey);location.search='?stay=camp';assert.equal(chosenSlot(),legacyKey);location.search='';assert.equal(chosenSlot(),legacyKey)
 assert.equal(box.log.length,0);location.search=was;globalThis.localStorage=mine
}
ok('the address chooses the camp and writes nothing')

// ── The page ──
const page=read('public/index.html'),links=[...page.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>m[1])
const CARDS=[...page.matchAll(/<a data-stay="(\w+)" href="([^"]+)"><img src="\.\/([^"]+)"[^>]*><b>([^<]+)</g)]
assert.deepEqual(CARDS.map(c=>c[1]),['journey','arrival','camp','table'])
for(const l of links){const f=l.replace(/^\.\//,'').split('?')[0];assert(fs.existsSync(new URL(f==='journey.html'?'../src/day/journey.html':'../public/'+f,import.meta.url)),l)}
for(const [,f] of (page+read('public/front.css')+read('src/day/journey.html')).matchAll(/(assets\/front-[\w-]+\.webp)/g))assert(fs.existsSync(new URL('../public/'+f,import.meta.url)),f)
assert(!/game\.js|journey\.js|physics\.js/.test(page),'the front page loads a game')
assert(read('public/camp.html').includes('<a id="standing" href="./">'),'no way from the camp to the front page')
ok('every way and every picture of the front page is there')

// front.js itself, on elements that keep what they are told.
let run=0
async function visit(more){
 const box=drawer(more),before=box.all(),heard={},on=(o,at)=>{o.addEventListener=(k,f)=>(at[k]??=[]).push(f);return o}
 const make=()=>{const cls=new Set(),at={},o=on(element(),at);return Object.assign(o,{at,cls,classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,y)=>y?cls.add(c):cls.delete(c),contains:c=>cls.has(c)}})}
 const ids={};for(const id of ['walk','others','stays','chapter'])ids[id]=make()
 const cards=Object.fromEntries(CARDS.map(([,id,href,,name])=>{const c=make(),day={textContent:''},b={textContent:name};c.getAttribute=()=>href;c.querySelector=q=>q==='b'?b:day;c.day=day;return [id,c]}))
 Object.assign(ids.stays,{open:false,showModal(){this.open=true},close(){this.open=false},querySelector:q=>cards[/"(\w+)"/.exec(q)[1]]})
 const body=make(),head={links:[],append(l){this.links.push(l.href)}},page={},win={}
 const put={document:on({body,head,readyState:'complete',activeElement:body,getElementById:id=>ids[id],createElement:()=>({})},page),localStorage:box,addEventListener:(k,f)=>(win[k]??=[]).push(f)}
 const was={};for(const k in put){was[k]=globalThis[k];globalThis[k]=put[k]}
 // The module is read afresh for every visit.
 await import('../src/front.js?'+run++)
 const press=o=>{const e={button:0,target:{closest:q=>q.startsWith('a')?o:null},defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};for(const f of o.at.click||[])f(e);for(const f of page.click||[])f(e);return !e.defaultPrevented}
 const out={ids,cards,body,head,press,win,box,same:()=>box.all()===before&&!box.log.length,end(){Object.assign(globalThis,was)}}
 return out
}
{
 let v=await visit({})
 assert.deepEqual([v.ids.walk.textContent,v.ids.walk.href,v.ids.chapter.textContent],['Begin','./journey.html',''])
 assert.deepEqual(v.head.links,['./journey.js']);assert(v.press(v.ids.walk));assert(v.body.cls.has('leaving'));assert(v.same());v.end()
 v=await visit({[L]:camp(8),[slotKey]:legacyKey})
 assert.deepEqual([v.ids.walk.textContent,v.ids.walk.href,v.ids.chapter.textContent],['Continue','./camp.html?stay=camp','Established camp · Day 9 · Winter'])
 assert.deepEqual(v.head.links,['./game.js']);assert(v.same())
 for(const f of v.ids.others.at.click)f({});assert(v.ids.stays.open&&!v.ids.stays.cls.has('asked'));v.end()
 // Two stays and no word about the last: the first line opens the pictures.
 v=await visit({[J]:houses(12,1),[A]:camp(1)})
 assert.deepEqual([v.ids.walk.textContent,v.ids.chapter.textContent],['Continue','']);assert.equal(v.head.links.length,0)
 assert(!v.press(v.ids.walk));assert(v.ids.stays.open&&v.ids.stays.cls.has('asked')&&!v.body.cls.has('leaving'))
 assert.deepEqual(Object.entries(v.cards).map(([id,c])=>[id,c.cls.has('kept'),c.day.textContent]),[['journey',true,'Day 12 · Winter'],['arrival',true,'Day 2 · Autumn'],['camp',false,''],['table',false,'']])
 assert(v.press(v.cards.journey));assert(!v.ids.stays.open&&v.body.cls.has('leaving'))
 // Back with the arrow of the browser: the words are there again.
 for(const f of v.win.pageshow)f({persisted:true});assert(!v.body.cls.has('leaving'));assert(v.same());v.end()
}
ok('the page itself: one line, the pictures behind it, and nothing written')
{
 // At the camp the note is made on going in and nowhere else.
 const t=read('src/main.js'),at=t.indexOf('function launch(){'),end=t.indexOf('\n}',at)
 assert.equal([...t.matchAll(/(?<![.\w])settle\(\)/g)].length,2);assert(t.slice(at,end).includes('aside();save();settle()'));assert(!/swap|'journeys'/.test(t))
}
ok('the camp notes the last stay only when somebody goes in')
