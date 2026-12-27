import * as T from 'three'
import {moka} from './moka.js'
import {shaftHand} from './toolHands.js'
import {mokaHand} from './sleeve.js'
import {recordedMotion} from './sound.js'
import {alpenPot} from './alpenPot.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {climate} from './life.js'
import {wetWood} from './exposure.js'
import {cookware,vapourMask} from './patina.js'

const {sin,cos,PI}=Math, TAU=2*PI, V=(...a)=>new T.Vector3(...a)
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const phase=(x,a,b)=>smooth((x-a)/(b-a))
const origin=[0,0,0]

// The cup and its saucer are drawn large and stand at their true size: 65 mm
// across and 59 high, on 125 mm. The foot rests in the well of the saucer.
export const cupScale=.485,saucerScale=.553,cupFoot=.011*saucerScale
// Keep the pottery and crema in separate batches so the pour can raise the surface.
export function espressoCup(mat,carried=false){
 const cream=mat(0xfff2d4,{roughness:.28}),blue=mat(0x1e646a,{roughness:.27})
 const brass=mat(0xe4a448,{metalness:.38,roughness:.31})
 const cup=new T.Group(),body=new T.Group(),level=new T.Group(),parts=new Map()
 function add(m,g){
   if(!parts.has(m))parts.set(m,[])
   parts.get(m).push(g)
 }
 function assemble(parent){
   for(const [m,gs] of parts){
     const o=new T.Mesh(mergeGeometries(gs),m)
     o.castShadow=o.receiveShadow=true
     parent.add(o)
     gs.forEach(g=>g.dispose())
   }
   parts.clear()
 }
 const lathe=(m,path)=>{
   const g=new T.LatheGeometry(path.map(q=>new T.Vector2(...q)),40)
   // The lathe emits paired triangles even where a ring ends at a pole.
   const old=g.index.array,faces=[]
   for(let k=0;k<old.length;k+=3){
     let poles=0
     for(let j=k;j<k+3;j++)if(path[old[j]%path.length][0]===0)poles++
     if(poles<2)faces.push(old[k],old[k+1],old[k+2])
   }
   g.setIndex(faces)
   add(m,g)
 }
 const band=(m,r,w,y)=>add(m,new T.TorusGeometry(r,w,8,48).rotateX(PI/2).translate(0,y,0))
 if(!carried){
   lathe(cream,[[0,0],[.068,0],[.108,.013],[.113,.019],[.111,.023],[.105,.023],[.073,.011],[0,.011]])
   band(blue,.104,.002,.023)
   band(brass,.092,.0014,.019)
   for(const gs of parts.values())for(const g of gs)g.scale(saucerScale,saucerScale,saucerScale)
   assemble(cup)
 }
 cup.add(body);body.scale.setScalar(cupScale);body.position.y=cupFoot-.011*cupScale
 lathe(blue,[[0,.011],[.049,.011],[.054,.016],[.066,.123],[.065,.127],[.06,.127],[.059,.12],[.047,.022],[0,.022]])
 // A separate lining can take the faint rings left by the coffee.
 const liner=carried?mat(0xffedcd,{roughness:.3}):cream
 lathe(liner,[[.064,.127],[.060,.128],[.058,.118],[.046,.023],[0,.023]])
 band(cream,.063,.004,.128)
 band(brass,.06,.0016,.061)
 // Room for one fingertip behind the handle.
 const handle=[[.0616,.104,0],[.097,.109,0],[.119,.084,0],[.103,.048,0],[.0555,.04,0]]
 add(blue,new T.TubeGeometry(new T.CatmullRomCurve3(handle.map(q=>V(...q))),24,.0074,9))
 add(brass,new T.SphereGeometry(1,12,7).scale(.006,.006,.002).translate(0,.081,.062))
 for(let i=0;i<8;i++){
   const a=i*PI/4
   add(cream,new T.SphereGeometry(1,12,7).scale(.008,.003,.002).translate(.013,0,-.001).rotateZ(a).rotateX(.11).translate(0,.081,.062))
 }
 band(brass,.0658,.00092,.119)
 band(brass,.0643,.00085,.106)
 band(cream,.0591,.0011,.053)
 for(let j=0;j<32;j++){
   const a=j*TAU/32
   add(cream,new T.SphereGeometry(1,9,6).scale(.0015,.002,.0016).translate(0,.043,.0573).rotateY(a))
 }
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const a=side*(.32+i*.119)
     const y=.078+.004*sin(i*1.3)
     add(brass,new T.SphereGeometry(1,14,7).scale(.0046,.00195,.0011)
       .rotateZ(side*(i%2?.71:-.63)).translate(0,y,.0616+.00033*sin(i*1.3)).rotateY(a))
   }
 }
 assemble(body)
 if(carried)return {cup,body,liner,blue}
 const crema=mat(0xc9803a,{roughness:.27}),brew=mat(0x57210d,{roughness:.14})
 add(brew,new T.CylinderGeometry(.0575,.057,.005,40).translate(0,-.0025,0))
 band(crema,.054,.003,.001)
 for(let i=0;i<21;i++){
   const a=i*2.4,d=.049-.008*(1+cos(i))
   add(crema,new T.SphereGeometry(1,9,5).scale(.003,.001,.002+i%5*.001).translate(d*cos(a),.001,d*sin(a)))
 }
 assemble(level)
 level.position.y=.114
 body.add(level)
 return {cup,level,crema,body}
}

