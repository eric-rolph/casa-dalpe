import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {texture} from './houses.js'

const {sin,cos,PI}=Math
const sector=2*PI/11
const shade=(t,k)=>new T.Color(t).multiplyScalar(k).toArray()

// Each section runs around the outside in the direction of the right-hand
// rule. Close both ends so a stone can be lifted and viewed from below.
function shell(levels,ends){
 const xyz=[],rgb=[],uv=[]
 function tri(...points){
   for(const [p,c,t] of points){xyz.push(...p);rgb.push(...c);uv.push(...t)}
 }
 const count=levels[0].length
 for(let i=0;i<count;i++){
   const j=(i+1)%count
   for(let l=1;l<levels.length;l++){
     const a=levels[l-1],b=levels[l]
     if((i+l)%2){tri(a[i],a[j],b[j]);tri(a[i],b[j],b[i])}
     else{tri(a[i],a[j],b[i]);tri(b[i],a[j],b[j])}
   }
   tri(ends[0],levels[0][j],levels[0][i])
   tri(ends[1],levels.at(-1)[i],levels.at(-1)[j])
 }
 const g=new T.BufferGeometry()
 for(const [name,array,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
 g.computeVertexNormals()
 return g
}

// Shape each split face within its own radial sector. A fractured lip,
// a shoulder and a buried toe vary independently around the perimeter.
function schist(index,at){
 let seed=8391+index*347
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const h=[.133,.168,.119,.158,.148,.125,.168,.124,.151,.134,.15][index]
 const base=[0xd3c3a5,0x96949b,0xc2b6a1,0xb6aca1,0xdbc9ae,0x979899,0xc5b3a1,0xb4afa3,0xa9b8b6,0xc6b395,0x929094][index]
 const n=12+index%4,depth=.087+.022*rnd(),lean=.045*sin(index*3.7)
 const corners=Array.from({length:n},(_,j)=>{
   const a=(j+.18+.36*rnd())*2*PI/n
   const wedge=index===4?.24:index===1?0:.085
   const f=index===1?.94:.69
   const norm=t=>Math.sign(t)*Math.abs(t)**f
   return [norm(sin(a))*(1-wedge*(1+cos(a))),norm(cos(a))*(.86+.19*rnd()),rnd()]
 })
 // Unwrap the crown and shoulders around the same pole. The angular
 // distance from the top keeps schist veins running down the flanks.
 const vertex=(x,y,z,lum)=>{
   const soot=1-.50*T.MathUtils.smoothstep(-z,.018,.096)
   const radius=Math.hypot(x,z)
   const arc=Math.atan2(radius,(y-.41*h)*.94)
   const scale=radius>0 ? .204*arc/radius : 0
   return [[x,y,z],shade(base,lum*soot),[index*.37+scale*x,index*.51-scale*z]]
 }
 const shape=[[-.032,.77,.24],[.017,.98,.55],[.50,1,.83],[.84,.89,.98],[.96,.65,1.07]]
 const rings=shape.map(([height,w,light],l)=>corners.map(([u,v,chip])=>{
   const width=w*(1-(l>=3&&chip>.76?.16:0))
   const z=depth*v*width*(.93+.12*rnd())+.009*sin(index)*l/4
   const x=(at+z)*Math.tan(sector*.49)*u*width*(.94+.06*rnd())
   const y=l<2?height+.009*rnd():h*(height+.102*(rnd()-.5))+lean*u*.54+.016*v*cos(index*1.7)
   return vertex(x,y,z,light*(.88+.19*rnd()))
 }))
 const g=shell(rings,[vertex(0,-.034,0,.21),vertex(.013*sin(index),h*1.04,0,1.04)])
 // At the buried pole and sharp undercuts the radial chart can fold.
 // Use the broadest local plane for those faces only, before placement.
 repairChart(g,index)
 return g
}

function repairChart(g,index){
 const {position:p,normal,uv}=g.attributes
 const n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const st=new T.Vector2(),u=new T.Vector2(),v=new T.Vector2()
 for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i)
   b.fromBufferAttribute(p,i+1).sub(a)
   c.fromBufferAttribute(p,i+2).sub(a)
   st.fromBufferAttribute(uv,i)
   u.fromBufferAttribute(uv,i+1).sub(st)
   v.fromBufferAttribute(uv,i+2).sub(st)
   const area=u.cross(v),real=n.crossVectors(b,c).length()
   // The normalized stretch equals the axis ratio plus its reciprocal.
   const stretch=b.lengthSq()*v.lengthSq()+c.lengthSq()*u.lengthSq()-2*b.dot(c)*u.dot(v)
   if(area>1.5*real&&area<10*real&&stretch<3.7*real*area)continue
   n.fromBufferAttribute(normal,i)
   const axis=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z))
   for(let j=i;j<i+3;j++){
     const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
     const u=axis===Math.abs(n.x) ? -z*Math.sign(n.x) : x
     const v=axis===Math.abs(n.y) ? -z*Math.sign(n.y) : axis===Math.abs(n.x) ? y : y*Math.sign(n.z)
     uv.setXY(j,index*.37+2.25*u,index*.51+2.25*v)
   }
 }
}

