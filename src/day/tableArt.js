import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {morsel} from '../morsel.js'
import {food} from './tableRecipes.js'

const {cos,sin,PI,sqrt,hypot,abs,min,max,pow}=Math
export const tau=PI*2
const V=(...v)=>new T.Vector3(...v)
export function dice(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export const WOOD=1,STONE=2,CLOTH=3,GLAZE=4,IRON=5,CRUST=6,LEAF=7
const colours=new Map()
const tone=c=>{
 if(!colours.has(c))colours.set(c,new T.Color(c))
 return colours.get(c)
}

// Two small, linear atlases. Colour stays in the vertices (including the
// camp's peeled fruit). The same UV carries grain, relief, roughness and
// exposed metal. No canvas, external image, shader patch or extra light.
function surface(game){
 const w=512,h=256,a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4),rnd=dice(630)
 const bit=n=>min(255,max(0,255*n+.5|0))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x%128)/128,v=(y%128)/128,i=(y*w+x)*4,t=(x>>7)+4*(y>>7)
  const fleck=rnd()-.5,fine=rnd()-.5
  let light=.98+fleck*.035,rough=.84,metal=0,height=.5+.04*fine
  if(t===WOOD){
   const knot=Math.exp(-((u-.29)**2*145+(v-.56)**2*48))
   const f=(v+.034*sin(7*u+3*v)+.021*sin(14*u+6*v)+.07*knot)*26
   const ring=pow(.5+.5*cos(f*6.28+.6*fleck),6)
   const crack=sin(146*v+2*sin(4*u))>.978&&sin(23*u+v*3)>.24?.23:0
   light=.98+.06*fine-.18*ring-.25*knot-.065*cos(2*f)-crack
   height=.65-ring*.17+.09*fleck-crack;rough=.75+.18*fleck+crack
  }else if(t===STONE||t===CRUST){
   const grain=sin(24*u+13*v)+sin(30*v+4*sin(16*u))+cos(132*v+62*u)
   light=.89+.048*grain+.25*fleck+.12*fine
   height=.49+.12*grain+.35*fleck;rough=.96
   if(t===CRUST){height+=sin(75*v-28*u)*.12;light+=fine>.46?.13:0}
  }else if(t===CLOTH){
   const thread=((x%4)+2*(y%4))%4
   height=.32+.13*thread;light=.88+.04*thread+.07*fleck;rough=.96
  }else if(t===GLAZE){
   rough=.27+.06*sin(v*21)+.04*fleck;height=.5+fine*.028;light=.98-(fine>.49?.2:0)
  }else if(t===IRON){
   rough=.48+.13*fine;metal=.72+.3*fleck;height=.5+.15*fleck;light=.8+.16*sin(193*v)+.2*fine
  }else if(t===LEAF){
   const rib=sin((v+abs(u-.5)*.52)*59)
   height=.5+.11*rib;light=.91+.08*rib+.09*fine;rough=.61
  }
  a[i]=a[i+1]=a[i+2]=bit(light);a[i+3]=255
  b[i]=bit(height);b[i+1]=bit(rough);b[i+2]=bit(metal);b[i+3]=255
 }
 function texture(data){
  const t=new T.DataTexture(data,w,h)
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
  return t
 }
 const map=texture(a),relief=texture(b)
 const mat=new T.MeshStandardMaterial({map,roughnessMap:relief,metalnessMap:relief,bumpMap:relief,
  bumpScale:.002,roughness:1,metalness:1,vertexColors:true,side:T.DoubleSide})
 game.dress?.(mat)
 return {mat,dispose(){map.dispose();relief.dispose();mat.dispose()}}
}

