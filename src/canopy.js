import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,cos,sin,abs,pow}=Math,clamp=T.MathUtils.clamp
const V=(...a)=>new T.Vector3(...a)
function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 g.position.set(x,y,z);parent.add(g)
 return g
}
function mesh(parent,geometry,material){
 const m=new T.Mesh(geometry,material)
 parent.add(m);m.castShadow=m.receiveShadow=true
 return m
}
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,...opts})

function fibre(color,rope=false){
 const n=256,bytes=new Uint8Array(n*n*4)
 let seed=1123
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const y=j/n,x=i/n,q=(i+j*n)*4
  seed=Math.imul(seed,1664525)+1013904223>>>0
  const streak=sin(x*171+3.8*sin(y*12+x*17)+sin(7*y+x*2))+sin(x*534+4*cos(x*3-y*34))
  const groove=(1+cos(2*PI*(13*x+4*y)))*.5
  const k=213+28*(seed/4294967296-.5)+(rope?23*groove-97*groove**8:14*streak-15*pow(.5+.5*sin(63*x+sin(y*7)),7))
  bytes[q]=bytes[q+1]=bytes[q+2]=k;bytes[q+3]=255
 }
 const map=new T.DataTexture(bytes,n,n)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.wrapT=T.RepeatWrapping
 map.repeat.y=rope?1:4;map.needsUpdate=true
 return mat(color,{map,bumpMap:map,bumpScale:.002,roughness:.8})
}

// Sun bleached warp, darker waterproof hems and two rows of lock stitches.
// One map over the entire sheet keeps these seams registered as it unrolls.
function textile(){
 const size=1024,data=new Uint8Array(size*size*4)
 let seed=11875
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const edge=Math.min(x,y,size-1-x,size-1-y),along=edge===x||edge===size-1-x?y:x
  const band=x%256
  const thread=(edge===5||edge===23||band===7)&&along%8<5
  const tape=edge<28||band<9
  seed=Math.imul(seed,1664525)+1013904223>>>0
  const glint=((x^y)&1?5:-5)+12*(seed/4294967296-.5)
  const k=(tape?.68:1)+.034*sin(x*.087+cos(.061*y))+.03*cos(y*.028+x*.045)+glint*.009
  const i=4*(y*size+x)
  data[i]=thread?201:43*k;data[i+1]=thread?190:109*k;data[i+2]=thread?159:126*k;data[i+3]=255
 }
 const tex=new T.DataTexture(data,size,size)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 return mat(0xffffff,{map:tex,bumpMap:tex,bumpScale:.0021,roughness:.63,side:T.DoubleSide})
}

