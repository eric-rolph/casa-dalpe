import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {linen} from './linen.js'
import {morsel} from './morsel.js'

const {sin,cos,PI,sqrt,max,min}=Math,tau=2*PI
const smooth=(t,a=0,b=1)=>T.MathUtils.smoothstep(t,a,b)
const v=(...a)=>new T.Vector3(...a), O=[0,0,0]
const polar=(a,d,y=0)=>[sin(a)*d,y,cos(a)*d]
const col=(c,b,k)=>new T.Color(c).lerp(new T.Color(b),k)

// Batch the folds of the napkin, the painted rim and individual grains once.
// Keep the lifted lid, steam and moving ingredients clear of this pass.
function batch(g){
 const parts=new Map()
 g.updateWorldMatrix(true,true)
 const local=g.matrixWorld.clone().invert(),geos=new Set()
 g.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.geometry.attributes.normal||Array.isArray(o.material))return
   const src=o.geometry,geo=src.index?src.toNonIndexed():src.clone()
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(local,o.matrixWorld))
   geos.add(src)
   if(!parts.has(o.material))parts.set(o.material,[])
   parts.get(o.material).push(geo)
 })
 g.clear()
 geos.forEach(geo=>geo.dispose())
 for(const [m,pieces] of parts){
   const o=new T.Mesh(mergeGeometries(pieces),m)
   o.castShadow=o.receiveShadow=!m.transparent;g.add(o)
   pieces.forEach(geo=>geo.dispose())
 }
}

// A few millimetres of relief on a surface catch much more of the light than
// a flat circle. Use the same profile when setting fruit or oil on top.
// Two reusable maps for caramelised pores and broad, feathered contact shade.
// The pattern is fixed in object space as the pan turns over.
let toastMap,shadeMap
function patina(){
 if(toastMap)return toastMap
 const N=192,data=new Uint8Array(N*N*4),mask=new Uint8Array(data.length)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const u=x/N,v=y/N,k=4*(y*N+x),a=tau*u,b=tau*v
   const noise=sin(411.18*x+92.8*y)*19917.325
   const grain=noise-Math.floor(noise)
   const flecks=sin(6*a+sin(4*b)*2.4)*cos(8*b+sin(a*3))+sin(a*15+b*13)*cos(a*5-b*18)*.57
   const f=min(1,.13*grain+.23*max(0,flecks)+.32*max(0,flecks-.68)+(grain>.982?.36:0))
   data.set([255-155*f,255-223*f,255-249*f,255],k)
   const m=255*(1-smooth(Math.hypot(u-.5,v-.5),.05,.5))
   mask.set([m,m,m,255],k)
 }
 toastMap=new T.DataTexture(data,N,N)
 shadeMap=new T.DataTexture(mask,N,N)
 for(const tex of [toastMap,shadeMap]){
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
   tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 }
 return toastMap
}

// Each wedge has a curved cut face, bevelled red peel and a flash of glaze.
function orchard(ctx){
 const {r,tube}=ctx
 const peel=r.mat(0xc23419,{roughness:.23}),flesh=r.mat(0xffdb82,{roughness:.31})
 const glint=r.mat(0xfff3bd,{emissive:0x6d471a})
 return (parent,at,angle=0,scale=1)=>{
   const wedge=r.group(at,parent)
   wedge.rotation.y=angle;wedge.scale.setScalar(scale)
   const shape=new T.Shape(),arc=[]
   for(let i=0;i<=22;i++){
     const f=i/22,x=(f-.5)*.079,z=.018*sin(PI*f)
     if(!i)shape.moveTo(x,-z)
     else shape.lineTo(x,-z)
     arc.push([x,.004,z])
   }
   shape.quadraticCurveTo(0,-.004,-.0395,0)
   const g=new T.ExtrudeGeometry(shape,{depth:.006,bevelSize:.0012,bevelThickness:.0014,bevelSegments:2})
   r.mesh(g,flesh,O,wedge).rotation.x=-PI/2
   tube(wedge,peel,arc,.0036)
   tube(wedge,glint,arc.slice(5,13).map(([x,,z])=>[x,.0075,z]),.00078)
   return wedge
 }
}

function spread(r,parent,radius,height,pigment,rough=.42,relief=.0016){
 const xyz=[],uv=[],colors=[],faces=[],rings=23,sides=72
 const tint=new T.Color(pigment)
 const top=(x,z)=>height+relief*(.37*sin(109*x+54*z)+.37*cos(127*z-67*x)+.33*sin(209*z+217*x))
 for(let j=0;j<=rings;j++){
   for(let k=0;k<(j?sides:1);k++){
     const a=k*tau/sides,t=j/rings,x=radius*t*sin(a),z=radius*t*cos(a)
     const i=xyz.length/3
     xyz.push(x,top(x,z),z);uv.push(x*7.4+.5,z*7.4+.5)
     const light=.98+.087*sin(177*x)*cos(103*z)+.057*sin(351*x-z*42)-.54*t**10
     colors.push(tint.r*light,tint.g*light,tint.b*light)
     if(!j)continue
     const next=i+(k===sides-1?1-sides:1)
     if(j===1)faces.push(0,i,next)
     else faces.push(i-sides,i,next,next,next-sides,i-sides)
   }
 }
 const geo=new T.BufferGeometry()
 for(const [name,array,n] of [['position',xyz,3],['normal',new Float32Array(xyz.length),3],['uv',uv,2],['color',colors,3]])
   geo.setAttribute(name,new T.Float32BufferAttribute(array,n))
 geo.setIndex(faces);geo.computeVertexNormals()
 const obj=r.mesh(geo,r.mat(0xffffff,{vertexColors:true,roughness:rough,map:patina(),bumpMap:toastMap,bumpScale:.0015}),O,parent)
 return {obj,top}
}