// One indexed buffer for the whole stationary piece, including its
// fittings. Only a moving joint, a changed crop or a changed dish splits it.
export class Batch{
 constructor(seed=71){
  this.p=[];this.c=[];this.uv=[];this.ix=[];this.r=dice(seed)
 }
 pt(x,y,z,c,k=1,u=.5,v=.5,t=0){
  const j=this.p.length/3,rgb=typeof c==='number'?tone(c):c
  this.p.push(x,y,z);this.c.push(rgb.r*k,rgb.g*k,rgb.b*k)
  this.uv.push(((t%4)+.02+.96*u)/4,((t>>2)+.02+.96*v)/2)
  return j
 }
 join(a,b,n){
  for(let j=0;j<n;j++){
   const l=a[j]??a[0],r=a[j+1]??a[0],p=b[j]??b[0],q=b[j+1]??b[0]
   if(l!==r)this.ix.push(l,p,r)
   if(p!==q)this.ix.push(r,p,q)
  }
 }
 // With one pole at the bottom and top. Each row may carry its own
 // colour, so a worn lip and the tide marks share the pot's geometry.
 turn(c,x,y,z,profile,n=14,t=0,lobes=0,sx=1,sz=1){
  let prev
  for(let j=0;j<profile.length;j++){
   const [r,d,col=c,k=1]=profile[j],row=[],v=j/(profile.length-1)
   for(let i=0;i<=(r?n:0);i++){
    const a=i*tau/n,flute=lobes?cos(lobes*a+v*.32):0,w=r*(1+.068*flute)
    row.push(this.pt(x+sx*w*cos(a),y+d,z+sz*w*sin(a),col,k*(1+.09*flute),i/n,v,t))
   }
   if(prev)this.join(prev,row,n)
   prev=row
  }
 }
 oval(c,x,y,z,rx,ry,rz=rx,n=9,t=0,lobes=0){
  this.turn(c,x,y,z,[[0,-ry,c,.54],[.75,-.65*ry,c,.78],[1,0],[.79,.63*ry,c,1.06],[0,ry,c,1.16]],n,t,lobes,rx,rz)
 }
 disk(c,x,y,z,r,h=.008,n=16,t=0){
  this.turn(c,x,y,z,[[0,0,c,.48],[r,0,c,.72],[r,h],[0,h]],n,t)
 }
 ring(c,x,y,z,r,b,n=18,t=0){
  this.turn(c,x,y,z,[[r,-b,c,.6],[r+b,0],[r,b,c,1.15],[r-b,0],[r,-b,c,.6]],n,t)
 }

 box(c,x,y,z,l,h,d,t=WOOD,yaw=0,edge=.006){
  const w=l*.5,f=d*.5,co=cos(yaw),si=sin(yaw),e=min(edge,w*.55,h*.34,f*.55)
  // Chamfer the top and bottom arrises, dark lower edge against its seat.
  const vtx=(a,b,q,k,u,v)=>this.pt(x+co*a+si*b,y+q,z+co*b-si*a,c,k,u,v,t)
  const plan=[[-w,-f],[w,-f],[w,f],[-w,f]]
  for(let i=0;i<4;i++){
   let prev
   for(const [q,r,b] of e?[[-h*.5,e,.55],[-h*.5+e,0,.87],[h*.5-e,0,.98],[h*.5,e,1.12]]:
       [[-h*.5,0,.71],[h*.5,0,1]]){
    const row=[]
    for(let j=0;j<2;j++){
     const [a,z]=plan[(i+j)%4]
     row.push(vtx(a*(1-r/w),z*(1-r/f),q,b,j,q/h+.5))
    }
    if(prev)this.join(prev,row,1)
    prev=row
   }
  }
  for(const s of [-1,1]){
   const [a,b,p,q]=plan.map(([u,v])=>vtx(u*(1-e/w),v*(1-e/f),s*h/2,s<0?.54:1,u/l+.5,v/d+.5))
   this.ix.push(...(s<0?[a,b,p,a,p,q]:[a,p,b,a,q,p]))
  }
 }
 rod(c,a,b,r,s=r,n=6,t=0){
  this.tube(c,[a,b],[r,s],n,t)
 }
 tube(c,path,r,n=6,t=0){
  let prev,normal
  for(let j=0;j<path.length;j++){
   const p=V(...path[j]),d=V(...path[min(path.length-1,j+1)]).sub(V(...path[max(0,j-1)])).normalize()
   const w=Array.isArray(r)?r[j]:r,row=[]
   if(!normal||abs(normal.dot(d))>.98)normal=abs(d.z)<.9?V(0,0,1):V(1,0,0)
   const side=normal.clone().cross(d).normalize()
   normal=d.clone().cross(side).normalize()
   for(let i=0;i<=(w?n:0);i++){
    const a=tau*i/n,q=p.clone().addScaledVector(normal,w*cos(a)).addScaledVector(side,w*sin(a))
    row.push(this.pt(q.x,q.y,q.z,c,.86+.14*cos(a),j/(path.length-1),i/n,t))
   }
   if(prev)this.join(prev,row,n)
   if(row.length>1&&(j===0||j===path.length-1)){
    const mid=this.pt(...path[j],c,.86,.5,.5,t)
    this.join(j?row:[mid],j?[mid]:row,n)
   }
   prev=row
  }
 }
 // Leaf with a raised vein, rolled edge and a drooping tip.
 leaf(c,x,y,z,a,len,rise,width,curl=.025,n=5){
  let prev
  const co=cos(a),si=sin(a)
  for(let i=0;i<=n;i++){
   const v=i/n,q=sin(PI*v),r=width*(.025+.975*pow(max(0,q),.76)),d=len*v,row=[]
   for(const j of [-1,0,1]){
    const b=r*j+.14*r*sin(v*7),h=y+rise*v+q*curl-abs(j)*r*(.26+.18*sin(v*9+j))
    row.push(this.pt(x+d*co-si*b,h,z+d*si+co*b,c,(.74+.31*v)*(j?.91:1.33),(j+1)/2,v,LEAF))
   }
   if(prev)this.join(prev,row,2)
   prev=row
  }
 }
 finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.ix);g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
}