// One sparse line batch per eave. The rivulets lie on actual moving cloth
// vertices, then separate into drops at the underside of the round batten.
function runoff(base,grid,nx,ny,w,low,id,state){
 const tracks=[],count=id==='A'?17:8
 const attr=grid.attributes.position,angle=base.rotation.x,c=cos(angle),s=sin(angle)
 const stride=nx+1
 // Convert an ordinary vertical fall in metres to the roof's tilted frame.
 const lipY=low-.011-.042*c,lipZ=.392+.042*s
 const lipHeight=base.position.y+lipY*c-lipZ*s
 for(let i=0;i<count;i++){
  const column=Math.round(nx*(i+.5+.32*sin(i*71.8))/(count+.11))
  const x=w*(column/nx-.5),houseX=base.position.x+x
  tracks.push({x,column,phase:(i*.618034+.34)%1,speed:1.17+.33*cos(7.1*i),
   reach:8+(i*7%9),gutter:Math.floor((houseX+4.49)/1.1225)+1,
   fall:lipHeight-(3.295-.012*houseX-.047)})
 }
 const segments=tracks.reduce((n,l)=>n+l.reach+5,0)
 const geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(segments*6),3).setUsage(T.DynamicDrawUsage)
 const dye=new T.BufferAttribute(new Float32Array(segments*8),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',xyz);geo.setAttribute('color',dye)
 const water=new T.LineSegments(geo,new T.LineBasicMaterial({
  color:0xd2ecff,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false
 }))
 water.name='Water at the hem '+id
 water.visible=water.frustumCulled=false
 base.add(water)
 let cursor=0,previous=-1,lastCourse=-1
 const point=(x,y,z,alpha)=>{
  xyz.setXYZ(cursor,x,y,z)
  dye.setXYZW(cursor++,1,1,1,alpha)
 }
 return (wet,t)=>{
  water.visible=wet
  if(!wet){previous=-1;return}
  const courses=state.build?.[id+'gutter']||0
  if(t>=previous&&t-previous<1/60&&courses===lastCourse)return
  cursor=0;previous=t;lastCourse=courses
  for(const q of tracks){
   const beat=t*q.speed+q.phase
   // Unequal ribbons with a soft glint running down the last folds.
   for(let k=0;k<q.reach;k++){
    const i=(ny-2-k)*stride+q.column
    const shimmer=.058+.27*pow(.5+.5*cos(2*PI*beat+k*.46),6)
    const alpha=shimmer*(1-k/q.reach)
    point(q.x,attr.getY(i),attr.getZ(i)+.004,alpha)
    point(q.x,attr.getY(i-stride),attr.getZ(i-stride)+.004,alpha)
   }
   const bead=.5+.5*sin(beat*2*PI)
   point(q.x,lipY,lipZ,.82)
   point(q.x,lipY-c*(.007+.026*bead),lipZ+s*(.007+.026*bead),.39)
   // Completed troughs catch the stream at the local fall of the larch
   // stave. Where a course is missing, the drops tumble past the eaves.
   const limit=courses>=q.gutter?q.fall:1.22
   const seconds=Math.sqrt(limit/4.905)
   for(let j=0;j<4;j++){
    const a=(t/(seconds*2.28)+q.phase+j*.256+.045*sin(j*7+q.phase*31))%1
    const b=Math.min(1,a*2.28),d=.016+(limit-.016)*b*b
    const length=Math.min(d,.01+.068*b)
    const drift=(.003+.006*q.phase)*b
    const power=a<.439?.77*(1-b**4)*(.68+.32*cos(5*q.phase+j)):0
    const x=q.x+.008*b*sin(beat+j)
    point(x,lipY-c*(d-length)+s*drift,lipZ+s*(d-length)+c*drift,.18*power)
    point(x,lipY-c*d+s*drift,lipZ+s*d+c*drift,power)
   }
  }
  xyz.needsUpdate=dye.needsUpdate=true
 }
}