function ashes(){
 // The charred centre feathers out beneath the uneven stone toes.
 const layer=(r,y,color,k,edge=0)=>Array.from({length:56},(_,j)=>{
   const a=j*2*PI/56
   const scatter=.48*sin(6*a)+.32*cos(15*a)+.20*sin(23*a)
   const d=r*(1+.028*sin(a*9)+.019*cos(13*a)+edge*.102*scatter)
   const x=d*sin(a),z=d*cos(a)
   // Let the earth interrupt the outline where the ash runs thin.
   const height=y+edge*(.009*sin(17*a)+.005*cos(7*a))
   return [[x,height,z],shade(color,k*(.86+.22*sin(3*j)+.2*cos(14*j))),[x*3,z*3]]
 })
 const centre=y=>[[0,y,0],shade(0x48342d,.92),[0,0]]
 return shell([
   layer(.438,-.036,0x8d7045,.85,1),
   layer(.407,.003,0x98764e,.98,1),
   layer(.305,.016,0x786452,.72,.4),
   layer(.218,.02,0x77675a,.85),
   layer(.13,.021,0x503b33,.60)
 ],[centre(-.039),centre(.021)])
}

// Split billets with a flat pale grain face, charred bark at the heel,
// narrow raised splinters and irregular bands of growth on both ends.
function billet(length,width,height,x,y,z,turn,id){
 const section=[[1,0],[.99,.44],[.94,.72],[.44,.96],[-.25,1],[-.76,.77],[-1,.33],[-1,-.28],[-.77,-.75],[-.21,-.96],[.37,-.9],[.9,-.72],[.97,-.49]]
 const row=(t,r,cut,light=1)=>section.map(([v,u],j)=>{
   const w=width*u*r*(1+.033*sin(8*j+id))
   const h=height*v*r
   const c=cut?0xebaf67:v>.85?0xd19350:v>.44?0x855235:0x5b3827
   const k=light*(.83+.15*sin(id+j*5))*(.54+.46*Math.abs(t))
   return [[t*length*.5,h,w],shade(c,k),[id*.7+t*length*1.2+h*.71,id*.2+w*3-h*2+t*.039]]
 })
 const end=t=>[[t*length*.5,0,0],shade(0xad713c,.95),[id*.7+t*length*1.2,id*.2+t*.039]]
 const cap=s=>[.23,.29,.49,.55,.76,.81,.94].map((r,i)=>row(s*(1.002-.002*r),r,true,i%2?.49:1.11))
 const g=shell([...cap(-1),...[-1,-.74,-.22,.23,.70,1].map(t=>row(t,1,false)),...cap(1).reverse()],[end(-1.003),end(1.003)])
 g.rotateY(turn);g.translate(x,y,z)
 return g
}

export function layHearth(parent,gaps=[]){
 const material=name=>new T.MeshStandardMaterial({vertexColors:true,map:texture(name),normalMap:texture(name+'-n'),normalScale:new T.Vector2(.76,.76),roughness:.95})
 const rock=material('schist')
 function attach(geometry,mat){
   const m=new T.Mesh(geometry,mat)
   m.castShadow=m.receiveShadow=true
   parent.add(m)
   return m
 }
 function bake(parts,mat){
   attach(mergeGeometries(parts),mat)
   for(const part of parts)part.dispose()
 }
 const fixed=[ashes()],movable=[]
 for(let i=0;i<11;i++){
   const a=i*sector,d=.426+.009*sin(i*5.4)
   const at=[d*sin(a),0,d*cos(a)],g=schist(i,d)
   if(gaps.includes(i))movable.push({piece:attach(g,rock),at,a})
   else fixed.push(g.rotateY(a).translate(...at))
 }
 bake(fixed,rock)
 // Two bottom rails leave the near end open to receive the dry bark.
 // Their flat tops carry the next pair, which support one last split.
 bake([
   billet(.515,.045,.041,-.113,.061,.005,PI/2-.09,1),
   billet(.497,.048,.041,.114,.061,-.003,PI/2+.08,2),
   billet(.522,.047,.037,.013,.139,-.095,.14,3),
   billet(.485,.041,.037,-.027,.139,.084,-.12,4),
   billet(.454,.037,.031,.016,.207,.009,1.12,5)
 ],material('larch'))
 return movable
}
