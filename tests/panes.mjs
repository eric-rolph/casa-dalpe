import assert from 'node:assert/strict'
import {panes,pointerAt} from '../src/day/panes.js'

let checked=0
for(const [w,h] of [[1280,720],[1367,769],[737,997],[394,855],[375,812],[329,658],[524,299],[515,415],[5120,2880],[1,555],[640,1]]){
 for(const r of [1,1.25,1.55,2,Math.min(1.55,2050/w)]){
  const width=Math.floor(w*r),height=Math.floor(h*r)
  const [solo]=panes(w,h,r,false)
  assert.equal(solo.px,width);assert.equal(solo.py,height)
  const [a,b]=panes(w,h,r,true)
  assert.equal(a.px*a.py+b.px*b.py,width*height)
  assert.ok(a.px&&a.py&&b.px&&b.py)
  assert.equal(a.x,0);assert.equal(b.y,0)
  for(const q of [a,b])for(const u of [q.x,q.y,q.w,q.h]){
   const d=(u+.125/r)*r
   assert.equal(Math.round(u*r),Math.floor(d));assert.equal(Math.round(d),Math.floor(d))
  }
  if(b.x){
   assert.equal(a.y,0);assert.equal(b.x,a.w)
   assert.equal(a.px+b.px,width);assert.equal(a.py,b.py)
  }else{
   assert.equal(a.y,b.h);assert.equal(a.py+b.py,height);assert.equal(a.px,b.px)
  }
  const tap={clientX:a.w*.75,clientY:a.h*.5,pointerId:2,pointerType:'touch',timeStamp:35,deltaY:6,shiftKey:true}
  const p=pointerAt(tap,a,w,h)
  assert.ok(Math.abs(p.clientX-w*.75)<1e-6&&Math.abs(p.clientY-h*.5)<1e-6)
  for(const k of ['pointerId','pointerType','timeStamp','shiftKey','deltaY'])assert.equal(p[k],tap[k])
  assert.equal(pointerAt(tap,null,w,h),tap)
  const outside={...tap,clientX:b.x?a.w:0,clientY:b.x?0:a.h}
  assert.equal(pointerAt(outside,a,w,h),null)
  assert.ok(pointerAt(outside,a,w,h,true))
  checked++
 }
}
console.log(checked,'layouts. A carried object crosses the seam, a new press cannot.')