function make(game,id,canvas,state){
 const A=id==='A'
 // Local X runs along the ridge, -Y down the pitch, +Z away from the slates.
 const base=group(game.scene.getObjectByName('Baita '+id),A?-1.30:2.53,5.52,0)
 base.rotation.x=-Math.atan(1/.687)
 base.translateZ(.007)
 base.name='Storm cover '+id
 const w=A?5.24:2.23,half=w/2,top=A?.006:-2.13,low=-4.15,span=top-low
 const oak=fibre(0xc18d64),copper=mat(0xd79a52,{metalness:.52,roughness:.4})
 const thread=fibre(0xffdfa3,true),tar=mat(0x1b4148),enamel=mat(0x396b72)
 const nx=A?96:52,ny=A?72:36
 const grid=new T.PlaneGeometry(w,span,nx,ny)
 const sheet=mesh(base,grid,canvas)
 const water=runoff(base,grid,nx,ny,w,low,id,state)
 sheet.frustumCulled=false
 const attr=grid.attributes.position,uv=grid.attributes.uv
 function bar(parent,y,z,length,r,m){
  const o=mesh(parent,new T.CylinderGeometry(r,r,length,24).rotateZ(PI/2),m)
  o.position.set(0,y,z);return o
 }
 function merged(parent,m,geos){
  const g=mergeGeometries(geos)
  for(const geo of geos)geo.dispose()
  return mesh(parent,g,m)
 }
 const bottom=group(base)
 bar(bottom,-.011,.392,w+.162,.039,oak)
 bar(base,top-.026,.397,w+.114,.034,oak)
 const scroll=bar(bottom,0,0,w,.12,enamel)
 const upper=[],lower=[],holes=[],wrap=[]
 for(let x=-half+.092,j=0;j<=(A?8:4);j++,x=-half+.092+j*(w-.184)/(A?8:4)){
  upper.push(new T.CylinderGeometry(.015,.018,.018,12).rotateX(PI/2).translate(x,top-.026,.431))
  lower.push(new T.CylinderGeometry(.016,.02,.016,12).rotateX(PI/2).translate(x,-.01,.43))
 }
 for(const side of [-1,1]){
  const x=side*(half-.104)
  lower.push(new T.TorusGeometry(.035,.008,8,24).translate(x,.089,.373))
  holes.push(new T.CylinderGeometry(.033,.034,.018,18).rotateX(PI/2).translate(x,.089,.367))
  lower.push(new T.CylinderGeometry(.043,.043,.045,18).rotateZ(PI/2).translate(side*(half+.046),-.011,.392))
  for(let i=0;i<5;i++)wrap.push(new T.TorusGeometry(.121,.004,6,42).rotateY(PI/2).translate(side*(half-.082-.008*i),0,0))
 }
 merged(base,copper,upper)
 merged(bottom,copper,lower)
 merged(bottom,tar,holes)
 const bindings=merged(bottom,thread,wrap)
 const cords=[]
 // Grommet-to-cleat drawstrings. The bight rides the player's pull,
 // spinning around a brass post as the canvas goes taut.
 for(const side of [-1,1]){
  const x=side*(half-.104)
  const eye=V(x,low+.089,.38),pin=V(side*(half-.672),low-.011,.467)
  const loose=V(side*(half-.20),low+.366,.437)
  const post=mesh(bottom,new T.CylinderGeometry(.021,.028,.115,16).rotateX(PI/2),copper)
  post.position.set(pin.x,-.011,.452)
  const cap=mesh(bottom,new T.CylinderGeometry(.03,.033,.017,24).rotateX(PI/2),copper)
  cap.position.set(pin.x,-.011,.506)
  const screw=mesh(bottom,new T.CylinderGeometry(.013,.016,.006,16).rotateX(PI/2),tar)
  screw.position.set(pin.x,-.011,.517)
  const loop=group(base)
  mesh(loop,new T.TorusGeometry(.047,.011,12,56),thread)
  const grip=group(loop,.068*side,-.024,0)
  grip.rotation.z=1.23*side
  mesh(grip,new T.CylinderGeometry(.015,.018,.078,18),tar)
  const braid=[]
  for(const y of [-.033,-.024,.027,.033])braid.push(new T.TorusGeometry(.017,.0025,6,20).rotateX(PI/2).translate(0,y,0))
  merged(grip,thread,braid)
  const line=new T.CatmullRomCurve3([eye.clone(),eye.clone().lerp(loose,.33),eye.clone().lerp(loose,.66),loose.clone()],false,'catmullrom',.74)
  const rope=mesh(base,new T.TubeGeometry(line,24,.009,8,false),thread)
  function pull(value){
   // Get fully over the cap before cinching down the shaft.
   loop.position.lerpVectors(loose,pin,Math.min(1,value/.8))
   loop.position.z+=.148*sin(PI*value)
   loop.rotation.z=side*value*.41
   const [a,b,c,d]=line.points
   d.copy(loop.position).add(V(side*.048,-.011,.002))
   b.lerpVectors(a,d,.24);c.lerpVectors(a,d,.77)
   b.x+=side*.024*(1-value);b.z+=.034+.036*(1-value)
   c.x+=side*.079*(1-value);c.z+=.02
   rope.geometry.dispose()
   rope.geometry=new T.TubeGeometry(line,24,.009,8,false)
  }
  pull(1)
  cords.push({pin,loose,pull,loop,rope,side})
 }
 let extent=1,secured=[1,1],active=false,last=-1,t=0
 const wind=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 function ripple(){
  const l=Math.max(.027,span*extent)
  for(let i=0;i<attr.count;i++){
   const u=(i%(nx+1))/nx,v=((i/(nx+1))|0)/ny
   const edge=4*v*(1-v),y=l*v,x=w*u
   const slack=1-(secured[0]*(1-u)+secured[1]*u)
   const crest=.5+.5*sin(12.8*x+1.8*sin(y*2.4+x*1.48)+.62*cos(x*7.43+y*4))
   const fold=.012*pow(crest,3)+.011*pow(.5+.5*sin(25*x+y*2.05),4)
   const side=Math.min(x,w-x),gather=pow(.5+.5*sin(31*side+7*y),3)*Math.max(0,1-side*.76)
   const breath=.5+.5*sin(2.75*x+y*3.35-t*1.75)
   const swell=.021+.023*breath+.011*sin(4.8*x+cos(y*1.56+t*.9))+.057*slack
   // Tension under the grommet and loop flattens the fabric locally.
   const restraint=clamp((side-.22)*3,0,1)+clamp((l-y-.068)*1.42,0,1)
   const height=.36+Math.min(1,restraint)*edge*(swell+fold+(.027+.031*slack)*gather)
   attr.setXYZ(i,x-half,top-y,height)
   uv.setY(i,1-y/span)
  }
  attr.needsUpdate=uv.needsUpdate=true;grid.computeVertexNormals()
 }
 function draw(p){
  extent=p;ripple()
  const d=.033+.101*Math.sqrt(1-p)
  bottom.position.y=top-Math.max(.027,span*p)
  scroll.visible=bindings.visible=p<.998
  scroll.position.set(0,.024,.42+d)
  bindings.position.copy(scroll.position)
  scroll.scale.set(1,d/.12,d/.12);bindings.scale.copy(scroll.scale)
  for(const c of cords)c.rope.visible=c.loop.visible=p>.998
  game.renderer.shadowMap.needsUpdate=true
 }
 draw(1)
 return {base,w,span,top,low,cords,draw,
  set active(a){active=a;base.visible=a},
  set(i,p){secured[i]=p;cords[i].pull(p);ripple()},
  sync(s){
   if(active)return
   const show=!!s.tarp?.[id]&&game.props.roofInUse!==id
   if(show&&!base.visible){
    this.set(0,1);this.set(1,1);draw(1)
   }
   base.visible=show
  },
  tick(time){
   if(!base.visible){water(false,time);return}
   if(wind&&time-last>=.059){last=t=time;ripple()}
   const wet=extent===1&&secured[0]===1&&secured[1]===1&&!!game.weather?.()?.rain&&!game.scene.overrideMaterial
   water(wet,wind?time:0)
  }
 }
}

