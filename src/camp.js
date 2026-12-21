import {harvest,climate} from './life.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const v=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=2*pi
export function camp({scene,block,ground,trail,spot,props}){
 let seed=137,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const standard=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.88,...opts})
 function painted(style){
   const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d')
   q.fillStyle='#eddfca';q.fillRect(0,0,512,512)
   if(style=='oak'){
    for(let i=0;i<2500;i++){
     let x=rand()*600-90,y=rand()*512;q.strokeStyle=rand()<.5?'#28160e26':'#fff9cc66';q.lineWidth=rand()*1.6;q.beginPath();q.moveTo(x,y)
     q.bezierCurveTo(x+90,y+rand()*4,x+200,y-4,x+rand()*440,y);q.stroke()
    }
    for(let i=0;i<15;i++){q.beginPath();q.ellipse(rand()*512,rand()*512,4+rand()*24,rand()*4,.05,0,tau);q.fillStyle='#47271760';q.fill()}
   }else{
    for(let i=0;i<512;i+=2){q.fillStyle='#77422220';q.fillRect(0,i,512,1);q.fillRect(i,0,1,512)}
    let g=q.createLinearGradient(0,0,512,0);['#5c412820','#fff6c566','#71452c39','#e3a66b01','#fff8ca77','#573e341c'].forEach((a,i)=>g.addColorStop(i/5,a));q.fillStyle=g;q.fillRect(0,0,512,512)
   }
   let tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const grain=painted('oak'),cotton=painted('linen')
 const woods=[0xb38658,0xa97b4f,0xc69865,0x845437,0xdeae73,0x73553b].map(c=>standard(c,{map:grain,bumpMap:grain,bumpScale:.012})),oak=woods[0],dark=woods[3],wood=()=>woods[Math.floor(rand()*5)]
 const iron=standard(0x343531,{metalness:.48}), pewter=standard(0xa7aaa2,{metalness:.36,roughness:.38}),brass=standard(0xc48d43,{metalness:.24}),rope=standard(0xcbb18b), paper=standard(0xffeec7),slate=[0x555353,0x57595c,0x4b4845,0x666666,0x807b75].map(x=>standard(x)),wax=standard(0xffd28b,{emissive:0xff9e23,emissiveIntensity:2}),enamel=standard(0x42605c),red=standard(0x9d4526),black=standard(0x181714)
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
 const box=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0,r=.012)=>mesh(r?new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d,r*2)*.5):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)
 const cyl=(m,x,y,z,r,h,r2=r,N=14)=>mesh(new T.CylinderGeometry(r,r2,h,N),m,x,y,z)
 function pole(m,a,b,r,r2=r,N=10){
   const A=v(...a),B=v(...b),c=A.clone().lerp(B,.5),p=cyl(m,...c.toArray(),r,A.distanceTo(B),r2,N)
   p.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());return p
 }
 function cloth(m,points,uv=[0,1,1,1,1,0,0,0]){
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(points.length==4?[0,1,2,0,2,3]:[0,1,2]);g.computeVertexNormals();return mesh(g,m)
 }
 const frosted=standard(0xf7d398,{roughness:.15,metalness:.10,opacity:.25,transparent:true,depthWrite:false,side:T.DoubleSide})
 const wick=new T.MeshBasicMaterial({color:0xffbd40})
 const lampCandle=standard(0xebcc95,{emissive:0xffae29,emissiveIntensity:.16})
 const lantern=(x,y,z)=>{
  cyl(iron,x,y+.024,z,.097,.048);cyl(frosted,x,y+.143,z,.071,.184,.068,20)
  cyl(lampCandle,x,y+.076,z,.039,.064)
  cyl(black,x,y+.111,z,.004,.016)
  const flame=mesh(new T.LatheGeometry([new T.Vector2(.002,0),new T.Vector2(.024,.013),new T.Vector2(.025,.033),new T.Vector2(.012,.061),new T.Vector2(.001,.089)],14),wick,x,y+.112,z)
  flame.rotation.z=-.12
  cyl(wax,x,y+.146,z,.002,.057,.012)
  cyl(brass,x,y+.051,z,.078,.008)
  cyl(brass,x,y+.223,z,.08,.012)
  cyl(iron,x,y+.258,z,.037,.075,.114);cyl(brass,x,y+.31,z,.04,.04)
  for(let a=0;a<4;a++)cyl(iron,x+.078*Math.cos(a*pi/2),y+.15,z+.078*Math.sin(a*pi/2),.007,.23)
  mesh(new T.TorusGeometry(.095,.008,8,22,pi),iron,x,y+.286,z)
  for(let side of [-1,1]){
    pole(iron,[x+side*.095,y+.29,z],[x+side*.095,y+.229,z],.008)
    pole(brass,[x+side*.07,y+.231,z],[x+side*.108,y+.231,z],.016)
  }
 }
 const lights=[]
 const pad=document.createElement('canvas');pad.width=pad.height=128
 const context=pad.getContext('2d'),g=context.createRadialGradient(64,64,5,64,64,64)
 g.addColorStop(0,'#1f1207cd');g.addColorStop(.52,'#150e0788');g.addColorStop(1,'#25120900');context.fillStyle=g;context.fillRect(0,0,128,128)
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(pad),opacity:.82})
 for(const [x,z,w,d] of [[6,1,6,5.8],[2.74,3,2.1,1.4],[9,4,3,2],[-.79,6.045,2.75,1.61],[-7.36,6.68,4,2.54],[-8.37,6.88,3,2.4],[-10,5,3.5,1.6],[-4.39,8.09,4.65,2.32],[5,6,4.6,2.6],[5,6.92,3.3,.98],[5,5.1,3.3,.98],[-3,0,13.5,10],[-15,-8,13.5,10],[2.9,-.76,3,4]]){
 const a=mesh(new T.PlaneGeometry(w,d),shadow,x,.016,z,-pi/2)
 }
 function glow(x,y,z,p=1){
   const l=new T.PointLight(0xffa53d,p,5,1.85);l.position.set(x,y,z);scene.add(l);lights.push([l,p])
 }
 // Twelve stitched and guyed canvas panels on a raised larch deck.
 const linen=standard(0xffedcf,{side:T.DoubleSide,map:cotton,emissive:0xff9b29,emissiveIntensity:.19}), seam=standard(0xa97a50),snowMat=standard(0xf0f8ff,{side:T.DoubleSide})
 const at=(a,r,h)=>[6+r*Math.sin(a),h,1+r*Math.cos(a)]
 const roof=[]
 // Each gore is constrained at its seams, the peak and the corner eyelets.
 function gore(a,b,side=false){
  const across=16,runs=side?6:12,pts=[],uv=[],idx=[]
  for(let j=0;j<=runs;j++)for(let i=0;i<=across;i++){
    const u=i/across,t=j/runs,mid=Math.sin(pi*u),sag=Math.sin(pi*t)
    const x=a+(b-a)*u
    const ripple=.019*Math.sin(8*pi*u+.63*t)+.007*Math.sin(21*pi*u-t)
    const radius=side?2.36+.09*t+mid*(-.058+.052*sag+ripple):.003+2.357*t+mid*(-.058*t-.106*sag+ripple*t)
    const y=side?1.22-1.084*t-.061*mid*(1-t):3.73-2.51*t-mid*(.071*sag+.061*t+.014*Math.sin(7*pi*u)*sag)
    pts.push(...at(x,radius,y));uv.push(u,t)
    if(i*j){const k=j*(across+1)+i;idx.push(k-across-2,k-1,k,k-across-2,k,k-across-1)}
  }
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,linen)
 }
 for(let i=0;i<19;i++){let z=(i-9)*.252;box(wood(),6,.092,1+z,Math.sqrt(2.58**2-z*z)*2,.18,.246)}
 cyl(dark,6,1.965,1,.056,3.65);cyl(brass,6,3.78,1,.105,.155,.07)
 for(let i=1;i<15;i++){
  const a=i*tau/16,b=(i+1)*tau/16
  const corners=[at(a,.003,3.73),at(b,.003,3.73),at(b,2.36,1.22),at(a,2.36,1.22)]
  roof.push(corners);gore(a,b);gore(a,b,true)
  for(let j=0;j<12;j++){
    const edge=(q,k)=>at(a+(b-a)*q/12,(k?2.46:2.365)-.055*Math.sin(q*pi/12),(k?1.065:1.231)-Math.sin(q*pi/12)*(k?.088:.061))
    cloth(linen,[edge(j,0),edge(j+1,0),edge(j+1,1),edge(j,1)])
    pole(rope,edge(j,1),edge(j+1,1),.009,.009,5)
  }
  pole(seam,at(a,.003,3.733),at(a,2.369,1.219),.012);pole(dark,at(a,2.29,1.19),at(a,2.332,.155),.028)
  if(i%2===1){pole(rope,at(a,2.4,1.16),at(a,3.06,.16),.012);pole(dark,at(a,3,0),at(a,3.1,.26),.037)}
  const [x,,z]=at((a+b)/2,2.30,0)
  block(x-.36,z-.36,x+.36,z+.36)
 }
 pole(dark,at(-pi/8,2.29,1.19),at(-pi/8,2.332,.155),.028)
 pole(seam,at(-pi/8,.003,3.733),at(-pi/8,2.369,1.219),.012)
 cloth(linen,[at(-pi/8,2.36,1.22),[6,3.73,1],[6,2.36,3.34]])
 cloth(linen,[[6,2.36,3.34],[6,3.73,1],at(pi/8,2.36,1.22)])
 for(const s of [-1,1]){
   let a=s*pi/8
   pole(dark,[6,2.30,3.279],[6+s*.95,.15,3.35],.046)
   
   // Gathered door folds, cinched to a leather tie at the midpoint.
   const fold=(u,t)=>{
    const spread=.008+.992*Math.min(1,t/.31)
    const gather=.45+Math.abs(t-.5)*1.64,pleat=Math.sin(6*pi*u+.67*t)
    return [6+s*(.021+.937*t+gather*(u-.5)*.35*spread+.052*Math.sin(pi*t)),2.352-2.195*t-.033*u*t-.046*Math.sin(pi*u)*t*t,3.354+spread*(gather*(.058*pleat+.081*Math.sin(pi*u))+.052*Math.sin(t*2*pi))]
   }
   for(let a=0;a<10;a++)for(let i=0;i<22;i++)cloth(linen,[fold(i/22,a/10),fold((i+1)/22,a/10),fold((i+1)/22,(a+1)/10),fold(i/22,(a+1)/10)])
   for(let i=0;i<22;i++)pole(seam,fold(i/22,1),fold((i+1)/22,1),.009)
   for(let j=0;j<10;j++)pole(rope,fold(0,j/10),fold(0,(j+1)/10),.009)
   for(let j=0;j<3;j++)mesh(new T.TorusGeometry(.118,.014,8,32),seam,6+s*(.544-.01*j),1.227+j*.024,3.375,pi/2,-s*.37,0)
   cloth(linen,[[6,2.36,3.34],at(a,2.36,1.22),at(a,2.45,.15),[6+s*.95,.15,3.35]])
   const tail=t=>[6+s*(.552-.054*Math.sin(pi*t)+.027*t),1.24-.187*t,3.485+.018*Math.sin(6*t)]
   for(let j=0;j<7;j++)pole(seam,tail(j/7),tail((j+1)/7),.011)
   const [tx,ty,tz]=tail(1)
   mesh(new T.TorusGeometry(.017,.008,6,12),seam,tx,ty,tz,.21,.18)
   for(let k=-2;k<=2;k++)pole(rope,[tx,ty-.01,tz],[tx+k*.009,ty-.057-.012*Math.sin(8*k+s),tz+.012*Math.cos(k)],.004)
 }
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
 box(paper,7.24,.64,.22,.73,.18,.45,0,-.12,0,.085);block(6.8,0,7.66,1.95)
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
    const broad=.103+.003*Math.sin(i*7+row)
    pole(woods[(i+row)%2?5:3],[dx,h,z-len/2],[dx,h,front],broad,broad+.002,10+i%4);
    for(let band=0;band<3;band++){
      mesh(new T.TorusGeometry(.017+band*.018,.0016,4,13),dark,dx-.007,h+.004,front+.0094)
      const o=band*2.4+row
      pole(woods[5],[dx+.102*Math.cos(o),h+.102*Math.sin(o),front],[dx+.104*Math.cos(o+.05),h+.104*Math.sin(o+.05),front-len*.85],.004,.006,4)
    }
    pole(woods[1+Math.floor(rand()*3)],[dx,h,front],[dx,h,front+.009],.076+rand()*.014,.09,11);let a=rand()*tau;pole(woods[5],[dx,h,front+.01],[dx+.07*Math.cos(a),h+.07*Math.sin(a),front+.01],.001,.004,4)
   }block(x-n*.101,z-len/2,x+n*.101,z+len/2)
 }
 stacked(2.49,-1.63,1.52,8);stacked(2.91,-.18,.98,6);spot('fire',2.8,.79,.28,'Larch woodpile','Lay a fire')
 // Cast-iron camp range, moka pot, copper pot and enamel mugs.
 function cup(x,y,z,m){cyl(m,x,y+.06,z,.065,.12,.05);cyl(black,x,y+.123,z,.056,.003);mesh(new T.TorusGeometry(.043,.009,6,16),m,x+.068,y+.073,z)}
 function moka(x,y,z){
   cyl(pewter,x,y+.078,z,.066,.156,.112,8);cyl(black,x,y+.16,z,.074,.023)
   cyl(pewter,x,y+.253,z,.121,.157,.07,8);cyl(pewter,x,y+.345,z,.024,.036,.127,8);cyl(iron,x,y+.384,z,.031,.042)
   pole(iron,[x+.1,y+.3,z],[x+.19,y+.313,z],.02);pole(iron,[x+.19,y+.313,z],[x+.15,y+.185,z],.022);pole(pewter,[x-.097,y+.29,z],[x-.15,y+.34,z],.025,.04)
 }
 batch()
 for(const a of [-1,1])for(const b of [-1,1])cyl(iron,2.74+a*.43,.137,3+b*.267,.043,.27)
 box(iron,2.74,.546,3,1.03,.59,.695);box(black,2.74,.862,3,1.12,.06,.756)
 const stoveBody=batch()
 box(brass,2.72,.56,3.36,.658,.37,.038);box(black,2.72,.56,3.383,.612,.324,.03)
 box(wax,2.72,.55,3.405,.513,.204,.012)
 for(let j=0;j<9;j++)box(iron,2.49+j*.058,.56,3.419,.022,.243,.026)
 const door=batch()
 cyl(iron,2.322,1.72,2.74,.079,1.77);cyl(iron,2.322,2.608,2.74,.11,.05)
 batch()
 moka(2.53,.89,3.1);cup(2.299,.89,3.211,paper)
 cyl(red,2.981,1.01,3,.196,.24,.158);cyl(iron,2.981,1.138,3,.188,.022,.207);cyl(dark,2.981,1.179,3,.049,.063)
 for(const s of [-1,1])box(black,2.981+.224*s,1.07,3,.105,.048,.079)
 batch().name='Range utensils'
 block(2.18,2.62,3.28,3.36)
 spot('coffee',2.51,1.26,3.21,'Stovetop espresso','Fill the moka pot');spot('cook',3.05,.97,3.24,'Enamel pot','Cook a meal')
 // Rechargeable inspection lamp, clamped to the work table.
 const led=standard(0xfff0cb,{emissive:0xfff2bb,emissiveIntensity:0})
 const reading=new T.PointLight(0xffecc5,1.04,2.28,1.8)
 reading.position.set(5.31,1.24,5.887)
 scene.add(reading);props.reading=reading
 box(enamel,5.59,.895,5.534,.109,.049,.118)
 pole(brass,[5.59,.895,5.534],[5.54,1.345,5.54],.014)
 pole(brass,[5.54,1.345,5.54],[5.31,1.423,5.887],.017)
 for(const p of [[5.54,1.345,5.54],[5.31,1.423,5.887]])mesh(new T.SphereGeometry(.036,16,10),iron,...p)
 cyl(enamel,5.31,1.377,5.887,.047,.086,.115,28)
 cyl(brass,5.31,1.335,5.887,.117,.012,.12,28)
 cyl(led,5.31,1.325,5.887,.104,.018,.102,28)
 // Picnic table and sketchbook
 function table(x,z,w,d,h){
   for(let j=0;j<5;j++)box(wood(),x,h-.048,z+(j-2)*d/5,w,.096,d/5-.009)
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
 for(const i of [-1,1]){
  box(dark,5+i*.148,.897,6.13,.307,.03,.42,0,0,i*.05)
  box(paper,5+i*.142,.924,6.13,.28,.022,.4,0,0,i*.05)
  for(let j=0;j<12;j++)rand()
  const page=document.createElement('canvas');page.width=488;page.height=680
  const ink=page.getContext('2d');ink.fillStyle='#fcf0d4';ink.fillRect(0,0,488,680)
  ink.fillStyle='#493822';ink.font='italic 45px Georgia';ink.fillText(i<0?'Valle Maira':'Casa del Sole',43,77)
  ink.font='italic 26px Georgia'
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
   for(let n=0;n<5;n++)line(56+76*n,598-46*(n%2),132+76*n,552+46*(n%2))
  }
  const tx=new T.CanvasTexture(page);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  const leaf=mesh(new T.PlaneGeometry(.276,.39),standard(0xfffff6,{map:tx}),5+i*.142,.936,6.13)
  leaf.rotation.order='ZXY';leaf.rotation.set(-pi/2,0,i*.05)

 }
 pole(red,[5.39,.897,6.06],[5.46,.897,6.276],.009);batch().name='Old notebook'
 cup(4.2,.883,6.276,enamel);lantern(5.9,.883,5.73);glow(5.9,1.042,5.73,.25)
 box(oak,4.064,.946,5.736,.315,.088,.276);cyl(iron,4.064,1.034,5.736,.127,.105)
 cyl(pewter,4.064,1.093,5.736,.101,.013);pole(black,[4.064,1.11,5.736],[4.008,1.11,5.8],.009)
 spot('sketch',5.12,1.02,6.26,'Sketchbook','Draw a plan');spot('weather',4.064,1.071,5.71,'Brass barometer','Read the forecast')


 batch();table(-4,7.43,2.9,.86,.82)
 {
  const tex=grain.clone();tex.center.set(.5,.5);tex.rotation=1.571;tex.repeat.set(2.5,1.1)
  pole(standard(0xb27d45,{map:tex,bumpMap:tex,bumpScale:.016}),[-5.35,1,7.316],[-2.62,1,7.316],.155,.19,20)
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
 for(let i=0;i<4;i++)for(let j=0;j<6;j++)box(wood(),-11.52+rand()*.2,.196+(.088*j),3.665+.21*i,2.55+rand()*.37,.087,.205)
 block(-12.85,3.55,-10.01,4.41)
 // Braced scaffold under the open course on Casa del Sole.
 batch()
 const birch=standard(0xd8c5a8,{map:grain})
 const darkbark=standard(0x534937)
 const plankX=[-3.86,-1.588]
 for(const x of plankX)for(const z of [3.081,4.032]){
   box(dark,x,.054,z,.343,.108,.33)
   pole(birch,[x,.106,z],[x,3.65,z],.058,.074)
   for(let j=0;j<17;j++){
    let a=rand()*tau,y=.1+rand()*3.5,d=.073-.004*y
    pole(darkbark,[x+d*Math.cos(a),y,z+d*Math.sin(a)],[x+d*Math.cos(a+.785),y+.013,z+d*Math.sin(a+.785)],.006,.009,4)
   }
   for(let h of [.39,1.99,3.15])for(let j=0;j<4;j++)mesh(new T.TorusGeometry(.087,.013,5,10),dark,x,h+.023*j,z,1.59,0,.11)
 }
 for(const x of plankX){
   box(oak,x,1.974,3.56,.16,.163,1.46)
   pole(woods[3],[x,.434,3.081],[x,1.943,4.032],.061)
 }
 for(let i=0;i<6;i++)box(wood(),-2.724,2.092,3.128+i*.171,2.628,.093,.162)
 for(const z of [3.081,4.032])for(let y of [.382,1.892,3.19])pole(birch,[-4.006,y,z],[-1.458,y,z],.049)
 for(const [i,x] of plankX.entries())pole(woods[2],[x,.406,4.104+i*.085],[plankX[1-i],1.89,4.104+i*.085],.046)
 for(let j=0;j<4;j++)box(slate[j],-3.43,2.171+j*.06,3.481,.608,.06,.558,0,rand()*.1)
 for(let x of [-2.86,-2.4])pole(wood(),[x,0,4.865],[x,2.632,4.014],.052)
 for(let j=1;j<9;j++)pole(oak,[-2.87,j*.295,4.865-j*.095],[-2.39,j*.295,4.865-j*.095],.039)
 const scaffold=batch();scaffold.rotation.y=.79;scaffold.position.set(-3,0,0)
 const hc={x:-3,z:0,angle:.79}
 for(let x of plankX)for(let z of [3.081,4.032])block(x-.082,z-.082,x+.082,z+.082,hc,scaffold)
 block(-3.86,4.004,-1.588,4.21,hc,scaffold);block(-2.913,4.12,-2.356,4.864,hc,scaffold)
 
 // spring trough
 let aqua=standard(0x70b9bb,{metalness:.08,roughness:.24})
 box(dark,-10,.274,5,1.686,.507,.741);box(aqua,-10,.53,5,1.541,.01,.61)
 for(let i of [-1,1])box(wood(),-10,.525,5+.34*i,1.698,.11,.082)
 cyl(woods[5],-10, .75,4.48,.11,1.52);pole(brass,[-10,1.21,4.39],[-10,1.21,5],.052);cyl(brass,-10,1.16,5,.051,.154)
 cyl(brass,-10,1.268,4.716,.032,.167)
 batch()
 for(let j=0;j<4;j++)pole(red,[-10,1.344,4.716],[-10+Math.sin(j*pi/2)*.134,1.344,4.716+Math.cos(j*pi/2)*.134],.013)
 mesh(new T.TorusGeometry(.133,.02,8,22),red,-10,1.344,4.716,pi/2)
 const valve=batch()
 cyl(aqua,-10,.805,5,.017,.56);const stream=batch();stream.visible=false
 block(-10.91,4.36,-9.12,5.41);spot('pipe',-10,1.28,5,'Spring water','Test the gravity pipe')
 for(let s of [-1,1]){box(dark,9+s*.74,.43,4,.09,.863,.104);box(wood(),9+s*.74,.063,4,.119,.091,1.73)}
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
    if(j===R+2){radius-=.018;y-=lay*1.18+.035}
    if(j===R+3){radius-=.095;y-=lay*1.24+.044}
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
      cyl(snowMat,...at(a2,2.36-.045*Math.abs(Math.sin(8*a2))+d*.48,1.17-len/2),.019+rand()*.023,len,.002,7)
    }
  }
 }
 const snowCap=batch()
 box(pewter,0,0,0,2.12,1.39,.075)
 const cell=standard(0x293351,{roughness:.26,metalness:.13})
 for(let j=0;j<6;j++)for(let i=0;i<10;i++)box(cell,(i-4.5)*.209,(j-2.5)*.224,.046,.199,.215,.018,0,0,0,.004)
 const panel=batch();panel.position.set(9,.897,4)
 spot('solar',9,1.285,4.346,'Solar array','Tilt towards the sun')
 const herbs=standard(0x6b882b),stem=standard(0xe7c18c),caps=[standard(0x9e4928),standard(0xe2ac3f),standard(0xe3452d)]
 const patches=[]
 for(let i=0;i<14;i++){
  const t=(i+.57)/14*12.24,[x,z]=trail[Math.floor(t)],[nx,nz]=trail[Math.ceil(t)],d=Math.hypot(nx-x,nz-z),p=i%2?1.23:-1.24
  const a=x+(nx-x)*(t%1)-(nz-z)*p/d,b=z+(nz-z)*(t%1)+(nx-x)*p/d,h=ground(a,b)
  spot('pick'+i,a,h+.356,b,'','Gather')
  for(let j=0;j<18;j++){
   let u=a+(rand()-.5)*.597,w=b+(rand()-.5)*.597,g=ground(u,w),k=.19+rand()*.24
   pole(herbs,[u,g-.06,w],[u+.035,g+k,w],.006)
   for(let s=0;s<5;s++){
    let m=mesh(new T.SphereGeometry(.056,6,4),herbs,u+Math.cos(s*2.43)*.065,g+k*(.41+s*.151),w+Math.sin(s*2.43)*.065,rand(),-s*2.43,.366);m.scale.set(1.61,.215,.71)
   }
  }
  const bush=batch(),fruits=[]
  for(let type=0;type<5;type++){
   for(let j=0;j<6;j++){
    let alpha=j*2.4,u=a+Math.cos(alpha)*(.124+j*.042),w=b+Math.sin(alpha)*(.129+j*.042),g=ground(u,w),k=.32+rand()*.24
    if(type===0){
     cyl(stem,u,g+.088,w,.025,.204,.052);let cap=mesh(new T.SphereGeometry(.112,15,9,0,tau,0,pi*.552),caps[0],u,g+.181,w,rand()*.25,alpha,rand()*.16);cap.scale.y=.677
     cyl(stem,u,g+.172,w,.108,.012,.088,17)
    }else if(type===2){
     for(let n=0;n<7;n++)mesh(new T.SphereGeometry(.022,7,4),paper,u+Math.sin(n)*.032,g+k-.09+n*.013,w+Math.cos(n)*.032)
     pole(herbs,[u,g,w],[u,g+k,w],.007)
    }else if(type===4){
     cyl(woods[1],u,g+.06,w,.049,.126,.042,9)
     let f=mesh(new T.SphereGeometry(.055,10,6),woods[4],u,g+.132,w);f.scale.y=.43
    }else{
     pole(herbs,[u,g-.03,w],[u,g+k,w],.009)
     if(type==1){
      const fruit=mesh(new T.SphereGeometry(.081,13,8),caps[1],u,g+k-.073,w)
      fruit.scale.y=1.23
     }else for(let l=0;l<5;l++)mesh(new T.SphereGeometry(.026,8,6),caps[2],u+Math.cos(l)*.042,g+k-.098+l*.019,w+Math.sin(l)*.042)
    }
   }
   fruits.push(batch())
  }
  // Bright loose clusters of winter oyster fans, pitted morels and summer boletes.
  const seasonal=[fruits[0]]
  for(const season of [1,2,3]){
    const skin=standard([0,0xbeb5a4,0xae813e,0x835320][season])
    for(let j=0;j<6;j++){
      const theta=j*2.4,u=a+Math.cos(theta)*(.124+j*.042),w=b+Math.sin(theta)*(.129+j*.042),g=ground(u,w)
      const sc=.68+.41*Math.abs(Math.sin(i*j+theta))
      if(season===1||season===2&&i===6){
        if(j>3)continue
        cyl(dark,u,g+.084,w,.089,.198,.105,8)
        for(let f=0;f<4;f++){
          const e=theta+f*1.4,x=u+Math.cos(e)*.101,z=w+Math.sin(e)*.101
          const fan=mesh(new T.SphereGeometry(.129*sc,12,7),skin,x,g+.135+.031*f,z,0,-e,-.094*f)
          fan.scale.set(1.15,.24,.68)
           if(season===2){
            const foot=mesh(new T.SphereGeometry(.124*sc,14,8),stem,x,g+.126+.031*f,z,0,-e,-.094*f)
            foot.scale.set(1.16,.21,.67)
            for(let k=0;k<21;k++){
             const rr=.88*Math.sqrt((k+.8)/21),a=k*2.4
             const fleck=mesh(new T.SphereGeometry(.007*sc,5,3),woods[5],x,g+.135+.031*f,z,0,-e,-.094*f)
             fleck.translateX(.139*rr*sc*Math.cos(a));fleck.translateZ(.08*rr*sc*Math.sin(a))
             fleck.translateY(.03*sc*Math.sqrt(1-rr*rr));fleck.scale.set(1.23,.62,.59)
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
    seasonal.push(batch())
  }
  patches.push({bush,fruits,seasonal})
 }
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
   scaffold.visible=['wall','beam','gutter','home','roof'].some(k=>s.build['A'+k]<8)
   const baked=/bread|cake|biscuit|tart|castagna|toast|crepe|focaccia|crostata|torta|loaf|taralli/i.test(s.dish||'')&&!/soup/i.test(s.dish)
   const infusion=/tea|cordial|infusion|syrup/i.test(s.dish||'')
   tea.visible=s.served===s.day&&infusion
   tart.visible=s.served===s.day&&baked
   serving.visible=s.served===s.day&&!infusion&&!baked
   bucket.visible=false;aggregate.visible=(s.gravel||0)>0
   for(const m of cart.children)if(gravel.includes(m.material))m.visible=!aggregate.visible
   panel.rotation.x=s.aligned===s.day?(-.689+Math.cos((s.day-8)*pi/16)*.25):-.78
   linen.emissiveIntensity=.074+night*.137;lights.forEach(([l,p])=>l.intensity=p*(1+night*1.66+(s.aligned===s.day?1:0)))
   const charged=s.aligned===s.day
   reading.intensity=charged?.875*night:0
   led.emissiveIntensity=charged?.39+2.7*night:0
   snowCap.visible=snow>.36&&s.cleared!==s.day
   patches.forEach(({bush,fruits,seasonal},i)=>{
    const herb=harvest[climate(s).index][i]
    const kind=/mushroom|chanterelle|porcin|bolet|morel|shanks|truffle|dryad/i.test(herb)?0:/thyme|garlic|nettle|sorrel|balm|mint|chiv|leaf|leaves|bay|sage|savory|fiddle|fennel|oregano|marjoram|dandelion|violet|flower|primrose/i.test(herb)?2:/nut|mast/i.test(herb)?4:/quince|pear|apple|plum|apricot|medlar|persimmon/i.test(herb)?1:3
    bush.visible=kind!==0
    fruits.forEach((f,j)=>f.visible=s.harvest[i]!==s.day&&j===kind)
    seasonal.forEach((f,j)=>f.visible=s.harvest[i]!==s.day&&kind===0&&j===climate(s).index)
   })
 }
}
