import * as T from 'three'
import {honedBlade,bladeUV} from './toolMetal.js'
import {shaftHand} from './toolHands.js'
import {layHearth} from './fireRing.js'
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
function settledTrunks(r){
 const {hands,scene}=r.game,trunks=['windthrown larch','windthrown top'].map(id=>hands.get(id)),beam=hands.get('see-saw')
 const begin=trunks.map(t=>t.value),least=trunks.map(t=>t.min),perch=beam?.root.position.clone(),turn=(t,v)=>{t.value=v;t.v=0;t.pose(v);t.changed(v,true)}
 const roll=v=>{for(const t of trunks)turn(t,v);if(beam)beam.root.position.copy(perch).addScaledVector(trunks[0].n,v)}
 // By hand it stops against the other one. Here both go over together.
 for(const t of trunks)t.min=-.7
 roll(0)
 r.cleanup(()=>{roll(0);trunks.forEach((t,i)=>{t.min=least[i];turn(t,begin[i])})})
 return {trunks,roll,limb:scene.getObjectByName('Sound limb')}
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
 // The larch on the terrace is sawn where it lies. A hand may have rolled it.
 const windthrow=id==='clear'&&n===1?settledTrunks(r):null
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
 const cuts=mat(0xffffff,{map:r.game.woodlot.cutMap,roughness:.91}),cuts0=cuts
 let rind,cutIndex=0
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
   const phase=a[0]*13+b[2]*17+cutIndex*1.327
   for(let i=0;i<pts.count;i++){
     const x=pts.getX(i),z=pts.getZ(i),u=pts.getY(i)/len+.5
     const angle=Math.atan2(z,x)
     const crease=1+.023*sin(11*angle+phase+u*.6)+.022*sin(4*angle+u*2)+.018*sin(u*12+angle*2)
     pts.setXYZ(i,x*crease+.041*d*sin(PI*u),pts.getY(i),z*crease+.054*d*sin(u*tau))
     if(m===bark)uv.setXY(i,phase+uv.getX(i)*tau*d,uv.getY(i)*len+.293*cutIndex)
     else uv.setXY(i,uv.getY(i),uv.getX(i))
   }
   skin.computeVertexNormals()
   mesh(skin,m===bark?rind:m,[0,len*.5,0],q)
   for(const [y,s] of [[0,-1],[len,1]]){
     const w=d*(s<0?.918:.918*taper)
     // Sample the same four larch cuts used at the splitting stump.
     const disk=new T.CircleGeometry(w,36),uv=disk.attributes.uv,n=cutIndex++%4
     const x=608+192*(n%2),yc=608+192*(n>>1)
     for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(uv.getX(i)-.5)*182)/1024,1-(yc+(uv.getY(i)-.5)*182)/1024)
     disk.rotateZ(phase*1.37+.18*s);disk.rotateX(-s*PI/2)
     mesh(disk,cuts,[0,y+.0005*s,0],q)
   }
   if(m===bark&&d>.07){
     for(let j=0;j<3;j++){
       const h=.16+.298*j+.083*sin(phase*3+j*7),a=phase+2.06*j+.41*cos(j+phase)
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
 // Group only independent placements. A missed drop keeps every piece
 // available. A successful placement retires precisely the held stone.
 function stoneChoices(count,hint){
   const remaining=sequence.splice(-count)
   const saved=r.state.stoneSeats?.[id]
   const completed=[]
   remaining.forEach((piece,k)=>{piece.index=k;piece.label=piece.hint})
   function settle(piece){
     piece.placed?.()
     completed.push(piece.index)
     remaining.splice(remaining.indexOf(piece),1)
   }
   // Rebuild exact seating order, including the packed height in the creel.
   // Ignore duplicate or unknown indices from an older save.
   if(Array.isArray(saved))for(const index of saved){
     const piece=remaining.find(q=>q.index===index)
     if(!piece||(id==='clear'&&remaining.length===1))continue
     piece.seat?.(piece)
     piece.move(1)
     settle(piece)
   }
   r.offset=completed.length
   r.detailStatus=()=>({seated:completed.slice()})
   const prepare=()=>{
     for(const piece of remaining)piece.seat?.(piece)
     let held=remaining[0],twist=0
     return {...held,hint,grips:true,choices:()=>remaining,
       choose(piece){held=piece;twist=0;sound('schistLift',.43)},
       turnInHand(direction){twist+=direction*PI/10},
       move(p,delta){
         held.move(p,delta)
         if(held.stone)held.stone.rotation.y+=twist*smooth(p,0,.18)*(1-smooth(p,.65,1))
         if(p>=1){
           settle(held)
           if(remaining.length||id==='heat'){
             const seats=r.state.stoneSeats??={}
             seats[id]=completed.slice()
             r.save()
           }
         }
       }}
   }
   for(let i=0;i<remaining.length;i++)sequence.push({prepare})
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
   stroke(hint,offset(at,Y,.32),offset(at,Y,.046),'hammer',(u,p)=>{
     q.visible=p<1;q.position.y=at[1]+.32-.274*u
     q.rotation.x=.14*(1-u)
   },'gutter',3)
 }
 function dab(p,m,at,tilt,scale,leaves,fruit){
   const q=group(at,p);q.rotation.z=tilt;q.scale.setScalar(scale)
   // Arching canes with alternating trifoliate sprays. The tip and the
   // fruit stalk both use the actual cane joints as attachment points.
   const phase=range(0,tau),bend=range(-.061,.061)
   let joint=O
   for(let j=0;j<5;j++){
     const t=(j+1)/5,angle=phase+j*2.4
     const node=[bend*t*t,.364*t,.032*t*t+.008*sin(PI*t)]
     rod(m,joint,node,.0067-.00094*j,.00576-.00094*j,q,7)
     const thorn=offset(joint,node.map((v,k)=>v-joint[k]),.58)
     rod(m,thorn,offset(thorn,[.013*sin(angle),-.009,.013*cos(angle)]),.003,0,q,4)
     joint=node
     if(j===3&&fruit)fruit(q,node)
     const sprout=group(node,q)
     sprout.rotation.set(range(-.38,.07),angle,range(-.24,.24),'YXZ')
     const fork=[0,.016,.044]
     rod(m,O,fork,.0022,.0013,sprout,5)
     const dye=new T.Color([0x668335,0x849441,0x446c32,0x687c2c,0xa4a23c,0xad692b][Math.floor(rand()*6)])
     const ochre=new T.Color(0xe7bd57)
     for(const side of [-1,0,1]){
       const length=range(.081,.107)*(side?.67:1),width=length*range(.284,.383)
       const arch=range(.135,.28),curl=range(-.18,.18),tip=range(.09,.37)
       const blade=new T.PlaneGeometry(1,1,4,20)
       const {position,uv}=blade.attributes,colour=[]
       for(let k=0;k<position.count;k++){
         const v=uv.getY(k),u=uv.getX(k)*2,s=Math.abs(u),edge=Math.pow(Math.max(0,sin(PI*v)),.73)
         const tooth=s===1&&Math.round(v*20)%2
         const span=width*(.017+edge*(1.19-.46*v))*(tooth?1.105:1)
         const x=u*span+curl*length*v*v
         const y=length*((arch-.091*s+.032*u)*edge-tip*v*v)
         position.setXYZ(k,x,y,length*(v+(tooth?.018*edge:0)))
         const c=dye.clone().lerp(ochre,.14*s*s*v).multiplyScalar(.73+.31*v+.12*u)
         colour.push(c.r,c.g,c.b)
       }
       blade.setAttribute('color',new T.Float32BufferAttribute(colour,3))
       blade.computeVertexNormals()
       const leaflet=mesh(blade,leaves,fork,sprout)
       leaflet.rotation.set(range(-.22,.28),side*range(.96,1.33),range(-.29,.29),'YXZ')
     }
   }
   return q
 }
 const look=(eye,at,fov=42)=>{
   const framing=r.camera.aspect<.55?(id==='heat'&&n===0?1.18:id==='clear'?1:1.067):1
   r.view(eye,at,fov*framing,root,.001)
 }
 r.light([-.39,1.06,.37],.68,2.3,root)
 if(id==='clear'&&!windthrow||id==='path'||id==='heat'&&n===0){
   // Follow the grade of the trail and let the actual meadow show through
   // a torn, dappled edge. The near centre stays level for the resting tools.
   const skin=new T.PlaneGeometry(3.3,2.54,55,41)
   skin.rotateX(-PI/2)
   const {position,uv}=skin.attributes
   const tint=new Float32Array(position.count*4)
   function overlap(x,z){
     const d=Math.hypot(x/1.57,z/1.19),edge=.87+.051*sin(x*14+z*8)+.046*cos(z*28-x*3)
     return 1-smooth(d,.37,edge)
   }
   const local=V(O)
   function surface(x,z){
     const weight=overlap(x,z)
     local.set(x,0,z).applyQuaternion(root.quaternion)
     const ground=r.ground(origin.x+local.x,origin.z+local.z)-root.position.y
     return Math.max(.004+ground,(ground+.012)*(1-weight)+weight*(-.006+.004*sin(z*22+x*29)))
   }
   for(let i=0;i<position.count;i++){
     const x=position.getX(i),z=position.getZ(i)
     const weight=overlap(x,z)
     position.setY(i,surface(x,z))
     uv.setXY(i,x*.52,z*.52)
     const foot=id==='clear'&&n===2?1-smooth(Math.hypot(x+.471,z),.25,.39):0
     const shade=1-.85*foot
     tint.set([shade,.95*shade,.87*shade,Math.max(foot,weight*(.89+.09*sin(z*61+x*22)))],4*i)
   }
   skin.computeVertexNormals()
   skin.setAttribute('color',new T.BufferAttribute(tint,4))
   mesh(skin,mat(0xb9a78f,{map:natural('forrest_ground_01'),roughness:1,vertexColors:true,transparent:true,depthWrite:false}),O,root).receiveShadow=true
   gravel(frame,1.32,.93,100)
   // Root little islands of bent grass and windfall at the edge of
   // the clearing. Keep their seed independent of the hand-placed props.
   const before=seed
   seed+=701*n+1943
   const points=[],rgb=[]
   function triangle(a,b,c,tone,base){
     points.push(...a,...b,...c)
     for(const k of [base,.82,1])rgb.push(tone.r*k,tone.g*k,tone.b*k)
   }
   for(const [cx,cz,count] of [[-1.07,-.39,16],[-.58,-.87,11],[.64,-.73,20],[1.05,.32,10],[-1.18,.28,6]]){
     const color=new T.Color([0x8b963c,0x797e39,0xa0993e,0xa95521,0x517234][Math.floor(rand()*5)])
     for(let j=0;j<count;j++){
       const x=cx+range(-.26,.26),z=cz+range(-.13,.13)
       if(Math.abs(x)<.84&&Math.abs(z)<.68)continue
       const y=surface(x,z)-.009,h=range(.033,.145),a=range(0,tau)
       if(!j||j===4){
         const q=group([x,y,z],frame)
         q.rotation.set(range(-.4,.4),a,range(-.3,.3))
         sprig(q,h*1.47,green[j%5],j?false:petals[2])
       }
       for(let k=0;k<5;k++){
         const b=a+k*2.4,len=h*range(.6,1.15),w=range(.002,.006)
         const dx=sin(b),dz=cos(b),reach=range(.18,.95)*len
         const l=[x-w*dz,y,z+w*dx],r=[x+w*dz,y,z-w*dx]
         const m=[x+dx*.33*reach,y+len*.65,z+dz*.33*reach]
         const f=[m[0]+w*dz,m[1],m[2]-w*dx]
         const tip=[x+dx*reach,y+len,z+dz*reach]
         triangle(l,r,m,color,.28);triangle(m,r,f,color,.88);triangle(m,f,tip,color,.72)
       }
     }
     for(let j=0;j<7;j++){
       const x=cx+range(-.32,.32),z=cz+range(-.184,.184),a=range(0,tau),l=range(.021,.056)
       const v=(u,w,h)=>{
         const xx=x+l*(u*sin(a)+w*cos(a)),zz=z+l*(u*cos(a)-w*sin(a))
         return [xx,surface(xx,zz)+h,zz]
       }
       const col=new T.Color([0xb97925,0x774421,0xb69742,0x945029][j%4])
       const stem=v(-1,0,.008),tip=v(1,0,.014),vein=v(0,0,.007)
       for(const side of [-1,1]){
         const rim=v(-.11,side*.55,range(.01,.022))
         triangle(stem,vein,rim,col,.55);triangle(vein,tip,rim,col,.68)
       }
     }
   }
   const fringe=new T.BufferGeometry()
   fringe.setAttribute('position',new T.Float32BufferAttribute(points,3))
   fringe.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   fringe.computeVertexNormals()
   mesh(fringe,mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:1}),O,frame)
   seed=before
   for(let j=0;j<14;j++)rand()
 }
 function clear(){
   if(n===1){const [x,y,z]=root.worldToLocal(windthrow.limb.getWorldPosition(V(O))).toArray();look([x+.42,y+1.13,z+1.02],[x+.16,y-.16,z-.08],45)}
   else look([.075,1.24,1.54],[0,.17,0],43)
   if(n===0){
     const bushes=[]
     // A single mipmapped print follows the folded leaf blades all the
     // way to their serrations. The veins cannot float off a curling leaf.
     const paper=document.createElement('canvas')
     paper.width=128;paper.height=256
     const ink=paper.getContext('2d')
     const wash=ink.createLinearGradient(0,0,128,0)
     for(const [x,c] of [[0,'#e2cb95'],[.21,'#e1e2c7'],[.47,'#babfa4'],[.53,'#dfe6cb'],[.83,'#f0ecd7'],[1,'#eac486']])wash.addColorStop(x,c)
     ink.fillStyle=wash;ink.fillRect(0,0,128,256)
     for(let j=0;j<810;j++){
       ink.fillStyle=j%3?'#63341e1a':'#fff7d827'
       ink.fillRect(rand()*128,rand()*256,range(.6,3),range(1,5))
     }
     for(const sign of [-1,1])for(let j=0;j<9;j++){
       const y=250-26*j+range(-4,4)
       ink.beginPath();ink.moveTo(64,y)
       ink.quadraticCurveTo(64+sign*31,y-16,64+sign*65,y-43)
       ink.strokeStyle='#fff5bcb0';ink.lineWidth=1.9;ink.stroke()
       for(let k=1;k<4;k++){
         const x=64+sign*14*k,h=y-8*k
         ink.beginPath();ink.moveTo(x,h)
         ink.lineTo(x+sign*11,h-18);ink.strokeStyle='#fffad073';ink.lineWidth=1;ink.stroke()
       }
     }
     ink.fillStyle='#ffffd3';ink.fillRect(62,0,4,256)
     const veins=new T.CanvasTexture(paper)
     veins.colorSpace=T.SRGBColorSpace;veins.anisotropy=4
     r.cleanup(()=>veins.dispose())
     const leaves=mat(0xffffff,{map:veins,vertexColors:true,roughness:.67,side:T.DoubleSide})
     const juice=mat(0xffffff,{vertexColors:true,roughness:.31})
     // Build whole berries as single meshes, with ripening drupelets set
     // in staggered rings. Keep their size independent of the cane height.
     const pip=new T.IcosahedronGeometry(1),unit=pip.attributes.position
     function bunch(cane,node){
       const stalk=group(node,cane)
       stalk.scale.setScalar(1/cane.scale.x)
       stalk.rotation.y=range(-.52,.52)
       const fork=[range(-.036,.036),.009,range(.082,.098)]
       rod(bark,O,fork,.0021,.0016,stalk,6)
       for(const side of [-1,0,1]){
         const cap=offset(fork,[.034*side,side?-.016:-.039,side?.021:.046])
         rod(bark,fork,cap,.0016,.0011,stalk,5)
         rod(green[0],cap,offset(cap,Y,-.004),.003,.009,stalk,6)
         const dye=new T.Color(side===1?0xaf3030:side===-1?0x492637:0x2b1b31)
         const points=[],normals=[],colors=[]
         for(const [count,y,radius] of [[1,-.013,0],[6,-.006,.0067],[8,-.012,.0084],[7,-.018,.0076],[5,-.023,.0052],[1,-.026,0]]){
           for(let j=0;j<count;j++){
             const a=tau*j/count+y*216,d=y===-.013?.009:range(.0039,.0046)
             const c=dye.clone().multiplyScalar(range(.76,1.36))
             for(let k=0;k<unit.count;k++){
               const x=unit.getX(k),h=unit.getY(k),z=unit.getZ(k)
               points.push(radius*cos(a)+x*d,y+h*d,radius*sin(a)+z*d)
               normals.push(x,h,z);colors.push(c.r,c.g,c.b)
             }
           }
         }
         const g=new T.BufferGeometry()
         for(const [key,data] of [['position',points],['normal',normals],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
         mesh(g,juice,cap,stalk)
       }
     }
     for(let i=0;i<9;i++){
       const q=group([-.61+.151*i,0,range(-.2,.09)],root)
       for(let j=0;j<4;j++){
         const fruit=j===0||(j===2&&i%2)?bunch:null
         const stem=dab(q,j%2?bark:walnut,[.045*sin(j*2.4),0,.047*cos(j*2.4)],range(-.51,.51),range(.91,1.61),leaves,fruit)
         stem.rotation.x=j===0?range(.12,.4):range(-.7,.4)
       }
       bushes.push(bind(q))
     }
     pip.dispose()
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
     queue('Drag the billhook to the right',[-.73,.13,.27],[.72,.13,.27],'snip',p=>{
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
     queue('Rake the cuttings together',[0,.16,-.54],[0,.16,.46],'brush',p=>{
       fork.visible=p<1;fork.position.set(0,.16,p-.54)
       bushes.forEach((q,i)=>{q.position.x=(-.61+.151*i)*(1-p*.65);q.position.z=-.063+.72*p;q.rotation.y=.5*p*sin(i);q.position.y=.011+.018*p*i})
     },{surface:'garden'})
   }else if(n===1){
     // The larch that lies here, with the canes over it, not a tidy copy.
     const {trunks,limb}=windthrow,up=limb.userData.up,cut=group(root.worldToLocal(limb.getWorldPosition(V(O))).toArray(),root)
     // The teeth advance from the near edge of the branch while the blade
     // slides along its length.
     {const x=V(up.toArray()).cross(V(Z)).normalize();cut.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,up,x.clone().cross(up)))}
     const kerf=rod(bark,[0,-.004,0],[0,.004,0],.0535,.0535,cut,28)
     const saw=group([-.005,0,.108],cut)
     saw.rotation.x=PI/2
     // Tapered steel with a continuous tooth line, a softened spine
     // and a pierced tip. All profiles are centred on the same tang.
     const plate=(path,depth,bevel,m)=>{
       const geo=new T.ExtrudeGeometry(path,{depth:depth-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8})
       geo.translate(0,0,bevel-depth/2)
       const uv=geo.attributes.uv
       for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*3+.37,uv.getY(j)*3+.43)
       return mesh(geo,m,O,saw)
     }
     const blade=new T.Shape()
     blade.moveTo(-.414,-.039)
     for(let j=0;j<38;j++){
       const x=-.414+.013*j
       blade.lineTo(x+.003,-.048)
       blade.lineTo(x+.013,-.039)
     }
     blade.lineTo(.124,-.039)
     blade.lineTo(.124,.051)
     blade.bezierCurveTo(-.025,.051,-.215,.025,-.406,.018)
     blade.quadraticCurveTo(-.422,.018,-.422,.002)
     blade.lineTo(-.422,-.032)
     blade.closePath()
     const eye=new T.Path()
     eye.absarc(-.404,.001,.006,0,tau,true)
     blade.holes.push(eye)
     bladeUV(plate(blade,.0028,.00035,honedBlade(r)).geometry)
     const grip=new T.Shape()
     grip.moveTo(.083,-.039)
     grip.lineTo(.083,.051)
     grip.quadraticCurveTo(.096,.086,.162,.078)
     grip.bezierCurveTo(.19,.074,.211,.079,.226,.088)
     grip.quadraticCurveTo(.249,.089,.235,.069)
     grip.bezierCurveTo(.203,.042,.212,-.014,.249,-.062)
     grip.quadraticCurveTo(.263,-.083,.235,-.08)
     grip.quadraticCurveTo(.213,-.068,.184,-.067)
     grip.quadraticCurveTo(.123,-.067,.083,-.039)
     const palm=new T.Path()
     palm.moveTo(.137,-.017)
     palm.bezierCurveTo(.127,.037,.134,.056,.17,.055)
     palm.quadraticCurveTo(.188,.055,.184,.034)
     palm.quadraticCurveTo(.18,.011,.196,-.024)
     palm.bezierCurveTo(.21,-.052,.143,-.05,.137,-.017)
     grip.holes.push(palm)
     plate(grip,.034,.0055,oak)
     for(const [x,y] of [[.102,.039],[.103,-.023],[.12,.009]]){
       rod(bronze,[x,y,-.0185],[x,y,.0185],.007,.007,saw,20)
       ring(saw,walnut,[x,y,-.017],.008,.0012,Z)
       box(iron,[x,y,-.0186],[.009,.0014,.0005],.0002,saw).rotation.z=x*22+y*10
     }
     bind(saw)
     saw.name='Branch saw'
     // Fit the sloping rear rail of the D handle after the rigid parts are merged.
     shaftHand(r,saw,[.203,.006,0],[-.18,1,0],.048,1,'Branch saw grip')
     const start=limb.position.clone(),orient=limb.quaternion.clone(),spin=new T.Quaternion(),bend=new T.Quaternion()
     const lying=new T.Quaternion().setFromUnitVectors(up,V([-.93,.03,.36]).normalize())
     const rest=cut.getWorldPosition(V(O)).add(V([.1,0,.36]));rest.y=r.ground(rest.x,rest.z)+.05
     const from=limb.getWorldPosition(V(O)),way=V(O)
     r.cleanup(()=>{limb.position.copy(start);limb.quaternion.copy(orient)})
     const handAt=x=>root.worldToLocal(cut.localToWorld(V([x,0,.111]))).toArray()
     stroke('Saw back and forth at the branch collar',handAt(.158),handAt(.471),'saw',(t,p)=>{
       const progress=Math.min(1,p/.84),drop=smooth(p,.84,1)
       saw.position.set(-.005+.313*t,0,.108-.112*progress)
       saw.visible=p<.86
       kerf.scale.z=Math.max(.001,1-progress)
       kerf.position.z=-.047*progress
       kerf.visible=progress<1
       if(!drop)return
       way.lerpVectors(from,rest,drop);way.y+=.11*sin(PI*drop)
       limb.position.copy(limb.parent.worldToLocal(way))
       limb.parent.getWorldQuaternion(spin).invert();limb.quaternion.copy(spin.multiply(bend.identity().slerp(lying,drop)))
     },'gutter',4)
     // Freed of the limb it goes over into the next hollow, and what lay
     // against it goes along.
     const hold=root.worldToLocal(trunks[0].root.position.clone().addScaledVector(trunks[0].dir,-.2)).add(V([0,trunks[0].r*.8,.12])).toArray()
     queue('Roll the trunk clear of the approach',hold,offset(hold,[-.03,.02,-.36]),'wood',p=>{
       windthrow.roll(-.42*smooth(p,0,1))
       limb.position.copy(limb.parent.worldToLocal(way.copy(rest)));limb.parent.getWorldQuaternion(spin).invert();limb.quaternion.copy(spin.multiply(lying))
     },{mode:'place',surface:'gutter'})
   }else{
     const cx=-.471,basket=group([cx,0,0],frame)
     const willow=[0xbc8147,0xcf965c,0xa56532,0x965830,0xd6a66e].map(c=>r.wood(c))
     // Sweep a flattened, round-edged willow strip. The two section
     // axes follow the weave, keeping the broad face of each splint out.
     function splint(material,steps,section,closed=false){
       const vertices=[],uv=[],faces=[],sides=8
       for(let i=0;i<=steps;i++){
         const [p,u,v]=section(i/steps)
         for(let s=0;s<sides;s++){
           const a=s*tau/sides,dx=cos(a),dy=sin(a)
           vertices.push(...offset(offset(p,u,dx),v,dy))
           uv.push(i*.04,.5+.3*dy)
           if(i){
             const j=i*sides+s,k=i*sides+(s+1)%sides
             faces.push(j-sides,k-sides,j,k-sides,k,j)
           }
         }
       }
       if(!closed)for(let j=1;j<sides-1;j++){
         const k=steps*sides
         faces.push(0,j+1,j,k,k+j,k+j+1)
       }
       const geo=new T.BufferGeometry()
       geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
       geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
       geo.setIndex(faces);geo.computeVertexNormals()
       mesh(geo,material,O,basket)
     }
     const radial=(a,d,y=0)=>[d*cos(a),y,d*sin(a)]
     // A tightly plaited floor sits on the bound foot. The dark liner
     // backs the small spaces between strips so soil cannot show through.
     rod(walnut,[0,.002,0],[0,.007,0],.282,.282,basket,64)
     for(const axis of [0,1])for(let j=-14;j<=14;j++){
       const z=j*.019,length=sqrt(.282**2-z*z)
       splint(willow[(j+15+2*axis)%5],Math.ceil(2*length/.00475),u=>{
         const x=length*(u*2-1)
         const y=.013+(axis?1:-1)*.003*cos(PI*(x/.019+j))
         return axis?[[z,y,x],[.0096,0,0],[0,.0028,0]]:[[x,y,z],[0,0,-.0096],[0,.0028,0]]
       })
     }
     const stakes=36
     for(let j=0;j<stakes;j++){
       const a=j*tau/stakes
       rod(willow[3],radial(a,.282,.005),radial(a,.331,.212),.005,.0046,basket,8)
     }
     for(let j=0;j<16;j++){
       const y=.021+j*.012,r=.282+.049*(y-.005)/.207
       splint(willow[[2,0,1,0,4,0,2,3][j%8]],stakes*6,t=>{
         const a=t*tau,d=r+.009*cos(a*stakes/2+j*PI)
         return [radial(a,d,y+.00065*sin(5*a+j*.21)),radial(a,.0034),[0,.0061,0]]
       },true)
     }
     for(const [radius,h] of [[.282,.006],[.331,.212]]){
       for(let j=0;j<3;j++)splint(willow[[1,2,4][j]],432,t=>{
         const a=t*tau,b=36*a+j*tau/3
         return [radial(a,radius+.006*cos(b),h+.006*sin(b)),radial(a,.0051),[0,.0051,0]]
       },true)
     }
     // The footprint of each stone is laid out separately in mm. Keep
     // the bedding faces flat, breaking the edges along schist seams.
     const pieces=[
       [[-159,-25],[-123,-84],[-62,-112],[78,-109],[138,-81],[160,-18],[149,56],[106,96],[16,112],[-122,94],[-154,62]],
       [[-137,-56],[-89,-92],[-43,-84],[-32,-91],[64,-58],[137,-13],[109,32],[14,81],[-94,98],[-126,45]],
       [[-109,-67],[-73,-96],[87,-86],[123,-42],[111,-3],[48,7],[40,61],[1,89],[-72,75],[-108,37]]
     ]
     let bed=.0188
     for(const [j,outline] of pieces.entries()){
       const h=[.054,.063,.073][j],count=outline.length
       const pts=[],faces=[],uv=[]
       const bands=[[0,.81],[.14,.97],[.38,1],[.47,.93],[.53,.993],[.8,.97],[1,.69]]
       for(const [b,[v,width]] of bands.entries())for(const [i,[x,z]] of outline.entries()){
         const phase=i*13.97+j*3.41
         const k=.001*width*(1+.033*sin(phase+b*1.57))
         const y=h*(v+(v===0||v===1?0:.047*cos(phase)+.019*sin(phase+b)))
         pts.push(x*k,y,z*k)
         uv.push(.36+x*k*2+y,.47+z*k*2+y*1.7)
         if(b){
           const a=b*count+i,c=b*count+(i+1)%count
           faces.push(a-count,a,c-count,c-count,a,c)
         }
       }
       for(const [b,s] of [[0,1],[bands.length-1,-1]]){
         const center=pts.length/3
         pts.push(0,b?h:0,0);uv.push(.36,.47)
         for(let i=0;i<count;i++)faces.push(center,b*count+i,b*count+(i+s+count)%count)
       }
       const geo=new T.BufferGeometry()
       geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
       geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
       geo.setIndex(faces);geo.computeVertexNormals()
       const old=[[.19,-.003,-.217],[.532,-.003,.033],[.224,-.003,.276]][j]
       const q=mesh(geo,stone[j],old,root)
       q.name=['flat stone','wedge','corner piece'][j]
       const startAngle=[-.17,.52,1.14][j],endAngle=[.09,-.19,.34][j]
       q.rotation.y=startAngle
       const dest=[cx,bed,0],grip=[0,h,0]
       // Lift clear of the bound rim before crossing, then lower vertically.
       queue('Lift the '+q.name+' into the creel',offset(old,grip),offset(dest,grip),'stone',(p,delta)=>{
         const cross=smooth(p,.2,.8),rise=smooth(p,0,.24),settle=smooth(p,.76,1)
         q.position.lerpVectors(V(old),V(dest),cross)
         q.position.y=old[1]+(.325-old[1])*rise+(dest[1]-.325)*settle
         if(delta)q.position.addScaledVector(delta.clone().clampLength(0,.05),rise*(1-settle))
         q.rotation.y=startAngle+(endAngle-startAngle)*cross
         q.rotation.z=.061*sin(tau*cross)
       },{mode:'place',surface:'roof',stone:q,placed(){bed+=h},seat(piece){
         dest[1]=bed;piece.to=offset(dest,grip)
       }})
     }
     stoneChoices(3,'Lift any stone into the creel')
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
     const {position:p,uv}=board.geometry.attributes
     for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+i*.267,uv.getY(k)+i*.133)
     for(let k=0;k<p.count;k++)p.setX(k,p.getX(k)+Math.sign(p.getX(k))*p.getZ(k)*(b-a)/.104)
     board.geometry.computeVertexNormals()
     for(let side of [-1,1])pin(q,[(Math.min(a,b)-.046)*side,.063,0],iron,Y,.006)
     return q
   }
   if(n===0)for(let j=-8;j<=8;j++)if(n!==0||j!==5)plank(j,base)
   if(n===0)for(let s of [-1,1]){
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
     root.scale.setScalar(2.68)
     root.position.set(6,.004,1+.135*2.68)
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
     queue('Unroll the oilcloth',[-.845,.155,-.135],[.845,.102,-.135],'cloth',spread,{surface:'garden'})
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
     // Lift the actual world canopy, with the player's pegged cloth still
     // on the deck. Its original transform is restored on completion or Esc.
     root.position.set(6,0,1)
     look([.47,3.51,8.28],[0,1.38,.35],44)
     const {canvas,tieDowns}=r.game.props.bellTent
     canvas.visible=true
     r.cleanup(()=>{
       canvas.scale.y=1;canvas.position.y=0
       canvas.visible=tieDowns[0].visible=tieDowns[1].visible=tieDowns[2].visible=r.state.farm.camp>=2
     })
     const lines=[]
     for(let j=1;j<16;j+=2){
       const a=j*PI/8,side=j===1?1:j===15?-1:0
       const at=(d,h)=>[d*sin(a),h,d*cos(a)]
       const peg=group(O,root)
       rod(walnut,at(3,0),at(3.1,.26),.037,.037,peg)
       rod(iron,at(3.092,.239),at(3.1,.262),.039,.041,peg)
       const anchor=at(3.06,.202),start=at(2.452,1.151)
       const cord=rod(rope,O,Y,.012,.012,peg)
       const toggle=group(O,peg)
       box(walnut,O,[.184,.046,.059],.009,toggle)
       for(const x of [-.058,.058])ring(toggle,rope,[x,0,0],.031,.005,X)
       toggle.rotation.y=a;toggle.visible=!!side
       const loose=side?[side*1.46,.184+1.086*canvas.scale.y,2.43]:anchor
       function tension(scale,p){
         const top=V(start);top.y=.184+(top.y-.184)*scale
         if(side)loose[1]=.184+1.086*scale
         const point=toggle.position.lerpVectors(V(loose),V(anchor),p)
         const dir=point.clone().sub(top)
         cord.position.copy(top).lerp(point,.5)
         cord.scale.y=dir.length()
         cord.quaternion.setFromUnitVectors(V(Y),dir.normalize())
         toggle.rotation.z=.55*side*(1-p)
         const tied=p>=1||!side&&scale>=1
         peg.visible=!tied
         if(tied)tieDowns[1-side].visible=true
       }
       lines.push({tension,side,loose,anchor})
     }
     queue('Raise the centre pole',[0,.64,0],[0,3.78,0],'strain',p=>{
       canvas.scale.y=.13+.87*p
       canvas.position.y=.184*(1-canvas.scale.y)
       for(const guy of lines)guy.tension(canvas.scale.y,0)
     },{seconds:1.65})
     for(const {tension,side,loose,anchor} of lines)if(side){
       queue('Tighten the '+(side>0?'right':'left')+' guy line',loose,anchor,'tie',p=>tension(1,p))
     }
   }else{
     // Work on the right-hand cot itself. Each row of the draped cloth
     // becomes visible at the rolling hem, without stretching the plaid.
     const {bedding,floorLamp,blanket,lining,insert,flame:flames,glass}=r.game.props.sleepKit
     root.position.set(6.59,.198,2.66)
     bedding.visible=floorLamp.visible=true
     const cloth=blanket.geometry
     const stride=66*6,rows=cloth.attributes.position.count/stride
     const roll=group([.65,.59,-.56],root)
     const wool=mat(0xfff3de,{map:blanket.material.map})
     rod(wool,[-.512,0,0],[.512,0,0],.146,.146,roll,56)
     for(const x of [-.46,-.422,.422,.46])ring(roll,wax,[x,0,0],.146,.004,X)
     for(const x of [-.513,.513])for(let i=1;i<6;i++)ring(roll,wool,[x,0,0],i*.023,.008,X)
     for(const o of flames)o.visible=false
     glass.visible=false
     const loose=[-.12,.001,-.23]
     for(const o of insert)o.position.set(...loose)
     r.cleanup(()=>{
       cloth.setDrawRange(0,Infinity)
       lining.visible=true
       bedding.visible=floorLamp.visible=r.state.farm.camp>=3
       for(const o of insert)o.position.set(0,0,0)
       for(const o of flames)o.visible=true
       glass.visible=true
     })
     look([-.333,1.86,-1.267],[.65,.386,-1.466],55)
     queue('Pull up the blanket',[.65,.605,-.61],[.65,.503,-2.043],'cloth',p=>{
       const row=Math.round((1-p)*rows)
       cloth.setDrawRange(row*stride,(rows-row)*stride)
       lining.visible=p>=1
       const radius=sqrt(1-.982*p)
       roll.position.set(.65,.425+.14*radius,-.555-1.535*p)
       roll.rotation.x=-p*(10+4*p)
       roll.scale.y=roll.scale.z=radius
       roll.visible=p<1
       if(p===1)r.view([-.36,.595,.62],[-.061,.147,-.063],44,root,.73)
     },{surface:'garden'})
     // The insert and the glass chimney belong to the finished lamp.
     queue('Set the candle inside',offset(loose,Y,.082),[0,.082,0],'metal',(p,delta)=>{
       for(const o of insert){
         o.position.copy(V(loose)).multiplyScalar(1-p)
         o.position.y+=.082*sin(p*PI)
         if(delta)o.position.add(delta)
       }
     },{mode:'place'})
     const light=r.light([0,.184,0],0,1.16,root)
     const match=group([0,.117,0],root)
     rod(ash,O,[.088,.063,.172],.003,.003,match)
     sphere(fire,O,[.006,.014,.006],match)
     match.visible=false
     queue('Hold the flame to the wick',[0,.119,0],null,'fire',p=>{
       light.intensity=.39*smooth(p,.08,.8)
       for(const o of flames)o.visible=p>.34
       const out=smooth(p,.62,1)
       match.position.z=out*.4
       match.visible=p>0&&out<.94
       glass.visible=out>.92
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
     queue('Untie the lid',[-.06,.467,.154],[-.117,.189,.573],'tie',p=>{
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
   queue('Level the gravel',[0,.102,-.394],[0,.102,.47],'gravel',p=>{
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
     const stones=layHearth(root,[1,4,8])
     for(const [j,{piece,at,a}] of stones.entries()){
       piece.position.set(j===1?.78:-.765,0,.44-j*.334)
       piece.rotation.y=a-.36
       carry(piece,at,['Seat the round stone by the opening','Nest a wedge between the two shoulders','Close the ring on the windward side'][j],'stone',.24,[0,.088,0],a)
       sequence.at(-1).stone=piece
     }
     stoneChoices(3,'Fit any stone into its gap')
     const glow=flame(root,[0,.101,0],2.14);glow(0)
     const start=[-.394,.134,.179],end=[0,.024,.092]
     const tinder=group(start,root)
     tinder.rotation.set(-.076,0,.47)
     for(let j=0;j<17;j++)rod(j%3?oak:ash,[range(-.049,.004),0,range(-.045,.009)],[range(.012,.047),range(0,.012),range(.026,.063)],.003,.001,tinder)
     // Lift clear of the rim, lower between the rails, then feed inward.
     const path=[start,[-.19,.231,.254],[0,.172,.254],[0,.027,.208],end].map(V)
     queue('Feed dry bark under the crossed sticks',start,end,'fire',p=>{
       const i=Math.min(3,Math.floor(4*p))
       const slope=1-smooth(p,0,.25)
       tinder.rotation.set(-.076*slope,0,.47*slope)
       tinder.position.lerpVectors(path[i],path[i+1],smooth(4*p-i,0,1))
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
   // The length of larch that lies here, stubs and all, comes apart into its
   // three rounds. bench runs along the trunk, x up the taper, z to the sawyer.
   const {root:whole,at:centre,dir,len,radius,bundle}=r.game.arrival.next(),R=radius(0),size=R/.1,w=len/3
   const bench=group(O,root),front=V([-dir.z,0,dir.x]).normalize(),over=front.clone().cross(dir)
   const basis=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
   root.updateWorldMatrix(true,false)
   bench.position.copy(root.worldToLocal(centre.clone()));bench.quaternion.copy(root.quaternion).invert().multiply(basis(dir,over,front));bench.updateMatrixWorld(true)
   const inside=p=>bench.worldToLocal(p.clone()),here=(x,y,z)=>root.worldToLocal(bench.localToWorld(V([x,y,z]))).toArray()
   const bed=(x,z)=>{const p=bench.localToWorld(V([x,0,z]));p.y=r.ground(p.x,p.z);return inside(p).y}
   const eye=here(.62,1.02*(.75+.25*size),1.38*(.75+.25*size)),at0=here(0,-.06,.17)
   look(eye,at0,44)
   const logs=[-1,0,1].map(j=>group([j*w,0,0],bench)),cuts=[-w/2,w/2],skins=[],p3=V(O),n3=V(O),turn=bench.getWorldQuaternion(new T.Quaternion()).invert()
   for(const m of whole.children){
     const {position:p,normal:nn,uv,color}=m.geometry.attributes,out=[0,1,2].map(()=>({position:[],normal:[],uv:[],color:[]}))
     for(let i=0;i<p.count;i+=3){
       const tri=[0,1,2].map(k=>inside(p3.fromBufferAttribute(p,i+k).add(whole.position)))
       const j=Math.max(0,Math.min(2,Math.floor((tri[0].x+tri[1].x+tri[2].x)/3/w+1.5))),o=out[j]
       for(let k=0;k<3;k++){
         o.position.push(tri[k].x-(j-1)*w,tri[k].y,tri[k].z);o.normal.push(...n3.fromBufferAttribute(nn,i+k).applyQuaternion(turn).toArray())
         o.uv.push(uv.getX(i+k),uv.getY(i+k));o.color.push(color.getX(i+k),color.getY(i+k),color.getZ(i+k))
         if(m.userData.surface==='bark')for(const x of cuts)if(Math.abs(tri[k].x-x)<.004&&Math.hypot(tri[k].y,tri[k].z)<R*1.3)skins.push([x,Math.atan2(tri[k].z,tri[k].y),Math.hypot(tri[k].y,tri[k].z)])
       }
     }
     out.forEach((o,j)=>{
       if(!o.position.length)return
       const g=new T.BufferGeometry();for(const [k,size] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(k,new T.Float32BufferAttribute(o[k],size))
       const q=new T.Mesh(g,m.material);q.castShadow=q.receiveShadow=true;q.userData.borrowed=true;logs[j].add(q);r.cleanup(()=>g.dispose())
     })
   }
   r.hide(whole)
   // Fresh faces, out of sight until the rounds part.
   for(const [j,x] of cuts.entries())for(const s of [1,-1]){
     const f=new T.CircleGeometry(radius(x)*.975,36),uv=f.attributes.uv,k=(j*2+(s>0?1:0))%4,u=608+192*(k%2),v=608+192*(k>>1)
     for(let i=0;i<uv.count;i++)uv.setXY(i,(u+(uv.getX(i)-.5)*182)/1024,1-(v+(uv.getY(i)-.5)*182)/1024)
     f.rotateY(s*PI/2);mesh(f,cuts0,[s*w/2,0,0],logs[s>0?j:j+1])
   }
   // The cut opens at the crown and runs down both sides with the teeth.
   function kerf(x){
     const ringed=skins.filter(o=>o[0]===x).sort((a,b)=>a[1]-b[1]),pos=[],ix=[],N=60
     const out=a=>{let best=ringed[0],d=9;for(const o of ringed){const e=Math.abs(Math.atan2(sin(o[1]-a),cos(o[1]-a)));if(e<d){d=e;best=o}}return best[2]*1.006}
     for(let i=0;i<=N;i++)for(const s of [-1,1])for(const e of [-1,1]){const a=s*PI*i/N,q=out(a);pos.push(x+e*.0024,q*cos(a),q*sin(a))}
     for(let i=0;i<N;i++)for(const k of [4*i,4*i+2])ix.push(k,k+1,k+4,k+4,k+1,k+5)
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals()
     const m=mesh(g,mat(0x24140b,{side:T.DoubleSide}),O,bench);m.castShadow=false
     return (depth,shown)=>{m.visible=shown;g.setDrawRange(0,12*Math.round(N*Math.acos(1-2*depth)/PI))}
   }
   const hide=mat(0x754125),suede=mat(0xa26535),welt=mat(0xc28d51)
   const wool=mat(0x42604b,{map:weave('ticking')}),rib=mat(0x243f33)
   const pine=r.metal(0x315746),arch=Math.max(1,(2*R+.075)/.28)
   const saw=group(O,bench)
   // Spring-steel bow, enamel over iron, with a pinned blade and
   // a tensioning lever folded behind the hand.
   tube(saw,pine,[[0,.002,-.364],[0,.212,-.31],[0,.259,-.25],
     [0,.28,0],[0,.27,.253],[0,.234,.318],[0,.006,.374]].map(([x,y,z])=>[x,y*arch,z]),.014)
   const edge=honedBlade(r)
   bladeUV(box(edge,[0,.003,0],[.0024,.035,.746],.0008,saw).geometry,true)
   for(let i=0;i<68;i++){
     const s=i%2?1:-1
     const shape=new T.Shape()
     shape.moveTo(-.0052,0);shape.lineTo(.0017*s,-.0105);shape.lineTo(.0052,0);shape.closePath()
     const tooth=new T.ExtrudeGeometry(shape,{depth:.0018,bevelEnabled:false})
     tooth.translate(0,0,-.0009);tooth.rotateY(PI/2)
     bladeUV(tooth,true,-.345+i*.0103)
     mesh(tooth,edge,[s*.00061,-.013,-.345+i*.0103],saw).rotation.z=s*.052
   }
   for(const s of [-1,1]){
     const end=s<0?-.364:.374
     box(iron,[0,.008,end],[.027,.048,.039],.006,saw)
     rod(bronze,[-.017,.004,end],[.017,.004,end],.009,.009,saw,18)
     for(const side of [-1,1])pin(saw,[side*.016,.004,end],steel,[side,0,0],.005)
   }
   const grip=group([0,.004,.374],saw)
   grip.rotation.x=-.24
   rod(oak,O,[0,.208,0],.023,.021,grip,20)
   for(const h of [.027,.174,.184])ring(grip,bronze,[0,h,0],.022,.0026)
   rod(iron,[0,.001,.02],[0,.125,.026],.009,.006,grip)
   // Fitted leather work glove, thumb crossing the near face. All contact
   // geometry shares the local rake of the handle throughout the stroke.
   sphere(hide,[.032,.103,.017],[.026,.053,.047],grip)
   sphere(suede,[.044,.108,.019],[.016,.043,.039],grip)
   for(let i=0;i<4;i++){
     const h=.142-.023*i,rad=[.011,.0118,.011,.0096][i]
     const line=[[.04,h,-.004],[.026,h,-.023],[.002,h,-.033],
       [-.022,h-.001,-.025],[-.033,h-.004,-.004],[-.029,h-.006,.014-i*.002]]
     tube(grip,suede,line,rad)
     sphere(suede,line[5],[rad,rad,rad],grip)
   }
   tube(grip,hide,[[.033,.108,.034],[.017,.128,.037],[-.01,.141,.032],[-.032,.143,.014]],.014)
   sphere(hide,[-.032,.143,.014],[.014,.014,.014],grip)
   const wrist=group([.037,.101,.048],grip)
   wrist.rotation.x=.22;wrist.rotation.y=.31
   const band=(m,a,b,ra,rb=ra)=>rod(m,[0,0,a],[0,0,b],ra,rb,wrist,24)
   band(hide,-.013,.052,.037,.043)
   band(welt,.039,.044,.0435)
   band(rib,.051,.108,.041,.047)
   for(let i=0;i<6;i++)band(i===1?rope:wool,.059+.008*i,.063+.008*i,.043+.00085*i)
   band(wool,.101,1.23,.052,.099)
   for(const t of [.123,.145,.201,.239,.336,.411]){
     const r=.053+.041*(t-.1)
     band(wool,t,t+.014,r,r+.005);band(wool,t+.014,t+.036,r+.005,r+.001)
   }
   bind(saw)
   const rest=[-1,0].map(j=>{const x=j*(w+.02),z=2.1*R+.23;return [x,bed(x,z)+R*1.03,z]})
   for(const [j,x] of cuts.entries()){
     const open=kerf(x),dust=[],top=radius(x),low=bed(x,0)
     open(0,false)
     for(let i=0;i<46;i++){
       const o=mesh(new T.DodecahedronGeometry(.003),i%3?ash:oak,O,bench)
       o.scale.set(range(.6,1.4),.55,range(1,2.7))
       o.rotation.set(rand()*5,rand()*5,rand()*5);o.visible=false
       dust.push({o,start:.02+rand()*.72,dx:range(-.1,.1),dz:range(.095,.242)})
     }
     stroke('Pull the bow saw through the '+(j?'second':'first')+' cut',here(x,top+.135,.452),here(x,top+.135,.228),'saw',(u,p)=>{
       const cut=Math.min(1,p/.78),lift=smooth(p,.78,.867),roll=smooth(p,.83,1)
       saw.position.set(x,top+.031-(2*top+.012)*cut+(2*top+.16)*lift,.112-.224*u)
       saw.visible=p<1
       open(cut,roll===0&&cut>0)
       for(const {o,start,dx,dz} of dust){
         const t=smooth(p,start,start+.18)
         o.visible=t>0
         o.position.set(x+dx*t,(top*(1-2*start/.78))*(1-t)+(low+.006)*t+.058*sin(PI*t),top*.9+dz*t)
       }
       const q=logs[j]
       q.position.set((j-1)*w,0,0).lerp(V(rest[j]),roll)
       q.position.y+=.09*sin(PI*roll)
       q.rotation.x=roll*(rest[j][2]/R)
     },'gutter',4)
   }
   // The first bundle is tied where the old one always lay, the next beside the trunk.
   const lash=group(O,bench),tie={}
   if(bundle)Object.assign(tie,bundle)
   else{const z=3.2*R+.24,p=bench.localToWorld(V([0,bed(0,z)+R*.95,z]));Object.assign(tie,{base:p,axis:dir,up:over,side:front})}
   lash.position.copy(inside(tie.base));lash.quaternion.copy(turn).multiply(basis(tie.axis,tie.up,tie.side));lash.updateMatrix()
   // Two turns round the convex hull of the three rounds at each end.
   for(const side of [-1,1]){
     const path=[],reach=radius(side*w*.4)*1.03+.004
     for(let j=0;j<3;j++){
       const a=j*tau/3,h=j===0?.168*size:0,at=j===0?0:j===1?.098*size:-.098*size
       for(let k=-5;k<=5;k++){
         const t=a+k*PI/15
         path.push([side*.154,h+reach*cos(t),at+reach*sin(t)])
       }
     }
     for(const dx of [-.006,.006]){
       const loop=new T.CatmullRomCurve3(path.map(pt=>V(offset(pt,X,dx))),true,'catmullrom',.12)
       mesh(new T.TubeGeometry(loop,144,.0058,7,true),rope,O,lash)
     }
     const knot=group([side*.154,.168*size+reach,0],lash)
     ring(knot,rope,O,.012,.005,Z)
     for(const sign of [-1,1])tube(knot,rope,[O,[.023*sign,.004,.01],[.047*sign,-.008,.04]],.004)
   }
   bind(lash);lash.visible=false
   const seat=[[0,-.098*size],[0,.098*size],[.168*size,0]].map(([h,at])=>V([0,h,at]).applyMatrix4(lash.matrix)),begin=[],aim=lash.quaternion.clone(),twist=new T.Quaternion()
   const place=(j,t,lift)=>{
     const q=logs[j],b=begin[j]||={p:q.position.clone(),q:q.quaternion.clone()}
     // Any side of a round may face up, so it only turns as far as it must.
     q.position.lerpVectors(b.p,seat[j],t);q.position.y+=lift*sin(PI*t);q.quaternion.slerpQuaternions(b.q,twist.copy(aim).multiply(spun(b.q)),t)
   }
   const spun=q=>new T.Quaternion().setFromAxisAngle(V(X),2*Math.atan2(q.x,q.w))
   queue('Lash the rounds for the walk back',root.worldToLocal(bench.localToWorld(lash.position.clone().add(V([0,.19*size,.08])))).toArray(),null,'tie',p=>{
     place(1,smooth(p,0,.28),.03);place(0,smooth(p,.27,.6),.24*size);place(2,smooth(p,.55,.86),.24*size)
     lash.visible=p>.86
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
   const action=current.prepare?current.prepare():current
   r.step({...action,done:advance})
 }
 advance()
}
