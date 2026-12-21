import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {texture} from './houses.js'

const {PI,sin,cos}=Math,turn=PI*2
const V=(...a)=>new T.Vector3(...a)
const color=hex=>new T.Color(hex)

// The printed and glazed bands share one texture. The centre of each band
// faces the cook. Small irregular flecks sit underneath the final glaze.
function spiceAtlas(random){
 const c=document.createElement('canvas')
 c.width=1536;c.height=256*6
 const q=c.getContext('2d')
 const names=['LAVANDA','SALVIA','TIMO','GINEPRO','ORIGANO','MENTA']
 for(let j=0;j<6;j++){
   q.save();q.translate(0,j*256)
   const tint=['#754975','#33655a','#b57630','#384869','#8a4939','#367769'][j]
   q.fillStyle='#fff1d5';q.fillRect(0,0,1536,256)
   q.fillStyle=tint
   q.fillRect(0,9,1536,30);q.fillRect(0,219,1536,29)
   for(const y of [42,211]){
     q.fillRect(0,y,1536,4)
     for(let i=0;i<36;i++){
       q.save();q.translate(i*1536/36,y===42?57:200)
       q.rotate(PI/4);q.fillRect(-6,-6,12,12);q.restore()
     }
   }
   q.font='bold 61px Georgia';q.textAlign='center'
   q.fillText(names[j],768,149)
   for(let i=0;i<1600;i++){
     q.fillStyle=i%2?'#fff6df44':'#65361920'
     q.fillRect(random()*1536,random()*256,1+random()*3,1+random()*3)
   }
   q.restore()
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}

export function herbRail(game,s){
 const outside=new T.Group(),herbs=new T.Group(),shelf=new T.Group()
 outside.name='Larch herb rail';herbs.name='Mountain herbs';shelf.name='Painted spice cupboard'
 outside.position.set(2.054,0,2.02);game.scene.add(outside);outside.add(herbs)
 shelf.position.set(-1.66,0,-2.285)
 game.scene.getObjectByName('Baita A').add(shelf)
 game.block(1.107,1.88,3.001,2.154,null,outside)
 let seed=6284
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const std=opts=>new T.MeshStandardMaterial({vertexColors:true,...opts})
 const wood=std({map:texture('larch'),normalMap:texture('larch-n'),normalScale:new T.Vector2(.58,.58)})
 const matte=std({roughness:.86}),metal=std({roughness:.38,metalness:.42})
 const herbsMat=std({roughness:.81,side:T.DoubleSide})
 // As moisture leaves the cuttings, the tips lose chroma and turn to straw.
 const maturity={value:0}
 herbsMat.onBeforeCompile=shader=>{
   shader.uniforms.dryAge=maturity
   shader.fragmentShader='uniform float dryAge;\n'+shader.fragmentShader.replace(
     '#include <color_fragment>',
     `#include <color_fragment>
      float luma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      diffuseColor.rgb=mix(diffuseColor.rgb,luma*vec3(1.12,.91,.68),dryAge*.29);`
   )
 }
 const glaze=std({roughness:.26,emissive:0x180e04})
 let atlas,ready=false
 const oak=0xcd8751,pine=0xe6b877,umber=0x91512c,bronze=0xb46d37,gold=0xe2ab55,iron=0x493b2b,flax=0xe9ce90
 const cuts=new Map()
 // Bake position and colour once into a handful of buffers. The minute
 // parts of a flower never become separate draws or animate individually.
 function put(geometry,material,tint,p=[0,0,0]){
   const g=geometry.index?geometry.toNonIndexed():geometry
   if(g!==geometry)geometry.dispose()
   g.translate(...p)
   const colors=new Float32Array(g.attributes.position.count*3)
   const col=color(tint)
   for(let i=0;i<colors.length;i+=3)col.toArray(colors,i)
   g.setAttribute('color',new T.BufferAttribute(colors,3))
   if(material!==atlas&&material!==wood)g.deleteAttribute('uv')
   if(!cuts.has(material))cuts.set(material,[])
   cuts.get(material).push(g)
 }
 function flush(group){
   for(const [mat,parts] of cuts){
     const m=new T.Mesh(mergeGeometries(parts),mat)
     m.castShadow=m.receiveShadow=true
     group.add(m)
     for(const g of parts)g.dispose()
   }
   cuts.clear()
 }
 function board(x,y,z,w,h,d,c=oak){
   const geo=new RoundedBoxGeometry(w,h,d,1,.005)
   const p=geo.attributes.position,uv=geo.attributes.uv
   for(let i=0;i<p.count;i++)uv.setXY(i,(w>h?p.getX(i):p.getY(i))*.73+y,(w>h?p.getY(i):p.getX(i))*.71+x+p.getZ(i)*.44)
   put(geo,wood,c,[x,y,z])
 }
 function rod(a,b,r,c,m=matte,end=r,n=7){
   const p=V(...a),q=V(...b),axis=q.clone().sub(p)
   const g=new T.CylinderGeometry(end,r,axis.length(),n)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()))
   put(g,m,c,p.lerp(q,.5).toArray())
 }
 function lace(points,r,c,m=matte,n=16){
   put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),n,r,5),m,c)
 }
 function bead(x,y,z,r,c,m=metal){
   put(new T.SphereGeometry(r,8,5),m,c,[x,y,z])
 }
 function ring(x,y,z,r,d,c,m=metal){
   put(new T.TorusGeometry(r,d,5,24).rotateX(PI/2),m,c,[x,y,z])
 }
 function strip(x,y,z,w,h,c){
   // A narrow painted vine with pairs of leaves on each face rail.
   const n=Math.floor(w/.078)
   for(let i=0;i<n;i++){
     const u=x+w*((i+.5)/n-.5),side=i%2?1:-1
     put(new T.SphereGeometry(1,7,4).scale(.029,h,.0018).rotateZ(side*.48),metal,c,[u,y,z])
     bead(u-.027,y-side*.011,z,.004,bronze)
   }
 }
 function frame(){
   for(const x of [-.891,.891]){
     board(x,1.004,0,.084,2.04,.096,umber)
     board(x,.052,0,.164,.104,.281)
     board(x,2.057,0,.128,.037,.128,pine)
     bead(x,2.092,0,.039,gold)
     for(const h of [.128,.203,1.799,1.832])ring(x,h,0,.055,.006,bronze)
     rod([x,1.68,0],[x*.718,1.95,0],.026,oak,wood)
     rod([x,.669,.022],[x,.896,.161],.018,bronze,metal)
   }
   board(0,1.975,0,1.963,.107,.158)
   board(0,2.039,0,2.026,.035,.225,umber)
   board(0,1.995,.08,1.966,.017,.017,pine)
   strip(0,1.956,.08,1.59,.0065,gold)
   board(0,.906,.044,1.84,.054,.259)
   board(0,.928,.168,1.84,.031,.022,pine)
   for(const x of [-.891,.891])for(const h of [.907,1.969])bead(x,h,h>1?.087:.176,.015,gold)
   for(let j=0;j<6;j++){
     const x=(j-2.5)*.271
     ring(x,.935,.042,.075,.0035,bronze)
     lace([[x,1.934,.017],[x,1.899,.064],[x,1.867,.044],[x,1.878,.009],[x,1.836,.016],[x,1.834,.067],[x,1.856,.074]],.007,iron,metal,22)
     bead(x,1.857,.074,.009,gold)
     ring(x,1.916,.048,.015,.005,gold)
     const d=.079+.024*sin(j*17)
     for(const side of [-1,1])lace([[x,1.837,.044],[x+.008*side,1.812,.072+side*.011],[x+.017*side,1.819-d,.078],[x,1.794-d,.079]],.0037,flax)
   }
   flush(outside)
 }
 // Tapered leaves fold along the midrib and curl around the stem. Species
 // differ in shape as well as colour, from slender lavender to broad sage.
 function leaf(x,y,z,a,len,width,tint){
   const g=new T.PlaneGeometry(1,1,2,6),p=g.attributes.position
   const bend=.25+.64*rnd()
   for(let i=0;i<p.count;i++){
     const u=2*p.getX(i),t=.5-p.getY(i)
     const h=width*(1-Math.abs(u))*.25*sin(PI*t)-len*t*(.22+t*bend)
     const d=len*t*(1-.26*t*t)
     const w=u*width*(.025+sin(PI*t)**.82)
     p.setXYZ(i,d*sin(a)+w*cos(a),h,d*cos(a)-w*sin(a))
   }
   g.computeVertexNormals()
   put(g,herbsMat,tint,[x,y,z])
 }
 function bouquet(x,y,z,k,size){
   const colorSet=[0x79416a,0xd7983f,0xb94d32]
   const fiber=[0x93a16c,0x91a572,0x859349][k],ribbon=colorSet[k]
   // Loops, double winding, knotted centre and split tails.
   for(let i=0;i<4;i++)ring(x,y+i*.008,z,.022,.0046,i===0?flax:ribbon,matte)
   for(const d of [-1,1]){
     lace([[x,y+.01,z+.022],[x+.052*d,y+.038,z+.037],[x+.075*d,y+.021,z+.044],[x+.055*d,y+.005,z+.038],[x,y+.01,z+.023]],.005,ribbon)
     lace([[x,y+.01,z+.026],[x+.034*d,y-.017,z+.046],[x+.024*d,y-.079,z+.056],[x+.047*d,y-.113,z+.068]],.006,ribbon)
   }
   bead(x,y+.01,z+.028,.011,flax,matte)
   for(let i=0;i<13;i++){
     const a=i*2.4+x,d=(.036+.088*Math.sqrt(i/13))*size
     const u=x+d*sin(a),w=z+d*cos(a)
     const where=t=>start.map((p,j)=>p+(tip[j]-p)*t)
     const len=(.301+rnd()*.158-i*.004)*size
     const start=[x+.017*sin(a),y+.053+rnd()*.032,z+.017*cos(a)]
     const tip=[u,y-len-.027,w]
     rod(start,tip,.0032,fiber,herbsMat,.00175,5)
     const light=color(fiber).multiplyScalar(.53+.69*rnd())
     const green=light.lerp(color(k===1?0xb3c19a:0x43632e),rnd()*.61)
     for(let j=0;j<6;j++){
       const p=where(.18+.135*j)
       leaf(...p,a+j*2.4,[.067,.095,.052][k]*size*(.66+.76*rnd()),[.009,.023,.012][k]*size,green)
     }
     if(k===0){
       for(let j=0;j<10;j++){
         const b=j*2.4
         const tipColor=color(j%2?0xa984db:0x7451aa).multiplyScalar(.62+.69*rnd())
         const bud=new T.IcosahedronGeometry(.01,0).scale(.93,1.71,.9)
         put(bud,herbsMat,tipColor,[u+.01*sin(b),y-len+.059-j*.011,w+.01*cos(b)])
       }
     }else if(k===2||i%4===0){
       for(let j=0;j<6;j++){
         const b=j*2.4
         const c=k===2?j%3?0xffdf99:0xf9f2c6:j%2?0xe49785:0xf6caa6
         put(new T.IcosahedronGeometry(.0084,0),herbsMat,c,[u+.012*sin(b),y-len-.009-.017*rnd(),w+.012*cos(b)])
       }
     }
   }
 }
 function bunches(){
   for(let j=0;j<6;j++){
     const x=(j-2.5)*.271,d=.079+.024*sin(j*17)
     bouquet(x,1.794-d,.079,[0,1,2,0,2,1][j],1+.13*cos(j*3))
     for(let k=0;k<5;k++){
       const p=new T.IcosahedronGeometry(.007).scale(1,.4,1.93).rotateY(k*2.4)
       put(p,herbsMat,j%3===0?0x9873be:0x6d8947,[x+.097*cos(k*7),.938,.04+.073*sin(k*3)])
     }
   }
   flush(herbs)
 }
 function pantry(){
   atlas=std({map:spiceAtlas(rnd),roughness:.29,emissive:0x211a0c})
   for(const x of [-.548,.548]){
     board(x,1.64,-.044,.063,1.13,.135,umber)
     board(x,1.527,.051,.055,.243,.255)
     rod([x,1.16,-.05],[x,1.379,.121],.026,oak,wood)
     for(const y of [1.205,1.48,2.124])bead(x,y,y===1.48?.188:.028,.019,gold)
   }
   board(0,1.388,.05,1.208,.061,.291)
   board(0,1.426,.18,1.197,.044,.022,umber)
   board(0,2.145,.029,1.221,.089,.198)
   board(0,2.21,.023,1.294,.05,.242,pine)
   strip(0,2.148,.129,1.157,.009,gold)
   for(let i=0;i<3;i++){
     const x=(i-1)*.332
     rod([x,2.119,.054],[x,2.025,.098],.006,flax)
     bouquet(x,2.022,.095,i,.645)
   }
   for(let j=0;j<6;j++){
     const x=(j-2.5)*.168,z=.067,y=1.42,h=.175+.014*cos(j*2.4)
     const hue=[0x6f456b,0x33675c,0xaf6534,0x32476d,0x8e482d,0x417768][j]
     const points=[[0,0],[.056,0],[.067,.014],[.068,h-.031],[.059,h-.017],[.044,h-.009],[.047,h],[0,h]]
     put(new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),36),glaze,hue,[x,y,z])
     // A half-turn puts the label on the side facing the doorway.
     const band=new T.CylinderGeometry(.069,.068,h-.046,40,1,true,PI)
     const uv=band.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setY(i,(5-j+uv.getY(i)*.99+.005)/6)
     put(band,atlas,0xffffff,[x,y+h*.5-.01,z])
     ring(x,y+.009,z,.061,.004,gold)
     ring(x,y+h-.004,z,.046,.004,gold)
     rod([x,y+h,z],[x,y+h+.029,z],.043,pine,wood,.047,24)
     bead(x,y+h+.03,z,.016,gold)
   }
   flush(shelf)
 }
 return function sync(){
   const stage=s.farm?.herbs||0
   if(stage&&!ready){frame();bunches();pantry();ready=true}
   outside.visible=stage>=1
   herbs.visible=stage>=2
   shelf.visible=stage>=3
   const age=Math.min(1,Math.max(0,(s.day-(s.farm?.drying??s.day))/3))
   maturity.value=age
   herbsMat.color.setRGB(1-age*.11,1-age*.24,1-age*.38)
   herbsMat.emissive.setRGB(.015,.011,.004)
 }
}
