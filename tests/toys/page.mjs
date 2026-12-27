// The page's own program without a browser: the real main.js with stand-ins for
// the document and the graphics card. It proves the wiring, not the picture.
import {build} from 'esbuild'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {existsSync,mkdirSync,rmSync} from 'node:fs'
const here=fileURLToPath(new URL('./',import.meta.url)),out=fileURLToPath(new URL('../../dist/toys/',import.meta.url))
// Sound as strict as in a browser: a value that is no number stops everything.
let clock=0;export const sound={calls:0,files:[],missing:[]}
const sane=(...v)=>{for(const x of v)if(typeof x!=='number'||!Number.isFinite(x))throw TypeError('sound: '+x+' is not a finite number')},time=t=>{sane(t);if(t<0)throw RangeError('sound: time '+t)}
const param=()=>{let v=0;return {get value(){return v},set value(x){sane(x);v=x},setValueAtTime(x,t){sane(x);time(t)},linearRampToValueAtTime(x,t){sane(x);time(t)},exponentialRampToValueAtTime(x,t){sane(x);time(t);if(!x)throw RangeError('sound: ramp to 0')},setTargetAtTime(x,t,c){sane(x,c);time(t)},cancelScheduledValues(t){time(t)},cancelAndHoldAtTime(t){time(t)},setValueCurveAtTime(l,t,d){sane(...l,d);time(t)}}}
const PARAMS=['gain','frequency','Q','detune','pan','delayTime','playbackRate','threshold','knee','ratio','attack','release','offset'],node=()=>{const o={connect:d=>d,disconnect(){},addEventListener(){},setPeriodicWave(){},start(t=0,a=0,d=0){time(t);time(a);time(d);sound.calls++},stop(t=0){time(t)}};for(const k of PARAMS)o[k]=param();return o}
const sheet=(n,len,rate)=>{sane(n,len,rate);const l=Array.from({length:n},()=>new Float32Array(len));return {length:len,duration:len/rate,sampleRate:rate,numberOfChannels:n,getChannelData:i=>l[i],copyToChannel(){}}}
const Ears=class{constructor(){const o={sampleRate:48000,state:'running',destination:node(),listener:{},get currentTime(){return clock},resume:async()=>{},suspend:async()=>{},addEventListener(){},createBuffer:sheet,decodeAudioData:async()=>sheet(1,48000*90,48000),createPeriodicWave:()=>({})};return new Proxy(o,{get:(o,k)=>k in o?o[k]:typeof k==='string'&&k.startsWith('create')?node:undefined})}}
// A pen that takes every stroke and draws none.
const pen=c=>new Proxy({canvas:c},{get:(o,k)=>k in o?o[k]:k==='getImageData'||k==='createImageData'?(a,b,w,h)=>({width:w??a,height:h??b,data:new Uint8ClampedArray((w??a)*(h??b)*4)}):()=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)})
export async function page({w=1280,h=720}={}){
 mkdirSync(out,{recursive:true});const file=out+'page-'+process.pid+'-'+w+'.mjs'
 // Three as it is, only the part that talks to the graphics card is quiet.
 const quiet={name:'quiet',setup(b){
  b.onResolve({filter:/^three$/},a=>a.importer.includes('quiet-three')||a.namespace==='quiet'?null:{path:'three',namespace:'quiet'})
  b.onLoad({filter:/.*/,namespace:'quiet'},()=>({resolveDir:here,contents:`export * from 'three';export class WebGLRenderer{constructor(){this.shadowMap={};this.drawn=0;this.info={render:{}};this.capabilities={getMaxAnisotropy:()=>1}}setPixelRatio(v){this.ratio=v}setSize(w,h){this.size=[w,h]}render(s,c){s.updateMatrixWorld();this.drawn++}compile(){}getContext(){return null}initTexture(){}}`}))
 }}
 await build({entryPoints:[here+'main.js'],bundle:true,format:'esm',platform:'neutral',mainFields:['module','main'],outfile:file,plugins:[quiet],logLevel:'error'})
 const target=(o={})=>{const l=new Map();return Object.assign(o,{addEventListener(k,f){(l.get(k)||l.set(k,[]).get(k)).push(f)},removeEventListener(){},fire(k,e={}){for(const f of l.get(k)||[])f({preventDefault(){},stopPropagation(){},...e})}})}
 const canvas=target({clientWidth:w,clientHeight:h,getBoundingClientRect:()=>({left:0,top:0,width:w,height:h}),setPointerCapture(){},style:{}})
 const names=['stones','broom','door'].map(to=>target({dataset:{to},attrs:{},setAttribute(k,v){this.attrs[k]=v}})),frames=[]
 const g=globalThis,win=target(g);Object.assign(g,{window:g,innerWidth:w,innerHeight:h,devicePixelRatio:1,requestAnimationFrame:f=>{frames.push(f);return frames.length},AudioContext:Ears,fetch:async u=>{const f=fileURLToPath(new URL('../../public/'+u,import.meta.url)),ok=existsSync(f);(ok?sound.files:sound.missing).push(u);return {ok,status:ok?200:404,arrayBuffer:async()=>new ArrayBuffer(8)}}})
 g.document=target({querySelector:()=>canvas,querySelectorAll:()=>names,createElement:()=>{const c=target({style:{},width:1,height:1,getContext:()=>pen(c)});return c},hidden:false,body:{append(){}}})
 await import(pathToFileURL(file).href);rmSync(file,{force:true})
 let now=performance.now();const run=(s=1/60)=>{for(let t=0;t<s-1e-6;t+=1/60){now+=1000/60;clock+=1/60;for(const f of frames.splice(0))f(now)}}
 return {canvas,names,win,run,toys:g.toys,pointer(k,x,y,o={}){canvas.fire(k,{pointerId:1,pointerType:'mouse',button:0,clientX:x,clientY:y,...o})}}
}
