import * as T from 'three'
// The shader pieces of three as they were before daylight.js came, so that the
// same room can be drawn once without it and the difference be measured. And
// the page can be told that it is a phone.
const was={...T.ShaderChunk},asked=new URLSearchParams(location.search)
export const plain=asked.has('plain')
if(asked.has('phone'))globalThis.casaPhone=true
export const without=()=>Object.assign(T.ShaderChunk,was)
