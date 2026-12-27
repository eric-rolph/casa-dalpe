// three, with a renderer that draws nothing and pictures that never arrive.
// Everything that has a number can be built with it, and nothing can be seen.
export * from 'three'
import * as T from 'three'
import {element} from './dom.mjs'
export class WebGLRenderer{
 constructor({canvas}={}){
  this.domElement=canvas||element('canvas');this.shadowMap={enabled:false,autoUpdate:true,needsUpdate:false,type:0}
  this.info={autoReset:true,render:{frame:0,calls:0,triangles:0},memory:{},reset(){}};this.capabilities={isWebGL2:true,maxTextures:16,getMaxAnisotropy:()=>1};this.autoClear=true;this.xr={}
 }
 // Numbers for names in capitals, silence for the rest.
 getContext(){return new Proxy({},{get:(_,k)=>/^[A-Z_0-9]+$/.test(String(k))?1:()=>null})}
 getSize(v){return v.set(1280,800)}getDrawingBufferSize(v){return v.set(1280,800)}getViewport(v){return v}getPixelRatio(){return 1}
 getRenderTarget(){return null}getClearColor(c){return c}getClearAlpha(){return 1}compileAsync(){return Promise.resolve()}
 render(){this.info.render.frame++}
}
for(const k of ['setSize','setPixelRatio','setRenderTarget','setClearColor','setClearAlpha','setViewport','setScissor','setScissorTest','compile','clear','clearDepth',
 'readRenderTargetPixels','initTexture','copyTextureToTexture','dispose'])WebGLRenderer.prototype[k]=()=>{}
T.TextureLoader.prototype.load=()=>new T.Texture()
// Copies of pictures are made by way of JSON, which complains without one.
const say=console.warn
console.warn=(...a)=>{if(!/serialize Texture|deprecated parameters/.test(String(a[0])))say(...a)}
