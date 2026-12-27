import assert from 'node:assert/strict'
import {openStore,KEY} from '../src/store.js'
import {daily} from '../src/day/daily.js'

const data=new Map([['casa-dalpe.1','camp'],['casa-dalpe.arrival.1','arrival']])
const box={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
const store=openStore({box})
assert.equal(store.load(),false)
const hands=daily(store)
const base={cups:[],lit:false},home=hands.book('kitchen',base)
home.cups.push('blue');home.lit=true;hands.save()
assert.deepEqual(base.cups,[])
assert.equal(hands.book('kitchen',{lit:false,full:true}),home)
assert.deepEqual(home,{cups:['blue'],lit:true,full:true})
assert.equal(hands.give('water',2),2)
assert.equal(hands.give('rye'),1)
for(const n of [-1,0,.1,Infinity,NaN,'2',null]){
 assert.equal(hands.give('rye',n),1);assert.equal(hands.take('rye',n),false)
}
for(const k of ['','__proto__','constructor','toString',null]){
 assert.equal(hands.give(k),0);assert.equal(hands.take(k),false)
 assert.throws(()=>hands.book(k))
}
assert.equal(hands.spend({rye:1,water:3}),false)
assert.equal(hands.count('rye'),1)
assert.equal(hands.spend({rye:1,water:1}),true)
assert.deepEqual(hands.bag,{water:1})
store.tick(.65)
const text=data.get(KEY)
assert.ok(text)
const a=openStore({box}),b=daily(a),v=b.book('kitchen',base)
assert.ok(a.load())
assert.deepEqual(v,home);assert.equal(b.count('water'),1)
b.take('water');v.lit=false
assert.ok(a.load());assert.equal(b.count('water'),1);assert.equal(v.lit,true)
let drinks=0
const leave=b.on('served',({key})=>{if(key==='coffee')drinks++})
b.emit('served',{key:'coffee'});leave();b.emit('served',{key:'coffee'})
assert.equal(drinks,1)
const erase=b.guide('spot',()=>({at:[0,0,0],label:'Make coffee'}))
b.guide('later',()=>null);assert.equal(b.hints()[0].label,'Make coffee');erase()
assert.deepEqual(b.hints(),[])
a.clear();assert.deepEqual(v,base);assert.deepEqual(b.bag,{})
assert.equal(data.get('casa-dalpe.1'),'camp')
assert.equal(data.get('casa-dalpe.arrival.1'),'arrival')
assert.ok(!data.has(KEY))
const old=JSON.parse(text);delete old.books
box.setItem(KEY,JSON.stringify(old));assert.equal(a.load(),true)
assert.deepEqual(v,base)
box.setItem(KEY,'{"v":1,"things":{},"deeds":[],"books":{"__proto__":{"wet":true},"pantry":{"wood":-1,"rye":"five"},"kitchen":{"__proto__":{"lit":true},"cups":["grey"]}}}')
assert.ok(a.load());assert.equal(v.lit,false);assert.equal(b.count('wood'),0)
assert.deepEqual(v.cups,['grey']);assert.equal({}.wet,undefined)
assert.equal(b.give('rye'),1)
b.dispose();hands.dispose()
console.log('Shared pantry, books, reload, defaults, events, clues, camp isolation and clear pass')
