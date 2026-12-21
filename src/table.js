import {picnicJar} from './conserva.js'
import {relishes,broths} from './seedling.js'
import {readBed} from './terraces.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {tableLoaf} from './bread.js'
import {caller,visitors} from './life.js'
import {friction} from './sound.js'

const {PI,cos,sin,hypot}=Math
const today=s=>caller(s)>=0?caller(s)%3:s.sharedDay===s.day?s.sharedWith:(s.shared||0)%3
export const neighbor=s=>visitors[today(s)][0]
const notes=[
 ['The mill wheel used to wake the whole valley on baking day.','My mother marked her loaf with two cuts so she knew it in the village oven.','In winter we carried bread home inside our coats.'],
 ['They paid the roofers in bread and cheese. I think you still can.','I brought a few offcuts. That dry larch catches on the first spark.','When the ridge went up, they tied a sprig of fir to it.'],
 ['The bees spend all morning on the purple thyme up here.','The little blue flowers close before it rains. Have a look tomorrow.','Crush a leaf of wild mint. You can smell it all the way down the track.']
]
const gardenTalk=[
 'Those tomatoes would be lovely on the heel of this loaf.',
 'I used to pull the smallest carrots first. I never could wait.',
 'My father grilled red chicory right on the coals.',
 null,
 'My mother used beet juice to dye her Easter eggs.',
 'Save the tops of the turnips. They make a fine soup.',
 'I like a radish sliced so thin you can see the knife through it.',
 'We roast aubergines in the embers after the bread comes out.',
 'Have you tried roasting those peppers on a fork over the fire?',
 'We used to race to pick the first courgette flowers.',
 'My kitchen windowsill is just wide enough for a pumpkin.',
 'That fennel smells like the biscuits my aunt made for market day.',
 'When I smell leeks cooking, I always think of the old inn.'
]
export function shareResult(s){
 const i=today(s),name=neighbor(s)
 const memories=s.stories??=[0,0,0]
 const berry=s.spread?.berry
 const preserve=s.spread?.jar
 if(preserve!=null&&s.jars?.includes(preserve)){
   s.jars.splice(s.jars.lastIndexOf(preserve),1)
   s.sharedJars=(s.sharedJars||0)+1
 }
 if(berry&&s.pantry[berry]>=1)s.pantry[berry]--
 s.sharedDay=s.day;s.sharedWith=i;s.shared=(s.shared||0)+1;s.loaves--
 const gift=['Chestnuts',null,'Mountain thyme'][i]
 if(gift)s.pantry[gift]=(s.pantry[gift]||0)+1
 else s.wood=(s.wood||0)+3
 const latest=readBed(s,s.recentRow||'garden').lastBasket
 const basket=latest?.join(',')
 const fromGarden=preserve!=null?gardenTalk[preserve]:basket&&basket!==s.basketTold&&gardenTalk[latest[0]]
 if(fromGarden)s.basketTold=basket
 const line=fromGarden||notes[i][memories[i]++%3]
 s.lastStory={name,line,gift:gift||'Three larch logs',topping:s.spread?.name}
 delete s.spread
 return 'Bread with '+name+'. “'+line+'”  ·  '+s.lastStory.gift
}

// Only build the cut loaf on the first baking day.
export function picnic(game,s){
 let board
 return ()=>{
   const {props,scene}=game
   const show=!!s.loaves&&!props.tableInUse&&props.sharing==null
   if(show&&!board){
    board=new T.Group()
    board.name='Bread for the table'
    const wood=new T.MeshStandardMaterial({color:0xa36233,roughness:.8})
    const tray=new T.Mesh(new RoundedBoxGeometry(.392,.021,.365,2,.009),wood)
    tray.castShadow=tray.receiveShadow=true;tray.position.y=.011;board.add(tray)
    const bread=tableLoaf()
    bread.position.set(0,.022,-.013);bread.scale.setScalar(.78);board.add(bread)
    board.position.set(5.898,.883,6.052);board.rotation.y=.068;scene.add(board)
    game.renderer.shadowMap.needsUpdate=true
   }
   if(show)board.children[1].userData.score?.(s.breadPattern)
   if(board)board.visible=show
 }
}
const flavors=[
 ['Rose hips','Rose hip jelly','#b13216'],['Lingonberries','Lingonberry preserve','#ad1737'],
 ['Wild strawberry','Strawberry jam','#ba2721'],['Raspberries','Raspberry jam','#a61845']
]
function topping(s,index){
 // Older saves remember a name and brush strokes, but no ingredient.
 // If the cook used the reserved fruit in between visits, keep the strokes.
 const honey={name:'Chestnut honey',color:'#c9760b',berry:null}
 const jar=s.spread?.rows?s.spread.jar:s.jars?.at(-1)
 if(jar!=null&&s.jars?.includes(jar))return {jar,name:relishes[jar],color:'#'+broths[jar].toString(16).padStart(6,'0')}
 if(s.spread?.rows){
   const fruit=flavors.find(([,name])=>name===s.spread.name)
   if(!fruit||!(s.pantry[fruit[0]]>=1))return honey
   const [berry,name,color]=fruit
   return {name,color,berry}
 }
 for(let j=0;j<4;j++){
   const [berry,name,color]=flavors[(index-j+4)%4]
   if(s.pantry[berry]>=1)return {name,color,berry}
 }
 return honey
}