// Reuse the camp's indexed close-ups for the food under the knife. Keep
// a short working set, never a material/mesh per seed or a GPU object per cut.
function cuts(){
 const kept=new Map()
 function build(key,cut){
  const id=key+Number(cut)
  if(!kept.has(id)){
   let g
   morsel({group:()=>({}),mat:()=>null,mesh:geo=>{g=geo}},key==='quince'?'Wild apple':food[key],null,1,cut)
   kept.set(id,g)
   if(kept.size>12){const first=kept.keys().next().value;kept.get(first).dispose();kept.delete(first)}
  }
  return kept.get(id)
 }
 function piece(k,key,x,y,z,size,cut=false,angle=0){
  // On the hill the rye arrives in grain. The bread shape belongs to
  // the other end of the process. Grind it in a small stone mortar.
  const liquid=({cream:0xffebc6,milk:0xfff8df,honey:0xdd8b28,coffee:0x532d16})[key]
  if(liquid||key==='rye'||key==='flour'){
   const rye=key==='rye',r=size*.47,h=size*(rye?.414:.307),col=rye?0x756962:0x417674
   const fill=liquid||(rye&&!cut?0xb87b37:0xe3c78a)
   k.turn(col,x,y,z,[[0,0],[r*.7,0],[r*.96,h*.36],[r,h],[r*.82,h,0xffe6b8],[r*.78,h*.81],
    [r*.76,h*.8,fill],[0,h*.8,fill]],16,rye?STONE:GLAZE)
   const v=y+h*.825
   if(liquid){
    k.ring(key==='coffee'?0xa0673e:0xffebbe,x,v,z,r*(cut?.58:.24),r*.027,15,GLAZE)
    if(cut)for(let i=0;i<5;i++)k.oval(0xfff8d0,x+.6*r*cos(i),v,z+.6*r*sin(i),.053*r,.026*r,.05*r,6,GLAZE)
   }else if(rye&&!cut){
    for(let i=0;i<38;i++){
     const a=i*2.4,d=r*.66*sqrt(i/38)
     k.oval(i%3===0?0xc38a4a:0xe8b865,x+d*cos(a),v+r*(.14-.002*i),z+d*sin(a),r*.088,r*.07,r*.14,6,CRUST)
    }
   }else k.oval(0xf3dca7,x,v,z,.736*r,(cut?.19:.31)*r,.71*r,12,CRUST,5)
   return
  }
  const g=build(key,cut),p=g.attributes.position,c=g.attributes.color
  const start=k.p.length/3,co=cos(angle)*size,si=sin(angle)*size
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getZ(i)
   k.pt(x+co*u+si*v,y+size*p.getY(i),z+co*v-si*u,{r:c.getX(i),g:c.getY(i),b:c.getZ(i)})
  }
  for(const j of g.index.array)k.ix.push(start+j)
 }
 return {piece,dispose(){for(const g of kept.values())g.dispose();kept.clear()}}
}

