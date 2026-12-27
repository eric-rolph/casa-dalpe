// The slab walls: no hole larger than a hand, nothing through a window, and
// nothing standing out farther than the shutters allow.
import {build} from 'esbuild'
import assert from 'node:assert'
const out=await build({stdin:{contents:"import * as T from 'three';import {thinWalls} from './src/thin.js';globalThis.run=id=>{const root=new T.Group();const t=performance.now(),o=thinWalls(root,{id,material:new T.MeshBasicMaterial(),flue:[-2.88,-1.9,.36,4.05,6.8]});return {...o,ms:performance.now()-t}}",resolveDir:process.cwd(),loader:'js'},bundle:true,write:false,format:'iife',logLevel:'error'})
;(0,eval)(out.outputFiles[0].text)
const holes=(name,P,I,face,w,h,open,top)=>{
 const s=.01,nx=Math.round(2*w/s),ny=Math.round(h/s),g=new Uint8Array(nx*ny)
 for(let k=0;k<I.length;k+=3){
  const p=[0,1,2].map(i=>face(P[3*I[k+i]],P[3*I[k+i]+1],P[3*I[k+i]+2]));if(p.some(q=>!q))continue
  const x0=Math.min(...p.map(q=>q[0])),x1=Math.max(...p.map(q=>q[0])),y0=Math.min(...p.map(q=>q[1])),y1=Math.max(...p.map(q=>q[1]))
  for(let i=Math.max(0,Math.floor((x0+w)/s));i<=Math.min(nx-1,(x1+w)/s);i++)for(let j=Math.max(0,Math.floor(y0/s));j<=Math.min(ny-1,y1/s);j++)g[i+j*nx]=1
 }
 let gone=0,all=0,worst=0,where=null
 for(let j=0;j<ny-8;j+=4)for(let i=0;i<nx-8;i+=4){
  const x=(i+4)*s-w,y=(j+4)*s;if(y>top(x)-.05||open.some(([a,b,c,d])=>x>a-.06&&x<b+.06&&y>c-.06&&y<d+.06))continue
  all++;let n=0;for(let a=0;a<8;a++)for(let b=0;b<8;b++)n+=1-g[i+a+(j+b)*nx];if(n>worst){worst=n;where=[+x.toFixed(2),+y.toFixed(2)]}if(n>40)gone++
 }
 console.log(name,'open patches',gone,'of',all,'worst',worst,where);return gone
}
for(const id of ['A','B']){
 const o=globalThis.run(id),[wall,,room]=o.meshes;console.log(id,Math.round(o.ms)+' ms',JSON.stringify(o.stats))
 const P=wall.geometry.attributes.position.array,I=wall.geometry.index.array,J=room.geometry.index.array,gable=x=>5.4-.687*Math.abs(x),flat=()=>3.48
 const win=(c,w,s)=>[c-w/2-.17,c+w/2+.17,s,2.52]
 let bad=0
 bad+=holes(id+' front',P,I,(x,y,z)=>z>2.72&&[x,y],3.9,3.5,[[-1.06,1.06,0,2.52],win(-2.38,1.25,1),win(2.38,1.25,1)],flat)
 bad+=holes(id+' back',P,I,(x,y,z)=>z<-2.72&&[-x,y],3.9,3.5,[win(0,1.3,1.25)],flat)
 bad+=holes(id+' west',P,I,(x,y,z)=>x<-3.92&&[z,y],2.7,5.4,[[-.56,.56,3.44,4.83]],gable)
 bad+=holes(id+' east',P,I,(x,y,z)=>x>3.92&&[-z,y],2.7,5.4,[win(0,1.26,1),[-.56,.56,3.44,4.83]],gable)
 bad+=holes(id+' room north',P,J,(x,y,z)=>z<-2.32&&z>-2.45&&[x,y],3.4,3.5,[[-9,9,-1,.1],win(0,1.3,1.25)],flat)
 bad+=holes(id+' room west',P,J,(x,y,z)=>x<-3.52&&[z,y],2.2,5.3,[[-9,9,-1,.1],[-.56,.56,3.44,4.83]],gable)
 if(process.argv[2])continue
 assert(bad<6,'holes in the wall')
 for(let i=0;i<P.length;i+=3)assert(Math.abs(P[i])<4.056&&Math.abs(P[i+2])<2.856,'a slab stands out too far')
}
