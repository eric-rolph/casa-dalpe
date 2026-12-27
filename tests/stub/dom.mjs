// As much of a browser as the files ask for while they load and build their
// geometry. Every element is a silent one, and a canvas keeps no picture.
const nothing=()=>{}
const pen=canvas=>new Proxy({canvas},{
 get(o,k){
  if(k in o)return o[k]
  if(k==='getImageData'||k==='createImageData')return (a,b,c,d)=>{const w=c??a?.width??a,h=d??a?.height??b;return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}}
  if(k==='measureText')return s=>({width:8*String(s).length})
  if(/^create.*Gradient$/.test(k))return ()=>({addColorStop:nothing})
  if(k==='createPattern')return ()=>({setTransform:nothing})
  return nothing
 },
 set(o,k,v){o[k]=v;return true}
})
export function element(tag='div'){
 const o={tagName:tag.toUpperCase(),style:{setProperty:nothing,removeProperty:nothing},dataset:{},children:[],hidden:false,width:300,height:150,textContent:'',innerHTML:'',
  classList:{add:nothing,remove:nothing,toggle:nothing,contains:()=>false},
  append(...a){o.children.push(...a)},prepend(...a){o.children.unshift(...a)},appendChild(a){o.children.push(a);return a},insertAdjacentHTML:nothing,replaceChildren(...a){o.children=a},
  remove:nothing,setAttribute:nothing,removeAttribute:nothing,getAttribute:()=>null,addEventListener:nothing,removeEventListener:nothing,
  querySelector:()=>element(),querySelectorAll:()=>[],closest:()=>null,focus:nothing,click:nothing,setPointerCapture:nothing,releasePointerCapture:nothing,
  getBoundingClientRect:()=>({left:0,top:0,width:1280,height:800,right:1280,bottom:800}),getContext:()=>o.pen??=pen(o),toDataURL:()=>'data:,'}
 return o
}
const kept=new Map(),known=new Map()
const storage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,String(v)),removeItem:k=>kept.delete(k),clear:()=>kept.clear()}
export function dom(){
 if(globalThis.document)return
 const page={hidden:false,documentElement:element('html'),head:element('head'),body:element('body'),createElement:element,createElementNS:(_,t)=>element(t),
  getElementById:id=>{if(!known.has(id))known.set(id,element());return known.get(id)},querySelector:()=>element(),querySelectorAll:()=>[],addEventListener:nothing,removeEventListener:nothing}
 const put=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})
 put('window',globalThis);put('document',page);put('localStorage',storage);put('innerWidth',1280);put('innerHeight',800);put('devicePixelRatio',1)
 put('addEventListener',nothing);put('removeEventListener',nothing);put('requestAnimationFrame',()=>0);put('cancelAnimationFrame',nothing)
 put('matchMedia',()=>({matches:false,addEventListener:nothing}));put('location',{search:'',href:'',reload:nothing})
 put('Image',class{set src(_){}});put('Path2D',class{constructor(){return new Proxy(this,{get:()=>nothing})}})
}
