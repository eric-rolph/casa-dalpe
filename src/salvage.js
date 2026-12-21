import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {schistSurface} from './masonry.js'

const V=(...p)=>new T.Vector3(...p)
const sat=t=>Math.max(0,Math.min(1,t))
const ease=t=>t*t*(3-2*t)

// A dismantled section of the old canopy on two trestles in the stone yard.
// Local y=0 is the top of the battens. The old course is 43 mm thick.
export function salvage(r){
 const {state,root}=r
 const work=state.reclaim??={pried:false,taken:[]}
 let revealed=false
 r.detailStatus=()=>({pried:work.pried,taken:work.taken.slice(),revealed})
 root.position.set(-7.5,0,8.052)
 const pitch=.32,centre=-.38,deck=r.group([centre,.858,0])
 deck.rotation.x=pitch
 const world=p=>V(...p).applyAxisAngle(V(1,0,0),pitch).add(deck.position)
 const rack=V(.778,.75,.069),support=r.wood(0x996941),oak=r.wood(0xc19463)
 const dark=r.wood(0x66412d),iron=r.metal(0x524741),ochre=r.metal(0xb47c43)
 let seed=5301
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function post(x,y,z){
  const lo=r.ground(root.position.x+x,root.position.z+z)-.022
  r.box(support,[x,(lo+y)/2,z],[.085,y-lo,.085],.005)
 }
 for(const x of [-.605,.605]){
  r.box(support,[x,-.109,0],[.101,.124,.868],.006,deck)
  for(const z of [-.296,.296]){
   const foot=world([x,-.152,z])
   post(...foot.toArray())
   r.rod(dark,foot.clone().add(V(0,-.44,0)),world([x,-.11,-z*.57]),.033)
  }
 }
 for(const z of [-.284,-.08,.161,.319]){
  r.box(support,[0,-.024,z],[1.461,.048,.1],.004,deck)
  for(const x of [-.605,.605])r.rod(iron,[x,0,z],[x,.002,z],.009,.01,deck,7)
 }
 const pallet=r.group(rack)
 for(const x of [-.219,.219]){
  r.box(dark,[x,-.086,0],[.074,.086,.765],.006,pallet)
  for(const z of [-.276,.276])post(x+rack.x,rack.y-.122,z+rack.z)
 }
 for(let i=-2;i<=2;i++){
  r.box(i%2?support:oak,[0,-.022,i*.145],[.65,.044,.128],.005,pallet)
  for(const x of [-.219,.219])r.rod(iron,[x,0,i*.145],[x,.002,i*.145],.008,.007,pallet,7)
 }
 // Draw irregular lichen islands and fine frost pitting into a reusable
 // transparent skin. Leave a chipped border of bare schist around it.
 function ink(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  r.cleanup(()=>map.dispose())
  return r.mat(0xffffff,{map,transparent:true,depthWrite:false,roughness:1})
 }
 function tuft(q,x,y,scale,n){
  for(let i=0;i<n;i++){
   const t=rand()*6.283,d=rand()**.62,a=x+Math.cos(t)*d*scale,b=y+Math.sin(t)*d*scale*.69
   const sz=scale*(.021+.091*rand())*(1.17-d*.61)
   q.fillStyle=['#777e3a','#6e722e','#353f23','#919348','#5b6725','#48532d','#c9b459'][Math.floor(7*rand())]
   q.beginPath();q.ellipse(a,b,sz,sz*(.46+rand()*.5),rand()*5,0,Math.PI*2);q.fill()
  }
 }
 const coats=Array.from({length:3},(_,k)=>ink(384,512,q=>{
  for(let i=0;i<20;i++){
   const x=rand()*384,y=i%2?rand()*113:rand()*512
   tuft(q,x,y,9+rand()*(k===1?26:47),128)
  }
  for(let i=0;i<300;i++){
   q.fillStyle=i%3?'#dccb9499':'#303a2b8a'
   q.fillRect(rand()*384,rand()*512,1+rand()*2,.4+rand()*1.6)
  }
 }))
 const tones=[0xb4ad9d,0xd4ccbc,0xafaeb2,0xbcb5ac]
 const slate=tones.map(c=>r.mat(c,schistSurface(r.scene,'A')))
 const depth=.043
 function stone(i,w,d,key=i){
  // Constant horizontal bearing surfaces, with independently flaked
  // cleavage lines around the rim. Use the same grain as the cabin.
  const pos=[],rgb=[],uv=[],idx=[],edge=[],n=44
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,x=Math.cos(a),z=Math.sin(a)
   const breakage=Math.cos(a*3+key)*.021+Math.sin(a*5-key)*.026
   const squash=t=>Math.sign(t)*Math.pow(Math.abs(t),.47+key*.023)*(.902+.056*rand()+breakage)
   edge.push([squash(x)*w*.5,squash(z)*d*.5])
  }
  const bands=[[.942,0,.6],[1,.135,.88],[.979,.235,.43],[1,.38,1.19],[.997,.54,.85],[.983,.63,.51],[1,.739,1.08],[.963,.93,1.17],[.91,1,.93]]
  for(const [j,[s,y,c]] of bands.entries()){
   for(let k=0;k<n;k++){
    const [x,z]=edge[k],f=s+.016*(rand()-.5),v=depth*(y+(j===0||j===bands.length-1?0:(rand()-.5)*.074))
    const tone=c*(.87+.16*rand())
    pos.push(x*f,v,z*f);rgb.push(tone,tone,tone)
    uv.push(x*.92+.53*key,z*.92+(v-depth)*2+.21*key)
    if(j){
     const a=n*j+k,b=n*j+(k+1)%n
     idx.push(a-n,a,b,b,b-n,a-n)
    }
   }
  }
  const top=n*(bands.length-1)
  for(const offset of [0,top]){
   const start=pos.length/3,c=offset?1.1:.55
   pos.push(0,offset?depth:0,0);rgb.push(c,c,c);uv.push(.53*key,.21*key+(offset?0:-depth*2))
   for(let j=0;j<n;j++){
    const a=offset+j,b=offset+(j+1)%n
    if(offset)idx.push(start,b,a)
    else idx.push(start,a,b)
   }
  }
  const geo=new T.BufferGeometry()
  for(const [k,a,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n))
  geo.setIndex(idx);geo.computeVertexNormals()
  const piece=r.mesh(geo,slate[i])
  piece.name='Recovered schist '+(i+1)
  const lichens=r.mesh(new T.PlaneGeometry(w*.676,d*.678),coats[key%3],[0,depth+.00065,0],piece)
  lichens.rotation.set(-Math.PI*.5,0,key%2?Math.PI:0)
  lichens.scale.x=key>2?-1:1
  if(key===3){lichens.scale.y=.32;lichens.position.z=.15}
  return piece
 }
 const widths=[.446,.426,.468]
 const slabs=widths.map((w,i)=>stone(i,w,[.602,.561,.625][i]))
 const base=i=>world([(i-1)*.471,depth,0])
 const finish=i=>rack.clone().add(V((i-1)*.012,depth*i,(1-i)*.018))
 for(let i=0;i<3;i++){
  const lower=stone(3,.472,.641,[5,3,4][i])
  deck.add(lower);lower.position.set((i-1)*.471,0,0)
  const j=work.taken.indexOf(i)
  slabs[i].position.copy(j<0?base(i):finish(j))
  slabs[i].rotation.set(j<0?pitch:0,j<0?.019*(i-1):.047*(1-j),0)
 }

 // Two chisel cuts, one in shadow and a thin one catching the light,
 // follow a mason's hand-scratched figures on the lower course.
 const year=ink(768,288,q=>{
  const figures=[
   [[0,24],[22,3],[19,80]],
   [[20,40],[4,25],[7,7],[23,0],[39,6],[41,21],[24,39],[4,57],[7,75],[22,82],[41,71],[40,55],[20,40]],
   [[0,4],[41,1],[14,80]],[[4,80],[26,76],[41,61],[39,42],[26,34],[2,39],[4,6],[40,0]]
  ]
  q.scale(3,3);q.lineJoin='round'
  for(const [color,dy,weight] of [['#f6e4bb',1.5,5.3],['#312823',0,5],['#17120d',-.8,2.1]]){
   q.strokeStyle=color;q.lineWidth=weight
   figures.forEach((line,i)=>{
    q.beginPath()
    line.forEach(([x,y],j)=>q[j?'lineTo':'moveTo'](12+62*i+x,7+dy+y+2*Math.sin(i*8)))
    q.stroke()
   })
  }
 })
 const date=r.mesh(new T.PlaneGeometry(.268,.099),year,[0,depth+.0014,0],deck)
 date.rotation.x=-Math.PI/2;date.renderOrder=3
 const moss=ink(752,320,q=>{
  for(let i=0;i<196;i++){
   const x=53+rand()*646
   const y=157+Math.sin(x*.013)*14+(rand()-.5)*(.62+.46*Math.sin(.0042*x))*174
   tuft(q,x,y,38+rand()*28,167)
  }
 })
 const patch=r.mesh(new T.PlaneGeometry(.368,.159),moss,[0,depth+.002,0],deck)
 patch.rotation.x=-Math.PI/2;patch.renderOrder=4
 const crumbs=[]
 for(let i=0;i<29;i++){
   const piece=r.mesh(new T.IcosahedronGeometry(.002+rand()*.005,0),i%2?0x718231:0x4a5523,[(rand()-.5)*.314,depth+.005,(rand()-.5)*.109],deck)
   crumbs.push([piece,piece.position.clone()])
 }
 const brush=r.group([0,0,0],deck)
 brush.visible=false
 r.box(oak,[0,.047,0],[.039,.049,.172],.012,brush)
 const fibers=[]
 for(let i=0;i<6;i++)for(let j=0;j<28;j++){
  const x=.006*(i-2.5),z=.00537*(j-13.5)
  const g=new T.CylinderGeometry(.0029,.0034,.024,5)
  g.rotateZ(-.34*rand());g.translate(x,.012,z)
  const col=new T.Color([0xa87e42,0xd8b46d,0xbe9755][(i+2*j)%3])
  const colors=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
  for(let k=0;k<colors.count;k++)colors.setXYZ(k,col.r,col.g,col.b)
  g.setAttribute('color',colors)
  fibers.push(g)
 }
 r.mesh(mergeGeometries(fibers),r.mat(0xffffff,{vertexColors:true}),[0,0,0],brush)
 fibers.forEach(g=>g.dispose())
 for(const z of [-.06,.06])r.rod(ochre,[0,.071,z],[0,.073,z],.006,.005,brush)
 function discovery(){
  brush.visible=true
  r.view([0,.685,.39],[0,.045,.012],44,deck,.001)
  let passed=0
  r.step({parent:deck,from:[-.184,.073,0],to:[.184,.073,0],surface:'moss',
   hint:'Brush the moss from the stone underneath',seconds:1.48,
   move(t){
    const x=.368*(t-.5)
    brush.position.set(x,depth+.001,Math.sin(7*t)*.004)
    brush.rotation.z=-.078*Math.sin(Math.PI*t)
    passed=Math.max(t,passed)
    patch.visible=passed<1
    patch.scale.x=1-passed;patch.position.x=.184*passed
    moss.map.offset.x=passed;moss.map.repeat.x=1-passed
    for(const [p,v] of crumbs){
     const shore=.178+.028*Math.sin(75*v.z)
     const u=sat((passed*.368-.16-v.x)/(shore-v.x))
     p.position.copy(v).add(V((shore-v.x)*u,.011*Math.sin(u*Math.PI),v.z*.78*u))
     p.rotation.z=-u*11
     if(p.position.x>.204)p.position.y-=.46*(p.position.x-.204)
    }
   },done(){
    revealed=true;state.reclaim=null;r.earn()
    r.hint('1875   ·   The same year as the lintel at Casa del Sole')
    r.sound('success',.55)
    r.tween(2.7,t=>{
     const u=ease(sat(t*4))
     brush.position.y=depth+.001+.202*u
     brush.position.x=.184+.35*u
    },()=>r.finish())
   }})
 }
 function stack(){
  if(work.taken.length===3){discovery();return}
  const slot=work.taken.length
  const to=finish(slot)
  const choices=slabs.flatMap((slate,i)=>work.taken.includes(i)?[]:[{
    i,slate,from:base(i),to,label:'Set it on the pallet   ·   '+Math.round(widths[i]*100)+' cm'
  }])
  let q=choices[0],raised=false
  r.step({mode:'place',surface:'roof',grips:true,choices:()=>choices,choose:s=>q=s,
   from:q.from,to,hint:'Lift any loose slate onto the pallet',seconds:1.12,
   move(t,delta){
    const lift=sat(Math.min(t,1-t)*6)
    const h=.135*Math.sin(Math.PI*t)+.073*lift
    if(!raised&&h>.057){r.sound('schistLift',.56,{pan:q.from.x*.78});raised=true}
    if(t===0&&!delta)raised=false
    q.slate.position.lerpVectors(q.from,to,t)
    if(delta)q.slate.position.add(delta)
    q.slate.position.y+=h
    q.slate.rotation.set(pitch*(1-ease(t)),.019*(q.i-1)*(1-t)+.047*(1-slot)*t,-.054*Math.sin(t*Math.PI))
   },done(){
    work.taken.push(q.i);r.save()
    r.sound(slot?'schist':'pallet',.74,{width:widths[q.i],pan:.52,stack:slot+1})
    r.game.renderer.shadowMap.needsUpdate=true
    if(slot===2)r.tween(.41,null,stack)
    else stack()
   }})
 }
 r.offset=(work.pried?1:0)+work.taken.length
 r.total=5-r.offset
 const aspect=r.camera.aspect
 const f=Math.max(1,.51/aspect)+(aspect<1.47?.105:0)
 r.view([.034,1+1.109*f,.12+1.36*f],[.02,.79,.115],48,root,.001)
 r.light([.56,1.96,1.22],1.07,3)
 if(work.pried){stack();return}
 const lath=r.group([0,.086,.227],deck)
 r.box(support,[0,.031,0],[1.386,.034,.076],.005,lath)
 for(const side of [-1,1])r.box(support,[side*.36,.007,0],[.666,.014,.076],.002,lath)
 for(const x of [-.628,.626]){
  r.rod(iron,[x,-.012,0],[x,.051,0],.007,.006,lath)
  r.rod(iron,[x,.048,0],[x,.053,0],.013,.013,lath,7)
 }
 const fulcrum=V(0,.106,.344)
 r.box(dark,[0,.045,.348],[.117,.09,.047],.006,deck)
 r.rod(iron,[-.075,.092,.344],[.075,.092,.344],.013,.013,deck)
 const bar=r.group(fulcrum,deck)
 r.box(iron,[0,-.013,-.089],[.041,.014,.107],.003,bar)
 // Give the lever a longer crank on a narrow screen. Grip and gesture
 // share the same arc about the fulcrum, even on a 320 px wide phone.
 const handle=(y,z)=>V(0,(y+.013)*(aspect<1?1.394:1)-.013,z)
 r.rod(iron,handle(-.013,-.046),handle(.162,.166),.015,.016,bar)
 r.rod(ochre,handle(.151,.153),handle(.179,.186),.021,.021,bar)
 r.rod(dark,handle(.171,.177),handle(.307,.34),.021,.026,bar)
 r.rod(ochre,handle(.302,.333),handle(.312,.346),.027,.027,bar)
 const pin=V(0,-.013,-.117),axis=V(1,0,0),end=handle(.278,.305)
 let creak=false
 r.step({parent:deck,mode:'drag',from:end.clone().add(fulcrum),
  to:end.clone().applyAxisAngle(axis,.965).add(fulcrum),
  hint:'Press the iron down to lift the old lath',fx:'pin',seconds:1.24,
  move(t){
   bar.rotation.x=.965*t
   lath.position.copy(pin).applyAxisAngle(axis,bar.rotation.x).add(fulcrum)
   lath.position.y-=.007
   if(t>.29&&!creak){creak=true;r.sound('lath',.62)}
  },done(){
   work.pried=true;r.save()
   const start=lath.position.clone()
   r.tween(.49,t=>{
    lath.position.copy(start).add(V(-1.98*t*t,.16*Math.sin(t*Math.PI),.31*t))
    lath.rotation.y=-.17*t
    bar.position.z=fulcrum.z+.91*t
    bar.position.y=fulcrum.y-.44*t
   },()=>{lath.visible=false;bar.visible=false;stack()})
  }})
}
