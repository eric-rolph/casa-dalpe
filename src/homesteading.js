import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {texture,weave} from './houses.js'

export const settlementNames={
 fell:['Gather fallen firewood'],
 clear:['Cut back the brambles','Free the fallen larch','Sort the fallen stone'],
 camp:['Unroll the groundsheet','Raise the canvas','Make a bed for the night'],
 cargo:['Open the first delivery','Stack the larch and slate','Join the trestle table'],
 path:['Lay the first flagstones','Turn the path','Set the edging','Bridge the soft ground','Bed the large slabs','Finish the last step'],
 heat:['Build a ring of stones','Fit the camp range','Set the kitchen stove'],
 herbs:['String a drying line','Hang the herb bundles','Fit the spice shelf']
}
const {cos,sin,PI,sqrt}=Math
const smooth=T.MathUtils.smoothstep
const tau=2*PI,O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const V=a=>new T.Vector3(...a)
const offset=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k)

// Merge static details, retaining each moving handle, knot and stone as
// a separate pivot. No baked meshes are reused between work sessions.
function bind(group){
 group.updateWorldMatrix(true,true)
 const inv=group.matrixWorld.clone().invert(),bins=new Map()
 group.traverse(o=>{
   if(!o.isMesh)return
   const src=o.geometry,g=src.index?src.toNonIndexed():src.clone()
   g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
   if(!bins.has(o.material))bins.set(o.material,[])
   bins.get(o.material).push(g)
   src.dispose()
 })
 group.clear()
 for(const [m,gs] of bins){
   const o=new T.Mesh(mergeGeometries(gs),m)
   o.castShadow=o.receiveShadow=true
   group.add(o)
   for(const g of gs)g.dispose()
 }
 return group
}

