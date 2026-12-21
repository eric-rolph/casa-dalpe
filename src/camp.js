import {leafGeometry} from './notebook.js'
import {doorFold,doorLeg,sideCloth,legRadius,yoke,canopy} from './doorway.js'
import {harvest,climate} from './life.js'
import {texture} from './houses.js'
import {espressoCup} from './kitchen.js'
import {berryPatch} from './berries.js'
import {cookware} from './patina.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const v=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=2*pi
export function camp({scene,block,ground,trail,spot,props}){
 let seed=137,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const standard=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.88,...opts})
 // Reserve the original paint stream so yard, woodpile and plants keep their seed.
 for(let i=0;i<2500*6+15*4;i++)rand()
 let paintSeed=7143
 const noise=()=>((paintSeed=Math.imul(paintSeed,1664525)+1013904223>>>0)/4294967296)
 function painted(n,draw){
   const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'))
   let tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
 }
 const cotton=painted(512,q=>{
   q.fillStyle='#f2efe7';q.fillRect(0,0,512,512)
   for(let i=0;i<8500;i++){
     const x=noise()*512,y=noise()*512,l=1+noise()**3*14
     q.fillStyle=i%3?'#69554614':'#fffaff68'
     q.fillRect(x,y,i%2?1:l,i%2?l:1)
   }
 })
 // One material atlas. The top three quarters hold rift grain and knots.
 // Lower strip holds crosscut growth rings and silver birch bark.
 const grain=painted(1024,q=>{
   const line=(c,r,pts)=>{
     q.strokeStyle=c;q.lineWidth=r;q.beginPath();q.moveTo(...pts[0])
     for(let j=1;j<pts.length;j++)q.lineTo(...pts[j])
     q.stroke()
   }
   q.fillStyle='#eedfcc';q.fillRect(0,0,1024,1024)
   const knots=Array.from({length:21},(_,i)=>[53+noise()*920,24+i*36,4+noise()*8]).filter((_,i)=>i%3===1||i===8)
   for(let i=0;i<2100;i++){
     const y=noise()*780,x0=noise()*1300-340,len=50+noise()**2*900,pts=[]
     const near=knots.filter(k=>Math.abs(k[1]-y)<80)
     for(let x=x0;x<x0+len;x+=11){
       let h=y+6*Math.sin(.008*x+.027*y)+1.8*Math.sin(.031*x-.067*y)+noise()*.76
       for(const [a,b,r] of near){
         const t=h-b
         h+=Math.sign(t)*r*1.28*Math.exp(-(((x-a)/(4*r))**2)-Math.abs(t)/(r*2))
       }
       pts.push([x,h])
     }
     line(i%5===0?'#48211050':i%2?'#74391828':'#fff8d85e',.45+noise()**6*5,pts)
   }
   for(const [x,y,r] of knots){
     for(let i=4;i>0;i--){
       q.beginPath();q.ellipse(x+i*.9,y,r*i*(.58+.19*Math.sin(x)),r*i*.29,.1*Math.cos(x),0,tau)
       q.fillStyle=i===1?'#442315bd':i===2?'#6d3a2080':'#c5854c51';q.fill()
       q.strokeStyle='#5629168a';q.lineWidth=.8;q.stroke()
     }
     line('#442214ac',1,[[x,y],[x-r,y-1],[x-r*3,y+1],[x-r*5,y]])
   }
   for(let i=0;i<64;i++){
     const x=noise()*1024,y=noise()*768,l=12+noise()**2*106
     line('#52281980',.6+noise()*1.4,[[x,y],[x+l*.41,y-1.5],[x+l*.6,y-.4],[x+l,y-4]])
   }
   // Fine, broken flecks and crosscut tool marks use a separate paint stream.
   // This avoids moving any vegetation when the wood gets another pass.
   let cutSeed=25
   const cut=()=>((cutSeed=Math.imul(cutSeed,1664525)+1013904223>>>0)/4294967296)
   for(let i=0;i<3600;i++){
    const u=cut()*1024,v=cut()*766,h=4+cut()**3*102,b=(cut()-.5)*.14
    line(i%2?'#5c301613':'#fffcde43',.35+cut()*.96,[[u,v],[u+h*b,v+h*.52],[u+h*b*.94,v+h]])
   }
   for(let i=0;i<700;i++){
    const u=cut()*1024,v=cut()*768,h=12+cut()**2*185
    line(i%3?'#fff8de54':'#7642263b',cut()*2+1,[[u,v],[u+h*.35,v+.8],[u+h,v-1]])
   }
   q.fillStyle='#e4cfaf';q.fillRect(0,768,1024,256)
   // Crosscut growth has a softer, denser latewood edge than the longitudinal face.
   // Keep the previous atlas sample count for deterministic placement downstream.
   for(let i=0;i<26*103+3*5;i++)noise()
   for(let i=0;i<55;i++){
     const pts=[],r=3+i*3.61+.52*cut()+Math.sin(i*.45)
     for(let j=0;j<=112;j++){
       const a=j*tau/112,h=r*(1+.017*Math.sin(a*5+.034*i)+.059*Math.cos(a*3)+.009*Math.cos(a*19))+.6*cut()
       pts.push([118+h*Math.cos(a)+i*.3,898+h*Math.sin(a)-i*.19])
     }
     line(i%3?'#7444226b':'#915c3377',.57+cut()*.96,pts)
     line('#fff8d249',.78,pts.map(([x,y])=>[x+.72,y+.71]))
   }
   for(const a of [.1,2.3,4.41,5.035,3.7]){
     line('#562e1a93',.98,[59,76,89,106,138].map(r=>[119+r*Math.cos(a),901+r*Math.sin(a)+cut()*5]))
   }
   for(let i=0;i<750;i++){
     const x=cut()*255,y=767+cut()*256
     line(i%3?'#67432d19':'#fffde743',cut()+.1,[[x,y],[x+.8,y+cut()*34]])
   }
   q.fillStyle='#eee5d7';q.fillRect(256,768,768,256)
   for(let i=0;i<2700;i++){
     const x=256+noise()*768,y=768+noise()*256,l=2+noise()**6*53
     line(i%9===0?'#362d24be':i%2?'#76543936':'#fff9e570',.5+noise()**8*7,[[x,y],[x+1,y+l*.52],[x-1,y+l]])
   }
   for(let i=0;i<13000;i++){
     q.fillStyle=i%2?'#48261533':'#fffdee60';q.fillRect(noise()*1024,noise()*1024,1+noise()*4,.5+noise()*1.7)
   }
 })
 const woods=[0xb38658,0xa97b4f,0xc69865,0x845437,0xdeae73,0x73553b].map(c=>standard(c,{map:grain,bumpMap:grain,bumpScale:.012})),oak=woods[0],dark=woods[3],wood=()=>woods[Math.floor(rand()*5)]
 const iron=standard(0x343531,{metalness:.48}), pewter=standard(0xa7aaa2,{metalness:.36,roughness:.38}),brass=standard(0xc48d43,{metalness:.24}),rope=standard(0xcbb18b), paper=standard(0xffeec7),slate=[0xccc4b8,0xbabcd1,0xbeb5aa,0xe1d6c9,0xc1beb6].map(x=>standard(x,{map:texture('schist'),normalMap:texture('schist-n'),normalScale:new T.Vector2(.83,.83),roughness:.78})),wax=standard(0xffd28b,{emissive:0xff9e23,emissiveIntensity:2}),enamel=standard(0x42605c),red=standard(0x9d4526),black=standard(0x181714)
 let group=new T.Group();scene.add(group)
 function mesh(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   const obj=new T.Mesh(g,m);obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.castShadow=obj.receiveShadow=!m.transparent;group.add(obj);return obj
 }
 function batch(){
   const dst=new Map()
   for(let obj of group.children){
    if(!obj.isMesh)continue
    let g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry;obj.updateMatrix();g.applyMatrix4(obj.matrix)
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    if(!dst.has(obj.material))dst.set(obj.material,[])
    dst.get(obj.material).push(g)
   }
   group.clear()
   for(let [m,gs] of dst){mesh(mergeGeometries(gs),m);gs.forEach(g=>g.dispose())}
   const last=group;scene.add(group=new T.Group());return last
 }
 // Project each piece in its local frame before batching. Face pairs in the
 // rounded box are ordered X, Y, Z. Cylinder caps have their own vertices.
 function timber(g,m,s,round=false){
   if(m.map!==grain)return g
   const {uv,position:p,normal}=g.attributes,axis=round?1:s.indexOf(Math.max(...s))
   const a=(axis+1)%3,b=(axis+2)%3,len=s[axis],long=Math.min(.966,.022+len*.48)
   const bark=m===birch,span=bark?.69:long
   const along=(bark?.275:.018)+span*.5+noise()*((bark?.70:.966)-span)
   const cross=.45+noise()*.354,sign=noise()>.5?1:-1,theta=noise()*tau
   const pitch=Math.min(long/len,.50+.055*Math.cos(theta))
   // A sawn board usually misses the pith. Keep both ends on the same slice,
   // with the long edge roughly across the rings and the narrow edge offset.
   const wide=s[a]>=s[b]?a:b,thin=wide===a?b:a
   const turn=round?theta:.32*Math.sin(theta),co=Math.cos(turn),si=Math.sin(turn)
   const cut=Math.min((round?.206:.149+.04*Math.cos(3*theta))/Math.hypot(s[a],s[b]),1.1)
   const rx=(s[wide]*Math.abs(co)+s[thin]*Math.abs(si))*cut*.5
   const ry=(s[thin]*Math.abs(co)+s[wide]*Math.abs(si))*cut*.5
   const cx=.125+(.113-rx)*Math.sin(2*theta)
   const cy=.125+(.113-ry)*sign*(round?.39:.73+.26*Math.cos(5*theta))
   for(let i=0;i<p.count;i++){
     const face=round?1:Math.floor(3*i/p.count)
     if(round?Math.abs(normal.getY(i))>.99:face===axis){
       const x=p.getComponent(i,wide)*cut,y=p.getComponent(i,thin)*cut
       uv.setXY(i,cx+x*co-y*si,cy+y*co+x*si)
     }else{
       const x=p.getComponent(i,axis)/len
       const offset=round?(uv.getX(i)-.5)*pi*s[0]:p.getComponent(i,face===a?b:a)
       uv.setXY(i,along+x*span*sign,bark?.125+offset*.435:cross+T.MathUtils.clamp(offset*pitch,-.164,.164))
     }
   }
   return g
 }
 const birch=standard(0xd8c5a8,{map:grain,bumpMap:grain,bumpScale:.006})
 // Inset the arrises and shade the joints on long, horizontal boards. The
 // narrow dark line lies below the top face so tools can sit flush on the wood.
 const sawn=new Map()
 function board(m,x,y,z,w,h,d,variation,top=false){
   const obj=box(m,x,y,z,w,h,d,0,0,0,.007)
   if(!sawn.has(m))sawn.set(m,standard(m.color,{map:grain,bumpMap:grain,bumpScale:.006,vertexColors:true,roughness:.82}))
   obj.material=sawn.get(m)
   const g=obj.geometry,{position:p,normal:n}=g.attributes,c=[]
   const patina=.925+.092*Math.cos(variation*4.55)
   // Cut adjacent boards from different heights on the grain map. Offset
   // the ends as well, so matching knots cannot repeat across a seam.
   const boardIndex=((Math.round(variation)%5)+5)%5
   const band=[.33,.47,.615,.758,.912][boardIndex]
   for(let i=0;i<p.count;i++){
     const end=p.getX(i)/w,side=p.getZ(i)/d
     if(top&&Math.abs(n.getY(i))>.8){
       const u=(boardIndex%2?1:-1)*end
       const start=[.524,.456,.496,.561,.432][boardIndex]
       g.attributes.uv.setXY(i,start+u*(.758+.061*Math.cos(variation)),band+side*.124+.014*u)
     }
     const brightness=patina*(.68+.34*Math.max(0,n.getY(i)))*(1+.082*side+.12*end)
     const corner=Math.abs(n.getX(i)*n.getZ(i))+Math.abs(n.getY(i)*n.getZ(i))
     const wear=corner*.29*(1+.53*Math.sin(variation+end*8))
     c.push(brightness+wear,brightness+wear*1.15,brightness+wear*1.23)
     const lean=Math.cos(variation*3.3+1)*side*.014+Math.sin(variation)*p.getY(i)*.037
     p.setX(i,p.getX(i)+lean)
     if(!top)p.setZ(i,p.getZ(i)+Math.sin(variation*1.54+end*1.24)*.007)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   return obj
 }
 const pitchShadow=standard(0x37251a)
 // Retain a thin flat between the two bevels, even on folded fabric.
 const box=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0,r=.012)=>mesh(timber(r?new RoundedBoxGeometry(w,h,d,1,Math.min(r,.48*Math.min(w,h,d))):new T.BoxGeometry(w,h,d),m,[w,h,d]),m,x,y,z,rx,ry,rz)
 const cyl=(m,x,y,z,r,h,r2=r,N=14)=>{
   const d=2*Math.max(r,r2)
   return mesh(timber(new T.CylinderGeometry(r,r2,h,N),m,[d,h,d],true),m,x,y,z)
 }
 function pole(m,a,b,r,r2=r,N=10){
   const A=v(...a),B=v(...b),c=A.clone().lerp(B,.5),p=cyl(m,...c.toArray(),r,A.distanceTo(B),r2,N)
   p.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());return p
 }
 function cloth(m,points,uv=[0,1,1,1,1,0,0,0]){
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv.slice(0,2*points.length),2));g.setIndex(points.length==4?[0,1,2,0,2,3]:[0,1,2]);g.computeVertexNormals();return mesh(g,m)
 }
 const frosted=standard(0xf7d398,{roughness:.15,metalness:.10,opacity:.25,transparent:true,depthWrite:false,side:T.DoubleSide})
 const wick=new T.MeshBasicMaterial({color:0xffbd40})
 const lampCandle=standard(0xebcc95,{emissive:0xffae29,emissiveIntensity:.16})
 const burnished=standard(0xba7b37,{roughness:.31,metalness:.36})
 const stoveBlack=standard(0x343b3b,{roughness:.3,metalness:.27})
 const glint=new T.MeshBasicMaterial({color:0xffefc6,opacity:.53,transparent:true,depthWrite:false})
 const lantern=(x,y,z)=>{
  const profile=(m,points)=>mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),48),m,x,y,z)
  const rim=(m,r,h,w)=>mesh(new T.TorusGeometry(r,w,8,44),m,x,y+h,z,pi/2)
  profile(stoveBlack,[[0,.001],[.089,.001],[.096,.005],[.097,.012],[.087,.017],[.086,.033],[.096,.04],[.089,.048],[0,.048]])
  rim(burnished,.091,.013,.003);rim(brass,.086,.037,.002)
  profile(frosted,[[.064,.047],[.071,.061],[.075,.083],[.074,.128],[.069,.181],[.063,.209],[.064,.228]])
  cyl(lampCandle,x,y+.076,z,.039,.064)
  cyl(black,x,y+.111,z,.004,.016)
  const flame=mesh(new T.LatheGeometry([new T.Vector2(.002,0),new T.Vector2(.024,.013),new T.Vector2(.025,.033),new T.Vector2(.012,.061),new T.Vector2(.001,.089)],22),wick,x,y+.112,z)
  flame.rotation.z=-.12
  const heart=mesh(new T.SphereGeometry(.012,12,10),wax,x+.002,y+.142,z)
  heart.scale.set(.76,1.66,.85);heart.rotation.z=-.14
  rim(brass,.075,.051,.005);rim(brass,.074,.219,.006)
  profile(stoveBlack,[[0,.219],[.106,.219],[.112,.222],[.112,.227],[.089,.241],[.067,.259],[.054,.28],[.052,.29],[.033,.295],[.033,.314],[0,.314]])
  rim(burnished,.109,.225,.004);rim(brass,.054,.28,.0026)
  for(let i=0;i<14;i++){
    const a=i*tau/14
    const vent=mesh(new T.SphereGeometry(.005,8,6),black,x+.034*Math.cos(a),y+.305,z+.034*Math.sin(a))
    vent.scale.y=1.52
  }
  cyl(burnished,x,y+.321,z,.013,.013,.047,36)
  rim(brass,.044,.316,.003)
  cyl(stoveBlack,x,y+.33,z,.012,.009,.014,24)
  for(let j=0;j<4;j++){
    const a=.41+j*pi/2,c=Math.cos(a),d=Math.sin(a)
    pole(stoveBlack,[x+.082*c,y+.043,z+.082*d],[x+.076*c,y+.223,z+.076*d],.005,.006)
    for(const h of [.055,.215])cyl(burnished,x+.079*c,y+h,z+.079*d,.008,.011)
    // Paired vertical reflections following the curved glass chimney.
    for(const delta of [0,.089]){
     const points=[[.074,.078],[.075,.114],[.073,.146],[.066,.198]].map(([r,h])=>v(x+r*Math.cos(a+.59+delta),y+h,z+r*Math.sin(a+.59+delta)))
     mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),10,delta?.0007:.002,5),glint)
    }
  }
  mesh(new T.TorusGeometry(.095,.006,8,36,pi),iron,x,y+.293,z)
  for(let side of [-1,1]){
    pole(iron,[x+side*.095,y+.294,z],[x+side*.095,y+.229,z],.006)
    pole(brass,[x+side*.074,y+.231,z],[x+side*.102,y+.231,z],.013)
    pole(black,[x+side*.101,y+.231,z],[x+side*.108,y+.231,z],.006,.006,6)
  }
 }
 const lights=[]
 const pad=document.createElement('canvas');pad.width=pad.height=128
 const context=pad.getContext('2d'),g=context.createRadialGradient(64,64,5,64,64,64)
 g.addColorStop(0,'#1f1207cd');g.addColorStop(.52,'#150e0788');g.addColorStop(1,'#25120900');context.fillStyle=g;context.fillRect(0,0,128,128)
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(pad),opacity:.82})
 shadow.userData.contact=true
 for(const [x,z,w,d] of [[6,1,6,5.8],[2.74,3,2.1,1.4],[8.63,4,3,2],[-.79,6.045,2.75,1.61],[-7.36,6.68,4,2.54],[-8.37,6.88,3,2.4],[-10,5,3.5,1.6],[-4.39,8.09,4.65,2.32],[5,6,4.6,2.6],[5,6.92,3.3,.98],[5,5.1,3.3,.98],[-3,0,13.5,10],[-15,-8,13.5,10],[2.9,-.76,3,4]]){
 const a=mesh(new T.PlaneGeometry(w,d),shadow,x,.016,z,-pi/2)
 }
 function glow(x,y,z,p=1){
   const l=new T.PointLight(0xffa53d,p,5,1.85);l.position.set(x,y,z);scene.add(l);lights.push([l,p])
 }
 // Fourteen stitched and guyed canvas panels on a raised larch deck.
 const linen=standard(0xe0dbce,{side:T.DoubleSide,map:cotton,emissive:0xffc483,emissiveIntensity:.047}), seam=standard(0x946344,{map:cotton}),snowMat=standard(0xf0f8ff,{side:T.DoubleSide})
 const valance=linen.clone()
 valance.map=painted(512,q=>{
   q.drawImage(cotton.image,0,0)
   // A doubled strip of cloth, fold shadow and two courses of running stitch.
   q.fillStyle='#a9794c51';q.fillRect(0,0,512,16)
   q.fillStyle='#75503677';q.fillRect(0,15,512,1.6)
   q.fillStyle='#fff2d4';q.fillRect(0,13,512,1.5)
   for(let i=0;i<64;i++)for(const y of [5,11]){
     const x=i*8+.6*Math.cos(i),h=y+.45*Math.sin(i*4)
     q.fillStyle='#745136';q.fillRect(x,h,5,1.55)
     q.fillStyle='#fff5d9';q.fillRect(x,h+1.2,4,1)
   }
 })
 const at=(a,r,h)=>[6+r*Math.sin(a),h,1+r*Math.cos(a)]
 function panelGrid(across,runs,point,uvWidth,uvLength,material=linen){
  const pts=[],uv=[],idx=[]
  for(let j=0;j<=runs;j++)for(let i=0;i<=across;i++){
    const u=i/across,t=j/runs
    pts.push(...point(u,t));uv.push(u*uvWidth,material===valance?1-(1-t)*uvLength:t*uvLength)
    if(i*j){const k=j*(across+1)+i;idx.push(k-across-2,k-1,k,k-across-2,k,k-across-1)}
  }
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,material)
 }
 function gore(a,b){
   // The roof, wall and outer valance share every vertex along their seam.
   const angle=u=>a+(b-a)*u
   const rim=u=>at(angle(u),2.36-.058*Math.sin(pi*u),1.22-.061*Math.sin(pi*u))
   panelGrid(16,12,(u,t)=>{
     if(t===1)return rim(u)
     const m=Math.sin(pi*u),s=Math.sin(pi*t)
     return at(angle(u),.003+2.357*t+m*(-.058*t-.106*s+.015*s*Math.sin(7*pi*u+a+t)),
       3.73-2.51*t-m*(.071*s+.061*t+.014*Math.sin(7*pi*u)*s))
   },1,3.44)
   panelGrid(16,8,(u,t)=>{
     if(t===0)return rim(u)
     const m=Math.sin(pi*u),s=Math.sin(pi*t)
     const drape=.017*Math.sin(5*pi*u+1.3*a+.9*t)+.008*Math.sin(9*pi*u-t+a)
     return at(angle(u),2.36+.09*t+m*(-.058+.043*s+drape*(s+.45*t)),1.22-1.084*t-.061*m*(1-t))
   },1,1.1)
   const flap=(u,t)=>{
     if(t===0)return rim(u)
     const m=Math.sin(pi*u)
     return at(angle(u),2.36+.1*t-.058*m+.009*m*t*Math.sin(5*pi*u+a),1.22-.155*t-m*(.061+.027*t))
   }
   panelGrid(16,3,flap,1,.19,valance)
   for(let j=0;j<16;j++)pole(rope,flap(j/16,1),flap((j+1)/16,1),.008,.008,4)
 }
 function boundSeam(a){
   const joint=at(a,2.365,1.224)
   pole(seam,at(a,.003,3.733),joint,.012)
   pole(seam,joint,at(a,2.46,1.066),.0075,.012)
   mesh(new T.SphereGeometry(.012,8,6),seam,...joint)
   mesh(new T.SphereGeometry(.008,8,6),seam,...at(a,2.46,1.066))
 }
 const hide=painted(128,q=>{
   q.drawImage(cotton.image,0,0,128,128)
   for(let i=0;i<12;i++){
     const h=2+10.6*i
     for(const x of [6,120]){
       q.fillStyle='#442813';q.fillRect(x-.6,h,2.9,8)
       q.fillStyle='#fff5d8';q.fillRect(x,h+1,2,6)
     }
   }
 })
 const flax=standard(0xa48b66),eyeLeather=standard(0x996442,{map:hide,bumpMap:hide,bumpScale:.003,side:T.DoubleSide})
 function guy(a){
   const anchor=(r,h,x=0)=>{
     const p=at(a,r,h);p[0]+=x*Math.cos(a);p[2]-=x*Math.sin(a);return p
   }
   // Folded leather gusset, rolled brass eye and lashings at the stake.
   const tab=(r,h,w)=>[anchor(r,h,-w),anchor(r,h,w)]
   const top=tab(2.326,1.269,.065),mid=tab(2.378,1.222,.082),end=tab(2.465,1.097,.037)
   cloth(eyeLeather,[...top,mid[1],mid[0]])
   cloth(eyeLeather,[...mid,end[1],end[0]])
   for(const s of [-1,1])pole(brass,anchor(2.378,1.201,s*.049),anchor(2.399,1.217,s*.049),.007,.009,8)
   mesh(new T.TorusGeometry(.023,.006,5,16),brass,...anchor(2.437,1.144),0,a).rotateX(-.6)
   pole(black,anchor(2.422,1.134),anchor(2.439,1.146),.018,.017,12)
   pole(rope,anchor(2.4,1.16),anchor(2.455,1.151),.013,.012,8)
   const start=v(...anchor(2.452,1.151)),finish=v(...anchor(3.06,.16))
   const axis=finish.clone().sub(start).normalize(),right=v(Math.cos(a),0,-Math.sin(a)),up=right.clone().cross(axis)
   for(const s of [-1,1]){
     const twist=new T.Curve()
     twist.getPoint=(t,p=v())=>{
       const phase=t*tau*12
       return p.lerpVectors(start,finish,t).addScaledVector(right,s*.005*Math.cos(phase)).addScaledVector(up,s*.005*Math.sin(phase))
     }
     mesh(new T.TubeGeometry(twist,84,.0075,4,false),s<0?flax:rope)
   }
   pole(dark,anchor(3,0),anchor(3.1,.26),.037)
   pole(iron,anchor(3.092,.239),anchor(3.1,.262),.039,.041)
   for(let k=0;k<3;k++){
     const t=.555+k*.06
     mesh(new T.TorusGeometry(.038,.008,4,12),rope,...anchor(3+.1*t,.26*t),0,a).rotateX(-Math.atan2(.26,.1))
     const p=start.clone().lerp(finish,.029+.011*k)
     mesh(new T.TorusGeometry(.013,.0045,4,8),flax,...p.toArray()).quaternion.setFromUnitVectors(v(0,0,1),axis)
   }
 }
 // Saw each end to the same polygon used for the mitred perimeter boards.
 {
   const boundary=Array.from({length:20},(_,i)=>{
     const z=(i-9.5)*.252
     return [Math.sqrt(2.56**2-z*z),z]
   })
   for(let i=0;i<19;i++){
     const [a,z]=boundary[i],b=boundary[i+1][0]
     const board=box(wood(),6,.092,1+z+.126,a+b,.18,.246)
     const p=board.geometry.attributes.position
     for(let k=0;k<p.count;k++){
       const x=p.getX(k)
       p.setX(k,x+Math.sign(x)*p.getZ(k)*(b-a)/.252)
     }
     board.geometry.computeVertexNormals()
   }
   const preserve=paintSeed
   const outline=[...boundary,...boundary.map(([x,z])=>[-x,z]).reverse()]
   for(let i=0;i<outline.length;i++){
     const [x,z]=outline[i],[X,Z]=outline[(i+1)%outline.length],len=Math.hypot(X-x,Z-z)
     const rim=box(woods[i%3===0?1:0],6,.092,1,len,.176,.068,0,0,0,.005)
     const p=rim.geometry.attributes.position
     for(let k=0;k<p.count;k++){
       const t=.5+p.getX(k)/len,r=1+(.033-p.getZ(k))/2.56
       p.setXYZ(k,r*(x+t*(X-x)),p.getY(k),r*(z+t*(Z-z)))
     }
     rim.geometry.computeVertexNormals()
   }
   paintSeed=preserve
 }
 cyl(dark,6,1.965,1,.056,3.65);cyl(brass,6,3.78,1,.105,.155,.07)
 for(let i=1;i<15;i++){
  const a=i*tau/16,b=(i+1)*tau/16
  gore(a,b)
  boundSeam(a);pole(dark,at(a,2.29,1.19),at(a,2.332,.155),.028)
  if(i%2===1)guy(a)
  const [x,,z]=at((a+b)/2,2.30,0)
  block(x-.36,z-.36,x+.36,z+.36)
 }
 pole(dark,at(-pi/8,2.29,1.19),at(-pi/8,2.332,.155),.028)
 boundSeam(-pi/8)
 const [peak,left,top]=canopy(-1)
 cloth(linen,[left,peak,top],[-.91,0,0,1.13,0,3.7])
 cloth(linen,canopy(1),[0,1.13,.91,0,0,3.7])
 // A mortised head block carries the ridge. Feet sit in brass deck sockets.
 const beforeFrame=paintSeed
 box(dark,...yoke,0,0,0,.012)
 cyl(dark,6,2.332,3.158,.019,.209,.042)
 cyl(brass,6,2.255,3.158,.044,.04)
 for(const s of [-1,1]){
   const [head,foot]=doorLeg(s)
   pole(dark,head,foot,legRadius)
   cyl(brass,foot[0],.202,foot[2],.061,.048,.069,20)
   const fold=(u,t)=>doorFold(s,u,t)
   panelGrid(24,16,(u,t)=>fold(s<0?1-u:u,t),.57,2.39)
   for(let i=0;i<22;i++)pole(seam,fold(i/22,1),fold((i+1)/22,1),.009)
   for(let j=0;j<10;j++)pole(rope,fold(0,j/10),fold(0,(j+1)/10),.009)
   for(let j=0;j<3;j++)mesh(new T.TorusGeometry(.118,.014,8,32),seam,6+s*(.544-.01*j),1.227+j*.024,3.375,pi/2,-s*.37,0)
   const sideFace=sideCloth(s)
   const mapping=[[0,2.21],[.95,1.08],[.95,0],[.89,0]]
   if(s>0)mapping.reverse()
   cloth(linen,sideFace,mapping.flat())
   const tail=t=>[6+s*(.552-.054*Math.sin(pi*t)+.027*t),1.24-.187*t,3.485+.018*Math.sin(6*t)]
   for(let j=0;j<7;j++)pole(seam,tail(j/7),tail((j+1)/7),.011)
   const [tx,ty,tz]=tail(1)
   mesh(new T.TorusGeometry(.017,.008,6,12),seam,tx,ty,tz,.21,.18)
   for(let k=-2;k<=2;k++)pole(rope,[tx,ty-.01,tz],[tx+k*.009,ty-.057-.012*Math.sin(8*k+s),tz+.012*Math.cos(k)],.004)
 }
 paintSeed=beforeFrame
 pole(rope,[6,3.74,1],[6,2.365,3.34],.028);block(5.94,.94,6.06,1.06)
 box(dark,7.24,.29,1,1,.22,2.2);box(paper,7.24,.461,1,.906,.163,2.09,0,0,0,.083)
 // Wool coverlet draped over the long sides, tucked under a folded hem.
 {
  const weave=document.createElement('canvas');weave.width=512;weave.height=768
  const q=weave.getContext('2d')
  q.fillStyle='#973b22';q.fillRect(0,0,512,768)
  for(let j=0;j<768;j+=48){
    q.fillStyle=j%96?'#5b251c3e':'#ffd09333'
    q.fillRect(0,j,512,11);q.fillRect(j,0,9,768)
  }
  for(let j=0;j<768;j+=2){q.fillStyle='#ffdeaf20';q.fillRect(0,j,512,1);q.fillStyle='#3f1c162e';q.fillRect(j,0,1,768)}
  for(let j of [642,652,660,689,699,748,18,37]){q.fillStyle='#efd099';q.fillRect(0,j,512,j===689?7:3)}
  const preserve=paintSeed
  // Alternating twill direction with stray nap across the coloured threads.
  for(let i=0;i<24000;i++){
    const x=noise()*512,y=noise()*768,h=1.6+noise()**2*8
    q.beginPath();q.moveTo(x,y)
    q.lineTo(x+h*(Math.floor(x/17)%2?.52:-.52),y+h)
    q.strokeStyle=i%3?'#3f170f35':'#fee2af6b';q.lineWidth=.45+noise()*.95;q.stroke()
  }
  for(let s of [0,1]){
    q.fillStyle='#501b1670';q.fillRect(s*504,0,8,768);q.fillRect(0,s*758,512,10)
    q.strokeStyle='#f4cc8b';q.lineWidth=1.65
    q.beginPath()
    for(let k=2;k<768;k+=7){
      const t=k+noise()
      q.moveTo(s*503+3,t);q.lineTo(s*503+6,t+4)
      if(k<512){q.moveTo(t,4+s*757);q.lineTo(t+4,7+s*757)}
    }
    q.stroke()
  }
  paintSeed=preserve
  const tx=new T.CanvasTexture(weave);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  const quilt=standard(0xfff3de,{map:tx,side:T.DoubleSide,bumpMap:tx,bumpScale:.006})
  const geo=new T.PlaneGeometry(1,1,66,82),pts=geo.attributes.position
  for(let i=0;i<pts.count;i++){
    let u=pts.getX(i)*2,t=.5-pts.getY(i)
    const mid=Math.abs(u),edge=T.MathUtils.smoothstep(mid,.713,1)
    let x=.674*u-Math.sign(u)*.122*edge
    let y=.643-.206*edge+.013*Math.sin(22*u+8*t+1.7*Math.sin(9*t+5*u))+.008*Math.sin(8*u+21*t)+.008*Math.cos(31*u-5*t)
    y+=.017*Math.sin(t*15-5*u+Math.sin(u*12))+.021*Math.sin(t*8+3*u)*(1-edge)+.064*Math.exp(-((t-.091)**2)*340)
    y-=.045*T.MathUtils.smoothstep(t,.951,1)
    pts.setXYZ(i,x+.013*Math.sin(44*t+5*u)*edge,y,.581+1.535*t+.031*Math.sin(4*u+t))
  }
  geo.computeVertexNormals();mesh(geo,quilt,7.24,0,0)
  box(standard(0x883421,{map:cotton}),7.24,.538,1.303,.874,.024,1.391,0,0,0,.041)
 }
 // The two pillow panels meet at a pinched welt. The underside flattens on
 // the mattress, and the upper layer has a shallow hollow and corner folds.
 {
   const ticking=standard(0xffebc7,{map:cotton,bumpMap:cotton,bumpScale:.004})
   const shape=(u,w,side)=>{
     const fill=Math.sqrt(Math.max(0,(1-u**4)*(1-w**4)))
     const rim=.012*Math.sin(4*u+3*w)+.007*Math.cos(6*w-2*u)
     const dent=.041*Math.exp(-5*(u-.12)**2-4*(w+.09)**2)
     const crease=.013*(u*w)**2*Math.cos(21*u-12*w)
     const y=side>0?rim+fill*(.097-dent+crease):Math.max(-.1,rim-.106*fill)
     return [.365*u*(1-.049*w*w)+.004*Math.sin(6*w),y,.225*w*(1-.055*u*u)+.006*Math.sin(7*u)]
   }
   for(const side of [-1,1]){
     const panel=new T.PlaneGeometry(2,2,36,24),p=panel.attributes.position
     for(let i=0;i<p.count;i++)p.setXYZ(i,...shape(p.getX(i),-side*p.getY(i),side))
     panel.computeVertexNormals();mesh(panel,ticking,7.24,.64,.22,0,-.12)
   }
   const edge=[]
   for(let s of [-1,1]){
     for(let i=0;i<18;i++)edge.push(v(...shape(s*(1-i/9),s,1)))
     for(let i=0;i<12;i++)edge.push(v(...shape(-s,s*(1-i/6),1)))
   }
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),120,.004,5,true),rope,7.24,.64,.22,0,-.12)
 }
 block(6.8,0,7.66,1.95)
 box(standard(0xac583b,{map:cotton}),6,.189,2,1.29,.016,2.15)
 for(let i=0;i<10;i++)box(rope,6,.2,1.1+.19*i,1.28,.005,.028)
 for(let i=0;i<3;i++)box(wood(),4.69,.265+.158*i,1.26,.92,.153,.71)
 lantern(4.8,.66,1.26);lantern(6.97,.185,2.66);glow(5.8,1.36,2,2.94);glow(6.97,.36,2.66,.258);glow(4.8,.88,1.26,.35)
 block(4.23,.95,5.06,1.55)
 spot('rest',6.28,1.1,3.27,'Canvas shelter','Rest by candlelight')
 spot('snow',7.67,1.86,2.32,'Tent roof','Brush the canvas')
 function stacked(x,z,len,n){
   for(let row=0;row<n;row++)for(let i=0;i<n-row;i++){
    let dx=x+(i-(n-row-1)/2)*.205,h=.107+row*.178,front=z+len/2+rand()*.139
    const broad=.099+.008*Math.sin(i*7.43+row*2.1)
    pole(woods[(i+row)%2?5:3],[dx,h,z-len/2],[dx,h,front],broad,broad+.002,10+i%4);
    for(let band=0;band<3;band++){
      const o=band*2.4+row
      pole(woods[5],[dx+.102*Math.cos(o),h+.102*Math.sin(o),front],[dx+.104*Math.cos(o+.05),h+.104*Math.sin(o+.05),front-len*.85],.004,.006,4)
    }
    const center=dx+.005*Math.cos(row+i*3.2)
    const disc=pole(woods[1+Math.floor(rand()*3)],[center,h,front],[center,h,front+.009],broad*(.73+rand()*.136),broad*.88,9+(i*5+row)%7)
    disc.scale.x=.97+.076*Math.sin(2.7*row+i*2)
    const a=rand()*tau,crack=(angle,f,l)=>pole(pitchShadow,[center+f*Math.cos(angle),h+f*Math.sin(angle),front+.0094],[center+l*Math.cos(angle+.08),h+l*Math.sin(angle+.08),front+.0094],.0025,.00066,4)
    crack(a,broad*.78,broad*(.27+.19*Math.cos(a*2)))
    if((row+i)%3)crack(a+1.8,broad*.74,broad*.49)
   }block(x-n*.101,z-len/2,x+n*.101,z+len/2)
 }
 stacked(2.49,-1.63,1.52,8);stacked(2.91,-.18,.98,6);spot('fire',2.8,.79,.28,'Larch woodpile','Lay a fire')
 // Cast-iron camp range, moka pot, enamel pot and mugs.
 const cast=cookware(standard,'iron'),hob=cookware(standard,'hob')
 const glaze=cookware(standard,'enamel'),lid=cookware(standard,'lid')
 const alloy=cookware(standard,'moka')
 function cup(x,y,z,m){cyl(m,x,y+.06,z,.065,.12,.05);cyl(black,x,y+.123,z,.056,.003);mesh(new T.TorusGeometry(.043,.009,6,16),m,x+.068,y+.073,z)}
 function moka(x,y,z){
   cyl(alloy,x,y+.078,z,.066,.156,.112,8);cyl(black,x,y+.16,z,.074,.023)
   cyl(alloy,x,y+.253,z,.121,.157,.07,8);cyl(alloy,x,y+.345,z,.024,.036,.127,8);cyl(iron,x,y+.384,z,.031,.042)
   pole(iron,[x+.1,y+.3,z],[x+.19,y+.313,z],.02);pole(iron,[x+.19,y+.313,z],[x+.15,y+.185,z],.022);pole(alloy,[x-.097,y+.29,z],[x-.15,y+.34,z],.025,.04)
 }
 batch()
 for(const a of [-1,1])for(const b of [-1,1])cyl(cast,2.74+a*.43,.137,3+b*.267,.043,.27)
 box(cast,2.74,.546,3,1.03,.59,.695)
 const plate=box(hob,2.74,.862,3,1.12,.06,.756).geometry.attributes
 // Reserve the contact rings for the cooking face. Wrap the lip with the
 // outermost strip of rubbed iron from that same map.
 for(let i=0;i<plate.uv.count;i++){
   if(plate.normal.getY(i)<.7)plate.uv.setY(i,.09*plate.uv.getY(i))
 }
 const stoveBody=batch()
 box(brass,2.72,.56,3.36,.658,.37,.038);box(black,2.72,.56,3.383,.612,.324,.03)
 box(wax,2.72,.55,3.405,.513,.204,.012)
 for(let j=0;j<9;j++)box(cast,2.49+j*.058,.56,3.419,.022,.243,.026)
 const door=batch()
 cyl(cast,2.322,1.72,2.74,.079,1.77);cyl(cast,2.322,2.608,2.74,.11,.05)
 batch()
 moka(2.53,.892,3.1)
 cyl(glaze,2.981,1.01,3,.196,.24,.158);cyl(lid,2.981,1.138,3,.188,.022,.207);cyl(dark,2.981,1.179,3,.049,.063)
 for(const s of [-1,1])box(black,2.981+.224*s,1.07,3,.105,.048,.079)
 const range=batch(),espresso=espressoCup(standard)
 range.name='Range utensils'
 espresso.cup.position.set(2.313,.892,3.211)
 range.add(espresso.cup)
 props.espressoBody=espresso.body
 block(2.18,2.62,3.28,3.36)
 spot('coffee',2.51,1.26,3.21,'Stovetop espresso','Fill the moka pot');spot('cook',3.05,.97,3.24,'Enamel pot','Cook a meal')
 // Rechargeable inspection lamp, clamped to the work table.
 const led=standard(0xfff0cb,{emissive:0xfff2bb,emissiveIntensity:0})
 const reading=new T.PointLight(0xffecc5,1.04,2.28,1.8)
 reading.position.set(5.31,1.24,5.887)
 scene.add(reading);props.reading=reading
 box(enamel,5.59,.895,5.534,.109,.049,.118)
 box(iron,5.59,.832,5.485,.075,.132,.024)
 box(iron,5.59,.769,5.516,.075,.018,.084)
 cyl(brass,5.59,.766,5.54,.01,.054)
 pole(iron,[5.56,.742,5.54],[5.62,.742,5.54],.005)
 cyl(brass,5.59,.921,5.534,.027,.009)
 pole(burnished,[5.59,.895,5.534],[5.54,1.345,5.54],.014,.014,28)
 for(const h of [.935,.951,1.269,1.277]){
  const x=5.59-.05*(h-.895)/.45
  pole(stoveBlack,[x,h,5.539],[x-.0006,h+.005,5.539],.017,.017,20)
 }
 pole(burnished,[5.54,1.345,5.54],[5.31,1.423,5.887],.017,.017,28)
 pole(brass,[5.54,1.36,5.54],[5.31,1.438,5.887],.003,.003,12)
 // A braided lead loops beneath the arm, with pivots pinned across it.
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
  v(5.56,.912,5.534),v(5.517,1.168,5.538),v(5.54,1.332,5.54),
  v(5.428,1.317,5.70),v(5.312,1.419,5.887)
 ]),28,.004,6),black)
 for(const [x,y,z] of [[5.54,1.345,5.54],[5.31,1.423,5.887]]){
   const cross=t=>[x+.834*t,y,z+.552*t]
   pole(stoveBlack,cross(-.026),cross(.026),.032,.032,32)
   const ball=mesh(new T.SphereGeometry(.034,24,16),stoveBlack,x,y,z)
   ball.scale.y=1.04
   for(const offset of [-.018,.018]){
     const ring=mesh(new T.TorusGeometry(.032,.0035,8,36),burnished,...cross(offset))
     ring.quaternion.setFromUnitVectors(v(0,0,1),v(.834,0,.552).normalize())
   }
   for(let i=-3;i<=3;i++){
     const t=i*.43,dy=.032*Math.cos(t),d=.032*Math.sin(t)
     const tooth=u=>[x+.834*u-.552*d,y+dy,z+.552*u+.834*d]
     pole(pewter,tooth(-.009),tooth(.009),.0012,.0012,6)
   }
   for(const s of [-1,1]){
     pole(brass,cross(s*.025),cross(s*.03),.024,.022,18)
     pole(black,cross(s*.03),cross(s*.036),.011,.011,6)
     pole(pewter,cross(s*.036),cross(s*.038),.006,.006,18)
     const [a,b,c]=cross(s*.0385)
     pole(black,[a-.002,b-.004,c+.003],[a+.002,b+.004,c-.003],.0013)
   }
 }
 // Spun green enamel with a curled lip, brushed highlights and small
 // chips where the ribs meet the rolled edge. One batch for the painted skin.
 const shell=new T.LatheGeometry([
   [.108,0],[.117,.001],[.12,.005],[.119,.01],[.114,.014],[.112,.022],
   [.105,.025],[.092,.036],[.075,.058],[.063,.073],[.049,.079],[.034,.08]
 ].map(([r,y])=>new T.Vector2(r,y)),80)
 const points=shell.attributes.position,shades=[]
 for(let i=0;i<points.count;i++){
   const x=points.getX(i),z=points.getZ(i),h=points.getY(i),a=Math.atan2(x,z)
   const flute=(.5+.5*Math.cos(10*a))**3
   const crease=h>.021&&h<.073?flute*.043:0
   points.setXYZ(i,x*(1+crease),h,z*(1+crease))
   const rub=.5+.5*Math.sin(33*a+451*h)*Math.sin(7*a+165*h)
   const tint=new T.Color(h<.015&&rub>.866?0xd9b47d:0x468781)
   const streak=Math.max(0,Math.cos(3*a+.26))**42
   tint.lerp(new T.Color(0xa4d7c1),streak*(h>.01?.27:.51))
   tint.multiplyScalar((.55+2.7*h+.3*rub+.45*flute)*(1+.31*Math.cos(a*3-1)))
   shades.push(tint.r,tint.g,tint.b)
 }
 shell.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 shell.computeVertexNormals()
 mesh(shell,standard(0xffffff,{vertexColors:true,roughness:.27,metalness:.18}),5.31,1.327,5.887)
 for(const [r,y,t] of [[.117,1.33,.004],[.112,1.347,.002],[.05,1.405,.003]]){
   mesh(new T.TorusGeometry(r,t,6,48),brass,5.31,y,5.887,pi/2)
 }
 cyl(brass,5.31,1.409,5.887,.039,.012,.045,32)
 cyl(iron,5.31,1.328,5.887,.112,.007,.109,40)
 cyl(led,5.31,1.323,5.887,.104,.014,.098,40)
 // Picnic table and sketchbook
 function table(x,z,w,d,h){
   for(let j=0;j<5;j++){
    const l=z+(j-2)*d/5
    board(wood(),x,h-.048,l,w,.096,d/5-.009,x+j,true)
    // Countersunk pegging into the two cross bearers.
    for(const side of [-1,1]){
     const u=x+side*w*.371
     for(const t of [-1,1]){
      const a=l+t*d*.051+.004*Math.sin(x+26*j+side)
      cyl(pitchShadow,u,h-.0017,a,.0104,.0037,.011,12)
      cyl(iron,u,h-.0007,a,.0076,.0022,.008,8)
      box(black,u,h+.00041,a,.011,.00027,.0016,0,1.64*(j+t+side)*x,0,0)
     }
    }
   }
   for(const i of [-1,1]){
    box(dark,x+i*w*.371,h-.16,z,.122,.129,d*.89)
    box(woods[5],x+i*w*.371,.28,z,.122,.114,d*.789)
    for(let side of [-1,1]){
      const xa=x+i*w*.371
      pole(brass,[xa,.28,z+side*d*.306],[xa,.28,z+side*d*.398],.017,.017,8)
      pole(woods[3],[xa-i*.066,.316,z+side*.052],[xa-i*.361,h-.112,z+side*d*.269],.033,.045,7)
    }
    for(const j of [-1,1])box(woods[1],x+i*w*.371,(h-.08)/2,z+j*d*.29,.122,h-.06,.117,.17*j)
   }
   box(dark,x,.28,z,w*.78,.12,.09);if(x>0)block(x-w/2,z-d/2,x+w/2,z+d/2)
 }
 table(5,6,2.46,.98,.883)
 for(let s of [-1,1]){
  box(wood(),5,.432,6+s*.927,2.46,.092,.371)
  for(let a of [-1,1])box(dark,5+a*.94,.21,6+s*.927,.134,.42,.266)
  block(3.86,5.87+s*.927,6.14,6.13+s*.927)
 }
 batch()
 const edgeOfPage=standard(0xcbb58e)
 for(const i of [-1,1]){
  box(dark,5+i*.148,.897,6.13,.307,.03,.42,0,0,i*.05)
  box(paper,5+i*.142,.924,6.13,.28,.022,.4,0,0,i*.05)
  for(let j=0;j<12;j++)rand()
  for(let j=0;j<5;j++){
   box(j%2?edgeOfPage:paper,5+i*.142,.919+j*.003,6.13,.281+.001*Math.cos(j),.0012,.401+.002*Math.sin(j),0,0,i*.05,.0004)
  }
  const page=document.createElement('canvas');page.width=488;page.height=680
  const ink=page.getContext('2d');ink.fillStyle='#fcf0d4';ink.fillRect(0,0,488,680)
  const wash=ink.createLinearGradient(0,0,0,680)
  wash.addColorStop(0,'#be883722');wash.addColorStop(.45,'#ffd89f0a');wash.addColorStop(1,'#aa71202b')
  ink.fillStyle=wash;ink.fillRect(0,0,488,680)
  for(let j=0;j<600;j++){
    ink.fillStyle=j%3?'#60351012':'#fffef359'
    ink.fillRect((j*73.9)%488,(j*j*.733)%680,1.5,1)
  }
  ink.fillStyle='#994128';ink.fillRect(43,95,398,2)
  ink.font='italic 19px Georgia';ink.fillText(i<0?'14':'15',234,655)
  ink.fillStyle='#382b1f';ink.font='italic 47px Georgia';ink.fillText(i<0?'Valle Maira':'Casa del Sole',43,77)
  ink.font='italic 30px Georgia'
  const lines=i<0?['La pietra tiene il sole','anche dopo il tramonto.','','Lungo il sentiero,','le prime castagne.','','Una tazza di caffè','prima di salire al tetto.']:['Le misure del tetto','Rovere  ·  4,2 m','Larice  ·  6 travi']
  lines.forEach((line,n)=>{ink.save();ink.translate(48+Math.sin(n*7)*4,149+49*n);ink.rotate(.011*Math.cos(n*5));ink.fillText(line,0,0);ink.restore()})
  ink.strokeStyle='#6a4b35';ink.lineWidth=3
  function line(x,y,u,v){ink.beginPath();ink.moveTo(x,y);ink.lineTo(u,v);ink.stroke()}
  if(i>0){
   for(let k=0;k<6;k++){line(68+k*32,459-k*14,151+k*32,348-k*14);line(151+k*32,348-k*14,244+k*32,473-k*14)}
   for(const [x,y] of [[68,459],[151,348],[244,473]])line(x,y,x+168,y-74)
   for(const [x,y] of [[68,459],[244,473],[404,403]])line(x,y,x,y+138)
   line(68,597,244,611);line(244,611,404,541);line(244,504,404,434)
  }else{
   for(const [j,col] of ['#b38954','#7e7157','#51482d'].entries()){
    ink.beginPath()
    for(let x=48;x<443;x++){
     const h=x*.021+j*1.4
     const y=554+j*25+19*Math.sin(h)+12*Math.sin(2.8*h)+3*Math.sin(13*h)+1.3*Math.cos(65*h)
     ink.lineTo(x,y)
    }
    ink.strokeStyle=col;ink.lineWidth=2.3;ink.stroke()
   }
  }
  const tx=new T.CanvasTexture(page);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  const leaf=mesh(leafGeometry(.276,.39,i),standard(0xfffff6,{map:tx,vertexColors:true}),5+i*.142,.936,6.13)
  for(let n=1;n<=4;n++){
    const g=leafGeometry(.276+n*.00083,.39+n*.002,i)
    const a=g.attributes.position
    for(let j=0;j<a.count;j++)a.setZ(j,a.getZ(j)*(1-.21*n))
    g.computeVertexNormals()
    g.deleteAttribute('color') // Same untextured batch as the fore-edge strips.
    mesh(g,n%2?paper:edgeOfPage,5+i*.142,.936-n*.0008,6.13).rotation.set(-pi/2,0,i*.05,'ZXY')
  }
  leaf.rotation.order='ZXY';leaf.rotation.set(-pi/2,0,i*.05)

 }
 box(red,5.014,.92,6.326,.014,.0016,.132,-.052,-.12,0,.0005)
 // Close shadows stay under the pencil and travel with the notebook batch.
 const graphite=mesh(new T.PlaneGeometry(.033,.322),shadow,5.424,.886,6.161)
 graphite.rotation.set(-pi/2,.313,0,'YXZ')
 mesh(new T.PlaneGeometry(.73,.538),shadow,5,.887,6.13,-pi/2)
 pole(red,[5.39,.897,6.06],[5.46,.897,6.276],.009,.009,6)
 pole(woods[4],[5.39,.897,6.06],[5.383,.897,6.038],.002,.009,6)
 pole(black,[5.383,.897,6.038],[5.3815,.897,6.033],.0006,.002,6)
 pole(brass,[5.455,.897,6.261],[5.46,.897,6.276],.0094,.0094,8)
 batch().name='Old notebook'
 mesh(new T.PlaneGeometry(.361,.361),shadow,5.9,.886,5.73,-pi/2)
 cup(4.2,.883,6.276,enamel);lantern(5.9,.883,5.73);glow(5.9,1.042,5.73,.25)
 box(oak,4.064,.946,5.736,.315,.088,.276);cyl(iron,4.064,1.034,5.736,.127,.105)
 cyl(pewter,4.064,1.093,5.736,.101,.013);pole(black,[4.064,1.11,5.736],[4.008,1.11,5.8],.009)
 spot('sketch',5.12,1.02,6.26,'Sketchbook','Draw a plan');spot('weather',4.064,1.071,5.71,'Brass barometer','Read the forecast')


 batch();table(-4,7.43,2.9,.86,.82)
 {
  pole(standard(0xb27d45,{map:grain,bumpMap:grain,bumpScale:.009}),[-5.35,1,7.316],[-2.62,1,7.316],.155,.19,20)
  for(let j=0;j<80;j++){let a=rand()*tau,u=rand(),l=Math.min(u+.1+rand()*.68,1)
   let pt=t=>[-5.35+2.73*t,1+Math.cos(a)*(.189-t*.035),7.316+Math.sin(a)*(.189-t*.035)]
   pole(j%2?dark:woods[4],pt(u),pt(l),.003+rand()*.004,.001,4)
  }
  for(let x of [-4.97,-3.07])for(let z of [7.12,7.498])box(dark,x,.874,z,.181,.112,.079)
 }
 for(let i=0;i<3;i++){
  let x=-4.38+i*.225
  const heel=x+.02*i
  pole(iron,[x,.845,7.48],[heel,.845,7.609],.012)
  const width=[.067,.027,.045][i]
  box(pewter,x,.842,7.477,width,.018,.089,0,.02*i,0,.003)
  box(iron,x,.842,7.506,width*.95,.023,.035,0,.029*i,0,.004)
  pole(woods[i],[heel,.849,7.602],[heel,.849,7.791-.029*i],.031,.023)
  for(let p of [.608,.735-i*.021])pole(brass,[heel,.849,7+p],[heel,.849,7+p+.015],.031)
 }
 box(woods[1],-3.36,.887,7.644,.531,.044,.054,0,.11);box(dark,-3.58,.905,7.673,.129,.16,.285,0,.11)
 const horses=batch(),bench={x:-4.39,z:8.09,angle:-.34}
 for(const m of horses.children)m.geometry.translate(4,0,-7.43)
 horses.position.set(bench.x,0,bench.z);horses.rotation.y=bench.angle
 block(-1.45,-.43,1.45,.43,bench)
 spot('bench',-4.47,1.194,8.28,'Carpenter’s bench','Choose a project')
 for(let [x,z] of [[-7.16,6.63],[-8.31,7.06],[-8.12,6.02]]){
   for(let i=0;i<4;i++) box(wood(),x,.092,z+(i-1.5)*.219,1.05,.159,.192)
   for(let i=0,h=.177;i<(x<-7.5?13:19);i++){
    const pts=[]
    for(let j=0;j<12;j++){
      const a=(j+.55)*pi/6,dx=Math.cos(a),dz=Math.sin(a)
      pts.push(new T.Vector2(Math.sign(dx)*Math.abs(dx)**.52*(.422+rand()*.087),Math.sign(dz)*Math.abs(dz)**.56*(.327+rand()*.079)))
    }
    const thick=.023+rand()*.013
    const obj=mesh(new T.ExtrudeGeometry(new T.Shape(pts),{depth:thick,bevelSize:.007,bevelThickness:.005,bevelSegments:1}),slate[Math.floor(rand()*5)],x+rand()*.047,h,z+rand()*.058,-pi/2,0,.12*rand()-.06)
     const {uv,position,normal}=obj.geometry.attributes
     for(let k=0;k<uv.count;k++){
       const u=position.getX(k),v=position.getY(k),h=position.getZ(k)
       const chip=.009*Math.sin(24*u+7*i+v*11)*Math.cos(v*39-i*.62)
       position.setZ(k,h+chip*.33)
       if(Math.abs(normal.getZ(k))>.6)uv.setXY(k,u*.75+i*.374,v*.75+i*.593)
       else uv.setXY(k,(u+v)*.86+i*.714,h*2.71+.113*i)
     }
     obj.geometry.computeVertexNormals()
    h+=thick+.009
    if(i===(x<-7.5?12:18))for(let ds of [-.26,.26]){
      pole(dark,[x+ds,h+.009,z-.414],[x+ds,h+.009,z+.446],.013)
      for(let edge of [-.414,.446])pole(dark,[x+ds,h+.009,z+edge],[x+ds,.083,z+edge],.012)
    }
   }
   block(x-.5,z-.38,x+.53,z+.42)
 }
 spot('slabs',-7.2,.95,6.82,'Schist pallets','Sort roof stones')
 const bx=-1.24;batch()
 // Give the zinc and schist separate surface grain without advancing the yard's random stream.
 function barrowMap(metal){
   let n=metal?421:92
   const noise=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
   const c=document.createElement('canvas');c.width=512;c.height=metal?192:256
   const q=c.getContext('2d')
   q.fillStyle=metal?'#a09f94':'#e3dbce';q.fillRect(0,0,c.width,c.height)
   for(let i=0;i<6500;i++){
     const x=noise()*512,y=noise()*c.height,r=.4+noise()**6*(metal?8:15)
     q.fillStyle=noise()<.5?'#fff9d938':'#38291b29'
     q.beginPath();q.ellipse(x,y,r,r*(.15+noise()*.67),noise()*.54-.39,0,tau);q.fill()
   }
   if(metal)for(let i=0;i<470;i++){
     const x=noise()*512,y=noise()*192,d=noise()**3*21,w=1+noise()**3*19
     const u=i%3?x:(i%2?d:512-d),t=i%3?(i%2?d:192-d):y
     q.fillStyle='#77402399';q.fillRect(u,t,w,1+noise()*3)
     q.fillStyle=i%4?'#4e3828b0':'#fef5dfe8';q.fillRect(u+1,t+.7,w*.69,1.4)
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const zinc=barrowMap(true),schist=barrowMap(false)
 const tin=standard(0xffffff,{map:zinc,metalness:.32,roughness:.61,bumpMap:zinc,bumpScale:.003})
 const tones=[0x958d80,0x858886,0xb8a897,0x767e80,0xbeb5a5].map(c=>new T.Color(c))
 // Moving stones are rebuilt without vertex colours. Supply the same mineral tint for those meshes.
 class Schist extends T.MeshStandardMaterial {
   copy(source){
     super.copy(source)
     this.defaultAttributeValues=source.defaultAttributeValues
     return this
   }
 }
 const gravel=slate.map(({color},i)=>{
   const m=new Schist({color,map:schist,bumpMap:schist,bumpScale:.002,vertexColors:true})
   m.defaultAttributeValues={color:['r','g','b'].map(k=>tones[i][k]/color[k])}
   return m
 })
 mesh(new T.TorusGeometry(.184,.049,12,40),black,bx,.233,4.79,0,pi/2);pole(red,[bx-.053,.233,4.79],[bx+.053,.233,4.79],.162,.162,32)
 for(let s of [-1,1]){
   mesh(new T.TorusGeometry(.145,.008,6,32),red,bx+s*.052,.233,4.79,0,pi/2)
   pole(iron,[bx+.052*s,.233,4.79],[bx+.113*s,.233,4.79],.037,.049,16)
   pole(pewter,[bx+.11*s,.233,4.79],[bx+.127*s,.233,4.79],.024,.026,6)
   pole(dark,[bx+s*.086,.22,4.79],[bx+s*.34,.738,6.469],.036)
   pole(iron,[bx+s*.226,.498,5.63],[bx+s*.242,.008,5.74],.022)
   box(iron,bx+s*.242,.011,5.74,.068,.022,.114)
   pole(iron,[bx+s*.239,.078,5.725],[bx+s*.175,.415,5.427],.012)
   box(tin,bx+s*.323,.694,5.32,.038,.37,1.086,0,0,-s*.338)
   box(tin,bx,.7,5.32+s*.493,.69,.385,.042,s*.44)
   for(const z of [4.997,5.643]){
     box(iron,bx+s*.344,.69,z,.013,.339,.045,0,0,-s*.338,.004)
     for(const h of [-.123,.112]){
       const x=bx+s*(.344+h*Math.tan(.338))
       pole(pewter,[x,.69+h,z],[x+.014*s,.69+h,z],.012,.015,8)
     }
   }
 }
 box(tin,bx,.551,5.32,.561,.092,.912)
 // The tipping animation identifies stones by material colour and reads 108 vertices per stone.
 function stoneChip(i,r,x,y,z,rx,ry){
   const geo=new T.DodecahedronGeometry(1),p=geo.attributes.position,colors=[]
   const [red,green,blue]=gravel[i%5].defaultAttributeValues.color
   for(let k=0;k<p.count;k++){
     const u=p.getX(k),w=p.getY(k),t=p.getZ(k)
     const d=r*(.94+.18*Math.sin(7*u+2*w-3*t+i))
     p.setXYZ(k,u*d,(w+.2*u)*d*(.62+.2*Math.cos(i)),t*d*(.97+.18*Math.sin(i)))
     const light=.83+.17*w+.12*Math.sin(i+5*t)
     colors.push(light*red,light*green,light*blue)
   }
   geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   return mesh(geo,gravel[i%5],x,y,z,rx,ry)
 }
 for(let i=0;i<90;i++){
   const r=.041+rand()*.066,x=rand()*.493-.246,t=rand(),z=rand()*.781-.38
   const mound=Math.max(0,1-(x/.25)**2-(z/.41)**2)
   stoneChip(i,r,bx+x,.639+t*.132+mound*.095,5.32+z,rand(),rand()*tau)
 }
 for(let sg of [-1,1]){
   pole(pewter,[bx-.391,.864,5.32+sg*.561],[bx+.391,.864,5.32+sg*.561],.018)
   pole(pewter,[bx+sg*.381,.864,4.766],[bx+sg*.381,.864,5.874],.018)
   for(let i=0;i<8;i++){
     const z=4.829+i*.133+.034*Math.cos(i*14+sg)
     pole(i%3?tin:iron,[bx+sg*.381,.864,z],[bx+sg*.381,.864,z+.018+.022*Math.sin(i)**2],.019,.019,10)
   }
 }
 const cart=batch();cart.rotation.y=-1.03
 const shift=v(bx,0,5.41).applyAxisAngle(v(0,1,0),-1.03);cart.position.copy(v(-.79,0,6.045).sub(shift))
 block(-1.72,5.58,.12,6.51);spot('barrow',-.79,.94,6.045,'Wheelbarrow','Bring gravel up')
 // Support stacked reclaimed boards on two bearers.
 for(const x of [-12.28,-10.61])box(dark,x,.076,3.97,.17,.152,1.053)
 for(let i=0;i<4;i++)for(let j=0;j<6;j++){
   const m=wood(),x=-11.52+rand()*.2,y=.196+.088*j,z=3.665+.21*i,len=2.55+rand()*.37
   board(m,x,y,z,len,.088,.184,i*46+j*13)
   // Light can pass between rows but the contact seam is recessed into shade.
   if(j===5&&i<3)box(pitchShadow,x,y-.038,z+.105,len-.14,.012,.048,0,0,0,.002)
   // Hairline splits continue from the end face into the exposed top grain.
   if(j===5||noise()<.53){
     const s=noise()<.5?-1:1,u=x+s*len*.5,v=z+(noise()-.5)*.124
     const rim=[u,y+.0315,v],start=[u-s*.012,y+.0435,v]
     pole(woods[5],[u,y+.005,v+.008],rim,.003,.0006,4)
     if(j===5){
       const corner=[u-s*.0035,y+.04,v]
       pole(woods[5],rim,corner,.003,.003,4)
       pole(woods[5],corner,start,.003,.003,4)
       const split=[u-s*(.061+.108*noise()),y+.0435,v+.004]
       pole(woods[5],start,split,.0016,.003,4)
       pole(woods[5],split,[split[0]-s*.068,y+.0435,v+.001],.0003,.0016,4)
     }
   }
 }
 block(-12.85,3.55,-10.01,4.41)
 // Braced scaffold under the open course on Casa del Sole.
 batch()
 const darkbark=standard(0x534937)
 // Saddle lashings run over the rail and around the post. The two diagonal
 // fraps bind the turns; a tucked tail and stopper remain on the yard side.
 const flaxTie=standard(0x98704b),tieLight=standard(0xc19868)
 function tie(points,radius,m=flaxTie,n=22){
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),n,radius,6,false),m)
 }
 function hitch(x,h,z){
  const back=z<3.5?-1:1,r=.085-.0042*h
  const at=(a,y,d)=>v(x+a,h+y,z+back*d)
  const wrap=[]
  for(let q=0;q<=64;q++){
    const a=q*pi/8
    wrap.push(at(r*Math.sin(a),-.052+q*.00164+.012*Math.sin(a+.5*x),r*Math.cos(a)))
  }
  tie(wrap,.0125,flaxTie,86)
  for(const side of [-1,1]){
   tie([at(-.032*side,-.056,r*.92),at(.026*side,.027,r+.017),at(.069*side,.077,.055),
     at(.105*side,.068,0),at(.112*side,.04,-.052),at(.091*side,-.036,-.062),
     at(.009*side,-.072,-r)],.0118,tieLight)
  }
  tie([wrap.at(-1),at(-.012,.076,r+.006),at(-.038,.044,r+.014),at(-.005,.029,r+.033),
   at(.012,.054,r+.017),at(.027,.039,r+.031),at(.043,.009,r+.031),
   at(.03,-.065,r+.036),at(.038,-.12,r+.026)],.0122,tieLight)
  tie([at(-.018,.024,r+.003),at(.019,.043,r+.044),at(.055,.027,r+.012)],.009,flaxTie,8)
 }
 const plankX=[-3.86,-1.588]
 for(const x of plankX)for(const z of [3.081,4.032]){
   box(dark,x,.054,z,.343,.108,.33)
   pole(birch,[x,.106,z],[x,3.65,z],.058,.074)
   for(let j=0;j<17;j++){
    let a=rand()*tau,y=.1+rand()*3.5,d=.073-.004*y
    pole(darkbark,[x+d*Math.cos(a),y,z+d*Math.sin(a)],[x+d*Math.cos(a+.785),y+.013,z+d*Math.sin(a+.785)],.006,.009,4)
   }
   for(let h of [.382,1.892,3.19])hitch(x,h,z)
 }
 for(const x of plankX){
   box(oak,x,1.974,3.56,.16,.163,1.46)
   pole(woods[3],[x,.434,3.081],[x,1.943,4.032],.061)
 }
 for(let i=0;i<6;i++)box(wood(),-2.724,2.092,3.128+i*.171,2.628,.093,.162)
 for(const z of [3.081,4.032])for(let y of [.382,1.892,3.19])pole(birch,[-4.006,y,z],[-1.458,y,z],.049)
 for(const [i,x] of plankX.entries()){
   const face=i?3.938:4.126
   // Oval braces, asymmetrically adzed at their foot and pinned to the outer rail.
   const prop=pole(woods[2],[x,.406,face],[plankX[1-i],1.89,face],.043,.049,12)
   prop.scale.z=.86
   for(const [u,h] of [[x,.406],[plankX[1-i],1.89]]){
    pole(iron,[u,h,3.87],[u,h,4.194],.014)
    const washer=mesh(new T.TorusGeometry(.032,.007,6,16),iron,u,h,4.17)
    washer.scale.y=.94
    pole(brass,[u,h,4.178],[u,h,4.202],.026,.023,6)
   }
 }
 for(let j=0;j<4;j++)box(slate[j],-3.43,2.171+j*.06,3.481,.608,.06,.558,0,rand()*.1)
 // Through tenons sit inside a hand-cut socket. A small transverse wedge
 // appears on the outward end of each rung; the front face carries iron pins.
 const dz=-.851/2.632,lean=Math.atan(dz)
 for(let x of [-2.86,-2.4]){
   const rail=pole(wood(),[x,0,4.865],[x,2.632,4.014],.047,.054,14)
   rail.scale.x=.95
   for(const j of [.122,.15,2.484,2.506]){
    mesh(new T.TorusGeometry(.054-j*.0026,.0068,6,16),flaxTie,x,j,4.865+j*dz,pi/2+lean)
   }
 }
 for(let j=1;j<9;j++){
   const y=.295*j,z=4.865+dz*y,wear=Math.sin(j*7.9)
   const rung=pole(oak,[-2.918,y,z],[-2.342,y,z],.037+.002*wear,.037-.002*wear,14)
   const p=rung.geometry.attributes.position
   // A small flattened land for the boot.
   for(let k=0;k<p.count;k++)p.setX(k,Math.max(-.026,p.getX(k)))
   rung.geometry.computeVertexNormals()
   for(const side of [-1,1]){
    const x=-2.63+side*.23
    const d=.05-.00078*j
    pole(pitchShadow,[x-side*.053,y,z],[x-side*.025,y,z],.042,.041,12)
    pole(pitchShadow,[x,y,z],[x,y+.014,z+d+.007],.015,.012)
    pole(iron,[x,y+.012,z+d-.013],[x,y+.015,z+d+.011],.009,.011,8)
    box(pitchShadow,x+side*.0583,y,z,.0018,.049,.007,lean+.19*wear,0,0,.0006)
   }
 }
 const scaffold=batch();scaffold.rotation.y=.79;scaffold.position.set(-3,0,0)
 const hc={x:-3,z:0,angle:.79}
 for(let x of plankX)for(let z of [3.081,4.032])block(x-.082,z-.082,x+.082,z+.082,hc,scaffold)
 block(-3.86,4.004,-1.588,4.21,hc,scaffold);block(-2.913,4.12,-2.356,4.864,hc,scaffold)

 // spring trough
 let aqua=standard(0x70b9bb,{metalness:.08,roughness:.24})
 box(dark,-10,.274,5,1.686,.507,.741);box(aqua,-10,.53,5,1.541,.01,.61)
 // Weathered exterior staves on the header tank cover the liner. Iron straps
 // turn around the end posts and follow the two water-darkened lower boards.
 const savedFinish=paintSeed
 for(const side of [-1,1]){
  const x=-10+side*.862
  for(let j=-2;j<=2;j++)box(woods[[5,3,1,5,3][j+2]],x,.274,5+j*.146,.041,.507,.143,0,0,0,.004)
  for(const level of [.108,.428]){
   box(iron,x+side*.024,level,5,.012,.037,.736,0,0,0,.003)
   for(const s of [-1,1]){
    box(iron,x-side*.064,level,5+s*.368,.183,.037,.013,0,0,0,.003)
    pole(iron,[x-side*.116,level,5+s*.367],[x-side*.116,level,5+s*.381],.013,.01,7)
   }
   for(const j of [-2,0,2])pole(pewter,[x+side*.029,level,5+j*.146],[x+side*.034,level,5+j*.146],.010,.007,7)
  }
 }
 paintSeed=savedFinish
 for(let i of [-1,1])box(wood(),-10,.525,5+.34*i,1.698,.11,.082)
 cyl(woods[5],-10, .75,4.48,.11,1.52);pole(brass,[-10,1.21,4.39],[-10,1.21,5],.052);cyl(brass,-10,1.16,5,.051,.154)
 cyl(brass,-10,1.268,4.716,.032,.167)
 batch()
 for(let j=0;j<4;j++)pole(red,[-10,1.344,4.716],[-10+Math.sin(j*pi/2)*.134,1.344,4.716+Math.cos(j*pi/2)*.134],.013)
 mesh(new T.TorusGeometry(.133,.02,8,22),red,-10,1.344,4.716,pi/2)
 const valve=batch()
 cyl(aqua,-10,.805,5,.017,.56);const stream=batch();stream.visible=false
 block(-10.91,4.36,-9.12,5.41);spot('pipe',-10,1.28,5,'Spring water','Test the gravity pipe')
 for(let s of [-1,1]){box(dark,8.63+s*.74,.43,4,.09,.863,.104);box(wood(),8.63+s*.74,.063,4,.119,.091,1.73)}
 batch()
 // Conforming banks across the stitched gores with a wind-scoured upper slope.
 {
  const pts=[],uv=[],idx=[],N=224,R=25
  const depth=a=>.087+.045*Math.sin(5*a+1)+.021*Math.sin(9*a)+.011*Math.sin(19*a+.4)
  for(let j=0;j<=R+3;j++)for(let i=0;i<=N;i++){
    const a=(1+14*i/N)*pi/8,t=Math.min(j/R,1),mid=Math.abs(Math.sin(pi*i/16)),d=depth(a)
    const lay=.026+t*(.014+1.35*d)+.025*Math.sin(pi*t)*Math.sin(24*t+5*a)
    let radius=.004+2.36*t-mid*(.052*t+.073*Math.sin(pi*t))+lay*.53
    let y=3.73-2.51*t-mid*(.035*Math.sin(t*pi)+.055*t)+lay
    if(j===R+1){radius+=.024;y-=lay*.55}
    if(j===R+2){radius+=.012;y-=lay*1.06+.021}
    if(j===R+3){radius-=.004;y-=lay*1.05+.021}
    pts.push(...at(a,radius,y));uv.push(i/N,t)
    const k=j*(N+1)+i
    if(i*j)idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,snowMat)
  let a=.42
  while((a+=.066+rand()*.34)<5.84){
    let d=depth(a)
    if(d<.049)continue
    for(let j=0;j<2+rand()*3;j++){
      const a2=a+rand()*.043,len=.072+rand()*(.108+d*1.52)
      cyl(snowMat,...at(a2,2.384-.045*Math.abs(Math.sin(8*a2))+d*.49,1.17-len/2),.019+rand()*.023,len,.002,7)
    }
  }
 }
 const snowCap=batch()
 // The same framed array, hand crank and keeper are visible from the path.
 box(pewter,0,0,0,2.12,1.39,.075)
 const traces=painted(256,q=>{
   const g=q.createLinearGradient(0,0,85,256)
   g.addColorStop(0,'#324767');g.addColorStop(.7,'#213455');g.addColorStop(1,'#293960')
   q.fillStyle=g;q.fillRect(0,0,256,256)
   q.fillStyle='#b5cced5e'
   for(let i=3;i<256;i+=7)q.fillRect(0,i,256,1)
   q.fillStyle='#bdd2e789'
   for(const x of [43,128,213])q.fillRect(x,0,2,256)
   q.strokeStyle='#101e3c';q.lineWidth=6;q.strokeRect(0,0,256,256)
 })
 const cell=standard(0xffffff,{map:traces,roughness:.26,metalness:.13})
 for(let j=0;j<6;j++)for(let i=0;i<10;i++)box(cell,(i-4.5)*.207,(j-2.5)*.221,.046,.203,.217,.018,0,0,0,.004)
 for(const sign of [-1,1]){
   box(pewter,0,sign*.678,.049,2.12,.034,.046,0,0,0,.004)
   box(pewter,sign*1.046,0,.049,.028,1.36,.046,0,0,0,.004)
   for(const end of [-1,1])pole(brass,[sign*1.043,end*.677,.071],[sign*1.043,end*.677,.077],.012,.011,6)
 }
 const panel=batch();panel.position.set(8.63,.897,4)
 pole(iron,[.72,0,0],[1.13,0,0],.038)
 box(iron,1.106,-.096,0,.06,.205,.085,0,0,0,.009)
 const stand=batch();stand.position.copy(panel.position)
 pole(brass,[0,0,0],[0,.237,0],.027,.018)
 const beforeHandle=paintSeed
 pole(oak,[.005,.237,0],[.183,.237,0],.035,.029)
 paintSeed=beforeHandle
 pole(brass,[.167,.237,0],[.19,.237,0],.032,.03)
 const crank=batch();stand.add(crank);crank.position.set(1.085,0,0)
 pole(pewter,[0,0,-.34],[0,0,0],.017)
 mesh(new T.SphereGeometry(.052,16,12),red)
 const pin=batch();stand.add(pin);pin.position.set(1.11,-.133,.298)
 Object.assign(props,{stand,crank,pin})
 block(7.56,3.42,9.8,4.58)
 spot('solar',8.63,.972,4.346,'Solar array','Tilt towards the sun')
 const herbs=standard(0x6b882b),stem=standard(0xe7c18c),caps=[standard(0x9e4928),standard(0xe2ac3f),standard(0xe3452d)]
 // Keep the dry stems, curled leaves and blushed fruit legible down to basket scale.
 const skin=painted(256,q=>{
   const tone=q.createLinearGradient(0,0,0,256)
   for(const [t,c] of [[0,'#7a472e'],[.16,'#fff9d4'],[.47,'#ffebe2'],[.95,'#ad7265'],[1,'#3f270e']])tone.addColorStop(t,c)
   q.fillStyle=tone;q.fillRect(0,0,256,256)
   for(let i=0;i<5;i++){
    q.fillStyle='#39220d';q.beginPath();q.ellipse(i*51+25,248,26,9+(i%3)*3,0,0,tau);q.fill()
   }
   q.fillStyle='#291908';q.fillRect(0,247,256,9)
   for(let i=0;i<1400;i++){
    q.fillStyle=i%3?'#fff3c44a':'#39230052';q.fillRect(noise()*256,noise()*256,noise()*3+.4,noise()*2+.5)
   }
 })
 // Dry, freckled pileus and fibrous stipe. Keep their surface response distinct
 // from the smooth bloom on the fruit, including under the gathering light.
 function fungusMap(stipe){
   return painted(256,q=>{
     const shade=q.createLinearGradient(0,0,0,256)
     for(const [t,c] of (stipe?[[0,'#927352'],[.38,'#fffde6'],[.72,'#eadac1'],[1,'#745337']]:
       [[0,'#ceab91'],[.29,'#fff7e4'],[.48,'#e5c4ae'],[.54,'#fff0c1'],[.81,'#a8856a'],[1,'#673e29']]))shade.addColorStop(t,c)
     q.fillStyle=shade;q.fillRect(0,0,256,256)
     for(let i=0;i<900;i++){
       q.fillStyle=i%3?'#6d351632':'#fff6c566'
       const x=noise()*256,y=noise()*256,r=noise()**4
       q.beginPath();q.ellipse(x,y,stipe?.48:.7+4*r,stipe?1+11*r:.6+2*r,noise()*.22,0,tau);q.fill()
     }
   })
 }
 const capMap=fungusMap(false)
 stem.map=stem.bumpMap=fungusMap(true);stem.bumpScale=.003
 caps[0].map=caps[0].bumpMap=capMap;caps[0].bumpScale=.004
 for(const m of caps.slice(1)){
   m.map=m.bumpMap=skin;m.bumpScale=.0012;m.roughness=.46;m.roughnessMap=skin;m.vertexColors=true
 }
 function blush(geo,ripeness){
   const p=geo.attributes.position,colors=[]
   for(let k=0;k<p.count;k++){
     const x=p.getX(k)/geo.parameters.radius,y=p.getY(k)/geo.parameters.radius
     const sun=.82+.17*x+.12*y,flush=.5+.5*Math.sin(3*x+2*y+5*ripeness)
     colors.push(sun*(.73+.38*ripeness),sun*(.47+2.6*(1-ripeness)**2+.32*flush),sun*(.75+.35*flush))
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   return geo
 }
 const foliage=painted(256,q=>{
   const shade=q.createLinearGradient(0,0,0,256)
   for(const [t,c] of [[0,'#ebcd76'],[.13,'#c9d3ab'],[.46,'#95ac81'],[.50,'#71845b'],[.52,'#a4b48b'],[.81,'#dae1b3'],[1,'#edde8b']])shade.addColorStop(t,c)
   q.fillStyle=shade;q.fillRect(0,0,256,256)
   q.fillStyle='#fff6a2c0';q.fillRect(0,124,256,8)
   for(let j=-1;j<9;j++)for(let s of [-1,1]){
     const x=j*31+s*5
     q.beginPath();q.moveTo(x,128);q.quadraticCurveTo(x+18,128+83*s,x+57,128+130*s)
     q.lineWidth=3.6;q.strokeStyle='#fff8c09c';q.stroke()
   }
   for(let j=0;j<2400;j++){
    q.fillStyle=j%4?'#ffffff24':'#372b127c';q.fillRect(noise()*256,noise()*256,noise()*4,noise()*2)
   }
 })
 const greens=standard(0x99af60,{side:T.DoubleSide,map:foliage,bumpMap:foliage,bumpScale:.002,vertexColors:true})
 greens.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
       float throughLeaf=max(0.,-dot(normal,directionalLights[0].direction));
       reflectedLight.directDiffuse+=throughLeaf*diffuseColor.rgb*directionalLights[0].color*vec3(.105,.089,.042);
     #endif
   `)
 }
 function leaflet(len,wide,tint){
   const p=[],uv=[],color=[],indices=[]
   const blur=.029*(noise()-.5),bend=.043*(noise()-.26),twist=noise()-.5
   const fall=len*(.09+noise()*.21),rust=noise()**3
   for(let j=0;j<=9;j++){
    const u=j/9
    for(let k=-1;k<=1;k++){
     const z=k*wide*(.027+Math.sin(u*pi)**.72)*(.94+noise()*.16)*(j%2?.92:1.04)
     const arch=.013*Math.sin(pi*u)+u*(1-u)*bend*3-fall*u**3
     p.push(len*u,arch+Math.abs(z)*(.34-.26*u)+z*twist*(1.6*u-.45),u*u*blur+z)
     uv.push(u,.5+k*.48);const g=tint*(.48+u*.61+noise()*.08)
     color.push(g*(.79+rust*.84),g*(1-.21*rust),g*(.94-.49*rust))
     const id=j*3+k+1
     if(k>-1&&j)indices.push(id-4,id-3,id,id-4,id,id-1)
    }
   }
   const geo=new T.BufferGeometry()
   for(const [name,val,n] of [['position',p,3],['uv',uv,2],['color',color,3]])geo.setAttribute(name,new T.Float32BufferAttribute(val,n))
   geo.setIndex(indices);geo.computeVertexNormals();return geo
 }
 const patches=[]
 const rootMap=painted(64,q=>{
   const fade=q.createRadialGradient(32,32,0,32,32,32)
   fade.addColorStop(0,'#150e05b3');fade.addColorStop(.43,'#21180462');fade.addColorStop(1,'#25170500')
   q.fillStyle=fade;q.fillRect(0,0,64,64)
 })
 const litterShade=new T.MeshBasicMaterial({map:rootMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const contacts=[]
 function rootShade(x,z,r){
   const geo=new T.PlaneGeometry(2*r,2*r,r>.3?8:3,r>.3?8:3).rotateX(-pi/2)
   const p=geo.attributes.position
   for(let j=0;j<p.count;j++){
     const u=x+p.getX(j),w=z+p.getZ(j)
     p.setXYZ(j,u,ground(u,w)+.009,w)
   }
   contacts.push(geo)
 }
 for(let i=0;i<14;i++){
  const t=(i+.57)/14*12.24,[x,z]=trail[Math.floor(t)],[nx,nz]=trail[Math.ceil(t)],d=Math.hypot(nx-x,nz-z),p=i%2?1.23:-1.24
  const a=x+(nx-x)*(t%1)-(nz-z)*p/d,b=z+(nz-z)*(t%1)+(nx-x)*p/d,h=ground(a,b)
  spot('pick'+i,a,h+.356,b,'','Gather')
  rootShade(a,b,.56)
  for(let j=0;j<6;j++)rootShade(a+Math.cos(j*2.4)*(.124+j*.042),b+Math.sin(j*2.4)*(.129+j*.042),.14)
  for(let j=0;j<21;j++){
   const az=j*2.4,d=.16+noise()*.33,x=a+Math.cos(az)*d,z=b+Math.sin(az)*d
   const shape=leaflet(.043+.054*noise(),.013+.01*noise(),.55+noise()*.54)
   const c=shape.attributes.color
   for(let k=0;k<c.count;k++)c.setXYZ(k,1.55*c.getX(k),.42*c.getY(k),.32*c.getZ(k))
   mesh(shape,greens,x,ground(x,z)+.006,z,noise()*.48,-az,.09).rotation.order='YZX'
  }
  batch()
  for(let j=0;j<18;j++){
   let u=a+(rand()-.5)*.597,w=b+(rand()-.5)*.597,g=ground(u,w),k=.19+rand()*.24
   const lean=noise()*.178-.089,dz=noise()*.141-.071
   const joint=f=>[u+lean*f*f,g+k*f,w+dz*f*(2-f)]
   pole(herbs,[u,g-.06,w],joint(.55),.004,.006,6)
   pole(herbs,joint(.55),joint(1),.0016,.004,6)
   for(let s=0;s<5;s++){
    const az=s*2.4+noise()*1.5,root=joint(.27+s*.18)
    const shape=leaflet(.091+noise()*.074,.018+noise()*.02,.52+noise()*.69)
    const leaf=mesh(shape,greens,...root,rand()-.5,-az,noise()*.88-.28)
    leaf.rotation.order='YZX'
   }
  }
  const bush=batch(),fruits=[]
  for(let type=0;type<5;type++){
   for(let j=0;j<6;j++){
    let alpha=j*2.4,u=a+Math.cos(alpha)*(.124+j*.042),w=b+Math.sin(alpha)*(.129+j*.042),g=ground(u,w),k=.32+rand()*.24
    if(type===0){
     const scale=.62+noise()*.54,R=.12*scale,H=(.149+.076*noise())*scale
     cyl(stem,u,g+H*.43,w,.026*scale,H*1.14,.052*scale)
     const skin=new T.SphereGeometry(R,15,9,0,tau,0,pi*.552),p=skin.attributes.position
     for(let n=0;n<p.count;n++){
       const x=p.getX(n),z=p.getZ(n)
       p.setY(n,p.getY(n)+.007*Math.cos(x*73+alpha)*Math.sin(z*61+alpha))
     }
     skin.computeVertexNormals()
     const cap=mesh(skin,caps[0],u,g+H,w,rand()*.14,alpha,rand()*.13)
     cap.scale.set(.86+noise()*.26,.45+noise()*.42,1)
     cyl(stem,u,g+H-.008,w,R*.91,.012,R*.76,17)
    }else if(type===2){
     for(let n=0;n<7;n++)mesh(new T.SphereGeometry(.022,7,4),paper,u+Math.sin(n)*.032,g+k-.09+n*.013,w+Math.cos(n)*.032)
     pole(herbs,[u,g,w],[u,g+k,w],.007)
    }else if(type===4){
     cyl(woods[1],u,g+.06,w,.049,.126,.042,9)
     let f=mesh(new T.SphereGeometry(.055,10,6),woods[4],u,g+.132,w);f.scale.y=.43
    }else{
     const fork=[u-.064*Math.cos(alpha),g+k*.52,w-.064*Math.sin(alpha)]
     const tip=[u,g+k,w]
     pole(herbs,[u,g-.03,w],fork,.005,.007,6)
     pole(herbs,fork,tip,.002,.005,6)
     if(type==1){
      const r=.054+noise()*.022
      const fruit=mesh(blush(new T.SphereGeometry(r,13,8),noise()),caps[1],u,g+k-.073,w)
      fruit.scale.y=1.01+.25*noise()
      const twig=[u+.046*Math.cos(alpha),g+k+.039,w+.046*Math.sin(alpha)]
      pole(herbs,tip,twig,.0018,.003,5)
      pole(dark,tip,[u,g+k-.036,w],.003,.004,5)
     }else for(let l=0;l<5;l++){
      const a=l*2.4+alpha,h=k-.123+l*.025,dx=Math.cos(a)*.053,dz=Math.sin(a)*.053
      const r=.017+.012*noise()
      const fruit=mesh(blush(new T.SphereGeometry(r,11,8),noise()),caps[2],u+dx,g+h,w+dz,.13+noise()*.45,a,(noise()-.5)*.46)
      fruit.scale.set(.88+noise()*.21,1.11+.4*noise(),.91)
      const foot=v(0,-r*fruit.scale.y*.91,0).applyEuler(fruit.rotation).add(fruit.position)
      const joint=v(...fork).lerp(v(...tip),.31+l*.17)
      pole(herbs,joint.toArray(),foot.toArray(),.0017,.0027,5)
      const offset=v(0,r*fruit.scale.y*.95,0).applyEuler(fruit.rotation).add(fruit.position)
      const scar=mesh(new T.DodecahedronGeometry(r*.295),dark,...offset.toArray())
      scar.rotation.copy(fruit.rotation);scar.scale.y=.59
     }
    }
   }
   fruits.push(batch())
  }
  // Bright loose clusters of winter oyster fans, pitted morels and summer boletes.
  const seasonal=[fruits[0]],deadwood=[]
  for(const season of [1,2,3]){
    const skin=standard([0,0xd9d1be,0xe1b570,0x98552e][season],{map:capMap,bumpMap:capMap,bumpScale:.004})
    for(let j=0;j<6;j++){
      const theta=j*2.4,u=a+Math.cos(theta)*(.124+j*.042),w=b+Math.sin(theta)*(.129+j*.042),g=ground(u,w)
      const sc=.68+.41*Math.abs(Math.sin(i*j+theta))
      if(season===1||season===2&&i===6){
        if(j>3)continue
        // Dress the cut off-centre. Leave the fissured bark and cut on
        // the ground when the four fans and their tapered stems move.
        const top=.183+.037*Math.sin(theta*2.5+.3),rad=.084+.009*Math.cos(theta*3)
        const trunk=cyl(dark,u,g+top*.5-.037,w,rad,top+.074,rad+.026,17)
        const {uv,normal,position}=trunk.geometry.attributes
        for(let k=0;k<position.count;k++){
          const x=position.getX(k),z=position.getZ(k),a=Math.atan2(x,z)
          const f=1+.037*Math.sin(5*a+theta)+.032*Math.cos(3*a+theta)
          position.setXYZ(k,x*f,position.getY(k),z*f)
          if(normal.getY(k)>.99){
            const size=.83+.22*Math.cos(theta)
            uv.setXY(k,.12+.019*Math.sin(theta)+x*size,.12+.022*Math.cos(theta)+z*size)
          }else if(Math.abs(normal.getY(k))<.9){
            uv.setXY(k,.279+.67*(k%18)/17,.12+position.getY(k)*.67)
          }
        }
        trunk.rotation.y=theta
        trunk.geometry.computeVertexNormals()
        const lip=cyl(dark,u,g+top+.0005,w,rad*.883,.003,rad*.893,17)
        lip.rotation.y=theta*1.67
        for(let f=0;f<4;f++){
          const e=theta+(f-1.5)*.815,x=u+Math.cos(e)*.092,z=w+Math.sin(e)*.092
          const size=sc*(.47+.134*Math.sin(e*35+j*.8))
          const height=top-.042+.025*f
          const root=Math.min(height-.019,top-.014)
          pole(stem,[u+Math.cos(e)*.055,g+root,w+Math.sin(e)*.055],[x,g+height-.003,z],.009,.013,8)
          const fan=mesh(new T.SphereGeometry(.129*size,12,7),skin,x,g+height,z,0,-e,-.094*f)
          fan.scale.set(1.15,.24,.68)
           if(season===2){
            const foot=mesh(new T.SphereGeometry(.124*size,14,8),stem,x,g+height-.009,z,0,-e,-.094*f)
            foot.scale.set(1.16,.21,.67)
            for(let k=0;k<21;k++){
             const rr=.88*Math.sqrt((k+.8)/21),a=k*2.4+e*.51
             const fleck=mesh(new T.SphereGeometry(.007*size,5,3),woods[5],x,g+height,z,0,-e,-.094*f)
             fleck.translateX(.139*rr*size*Math.cos(a));fleck.translateZ(.08*rr*size*Math.sin(a))
             fleck.translateY(.03*size*Math.sqrt(1-rr*rr));fleck.scale.set(1.23,.62,.59)
            }
           }
        }
      }else{
        const y=g+.142*sc
        cyl(stem,u,g+.076*sc,w,.034,.162*sc,.046,9)
        if(season===2&&i===0){
          const m=mesh(new T.DodecahedronGeometry(.073*sc,1),skin,u,y+.052*sc,w)
          m.scale.set(.94,1.64,1)
          for(let k=0;k<26;k++){
            let v=(k/26-.5)*2.36,r=.071*sc*Math.cos(v)
            const f=mesh(new T.SphereGeometry(.016*sc,6,4),dark,u+Math.sin(k*2.4)*r,y+(.052+.114*Math.sin(v))*sc,w+Math.cos(k*2.4)*r)
            f.scale.y=1.51
          }
        }else{
          const bun=mesh(new T.SphereGeometry(.138*sc,13,8),skin,u,y+.012,w,theta*.018,theta)
          bun.scale.y=.56
        }
      }
    }
    const growth=batch()
    // A picked shelf leaves the cut stump in the clearing. The morel pits
    // also use dark timber, so only separate it on the two shelf variants.
    if(season===1||season===2&&i===6){
      const log=growth.children.find(m=>m.material===dark)
      scene.add(log)
      deadwood[season]=log
    }
    seasonal.push(growth)
  }
  const berries=i===2?berryPatch(fruits[3],{mesh,pole,batch,standard,greens,ground}):null
  patches.push({bush,fruits,seasonal,deadwood,berries})
 }
 mesh(mergeGeometries(contacts),litterShade)
 contacts.forEach(g=>g.dispose())
 batch()
 cyl(enamel,4.477,.949,5.954,.16,.118,.088,24);cyl(brass,4.477,1.008,5.954,.146,.006,.146,24)
 for(let i=0;i<9;i++)mesh(new T.DodecahedronGeometry(.023),i%3===0?herbs:paper,4.477+(rand()-.5)*.18,1.018,5.954+(rand()-.5)*.18)
 pole(pewter,[4.477,1.01,5.941],[4.36,1.17,5.854],.013)
 const serving=batch()
 cyl(paper,4.477,.906,5.955,.222,.042,.174,28)
 const cake=standard(0x9c4a1e),icing=standard(0xe7bd79)
 cyl(cake,4.477,.959,5.955,.161,.077,.165,32)
 cyl(icing,4.477,1.003,5.955,.165,.013,.162,32)
 for(let i=0;i<25;i++){
   let a=i*2.4,r=.03+.0044*i
   mesh(new T.DodecahedronGeometry(.013),i%3?dark:paper,4.477+Math.cos(a)*r,1.016,5.955+Math.sin(a)*r)
 }
 for(let i=0;i<6;i++)pole(dark,[4.477,1.011,5.955],[4.477+.163*Math.cos(i*pi/3),1.011,5.955+.163*Math.sin(i*pi/3)],.002)
 for(let k=0;k<52;k++){
   let ang=k*2.4,rr=.168+.032*Math.sin(k*k)*Math.sin(k*k)
   mesh(new T.DodecahedronGeometry(.003+.004*Math.abs(Math.cos(k)),0),k%2?cake:icing,4.477+rr*Math.cos(ang),.931,5.955+rr*Math.sin(ang),1,ang)
 }
 const tart=batch()
 cyl(paper,4.477,.895,5.954,.106,.022)
 cup(4.477,.906,5.954,enamel);const tea=batch()
 const ice=standard(0x87cbcc,{roughness:.19})
 cyl(iron,-10,.72,5.16,.21,.33,.178);cyl(ice,-10,.876,5.16,.191,.02)
 const bucket=batch()
 // Keep the aggregate where the upturned barrow deposited it until it is mixed.
 for(let i=0;i<95;i++){
    const a=i*2.4,d=Math.sqrt(i/95)*.459
    const l=stoneChip(i,.057+rand()*.033,1.32+Math.cos(a)*d,.052+.243*(1-d/.46),4.81+Math.sin(a)*d*.83,rand(),rand())
    l.scale.set(1.23,1.09,.983)
 }
 const aggregate=batch()
 Object.assign(props,{stream,scaffold,panel,snowCap,cart,patches,bucket,valve,door,stoveBody})

 return (s,night,snow)=>{
   espresso.level.visible=false
   scaffold.visible=['wall','beam','gutter','home','roof'].some(k=>s.build['A'+k]<8)
   const baked=/bread|cake|biscuit|tart|castagna|toast|crepe|focaccia|crostata|torta|loaf|taralli/i.test(s.dish||'')&&!/soup/i.test(s.dish)
   const infusion=/tea|cordial|infusion|syrup/i.test(s.dish||'')
   tea.visible=s.served===s.day&&infusion
   tart.visible=s.served===s.day&&baked
   serving.visible=s.served===s.day&&!infusion&&!baked
   bucket.visible=false;aggregate.visible=(s.gravel||0)>0
   for(const m of cart.children)if(gravel.includes(m.material))m.visible=!aggregate.visible
   linen.emissiveIntensity=.042+night*.124;lights.forEach(([l,p])=>l.intensity=p*(1+night*1.66+(s.aligned===s.day?1:0)))
   const charged=s.aligned===s.day
   reading.intensity=charged?.875*night:0
   led.emissiveIntensity=charged?.39+2.7*night:0
   snowCap.visible=snow>.36&&s.cleared!==s.day
   patches.forEach(({bush,fruits,seasonal,deadwood,berries},i)=>{
    const herb=harvest[climate(s).index][i]
    const kind=/mushroom|chanterelle|porcin|bolet|morel|shanks|truffle|dryad/i.test(herb)?0:/thyme|garlic|nettle|sorrel|balm|mint|chiv|leaf|leaves|bay|sage|savory|fiddle|fennel|oregano|marjoram|dandelion|violet|flower|primrose/i.test(herb)?2:/nut|mast/i.test(herb)?4:/quince|pear|apple|plum|apricot|medlar|persimmon/i.test(herb)?1:3
    bush.visible=kind!==0&&!berries
    if(berries){
      const sky=climate(s)
      berries.forEach(({plant,crop,skin},j)=>{
        plant.visible=j===sky.index
        crop.visible=false
        skin.roughness=sky.rain?.25:.49
        skin.emissiveIntensity=sky.night?.11:sky.rain?.055:.02
      })
      fruits[3]=berries[sky.index].crop
    }
    for(const m of fruits[3].children)if(m.material.map===skin){
      if(!m.material.userData.unique){m.material=m.material.clone();m.material.userData.unique=true}
      m.material.color.setHex(/blackberr|sloe|juniper|bilberr|elderberr/i.test(herb)?0x654e77:0xd95136)
    }
    fruits.forEach((f,j)=>f.visible=s.harvest[i]!==s.day&&j===kind)
    seasonal.forEach((f,j)=>f.visible=s.harvest[i]!==s.day&&kind===0&&j===climate(s).index)
    deadwood.forEach((log,j)=>log.visible=kind===0&&j===climate(s).index)
   })
 }
}