export function setup(r){
 const {mat,group,box,rod,sphere,mesh,sound}=r
 const range=r.scene.getObjectByName(r.kind==='coffee'?'Moka and saucer':'Range utensils')
 if(range)r.hide(range)
 if(r.indoor){
   const house=r.scene.getObjectByName('Baita A')
   // Clear the hob and writing table for the meal. The original props
   // return when the tray is put away, including on early exit.
   for(const o of house.children)if(/^A(hearthPot|writing)\//.test(o.name))r.hide(o)
   r.root.position.copy(house.position)
   r.root.rotation.y=house.rotation.y
 }
 const table=group(r.indoor?[1.53,.949,-1.828]:[5.798,.884,6.114])
 const stove=group(r.indoor?[-2.90,1.111,-1.56]:[2.74,.893,3.06])
 const walnut=r.wood(0x8b4f2a),maple=r.wood(0xe6ad68),black=mat(0x22201e),iron=mat(0x414042,{metalness:.31,roughness:.44})
 const brass=cookware(mat,'brass'),steel=cookware(mat,'moka')
 const cream=mat(0xfff2d4,{roughness:.28}),blue=mat(0x1e646a,{roughness:.27}),rust=cookware(mat,'enamel')
 const lathe=(p,m,path,at=origin,n=40)=>{
   const geo=new T.LatheGeometry(path.map(q=>new T.Vector2(...q)),n)
   // LatheGeometry indexes contours by point count. Use actual height for
   // the brushed finish so the heat stain stays at the foot of the vessel.
   if(m===steel||m===rust||m===brass){
     const ys=path.map(q=>q[1]),lo=Math.min(...ys),span=Math.max(...ys)-lo
     const {uv,position}=geo.attributes
     if(span>0)for(let i=0;i<uv.count;i++)uv.setY(i,(position.getY(i)-lo)/span)
   }
   return mesh(geo,m,at,p)
 }
 const ring=(p,m,R,w,y=0,x=0,z=0,n=48)=>{
   const obj=mesh(new T.TorusGeometry(R,w,8,n),m,[x,y,z],p)
   obj.rotation.x=PI/2
   return obj
 }
 const tube=(p,m,points,width)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>V(...q))),Math.max(24,points.length*3),width,9),m,origin,p)
 const disk=(p,m,y,R,h=.005,n=40)=>rod(m,[0,y-h,0],[0,y,0],R,R,p,n)
 function sync(type,n,vol=.65){
   let k=0
   return p=>{if(Math.floor(p*n)>k){k=Math.floor(p*n);sound(type,vol)}}
 }
 function shadow(p,x,y,z,w,d=w){
   for(let j=0;j<4;j++){
     const m=new T.MeshBasicMaterial({color:0x180901,transparent:true,opacity:.16,depthWrite:false})
     const q=mesh(new T.CircleGeometry(1,32),m,[x,y+.00012*j,z],p)
     q.castShadow=q.receiveShadow=false
     q.rotation.x=-PI/2
     q.scale.set(w*(1.22-.12*j),d*(1.22-.12*j),1)
   }
 }
 // A tapering pair of ribbons for each curl of vapour. Endpoints move in local space.
 function steam(p,at,rad,height){
   const plume=group(at,p)
   let strength=0
   r.update(()=>{if(strength>.01)p.getWorldQuaternion(plume.quaternion).invert()})
   for(let k=0;k<6;k++){
     const m=new T.MeshBasicMaterial({color:0xfff6e3,alphaMap:vapourMask(),side:T.DoubleSide,transparent:true,depthWrite:false})
     const geo=new T.PlaneGeometry(1,1,1,18),pos=geo.attributes.position
     const q=mesh(geo,m,origin,plume)
     q.frustumCulled=q.castShadow=q.receiveShadow=false
     r.update(t=>{
       q.visible=strength>.01&&p.visible
       if(!q.visible)return
       const f=(t*(.59+k*.027)+k*.17)%1
       m.opacity=.275*strength*sin(PI*f)
       for(let i=0;i<=18;i++){
         const u=i/18,w=(.003+.013*f)*sin(PI*u)
         const a=f*6+k*2.4-u*3
         const x=rad*cos(k*2.4)+(.007+f*.017)*sin(a)+.025*f*f
         const z=rad*sin(k*2.4)+.011*cos(a)
         const y=height*(.04+.7*f+.26*u)
         pos.setXYZ(i*2,x-w,y,z)
         pos.setXYZ(i*2+1,x+w,y,z)
       }
       pos.needsUpdate=true
     })
   }
   return a=>strength=a
 }
 function burner(p,R){
   const fire=mat(0x542b21,{emissive:0xff5616,emissiveIntensity:0})
   disk(p,iron,.008,R,.008)
   for(let k of [.72,.87])ring(p,fire,R*k,.006,.011)
   ring(p,black,R,.004,.008)
   for(let i=0;i<6;i++){
     const a=TAU*i/6
     box(iron,[.79*R*cos(a),.014,.79*R*sin(a)],[.51*R,.016,.018],.004,p).rotation.y=-a
   }
   let heat=0
   r.update(t=>fire.emissiveIntensity=heat*(1.92+.17*sin(13*t)+.12*cos(17*t)))
   return a=>heat=a
 }
 function board(p){
   // The mill also uses walnut, so give the wet tray its own edge material.
   const rain=climate(r.state).rain,edge=rain?r.wood(0x8b4f2a):walnut
   if(rain)wetWood([maple,edge])
   box(edge,[0,.013,0],[.597,.026,.405],.012,p)
   box(maple,[0,.025,0],[.589,.012,.398],.006,p)
   for(let s of [-1,1]){
     for(let j of [0,1])box(edge,[s*(.254-.01*j),.031,0],[j?.003:.007,.001,.391],.0004,p)
     box(brass,[s*.29,.018,0],[.019,.015,.066],.004,p)
   }
   shadow(p,0,.001,0,.291,.191)
   return group([0,.032,0],p)
 }
 r.light([-.25,.76,.42],.64,1.7,table)
 r.light([-.37,.72,.42],.71,1.8,stove)
 const kit={r,table,stove,walnut,maple,black,iron,brass,steel,cream,blue,rust,lathe,ring,tube,disk,sync,shadow,steam,burner,board}
 if(r.kind==='coffee')coffee(kit)
 else if(r.mix){r.revealMeal=()=>r.present(r);alpenPot(kit)}
 else cook(kit)
}

// One batch of crushed coffee. Sample it at the same physical scale in
// the square mill drawer and the circular filter, including on the slope.
function groundCoffee(r){
 let seed=12457
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const size=128,data=new Uint8Array(size*size*4)
 for(let i=0;i<data.length;i+=4){
   const chip=random()**2,light=chip*random(),husk=random()<.03?1:0
   data[i]=41+74*chip+31*light+42*husk
   data[i+1]=17+37*chip+28*light+34*husk
   data[i+2]=8+17*chip+14*light+15*husk
   data[i+3]=255
 }
 const map=new T.DataTexture(data,size,size)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 r.cleanup(()=>map.dispose())
 const grounds=r.mat(0xffffff,{map,bumpMap:map,bumpScale:.0018,roughness:.97})
 function pile(parent,filter){
   const g=new T.BoxGeometry(1,1,1,24,1,24)
   const {position:p,uv}=g.attributes
   for(let i=0;i<p.count;i++){
     const u=2*p.getX(i),v=2*p.getZ(i)
     // Round the grid into a disk without pulling all the UVs into a pole.
     const x=filter ? .0511*u*Math.sqrt(1-v*v/2) : .0573*u
     const z=filter ? .0511*v*Math.sqrt(1-u*u/2) : .0513*v
     const d=Math.hypot(x+.004,z-.003)
     const dome=clamp(1-d/.056)**1.4
     const ridges=.00048*sin(x*370+sin(z*151))+.00039*cos(313*z-88*x)
     const h=filter ? .0046+.0028*dome+.45*ridges : .013+.021*dome+ridges
     p.setXYZ(i,x,p.getY(i)>0?h:0,z)
     uv.setXY(i,x/.15+.5,z/.15+(filter ? .2 : .5))
   }
   g.computeVertexNormals()
   const o=r.mesh(g,grounds,[0,filter ? .1237 : .0058,0],parent)
   o.visible=false
   return o
 }
 return pile
}