// The landscape and the rounds use the same natural bark and woodland grit.
const surfaces={}
function natural(name){
 if(!surfaces[name]){
   const t=new T.TextureLoader().load('./assets/'+name+'_diff_1k.jpg')
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.colorSpace=T.SRGBColorSpace
   surfaces[name]=t
 }
 return surfaces[name]
}
export function homesteading(r){
 const {mesh,group,box,mat,sphere,rod,sound,level:n,id}=r
 const origin=r.site?.isVector3?r.site.clone():V(r.site||[0,0,0])
 const root=group(origin);root.rotation.y=r.siteYaw||0
 root.position.y+=.075
 const frame=group(O,root)
 let seed=71988+135*n+id.charCodeAt(0)
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const range=(a,b)=>a+(b-a)*rand()
 const oak=r.wood(0xb57239),ash=r.wood(0xe9bb73),walnut=r.wood(0x744221),bark=r.wood(0x50331f)
 const steel=r.metal(0x8f9699),iron=r.metal(0x353435),bronze=r.metal(0xd99d4c)
 const rope=mat(0xd9ad71),wax=mat(0xffe7b2),enamel=mat(0x20515a),red=mat(0xa43820)
 const fabric=mat(0xf4ca99,{side:T.DoubleSide,map:weave('ticking')})
 const earth=mat(0x6e4828,{map:texture('schist'),roughness:1})
 const stone=[0xb6ae9f,0x89898a,0xc6b296,0x868a80,0xc9c4b7].map(c=>mat(c,{map:texture('schist'),normalMap:texture('schist-n'),normalScale:new T.Vector2(.72,.72)}))
 const green=[0x465721,0x79934c,0x879948,0xa58d2e,0x53754b,0x8f4a24].map(c=>mat(c))
 const petals=[0xb07edd,0xcf5b33,0xeac351].map(c=>mat(c))
 const fire=mat(0xffbe42,{emissive:0xff8525,emissiveIntensity:1.84})
 const coal=mat(0x3b2017,{emissive:0xed490d,emissiveIntensity:1.3})
 const ring=(p,m,at,d,w=.006,axis=Y)=>{const q=mesh(new T.TorusGeometry(d,w,7,36),m,at,p);q.quaternion.setFromUnitVectors(V(Z),V(axis));return q}
 const tube=(p,m,pts,width=.006)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),Math.max(12,pts.length*3),width,7),m,O,p)
 const pin=(p,at,m=bronze,axis=Y,d=.014)=>rod(m,offset(at,axis,-.012),offset(at,axis,.004),d,d*.93,p)
 let rind
 const log=(p,a,b,d,m=bark)=>{
   const axis=V(b).sub(V(a)),len=axis.length()
   const q=group(a,p)
   q.quaternion.setFromUnitVectors(V(Y),axis.normalize())
   const taper=m===bark?.88:.956
   if(m===bark){
     const map=natural('knotted_pine_bark')
     rind??=mat(0xf9dcc2,{map,bumpMap:map,bumpScale:.011,roughness:1})
   }
   const skin=new T.CylinderGeometry(d*taper,d,len,36,11)
   const {position:pts,uv}=skin.attributes
   const phase=a[0]*13+b[2]*17
   for(let i=0;i<pts.count;i++){
     const x=pts.getX(i),z=pts.getZ(i),u=pts.getY(i)/len+.5
     const angle=Math.atan2(z,x)
     const crease=1+.023*sin(11*angle+phase+u*.6)+.022*sin(4*angle+u*2)+.018*sin(u*12+angle*2)
     pts.setXYZ(i,x*crease+.041*d*sin(PI*u),pts.getY(i),z*crease+.054*d*sin(u*tau))
     if(m===bark)uv.setXY(i,phase+uv.getX(i)*tau*d,uv.getY(i)*len)
     else uv.setXY(i,uv.getY(i),uv.getX(i))
   }
   skin.computeVertexNormals()
   mesh(skin,m===bark?rind:m,[0,len*.5,0],q)
   for(const [y,s] of [[0,-1],[len,1]]){
     const w=d*(s<0?.918:.918*taper)
     rod(ash,[0,y,0],[0,y+.004*s,0],w,w,q,30)
     for(let i=1;i<6;i++)ring(q,oak,[.057*d,y+.0042*s,0],w*.17*i,.0012)
     for(let j=0;j<3;j++){
       const t=j*2.41+phase
       rod(walnut,[cos(t)*w*.68,y+.004*s,sin(t)*w*.68],[cos(t)*w*.98,y+.004*s,sin(t)*w*.98],.0007,.002,q,4)
     }
   }
   if(m===bark&&d>.07){
     for(let j=0;j<3;j++){
       const h=.173+.303*j,a=phase+2.06*j
       const knot=group([d*sin(a)*.86,h*len,d*cos(a)*.86],q)
       knot.rotation.y=a
       sphere(rind,O,[.207*d,.31*d,.26*d],knot)
       sphere(walnut,[0,0,.192*d],[.147*d,.183*d,.097*d],knot)
       sphere(ash,[.003,0,.281*d],[.046*d,.078*d,.01*d],knot)
     }
     for(let j=0;j<19;j++){
       const a=j*2.4+phase,t=(j*.61)%1*.72,w=d*(1-.12*t)
       const edge=(v,k)=>[w*k*sin(a+v*.07),len*(t+.24*v),w*k*cos(a+v*.07)]
       tube(q,j%3?bark:walnut,[edge(0,.994),edge(.25,1.021),edge(.72,.986),edge(1,.969)],.0022)
     }
   }
   bind(q)
 }
 function stoneAt(p,at,w=.31,h=.105,d=.24,i=0){
   const q=group(at,p),count=10
   const shape=new T.Shape()
   for(let k=0;k<count;k++){
     const a=(k+.5)*tau/count
     const u=cos(a),v=sin(a),x=.46*w*Math.sign(u)*Math.abs(u)**.52*range(.91,1.07),z=.45*d*Math.sign(v)*Math.abs(v)**.57*range(.91,1.09)
     if(!k)shape.moveTo(x,z)
     else shape.lineTo(x,z)
   }
   shape.closePath()
   const bevel=Math.min(h*.17,.014),g=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1})
   g.rotateX(-PI/2);g.translate(0,bevel,0)
   const uv=g.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,.36+uv.getX(j)*1.66,.41+uv.getY(j)*1.66)
   mesh(g,stone[i%stone.length],O,q)
   return q
 }
 function sprig(p,h,col,flower=false){
   rod(green[0],O,[.006,h,0],.0037,.0015,p,6)
   for(let j=0;j<7;j++){
     const a=j*2.4,d=.014+.013*sin(j*.48),y=h*(.21+.098*j)
     const leaf=sphere(col,[d*sin(a),y,d*cos(a)],[.013,.003,d*1.29],p)
     leaf.rotation.order='YXZ';leaf.rotation.set(-.33,a,.23)
   }
   if(flower)for(let j=0;j<11;j++){
     const a=j*2.4
     sphere(flower,[.007*cos(a)+.006,h-.035+j*.005,.008*sin(a)],[.006,.009,.006],p)
   }
 }
 // An irregular carpet of grit around the actual contact plane. Each
 // fragment sits partly buried, so the close view reads against the hillside.
 function gravel(p,rx,rz,count){
   for(let i=0;i<count;i++){
     const a=range(0,tau),b=sqrt(rand()),x=rx*b*cos(a),z=rz*b*sin(a)
     const g=mesh(new T.DodecahedronGeometry(.01+.018*rand()),stone[i%5],[x,-.007,z],p)
     g.rotation.y=a;g.scale.y=.59
   }
 }
 function flame(parent,at,size=1){
   const bundle=group(at,parent),light=r.light(offset(at,Y,.082),0,.83,parent)
   const jets=[]
   for(let i=0;i<6;i++){
     const a=i*2.4,d=.041*size
     const q=sphere(i%2?fire:coal,[d*cos(a),.046*size,d*sin(a)],[.028*size,.063*size,.031*size],bundle)
     jets.push(q)
   }
   let lit=0
   r.update(t=>{
     light.intensity=lit*(.53+.09*sin(19*t))
     jets.forEach((o,j)=>{o.scale.y=size*(.067+.021*sin(t*10+j)+.016*cos(t*17+j*2));o.rotation.z=.21*sin(j+t*8)})
   })
   return p=>{lit=p;bundle.scale.setScalar(Math.max(.0001,p));bundle.visible=p>.01}
 }
 const sequence=[]
 const queue=(hint,from,to,fx,move,options={})=>{
   sequence.push({hint,from,to,fx,move,seconds:1.08,parent:root,radius:102,...options})
 }
 function carry(q,dest,hint,fx='wood',lift=.15,grip=O,turn=0,finish){
   const old=q.position.toArray(),first=q.rotation.y
   queue(hint,offset(old,grip),offset(dest,grip),fx,(p,delta)=>{
     q.position.lerpVectors(V(old),V(dest),p)
     q.position.y+=lift*sin(PI*p)
     if(delta)q.position.add(delta)
     q.rotation.y=first+(turn-first)*smooth(p,0,1)
     q.rotation.z=.055*sin(p*tau)
     finish?.(p)
   },{mode:'place',surface:fx==='stone'||fx==='schist'?'roof':fx==='cloth'||fx==='tie'?'garden':'gutter'})
 }
 function stroke(hint,a,b,fx,fn,surface='gutter',passes=2){
   let k=0
   queue(hint,a,b,fx,p=>{
     const next=Math.floor(p*passes)
     if(next>k&&next<passes)sound(fx,.48)
     k=next
     fn(.5-.5*cos(passes*PI*p),p)
   },{mode:'scrub',surface,passes,seconds:1.62})
 }
 function hammer(at,hint,m=oak){
   const q=group(offset(at,Y,.32),root)
   box(m,O,[.197,.093,.106],.012,q)
   for(const s of [-1,1])box(iron,[.073*s,0,0],[.017,.099,.112],.003,q)
   rod(ash,[0,0,0],[.046,.116,.4],.018,.032,q)
   q.visible=false
   stroke(hint,offset(at,Y,.32),offset(at,Y,.046),'wood',(u,p)=>{
     q.visible=p<1;q.position.y=at[1]+.32-.274*u
     q.rotation.x=.14*(1-u)
   },'gutter',3)
 }
 function dab(p,m,at,tilt,scale=1){
   const q=group(at,p);q.rotation.z=tilt;q.scale.setScalar(scale)
   rod(m,O,[0,.39,0],.011,.006,q)
   for(let j=0;j<9;j++){
     const a=j*2.4,d=.044+.018*cos(j)
     const yy=.055+j*.034,u=d*sin(a),w=d*cos(a)
     rod(m,[0,yy,0],[u,yy+.031,w],.003,.002,q,5)
     const leaf=group([u,yy+.031,w],q)
     leaf.rotation.order='YXZ';leaf.rotation.set(-.26+.35*cos(j),a,.34*sin(j*5))
     const piece=new T.PlaneGeometry(1,1,4,12),points=piece.attributes.position
     for(let k=0;k<points.count;k++){
       const t=.5+points.getY(k),s=points.getX(k)*2
       const width=.034*Math.pow(sin(PI*t),.78)*(1+.122*cos(12*PI*t))
       points.setXYZ(k,s*width+.011*t*t,.019*sin(PI*t)-.028*t*t-.006*Math.abs(s)*sin(PI*t),.117*t)
     }
     piece.computeVertexNormals()
     const pigment=green[(j+Math.floor(rand()*4))%6]
     pigment.side=T.DoubleSide
     mesh(piece,pigment,O,leaf)
     tube(leaf,green[2],[[0,.001,0],[.003,.013,.056],[.01,-.021,.109]],.00115)
   }
   return q
 }
 const look=(eye,at,fov=42)=>{
   const framing=r.camera.aspect<.55?(id==='heat'&&n===0?1.18:1.067):1
   r.view(eye,at,fov*framing,root,.001)
 }
 r.light([-.39,1.06,.37],.68,2.3,root)
 if(id==='clear'||id==='fell'||id==='path'||id==='heat'&&n===0){
   // Follow the grade of the trail and let the actual meadow show through
   // a torn, dappled edge. The near centre stays level for the resting tools.
   const skin=new T.PlaneGeometry(3.3,2.54,55,41)
   skin.rotateX(-PI/2)
   const {position,uv}=skin.attributes
   const tint=new Float32Array(position.count*4)
   for(let i=0;i<position.count;i++){
     const x=position.getX(i),z=position.getZ(i)
     const d=Math.hypot(x/1.57,z/1.19),edge=.87+.051*sin(x*14+z*8)+.046*cos(z*28-x*3)
     const weight=1-smooth(d,.37,edge)
     const ground=r.ground(origin.x+x,origin.z+z)-root.position.y
     const height=Math.max(.004+ground,(ground+.012)*(1-weight)+weight*(-.006+.004*sin(z*22+x*29)))
     position.setY(i,height)
     uv.setXY(i,x*.52,z*.52)
     tint.set([1,.95,.87,weight*(.89+.09*sin(z*61+x*22))],4*i)
   }
   skin.computeVertexNormals()
   skin.setAttribute('color',new T.BufferAttribute(tint,4))
   mesh(skin,mat(0xb9a78f,{map:natural('forrest_ground_01'),roughness:1,vertexColors:true,transparent:true,depthWrite:false}),O,root).receiveShadow=true
   gravel(frame,1.32,.93,100)
   for(let j=0;j<14;j++){
     const a=j/14*tau
     const q=group([1.1*sin(a),-.025,.84*cos(a)],frame)
     q.rotation.z=sin(a)*.66;sprig(q,range(.12,.27),green[j%5],j%4===0?petals[2]:false)
   }
 }
 function clear(){
   look(n===1?[.543,1.213,1.445]:[.18,1.17,1.45],[0,.17,0],43)
   if(n===0){
     const bushes=[]
     for(let i=0;i<9;i++){
       const q=group([-.61+.151*i,0,range(-.2,.09)],root)
       for(let j=0;j<4;j++){
         const stem=dab(q,j%2?bark:walnut,[.045*sin(j*2.4),0,.047*cos(j*2.4)],range(-.51,.51),range(.91,1.61))
         stem.rotation.x=range(-.7,.4)
       }
       for(let j=0;j<9;j++)sphere(j%2?red:petals[1],[.057*sin(j*2),.25+.066*cos(j),.121+.031*sin(j)],[.013,.014,.013],q)
       bushes.push(bind(q))
     }
     const hook=group([-.73,.13,.27],root)
     rod(walnut,O,[0,-.041,.41],.023,.038,hook)
     for(const t of [.02,.06,.338])rod(bronze,[0,-.1*t,t],[0,-.1*t-.001,t+.014],.023+.04*t,.024+.04*t,hook)
     const blade=new T.Shape()
     blade.moveTo(-.019,.03);blade.quadraticCurveTo(-.08,.29,.23,.316)
     blade.quadraticCurveTo(.08,.273,.042,.01)
     blade.lineTo(-.019,.03)
     const geo=new T.ExtrudeGeometry(blade,{depth:.009,bevelThickness:.002,bevelSize:.002,bevelSegments:1})
     geo.rotateX(-PI/2);mesh(geo,steel,O,hook)
     let cuts=0
     queue('Draw the billhook through the tangled stems',[-.73,.13,.27],[.72,.13,.27],'snip',p=>{
       hook.position.x=-.73+p*1.45;hook.rotation.y=.14*sin(p*PI*6)
       bushes.forEach((q,i)=>{
         const f=smooth(p,(i+.12)/10,(i+1.04)/10)
         q.rotation.x=-f*(1.28+.17*cos(i));q.position.y=.024*sin(f*PI)
         if(f>.7&&i>=cuts){cuts=i+1;sound('snip',.53)}
       })
     },{surface:'garden'})
     const fork=group(O,root)
     rod(walnut,[0,0,0],[.23,.18,.57],.02,.028,fork)
     rod(iron,[-.4,0,0],[.4,0,0],.016,.016,fork)
     for(let j=-5;j<=5;j++)rod(steel,[.074*j,0,0],[.074*j,-.11,-.034],.008,.004,fork)
     fork.visible=false
     queue('Rake the cuttings into a windrow',[0,.16,-.54],[0,.16,.46],'brush',p=>{
       fork.visible=p<1;fork.position.set(0,.16,p-.54)
       bushes.forEach((q,i)=>{q.position.x=(-.61+.151*i)*(1-p*.65);q.position.z=-.063+.72*p;q.rotation.y=.5*p*sin(i);q.position.y=.011+.018*p*i})
     },{surface:'garden'})
   }else if(n===1){
     const timber=group([.19,.111,.045],root);timber.rotation.y=.59
     log(timber,[-.76,0,0],[.63,0,0],.123)
     const limb=group([-.19,0,0],timber)
     log(limb,O,[-.11,.395,-.1],.052)
     const saw=group([.031,.307,.14],root)
     box(steel,[-.16,0,0],[.551,.083,.008],.004,saw)
     for(let i=0;i<34;i++)mesh(new T.ConeGeometry(.009,.014,4),steel,[.098-i*.016,-.045,0],saw).rotation.z=PI
     box(oak,[.17,.01,0],[.145,.115,.033],.026,saw)
     box(walnut,[.185,.01,.014],[.065,.056,.012],.012,saw)
     for(let y of [-.021,.038])pin(saw,[.118,y,.017],bronze,Z,.007)
     stroke('Saw back and forth at the branch collar',[-.08,.29,.13],[.28,.29,.13],'tooth',(t,p)=>{
       saw.position.set(-.08+.36*t,.32-.144*p,.139);saw.visible=p<1
       limb.rotation.z=.13*p+1.27*smooth(p,.77,1)
     },'gutter',4)
     const away=group([-.24,.105,-.497],root)
     log(away,[-.55,0,0],[.61,0,0],.11)
     const loose=group([-.16,.028,-.007],root)
     log(loose,O,[-.238,.027,-.365],.043);loose.visible=false
     carry(timber,[.03,.12,-.24],'Roll the trunk clear of the approach','wood',.044,O,0,p=>{timber.rotation.x=-p*2.51;limb.visible=p===0;loose.visible=p>0})
   }else{
     const basket=group([-.471,0,0],frame)
     for(let j=0;j<12;j++)ring(basket,j%2?oak:ash,[0,.015+j*.017,0],.284+j*.004,.009)
     for(let j=0;j<22;j++){
       const a=j*tau/22
       rod(walnut,[.28*cos(a),0,.28*sin(a)],[.334*cos(a),.214,.334*sin(a)],.009,.006,basket)
     }
     for(let j=0;j<3;j++){
       const x=.22+.28*(j%2),z=-.18+.23*j
       const q=stoneAt(root,[x,0,z],.31,.099,.199,j);q.rotation.y=.71*j
       carry(q,[-.46,.013+j*.088,.01],'Lift the '+['flat stone','wedge','corner piece'][j]+' into the creel','stone',.33,[0,.076,0],-.13*j)
     }
   }
 }


 function camp(){
   const oil=mat(0x728571,{map:weave('ticking'),roughness:.98,side:T.DoubleSide})
   const deckY=.067
   const wood=[oak,r.wood(0x98643d),r.wood(0xcf9454),r.wood(0xb58054)]
   const base=group([0,deckY,-.135],frame)
   const radius=.988
   // The same circular larch deck across all three sessions. Every plank
   // has a mitred end, the front rail remains open until its board arrives.
   const plank=(i,parent)=>{
     const z=i*.108
     const width=t=>sqrt(Math.max(.0001,radius*radius-t*t))
     const a=width(z-.052),b=width(z+.052)
     const q=group([0,-.064,z],parent)
     const board=box(wood[(i+8)%4],O,[a+b,.125,.105],.004,q)
     const p=board.geometry.attributes.position
     for(let k=0;k<p.count;k++)p.setX(k,p.getX(k)+Math.sign(p.getX(k))*p.getZ(k)*(b-a)/.104)
     board.geometry.computeVertexNormals()
     for(let side of [-1,1])pin(q,[(Math.min(a,b)-.046)*side,.063,0],iron,Y,.006)
     return q
   }
   if(n<2)for(let j=-8;j<=8;j++)if(n!==0||j!==5)plank(j,base)
   if(n<2)for(let s of [-1,1]){
     const edge=[]
     for(let j=0;j<18;j++){
       const z=(j-8.5)*.108
       edge.push([s*sqrt(radius*radius-z*z),-.063,z])
     }
     for(let i=1;i<edge.length;i++){
       const a=V(edge[i-1]),b=V(edge[i]),dir=b.clone().sub(a)
       const q=box(wood[i%4],a.lerp(b,.5),[.038,.128,dir.length()+.002],.003,base)
       q.rotation.y=Math.atan2(dir.x,dir.z)
     }
     box(oak,[0,-.064,s*.934],[.706,.125,.033],.003,base)
   }
   if(n===0){
     look([.182,1.786,1.437],[0,.142,.026],46)
     for(const x of [-.437,.437])box(walnut,[x,-.127,0],[.092,.058,1.69],.005,base)
     const rail=plank(5,root)
     rail.position.set(.136,.09,.689);rail.rotation.y=-.045
     carry(rail,[0,deckY-.064,.405],'Slide the last larch board between its neighbours','lath',.133,[0,.05,0])
     const sheet=group([0,deckY+.004,-.135],root)
     const g=new T.PlaneGeometry(1,1,66,19),v=g.attributes.position
     const out=mesh(g,oil,O,sheet)
     const roll=group([-.845,.127,-.135],root)
     rod(oil,[0,0,-.83],[0,0,.83],.091,.091,roll,34)
     for(const z of [-.78,.78])ring(roll,rope,[0,0,z],.091,.006,Z)
     for(let i=0;i<4;i++)ring(roll,walnut,[0,0,.832],.089-i*.019,.0012,Z)
     const rim=group(O,sheet)
     ring(rim,rope,[0,.007,0],.848,.006)
     for(let j=0;j<16;j++){
       const t=tau*(j+.5)/16
       ring(rim,bronze,[.808*sin(t),.005,.808*cos(t)],.018,.005)
     }
     const spread=p=>{
       const k=.027+.973*p
       for(let i=0;i<v.count;i++){
         const u=g.attributes.uv.getX(i),w=g.attributes.uv.getY(i)
         const t=(-.5+k*u)*PI,x=.85*sin(t),z=.85*(2*w-1)*cos(t)
         v.setXYZ(i,x,.004*cos(44*z+2*sin(3*x))+.011*(1-p)*sin(7*x+z),z)
       }
       v.needsUpdate=true;g.computeVertexNormals()
       roll.position.set(.85*sin((k-.5)*PI),.071+.089*(1-p),-.135)
       roll.scale.z=Math.min(1,.186+cos((k-.5)*PI))
       roll.rotation.z=-19*p;roll.scale.x=roll.scale.y=1-p*.961
       rim.visible=p>.989;roll.visible=p<.99
       out.frustumCulled=false
     }
     spread(0)
     queue('Unroll the green oilcloth across the boards',[-.845,.155,-.135],[.845,.102,-.135],'cloth',spread,{surface:'garden'})
     for(const sign of [-1,1]){
       const x=sign*.808*sin(PI*3/16),z=.808*cos(PI*3/16)-.135
       const q=group([x,.343,z],root)
       rod(ash,[0,-.132,0],O,.013,.016,q)
       box(oak,O,[.065,.019,.051],.004,q)
       ring(q,bronze,[0,-.023,0],.018,.005)
       q.visible=false
       queue('Drive the '+(sign<0?'left':'right')+' peg through the brass eye',[x,.343,z],[x,.113,z],'wood',p=>{
         q.visible=true;q.position.y=.343-.23*p
       })
     }
   }else if(n===1){
     look([.156,1.283,2.216],[0,.563,.042],49)
     mesh(new T.CircleGeometry(.86,64),oil,[0,.004,0],base).rotation.x=-PI/2
     ring(base,rope,[0,.009,0],.856,.006)
     const pole=group([0,.076,-.135],root)
     rod(ash,O,[0,1.13,0],.024,.021,pole)
     for(let j=0;j<3;j++)ring(pole,bronze,[0,.524+j*.028,0],.026,.006)
     const canvas=group([0,.079,-.135],root)
     const shape=(a,v,u)=>{
       const roof=Math.max(0,(v-.31)/.69)
       const fluting=sin(PI*u)
       const d=v<.31?.859-.024*v-.012*fluting:
        .852-.82*roof-.062*sin(PI*roof)-.024*fluting*(1-roof)
       return [d*sin(a),v*1.151,d*cos(a)]
     }
     const count=14,angle=PI/8,guys=[]
     for(let j=0;j<count;j++){
       const a=angle+j*(tau-angle*2)/count,b=angle+(j+1)*(tau-angle*2)/count
       const geometry=new T.PlaneGeometry(1,1,8,21)
       const {position:pos,uv}=geometry.attributes
       for(let i=0;i<pos.count;i++){
         const u=uv.getX(i),v=uv.getY(i),t=a+(b-a)*u
         pos.setXYZ(i,...shape(t,v,u))
       }
       geometry.computeVertexNormals()
       mesh(geometry,fabric,O,canvas)
       for(const t of j===count-1?[a,b]:[a]){
         const curve=[]
         for(let i=0;i<=21;i++)curve.push(shape(t,i/21,0))
         tube(canvas,rope,curve,.007)
       }
       rod(walnut,shape(a,0,0),shape(a,.31,0),.013,.011,canvas)
       const hem=[]
       for(let i=0;i<=8;i++)hem.push(shape(a+(b-a)*i/8,.304,i/8))
       tube(canvas,rope,hem,.009)
       if(j%2===1&&j!==count-1){
         const peg=[1.14*sin(a),.002,1.14*cos(a)]
         const anchor=[peg[0],.049,peg[2]-.135]
         rod(walnut,offset(anchor,Y,-.183),anchor,.015,.013,frame)
         ring(frame,bronze,anchor,.018,.005)
         const start=shape(a,.305,0)
         const guy=rod(rope,O,Y,.005,.005,root)
         guys.push(scale=>{
           const point=[start[0],.079+scale*start[1],start[2]-.135]
           const dir=V(anchor).sub(V(point))
           guy.position.copy(V(anchor).lerp(V(point),.5))
           guy.scale.y=dir.length()
           guy.quaternion.setFromUnitVectors(V(Y),dir.normalize())
         })
       }
     }
     // The triangular porch is cut from the same cloth, its fold resting on
     // two timber legs which share the lift animation with the bell.
     const yoke=[0,.704,.782]
     for(const s of [-1,1]){
       const toe=[s*.328,0,.812],edge=shape(s*angle,.31,0)
       rod(walnut,toe,yoke,.022,.019,canvas)
       ring(canvas,bronze,toe,.026,.009)
       const peak=[0,1.145,0]
       const front=new T.BufferGeometry()
       front.setAttribute('position',new T.Float32BufferAttribute([...peak,...yoke,...edge],3))
       front.setAttribute('uv',new T.Float32BufferAttribute([.5,0,.5,1,s>0?1:0,.94],2))
       front.computeVertexNormals()
       mesh(front,fabric,O,canvas)
       tube(canvas,rope,[peak,[s*.033,.928,.39],yoke],.005)
       const fold=new T.PlaneGeometry(1,1,8,15),vertices=fold.attributes.position
       for(let i=0;i<vertices.count;i++){
         const v=fold.attributes.uv.getY(i),u=fold.attributes.uv.getX(i)
         const point=V(toe).lerp(V(yoke),v).lerp(V(shape(s*angle,.31*v,0)),u)
         vertices.setXYZ(i,point.x,point.y,point.z+.017*sin(PI*v)*sin(u*21))
       }
       fold.computeVertexNormals();mesh(fold,fabric,O,canvas)
     }
     rod(enamel,[0,1.105,0],[0,1.184,0],.078,.032,canvas,20)
     rod(bronze,[0,1.168,0],[0,1.218,0],.023,.016,canvas)
     bind(canvas)
     queue('Raise the centre pole until the canvas fills',[0,.167,-.136],[0,1.164,-.136],'strain',p=>{
       pole.scale.y=.124+.876*p;canvas.scale.y=.13+.87*p
       for(const update of guys)update(canvas.scale.y)
     },{seconds:1.65})
     for(const sign of [1,-1]){
       const corner=shape(sign*angle,.31,0)
       const line=group([corner[0],corner[1]+.079,corner[2]-.135],root)
       const anchor=[sign*.892,.139,.561]
       const loose=[sign*.447,.368,.632]
       const peg=group(anchor,frame)
       rod(oak,[0,-.249,0],O,.018,.019,peg)
       ring(peg,bronze,O,.022,.004)
       const cord=rod(rope,O,Y,.008,.008,line)
       const toggle=group(O,root)
       box(walnut,O,[.11,.022,.041],.005,toggle)
       for(const x of [-.033,.033])ring(toggle,bronze,[x,0,0],.023,.004,X)
       line.visible=toggle.visible=false
       queue('Tension the '+(sign>0?'right':'left')+' guy line over its peg',loose,anchor,'tie',p=>{
         line.visible=toggle.visible=true
         toggle.position.lerpVectors(V(loose),V(anchor),p)
         const dir=toggle.position.clone().sub(line.position),length=dir.length()
         cord.position.copy(dir).multiplyScalar(.5)
         cord.quaternion.setFromUnitVectors(V(Y),dir.normalize())
         cord.scale.y=length
         toggle.rotation.z=.34*sign*(1-p)
       })
     }
   }else{
     root.position.y+=.124
     look([.15,1.36,1.41],[0,.213,.072],43)
     for(let j=0;j<11;j++)box(wood[j%4],[0,-.043,.868-j*.17],[2.78,.125,.168],.004,frame)
     for(let sign of [-1,1]){
       const drape=group([sign*.93,.54,-.265],frame)
       drape.rotation.z=sign*.4
       box(fabric,O,[.057,1.24,1.72],.02,drape)
       for(let i=0;i<4;i++)rod(rope,[0,-.6,-.73+i*.39],[0,.61,-.73+i*.39],.033,.032,drape)
     }
     const roll=group([-.14,.16,.416],root)
     const plaid=mat(0xba6635,{map:weave('ticking'),roughness:.95})
     rod(plaid,[-.49,0,0],[.49,0,0],.132,.132,roll,36)
     for(const x of [-.39,.39])ring(roll,rope,[x,0,0],.133,.009,X)
     for(let j=0;j<6;j++)rod(wax,[-.467,.132*sin(tau*j/6),.132*cos(tau*j/6)],[.467,.132*sin(tau*j/6),.132*cos(tau*j/6)],.006,.006,roll)
     const mattress=group([-.14,.073,.495],root)
     box(plaid,[0,0,-.55],[.98,.11,1.09],.05,mattress)
     for(let j of [0,1,6,7]){
       box(wax,[0,.056,-.051-j*.096],[.93,.005,.013],.002,mattress)
       for(let sign of [-1,1])tube(mattress,wax,[[sign*.455,.056,-.051-j*.096],[sign*.481,.038,-.051-j*.096],[sign*.486,.018,-.051-j*.096]],.0047)
     }
     box(wax,[0,.086,-.943],[.716,.122,.352],.052,mattress)
     for(let i=-2;i<=2;i++)sphere(fabric,[i*.12,.145,-.98],[.014,.008,.014],mattress)
     queue('Spread the wool blanket to the pillow',[-.14,.15,.405],[-.14,.145,-.625],'cloth',p=>{
       mattress.scale.z=.085+.915*p;roll.position.z=.405-1.03*p
       roll.rotation.x=-p*10;roll.scale.y=roll.scale.z=1-p*.88
       roll.visible=p<.99
     },{surface:'garden'})
     const lantern=group([.6,.024,-.133],frame)
     rod(iron,[0,0,0],[0,.024,0],.117,.107,lantern,27)
     ring(lantern,bronze,[0,.024,0],.109,.009)
     for(let i=0;i<4;i++){
       const a=.785+i*PI*.5
       rod(bronze,[.096*sin(a),.023,.096*cos(a)],[.084*sin(a),.34,.084*cos(a)],.006,.005,lantern)
     }
     rod(iron,[0,.335,0],[0,.384,0],.117,.071,lantern,24)
     ring(lantern,bronze,[0,.341,0],.114,.007)
     rod(iron,[0,.38,0],[0,.403,0],.063,.056,lantern)
     ring(lantern,bronze,[0,.445,0],.046,.006,Z)
     const lamp=group([.574,.009,.45],root)
     rod(wax,[0,.02,0],[0,.189,0],.051,.049,lamp,26)
     rod(bark,[0,.187,0],[.004,.219,0],.004,.003,lamp)
     carry(lamp,[.6,.028,-.133],'Slide the candle into the lantern','metal',.029,[0,.079,0])
     const glow=flame(root,[.6,.251,-.133],.31);glow(0)
     const match=group([.602,.245,-.131],root)
     rod(ash,O,[.088,.063,.24],.005,.005,match)
     sphere(fire,O,[.009,.024,.012],match)
     match.visible=false
     queue('Hold the flame to the wick',[.6,.23,-.065],null,'fire',p=>{
       glow(smooth(p,.21,.81))
       const out=smooth(p,.66,1)
       match.position.z=-.13+.544*out;match.visible=out<.98
     },{mode:'hold',seconds:1.19})
   }
 }
 function trestle(p,x,y,z){
   const t=group([x,y,z],p)
   for(let sign of [-1,1]){
     box(oak,[0,.262,.221*sign],[.088,.586,.087],.004,t).rotation.x=-sign*.39
     pin(t,[.045,.389,.177*sign],iron,X,.012)
     pin(t,[-.045,.389,.177*sign],iron,[-1,0,0],.012)
   }
   box(walnut,[0,.525,0],[.101,.086,.793],.007,t)
   box(ash,[0,.146,0],[.051,.061,.612],.004,t)
   return t
 }
 function cargo(){
   if(n===0){
     look([.127,1.481,1.68],[0,.329,.013],48)
     for(let j=0;j<6;j++)for(let sign of [-1,1]){
       box(j%2?oak:ash,[(j-2.5)*.184,.211,.33*sign],[.182,.407,.037],.004,frame)
       if(j<4)box(j%2?oak:ash,[.532*sign,.211,(j-1.5)*.157],[.036,.406,.156],.003,frame)
       for(const y of [.056,.36])pin(frame,[(j-2.5)*.184,y,.349],iron,Z,.009)
     }
     for(let i=0;i<6;i++)stoneAt(frame,[.219,.021+i*.061,0],.463,.059,.435,i).rotation.y=sin(i)*.07
     for(let j=0;j<3;j++)log(frame,[-.422+.138*j,.284,-.291],[-.422+.138*j,.284,.292],.068,oak)
     const lid=group([0,.423,-.347],root)
     for(let i=0;i<5;i++)box(i%2?ash:oak,[0,0,.071+.139*i],[1.129,.038,.137],.004,lid)
     for(const s of [-1,1]){
       box(walnut,[s*.417,.026,.346],[.096,.052,.694],.004,lid)
       for(let j=0;j<5;j++)pin(lid,[s*.418,.053,.064+.136*j],iron,Y,.009)
     }
     box(wax,[0,.022,.301],[.313,.005,.18],.002,lid)
     for(let i=0;i<4;i++)box(walnut,[.016*sin(i*4),.026,.256+i*.033],[.169+.077*sin(i),.002,.005],0,lid)
     const cord=group(O,root)
     for(let i=0;i<3;i++)tube(cord,rope,[[-.062+i*.017,.032,.363],[-.063+i*.017,.418,.357],[-.059+i*.017,.463,.31],[-.058+i*.017,.464,-.351]],.009)
     queue('Pull the hemp binding off the lid',[-.06,.467,.154],[-.117,.189,.573],'tie',p=>{
       cord.position.set(-.052*p,.083*sin(PI*p),.514*p);cord.scale.z=1-.64*p;cord.scale.y=1-.874*smooth(p,.63,1);cord.visible=p<1
     })
     queue('Lift the lid from the near edge',[0,.448,.352],[0,.888,-.225],'crate',p=>{lid.rotation.x=-1.79*p})
     const plank=group([-.278,.395,-.016],root)
     box(ash,O,[.228,.053,.563],.006,plank)
     plank.visible=false
     carry(plank,[.801,.01,.046],'Set out the first larch plank','lath',.211,O,-.17,()=>{plank.visible=true})
   }else if(n===1){
     look([.19,1.417,1.587],[0,.18,.054],43)
     for(const x of [-.545,.535]){
       for(let i=-2;i<=2;i++)box(i%2?ash:oak,[x,.067,i*.147],[.748,.044,.143],.003,frame)
       for(let i of [-1,1])box(walnut,[x+i*.257,.014,0],[.097,.064,.724],.005,frame)
     }
     const first=stoneAt(root,[.385,.092,.152],.433,.069,.273,3)
     const second=stoneAt(root,[-.54,.091,-.15],.435,.079,.291,2)
     for(let i=0;i<3;i++)log(frame,[.203,.151+.116*i,-.198],[.853,.151+.116*i,-.198],.057,oak)
     const beam=group([-.535,.151,.153],root)
     log(beam,[-.327,0,0],[.327,0,0],.059,oak)
     carry(first,[-.543,.092,.149],'Slide the thin slate onto the west pallet','schist',.32,[0,.041,0])
     carry(beam,[.532,.153,.096],'Roll the larch onto the timber skid','wood',.29,[0,.06,0])
     carry(second,[-.54,.161,.147],'Stack the heavy slab above its mate','schist',.117,[0,.041,0])
   }else{
     look([.215,1.54,1.682],[0,.414,.085],46)
     for(const x of [-.568,.568])trestle(frame,x,0,0)
     for(let i=0;i<3;i++)box(i%2?ash:oak,[0,.603,-.297+i*.199],[1.57,.067,.197],.006,frame)
     const q=box(ash,[0,.164,.621],[1.57,.067,.197],.006,root)
     carry(q,[0,.603,.301],'Lift the last board onto both trestles','pallet',.212)
     for(const x of [-.57,.57]){
       const nail=rod(iron,[x,.577,.3],[x,.655,.3],.008,.008,root)
       pin(root,[x,.655,.3],iron,Y,.019)
       nail.visible=true
       hammer([x,.653,.3],'Drive the '+(x<0?'left':'right')+' peg home')
     }
   }
 }
 function path(){
   const bend=[-.19,-.09,.05,.13,-.12,.04][n]
   const across=n%2?1:-1
   look([.105*across,1.786,1.073],[0,.047,0],41)
   const matting=group([0,-.041,0],frame)
   for(let j=-2;j<=2;j++)for(const s of [-1,1]){
     const x=s*.38+j*bend*.39,z=j*.323
     stoneAt(matting,[x,.004,z],.132,range(.075,.124),.302,j+2).rotation.y=bend
   }
   for(const s of [-1,1])stoneAt(matting,[s*2*bend*.39,.018,s*.681],.59,.111,.33,n+1).rotation.y=bend
   const ridge=group(O,root)
   gravel(ridge,.334,.48,120);bind(ridge)
   const rake=group([.044,.106,-.374],root)
   box(walnut,O,[.564,.111,.062],.006,rake)
   rod(oak,O,[.321,.263,.481],.022,.027,rake)
   for(let j=-7;j<=7;j++)rod(steel,[j*.035,-.043,0],[j*.035,-.109,0],.006,.003,rake)
   queue('Draw the screed through the gravel',[0,.102,-.394],[0,.102,.47],'gravel',p=>{
     rake.position.set((p-.5)*bend,.102,p*.864-.394);rake.visible=p<1
     ridge.scale.y=2.3-1.3*p;ridge.position.z=.045*p;ridge.scale.x=1+.068*p
   },{surface:'barrow'})
   for(let j=0;j<3;j++){
     const side=(j%2?1:-1)*across,z=(j-1)*.313
     const target=offset([0,.004,z],X,z*bend*1.3)
     const q=stoneAt(root,[side*.77,.007,z],range(.548,.636),.093,.323,(n+j)%5)
     q.rotation.y=range(-.65,.65)
     carry(q,target,['Nest the top edge against the kerb','Match the next stone to the bend','Close the last joint with the broad slab'][j],'schist',.156,[0,.076,0],bend)
   }
   if(n===1||n===4){
     // Push the loosened fragments against the two outer slabs to lock the bend.
     for(let s of [-1,1]){
       const q=stoneAt(root,[.64*s,.041,.143*s],.141,.095,.183,n)
       q.rotation.y=.69
       carry(q,[.304*s,.006,.152*s],'Pack a small wedge against the '+(s<0?'left':'right')+' edge','stone',.1,[0,.083,0],.47)
     }
   }else if(n===2||n===5){
     const broom=group(O,root)
     rod(walnut,O,[.141,.327,.492],.019,.024,broom)
     for(let i=0;i<43;i++)rod(i%2?ash:rope,[.002*(i-21),0,0],[.007*(i-21),-.127,range(-.029,.027)],.003,.005,broom)
     for(let j=0;j<3;j++)box(walnut,[0,-.019-.007*j,0],[.11+j*.014,.009,.019],.003,broom)
     bind(broom)
     const dirt=[]
     for(let j=0;j<37;j++){
       const x=range(-.194,.194),z=range(-.4,.36)
       const q=mesh(new T.DodecahedronGeometry(range(.007,.019)),j%2?earth:stone[4],[x,.108,z],root)
       dirt.push([q,x,z])
     }
     broom.visible=false
     queue('Sweep grit into the joints',[0,.234,-.458],[0,.234,.464],'brush',p=>{
       broom.visible=p<1
       broom.position.set(.08*sin(p*tau),.234,-.458+.922*p)
       broom.rotation.z=.13*sin(p*tau)
       for(const [q,x,z] of dirt){
         const f=smooth(p,(z+.401)/.97,(z+.57)/.97)
         q.position.z=z+f*(Math.round(z/.313+.5)*.313-.156-z)
         q.position.x=x+.067*sin(8*z)*f
         q.position.y=.106-.052*f
       }
     },{surface:'barrow'})
   }else hammer([(n%3-1)*.313*bend*1.3,.106,(n%3-1)*.313],'Tap the high spot level with the others')
 }


 function heat(){
   if(n===0){
     look([.12,1.357,1.31],[0,.126,.01],43)
     const size=.426
     const gap=[1,4,8]
     const target=a=>[size*sin(a),0,size*cos(a)]
     for(let i=0;i<11;i++){
       if(gap.includes(i))continue
       const a=i*tau/11
       stoneAt(frame,target(a),.256,range(.098,.139),.17,i).rotation.y=a
     }
     for(let i=0;i<7;i++){
       const a=i*tau/7
       log(frame,[.244*sin(a),.039,.244*cos(a)],[.046*sin(a),.219,.046*cos(a)],.035,walnut)
     }
     for(const [j,k] of gap.entries()){
       const a=k*tau/11,q=stoneAt(root,[j===1?.78:-.765,0,.44-j*.334],.241,.134,.164,j)
       q.rotation.y=a-.36
       carry(q,target(a),['Seat the round stone by the opening','Nest a wedge between the two shoulders','Close the ring on the windward side'][j],'stone',.24,[0,.088,0],a)
     }
     const glow=flame(root,[0,.101,0],2.14);glow(0)
     const tinder=group([-.47,.233,.205],root)
     for(let j=0;j<17;j++)rod(j%3?oak:ash,[range(-.085,.012),0,range(-.04,.04)],[range(.029,.11),range(0,.03),range(-.05,.05)],.004,.002,tinder)
     queue('Feed dry bark under the crossed sticks',[-.47,.233,.205],[0,.045,.092],'fire',p=>{
       tinder.position.set(-.47*(1-p),.045+.188*(1-p),.092+.113*(1-p))
       glow(smooth(p,.76,1))
     })
   }else{
     look([.346,1.23,1.533],[0,.472,.01],45)
     const body=group([-.261,0,-.092],frame)
     const leg=n===1?.108:.16,roof=leg+.402,glaze=n===1?iron:enamel
     stoneAt(frame,[-.235,-.075,-.11],.96,.089,.705,2)
     for(const x of [-.24,.24])for(const z of [-.165,.165])rod(iron,[x,.012,z],[x,leg,z],.028,.04,body)
     box(glaze,[0,leg+.201,0],[.588,.401,.426],.024,body)
     for(const y of [leg,roof]){
       box(iron,[0,y,0],[.636,.022,.459],.009,body)
       box(bronze,[0,y+.008,.229],[.622,.008,.005],.002,body)
     }
     for(const x of [-.253,.253])for(let j=0;j<4;j++)pin(body,[x,.058+leg+j*.098,.213],bronze,Z,.012)
     for(const x of [-.166,.122]){
       ring(body,steel,[x,roof+.014,.049],.115,.006)
       ring(body,iron,[x,roof+.014,.049],.08,.006)
     }
     const throat=[-.445,roof+.019,-.202]
     rod(iron,throat,offset(throat,Y,.073),.068,.065,frame,28)
     ring(frame,bronze,offset(throat,Y,.065),.066,.006)
     const chimney=group([.351,.13,.081],root)
     rod(iron,O,[0,.595,0],.061,.061,chimney,30)
     for(let j=0;j<3;j++)ring(chimney,steel,[0,.026+j*.268,0],.062,.004)
     carry(chimney,offset(throat,Y,.042),'Lower the flue into the iron collar','metal',.118,[0,.279,0])
     const door=group([.412,.187,.25],root)
     box(iron,O,[.414,.321,.054],.026,door)
     box(bronze,[0,0,.028],[.348,.255,.014],.018,door)
     const glow=mat(0x342019,{emissive:0xff982d,emissiveIntensity:0})
     box(glow,[0,.015,.036],[.313,.192,.019],.015,door)
     for(let j=-2;j<=2;j++)box(iron,[j*.051,.015,.052],[.012,.206,.014],.003,door)
     rod(walnut,[.208,.061,.043],[.208,-.072,.043],.018,.018,door)
     for(let j of [-1,1])rod(steel,[.171,j*.056,.041],[.209,j*.056,.041],.008,.012,door)
     const pos=[-.26,leg+.21,.14]
     carry(door,pos,'Hook the fire door onto its hinges','ironLid',.082,[0,0,.051])
     const damper=group(offset(pos,Y,-.108),root);damper.visible=false
     rod(bronze,O,[0,0,.058],.023,.019,damper)
     rod(steel,[0,-.061,.061],[0,.061,.061],.011,.011,damper)
     queue('Turn the air vent until the coals glow',offset(pos,[0,-.108,.059]),null,'fire',p=>{
       damper.visible=true;damper.rotation.z=tau*p*.79;glow.emissiveIntensity=p*1.55
     },{mode:'turn',turns:.79})
   }
 }
 function herbs(){
   look([.102,.942,1.805],[0,.379,.102],45)
   for(const s of [-1,1]){
     const x=.676*s
     box(walnut,[x,.442,-.194],[.074,.934,.078],.008,frame)
     box(oak,[x,.055,-.181],[.133,.076,.528],.008,frame)
     for(const z of [-.432,.064])pin(frame,[x,.092,z],iron)
     pin(frame,[x,.799,-.133],bronze,Z)
     ring(frame,bronze,[x,.797,-.119],.028,.006,X)
   }
   box(ash,[0,.863,-.184],[1.568,.073,.085],.012,frame)
   const height=x=>.745+.106*x*x
   const curve=[]
   for(let j=0;j<=24;j++){
     const x=.676*(j/12-1)
     curve.push([x,height(x),-.119])
   }
   const line=tube(root,rope,curve,.008)
   if(n===0){
     const ball=group([-.636,.275,.102],root)
     sphere(rope,O,[.085,.072,.084],ball)
     for(let j=0;j<27;j++){
       const a=.21*j
       ring(ball,j%4?rope:ash,O,.076+.004*sin(a*3),.005,[sin(a),0,cos(a)])
     }
     queue('Draw the drying cord through the two brass eyes',[-.676,.779,-.119],[.676,.779,-.119],'tie',p=>{
       const t=.05+p*.95
       line.position.x=-.676*(1-t);line.scale.x=t
       ball.position.set(-.676+1.352*t,height(-.676+1.352*t),-.094);ball.visible=p<1
     },{surface:'garden'})
     for(let sign of [1,-1]){
       const turns=[]
       for(let i=0;i<5;i++)turns.push(ring(root,rope,[sign*.676,.745+i*.012,-.19],.059,.006))
       turns.forEach(o=>o.visible=false)
       queue('Wind the cord around the '+(sign<0?'left':'right')+' post',[sign*.676,.767,-.127],null,'tie',p=>{
         turns.forEach((o,i)=>o.visible=p*5>=i+.5)
       },{mode:'turn',turns:.94})
     }
   }else{
     for(let i=0;i<3;i++){
       const x=(i-1)*.415
       const tied=[x,height(x),-.11]
       const q=group(n===1?[x,.361,.292]:tied,root)
       for(let j=0;j<13;j++){
         const a=tau*j/13
         const stem=group([.027*sin(a),-.065,.023*cos(a)],q)
         stem.rotation.set(sin(a)*.431,a,PI+cos(a)*.45)
         stem.scale.set(1.37,1,1.33)
         sprig(stem,range(.238,.334),green[[4,2,0][i]],i===2?petals[0]:i===1&&j%2?wax:false)
       }
       for(let j=0;j<4;j++)ring(q,rope,[0,-.063-j*.008,0],.043,.005)
       tube(q,rope,[[0,-.095,0],[.024,-.026,-.018],[0,.019,0],[-.022,-.021,.011],[0,-.072,0]],.005)
       bind(q)
       if(n===1)carry(q,tied,['Hang the sage by its stems','Hook the thyme beside the sage','Set the lavender out to dry'][i],'tie',.026,[0,-.135,0])
     }
     if(n===2){
       const shelf=box(ash,[0,.051,.342],[1.445,.063,.315],.007,root)
       for(let side of [-1,1])rod(walnut,[side*.67,.078,-.12],[side*.67,.217,.172],.022,.024,frame)
       carry(shelf,[0,.242,.024],'Slide the shelf onto the two brackets','wood',.09)
       for(let i=0;i<3;i++){
         const x=(i-1)*.341,q=group([x,.048,.528],root)
         const jar=[red,enamel,bronze][i]
         rod(jar,O,[0,.188,0],.08,.074,q,24)
         for(const y of [.021,.139])ring(q,wax,[0,y,0],.078,.004)
         rod(oak,[0,.183,0],[0,.213,0],.087,.083,q,20)
         pin(q,[0,.224,0],bronze,Y,.021)
         box(wax,[0,.085,.077],[.079,.064,.005],.006,q)
         for(let j=0;j<3;j++){
           const a=tau*j/3
           const leaf=sphere(jar,[.013*sin(a),.084+.013*cos(a),.08],[.006,.012,.003],q)
           leaf.rotation.z=-a
         }
         carry(q,[x,.276,.051],['Set out the pepper crock','Add the jar of bay leaves','Put the nutmeg within reach'][i],'ceramic',.128,[0,.099,0])
       }
     }
   }
 }
 function fell(){
   look([.572,1.326,1.294],[0,.176,.017],45)
   for(const x of [-.532,.487])log(frame,[x,.054,-.37],[x,.054,.136],.068)
   const logs=[]
   for(let j=0;j<3;j++){
     const q=group([-.451+.454*j,.234,-.126],root)
     log(q,[-.224,0,0],[.224,0,0],.102)
     logs.push(q)
   }
   const saw=group(O,root)
   box(steel,O,[.014,.082,.726],.005,saw)
   for(let i=0;i<41;i++)mesh(new T.ConeGeometry(.008,.018,4),steel,[0,-.043,-.35+i*.017],saw).rotation.z=PI
   for(let sign of [-1,1]){
     rod(iron,[0,.026,sign*.33],[0,.192,sign*.264],.012,.014,saw)
     rod(ash,[0,.018,sign*.38],[0,.183,sign*.293],.024,.021,saw)
   }
   rod(iron,[0,.19,-.265],[0,.19,.265],.014,.014,saw)
   for(let j=0;j<2;j++){
     const x=j?.228:-.226
     stroke('Pull the bow saw through the '+(j?'second':'first')+' cut',[x,.379,.239],[x,.379,-.209],'tooth',(u,p)=>{
       saw.position.set(x,.381-.185*p,.051-.353*u)
       saw.visible=!(j&&p===1)
       logs[j].position.z=-.126+.397*smooth(p,.83,1)
       logs[j].position.y=.234-.121*smooth(p,.83,1)
       logs[j].rotation.x=smooth(p,.84,1)*3.74
     },'gutter',4)
   }
   const lassos=[]
   for(const [i,q] of logs.entries()){
     for(let j=-1;j<=1;j++)lassos.push(ring(q,rope,[.17*j,.001,0],.106,.007,X))
   }
   lassos.forEach(o=>o.visible=false)
   queue('Lash the rounds for the walk back',[0,.19,.281],null,'tie',p=>{
     logs[2].position.z=-.126+.397*smooth(p,0,.42)
     logs[2].position.y=.234-.121*smooth(p,0,.42)
     lassos.forEach((o,j)=>o.visible=p>.09+j*.097)
   },{mode:'turn',turns:1.23})
 }
 ;({clear,camp,cargo,path,heat,herbs,fell})[id]()
 bind(frame)
 r.total=sequence.length
 function advance(){
   const current=sequence.shift()
   if(!current){
     r.earn?.()
     r.hint('A moment to admire the work')
     r.tween(.62,null,()=>r.finish())
     return
   }
   r.step({...current,done:advance})
 }
 advance()
}