function serve(ctx){
 const {r,table,cream,walnut,brass,steel,blue,lathe,ring,tube,disk,shadow,steam}=ctx
 const {group,mat,box,rod,sphere,mesh}=r
 const {form,items,color}=r.mix
 const is=(...a)=>a.includes(form)
 const sweet=is('tart','cake','jam','pancake','tea'),soup=is('soup'),tea=is('tea')
 const baked={map:patina(),bumpMap:toastMap,bumpScale:.0016}
 const ivory=mat(0xffedc1),honey=mat(0xf3b131,{roughness:.18}),crumb=mat(0xe19143,baked)
 const crustDark=mat(0x904117,baked),shine=mat(0xffefbc,{emissive:0x92601d})
 const shade=new T.MeshBasicMaterial({color:0x361306,alphaMap:shadeMap,transparent:true,opacity:.58,depthWrite:false})
 const contact=(parent,x,y,z,w,d=w,a=0)=>{
   const m=mesh(new T.PlaneGeometry(w*2,d*2),shade,[x,y,z],parent)
   m.rotation.set(-PI/2,a,0,'YXZ')
 }
 const gleam=(parent,x,y,z,a,rad,length=1.4)=>{
   const path=[]
   for(let i=0;i<8;i++){
     const b=a+length*i/7
     path.push([x+sin(b)*rad,y,z+cos(b)*rad])
   }
   tube(parent,shine,path,.00086)
 }
 const sugar=mat(0xfff4db),sage=mat(0x498126),basil=mat(0x83a53a),pepper=mat(0x612e1f)
 const root=group([-.028,.002,0],table),detail=group(O,root)
 const cloth=group(O,detail)
 cloth.rotation.y=.098
 box(mat(0xffffff,{map:linen(r.state.ricette?.linen),roughness:1}),[0,.003,0],[.602,.006,.486],.004,cloth)
 for(let sign of [-1,1]){
   for(let i=0;i<48;i++){
     const x=.012*i-.282
     rod(ivory,[x,.003,sign*.242],[x+.003*sin(i),.002,sign*(.253+.004*sin(i*7))],.0023,.0013,cloth,5)
   }
   box(cream,[.281*sign,.006,0],[.003,.0004,.482],.0001,cloth)
 }
 const plate=group([0,.006,0],detail)
 const jade=mat(0x184e50,{roughness:.21}),clay=mat(0xffedcf,{roughness:.26})
 const keepsake=r.state.ricette?.clues?.length>=3
 const glaze=keepsake?mat(0xf6e6b9,{roughness:.18}):sweet?clay:jade
 const pattern=keepsake?mat(0x233e84,{roughness:.22}):sweet?jade:clay
 const meadow=keepsake?mat(0x448679,{roughness:.25}):null
 lathe(plate,glaze,[[0,0],[.109,0],[.139,.013],[.165,.023],[.183,.022],[.19,.026],[.19,.033],[.182,.034],[.16,.033],[.129,.019],[.104,.012],[0,.012]],O,72)
 ring(plate,brass,.188,.0017,.033);ring(plate,pattern,.163,.0011,.034)
 ring(plate,pattern,.183,.001,.034)
 // Repeated five-petal flowers on the fired porcelain.
 for(let i=0;i<40;i++){
   const a=tau*i/40
   const x=.173*sin(a),z=.173*cos(a)
   if(keepsake&&i%2){
     for(const sign of [-1,1]){
       const leaf=mesh(new T.SphereGeometry(1,10,5),meadow,polar(a+.025*sign,.174,.0341),plate)
       leaf.scale.set(.006,.0006,.002);leaf.rotation.y=a+sign*.46
     }
   }
   if(i%(keepsake?2:4)===0)for(let k=0;k<5;k++){
     const b=a+tau*k/5
     const d=mesh(new T.SphereGeometry(1,8,4),pattern,[x+.005*sin(b),.0338,z+.005*cos(b)],plate)
     d.scale.set(keepsake?.0024:.0017,.00047,.0039);d.rotation.y=b
   }
   const seed=mesh(new T.SphereGeometry(1,8,4),i%2?pattern:brass,[x,.0337,z],plate)
   seed.scale.set(.0015,.0008,i%2?.0025:.0019);seed.rotation.y=a
 }
 shadow(root,0,.0066,0,.141)
 const tool=group([.233,.014,.016],detail)
 tool.rotation.y=.11
 rod(walnut,[0,0,.149],[0,0,.021],.011,.008,tool)
 for(let z of [.034,.133])rod(brass,[0,0,z],[0,0,z+.005],.011,.011,tool)
 rod(steel,[0,0,.025],[0,.002,-.067],.006,.005,tool)
 if(soup||tea||is('risotto','polenta','jam')){
   const spoon=sphere(steel,[0,.004,-.098],[.029,.01,.043],tool)
   const pos=spoon.geometry.attributes.position
   for(let i=0;i<pos.count;i++)pos.setY(i,-Math.abs(pos.getY(i))+.34*pos.getY(i))
   spoon.geometry.computeVertexNormals()
 }else{
   box(steel,[0,.003,-.073],[.031,.006,.018],.004,tool)
   for(let i=-1.5;i<=1.5;i++)rod(steel,[.0087*i,.003,-.076],[.009*i,.009,-.123],.0028,.001,tool,7)
 }
 shadow(root,.23,.0067,.03,.014,.134)
 const food=group([0,.006,0],detail)
 contact(food,0,.018,0,soup||tea?.138:.152)
 const apple=items.includes('Apple')&&is('pancake','tart')
 const cheese=items.includes('Toma')&&is('skillet','polenta')
 // A finished batter or sauce incorporates these ingredients.
 const binder=n=>['Honey','Milk','Butter','Buckwheat flour'].includes(n)||n==='Egg'&&!is('skillet','salad','soup')
 const cuts=items.filter(n=>!(binder(n)||tea&&n==='Lemon'||
   apple&&n==='Apple'||cheese&&n==='Toma'||is('risotto')&&n==='Rice'))
 const chip=(m,p,w,h=w,d=w)=>{
   const q=mesh(new T.SphereGeometry(1,8,5),m,p,food)
   q.scale.set(w,h,d);return q
 }
 const scatter=(count,rad,fn)=>{
   for(let i=0;i<count;i++){
     const a=i*2.399,d=rad*sqrt((i+.38)/count)
     fn(d*sin(a),d*cos(a),a,d,i)
   }
 }
 let y=.025,radius=.112,garnishRadius=.064,size=.05
 if(soup||tea){
   const a=tea?.104:.147
   const h=tea?.121:.094
   lathe(food,sweet?blue:clay,[[0,.012],[a*.52,.012],[a*.75,.026],[a*.9,h*.56],[a,h],[a-.008,h],[a*.75,.04],[0,.021]],O,64)
   ring(food,brass,a-.002,.003,h)
   ring(food,sweet?cream:blue,a*.974,.002,h-.014)
   if(tea)tube(food,blue,[[a*.91,h-.016,0],[a+.037,h-.018,0],[a+.038,.069,0],[a*.8,.04,0]],.009)
   y=h-.014;radius=a-.014
   const liquid=spread(r,food,radius,y,tea?0x963d0d:color,.19,.0009)
   for(let i=0;i<4;i++)gleam(food,0,y+.001,0,1.1*i+.25,radius*(.79+i*.038),i%2?.19:.52)
   contact(food,0,.015,0,a*.99)
   garnishRadius=tea?.047:.070;size=tea?.024:.043
   if(!tea)scatter(46,radius*.96,(x,z,a,d,i)=>{
     const w=.0014+.0065*(.5+.5*sin(a))**3
     chip(i%3?honey:ivory,[x,liquid.top(x,z),z],w,w*.18,w)
   })
   if(soup){
     const swirl=[]
     for(let i=0;i<45;i++){
       const a=i*.235,x=sin(a)*i*.00235,z=cos(a)*i*.00235
       swirl.push([x,liquid.top(x,z),z])
     }
     tube(food,ivory,swirl,.0027)
     scatter(12,.111,(x,z,a)=>box(crumb,[x,y+.002,z],[.017,.009,.015],.002,food).rotation.set(.075,a,.13))
   }else{
     if(items.includes('Lemon')){
       const slice=group([-.056,h+.005,-.074],food)
       slice.rotation.set(1.07,.21,-.33)
       disk(slice,honey,0,.046,.008,48)
       disk(slice,ivory,.001,.043,.0015,48)
       disk(slice,mat(0xffc03c,{roughness:.27}),.002,.039,.0013,48)
       for(let i=0;i<10;i++){
         const a=i*tau/10
         rod(ivory,[0,.002,0],polar(a,.04,.002),.0022,.00087,slice,7)
         gleam(slice,0,.0024,0,a+.08,.036,.34)
       }
     }
     const leaf=group([-.012,y+.001,.011],food);leaf.rotation.y=.76
     sphere(sage,O,[.014,.0023,.031],leaf)
     rod(basil,[0,.003,-.034],[0,.003,.029],.0017,.00035,leaf)
     for(let i=0;i<4;i++)for(const s of [-1,1]){
       const z=i*.009-.021
       rod(basil,[0,.0026,z],[s*.011,.001,z+.011],.00068,.0003,leaf)
     }
     for(let k=0;k<3;k++){
       const wedge=group([-.081-k*.016,.022+.006*k,.082-k*.025],food)
       wedge.rotation.y=.25*k
       disk(wedge,crumb,.008,.031,.012,12)
       disk(wedge,ivory,.009,.027,.004,12)
     }
   }
 }else if(is('cake')){
   // Cut the honey sponge across the grain. The cream layers remain visible
   // all the way down the long cut face, even in the overhead view.
   const wedge=group([0,.015,0],food)
   wedge.rotation.y=.29
   const shape=new T.Shape()
   shape.moveTo(-.126,0);shape.lineTo(.066,-.085)
   shape.quadraticCurveTo(.116,0,.066,.085);shape.lineTo(-.126,0)
   const layer=(m,base,depth)=>{
     const geo=new T.ExtrudeGeometry(shape,{depth,bevelSize:.002,bevelThickness:.0016,bevelSegments:3})
     const uv=geo.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*9,uv.getY(i)*9)
     mesh(geo,m,[0,base,0],wedge).rotation.x=-PI/2
   }
   const sponge=mat(0xe3a157,baked)
   for(let i=0;i<3;i++){
     layer(sponge,.028*i,.021)
     layer(i===2?honey:ivory,.028*i+.021,.007)
   }
   y=.103
   for(let j=0;j<7;j++){
     const z=(j-3)*.021,x=.076-.013*((j-3)/3)**2
     sphere(ivory,[x,.088,z],[.015,.012,.014],wedge)
     sphere(sugar,[x+.001,.096,z],[.009,.009,.008],wedge)
   }
   for(let i=0;i<110;i++){
     const u=(i*.618034)%1,x=-.122+.185*u,z=.084*u
     const q=mesh(new T.SphereGeometry(.00085+.001*sin(i*19)**2,6,4),i%4?crumb:crustDark,
       [x,.028*(i%3)+.011+.009*sin(i*42),z+.0025],wedge)
     q.scale.x=1.38
   }
   for(let j=0;j<4;j++){
     const x=.038-j*.035,z=.068-j*.015
     tube(wedge,crustDark,[[x-.009,.086,-z],[x+.006,.086,0],[x,.086,z],[x,.079,z+.006],[x,.065+.004*j,z+.006]],.0027)
   }
   scatter(37,.127,(x,z,a,d,i)=>{
     if(z>.054&&d<.116)chip(i%2?crumb:sugar,[x,.016,z],.003,.002,.002)
   })
   garnishRadius=.033;size=.031
 }else if(sweet){
   const tart=is('tart'),jam=is('jam')
   const count=is('pancake')?3:1
   const h=tart?.036:jam?.023:.013
   const rad=jam?.099:.124
   for(let i=0;i<count;i++){
     const crust=group([.004*sin(i*3),.014+i*h,.005*cos(i*4)],food)
     lathe(crust,crumb,[[0,0],[rad*.93,0],[rad,h*.24],[rad+.001,h*.67],[rad*.95,h],[0,h]],O,64)
     ring(crust,ivory,rad,.0017,h*.46)
     ring(crust,crustDark,rad*.986,.002,h*.16)
     ring(crust,crumb,rad*.955,.002,h*.92)
   }
   y=.014+h*count+.001
   const base=tart||jam?color:col(color,0xe9a455,.64)
   const surface=spread(r,food,rad*.955,y,base,tart||jam?.22:.69)
   scatter(175,rad*.94,(x,z,a,d,i)=>{
     const w=.0009+.0023*(.5+.5*sin(i*29.1))**3
     chip(i%4?crustDark:ivory,[x,surface.top(x,z),z],w,.00059,w*.76)
   })
   if(tart){
     for(let i=0;i<42;i++){
       const a=i*tau/42
       chip(crumb,polar(a,.116,y-.001),.013,.009,.0075).rotation.y=a-.54
     }
     if(!apple)for(let side of [-1,1])for(let j=-2;j<=2;j++){
       const q=group([0,y+.002+side*.0017,0],food)
       q.rotation.y=side*.79
       box(ivory,[j*.041,.002,0],[.011,.005,2*sqrt(.114**2-(j*.041)**2)],.002,q)
     }
     if(!apple)y+=.006
   }else if(is('pancake')){
     // Irregular honey puddles flow over the upper pancake onto the next.
     const amber=mat(0xc5670c,{roughness:.19})
     const pool=mesh(new T.SphereGeometry(1,48,10),amber,[-.009,y+.001,0],food)
     pool.scale.set(.086,.0043,.076)
     for(const [a,width,drop] of [[.32,.018,.021],[.68,.009,.011],[2.63,.012,.016]]){
       const g=group([0,y,0],food);g.rotation.y=a
       // Each ribbon starts broad and flat, thinning over the browned edge.
       const spine=new T.CatmullRomCurve3([[0,.003,.047],[.005,.002,.084],[.002,.002,.11],[0,-.002,.124],[0,-drop,.127]].map(p=>v(...p)))
       const path=spine.getPoints(36),pos=[],faces=[]
       path.forEach((p,i)=>{
         const t=i/36,dx=width*(1.08-.87*smooth(t,0,.95)),normal=spine.getTangent(t)
         for(let j=0;j<12;j++){
           const c=cos(tau*j/12),h=.0027*sin(tau*j/12)
           pos.push(p.x+dx*c,p.y+h*normal.z,p.z-h*normal.y)
           if(i){
             const k=i*12+j,l=i*12+(j+1)%12
             faces.push(k-12,l-12,k,l-12,l,k)
           }
         }
       })
       const ribbon=new T.BufferGeometry()
       ribbon.setAttribute('position',new T.Float32BufferAttribute(pos,3));ribbon.setIndex(faces);ribbon.computeVertexNormals()
       ribbon.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
       mesh(ribbon,amber,O,g)
       sphere(amber,[0,-drop,.127],[.24*width,.004,.003],g)
       tube(g,shine,path.slice(14,28).map(p=>[p.x-.001,p.y+.0029,p.z+.001]),.00059)
     }
     gleam(food,-.009,y+.0042,0,1.41,.061,.78)
     const butter=group([.026,y+.006,-.026],food)
     butter.rotation.y=.37
     contact(butter,0,-.001,0,.041,.032)
     box(mat(0xffdc6b,{roughness:.27}),[0,.006,0],[.045,.014,.036],.004,butter)
     box(shine,[-.001,.013,0],[.038,.0007,.029],.0003,butter)
     y+=.005
   }else{
     const syrup=mat(col(color,0xd8841a,jam?.06:.28),{roughness:.21})
     for(let j=0;j<2;j++){
       const line=[]
       for(let i=0;i<36;i++)line.push([-.081+i*.0046,y+.002,.031*sin(i*.44+j)+.018*(j?1:-1)])
       tube(food,syrup,line,.003)
     }
     scatter(110,rad*.89,(x,z,a)=>chip(cos(a)>.21?sugar:crumb,[x,y+.001,z],.0015,.0009,.0013))
     y+=.002
   }
   if(apple){
     const slice=orchard(ctx),n=tart?19:6
     for(let i=0;i<n;i++){
       const a=tart?i*tau/n:(i-2.5)*.31-.99
       const wedge=slice(food,polar(a,tart?.071:.059,y+.008+(tart?0:.0015*i)),a-(tart?.54:1.23),tart?1.07:.98)
       wedge.rotation.order='YXZ';wedge.rotation.z=.299
       contact(food,wedge.position.x,y+.001,wedge.position.z,.048,.029,a-.54)
     }
     if(tart)for(let i=0;i<8;i++){
       const a=i*tau/8
       const q=slice(food,polar(a,.028,y+.015),a-.6,.68)
       q.rotation.order='YXZ';q.rotation.z=.3
     }
     y+=tart?.023:.011
   }
   garnishRadius=jam?.045:.063;size=.039
 }else{
   const pasta=is('pasta'),gnocchi=is('gnocchi'),salad=is('salad'),rice=is('risotto'),polenta=is('polenta')
   const base=col(color,polenta?0xfdbb30:rice?0xffdfa0:0xc86e1e,polenta?.68:rice?.44:.16)
   y=polenta||rice?.036:.022
   lathe(food,mat(base,baked),[[0,.012],[.112,.012],[.128,.021],[.126,y-.002],[0,y-.003]],O,56)
   spread(r,food,.127,y,base,.28)
   if(pasta){
     for(let i=0;i<18;i++){
       const path=[]
       for(let j=0;j<30;j++){
         const a=2.4*i+j*.26,d=.108-i*.0046+.014*sin(i*6+a*3)
         path.push([sin(a)*d,y+.0024*i+.005*cos(a*3+i),cos(a)*d])
       }
       const q=tube(food,i%3?ivory:honey,path,.007)
       q.scale.y=.81
     }
     y+=.022
   }else if(gnocchi){
     scatter(24,.112,(x,z,a,d)=>{
       const q=group([x,y+.007,z],food);q.rotation.y=a+.54*sin(a*3)
       sphere(ivory,O,[.022,.014,.014],q)
       for(let k=-2;k<=2;k++){
         const f=sqrt(1-k*k*.075)
         const ridge=mesh(new T.SphereGeometry(1,9,6),ivory,[k*.006,.006*f,0],q)
         ridge.scale.set(.0036,.009*f,.013*f)
       }
     })
     y+=.018
   }else if(rice){
     const saffron=mat(0xf6c977,{roughness:.24})
     scatter(460,.126,(x,z,a,d,i)=>{
       const level=.009*(1-d/.126)+.002*sin(i*7.91)
       const q=chip(i%13?i%3?ivory:saffron:honey,[x,y+level,z],.008,.004,.0043)
       q.rotation.set(.29,a*5+sin(i*17.42)*1.85,.14*cos(i))
       if(i%4===0)contact(food,x,y+level-.001,z,.013,.008,q.rotation.y)
     })
     y+=.008
     if(items.includes('Butter')){
       const pat=group([.036,y+.001,-.04],food);pat.rotation.y=.36
       sphere(honey,[0,-.003,0],[.035,.005,.027],pat)
       box(mat(0xffdf73,{roughness:.29}),[0,.004,0],[.036,.011,.031],.003,pat)
       gleam(pat,0,.001,0,.71,.023,.86)
     }
   }else if(polenta){
     for(let i=1;i<=7;i++)ring(food,honey,.015*i,.0035,y+.004-.0006*i)
     y+=.004
   }else{
     const golden=mat(0xf5b453,{...baked,roughness:.43})
     scatter(34,.111,(x,z,a,d,i)=>{
       const height=y+.005+.015*(1-d/.112)
       const q=chip(salad?i%5?basil:sage:i%3?golden:crumb,[x,height,z],.027,salad?.004:.011,.017)
       q.rotation.set(.13,a+.71,cos(a*6)*(salad?.61:.28))
       contact(food,x,y+.002,z,.033,.027,a+.71)
       if(!salad)for(let k=0;k<4;k++){
         const u=.012*cos(3*i+k*1.7),w=.008*sin(17*i+k*1.23)
         chip(crustDark,[x+u,height+.009,z+w],.0027,.0011,.0018)
       }
     })
     y+=.017
   }
   if(cheese){
     // Toma stretches between the roasted potatoes in uneven ribbons.
     const melt=mat(0xffda75,{roughness:.25})
     const level=y+(polenta?.001:.005)
     for(let i=0;i<8;i++){
       const a=i*tau/8+.38
       const q=group([0,level,0],food);q.rotation.y=a
       const d=.085+.016*sin(4.33*i)
       tube(q,melt,[[0,.009,.007],[.002,.008,.033],[-.009,.004,.064],[0,-.003,d],[.008,-.011,d+.012]],.009)
       sphere(melt,[.002,-.004,d],[.017,.0055,.021],q)
       gleam(q,0,.001,d,.5,.008,1.15)
     }
     scatter(13,.076,(x,z,a,d,i)=>{
       const h=level+.01*(1-d/.076)
       chip(melt,[x,h,z],.032,.008,.021).rotation.y=a
       for(let k=0;k<4;k++)chip(k%2?crumb:honey,[x+.013*sin(i*9+k*2),h+.0068,z+.01*cos(i*2+k)],.003,.0015,.0036)
     })
     y=level+.016
   }
   scatter(56,.118,(x,z,a,d,i)=>{
     const slope=cheese?.022:rice?.007:is('skillet','salad')?.009:0
     chip(i%6?i%3?sage:basil:pepper,[x,y+.001-slope*d/.118,z],.004,.0019,.0017).rotation.y=a*.39
   })
 }
 // Top each serving with actual cuts from the chosen ingredients. Find the
 // height of the crust / pasta under each morsel, excluding earlier slices.
 batch(detail)
 const ray=new T.Raycaster()
 root.updateWorldMatrix(true,true)
 const garnish=group([0,.006,0],root)
 const count=cuts.length?max(tea?2:is('risotto','cake')?2:5,cuts.length):0
 for(let i=0;i<count;i++){
   const a=i*tau/count+.34,d=garnishRadius*(1+.14*sin(5*i))
   const [x,,z]=polar(a,d)
   ray.set(garnish.localToWorld(v(x,.26,z)),v(0,-1,0))
   const hit=ray.intersectObject(detail,true)[0]
   const top=hit?garnish.worldToLocal(hit.point).y:y
   const name=cuts[i%cuts.length]
   const q=morsel(r,name,garnish,size*(1+.17*cos(i*8)),true)
   q.position.set(x,top-.002,z);q.rotation.y=a+sin(i*2.4)
   contact(garnish,x,top+.0006,z,.69*size,.59*size,q.rotation.y)
   if(name==='Onion'&&is('risotto'))q.scale.setScalar(.67)
 }
 const sprig=group([apple&&is('pancake')?-.024:0,y+.005,0],garnish)
 if(!tea)contact(sprig,0,-.004,0,.038)
 for(let i=0;i<(tea?0:5);i++){
   const a=tau*i/5
   const leaf=group(O,sprig);leaf.rotation.y=a
   sphere(i%2?sage:basil,[0,.004,.013],[.009,.0025,.017],leaf).rotation.x=-.28
   rod(ivory,[0,.001,0],[0,.011,.027],.00085,.00018,leaf,6)
 }
 const mist=steam(root,[0,y+.028,0],.057,.175)
 root.visible=false
 return {root,mist}
}

