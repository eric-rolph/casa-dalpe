import * as T from 'three'
import {shaftHand} from './toolHands.js'

// Three tarred strands per turn with fine fibres following the lay.
// One seamless repeat covers a 72 mm pitch, irrespective of line length.
let lay
export function hempLay(){
 if(lay)return lay
 const n=256,texels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=2*Math.PI*(x-y)/n
   const strand=Math.pow(.5+.5*Math.cos(3*a),.39)
   const fluff=9*Math.sin(43*a+Math.sin(4*Math.PI*y/n))+5*Math.sin(96*a)
   const v=119+121*strand+fluff
   texels.set([v,v,v,255],4*(x+n*y))
 }
 lay=new T.DataTexture(texels,n,n)
 lay.wrapS=lay.wrapT=T.RepeatWrapping
 lay.minFilter=T.LinearMipMapLinearFilter
 lay.magFilter=T.LinearFilter
 lay.generateMipmaps=true
 lay.needsUpdate=true
 return lay
}

// Removable basket hitches under the two ends of the 149 × 187 mm tie.
// A short hardwood toggle stitched into the near sling guides the lift.
export function tieSlings(r,site,tie,x,z,side){
 const sling=r.group([x,3.479,0],tie)
 sling.name='Pair of basket hitches'
 const map=hempLay()
 const rope=r.mat(0xdaba8b,{map,bumpMap:map,bumpScale:.0036,roughness:.98}),hemp=r.mat(0x99733e),iron=r.metal(0x564940)
 function hawser(a,b,ra,rb,parent){
   const o=r.rod(rope,a,b,ra,rb,parent,16)
   const uv=o.geometry.attributes.uv
   const pitch=o.geometry.parameters.height/.072
   for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*pitch)
   return o
 }
 const runs=[]
 for(const at of [-1.398,1.398]){
   const band=r.group([0,0,at],sling)
   for(const d of [-.015,.015]){
     hawser([-.088,-.1075,d],[.088,-.1075,d],.014,.014,band)
     for(const k of [-1,1]){
       hawser([k*.088,-.1075,d],[k*.088,.105,d],.014,.014,band)
       hawser([k*.088,.105,d],[0,.224,d],.014,.014,band)
       for(let i=0;i<5;i++)r.rod(hemp,[k*.088,-.092+i*.009,d],[k*.088,-.087+i*.009,d],.015,.015,band)
     }
   }
   r.rod(iron,[0,.223,-.052],[0,.223,.052],.033,.033,band)
   const head=r.group([x,4.221,at],site)
   r.box(iron,[0,.069,0],[.149,.118,.113],.011,head)
   r.rod(hemp,[0,0,-.055],[0,0,.055],.065,.065,head)
   r.rod(iron,[0,0,-.062],[0,0,.062],.019,.019,head)
   runs.push({head,line:hawser([0,0,0],[0,1,0],.013,.013,head)})
 }
 const y=-.178,at=z*1.398
 const stick=r.wood(0xa66836)
 r.rod(stick,[-.164,y,at],[.164,y,at],.026,.026,sling,18)
 for(const d of [-1,1])hawser([d*.086,-.102,at],[d*.086,y,at],.016,.016,sling)
 const hand=r.group([side*.012,y,at],sling)
 shaftHand(r,hand,[0,0,0],[1,0,0],.052,-side*z,'Haul strap')
 const show=visible=>{
   sling.visible=visible
   for(const {head} of runs)head.visible=visible
 }
 show(false)
 return {hand,show,move(){
  const length=4.221-(3.479+.223+tie.position.y)
  for(const {line} of runs){
   line.position.y=-length/2
   line.scale.y=length
  }
 }}
}