export function tarps(game,state){
 const canvas=textile(),systems=game.props.tarps={A:make(game,'A',canvas,state),B:make(game,'B',canvas,state)}
 const sync=()=>{systems.A.sync(state);systems.B.sync(state)}
 sync()
 return {sync,tick(t){systems.A.tick(t);systems.B.tick(t)}}
}

export function cover(r){
 const id=r.id.at(-1),remove=!!r.state.tarp?.[id]
 const sys=r.game.props.tarps[id]
 const {base,top,low,cords}=sys
 sys.active=true
 r.cleanup(()=>{sys.active=false;sys.sync(r.state)})
 r.total=3
 sys.set(0,+remove);sys.set(1,+remove);sys.draw(+remove)
 const wide=(speed=.001)=>{
  const d=id==='A'?5.65:3.04,y=(top+low)/2
  r.view([.075*d,y-.44*d,d+.37],[0,y-.05,.37],54,base,speed)
 }
 const finish=()=>{
  r.earn()
  r.hint(remove?'The rafters are open to the light':'A dry corner for the next storm')
  wide(.59)
  r.tween(1.64,null,()=>r.finish())
 }
 function cord(i){
  const {pin,loose,side}=cords[i]
  const center=pin.clone().lerp(loose,.5)
  r.view(center.clone().add(V(side*.086,-.46,1.01)),center,48,base,.001)
  const hint=remove?'Slip the loop off the brass peg':'Pull the '+(i?'right':'left')+' loop over the brass peg'
  r.step({parent:base,from:remove?pin:loose,to:remove?loose:pin,hint,seconds:1.25,surface:'fibre',fx:'tie',
   move(p){sys.set(i,remove?1-p:p)},
   done(){if(!i)cord(1);else if(remove)roll();else finish()}
  })
 }
 function roll(){
  wide()
  const a=V(0,top-.035,.65),b=V(0,low,.431)
  r.step({parent:base,from:remove?b:a,to:remove?a:b,seconds:2.16,
   hint:remove?'Roll the canvas back to the ridge':'Draw the blue canvas down the slope',surface:'fibre',fx:'cloth',
   move(p){sys.draw(remove?1-p:p)},done(){if(remove)finish();else cord(0)}
  })
 }
 if(remove)cord(0);else roll()
}
