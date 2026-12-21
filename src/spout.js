import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Keep a clean strip for the enamel and pewter parts in the same draw.
let copperMap
function weatheredCopper(){
 if(copperMap)return copperMap
 const w=256,h=128,data=new Uint8Array(w*h*4).fill(255)
 const {sin,cos,hypot,min,max,abs}=Math
 let seed=82
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 for(let j=0;j<100;j++){
   const row=rand()
   for(let i=0;i<w;i++){
     const x=(i+.5)/w*.23-.006,y=(j+.5)/100
     const fleck=rand(),cloud=cos(115*x+6*y)+sin(245*x+4*sin(8*y))
     const edges=min(y,1-y)
     const rivet=hypot(min(abs(x-.024),abs(x-.153)),(y-.51)*.049)
     const crust=max(0,min(1,max(.95-edges*6,1.44-rivet*88)+.29*cloud+.69*fleck))
     const streak=9*row+fleck*26+cloud*8+23*cos(y*9+13*x)
     const buff=edges<.035?32:0
     const base=[187+streak+buff,116+.88*streak+buff,76+.72*streak+buff]
     const k=4*(i+j*w)
     for(let c=0;c<3;c++)data[k+c]=min(255,base[c]*(1-crust)+([82,136,123][c]+fleck*38)*crust)
   }
 }
 copperMap=new T.DataTexture(data,w,h)
 copperMap.colorSpace=T.SRGBColorSpace
 copperMap.name='Weathered copper folds'
 copperMap.generateMipmaps=true
 copperMap.minFilter=T.LinearMipmapLinearFilter;copperMap.magFilter=T.LinearFilter
 copperMap.anisotropy=4;copperMap.needsUpdate=true
 return copperMap
}

// Use the very same shoe during fitting, during the test, and on the
// workshop. Each branch is one draw, including the enamel pull and rivets.
export function rainShoe(parent,side){
 const parts=[],copper=0xb87552,pewter=0x99a9a3,enamel=side<0?0x27728b:0x518037
 function add(g,paint,at){
   if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat}
   g.translate(...at)
   const {position:attr,uv}=g.attributes,c=new T.Color(paint===copper?0xffffff:paint)
   const color=new T.BufferAttribute(new Float32Array(attr.count*3),3)
   for(let i=0;i<attr.count;i++){
     const u=attr.getX(i),y=attr.getY(i)
     if(paint===copper){
       const t=at[2]===0?.5+attr.getZ(i)/.091:.5+(y-at[1])/(at[1]>.04?.03:.049)
       uv.setXY(i,(side*u+.006)/.23,(1+t*98)/128)
     }else uv.setXY(i,.5,.91)
     const stain=.87+.081*Math.sin(u*158+6*Math.cos(y*47))+.044*Math.cos(u*310+y*124)
     color.setXYZ(i,c.r*stain,c.g*stain,c.b*stain)
   }
   g.setAttribute('color',color)
   parts.push(g)
 }
 function pipe(col,a,b,ra,rb=ra){
   const u=new T.Vector3(...a),v=new T.Vector3(...b)
   const g=new T.CylinderGeometry(rb,ra,u.distanceTo(v),12)
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize())
   add(g.applyQuaternion(q),col,u.lerp(v,.5))
 }
 const board=(x,y,z,w,h,d)=>add(new RoundedBoxGeometry(w,h,d,1,.003),copper,[side*x,y,z])
 board(.107,0,0,.221,.012,.091)
 for(const z of [-.05,.05]){
   board(.107,.017,z,.223,.049,.009)
   pipe(pewter,[-.003*side,.042,z],[.22*side,.042,z],.0045)
   for(const u of [.024,.153])pipe(pewter,[u*side,.018,z*.995],[u*side,.018,z*1.135],.006,.005)
   // Upturned cheeks under the stave at the outlet.
   board(.023,.052,z,.024,.03,.009)
 }
 pipe(pewter,[.19*side,.07,.073],[.19*side,.083,.073],.011,.008)
 pipe(enamel,[side*.19,.024,.045],[side*.19,.065,.073],.018,.025)
 add(new T.SphereGeometry(1,20,10).scale(.033,.018,.033),enamel,[side*.19,.062,.073])
 const runner=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,map:weatheredCopper(),roughness:.38,metalness:.32}))
 for(const g of parts)g.dispose()
 runner.rotation.z=-side*.24
 runner.castShadow=runner.receiveShadow=true
 runner.name=side<0?'Barrel spout':'Garden spout'
 parent.add(runner)
 return runner
}

export function workshopSpout(root,state){
 const mount=new T.Group()
 root.add(mount)
 mount.name='Fitted rain shoe'
 const barrel=rainShoe(mount,-1),garden=rainShoe(mount,1)
 return (built,progress)=>{
   const count=Math.round((progress||0)*8)
   mount.visible=!!(built&&count&&state?.runoff)
   barrel.visible=state?.runoff==='barrel'
   garden.visible=state?.runoff==='garden'
   // Move the clip to the downstream end of the completed length.
   const x=-4.49+1.1225*(count-1)+1.123*.5
   mount.position.set(x+.596,3.295-.012*x-.153,3.603)
 }
}