function coffee({r,table,stove,walnut,maple,black,iron,brass,steel,lathe,ring,tube,disk,sync,shadow,steam,burner,board}){
 const {mat,group,box,rod,sphere,mesh,sound}=r
 r.total=6
 const surface=board(table),mill=group([-.153,0,-.063],surface)
 const wood=r.wood(0xb06c37),dark=mat(0x361507,{roughness:.48}),roast=mat(0x622910)
 const {base,top}=moka(steel,black,iron,brass)
 surface.add(base,top)
 base.position.set(.116,0,.093);top.position.set(.116,0,-.105)
 shadow(surface,.116,.001,.093,.088)
 shadow(surface,.116,.001,-.105,.085)
 shadow(surface,-.153,.001,-.063,.118)
 box(wood,[0,.082,0],[.182,.148,.16],.01,mill)
 for(const y of [.01,.161]){
   box(walnut,[0,y,0],[.213,.02,.189],.006,mill)
   box(brass,[0,y+.01,0],[.201,.003,.178],.001,mill)
 }
 box(black,[0,.071,.079],[.151,.097,.005],.002,mill)
 const bin=group([0,.033,.136],mill)
 box(walnut,origin,[.128,.012,.116],.004,bin)
 for(let s of [-1,1]){
   box(wood,[.061*s,.022,0],[.007,.047,.116],.002,bin)
   box(walnut,[0,.022,.055*s],[.128,.047,.007],.002,bin)
 }
 box(wood,[0,.024,.06],[.159,.077,.014],.005,bin)
 for(const k of [-1,1])rod(brass,[k*.046,.029,.061],[k*.046,.029,.121],.006,.006,bin)
 rod(walnut,[-.053,.029,.118],[.053,.029,.118],.019,.019,bin,18)
 const drawGrip=group([0,.029,.118],bin)
 drawGrip.visible=false
 shaftHand(r,drawGrip,[0,0,0],[1,0,0],.041,-1,'Mill drawer')
 const pile=groundCoffee(r)
 const dose=pile(bin,false),filled=pile(base,true)
 lathe(mill,brass,[[0,.172],[.046,.172],[.052,.181],[.082,.214],[.09,.25],[.086,.25],[.078,.216],[.046,.187],[0,.187]])
 ring(mill,brass,.088,.004,.25)
 const beans=group([0,.237,0],mill)
 for(let i=0;i<43;i++){
   const a=i*2.4,d=.014+.046*Math.sqrt(i/43)
   const b=group([d*sin(a),.004*sin(i*7)-.002*(d/.08)**2,d*cos(a)],beans)
   b.rotation.set(i*.23,a,.5*sin(7*a))
   for(let s of [-1,1])sphere(i%3?dark:roast,[s*.005,0,0],[.0054,.008,.015],b)
 }
 const crank=group([0,.282,0],mill)
 rod(iron,[0,.184,0],[0,.299,0],.009,.009,mill)
 for(let [y,w] of [[.25,.024],[.265,.018],[.295,.016]])rod(brass,[0,y,0],[0,y+.009,0],w,w,mill,8)
 tube(crank,steel,[[0,0,0],[.04,0,0],[.074,.021,0],[.126,.021,0]],.008)
 rod(brass,[.126,.011,0],[.126,.064,0],.008,.008,crank)
 sphere(walnut,[.126,.057,0],[.024,.029,.024],crank)
 const turning=group([.126,.053,0],crank)
 shaftHand(r,turning,[0,0,0],[0,1,0],.046,1,'Coffee mill')
 const grind=sync('coffee',13),clack=sync('metal',4,.37)
 r.view([.029,.735,.608],[0,.138,.006],44,table)
 r.step({parent:mill,brief:'Grind the beans',hint:'Circle the crank to grind the beans',mode:'turn',turns:1.3,from:[0,.283,0],radius:114,
   move(p){
     crank.rotation.y=-TAU*p*2
     turning.rotation.y=-crank.rotation.y
     beans.rotation.y=TAU*p
     beans.position.y=.237-.067*p
     beans.scale.setScalar(1-.69*p)
     dose.visible=p>.015
     dose.scale.y=.001+.999*p
     grind(p)
   },done(){
    r.tween(.31,p=>{
      turning.position.x=.126+.244*smooth(p)
      turning.position.y=.053+.093*sin(p*PI)
    },()=>{turning.visible=false;transfer()})
   }})
 function transfer(){
   r.view([.013,.706,.393],[0,.095,.038],43,table)
   const trickle=sync('coffee',3)
   const bits=new T.InstancedMesh(new T.OctahedronGeometry(1),roast,92)
   bits.visible=bits.frustumCulled=false
   base.add(bits)
   r.cleanup(()=>bits.dispose())
   const chip=new T.Object3D()
   surface.attach(bin)
   drawGrip.visible=true
   const start=bin.position.clone()
   r.step({parent:surface,brief:'Fill the filter',hint:'Slide the drawer over the filter',from:[-.153,.068,.112],to:[.116,.134,.093],fx:'wood',
     move(p){
       const tilt=phase(p,.72,1)
       bin.position.copy(start).lerp(V(.033,.224,.093),smooth(p))
       bin.position.y+=.082*sin(p*PI)
       bin.rotation.z=-tilt*1.07
       dose.scale.y=1-.999*tilt
       dose.visible=tilt<.985
       // Follow the lowered edge of the drawer into the basket.
       bits.visible=tilt>.08&&tilt<1
       if(bits.visible){
         const lip=V(.064,.045,0).applyQuaternion(bin.quaternion).add(bin.position).sub(base.position)
         const width=sin(PI*(tilt-.08)/.92)
         for(let i=0;i<bits.count;i++){
           const t=(tilt*2.7+i*.618034)%1
           const s=(.001+.00053*sin(i*21))*Math.sqrt(width)
           chip.position.set(lip.x*(1-t)+.022*sin(i*5)*t,lip.y+(.13-lip.y)*t*t,.032*cos(i*7)*width+lip.z*(1-t))
           chip.rotation.set(i,t*9,i*7)
           chip.scale.set(s,s*.72,s*1.24)
           chip.updateMatrix()
           bits.setMatrixAt(i,chip.matrix)
         }
         bits.instanceMatrix.needsUpdate=true
       }
       filled.visible=tilt>.13
       filled.scale.y=.05+.95*phase(tilt,.13,1)
       trickle(tilt)
     },done(){
       sound('metal',.31)
       r.tween(.35,u=>{bin.position.copy(V(.033,.224,.093)).lerp(start,smooth(u));bin.position.y+=.092*sin(PI*u);bin.rotation.z=-1.07*(1-u)},()=>{
         r.tween(.29,p=>{drawGrip.position.z=.118+.12*p;drawGrip.position.x=-.241*smooth(p)},
          ()=>{drawGrip.visible=false;seal()})
       })
     }})
 }
 function seal(){
   r.step({parent:surface,brief:'Fit the top',hint:'Fit the top onto the boiler',from:[.116,.212,-.105],to:[.116,.132,.093],fx:'metal',
     move(p){
       top.position.set(.116,.132*smooth(p)+.137*sin(PI*p),-.105+.198*phase(p,.21,.84))
       top.rotation.y=1.25*phase(p,.18,.75)-1.25*phase(p,.79,1)
       clack(phase(p,.82,1))
     },done:heat})
 }
 function heat(){
   stove.position.set(2.504,.893,3.132)
   const pot=group([.145,.022,-.04],stove),plate=group([.145,0,-.04],stove)
   const hand=mokaHand(pot,stove)
   r.update(()=>hand())
   pot.add(base,top)
   base.position.set(0,0,0)
   top.position.set(0,.132,0)
   const fire=burner(plate,.14),vent=steam(top,[-.137,.18,0],.006,.17)
   const {cup,level,crema}=espressoCup(mat)
   stove.add(cup)
   cup.position.set(-.195,0,.054)
   shadow(stove,-.195,.001,.054,.0625)
   const vapour=steam(cup,[0,.054,0],.012,.105)
   level.visible=false
   const ripple=ring(level,crema,.021,.0014,.001)
   const stream=mesh(new T.CylinderGeometry(.005,.0036,1,12),mat(0x8f4016,{roughness:.18}),origin,stove)
   stream.visible=false
   const glug=sync('water',5,.64),hiss=sync('simmer',3,.68)
   const brew=recordedMotion('mokaGentle'),pour=recordedMotion('pourSmall')
   r.cleanup(()=>{brew.stop();pour.stop()})
   r.view([.028,.563,.763],[0,.165,0],41,stove)
   r.step({parent:stove,from:[.145,.236,-.04],mode:'hold',seconds:1.75,brief:'Hold to brew',hint:'Hold the moka over the heat until it sputters',fx:'fire',
     move(p){
       fire(phase(p,0,.45))
       vent(phase(p,.24,.78))
       pot.rotation.z=.009*sin(88*p)*p*p
       if(p>.02&&!brew.move(.09+.201*p,.14,.96+.08*p))hiss(p)
     },done(){
       brew.stop()
       pot.rotation.z=0
       hand.holding=true
       r.view([-.05,.554,.911],[0,.292,.043],44,stove)
       r.step({parent:stove,from:[.266,.254,-.04],to:[-.184,.211,.054],brief:'Lift the moka',hint:'Bring the spout over the cup',fx:'metal',
         move(p){
           pot.position.set(.145-.043*sin(PI*p),.022+.174*smooth(p),-.04+.094*p)
           pot.rotation.z=.68*phase(p,.21,1)
           fire(1-.86*p)
           vent(1-.71*p)
         },done(){
           r.step({parent:stove,mode:'hold',from:[.117,.416,.054],seconds:1.7,brief:'Hold to pour',hint:'Hold to pour into the cup',
             move(p){
               const f=phase(p,.09,.96),run=phase(p,0,.13)*(1-phase(p,.9,1))
               pot.rotation.z=.68+.28*phase(p,0,.18)+.19*f
               const a=V(-.137,.309,0).applyQuaternion(pot.quaternion).add(pot.position)
               const high=.025+.089*f,b=V(-.195,cupFoot+(high-.011)*cupScale,.054)
               level.visible=p>.075
               level.position.y=high
               level.scale.setScalar(.82+.18*f)
               stream.visible=p>.041&&p<1
               stream.position.copy(a).lerp(b,.5)
               stream.scale.set(run,a.distanceTo(b),run)
               stream.quaternion.setFromUnitVectors(V(0,1,0),a.clone().sub(b).normalize())
               ripple.scale.setScalar((.6+1.3*(p*8%1))*run)
               vapour(phase(p,.1,.74))
               if(stream.visible&&!pour.move(.31*run,-.21,.875+.032*f))glug(p)
             },done(){
               pour.stop()
               r.tween(.61,u=>{
                 pot.rotation.z=1.15*(1-smooth(u))
                 pot.position.set(.145,.196-.174*smooth(u),.054-.094*u)
                 fire(.14*(1-u))
               },()=>{
                 hand.holding=false
                 sound('metal',.43)
                 r.view([-.211,.341,.442],[-.125,.102,.046],39,stove)
                 r.hint('')
                 r.tween(1.08,()=>{},()=>r.finish())
               })
             }})
         }})
     }})
 }
}

