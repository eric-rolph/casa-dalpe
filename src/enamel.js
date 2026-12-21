import * as T from 'three'
import {groundSteel} from './toolMetal.js'

// Chips in the enamel expose a dark first firing and a fine warm line
// where iron touches water. Wrap around the axis without a painted seam.
let map
export function campEnamel(r){
 if(!map){
  const width=768,height=240,bytes=new Uint8Array(width*height*4)
  let seed=719
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const {sin,cos,PI}=Math
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const u=i/width*2*PI,v=j/height,edge=Math.min(v,1-v)
    const stain=sin(3*u+v*7)*.047+.059*cos(7*u+v*4)+sin(29*u+sin(41*v))*.019
    const patina=(1+stain)*(.91+.15*rand())*(.69+.31*Math.min(1,edge*14))
    const wash=rand()<.002?.56:1
    const k=4*(i+j*width)
    for(const [c,n] of [98,138,137].entries())bytes[k+c]=Math.round(n*patina*wash)
    bytes[k+3]=255
  }
  for(let i=0;i<121;i++){
   const u=rand()*width,h=i%3?3+rand()**3*22:rand()*height
   const v=i%2?height-h:h,rx=1+rand()**3*12,ry=1+rand()**4*6
   for(let y=Math.max(0,Math.floor(v-ry));y<Math.min(height,v+ry);y++){
    for(let x=Math.floor(u-rx);x<u+rx;x++){
     const d=((x-u)/rx)**2+((y-v)/ry)**2+.28*rand()
     if(d>1)continue
     const k=4*((x+width)%width+y*width)
     bytes.set(d<.45?[46,51,49]:d<.83?[122,81,56]:[162,173,157],k)
    }
   }
  }
  map=new T.DataTexture(bytes,width,height)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping;map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.anisotropy=8;map.needsUpdate=true
 }
 return r.mat(0xffffff,{map,bumpMap:map,bumpScale:.00062,metalness:.17,roughness:.32})
}

const clamp=t=>Math.max(0,Math.min(1,t))
let endMap,gripMap
function surface(name,paint){
 const n=192,bytes=new Uint8Array(n*n*4)
 let seed=314
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 for(let j=0;j<n;j++){
   const row=rand()
   for(let i=0;i<n;i++){
     const color=paint((i+.5)/n,(j+.5)/n,rand(),row)
     const k=4*(i+j*n)
     for(let c=0;c<3;c++)bytes[k+c]=Math.round(255*clamp(color[c]/255))
     bytes[k+3]=255
   }
 }
 const tex=new T.DataTexture(bytes,n,n)
 tex.name=name
 tex.colorSpace=T.SRGBColorSpace
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.needsUpdate=true
 return tex
}

export function chiselIron(r,tool,metal){
 const {abs}=Math
 groundSteel(metal)
 // Grind the two long edges and the cutting edge into the same blank.
 // The cutting edge stays on the tool origin throughout the stroke.
 const g=new T.BoxGeometry(.081,.018,.156,3,1,2)
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   const a=abs(x)>.025?.0405:.0345
   const depth=z<-.01?0:z>.01?.156:.022
   const thickness=(a>.04?.55:1)*(depth===0?.085:1)
   const across=Math.sign(x)*a
   p.setXYZ(i,across,p.getY(i)*thickness,depth)
   uv.setXY(i,depth/.156,.5+across/.081)
 }
 const flat=g.toNonIndexed()
 flat.computeVertexNormals()
 g.dispose()
 r.mesh(flat,metal,[0,0,0],tool)
}

export function malletHead(r,tool,oak,face,brass){
 const {sin,cos,abs,hypot,exp}=Math
 endMap??=surface('Boxwood end grain and compressed fibres',(u,v,noise)=>{
   const x=u-.5,y=v-.5
   const radius=hypot(x+.21,y-.12)+.009*sin(27*x+10*y)+.004*sin(y*38)
   const rings=Math.pow(.5+.5*cos(154*radius+sin(radius*31)*2),5)
   const wear=exp(-14*(x*x+1.2*y*y))
   const check=abs(y-.31+.28*x+noise*.007)<.005&&x>.14?68:0
   let light=36*noise+32*wear-37*rings*(1-.65*wear)-check
   // Short, overlapping compression marks around the striking centre.
   for(let k=1;k<=11;k++){
     const a=x+.25*sin(k*7),b=y+.23*cos(k*17)+a*sin(k)*.63
     const d=a*a*370+b*b*3600
     if(d<1.55)light+=d<1?-45:22
   }
   return [157+light,93+light*.88,50+light*.61]
 })
 gripMap??=surface('Hand polished ash',(u,v,noise)=>{
   const a=2*Math.PI*u
   const wave=sin(a*4+v*3)+.6*cos(3*a-v*8)
   const stripe=sin(18*a+wave)+.38*sin(93*a+wave*3)
   const groove=abs(v-.094)<.007||abs(v-.924)<.009||abs(v-.951)<.006
   const light=wave*9+stripe*10+noise*17+27*sin(v*Math.PI)-(groove?58:0)
   return [158+light,91+.86*light,41+.57*light]
 })
 const cap=r.mat(0xffffff,{map:endMap,bumpMap:endMap,bumpScale:.00085,roughness:.58})
 const grip=r.mat(0xffffff,{map:gripMap,bumpMap:gripMap,bumpScale:.00032,roughness:.31})
 r.box(oak,[0,0,.088],[.103,.11,.151],.012,tool)
 for(const z of [.01,.17]){
   const {position:p,uv}=r.box(cap,[0,0,z],[.102,.108,.02],.006,tool).geometry.attributes
   for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/.102,.5+(z<.1?-1:1)*p.getY(i)/.108)
 }
 brass.roughness=.32
 for(const z of [.032,.144])r.box(brass,[0,0,z],[.106,.113,.012],.003,tool)
 r.rod(face,[-.062,0,.09],[.395,-.089,.121],.019,.027,tool,20)
 r.rod(grip,[.177,-.046,.106],[.384,-.087,.12],.031,.033,tool,24)
 r.rod(brass,[.178,-.046,.106],[.199,-.051,.108],.033,.033,tool,20)
}