export function studio(game,root){
 const surfaceKit=surface(game),cache=cuts()
 const owns=new Set(),supports=[],tracked=[],still=new Set(),wide=new Set(),far=new Set()
 const hand=new T.Group(),distant=new T.Group()
 hand.name='ta.hand';distant.name='ta.distance';distant.visible=false
 let close=true
 // Moving and decorative geometry is never also filed as terrain. Simple
 // resting surfaces are kept separate from every nail, stitch and pebble.
 function part(parent,name,at=[0,0,0],solid=false,mat=surfaceKit.mat){
  const o=new T.Mesh(new T.BufferGeometry(),mat)
  o.name='ta.'+name;o.position.set(...at);o.visible=false
  o.userData.solid=!!solid;o.castShadow=o.receiveShadow=true
  if(solid){o.userData.surface=solid;supports.push(o)}
  owns.add(o);(parent||root).add(o)
  return o
 }
 function update(o,token,draw){
  if(o.userData.token===token)return
  o.userData.token=token
  const b=new Batch(41+o.name.length)
  draw(b)
  o.geometry.dispose()
  o.visible=!!b.ix.length
  // The light pass can ask for hidden meshes while warming the scene.
  // Keep a valid zero-length set of attributes even for an empty bowl.
  o.geometry=b.finish()
 }
 function fixed(parent,name,at,draw,solid=false){
  const o=part(parent,name,at,solid);update(o,'fixed',draw);still.add(o);return o
 }
 function block(id,x,z,w,d,y,surface='wood'){
  tracked.push(game.walk?.ways?.add?.({box:[x-w/2,z-d/2,x+w/2,z+d/2],id:'ta.'+id,y,surface}))
 }
 // Batch fixed surfaces once. Their physics uses exactly the visible
 // triangles. Hand targets have explicit shapes, so the small fittings
 // on all of them can be a single call independent of the moving tools.
 function join(to,from){
  const parts=[]
  for(const o of from){
   o.geometry.applyMatrix4(o.matrixWorld)
   parts.push(o.geometry)
   o.removeFromParent();owns.delete(o)
  }
  to.geometry.dispose()
  to.geometry=mergeGeometries(parts)
  to.geometry.computeBoundingSphere();to.visible=true
  for(const p of parts)p.dispose()
 }
 // Only bake one row again when its soil, fruit or hoops change.
 function row(name,sources){
  const to=part(null,name)
  for(const o of sources){
   o.updateWorldMatrix(true,false);o.removeFromParent()
  }
  let last=[]
  return ()=>{
   if(sources.every((o,i)=>last[i]===o.geometry))return
   last=sources.map(o=>o.geometry)
   const parts=sources.filter(o=>o.visible).map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld))
   to.geometry.dispose();to.geometry=mergeGeometries(parts)
   to.geometry.computeBoundingSphere();to.visible=true
   for(const p of parts)p.dispose()
  }
 }
 return {part,fixed,update,block,piece:cache.piece,row,
  moving(...items){for(const o of items)still.delete(o)},
  skyline(...items){for(const o of items)wide.add(o)},
  away(o){far.add(o);return o},
  mount(){
   root.updateMatrixWorld(true)
   const floors=supports.splice(0)
   for(const o of floors)still.delete(o)
   const skin=part(null,'supports',[0,0,0],'wood'),details=part(null,'fittings')
   join(skin,floors);join(details,still);still.clear()
   wide.add(skin)
   for(const o of [...root.children])if(!wide.has(o))(far.has(o)?distant:hand).add(o)
   root.add(hand,distant);root.updateMatrixWorld(true)
   if(game.hands.ready)game.hands.refile?.(skin)
  },
  distance(d2){
   if(close?d2>225:d2<169){
    close=!close;hand.visible=close;distant.visible=!close
    game.shadow?.ask?.([10,.4,.35],3.65)
   }
  },
  dispose(){
   for(const f of tracked)f?.()
   root.removeFromParent()
   if(game.hands.ready)for(const o of supports)game.hands.refile?.(o)
   for(const o of owns)o.geometry.dispose()
   cache.dispose();surfaceKit.dispose()
  }}
}