export function alpenPot(ctx){
 const {r,stove,walnut,maple,black,iron,brass,steel,cream,blue,rust,lathe,ring,tube,disk,sync,shadow,steam,burner}=ctx
 const {group,mat,box,rod,sphere,sound}=r
 const {items,form,color}=r.mix
 const is=(...a)=>a.includes(form)
 const flip=is('pancake','skillet'),bake=is('cake','tart'),salad=is('salad'),crush=is('jam','tea')
 const fold=is('gnocchi','pasta','salad')
 const tea=is('tea'),rice=is('risotto'),pasta=is('pasta'),gnocchi=is('gnocchi')
 const cold=bake||salad,low=flip
 const h=low?.071:.153,y=low?.038:.114
 const cx=.144
 const counter=group(O,stove),hob=group([cx,0,-.015],counter)
 const fire=cold?()=>{}:burner(hob,.179)
 if(cold)disk(hob,walnut,.022,.174,.022)
 const vessel=group([0,.022,0],hob),shell=group(O,vessel)
 const wall=cold||tea?blue:low?iron:rust
 lathe(shell,wall,[[0,0],[.139,0],[.155,.012],[.168,h*.43],[.181,h-.006],[.181,h],[.173,h],[.154,.03],[0,.012]],O,56)
 lathe(shell,low?black:cream,[[.176,h],[.171,h-.008],[.151,.019],[0,.016]],O,56)
 ring(shell,cold?blue:steel,.178,.005,h)
 ring(shell,brass,.174,.002,h*.73)
 ring(shell,brass,.16,.002,h*.29)
 if(low){
   rod(iron,[.161,.036,0],[.31,.076,0],.018,.012,shell)
   rod(walnut,[.243,.058,0],[.396,.099,0],.024,.018,shell)
   for(let s of [.251,.38])rod(brass,[s,.059+.27*(s-.243),0],[s+.007,.061+.27*(s-.243),0],.024,.024,shell)
 }else if(!cold)for(let sign of [-1,1]){
   tube(shell,black,[[.17*sign,.117,-.041],[.229*sign,.117,-.038],[.229*sign,.117,.038],[.17*sign,.117,.041]],.012)
   for(let z of [-.041,.041])rod(brass,[.162*sign,.117,z],[.192*sign,.117,z],.012,.015,shell)
 }
 batch(shell)
 shadow(hob,0,.001,0,.161)
 const broth=group([0,y,0],vessel)
 // Stock, steeped tea and fresh batter have very different surface finishes.
 const liquid=mat(tea?0x8f2c04:rice?0xefca86:bake?0xf1bc69:pasta?0xad501d:color,
   flip?{roughness:.38,map:patina(),bumpMap:toastMap,bumpScale:.0015}:{roughness:tea?.11:bake?.35:.24})
 const rich=liquid.color.clone()
 const start=new T.Color(tea?0xdf7814:rice?0xffe7c5:bake?0xffedd0:is('jam')?0xa32938:
   pasta||gnocchi?0xcf7c36:is('polenta')?0xf8be41:0xe39940)
 liquid.color.copy(start)
 const mist=steam(vessel,[0,y+.012,0],.081,.203)
 const stock=group(O,broth),contents=group(O,broth)
 const yolk=mat(0xf5b33d,{roughness:.28}),vanilla=mat(0xffdfa1,{roughness:.33})
 const gleam=mat(0xffefd0,{emissive:0x845322})
 const arc=(parent,m,a,d,span,height,width)=>{
   const path=Array.from({length:9},(_,i)=>polar(a+span*i/8,d,height))
   return tube(parent,m,path,width)
 }
 if(salad){
   const green=mat(0x6e9828)
   for(let i=0;i<33;i++){
     const a=2.4*i,d=.126*sqrt(i/33)
     sphere(green,polar(a,d,-.005),[.041,.008,.024],stock).rotation.set(.21*sin(i),a,.38*cos(a))
   }
 }else if(tea){
   // A dark well under a translucent meniscus leaves the submerged leaves
   // visible. A few arcs follow the spoon's wake without looking like oil.
   disk(stock,liquid,-.009,.164,.009,72)
   const glaze=mat(0xdb700c,{transparent:true,opacity:.34,depthWrite:false,roughness:.09})
   disk(stock,glaze,0,.166,.001,72)
   ring(stock,mat(0xae480d,{roughness:.15}),.163,.003,.0002)
   for(let i=0;i<7;i++)arc(stock,gleam,i*.94+.12,.144+.008*sin(3*i),i%2?.32:.087,.0009,i%2?.001:.00068)
   const herb=mat(0x648136),stem=mat(0xbcca69)
   for(let i=0;i<9;i++){
     const a=i*2.4,d=.04+.091*sqrt(i/9)
     const leaf=group(polar(a,d,i%3?.0007:-.005),contents)
     leaf.rotation.y=a+sin(i*6.81)
     sphere(herb,O,[.007,.0017,.019],leaf)
     rod(stem,[0,.0017,-.023],[0,.0016,.016],.0009,.00025,leaf,6)
   }
 }else{
   disk(stock,liquid,0,low?.143:.166,.014,60)
   ring(stock,liquid,low?.143:.164,.003)
   if(bake||is('polenta')){
     // Ridges of batter wind back into the whisk. The second colour shows
     // the folds of milk and honey before they disappear into the mixture.
     for(let i=0;i<5;i++){
       const path=[]
       for(let j=0;j<28;j++){
         const t=j/27,a=i*tau/5+t*2.96
         path.push(polar(a,.028+.127*t,.002+.0019*sin(t*6+i)))
       }
       tube(contents,i%2?vanilla:cream,path,.004)
       tube(contents,liquid,path.map(([x,y,z])=>[x*.92,y-.002,z*.92]),.008)
     }
   }else if(rice){
     const pearl=mat(0xfff0ca,{roughness:.33}),gold=mat(0xf3c379,{roughness:.31})
     for(let i=0;i<486;i++){
       const a=i*2.39996,d=.158*sqrt((i+.3)/486)
       const g=r.mesh(new T.SphereGeometry(1,8,5),i%13?i%4?pearl:gold:yolk,
         polar(a,d,.0017+.002*sin(i*18.7)),contents)
       g.scale.set(.0087+.001*cos(a),.0037,.0044)
       g.rotation.set(.15,a*7+1.9*sin(i*7.42),.18*sin(i))
     }
   }else if(pasta){
     // Broad, overlapping ribbons sit partly submerged in the sauce.
     // Smaller inner coils ride up with the spatula as the player folds.
     for(let i=0;i<19;i++){
       const path=[]
       for(let j=0;j<25;j++){
         const a=i*2.4+j*.251,d=.128-.0058*i+.018*sin(3*a+i*.63)+.006*cos(5*a)
         path.push(polar(a,d,.006+.0012*i+.009*cos(3*a+i)))
       }
       tube(contents,i%3?vanilla:yolk,path,.0075).scale.y=.72
     }
   }else if(gnocchi){
     for(let i=0;i<22;i++){
       const a=i*2.4,d=.139*sqrt((i+.4)/22)
       const dumpling=group(polar(a,d,.005),contents)
       dumpling.rotation.y=a+.4*sin(i*3.42)
       sphere(vanilla,O,[.025,.014,.017],dumpling)
       for(let j=-2;j<=2;j++){
         const ridge=r.mesh(new T.SphereGeometry(1,9,6),cream,[j*.007,.007-.0008*j*j,0],dumpling)
         ridge.scale.set(.0037,.008,.014-.0007*j*j)
       }
     }
   }else for(let i=0;i<43;i++){
     const a=i*2.4,d=.014+.119*sqrt(i/43),w=(is('pancake')?.43:1)*(.002+.004*sin(i*3)**2)
     sphere(i%2?cream:brass,polar(a,d,-.0004),[w,.001,w],stock)
   }
 }
 batch(stock)
 batch(contents)
 const bowl=group([-.24,.003,.034],counter),dish=group(O,bowl)
 lathe(dish,blue,[[0,0],[.087,0],[.121,.027],[.15,.083],[.143,.085],[.11,.034],[.084,.018],[0,.018]],O,56)
 lathe(dish,cream,[[.144,.085],[.134,.069],[.106,.032],[.081,.02],[0,.02]],O,56)
 ring(dish,brass,.147,.003,.084)
 ring(dish,cream,.141,.002,.067)
 batch(dish)
 const under=group([-.24,0,.034],counter)
 shadow(under,0,.001,0,.113)
 // Each selected food travels from its own seat in the bowl to the liquid.
 // Late arrivals and the wake behind the first splash are offset per item.
 const count=items.length
 const sliced=orchard(ctx)
 const amber=mat(0xc86316,{roughness:.21}),butter=mat(0xffdb72,{roughness:.27})
 function prepared(name){
   // The whole ingredients belong in the bowl. Fold binders into the
   // batter and let thin fruit slices, melted butter and honey catch light.
   const q=group(O,broth)
   if(pasta&&name==='Pasta'||rice&&name==='Rice'){
     // The coils or grains in contents rise at this ingredient's impact.
     return q
   }else if(name==='Apple'&&(bake||flip||crush)){
     sliced(q,[0,.005,0],.14,.79)
   }else if(['Milk','Egg','Honey','Butter','Buckwheat flour','Toma'].includes(name)&&!salad){
     const m=name==='Honey'?amber:name==='Milk'||name==='Buckwheat flour'?cream:butter
     sphere(m,[0,.003,0],[.026,.004,.017],q)
     sphere(m,[.019,.002,-.009],[.015,.004,.011],q)
     if(name!=='Buckwheat flour')tube(q,cream,[[-.018,.006,-.001],[-.011,.007,.006],[0,.007,.009]],.00085)
   }else morsel(r,name,q,tea?.065:.046,true)
   return q
 }
 const loaded=items.map((name,i)=>{
   const a=(i+.34)*tau/count
   const at=v(...polar(a,count===1?0:count===2?.055:.076,count<3?.026:.038))
   const end=v(...polar(a+.54,count===1?0:.069,pasta?.014:rice?.003:0))
   const q=morsel(r,name,counter,count>3?.084:count===1?.142:.105)
   const ripple=ring(vessel,cream,.027,.0016,y+.003,end.x,end.z)
   ripple.visible=false
   const cut=prepared(name)
   cut.position.copy(end);cut.rotation.y=a;cut.visible=false
   return {at,end,q,cut,ripple,hit:false}
 })
 const sparks=[]
 if(!cold&&!tea)for(let k=0;k<26;k++)sparks.push(sphere(k%5?liquid:cream,O,[.001,.001,.001],vessel))
 let boil=0
 r.update(t=>{
   for(let [i,b] of sparks.entries()){
     const a=i*2.4,d=(low?.119:.146)+.008*cos(a*3)
     const f=(t*(1.06+.37*sin(a))+i*.47)%1
     b.visible=boil>.03
     b.position.set(d*sin(a),y+.001+.013*boil*sin(PI*f),d*cos(a))
     b.scale.setScalar(.005*boil*sin(PI*f))
   }
 })
 const plate=serve(ctx)
 const mainDrop=max(0,items.indexOf(pasta?'Pasta':rice?'Rice':items[0]))
 r.total=3
 r.view([-.028,.765,.677],[-.014,.106,0],41,counter)
 fire(.58);mist(cold?0:.21)
 r.step({parent:counter,from:[-.24,.104,.034],to:[cx,.022+y,-.015],seconds:1.45,radius:102,
   hint:bake?'Tip your ingredients into the mixing bowl':salad?'Tip your ingredients into the salad bowl':low?'Slide your ingredients into the skillet':'Tip your ingredients into the pot',
   move(p){
     const u=smooth(p,0,.63),angle=smooth(p,.32,.9)
     bowl.position.set(-.24+.179*u,.003+(.221+h)*smooth(p,0,.47),.034-.038*u)
     bowl.rotation.z=-angle*1.27
     under.visible=p<.38
     boil=.18+.46*angle
     if(!cold)mist(.18+.27*angle)
     const impact=.345+mainDrop*(.34/max(1,count-1))+.208
     const rise=smooth(p,impact,min(1,impact+.17))
     contents.visible=rise>0
     contents.position.y=(rise-1)*(pasta||gnocchi?.032:.012)
     contents.scale.setScalar(.43+.57*rise)
     loaded.forEach(({at,end,q,cut,ripple,hit},i)=>{
       const start=.345+i*(.34/max(1,count-1))
       const f=smooth(p,start,start+.285)
       const dest=end.clone().add(v(cx,.022+y-.005,-.015))
       q.position.copy(at).applyQuaternion(bowl.quaternion).add(bowl.position).lerp(dest,f)
       q.position.y+=.082*sin(PI*f)
       q.rotation.set(.35*sin(f*PI),i*2.4+tau*f,bowl.rotation.z*(1-f))
       const landing=smooth(f,.88,1)
       q.scale.setScalar((1-.29*f)*max(.001,1-landing));q.visible=landing<.99
       cut.scale.setScalar(max(.001,landing));cut.visible=landing>.01
       if(!hit&&f>.91){
         loaded[i].hit=true;sound('potDrop',.74,{index:i})
         if(!salad)r.tween(.48,t=>{
           ripple.visible=t<.99
           ripple.scale.set(.22+t*1.76, .22+t*1.76, 1-t)
         })
       }
     })
   },done(){
     r.tween(.38,p=>{
       const f=1-smooth(p)
       bowl.position.set(-.24+.179*f,.003+(.221+h)*(1-smooth(p,.32,1)),.034-.038*f)
       bowl.rotation.z=-f*1.27;under.visible=p>.57
     },()=>{sound('ceramic',.49);prepare()})
   }})
 function prepare(){
   const cooked=loaded.map(x=>x.cut)
   for(let i=count;i<max(8,count*2);i++){
     const a=i*2.4,d=.105*sqrt((i+.5)/max(8,count*2))
     const q=prepared(items[i%count])
     q.position.set(...polar(a,d,-.001));q.rotation.y=a;q.visible=false
     cooked.push(q)
   }
   const tool=group(O,vessel)
   const sizzle=sync(salad?'leaves':bake?'brush':'simmer',4,.51)
   const knock=sync(tea?'ceramic':bake?'metal':crush?'mortar':flip?'metal':'wood',4,bake?.19:.38)
   r.view([.015,.707,.49],[0,y+.006,0],36,vessel)
   function change(p){
     const u=smooth(p,.16,.88)
     liquid.color.copy(start).lerp(rich,u)
     boil=.42+.45*p
     fire(.61+.38*p);if(!cold)mist(.39+.34*p)
     for(const [i,q] of cooked.entries()){
       const f=bake?(i<count?1-u:0):i<count?1:smooth(p,.05+i*.017,.43+i*.037)
       q.scale.setScalar(max(.001,f));q.visible=f>.04
     }
     sizzle(p);knock(p)
   }
   function covered(){
     tool.visible=false
     r.hint(bake?'Into the warm oven':salad?'A last few leaves':'A little warmth, under cover')
     const lid=cover(vessel)
     r.tween(.52,t=>{
       lid.position.set(.31*(1-smooth(t,0,.79)),h+.004+.31*(1-smooth(t)),0)
       lid.rotation.z=.71*(1-t)
       mist(cold?0:.8*(1-t))
       fire(1-t)
     },()=>{
       sound('metal',.45)
       r.tween(.36,t=>{lid.position.y=h+.004+.004*sin(t*PI*5)**2*(1-t)},()=>{
         boil=0;unveil()
       })
     })
   }
   if(flip||fold){
     const head=fold?maple:steel
     box(head,O,[.094,.006,.105],.003,tool)
     rod(steel,[0,0,.04],[0,.088,.167],.009,.007,tool)
     rod(walnut,[0,.081,.157],[0,.151,.262],.015,.013,tool)
     for(let s of [-1,0,1])box(fold?walnut:iron,[s*.022,.003,0],[.007,.001,.068],.0004,tool)
     r.step({parent:vessel,from:[0,y+.103,.197],to:[0,y+.025,-.117],seconds:1.12,
       hint:flip?'Slide underneath and flip the panful':salad?'Lift the leaves and toss them together':'Fold the sauce through the pasta',
       move(p){
         const f=smooth(p,.32,.99),lift=sin(f*PI)
         tool.position.set(0,y-.009+(h-y+.025)*(1-smooth(p,0,.29))+.054*lift,.157-.199*smooth(p,0,.67))
         tool.rotation.x=.59*lift
         if(flip){
           broth.position.y=y+.181*lift
           broth.rotation.x=-tau*f
         }else{
           broth.rotation.y=p*2.1
           if(pasta||gnocchi){
             contents.rotation.x=.185*lift
             contents.position.y=.018*lift
           }
           for(const [i,q] of cooked.entries()){
             const jump=sin(PI*smooth(p,.24+i*.033,.82+.015*i))
             q.position.y=(pasta?.014:-.004)+(salad?.127:.081)*jump
             q.rotation.z=.75*jump*sin(3*i)
           }
         }
         change(p)
       },done:covered})
   }else if(crush||bake){
     if(bake){
       // A balloon whisk with five sprung loops and a turned walnut handle.
       for(let i=0;i<5;i++){
         const loop=group(O,tool)
         loop.rotation.y=i*PI/5
         tube(loop,steel,[[.004,.114,0],[.026,.068,0],[.036,.029,0],[.025,.007,0],[0,0,0],[-.025,.007,0],[-.036,.029,0],[-.026,.068,0],[-.004,.114,0]],.0021)
       }
       rod(brass,[0,.108,0],[0,.131,0],.012,.014,tool)
       rod(walnut,[0,.13,0],[0,.246,0],.015,.011,tool)
       sphere(walnut,[0,.248,0],[.014,.017,.014],tool)
       for(let y of [.143,.233])ring(tool,brass,y<.2?.015:.012,.0018,y)
       batch(tool)
     }else{
       sphere(walnut,[0,.021,0],[.038,.026,.038],tool)
       rod(maple,[0,.026,0],[.048,.214,.096],.021,.019,tool)
       sphere(walnut,[.048,.214,.096],[.024,.022,.024],tool)
     }
     r.step({parent:vessel,mode:'scrub',passes:2.7,from:bake?[0,y+.045,.092]:[-.093,y+.06,0],to:bake?[0,y+.045,-.092]:[.093,y+.06,0],
       hint:bake?'Whisk back and forth until smooth':tea?'Bruise the leaves to release their scent':'Crush the fruit into the syrup',
       move(p){
         const a=p*PI*2.7
         if(bake){
           tool.position.set(.04*sin(a),y-.004+.005*cos(2*a),.093*cos(a))
           tool.rotation.set(.34+.12*cos(a),3*a,-.66+.16*sin(a),'ZXY')
           broth.rotation.y=1.15*a
           contents.scale.set(1-.073*sin(a)**2,1-.73*p,1-.073*sin(a)**2)
         }else{
           tool.position.set(-.095*cos(a),y+.024*(1-p)+.012*sin(2*a)**2,.043*sin(a))
           tool.rotation.z=.22*sin(a)
           broth.rotation.y=.63*a
           if(tea){
             contents.rotation.y=.33*sin(a)
             for(let [i,q] of cooked.entries())q.position.y=.003*sin(a*2+i)
           }
         }
         change(p)
       },done:covered})
   }else{
     sphere(maple,O,[.026,.012,.041],tool)
     rod(walnut,[0,0,.022],[.068,.203,.129],.011,.014,tool)
     sphere(walnut,[.068,.203,.129],[.014,.014,.014],tool)
     rod(brass,[.055,.163,.108],[.057,.17,.112],.014,.014,tool)
     r.step({mode:'turn',turns:1.17,parent:vessel,from:[0,y,0],seconds:1.48,
       hint:is('polenta')?'Stir in broad circles to thicken the polenta':is('risotto')?'Draw the rice through the stock':'Swirl the spoon around the rim',
       move(p){
         const a=1.31*tau*p
         tool.position.set(.092*sin(a),y+.005+.006*cos(2*a),.092*cos(a))
         tool.rotation.y=.38*sin(a)
         broth.rotation.y=.73*a
         for(const [i,q] of cooked.entries()){
           q.position.y=.006*sin(2*a+i)+(rice?.004:-.004)
           q.rotation.y=i*2.4+a*.68
         }
         change(p)
       },done:covered})
   }
 }
 function cover(parent){
   const lid=group(O,parent)
   lathe(lid,rust,[[.17,0],[.181,.001],[.179,.021],[.16,.079],[.126,.111],[.075,.136],[.028,.143],[0,.144]],O,64)
   lathe(lid,iron,[[0,.141],[.027,.14],[.073,.133],[.123,.108],[.157,.076],[.174,.018],[.17,0]],O,64)
   ring(lid,brass,.18,.005,.003)
   ring(lid,steel,.177,.003,.029)
   ring(lid,brass,.143,.002,.094)
   ring(lid,brass,.138,.001,.098)
   disk(lid,brass,.15,.038,.009)
   rod(walnut,[0,.146,0],[0,.181,0],.019,.026,lid)
   sphere(walnut,[0,.186,0],[.039,.021,.039],lid)
   ring(lid,brass,.039,.002,.185)
   disk(lid,brass,.208,.009,.003)
   batch(lid)
   return lid
 }
 function unveil(){
   plate.root.visible=true
   const lid=cover(plate.root)
   const onTable=plate.root
   const z=.037
   r.view([.033,.564,.568],[0,.079,.012],37,onTable,.001)
   r.step({parent:onTable,from:[0,.222,0],to:[.316,.264,0],seconds:1.03,radius:104,
     hint:'Lift the lid to see what you made',
     move(p){
       lid.position.set(.348*smooth(p,.18,1),z+.203*smooth(p,0,.55),-.042*p)
       lid.rotation.z=-.56*smooth(p,.24,.94)
       plate.mist(salad?0:smooth(p,.26,.81)*.98)
     },done(){
       sound('supperSong',.86,{form})
       r.hint('At the table')
       const wideTea=tea&&r.camera.aspect>=.85
       r.view([.039,.507,.432],[0,.002,wideTea?.042:.067],r.camera.aspect<.85?36:wideTea?45:42,onTable,.94)
       r.tween(1.18,p=>{
         lid.position.x=.348+.52*smooth(p,0,.41)
         lid.visible=p<.41
         plate.mist(salad?0:.91-.49*smooth(p))
       },()=>r.revealMeal())
     }})
 }
}
