// A thing is drawn by a program that knows all the kinds it is made of, and
// none of the elaborate ones it is not.
import assert from 'node:assert/strict'
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:()=>({getContext:()=>null})}
const {ware,skin,stuff}=await import('../src/ware.js')
const shader=()=>({uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <common>\nvoid main() {\n#include <color_fragment>\n}'})
// What is left once the driver has gone through the switches.
const left=m=>{const s=shader();m.onBeforeCompile(s);const on=new Set(),open=[];return s.fragmentShader.split('\n').filter(l=>{
 const d=l.match(/^#define (WARE_\w+)/),i=l.match(/^#ifdef (WARE_\w+)/);if(d)on.add(d[1])
 if(i){open.push(on.has(i[1]));return false}if(/^#if/.test(l))open.push(true);if(/^#endif/.test(l)){const o=open.pop();return o!==false&&!on}
 return open.every(Boolean)}).join('\n')}
const mark={7:'float open=wMetal',9:'float cut,t,px',11:'float turn=atan',12:'float rind=',13:'vec3 cell=wareCell',14:'float row=wp.y'}
const all=left(skin());for(const w of Object.values(mark))assert(all.includes(w),w)
for(const [name,[kind]] of Object.entries(stuff)){
 const g=ware(1).box(name,[.1,.1,.1]).geometry(),m=skin(g),text=left(m)
 for(const [k,w] of Object.entries(mark))assert.equal(text.includes(w),+k===kind||[7,12].includes(+k)&&[7,12].includes(kind),name+' and '+w)
 assert.equal((text.match(/\{/g)||[]).length,(text.match(/\}/g)||[]).length,name)
 assert.equal(m,skin(g));assert.notEqual(m,skin(g,true))
}
const both=ware(2);both.box('bark',[.1,.1,.1]);both.box('leather',[.1,.1,.1])
const text=left(skin(both.geometry()));assert(text.includes(mark[9])&&text.includes(mark[13])&&!text.includes(mark[7]))
console.log('PASS kinds in the shaders of handled things')
