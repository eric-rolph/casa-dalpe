// The title screen never writes over a journey that went on in another tab.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
const a=src.indexOf('let stale='),b=src.indexOf('function fatal()'),body=src.slice(a,b);assert(a>0&&b>a)
const store=new Map(),tabs=[];let full=false,now=0
function tab(){
 const ears={},heard=(t,f)=>(ears[t]??=[]).push(f),me={ears,notes:0,loads:0,s:{day:0,log:[],hour:0,...JSON.parse(store.get('k')||'{}')}}
 const storage={setItem(k,v){if(full)throw Error('full');store.set(k,v);for(const o of tabs)if(o!==me)for(const f of o.ears.storage||[])f({key:k})}}
 const doc={hidden:true,addEventListener:heard}
 Object.assign(me,new Function('localStorage','key','s','toast','addEventListener','document','location','performance','hours',
  'let isTitle=true,usingStorage=true;'+body+';return {save,keepNow,log,title(v){isTitle=v}}')(storage,'k',me.s,()=>me.notes++,heard,doc,{reload(){me.loads++}},{now:()=>now},['Dawn']))
 me.show=()=>{doc.hidden=false;for(const f of ears.visibilitychange)f()}
 tabs.push(me);return me
}
const kept=()=>JSON.parse(store.get('k')).day
const old=tab(),play=tab();play.title(false);play.s.day=12;play.keepNow();assert.equal(kept(),12)
// Leaves, rain and a tap left open.
for(let i=0;i<50;i++){old.keepNow();old.log('The jug is full.')}
assert.equal(kept(),12);old.save();assert.equal(kept(),12)
assert.equal(old.loads,0,'not while it is hidden');old.show();assert.equal(old.loads,1)
// The tab one plays in keeps writing, whatever another one does.
old.title(false);play.s.day=13;play.keepNow();play.log('Bread.');assert.equal(kept(),13);play.show();assert.equal(play.loads,0)
// Full storage is mentioned, but not with every gust.
full=true;for(now=0;now<6e5;now+=1e3)play.keepNow()
assert.equal(play.notes,4);full=false;play.keepNow();full=true;play.keepNow();assert.equal(play.notes,5)
console.log('PASS saves on the title and with full storage')
