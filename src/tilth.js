import * as T from 'three'
import {dressGarden,paintGarden} from './new-texture.js'

// The bed has one continuous skin. Seed holes, mounds and a harrowed
// row are all in the same coordinates as the tines, roots and falling water.
export function tilth(root,row){
 const W=156,D=78,geo=new T.PlaneGeometry(1.534,.74,W,D).rotateX(-Math.PI/2)
 const {position:p}=geo.attributes,n=p.count
 const tint=new T.BufferAttribute(new Float32Array(n*3),3)
 const fine=new Float32Array(n)
 const dry=new T.Color(0x805439),dark=new T.Color(0x352218),color=new T.Color()
 const {sin,cos,hypot,exp}=Math,{smoothstep:smooth}=T.MathUtils
 let seed=270621
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<n;i++){
   const x=p.getX(i),z=p.getZ(i)
   fine[i]=.004*cos(35*x+42*z)+.003*cos(97*z-89*x)+.002*sin(397*x+104*z)+.014*(rand()-.47)
 }
 paintGarden(geo,0x563d2a,[0,0,0],1)
 geo.setAttribute('color',tint)
 const mat=new T.MeshStandardMaterial({roughness:.97,vertexColors:true})
 // A separate movable snow layer is drawn over the bed until it is cleared.
 mat.userData.tilled=true
 dressGarden(mat)
 const field=new T.Mesh(geo,mat)
 field.receiveShadow=field.castShadow=true;root.add(field)
 const holes=[0,0,0]
 let line=0
 const clods=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),mat,630)
 clods.geometry.setAttribute('finish',new T.BufferAttribute(new Float32Array(clods.geometry.attributes.position.count*3),3))
 clods.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(clods.geometry.attributes.position.count*3).fill(1),3))
 const t=new T.Object3D(),specks=[]
 for(let i=0;i<clods.count;i++){
   const x=1.48*(rand()-.5),z=.68*(rand()-.5),j=Math.round((x+.43)/.43)
   const r=.004+.018*rand()**2
   const index=Math.round((x/1.534+.5)*W)+(W+1)*Math.round((z/.74+.5)*D)
   specks.push({x,z,r,j,index,a:rand()*Math.PI})
 }
 clods.receiveShadow=true;clods.castShadow=true;clods.frustumCulled=false;root.add(clods)
 const stain=[0,0,0]
 function shape(){
   for(let i=0;i<n;i++){
     const x=p.getX(i),z=p.getZ(i),f=fine[i],j=Math.max(0,Math.min(2,Math.round((x+.43)/.43)))
     const d=hypot(x-row[j],z+.084)+.48*f
     const along=1-smooth(x,-.72+line*1.32,-.59+line*1.32)
     const rowMark=along*(1-smooth(Math.abs(x),.61,.68))*(1-smooth(Math.abs(z+.084),.015,.125))
     const scuff=rowMark*(-.017+.004*cos(202*(z+.084)))
     const hole=holes[j]*(1-smooth(d,.028,.085))
     const mound=(.012+.023*holes[j])*exp(-((d-.09)**2)/.0016)
     p.setY(i,.381+f+scuff+mound-hole*.067)
   }
   p.needsUpdate=true;geo.computeVertexNormals()
   paint()
 }
 function paint(){
   for(let i=0;i<n;i++){
     const x=p.getX(i),z=p.getZ(i),f=fine[i],j=Math.max(0,Math.min(2,Math.round((x+.43)/.43)))
     const d=hypot(x-row[j],z+.084)
     const wet=stain[j],edge=.226*Math.sqrt(wet)
     const a=(1-smooth(d+f*1.7+.013*sin(43*x+42*z),edge-.061,edge+.026))*Math.min(wet*5,1)
     const inside=holes[j]*(1-smooth(d,.056,.089))
     const shade=1-.69*inside-.24*(1-smooth(d,.08,.17))+.14*sin(i*473.6)+f*12
     color.copy(dry).lerp(dark,.88*a).multiplyScalar(shade)
     tint.setXYZ(i,color.r,color.g,color.b)
   }
   tint.needsUpdate=true
   specks.forEach(({x,z,r,j,index,a},i)=>{
     t.scale.set(r,.62*r,r*.79)
     t.rotation.set(a,a*2,a*3)
     t.position.set(x,p.getY(index)-.001,z)
     t.updateMatrix();clods.setMatrixAt(i,t.matrix)
     color.fromBufferAttribute(tint,index).multiplyScalar(.65+.77*(i%19)/19)
     if(i%11===0)color.lerp(new T.Color(0xbea472),.4)
     clods.setColorAt(i,color)
   })
   clods.instanceColor.needsUpdate=true;clods.instanceMatrix.needsUpdate=true
 }
 function set(furrow,hollows,damp){
   line=furrow
   for(let i=0;i<3;i++){holes[i]=hollows[i];stain[i]=damp[i]}
   shape()
 }
 shape()
 return {set,till(t){line=t;shape()},pull(j,amount){holes[j]=amount;shape()},
  wet(values){stain.splice(0,3,...values);paint()}}
}
