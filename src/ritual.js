import * as T from 'three'
import {tableHand} from './sleeve.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Local coordinates belong to the host's tabletop. Nothing here spends a saved drink.
export function ritual({root,sound,caption}){
 const {sin,cos,PI,hypot,exp}=Math, TAU=2*PI
 const sat=v=>Math.min(1,Math.max(0,v)),V=(...a)=>new T.Vector3(...a)
 const smooth=u=>sat(u)**2*(3-2*sat(u))
 let seed=92654,time=0,cheers=-10,struck=true
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const mix=(a,b,f)=>a+(b-a)*f
 const guests=[],active=new Map(),vapor=[]
 function group(p,x=0,y=0,z=0){
  const q=new T.Group();p.add(q);q.position.set(x,y,z);return q
 }
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra})
 function mesh(p,geo,m,x=0,y=0,z=0){
  const q=new T.Mesh(geo,m);q.position.set(x,y,z);p.add(q)
  q.castShadow=q.receiveShadow=!m.transparent
  return q
 }
 function oval(p,m,x,y,z,w,h,d,segments=10){
  const geo=new T.SphereGeometry(1,segments,segments>14?10:6)
  return mesh(p,geo.scale(w,h,d),m,x,y,z)
 }
 function loop(p,m,r,h,w){
  return mesh(p,new T.TorusGeometry(r,w,6,64).rotateX(PI/2),m,0,h)
 }
 function lathe(p,m,pts,n=64){
  return mesh(p,new T.LatheGeometry(pts.map(pt=>new T.Vector2(...pt)),n),m)
 }
 function tube(p,m,pts,w){
  const path=new T.CatmullRomCurve3(pts.map(pt=>V(...pt)))
  return mesh(p,new T.TubeGeometry(path,24,w,10,false),m)
 }
 // Bake fixed accents so gilding, seams and crumbs don't cost a draw call each.
 function join(p){
  const sets=new Map()
  for(const o of p.children)if(o.isMesh&&!o.material.transparent){
   if(!sets.has(o.material))sets.set(o.material,[])
   sets.get(o.material).push(o)
  }
  for(const [m,list] of sets)if(list.length>1){
   const parts=list.map(o=>{
    o.updateMatrix();o.geometry.applyMatrix4(o.matrix);p.remove(o)
    return o.geometry
   })
   mesh(p,mergeGeometries(parts),m)
   for(const g of parts)g.dispose()
  }
 }
 function texture(n,sample){
  const data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)data.set(sample(i/n,j/n,i,j),4*(j*n+i))
  const t=new T.DataTexture(data,n,n)
  t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  return t
 }
 const weave=texture(256,(u,v,i,j)=>{
  const edge=Math.min(u,1-u)
  const stripe=Math.abs(edge-.081)<.013||Math.abs(edge-.109)<.004||Math.abs(edge-.041)<.003
  const n=228+rand()*14+7*sin(i*PI*.5)*cos(j*PI*.5)
  return stripe?[117,78,64,255]:[n,n*.944,n*.846,255]
 })
 const cotton=mat(0xffffff,{map:weave,roughness:1,side:T.DoubleSide})
 const biscuit=texture(128,()=>{
  const f=(rand()<.045?.54:.75)+.24*rand()
  return [255*f,200*f,128*f,255]
 })
 const bread=mat(0xffefcb,{map:biscuit,bumpMap:biscuit,bumpScale:.0012})
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(96,(u,v)=>[24,9,4,Math.floor(123*sat((.51-hypot(u-.5,v-.5))*4))])})
 function shade(p,x,y,z,r,w=r){
  mesh(p,new T.PlaneGeometry(r*2,w*2).rotateX(-PI/2),shadow,x,y,z)
 }
 const leaf=mat(0x627836),jelly=mat(0x951e27,{roughness:.21}),seedGold=mat(0xe8a948)
 const pearl=mat(0xffeed2,{roughness:.27}),gold=mat(0xd29c49,{metalness:.55,roughness:.34})
 const metal=mat(0xc8b8a2,{metalness:.46,roughness:.25})
 const steamMap=texture(64,(u,v)=>{
  const dx=u-.5,dy=v-.5,r=hypot(dx,dy)/.5
  const soft=sat(1-r)
  const wisp=.85+.15*sin(u*11+v*7)*cos(u*7-v*13)
  return [255,248,232,Math.round(78*soft*soft*(3-2*soft)*wisp)]
 })
 const crema=side=>texture(192,(x,y)=>{
  const d=hypot(x-.5,y-.5),a=Math.atan2(y-.5,x-.5)+side*.72
  const eddy=sin(13*x+a*side+sin(12*y))+sin(21*d+side*a+sin(4*a))
  const foam=sat((d-.322+eddy*.038)*5.2)
  const t=sat(.172+eddy*.072+foam*.55+rand()*.198+(rand()<.034?.254:0))
  return [91+145*t,29+141*t,10+80*t,255]
 })

 const heartMat=mat(0xde4b37,{emissive:0x942c14,emissiveIntensity:.53})
 const shape=new T.Shape()
 shape.moveTo(0,-.029);shape.bezierCurveTo(-.055,.009,-.018,.04,0,.019)
 shape.bezierCurveTo(.018,.04,.055,.009,0,-.029)
 function place(side){
  const x=side*.35,z=-.07,px=side*.32,pz=.205
  const glaze=mat(side<0?0x20696d:0xac4328,{roughness:.22})
  const saucer=group(root,x,.009,z),cup=group(root,x,.022,z),food=group(root,px,.01,pz)
  const linen=group(root,x,.005,.039)
  linen.rotation.y=side*.053
  const cloth=new T.PlaneGeometry(.364,.541,38,58).rotateX(-PI/2)
  const c=cloth.attributes.position
  for(let i=0;i<c.count;i++){
   const u=c.getX(i),v=c.getZ(i)
   c.setXYZ(i,u+.0024*sin(33*v),.002*sin(99*u+9*v)+.0014*cos(57*v+31*u),v+.002*sin(65*u))
  }
  cloth.computeVertexNormals();mesh(linen,cloth,cotton)
  shade(linen,0,-.0046,0,.225,.334)
  shade(saucer,0,.001,0,.18)
  lathe(saucer,pearl,[[0,.003],[.07,.003],[.119,.008],[.146,.021],[.15,.025],[.148,.028],[.138,.028],[.11,.018],[.07,.013],[0,.013]])
  loop(saucer,glaze,.139,.028,.0033);loop(saucer,gold,.128,.025,.0012)
  loop(saucer,glaze,.076,.015,.0016)
  // Join the saucer BEFORE attaching the movable articulated spoon
  join(saucer)
  const spoon=group(saucer,0,.034,.106)
  spoon.rotation.y=.27*side
  oval(spoon,metal,-side*.068,0,0,.033,.007,.021,24)
  oval(spoon,metal,side*.036,.001,0,.092,.004,.0068,20)
  oval(spoon,metal,side*.117,.001,0,.023,.004,.011,20)
  join(spoon)
  lathe(cup,glaze,[[0,.001],[.047,0],[.052,.005],[.052,.013],[.066,.024],[.078,.048],[.085,.103],[.086,.125],[.086,.13]])
  lathe(cup,pearl,[[.086,.13],[.085,.133],[.079,.133],[.078,.129],[.077,.101],[.073,.056],[.065,.032],[.046,.015],[0,.015]])
  loop(cup,gold,.085,.132,.0019);loop(cup,pearl,.086,.123,.0021);loop(cup,gold,.052,.01,.0016)
  tube(cup,glaze,[[.08,.105,0],[.117,.117,0],[.144,.103,0],[.141,.063,0],[.104,.04,0],[.073,.043,0]],.011)
  cup.rotation.y=side<0?PI:0
  for(let n=0;n<26;n++){
   const a=n*TAU/26
   const dot=oval(cup,pearl,.084*sin(a),.099,.084*cos(a),.0045,.011,.003)
   dot.rotation.order='YXZ';dot.rotation.y=a;dot.rotation.z=n%2?.56:-.56
   if(n%2===0)oval(cup,gold,.082*sin(a),.078,.082*cos(a),.003,.003,.003)
  }
  join(cup)
  const brew=group(cup,0,.116,0)
  const coffee=mat(0xffffff,{map:crema(side),roughness:.24})
  mesh(brew,new T.CircleGeometry(.0779,52).rotateX(-PI/2),coffee)
  loop(brew,seedGold,.0766,.0005,.0013)
  for(let k=0;k<11;k++){
   const a=rand()*TAU,r=.061+.011*rand()
   oval(brew,seedGold,r*cos(a),.001,r*sin(a),.002,.0006,.0014)
  }
  join(brew)
  // Golden crema ripple ring (pulses on stir & Salute!)
  const rippleMat=new T.MeshBasicMaterial({color:0xffdd94,transparent:true,opacity:0,depthWrite:false})
  const ripple=mesh(brew,new T.TorusGeometry(.024,.0022,6,32).rotateX(PI/2),rippleMat,0,.003,0)
  const breath=group(cup,0,.122,0)
  for(let i=0;i<5;i++){
   const m=new T.SpriteMaterial({map:steamMap,transparent:true,depthWrite:false,opacity:0})
   const q=new T.Sprite(m)
   breath.add(q)
   vapor.push({q,i:i*1.2+side*.35,side})
  }

  // Three loose wedges make a small crostata.
  shade(food,0,.001,0,.116,.105)
  const pieces=[]
  const jam=side<0?jelly:mat(0xd97214,{roughness:.225})
  for(let j=0;j<3;j++){
   const wedge=group(food),start=TAU*j/3+side*.58,span=TAU/3-.023
   pieces.push(wedge)
   const slice=(material,profile)=>{
    const g=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),28,start,span)
    const v=g.attributes.position
    for(let k=0;k<v.count;k++){
     const xx=v.getX(k),zz=v.getZ(k)
     const a=Math.atan2(xx,zz),f=1+sin(23*a)*.024+rand()*.011
     v.setXYZ(k,xx*f,v.getY(k)+(rand()-.5)*.002,zz*f)
    }
    g.computeVertexNormals();mesh(wedge,g,material)
   }
   slice(bread,[[.001,.002],[.072,.003],[.082,.009],[.088,.028],[.086,.034],[.08,.037],[.071,.032],[.067,.022],[.001,.016]])
   slice(jam,[[.07,.02],[.069,.027],[.052,.03],[.03,.029],[.001,.028]])
   for(const a of [start,start+span]){
    const edge=oval(wedge,bread,.042*sin(a),.014,.042*cos(a),.004,.012,.043)
    edge.rotation.y=a
   }
   for(let k=0;k<22;k++){
    const a=start+.13+rand()*(span-.26),r=.014+rand()*.051
    oval(wedge,k%3===0?seedGold:jam,r*sin(a),.030,r*cos(a),.001+rand()*.005,.002+rand()*.004,.003+rand()*.004)
   }
   for(let k=0;k<4;k++){
    const a=start+.38+k*.405
    const petal=oval(wedge,pearl,.044*sin(a),.036,.044*cos(a),.006,.002,.013)
    petal.rotation.y=a+.59
   }
   join(wedge)
  }
  for(let j=0;j<18;j++){
   const a=rand()*TAU,r=.093+.045*rand(),d=.0018+.0028*rand()
   oval(food,bread,r*sin(a),.003,r*cos(a),d,d*.6,d*.75)
  }
  const sprig=group(food,-side*.119,.012,.026)
  for(let j=0;j<3;j++){
   const a=side*(-.81+j*.95)
   const blade=oval(sprig,leaf,.023*sin(a),j*.003,.023*cos(a),.014,.0036,.033)
   blade.rotation.y=a
   const rib=oval(sprig,seedGold,.023*sin(a),j*.003+.003,.023*cos(a),.0007,.0006,.025)
   rib.rotation.y=a
  }
  join(sprig);join(food)
  const sign=mesh(root,new T.ExtrudeGeometry(shape,{depth:.003,bevelSize:.002,bevelThickness:.002,bevelSegments:3}),heartMat)
  sign.rotation.x=-1.05;sign.visible=false;sign.castShadow=false
  return {x,z,side,px,pz,cup,spoon,food,brew,ripple,rippleMat,breath,pieces,sign,grip:tableHand(cup,side),tx:x,tz:z,
   parked:false,sips:3,bites:3,owned:null,sipAt:-10,biteAt:-10,heartAt:-10,fillAt:-10,stirAt:-10,rippleAt:-10,swirl:0}
 }
 guests.push(place(-1),place(1))
 const home=g=>{g.parked=false;g.tx=g.x;g.tz=g.z}
 const mark=(g,x,z)=>{
  g.hx=x;g.hz=z;g.heartAt=time
 }
 function park(g){
  if(g.parked||time-cheers<1.34)return
  g.parked=true;g.tx=.091*g.side;g.tz=.074
  if(guests.every(q=>q.parked)){
   cheers=time;struck=false
  }
 }
 function stir(index){
  const g=guests[index]
  if(!g||g.parked||time-g.stirAt<2.0||time-g.sipAt<1.53||g.sips<=0)return false
  g.stirAt=time;g.rippleAt=time
  sound('ceramic',.34,{pan:g.side*.36})
  return true
 }
 function sip(g){
  if(g.parked){home(g);return}
  if(!g.sips){
   g.sips=3;g.fillAt=time
   sound('water',.54,{pan:g.side*.43})
  }else g.sipAt=time
 }
 function taste(g){
  if(time-g.biteAt<.65)return
  if(!g.bites){
   g.bites=3;g.pieces.forEach(q=>{q.visible=true;q.position.set(0,0,0);q.scale.setScalar(1);q.rotation.x=0})
   sound('paper',.38,{pan:g.side*.34})
   return
  }
  g.biteAt=time;g.bites--
 }
 const available=g=>g.owned===null&&time-g.sipAt>1.53&&time-g.fillAt>.82&&time-cheers>1.34
 function down(id,x,z){
  if(active.has(id))return false
  // Check resting spoons first for crema stirring
  for(let i=0;i<guests.length;i++){
   const g=guests[i]
   if(hypot(g.x-x,(g.z+.106)-z)<.078&&!g.parked&&g.sips>0){
    stir(i);return true
   }
  }
  for(const g of guests)if(hypot(g.px-x,g.pz-z)<.106){
   active.set(id,{g,x,z,food:true});return true
  }
  let nearest=.182,target=null
  for(const g of guests)if(available(g)){
   const p=g.cup.position
   const d=hypot(p.x-x,p.z-(p.y+.05)*.62-z)
   if(d<nearest){nearest=d;target=g}
  }
  if(!target)return false
  const g=target
  active.set(id,{g,x,z,ox:g.cup.position.x,oz:g.cup.position.z,drag:false})
  g.owned=id
  return true
 }
 function move(id,x,z){
  const hand=active.get(id)
  if(!hand||hand.food||hand.done)return
  const {g}=hand
  const dx=x-hand.x,dz=z-hand.z
  if(!hand.drag&&hypot(dx,dz)<.017)return
  hand.drag=true
  g.parked=false
  g.tx=g.side*Math.min(.46,Math.max(.097,(hand.ox+dx)*g.side))
  g.tz=Math.max(-.146,Math.min(.184,hand.oz+dz+.048))
  if(Math.abs(g.tx)<.198&&Math.abs(g.tz)<.175){
   g.owned=null;hand.done=true;park(g)
  }
 }
 function up(id,cancelled=false){
  const hand=active.get(id)
  if(!hand)return
  active.delete(id)
  const {g}=hand
  if(cancelled){
   if(!hand.done&&!hand.food){g.owned=null;home(g)}
   return
  }
  if(hand.food){taste(g);return}
  if(hand.done)return
  g.owned=null
  if(!hand.drag)sip(g)
  else home(g)
 }
 function key(k,down){
  const a=String(k).toLowerCase().replace(/^key/,'')
  if(down&&a==='s'){stir(0);return true}
  if(down&&a==='j'){stir(1);return true}
  if(a!=='a'&&a!=='l')return false
  const g=guests[a==='a'?0:1]
  if(down&&available(g)&&!g.held){
   if(g.parked)home(g)
   else park(g)
  }
  g.held=down
  return true
 }
 function tick(dt){
  const old=time;time+=Math.min(dt,.15)
  const blend=1-exp(-Math.min(dt,.15)*19),clink=time-cheers
  if(!struck&&clink>=.255){
   struck=true
   sound('ceramic',.87,{pan:0});caption('Salute!')
   for(const g of guests){mark(g,g.side*.047,.29);g.rippleAt=time}
  }
  if(clink>=.86&&old-cheers<.86)for(const g of guests)home(g)
  if(clink>=1.18&&old-cheers<1.18)sound('ceramic',.43,{pan:.04})
  for(const g of guests){
   const {cup,spoon,brew,ripple,rippleMat,side}=g
   const s=time-g.sipAt,f=time-g.fillAt,b=time-g.biteAt,st=time-g.stirAt
   if(s>=.52&&old-g.sipAt<.52){
    g.sips--;sound('sip',.7,{pan:side*.21,last:!g.sips})
   }
   if(s>=1.34&&old-g.sipAt<1.34)sound('ceramic',.32,{pan:side*.4})
   if(st>=.75&&old-g.stirAt<.75)sound('ceramic',.26,{pan:side*.36})
   if(st>=1.35&&old-g.stirAt<1.35)sound('ceramic',.22,{pan:side*.36})

   // Spoon stirring orbit animation
   if(st>=0&&st<1.95){
    const lift=smooth(st/.32)*(1-smooth((st-1.55)/.38))
    const orbit=sat((st-.28)/1.28)
    const ang=orbit*TAU*1.5*side
    spoon.position.set(
     Math.cos(ang)*.032*lift,
     .034+.145*lift,
     .106*(1-lift)+Math.sin(ang)*.032*lift
    )
    spoon.rotation.set(0,.27*side+ang*lift,side*1.32*lift)
    g.swirl+=dt*2.4*lift
   }else{
    spoon.position.set(0,.034,.106)
    spoon.rotation.set(0,.27*side,0)
   }

   const tasteLift=smooth(s/.58)*(1-smooth((s-.88)/.46))
   const lift=g.parked?.139:g.owned!==null?.071:0
   const bob=clink<.86?sin(PI*clink/.86):0
   const bump=sin(PI*sat((clink-.126)/.258))
   cup.position.x=mix(cup.position.x,g.tx-side*(bump*.014+tasteLift*.083),blend)
   cup.position.z=mix(cup.position.z,g.tz+.31*tasteLift,blend)
   cup.position.y=mix(cup.position.y,.022+lift+.023*bob+.286*tasteLift,blend)
   cup.rotation.x=-.66*tasteLift
   cup.rotation.z=side*(bump*.078+.011*bob)
   g.grip(dt,g.parked||g.owned!==null||s<1.36||clink<1.1,tasteLift)
   brew.rotation.x=.20*tasteLift
   brew.rotation.y=g.swirl
   const amount=f<.72?3*smooth(f/.72):g.sips+(s>=.52?1-smooth((s-.52)/.31):0)
   brew.visible=amount>.008
   brew.position.y=.019+.032*amount
   brew.scale.setScalar(.807+.061*amount)
   g.breath.visible=amount>.1&&tasteLift<.05

   // Golden crema ripple ring animation
   const rip=time-g.rippleAt
   if(rip>=0&&rip<1.35){
    const u=rip/1.35
    ripple.visible=true
    const sc=.4+u*2.4
    ripple.scale.set(sc,1,sc)
    rippleMat.opacity=(1-u)*.68
   }else{
    ripple.visible=false
   }

   if(g.bites<3&&b<.71){
    const part=g.pieces[g.bites],p=sat(b/.47)
    part.position.set(-side*.063*p,.177*p,.129*p)
    part.rotation.x=-.33*p;part.scale.setScalar(1-smooth((p-.58)/.42))
    part.visible=p<1
    if(b>=.32&&old-g.biteAt<.32){
     sound('crust',.71,{pan:side*.4});mark(g,g.px,g.pz)
    }
   }
   const h=(time-g.heartAt)/1.21
   g.sign.visible=h<1
   if(h<1){
    g.sign.position.set(g.hx+.014*sin(h*6),(g.hz>.26?.312:.131)+h*.195,g.hz)
    g.sign.scale.setScalar(.72*smooth(h*6)*(1-smooth((h-.65)/.35)))
    g.sign.rotation.y=.18*sin(7*h)
    if(innerWidth/innerHeight<.77){
      g.sign.rotation.set(-PI/2,0,PI/2+.14*sin(h*7))
      g.sign.position.z=g.hz>.26?.192:.13
    }else g.sign.rotation.set(-1.05,.18*sin(7*h),0)
   }
  }
  for(const {q,i,side} of vapor){
   const f=(time*.34+i*.19+1)%1
   const fade=sin(PI*f)
   const stirred=guests[side<0?0:1]&&time-guests[side<0?0:1].stirAt<2.2?1.35:1
   q.position.set(.026*sin(i*3.1+f*4.5)+.014*f*side,.035+.165*f,.016*cos(f*5.2+i*2.3))
   const s=.058+.105*f
   q.scale.set(s*(1+.18*sin(f*4+i)),s*(1.05+.12*f),1)
   q.material.opacity=Math.min(.5,fade*fade*.32*stirred)
   q.material.rotation=f*1.1*side+i*.4
  }
 }
 function reset(){
  active.clear();cheers=-10;struck=true
  for(const g of guests){
   g.owned=null;g.held=false;g.sips=3;g.bites=3;g.swirl=0
   g.heartAt=g.sipAt=g.fillAt=g.biteAt=g.stirAt=g.rippleAt=-10
   home(g);g.cup.position.set(g.x,.022,g.z)
   for(const part of g.pieces){
    part.visible=true;part.position.set(0,0,0);part.rotation.x=0;part.scale.setScalar(1)
   }
  }
  tick(0)
 }
 tick(0)
 return {down,move,up,tick,key,reset,stir,
   raised:i=>guests[i].parked,
   report:()=>guests.map(g=>({sips:g.sips,bites:g.bites,raised:g.parked,held:g.owned!==null}))}
}
