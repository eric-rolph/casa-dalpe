import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {pages,indexOf} from './ricette.js'

// A signed scrap for the hearth, the carpenter's bench and the spring.
// Both the heading and the painted ingredient list follow the actual card.
export const notePages=[0,16,35]
const {cos,sin,PI}=Math
const sites=[
 {at:[4.52,.885,6.27],yaw:-.12,size:.52,on:'table',pin:0xa4462e,ink:'#8c3525',caption:'La cucina',turn:-.038},
 {at:[-5.426,.822,8.021],yaw:-.25,size:.54,on:'bench',pin:0x276565,ink:'#234f49',caption:'Il bosco',turn:.041},
 {at:[-9.902,1.07,4.535],yaw:1.06,size:.42,on:'post',round:.11,pin:0xbe7635,ink:'#80572e',caption:'L’orto',turn:-.015}
]
function random(i){return ()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296)}
function painted(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'))
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
function paper(q,atlas,i){
 const roll=random(19618+i),{caption,ink}=sites[i],page=pages[notePages[i]]
 const gradient=q.createLinearGradient(0,0,650,512)
 for(const [t,c] of [[0,'#c79f68'],[.11,'#f6deaa'],[.5,'#f6e5bd'],[.86,'#e6c68e'],[1,'#b4925f']])gradient.addColorStop(t,c)
 q.fillStyle=gradient;q.fillRect(0,0,768,512)
 // Foxing, rag fibres and a narrow tide mark where the note was folded.
 for(let j=0;j<8600;j++){
   const a=roll()
   q.fillStyle=a<.5?'#77451f26':'#fffff360'
   q.fillRect(768*roll(),512*roll(),roll()*4+.6,1.1)
 }
 for(let j=0;j<130;j++){
   const x=768*roll(),y=512*(j%2?roll()**4:1-roll()**4)
   q.fillStyle='#8251231a'
   q.beginPath();q.ellipse(x,y,1+roll()**2*8,1+roll()**2*4,roll(),0,PI*2);q.fill()
 }
 const fold=q.createLinearGradient(0,309,0,358)
 for(const [t,c] of [[0,'#54290f00'],[.53,'#54290f14'],[.61,'#fffdf041'],[1,'#fffdf000']])fold.addColorStop(t,c)
 q.fillStyle=fold;q.fillRect(0,309,768,49)
 q.strokeStyle=ink;q.fillStyle=ink;q.textAlign='center';q.lineJoin=q.lineCap='round'
 function pen(points,lineWidth=3){
   q.lineWidth=lineWidth;q.beginPath()
   points.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.stroke()
 }
 q.lineWidth=2;q.strokeRect(24,24,720,464)
 for(const side of [1,-1]){
   q.save()
   q.translate(384,0);q.scale(side,1)
   // Draw a spray of leaves in the margin.
   pen([[125,81],[246,73],[328,60]])
   for(let k=0;k<5;k++){
     const x=180+32*k,y=80-4*k
     q.beginPath();q.ellipse(x,y+(k%2?8:-8),13,4,k%2?.38:-.68,0,PI*2);q.fill()
   }
   pen([[146,454],[245,453],[304,451]],2)
   q.restore()
 }
 q.font='italic bold 36px Georgia, serif';q.fillText(caption,384,87)
 q.font='italic bold 67px Georgia, serif';q.fillText(page.name,384,171,653)
 pen([[63,193],[294,190],[505,193],[704,190]],2)
 for(const [j,item] of page.items.entries()){
   const id=indexOf(item),x=162+222*j
   q.save()
   q.translate(x,282);q.rotate((roll()-.5)*.14)
   q.fillStyle='#74371c14'
   q.beginPath();q.ellipse(1,45,73,18,.016,0,2*PI);q.fill()
   q.globalCompositeOperation='multiply'
   q.drawImage(atlas,(id%10)*144,Math.floor(id/10)*144,144,144,-85,-84,170,170)
   q.restore()
   q.fillStyle='#462710'
   q.font='italic bold 42px Georgia, serif';q.fillText(item,x,400,195)
   if(j<2){
     pen([[x+94,282],[x+127,279]],5)
     pen([[x+109,263],[x+112,298]],5)
   }
 }
 pen([[261,464],[321,443],[337,450],[380,415],[402,436],[417,431],[442,451],[463,442],[511,464]],3)
 pen([[337,450],[377,434],[382,438],[390,430]],2)
 for(let k=0;k<7;k++)pen([[364+3*k,453],[380+3*k,442]],1.5)
}
function deckle(i){
 const g=new T.PlaneGeometry(.452,.302,40,30),p=g.attributes.position,roll=random(142+i)
 for(let k=0;k<p.count;k++){
   const x=p.getX(k),y=p.getY(k),u=x/.226,v=y/.151
   // The two tacked upper corners stay tight. The bottom turns out a little.
   const curl=.004*(1-v)*(.84+.71*sin(4*u+i))*(.56+.45*u*u)
   const grain=.00076*cos(47*x+4*y)+.00043*sin(81*y+x*8)
   p.setXYZ(k,x+.0025*roll()*u**14,y+.0037*roll()*v**18,.0016+curl+grain)
 }
 g.computeVertexNormals()
 return g
}
export function recipeNotes(game,s){
 const copper=new T.MeshStandardMaterial({color:0xba852c,metalness:.36,roughness:.41})
 const mats=[]
 for(const [i,site] of sites.entries()){
   const group=new T.Group(),page=pages[notePages[i]]
   group.name='Recipe scrap · '+page.name
   group.position.set(...site.at)
   group.rotation.y=site.yaw
   game.scene.add(group)
   ;(game.notes??=[]).push(group)
   function set(geometry,material,parent=group){
     const obj=new T.Mesh(geometry,material)
     parent.add(obj);obj.castShadow=obj.receiveShadow=true
     return obj
   }
   // Each one is where somebody left it: under a stone on the table and on the
   // workbench, tacked to the post of the spring.
   group.scale.setScalar(site.size)
   const flat=site.on!=='post'
   if(flat)group.rotation.set(-PI/2,site.yaw,0,'YXZ')
   const sheet=new T.Group()
   sheet.position.z=.001
   sheet.rotation.z=site.turn
   group.add(sheet)
   const material=new T.MeshStandardMaterial({color:0xf4ddab,roughness:.93,side:T.DoubleSide})
   mats.push(material)
   // A cup put down on the paper stands on the wood below it.
   set(deckle(i),material,sheet).userData.soft=true
   const enamel=new T.MeshStandardMaterial({color:site.pin,roughness:.33})
   const heads=[],edges=[]
   for(const x of flat?[]:[-.193,.193]){
     edges.push(new T.CylinderGeometry(.014,.015,.009,14).rotateX(PI/2).translate(x,.127,.004))
     heads.push(new T.SphereGeometry(.012,12,8).scale(1,1,.57).translate(x,.127,.009))
   }
   if(flat){
     const pebble=mergeVertices(new T.IcosahedronGeometry(.052,4).deleteAttribute('uv').deleteAttribute('normal')),p=pebble.attributes.position
     for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),w=1+.09*sin(31*x+4)*cos(27*y)+.05*sin(60*z+20*x);p.setXYZ(k,x*w*1.32,y*w*.94,z*w*.5)}
     pebble.computeVertexNormals()
     set(pebble,new T.MeshStandardMaterial({color:0x77797a,roughness:.86}),sheet).position.set(.13,.084,.026)
   }else{
     set(mergeGeometries(edges),copper,sheet)
     set(mergeGeometries(heads),enamel,sheet)
   }
   for(const g of [...edges,...heads])g.dispose()
   // Paper on a round post lies round it.
   if(site.round)for(const {geometry:g} of sheet.children){
     const p=g.attributes.position,R=site.round/site.size
     for(let k=0;k<p.count;k++){const a=p.getX(k)/R,d=R+p.getZ(k);p.setX(k,d*sin(a));p.setZ(k,d*cos(a)-R)}
     g.computeVertexNormals();g.computeBoundingSphere()
   }
   const pos=group.localToWorld(new T.Vector3(0,.005,.053))
   game.spots.push({id:'note'+i,pos,label:'Recipe scrap',verb:'Read'})
 }
 // ImageLoader uses the game's LoadingManager and its offline URL mapping.
 new T.ImageLoader().load('./assets/pantry.webp',atlas=>{
   mats.forEach((m,i)=>{
     m.map=painted(768,512,q=>paper(q,atlas,i))
     m.color.setHex(0xffffff)
     m.emissiveMap=m.map;m.emissive.setHex(0xffebc6);m.emissiveIntensity=.084
     m.needsUpdate=true
   })
 })
}