export function share(r){
 const {layer,state:s,root,camera}=r
 const who=neighbor(s),data={...topping(s,r.game.weather().index),rows:s.spread?.rows||''}
 if(data.rows)s.spread=data
 r.game.props.sharing=today(s)
 const visit=r.scene.userData.breadVisit={slide:0,seconds:-1}
 r.cleanup(()=>{delete r.game.props.sharing;delete r.scene.userData.breadVisit})
 r.hide(r.scene.getObjectByName('Old notebook'))
 root.position.set(5.26,.883,6.02);root.rotation.y=PI
 r.view([.025,.565,.514],[0,.029,.112],42,root,.001)
 r.light([-.42,.5,.35],.41,1.52)
 const foot=[0,0,.113],plate=r.group(foot)
 function lathe(m,points,parent,at=[0,0,0]){
   return r.mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),80),m,at,parent)
 }
 function ring(m,rad,y,w,parent){
  const o=r.mesh(new T.TorusGeometry(rad,w,7,80),m,[0,y,0],parent);o.rotation.x=PI/2
 }
 const glaze=r.mat(0x25666a,{roughness:.34}),cream=r.mat(0xffe9b6),gold=r.metal(0xca882b)
 lathe(glaze,[[0,.004],[.075,.004],[.078,.0005],[.083,.0005],[.087,.004],[.121,.009],[.145,.025],[.148,.03],[.146,.032],[.141,.031],[.116,.016],[.108,.015],[0,.015]],plate)
 ring(cream,.146,.031,.0014,plate);ring(cream,.132,.0259,.00083,plate)
 for(let i=0;i<36;i++){
   const a=i*PI/18
   const e=r.sphere(cream,[.137*cos(a),.0283,.137*sin(a)],[.002,.0013,.0037],plate)
   e.rotation.y=-a
 }
 const pot=r.group([-.227,0,.097])
 const fromJar=data.jar!=null
 const filling=fromJar?picnicJar(pot,data.jar):null
 if(!fromJar){
   lathe(glaze,[[0,0],[.049,0],[.057,.012],[.057,.073],[.049,.086],[.052,.093],[.051,.098],[.045,.098],[.044,.087],[.048,.069],[0,.03]],pot)
   ring(cream,.05,.097,.0028,pot);ring(cream,.057,.059,.0013,pot);ring(cream,.057,.023,.001,pot)
 }
 const top=fromJar?.106:.083
 const sweet=r.mat(data.color,{roughness:.25})
 const surfaceGroup=r.group([0,0,0],pot)
 r.sphere(sweet,[0,top,0],[.043,.009,.043],surfaceGroup)
 const stem=r.rod(gold,[-.01,top+.005,0],[-.049,top+.078,-.032],.0034,.0047,pot)
 stem.castShadow=false
 const seed=r.mat(0xffdb8b)
 for(let i=0;i<15;i++){
   const a=i*2.4,d=Math.sqrt(i/15)*.043
   r.sphere(seed,[d*cos(a),top+.009-d*.048,d*sin(a)],[.0012,.0006,.0007],surfaceGroup)
 }
 const W=100,H=64
 const c=document.createElement('canvas');c.width=600;c.height=384
 const q=c.getContext('2d'),map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 r.cleanup(()=>map.dispose())
 let roll=952911
 const random=()=>((roll=Math.imul(roll,1664525)+1013904223>>>0)/4294967296)
 q.fillStyle='#f4d18b';q.fillRect(0,0,600,384)
 for(let i=0;i<6800;i++){
  const x=random()*600,y=random()*384,a=.4+random()**10*10
  q.beginPath();q.ellipse(x,y,a,a*(.42+random()*.6),random()*3,0,2*PI)
  q.fillStyle=i%4?'#a8551c71':'#fffaebcf';q.fill()
  if(a>3){q.strokeStyle='#fff0bcaa';q.lineWidth=a*.22;q.stroke()}
 }
 const shape=new T.Shape()
 for(let i=0;i<=92;i++){
  const a=i*PI/46,p=Math.pow(Math.abs(cos(a)),.76)*Math.sign(cos(a)),b=Math.pow(Math.abs(sin(a)),.73)*Math.sign(sin(a))
  const u=.111*p*(1+.024*sin(a*9)),v=.068*b*(1+.046*sin(5*a)+.017*cos(13*a))
  if(i)shape.lineTo(u,v);else shape.moveTo(u,v)
 }
 shape.closePath()
 const slice=r.group([0,0,0],plate)
 const crust=r.mesh(new T.ExtrudeGeometry(shape,{depth:.018,bevelThickness:.0035,bevelSize:.004,bevelSegments:3}),r.mat(0xad5222),[0,.019,0],slice)
 crust.rotation.x=-PI/2
 const face=new T.ShapeGeometry(shape)
 const pos=face.attributes.position,uv=face.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/.232,.5+pos.getY(i)/.148)
 const toast=r.mesh(face,r.mat(0xfff5e8,{map,bumpMap:map,bumpScale:.0018,roughness:.38}),[0,.04065,0],slice)
 toast.rotation.x=-PI/2
 const knife=r.group()
 const blade=r.metal(0xded5c2)
 r.box(blade,[.041,.001,.013],[.106,.003,.023],.0014,knife)
 r.sphere(blade,[-.012,.001,.013],[.012,.0014,.0114],knife)
 r.box(r.wood(0x874322),[.154,.003,.013],[.122,.012,.022],.006,knife)
 for(const x of [.106,.178])r.rod(gold,[x,.007,.013],[x,.0093,.013],.0026,.0026,knife)
 r.sphere(sweet,[0,.005,.012],[.019,.004,.011],knife)
 knife.rotation.order='YXZ';knife.rotation.y=-.62;knife.rotation.z=.16
 // Microrelief of the preserve. One gridded surface rises out of the
 // bread behind the knife. Feather the wet edge over a few millimetres.
 const jamGeo=new T.PlaneGeometry(.232,.148,100,64)
 const jp=jamGeo.attributes.position
 const tint=new T.Color(data.color)
 const surface=r.mat(tint,{roughness:.155,vertexColors:true,metalness:.034})
 const jam=r.mesh(jamGeo,surface,[0,.04038,0],slice);jam.rotation.x=-PI/2
 const rgb=new T.BufferAttribute(new Float32Array(jp.count*3),3)
 jamGeo.setAttribute('color',rgb)
 for(let i=0;i<jp.count;i++){
  const x=i%101,y=Math.floor(i/101),k=sin(i*178.57)*823.32,noise=k-Math.floor(k)
  const t=.83+noise*.24+.19*cos(x*.183+sin(y*.519)*1.6+y*.34)
  rgb.setXYZ(i,t,noise>.982?t*3.6:t,noise>.982?t*3:t)
 }
 const triangles=jamGeo.index.array.slice()
 jamGeo.index.setUsage(T.DynamicDrawUsage)
 function relief(){
  for(let i=0;i<jp.count;i++){
    const x=i%101,y=Math.floor(i/101),a=x+y*100
    const filled=(ink[a]===1)+(ink[a-1]===1)+(ink[a-100]===1)+(ink[a-101]===1)
    const h=.002+.00038*sin(y*.9+sin(x*.32))+.00022*cos(x*.56+y*.78)+.00014*sin(i*3.011)
    jp.setZ(i,filled*h*.25)
  }
  // Recompute the soft edge on the complete grid. Submit only the
  // triangles touched by the knife, including the sloping perimeter.
  const faces=jamGeo.index
  faces.array.set(triangles)
  jp.needsUpdate=true;jamGeo.computeVertexNormals()
  let count=0
  for(let j=0;j<triangles.length;j+=3){
    const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
    if(jp.getZ(a)+jp.getZ(b)+jp.getZ(c)<=0)continue
    faces.array[count++]=a;faces.array[count++]=b;faces.array[count++]=c
  }
  faces.needsUpdate=true;jamGeo.setDrawRange(0,count)
 }
 const ink=new Uint8Array(W*H),swish=friction('fibre')
 let valid=0,filled=0,handle=null,last=null,active=false,progress=0,served=false
 const width=.232,depth=.148
 const draw=(i,j)=>{
   q.fillStyle=data.color
   q.beginPath();q.arc(i*6+3,j*6+3,4.5+.79*sin(i*1.73+j*3.3),0,2*PI);q.fill()
   const t=sin(i*12.9898+j*78.233)*43758.55,k=t-Math.floor(t)
   const streak=cos(i*.154+j*.55+4*sin(i*.1))*sin(j*.38+i*.12)
   q.fillStyle=streak>.56?'#ffe98527':streak<-.25?'#38101335':'#420d1211'
   q.fillRect(i*6,j*6,6,6)
   q.fillStyle=k>.976?'#ffd482b3':k>.78?'#ffcc6552':'#56080929'
   q.beginPath();q.ellipse(i*6+3,j*6+3,k>.97?2:4,1.7,k*.5,0,PI*2);q.fill()
 }
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  if(((i+.5-W/2)/47)**2+((j+.5-H/2)/29)**2<=1)valid++
  else ink[i+j*W]=2
 }
 if(data.rows&&data.rows.length===ink.length/4)for(let i=0;i<ink.length;i++)if(!ink[i]&&((data.rows.charCodeAt(i>>2)-48)>>(i%4)&1)){draw(i%W,i/W|0);ink[i]=1;filled++}
 relief()
 function store(){
   if(!filled)return
   let out=''
   for(let i=0;i<ink.length;i+=4){
    let b=0
    for(let j=0;j<4;j++)b|=(ink[i+j]===1?1:0)<<j
    out+=String.fromCharCode(48+b)
   }
   data.rows=out;s.spread=data;r.save()
 }
 function update(){
  // Derive the level from the same coverage mask that is saved on release.
  if(filling){
    const taken=Math.min(1,filled/(.78*valid))
    filling.scale.y=.94*(1-.66*taken)
    surfaceGroup.position.y=-.064*taken
    stem.position.y=-.021*taken
  }
  layer.querySelector('small').textContent=data.name+'  /  '+(data.jar!=null?'From the garden shelf':data.berry?'1 × '+data.berry+' from the pantry':filled?'Spreading by hand':'A place for two')
  layer.querySelector('.track b').style.width=Math.min(100,100*filled/(.78*valid))+'%'
 }
 const caption='Spread the '+data.name.toLowerCase()+(matchMedia('(pointer:coarse)').matches?' on the bread':' · or hold Space')
 r.hint(caption);update()
 const parked=()=>knife.position.set(.172,.013,.102)
 parked()
 const V=(...a)=>new T.Vector3(...a)
 const ray=new T.Raycaster()
 const project=(x,z)=>{
  const pt=root.localToWorld(V(x,.041,z+.113)).project(camera)
  return [(pt.x+1)*innerWidth*.5,(1-pt.y)*innerHeight*.5]
 }
 r.detailStatus=()=>active?{spread:true,served,flavor:data.name,seconds:visit.seconds}:{mode:'spread',hint:caption,ready:true,flavor:data.name,coverage:filled/valid,level:filling?.scale.y,paths:[-.045,0,.045].map(z=>[-.088,.088].map(x=>project(x,z)))}
 function pass(){
   active=true;swish.stop();knife.visible=false
   // Let the soft spread settle into the edge of the slice.
   const missed=[]
   for(let i=0;i<ink.length;i++)if(!ink[i])missed.push(i)
   let edge=0
   r.tween(.42,u=>{
    while(edge<missed.length*u){
     const a=missed[edge++];ink[a]=1;draw(a%W,a/W|0)
    }
    map.needsUpdate=true;relief()
   })
   r.view([0,.508,.62],[.015,.072,-.025],48,root,.44)
   const end=[.026,0,-.218]
   r.offset=1;r.total=1
   r.step({from:foot,to:end,mode:'place',hint:'Slide the plate across to '+who,fx:'bowl',
    move(t,d){visit.slide=t;plate.position.fromArray(foot).lerp(V(...end),t);if(d){plate.position.x+=d.x;plate.position.z+=d.z}},
    done(){
     r.earn();r.hint('A quiet moment with '+who)
     // The same piece of bread, with the player's strokes, leaves the
     // plate. Guide the mitten to the crust and the opposite edge to the lips.
     visit.taste=(time,lips)=>{
       const ease=(a,b)=>T.MathUtils.smoothstep(time,a,b)
       const grab=ease(1.22,1.91)-ease(4.84,5.54)
       const rise=ease(1.97,3.32)-ease(3.77,4.8)
       if(grab<=0)return
       const lift=plate.worldToLocal(lips)
       slice.rotation.set(-.27*rise,-.41*rise,.13*rise,'YXZ')
       const mouth=V(.002,.039,-.067).applyQuaternion(slice.quaternion)
       slice.position.copy(lift).sub(mouth).multiplyScalar(rise)
       slice.position.y+=.051*sin(PI*rise)
       slice.position.x+=.048*sin(PI*rise)
       return {grip:slice.localToWorld(V(.11,.046,.007)),grab,raise:rise}
     }
     r.tween(5.58,u=>{
      visit.seconds=5.58*u
      const pull=T.MathUtils.smoothstep(visit.seconds,.8,1.19)
      plate.position.set(end[0]-.018*pull,0,end[2]-.049*pull)
      plate.rotation.y=.075*pull
     })
     r.view([.71,.53,.64],[-.195,.27,-.62],44,root,1.22)
     r.tween(1.23,null,()=>{
      served=true
      layer.classList.add('byTheTable')
      layer.querySelector('small').textContent=who+' left you '+s.lastStory.gift.toLowerCase()
      layer.querySelector('h2').textContent='“'+s.lastStory.line+'”'
      r.hint(matchMedia('(pointer:coarse)').matches?'Tap to get up':'Click or press Space to get up')
     })
    }})
 }
 function sweep(x,z){
   if(active)return
   x=T.MathUtils.clamp(x,-.119,.119);z=T.MathUtils.clamp(z,-.08,.08)
   knife.position.set(x+.007,.044,z+.103)
   const dx=x-(last?.x??x),dz=z-(last?.z??z)
   const len=dx*dx+dz*dz,dot=.026+.0018*cos(79*x+58*z)
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=i+j*W
    if(ink[k])continue
    const a=((i+.5)/W-.5)*width-x,b=((j+.5)/H-.5)*depth-z
    const f=T.MathUtils.clamp(-(a*dx+b*dz)/(len||1),0,1)
    if((a+dx*f)**2+(b+dz*f)**2>dot**2)continue
    draw(i,j);ink[k]=1;filled++
   }
   last={x,z};swish.slide('cloth',Math.sqrt(len)*.8,x*4,.45)
   map.needsUpdate=true;relief();update()
   if(filled>=valid*.78){stop();pass()}
 }
 function stop(){
   if(handle!=null&&!active)store()
   handle=null;last=null;swish.stop();layer.classList.remove('held')
 }
 const controller=new AbortController()
 const on=(where,type,fn)=>where.addEventListener(type,fn,{signal:controller.signal})
 function input(e){
   if(e.target.closest('button'))return
   if(served&&e.type==='pointerdown'){r.finish();return}
   if(active)return
   if(e.type==='pointerdown'){
    if(e.button!==0||handle!=null)return
    handle=e.pointerId;layer.setPointerCapture(handle);layer.classList.add('held')
   }
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
   const at=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-.924),V())
   if(!at)return
   const p=root.worldToLocal(at)
   if(handle===e.pointerId)sweep(p.x,p.z-.113)
   else if(handle==null&&e.pointerType!=='touch'&&Math.abs(p.x)<.153&&Math.abs(p.z-.113)<.109)knife.position.set(p.x+.006,.043,p.z-.01)
 }
 on(layer,'pointerdown',input);on(layer,'pointermove',input)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(layer,event,e=>{if(handle===e.pointerId)stop()})
 on(window,'blur',stop)
 on(window,'keydown',e=>{if(served&&!e.repeat&&e.code==='Space'){e.preventDefault();r.finish();return}if(e.code==='Space'&&!e.repeat&&!active&&handle==null){e.preventDefault();handle='Space'}})
 on(window,'keyup',e=>{if(e.code==='Space'&&handle==='Space')stop()})
 r.update((t,dt)=>{
   if(active||handle!=='Space')return
   progress=(progress+dt*1.2)%4
   const i=progress|0
   sweep(-.097*cos(progress*PI),-.051+i*.034)

 })
 r.cleanup(()=>{controller.abort();stop()})
 if(filled>=valid*.78)pass()
}
