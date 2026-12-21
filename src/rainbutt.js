import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI}=Math,tau=2*PI
const V=(...a)=>new T.Vector3(...a)
const iron=0x424441,edge=0x7f8073,brass=0xca904a,copper=0xa45d3b,bronze=0x7e4725,red=0xb5341a
const height=n=>.36+.76*n/3
const radius=y=>.35+.051*sin(PI*(y-.3)/.88)

// The gauge and the open surface use the same waterline. The front faces
// the path (-Z), leaving the back of the cask free for the feed pipe.
export function rainbutt(game,s){
 const root=new T.Group()
 root.name='Orto · larch water butt'
 root.position.set(-9.5,0,9.32)
 game.scene.add(root)
 let seed=21943
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function mesh(name,g,m){
   const o=new T.Mesh(g,m)
   root.add(o);o.name=name
   return o
 }
 let parts=[]
 function put(g,c,p=[0,0,0]){
   g.translate(...p)
   if(!g.attributes.color){
     const a=[],col=new T.Color(c)
     for(let i=0;i<g.attributes.position.count;i++){
       const k=.94+.11*rand()
       a.push(col.r*k,col.g*k,col.b*k)
     }
     g.setAttribute('color',new T.Float32BufferAttribute(a,3))
   }
   parts.push(g.index?g.toNonIndexed():g)
 }
 function bake(name,opts={}){
   const obj=mesh(name,mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,...opts}))
   obj.castShadow=obj.receiveShadow=true
   parts=[]
   return obj
 }
 function rod(c,a,b,r,R=r,n=14){
   const u=V(...a),v=V(...b),d=v.clone().sub(u)
   const g=new T.CylinderGeometry(R,r,d.length(),n)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
   put(g,c,u.lerp(v,.5).toArray())
 }
 function bend(c,path,r){
   put(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>V(...p))),28,r,14),c)
 }
 function ring(c,p,r,w){
   put(new T.TorusGeometry(r,w,7,48).rotateX(PI/2),c,p)
 }
 const lathe=(profile,n=72,a=0,span=tau)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n,a,span)
 // Broad feet bedded in the turf. Two straight bearers carry the chime.
 for(const side of [-1,1]){
   for(const end of [-1,1]){
     put(new RoundedBoxGeometry(.224,.133,.257,2,.027),0x5c5951,[side*.191,.063,end*.178])
     put(new RoundedBoxGeometry(.207,.087,.239,2,.019),0x796e5c,[side*.191,.173,end*.178])
   }
   put(new RoundedBoxGeometry(.148,.084,.632,1,.008),0x774326,[side*.191,.258,0])
   rod(0x39251d,[side*.191,.259,-.316],[side*.191,.259,-.32],.013)
 }
 rod(0x53301e,[0,.313,0],[0,.351,0],.338,.331,64)
 bake('Stone piers and oak runners')
 // Give each stave its own end grain and a small chamfer to catch the light.
 const n=24,step=tau/n
 const profile=[]
 for(let j=0;j<=14;j++){
   const y=.306+j*.868/14
   profile.push([radius(y),y])
 }
 profile.push([.344,1.18],[.32,1.18],[.313,1.174])
 for(let j=13;j>=0;j--){
   const y=.306+j*.868/14
   profile.push([radius(y)-.038,y])
 }
 profile.push([.319,.3],[.344,.3],[radius(.306),.306])
 for(let i=0;i<n;i++){
   const g=lathe(profile,10,(i-.5)*step,step)
   const {position:p,uv}=g.attributes,a=[]
   const wood=new T.Color([0xb47842,0xb3753a,0xa96631,0xbe8147,0xa46031][i%5])
   const rise=rand()*.005,offset=rand()
   for(let j=0;j<p.count;j++){
     const u=uv.getX(j),k=j%profile.length,y=p.getY(j)
     const seam=u<.01||u>.99
     if(seam&&k<=14){p.setX(j,p.getX(j)*.99);p.setZ(j,p.getZ(j)*.99)}
     p.setY(j,y+rise*T.MathUtils.smoothstep(y,1.12,1.17))
     const trim=k>=15&&k<=16
     let l=seam?.36:trim?1.42:k>16?.29+.29*y:.91+.12*rand()
     l*=.64+.36*T.MathUtils.smoothstep(y,.3,.53)
     a.push(wood.r*l,wood.g*l,wood.b*l)
     uv.setXY(j,u+offset,y-.28)
   }
   g.computeVertexNormals()
   g.setAttribute('color',new T.Float32BufferAttribute(a,3))
   put(g)
 }
 const grain=new Uint8Array(128*256*4)
 for(let y=0;y<256;y++)for(let x=0;x<128;x++){
   const t=x+.9*sin(y*.044+x*.19)+1.8*sin(y*.019+x*.08)
   const b=206+26*rand()+11*cos(t*.65)+10*sin(1.9*t)-57*Math.pow(.5+.5*cos(t*.39),8)
   grain.set([b,b,b,255],4*(128*y+x))
 }
 const map=new T.DataTexture(grain,128,256)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 const shell=bake('Twenty-four larch staves',{map,bumpMap:map,bumpScale:.0017})
 for(const y of [.376,.566,.942,1.112]){
   const b=y-.026,t=y+.026
   put(lathe([[radius(b)-.003,b],[radius(b)+.008,b],[radius(t)+.008,t],[radius(t)-.003,t]]),iron)
   for(const h of [b+.002,t-.002])ring(edge,[0,h,0],radius(h)+.008,.0018)
   for(let j=0;j<12;j++){
     const theta=tau*j/12+.12
     const at=r=>[r*sin(theta),y,r*cos(theta)]
     rod(edge,at(radius(y)+.006),at(radius(y)+.013),.011,.0085,8)
   }
 }
 // A copper gooseneck from the buried gutter line, held by two pipe clips.
 bend(copper,[[0,-.025,.462],[0,.96,.462],[0,1.283,.462],[0,1.381,.421],[0,1.4,.288],[0,1.389,.147],[0,1.32,.094]],.031)
 for(const y of [.376,1.112]){
   rod(iron,[0,y,.36],[0,y,.466],.025)
   rod(bronze,[0,y-.027,.462],[0,y+.027,.462],.037)
   ring(brass,[0,y+.023,.462],.037,.003)
 }
 rod(brass,[0,1.29,.094],[0,1.326,.094],.038)
 rod(0x301d18,[0,1.288,.094],[0,1.29,.094],.026)
 // The glass is held forward of the ironwork, its marks at one, two and three cans.
 const gx=-.206,gz=-.383
 for(const y of [.354,1.149]){
   rod(bronze,[gx*.75,y,gz*.75],[gx,y,gz],.019)
   rod(brass,[gx,y-.022,gz],[gx,y+.022,gz],.031)
 }
 for(let i=1;i<=3;i++){
   ring(brass,[gx,height(i),gz],.024,.0034)
   for(let j=0;j<i;j++)rod(brass,[gx-.019,height(i)-j*.017,gz],[gx-.065,height(i)-j*.017,gz+.023],.0046)
 }
 // Union nut, bent nozzle, packed spindle and red cast handwheel.
 const z=-.475
 rod(bronze,[0,.603,-.377],[0,.603,-.418],.056)
 rod(brass,[0,.603,-.411],[0,.603,-.437],.047,.047,6)
 bend(brass,[[0,.603,-.432],[0,.603,z],[0,.599,-.549],[0,.569,-.574],[0,.51,-.575]],.027)
 rod(bronze,[0,.49,-.575],[0,.52,-.575],.032)
 ring(brass,[0,.499,-.575],.032,.0035)
 rod(0x221917,[0,.489,-.575],[0,.49,-.575],.023)
 rod(bronze,[0,.571,z],[0,.642,z],.037)
 rod(brass,[0,.635,z],[0,.663,z],.04,.04,6)
 rod(brass,[0,.66,z],[0,.724,z],.014)
 bake('Iron hoops, fill pipe, draw tap and level marks',{metalness:.32,roughness:.37})
 ring(red,[0,0,0],.06,.01)
 for(let i=0;i<4;i++)rod(red,[0,0,0],[.06*sin(i*PI/2),0,.06*cos(i*PI/2)],.008)
 rod(red,[0,-.012,0],[0,.011,0],.023)
 rod(brass,[0,.011,0],[0,.022,0],.014,.014,6)
 const handle=bake('Rain barrel wheel',{metalness:.23,roughness:.42})
 handle.position.set(0,.708,z)
 const glass=mesh('Gauge glass',new T.CylinderGeometry(.023,.023,.797,20),new T.MeshStandardMaterial({color:0xcaf5ee,roughness:.14,transparent:true,opacity:.22,depthWrite:false}))
 glass.position.set(gx,.752,gz)
 const liquid=mesh('Water in gauge',new T.CylinderGeometry(.019,.019,1,16),new T.MeshStandardMaterial({color:0x509997,emissive:0x1c404c,roughness:.2}))
 const water=mesh('Collected rain',new T.CircleGeometry(1,72).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x447f7c,emissive:0x0f292b,roughness:.19,metalness:.09}))
 water.receiveShadow=true
 const glint=new T.MeshBasicMaterial({color:0xc9f3ef,transparent:true,opacity:.65,depthWrite:false})
 const rings=new T.InstancedMesh(new T.TorusGeometry(1,.024,5,48).rotateX(PI/2),glint,6)
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),glint,4)
 const mark=new T.Object3D(),fade=new T.Color()
 for(const o of [rings,drops]){o.frustumCulled=false;root.add(o)}
 // Feather the contact shadow across the turf, even on overcast days.
 const shade=new T.RingGeometry(.002,.61,40,3).rotateX(-PI/2)
 const rgba=[]
 for(let j=0;j<shade.attributes.position.count;j++){
   const {x,z}=V().fromBufferAttribute(shade.attributes.position,j)
   rgba.push(.056,.033,.024,.61*(1-T.MathUtils.smoothstep(Math.hypot(x,z),.18,.61)))
 }
 shade.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 mesh('Shadow under the cask',shade,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})).position.y=.009

 let level=-1,wet=false,flow=false
 function sync(){
   const sky=game.weather()
   wet=!!sky.rain
   flow=wet&&!!(s.build.Agutter||s.build.Bgutter)
   level=T.MathUtils.clamp(s.rainJar||0,0,3)
   shell.material.roughness=wet?.38:.8
   shell.material.color.setScalar(wet?.72:1)
   const y=height(level)
   liquid.visible=level>0;liquid.scale.y=Math.max(.001,y-.36)
   liquid.position.set(gx,.36+liquid.scale.y*.5,gz)
   water.visible=level>0||flow
   water.position.y=y;water.scale.setScalar(radius(y)-.036)
   rings.visible=drops.visible=flow
 }
 const stamp=(o,i,x,y,z,w,h)=>{
   mark.position.set(x,y,z);mark.scale.set(w,h,w);mark.updateMatrix()
   o.setMatrixAt(i,mark.matrix)
 }
 function tick(t){
   if(!flow)return
   const y=water.position.y,fall=Math.sqrt((1.288-y)/4.905)
   const spacing=.158
   for(let i=0;i<4;i++){
     const dt=(t%spacing)+spacing*i
     const r=dt<fall?.0075:0
     stamp(drops,i,0,1.288-4.905*dt*dt,.094,r,r*(1.3+dt*4))
   }
   for(let i=0;i<6;i++){
     const u=((t-fall+spacing*6)%spacing/spacing+i)/6
     const r=.009+.193*u
     stamp(rings,i,0,y+.002,.094,r,.058*(1-u))
     rings.setColorAt(i,fade.setScalar((1-u)**1.5+.13))
   }
   rings.instanceColor.needsUpdate=rings.instanceMatrix.needsUpdate=drops.instanceMatrix.needsUpdate=true
 }
 sync();tick(0)
 return {root,tick,sync,handle,position:[-9.5,.8,9.32],bounds:[-9.94,8.70,-9.06,9.84]}
}