// Methods follow the pantry order in life.js. The base, the tool and the finish
// stay independent so a bowl of tajarin and a pot of noodle soup share pasta.
const methods=[
 'polenta soup bean potato rice preserve preserve pasta cake tart toast apple preserve cake bread syrup bread potato',
 'soup preserve preserve polenta greens syrup noodle bean preserve ravioli cream preserve bread cream',
 'egg greens tart egg pesto biscuit soup gnocchi fritter tart ricotta drink soup biscuit',
 'pasta dumpling granita crepe ravioli preserve skewer tea cream bread taralli cake tart preserve'
].join(' ').split(' ')

function cook({r,table,stove,walnut,maple,black,iron,brass,steel,cream,blue,rust,lathe,ring,tube,disk,sync,shadow,steam,burner}){
 const {mat,group,box,rod,sphere,mesh,sound}=r
 r.total=4
 const n=r.level,method=methods[n]||'soup',item=r.ingredient||'Potato'
 const is=(...names)=>names.includes(method)
 const cold=is('pesto','ricotta','tea','granita','cream')
 const dough=is('bread','biscuit','taralli','tart','cake')
 const flip=is('egg','crepe','fritter','toast','skewer')
 const crush=is('preserve','syrup','granita','pesto')&&![26,59].includes(n)
 const steep=is('drink','tea','syrup')
 const deep=is('noodle','soup','polenta','preserve','syrup','tea','drink','rice','bean','cream','granita','ricotta','pesto','pear')
 const leaf=mat(0x649238),leafTip=mat(0x98b846),pale=mat(0xffedb4),toast=mat(0xa35620),egg=mat(0xf3b431)
 const berry=/berr|sloe|hips|juniper|cherr|currant|buckthorn/i.test(item),fungus=/mush|milk cap|porc|morel|shank|chanter|dryad|truff|bolet/i.test(item)
 const fruit=/apple|plum/i.test(item)
 const nut=/nut|mast/i.test(item),flower=/violet|flower|primrose/i.test(item)
 const herb=!berry&&!fungus&&!fruit&&!nut&&n>3
 const pigment=({
   0:0xf7bb36,1:0x955326,2:0x963c32,3:0xb58145,5:0xc4301c,7:0xffa12d,9:0x532859,11:0xba3925,12:0x42395a,15:0x512040,17:0xd0782f,
   19:0x33213a,21:0xc7b699,22:0x3e445c,24:0xd9862d,26:0xb9762b,29:0xff7130,31:0xf08a1c,37:0x935ba5,40:0xfff1c1,45:0xffe56b,
   46:0x43312a,47:0x414270,49:0xed9b18,51:0xb7a04a,59:0xf0b631
 })[n]||(berry?0xbe203f:herb?0x538037:0x9d562b)
 const fan=/dryad|oyster/i.test(item)
 const skin=mat(/dryad/i.test(item)?0xae813e:/oyster/i.test(item)?0xbeb5a4:pigment,{roughness:.45})
 const capRim=fungus&&mat(0xe7c18c),fleck=fungus&&mat(0x654126)
 function mushroomCap(q,i,cut=false){
   const x=(cut?.021:fan?.038:.033)*(1+.075*sin(i*9)),z=cut?.016:fan?.024:.031
   const y=cut?.009:fan?.011:n===32?.043:.021
   const cap=group(cut?[0,.009,-.015]:[0,.039,0],q)
   cap.rotation.z=.065*sin(i*5)
   sphere(capRim,[0,-.002,0],[x*1.03,y*.93,z*1.02],cap)
   sphere(skin,origin,[x,y,z],cap)
   if(cut)sphere(pale,[0,.006,.004],[x*.78,.005,z*.59],cap)
   const count=cut?8:fan?21:13
   for(let k=0;k<count;k++){
     const a=k*2.4+.83*i,d=cut?.62+.25*sin(k*7)**2:.87*Math.sqrt((k+.8)/count)
     const u=d*cos(a),v=cut?-Math.abs(d*sin(a)):d*sin(a)
     const h=Math.sqrt(1-u*u-v*v)
     const dot=mesh(new T.SphereGeometry(1,7,4),fleck,[x*u,y*h,z*v],cap)
     dot.quaternion.setFromUnitVectors(V(0,1,0),V(u/x,h/y,v/z).normalize())
     dot.scale.set(cut?.0024:.0032,.00085,cut?.0013:.0018)
   }
 }
 const board=r.group([0,0,0],table)
 box(walnut,[0,.014,0],[.598,.028,.403],.012,board)
 box(maple,[0,.023,0],[.588,.019,.394],.009,board)
 for(let s of [-1,1]){
   for(let j=0;j<2;j++)box(walnut,[s*(.249+.011*j),.0327,0],[j?.006:.003,.001,.382],.0004,board)
 }
 const surface=group([0,.034,0],board)
 const kitchen=group(cold?[.057,0,.061]:[0,0,0],cold?table:stove)
 kitchen.visible=false
 const ingredients=[]
 function sprig(p,x,y,z,angle,scale=1){
   const q=group([x,y,z],p)
   q.rotation.y=angle
   q.scale.setScalar(scale)
   rod(leaf,[0,0,-.045],[0,.003,.043],.0016,.001,q)
   for(let i=0;i<7;i++){
     const s=i%2?1:-1
     sphere(i%3?leaf:leafTip,[s*.011,.003+.0008*i,i*.011-.036],[.018,.003,.007],q).rotation.set(.22,s*.58,s*.16)
   }
   return q
 }
 // Cut narrow sectors off a small wheel. Both cut sides share the original
 // curved rind and the scatter of tiny eyes across the paste.
 const rind=n===0&&mat(0xc4792e),eye=n===0&&mat(0xd39c4f)
 function toma(q,i,side=0){
   const H=.032+.003*cos(i*5),R=.085+.003*sin(i*2)
   const start=side===1?0:-.402,end=side===-1?0:.402
   const shift=side*.017
   function sector(m,inner,outer,h,y){
     const path=new T.Shape()
     for(let j=0;j<=10;j++){
       const a=start+(end-start)*j/10
       path[j?'lineTo':'moveTo'](outer*sin(a)-shift,.047-outer*cos(a))
     }
     for(let j=10;j>=0;j--){
       const a=start+(end-start)*j/10
       path.lineTo(inner*sin(a)-shift,.047-inner*cos(a))
     }
     path.closePath()
     const g=new T.ExtrudeGeometry(path,{depth:h,bevelSize:.001,bevelThickness:.001,bevelSegments:2})
     mesh(g,m,[0,y,0],q).rotation.x=-PI/2
   }
   sector(pale,.011,R-.005,H,.001)
   sector(rind,R-.005,R,H,.001)
   sector(skin,R-.005,R+.0003,H*.44,.004)
   for(let j=0;j<9;j++){
     const a=.307*sin(i*7+j*13),d=.024+.049*((j*5+i*3)%9)/8
     if(side&&a*side<0)continue
     const w=.001+.0017*sin(6*i+j*2)**2
     sphere(eye,[d*sin(a)-shift,H+.002,d*cos(a)-.047],[w,.0006,w*.87],q)
   }
 }
 function piece(p){
   const q=group(origin,p)
   if(fungus){
     rod(pale,[0,0,0],[0,.039,fan?.009:0],.014,.01,q)
     mushroomCap(q,ingredients.length)
     if(n===32)for(let i=0;i<14;i++)sphere(toast,[.028*cos(i*2.4),.04+.0022*i,.028*sin(i*2.4)],[.006,.009,.006],q)
   }else if(herb){
     if(flower){
       for(let i=0;i<6;i++)sphere(skin,[.018*cos(i*PI/3),.009,.018*sin(i*PI/3)],[.016,.005,.01],q).rotation.y=-i*PI/3
       sphere(egg,[0,.012,0],[.009,.006,.009],q)
     }else sprig(q,0,.004,0,0)
   }else if(n===2){
     sphere(cream,[0,.031,0],[.036,.033,.036],q)
     sphere(toast,[0,.062,0],[.005,.005,.005],q)
   }else if(berry||nut){
     for(let j=0;j<5;j++){
       const a=j*PI/2
       sphere(skin,[j===4?0:.021*cos(a),j===4?.033:.014,j===4?0:.021*sin(a)],[.014,.014,.014],q)
       sphere(nut?pale:black,[j===4?0:.021*cos(a),j===4?.047:.028,j===4?0:.021*sin(a)],[.004,.002,.004],q)
     }
   }else if(n===0){
     toma(q,ingredients.length)
   }else if(n===1){
     box(skin,[0,.019,0],[.064,.036,.067],.008,q)
     box(pale,[0,.025,0],[.059,.034,.06],.008,q)
   }else{
     sphere(skin,[0,.031,0],[.039,.032,.034],q)
     if(fruit){
       rod(walnut,[0,.052,0],[.005,.076,0],.002,.002,q)
       sphere(leaf,[.016,.066,.002],[.018,.003,.007],q).rotation.z=.4
     }
   }
   return q
 }
 for(let i=0;i<5;i++){
   const q=piece(surface)
   q.position.set((i-2)*.087,.001,.008*sin(i*3.4))
   q.rotation.y=.3*cos(i)
   ingredients.push(q)
   shadow(surface,q.position.x,.0005,q.position.z,.037,.03)
 }
 if(dough)roll()
 else if(crush||steep)press()
 else chop()

 function roll(){
   for(let q of ingredients){q.position.z=-.135;q.scale.setScalar(.78)}
   const pastry=group([0,.001,.022],surface)
   sphere(pale,[0,.021,0],[.161,.024,.082],pastry)
   for(let j=1;j<44;j++)sphere(cream,[.18*sin(27*j),.001,.027+.126*cos(14*j)],[.003,.001,.002],surface)
   const pin=group([0,.075,.101],surface)
   // Project the existing long fibers through the barrel. The caps have
   // separate vertices, whose radial coordinate follows the growth rings.
   function turned(o,radius,span){
     const {uv,normal,position}=o.geometry.attributes
     for(let i=0;i<uv.count;i++){
       const x=position.getX(i)/radius,z=position.getZ(i)/radius
       if(Math.abs(normal.getY(i))>.99)uv.setXY(i,.4+.09*x,.3+.16*Math.hypot(x,z)+.035*x)
       else uv.setXY(i,.5+span*(uv.getY(i)-.5),.56+.18*x+.045*z)
     }
   }
   turned(rod(maple,[-.176,0,0],[.176,0,0],.034,.034,pin,32),.034,.91)
   for(let s of [-1,1]){
     rod(brass,[s*.171,0,0],[s*.189,0,0],.021,.019,pin)
     turned(rod(walnut,[s*.187,0,0],[s*.254,0,0],.014,.018,pin),.018,.24)
     sphere(walnut,[s*.254,0,0],[.016,.018,.018],pin)
   }
   const rub=sync('brush',6,.39)
   r.view([.02,.62,.512],[0,.078,0],40,table)
   r.step({parent:surface,from:[0,.068,.105],to:[0,.043,-.087],mode:'scrub',passes:3,hint:'Roll the dough back and forth',fx:'wood',
     move(p){
       pin.position.z=.022+.094*cos(PI*3*p)
       pin.position.y=.074-.023*p
       pin.rotation.x=(pin.position.z-.11)/.034
       pastry.scale.set(1+.23*p,1-.59*p,1+.55*p)
       rub(p)
     },done:transfer})
 }
 function press(){
   const pestle=group([0,.046,0],surface)
   sphere(walnut,[0,.015,0],[.046,.019,.048],pestle)
   rod(maple,[0,.018,0],[.053,.167,.033],.022,.016,pestle,20)
   sphere(walnut,[.053,.165,.033],[.023,.029,.023],pestle)
   const rub=sync(steep?'leaves':'mortar',7)
   r.view([.05,.584,.499],[0,.113,0],42,table)
   r.step({parent:surface,from:[-.172,.055,0],to:[.172,.055,0],mode:'scrub',passes:2,hint:steep?'Bruise the '+item.toLowerCase()+' with the pestle':'Crush the '+item.toLowerCase()+' under the pestle',
     move(p){
       const f=p*2
       const x=-.173*cos(PI*f)
       pestle.position.set(x,.004+.035*(1-p),.008*sin(PI*4*f))
       pestle.rotation.z=.14*sin(PI*2*f)
       ingredients.forEach((q,i)=>{
         const s=phase(f,(i-.55)/5,(i+.95)/5)
         q.scale.set(1+.15*s,1-.65*s,1+.35*s)
       })
       rub(p)
     },done:transfer})
 }
 function chop(){
   const knife=group([-.203,.091,0],surface)
   const blade=new T.Shape()
   blade.moveTo(.084,0)
   blade.lineTo(-.037,0)
   blade.quadraticCurveTo(-.106,0,-.129,.053)
   blade.lineTo(.084,.053)
   blade.closePath()
   const bevel=mesh(new T.ExtrudeGeometry(blade,{depth:.002,bevelEnabled:true,bevelSize:.001,bevelThickness:.0005,bevelSegments:1}),steel,[-.001,0,0],knife)
   bevel.rotation.y=-PI/2
   rod(iron,[0,.052,-.129],[0,.052,.084],.002,.002,knife)
   box(walnut,[0,.046,.14],[.027,.032,.12],.009,knife)
   box(brass,[0,.045,.087],[.029,.034,.011],.003,knife)
   for(let z of [.116,.168])rod(brass,[-.014,.046,z],[.014,.046,z],.004,.004,knife)
   const split=ingredients.map((q,i)=>{
     const halves=group(q.position.toArray(),surface)
     for(let s of [-1,1]){
       const h=group(origin,halves)
       if(herb)sprig(h,0,.003,0,1.3*s,.62)
       else if(fungus){
         box(pale,[0,.008,.005],[.023,.015,.045],.005,h)
         mushroomCap(h,i+.31*s,true)
       }else if(n===0){
         toma(h,i,s)
       }else if(n===1){
         box(skin,[0,.011,0],[.029,.023,.06],.004,h)
         box(pale,[0,.022,0],[.023,.003,.054],.001,h)
       }else if(n===2){
         sphere(cream,[0,.013,0],[.017,.013,.03],h)
         ring(h,pale,.011,.002,.025)
       }else if(berry||nut){
         for(let j=0;j<3;j++)sphere(skin,[0,.011,(j-1)*.024],[.012,.011,.011],h)
       }else{
         sphere(skin,[0,.013,0],[.018,.014,.031],h)
         sphere(pale,[0,.021,0],[.016,.008,.028],h)
         if(fruit)sphere(toast,[0,.029,0],[.003,.002,.005],h)
       }
     }
     halves.visible=false
     return halves
   })
   r.view([.282,.59,.424],[0,.092,.018],44,table)
   const hits=sync('chop',5,.87)
   const target=n===0?'the toma':n===1?'the rye bread':n===2?'the onions':item.toLowerCase()
   r.step({parent:surface,from:[-.174,.09,.038],to:[.174,.054,.038],hint:'Draw the knife across '+target,fx:'metal',
     move(p){
       const u=p*5,k=Math.min(4,Math.floor(u)),f=u-k
       knife.position.set((k-2)*.087+.087*phase(f,.67,1)*(k<4?1:0),.001+.092*(1-phase(f,0,.46)+phase(f,.51,.83)),.024*cos(TAU*f))
       knife.rotation.x=.11*cos(TAU*f)*smooth(knife.position.y/.06)
       hits(Math.min(1,p+.111))
       split.forEach((q,i)=>{
         const rel=u-i-.445
         q.visible=rel>=0
         ingredients[i].visible=!q.visible
         const s=phase(rel,0,.37)
         q.children.forEach((h,j)=>{
           const dir=j?1:-1
           h.position.set(dir*(.017+.007*s),.013*sin(PI*s),dir*.016*s)
           h.rotation.y=.36*dir*s
         })
       })
     },done(){
       ingredients.splice(0,ingredients.length,...split)
       transfer()
     }})
 }

 function transfer(){
   board.visible=false
   kitchen.visible=true
   const hob=group([.117,0,0],kitchen)
   const pan=group([0,.022,0],hob),H=deep?.14:.063
   let fire=()=>{}
   if(cold)disk(hob,walnut,.022,.151,.022)
   else fire=burner(hob,.184)
   shadow(kitchen,.117,.001,0,.17)
   const shell=cold?blue:deep?rust:iron
   lathe(pan,shell,[[0,0],[.138,0],[.15,.008],[.165,H*.39],[.18,H],[.17,H],[.15,.024],[0,.023]])
   lathe(pan,cold||deep?cream:black,[[.174,H],[.153,.03],[.139,.02],[0,.02]])
   ring(pan,cold?brass:steel,.175,.005,H)
   ring(pan,brass,.162,.002,H*.36)
   if(!deep){
     rod(iron,[.151,.039,0],[.237,.064,0],.019,.019,pan)
     rod(walnut,[.21,.056,0],[.377,.096,0],.024,.02,pan)
     rod(brass,[.208,.055,0],[.219,.058,0],.025,.025,pan)
   }else if(!cold)for(let side of [-1,1]){
     tube(pan,black,[[side*.167,.109,-.048],[side*.221,.112,-.044],[side*.221,.112,.044],[side*.167,.109,.048]],.013)
   }
   const y=deep?.112:.033
   const food=group([0,y,0],pan)
   const stock=mat(({
     soup:0xb95b21,noodle:0xcd862f,polenta:0xf1b332,egg:0xffc032,ricotta:0xfff1ca,tea:0x95b55b,drink:0xc59936,
     syrup:0x7f1924,preserve:pigment,bean:0xc47033,pear:0x7c2737,pesto:0x7a994b,rice:0xecc781,cream:0xffe8c1,
     granita:0xff6381,crepe:0xffe197
   })[method]||0xe2ad64,{roughness:.21})
   const golden=mat(0xf4d793,{roughness:.68})
   const paleColor=golden.color.clone(),brownColor=new T.Color(n===13?0x8f4220:0xc77931)
   if(deep||is('egg','crepe'))disk(food,stock,0,deep?.165:.14,.011)
   if(dough&& !is('biscuit','taralli')){
     disk(food,golden,.019,.147,.022,48)
     ring(food,golden,.137,.014,.017)
     if(is('tart')){
       disk(food,herb?leaf:skin,.024,.127)
       for(let i=-2;i<=2;i++)for(let s of [-1,1]){
         const h=Math.sqrt(.129**2-(i*.045)**2)
         const cross=group([0,.028+s*.001,0],food)
         cross.rotation.y=s*PI/4
         box(golden,[i*.045,0,0],[.013,.008,2*h],.003,cross)
       }
     }
   }
   if(is('pasta','noodle')){
     for(let i=0;i<14;i++){
       const pts=[]
       for(let j=0;j<15;j++){
         const a=i*2.4+j*.43,d=.066+.049*sin(i*1.61+a*.54)
         pts.push([d*sin(a),.007+i*.001+.008*sin(a*4),d*cos(a)])
       }
       tube(food,i%3?pale:egg,pts,.005)
     }
   }
   if(is('skewer')){
     for(let k=-1;k<=1;k++){
       rod(maple,[k*.067,.012,-.137],[k*.067,.012,.187],.005,.005,food)
       for(let i=-1;i<=1;i++)box(i===0?rust:leaf,[k*.067,.011,i*.061],[.05,.037,.03],.006,food)
     }
   }
   if(is('toast')){
     box(toast,[0,.009,0],[.218,.026,.16],.015,food)
     box(golden,[0,.022,0],[.205,.01,.147],.005,food)
   }
   const many=is('rice','bean','gnocchi','soup','noodle','granita')
   for(let i=0;i<(many?56:7);i++){
     const a=i*2.4,d=many?.143*Math.sqrt(i/56):i===0?0:.091
     const q=group([d*cos(a),.004,d*sin(a)],food)
     if(!many)q.position.set(d*sin(i*PI/3),.005,d*cos(i*PI/3))
     q.rotation.y=a
     if(is('rice','bean','gnocchi'))sphere(n===2?skin:pale,origin,is('rice')?[.013,.005,.005]:[.016,.009,.009],q)
     if(is('potato','apple','dumpling','pear'))sphere(is('apple')?skin:golden,[0,.011,0],[.04,.024,.037],q)
     if(is('ravioli')){
       box(pale,origin,[.061,.012,.061],.005,q)
       sphere(golden,[0,.008,0],[.024,.012,.024],q)
     }
     if(is('taralli'))ring(q,golden,.026,.01,.003)
     if(is('biscuit','fritter'))disk(q,golden,.011,.038,.019,12)
     if(is('granita'))mesh(new T.DodecahedronGeometry(.019),i%4?stock:cream,origin,q)
     if(is('greens'))sprig(q,0,.007,0,a,1.4)
     if(is('soup','noodle'))box(i%4?i%3?pale:leaf:rust,origin,[.013,.01,.011],.004,q)
   }
   const bowl=group([-.216,.001,.039],kitchen)
   shadow(kitchen,-.216,.001,.039,.104)
   lathe(bowl,blue,[[0,0],[.078,0],[.096,.015],[.129,.083],[.12,.083],[.096,.028],[0,.021]])
   ring(bowl,brass,.125,.004,.083)
   const start=[],end=[]
   for(let [i,q] of ingredients.entries()){
     kitchen.add(q)
     const a=TAU*i/5
     start.push(V(.061*sin(a),.033,.061*cos(a)))
     end.push(V(.117+.091*sin(a),.022+y+(dough?.031:deep?-.003:.019),.091*cos(a)))
     q.scale.setScalar(.84)
   }
   const mist=steam(pan,[0,y+.012,0],.082,.184)
   const sprinkle=sync(herb?'leaves':cold?'water':'simmer',2,.56)
   r.view([-.027,.73,.682],[-.019,.104,0],42,kitchen)
   fire(.56)
   r.step({parent:kitchen,from:[-.216,.075,.04],to:[.117,.022+y,0],hint:'Tip the '+(n===0?'toma':n===2?'onion':item.toLowerCase())+' into the '+(cold?'bowl':deep?'pot':'skillet'),
     move(p){
       const lift=phase(p,0,.48),tilt=phase(p,.34,.83)
       bowl.position.set(-.216+.183*lift,.001+(.242+H)*phase(p,0,.36),.039*(1-lift))
       bowl.rotation.z=-tilt*1.21
       for(let [i,q] of ingredients.entries()){
         const u=phase(p,.41+.064*i,.74+.064*i)
         const pos=start[i].clone().applyQuaternion(bowl.quaternion).add(bowl.position)
         q.position.copy(pos).lerp(end[i],u)
         q.position.y+=.03*sin(PI*u)
         q.rotation.z=-tilt*(1-u)
       }
       sprinkle(phase(p,.49,.93))
       if(!cold)mist(.31*p)
     },done(){
       r.tween(.36,u=>{
         bowl.position.x=-.033-.183*smooth(u)
         bowl.position.y=.001+(.242+H)*(1-phase(u,.34,1))
         bowl.rotation.z=-1.21*(1-u)
       },mix)
     }})
   function mix(){
     ingredients.forEach(q=>food.attach(q))
     const simmer=sync(cold?'mortar':'simmer',3,.54)
     const sounds=sync(cold?'leaves':'stir',4,.47)
     r.view([.133,.788,.417],[.117,.094,.004],39,kitchen)
     if(flip){
       const spatula=group([.052,.035,.085],pan)
       box(steel,origin,[.085,.004,.109],.002,spatula)
       rod(iron,[0,0,.049],[0,.049,.149],.009,.009,spatula)
       rod(walnut,[0,.048,.147],[0,.101,.257],.016,.014,spatula)
       r.step({parent:pan,from:[.052,.095,.16],to:[.012,.119,-.142],hint:'Flip with the spatula',
         move(p){
           const f=phase(p,.33,.94)
           spatula.position.set(.052*(1-p),.026+.063*sin(PI*f),.127-.13*p)
           spatula.rotation.x=.54*sin(PI*f)
           food.position.y=y+.184*sin(PI*f)
           food.rotation.x=-TAU*f
           fire(.78)
           mist(.58)
           simmer(p)
         },done(){sound('metal',.58);spatula.visible=false;finishDish()}})
     }else if(dough){
       const pat=group([-.118,.094,0],pan)
       disk(pat,maple,.025,.046,.025)
       disk(pat,walnut,.073,.016,.048)
       sphere(walnut,[0,.083,0],[.029,.023,.029],pat)
       r.step({parent:pan,mode:'scrub',passes:2,from:[-.107,.106,0],to:[.107,.106,0],hint:'Press the topping into the dough',
         move(p){
           pat.position.set(-.103*cos(2*PI*p),.056+.041*(.5+.5*cos(8*PI*p)),.055*sin(2*PI*p))
           ingredients.forEach(q=>q.scale.y=.84-.41*p)
           sounds(Math.min(1,p+.124))
         },done(){pat.visible=false;finishDish()}})
     }else{
       const spoon=group([0,y,0],pan)
       sphere(maple,origin,[.024,.009,.036],spoon)
       rod(walnut,[0,.003,.023],[.094,.228,.143],.009,.013,spoon)
       sphere(brass,[.094,.228,.143],[.013,.013,.013],spoon)
       const spots=ingredients.map(q=>q.position.clone())
       const verb=is('granita')?'Scrape the ice into flakes':is('pesto')?'Grind the leaves into a paste':steep?'Swirl the infusion':'Stir around the rim'
       r.step({parent:pan,mode:'turn',turns:1.12,from:[0,y,0],hint:verb,move(p){
         const a=TAU*p*1.23
         spoon.position.set(.094*sin(a),y+.005+.007*cos(a*2),.094*cos(a))
         spoon.rotation.y=.4*sin(a)
         food.rotation.y=.73*a
         ingredients.forEach((q,i)=>{
           const s=1-.37*p+.12*sin(i+a)*p
           q.position.set(spots[i].x*s,spots[i].y+.006*sin(i+a)*p,spots[i].z*s)
           q.rotation.y=a*.5
           q.scale.y=.84-p*(is('preserve','pesto')?.69:.23)
         })
         if(!cold){fire(.78);mist(.59)}
         sounds(p)
         simmer(p)
       },done(){spoon.visible=false;finishDish()}})
     }
   }
   function finishDish(){
     const bubbles=[]
     if(!cold&&deep)for(let i=0;i<18;i++){
       const a=i*2.4,d=.139-.024*(1+sin(i*3))
       bubbles.push(sphere(pale,[d*cos(a),.001,d*sin(a)],[.004,.003,.004],food))
     }
     // Let each flake settle on the actual crust, noodles or fruit below it.
     const garnish=[],targets=[...food.children]
     const ray=new T.Raycaster()
     food.updateWorldMatrix(true,true)
     const sweet=is('granita','preserve','syrup','cream','pear','apple','dumpling')||dough&&!herb
     for(let i=0;i<19;i++){
       const a=i*2.4,d=.123*Math.sqrt(i/19)
       ray.set(food.localToWorld(V(d*cos(a),.25,d*sin(a))),V(0,-1,0))
       const hit=ray.intersectObjects(targets,true)[0]
       if(!hit)continue
       const high=food.worldToLocal(hit.point).y+.0018
       const q=box(sweet?cream:steep?leafTip:i%3?leaf:pale,[d*cos(a),high,d*sin(a)],sweet?[.006,.004,.005]:[.014,.004,.007],.002,food)
       q.rotation.y=a
       garnish.push([q,high])
     }
     const finishSound=sync(cold?'leaves':dough?'fire':'simmer',2,.56)
     r.step({parent:pan,mode:'hold',seconds:1.3,from:[0,y+.021,0],
       hint:cold?'Hold to sprinkle':dough?'Hold over the heat until golden':steep?'Hold to steep':flip?'Hold to brown the edges':'Hold to simmer',
       move(p){
         if(!cold){fire(.71+.29*p);mist(.42+.51*p)}
         golden.color.copy(paleColor).lerp(brownColor,p*.84)
         food.scale.y=1+(dough?.54:.031)*p
         if(is('preserve','syrup'))stock.color.setHex(pigment).multiplyScalar(1-.42*p)
         garnish.forEach(([q,y],i)=>{
           const f=phase(p,.23+i*.022,.54+i*.022)
           q.visible=f>0
           q.position.y=y+.211*(1-f)
           q.rotation.x=TAU*f
         })
         bubbles.forEach((q,i)=>q.scale.setScalar(.008*Math.abs(sin(i+p*14))))
         finishSound(Math.min(1,p+.36))
       },done(){
         r.hint('')
         r.view([.164,.454,.489],[.117,y+.025,0],41,kitchen)
         r.tween(1.1,u=>{fire(.74*(1-u));if(!cold)mist(.89-.31*u)},()=>r.finish())
       }})
   }
 }
}
