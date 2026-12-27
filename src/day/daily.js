import {named} from '../store.js'

// Things shared between households. A clue has no visible form of its own.
// It is read only when someone opens the notebook.
export function daily(store){
 const {book,touch:save}=store,bag=book('pantry'),events=new Map(),guides=new Map()
 const quantity=n=>Number.isSafeInteger(n)&&n>0
 const count=k=>named(k)&&quantity(bag[k])?bag[k]:0
 function give(k,n=1){
  const total=count(k)+n
  if(!named(k)||!quantity(n)||!quantity(total))return count(k)
  bag[k]=total;save()
  return total
 }
 function take(k,n=1){
  const have=count(k)
  if(!quantity(n)||have<n)return false
  if(n===have)delete bag[k];else bag[k]=have-n
  save();return true
 }
 // A shared meal can ask for several ingredients. Spend nothing until the
 // last one is there.
 function spend(cost){
  const items=Object.entries(cost)
  if(items.some(([k,n])=>!quantity(n)||count(k)<n))return false
  for(const [k,n] of items)take(k,n)
  return true
 }
 function on(event,fn){
  let list=events.get(event)
  if(!list)events.set(event,list=new Set())
  list.add(fn)
  return ()=>list.delete(fn)
 }
 function emit(event,payload={}){
  const list=events.get(event)
  if(list)for(const f of [...list])f(payload)
 }
 function guide(id,read){
  if(guides.has(id))throw Error('Two notes for '+id)
  guides.set(id,read)
  return ()=>guides.delete(id)
 }
 function hints(){
  const out=[]
  for(const [id,read] of guides){
   const h=read()
   if(h?.label&&h.at?.length===3&&h.at.every(Number.isFinite))out.push({...h,id})
  }
  return out
 }
 return {book,bag,count,give,take,spend,on,emit,guide,hints,save,dispose(){events.clear();guides.clear()}}
}
