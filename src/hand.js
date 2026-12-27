import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sweep,sculptDigit,gatherWool,yarn} from './sleeve.js'

// One hand that can close round anything. It wears the glove and sleeve of
// the working hands, but its joints move. x runs to the fingertips, y out of
// the back of the hand and z towards the little finger. The left hand is the
// same one seen in a mirror.
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,abs,min,max,hypot,exp,sqrt}=Math
const ramp=T.MathUtils.smoothstep,{clamp,lerp}=T.MathUtils

// Knuckle, bone lengths, radius at the four joints, and how far it fans out.
export const digits=[
 {at:V(.0885,.0030,-.0275),bones:[.0430,.0265,.0240],r:[.0108,.0098,.0090,.0080],fan:-.075},
 {at:V(.0940,.0045,-.0050),bones:[.0465,.0300,.0245],r:[.0110,.0101,.0092,.0082],fan:-.012},
 {at:V(.0890,.0034,.0172),bones:[.0430,.0280,.0243],r:[.0105,.0096,.0088,.0078],fan:.05},
 {at:V(.0790,.0002,.0376),bones:[.0335,.0210,.0218],r:[.0094,.0084,.0078,.0069],fan:.125}
]
export const thumb={at:V(.0170,-.0075,-.0230),bones:[.0460,.0340,.0290],r:[.0150,.0122,.0112,.0098]}
// Three angles to a finger. The thumb adds its swing at the wrist: how far it
// stands out and how far round it comes to face the fingers.
export const JOINTS=15
export const poses={
 rest:[.24,.42,.22, .30,.48,.25, .36,.54,.28, .42,.58,.3, .30,.30,.62],
 open:[.02,.10,.06, .03,.12,.07, .05,.14,.08, .08,.16,.09, .02,.06,.95],
 flat:[-.03,.05,.03, -.02,.05,.03, -.02,.06,.03, 0,.07,.04, .05,.05,.70],
 fist:[1.30,1.72,1.0, 1.36,1.76,1.02, 1.40,1.76,1.02, 1.42,1.70,1.0, .75,.85,.55],
 point:[.10,.12,.08, 1.12,1.55,.85, 1.22,1.60,.9, 1.28,1.56,.9, .62,.62,.50]
}
// Bend zones are as long as the flesh is thick, so the inside of a joint
// folds without crossing itself.
const zone=[.0135,.0092,.0074]
// Where the bone is measured near the knuckle, and how many rings of a finger
// can meet its neighbours.
const CORE=[-.0171,-.004,.009,.026],ROOTS=30,PALM=48

function finger(n){
 const {bones:[a,b,c],r}=digits[n],L=a+b+c
 const map=[[0,-.017],[.13,0],[.40,a],[.64,a+b],[.705,a+b+.0085],[.80,a+b+.0145],[.889,L-.0045],[.95,L-.0013],[1,L]]
 const rows=[],K=22
 for(let i=0;i<=K;i++){
  const t=i/K,j=max(1,map.findIndex(m=>m[0]>=t-1e-9)),[t0,x0]=map[j-1],[t1,x1]=map[j]
  const x=lerp(x0,x1,(t-t0)/(t1-t0))
  // Fuller over each joint and the pad, a little waisted between them.
  const base=x<a?lerp(r[0],r[1],max(0,x)/a):x<a+b?lerp(r[1],r[2],(x-a)/b):lerp(r[2],r[3],(x-a-b)/c)
  const knuckle=.045*exp(-(((x-a)/.0065)**2))+.03*exp(-(((x-a-b)/.005)**2))+.05*exp(-(((x-L+.0105)/.006)**2))-.05*exp(-(((x-a*.55)/.011)**2))
  const e=L-x,R=.0088,tip=e<R?sqrt(max(0,1-(1-e/R)**2)):1
  // Behind the knuckle it narrows and stays under the skin and the wool.
  const w=max(.00008,base*(1+knuckle)*tip*lerp(.45,1,ramp(x,-.018,-.002)))
  rows.push([x,0,-.0005*tip,w*1.02,w*(.97-.05*ramp(x,a+b+.004,L)),.84+.15*ramp(t,.05,.3)])
 }
 // The knuckle belongs to the back of the hand, so it has no crease of its
 // own and wears the colour of the skin around it.
 const g=sculptDigit(sweep(rows,72,20),20,[.40,.64],n,'cup')
 g.rotateX(-PI/2)
 matt(g,x=>1-ramp(x,-.002,.021))
 return g
}
// One even tone for the skin round the knuckles, a little darker inside.
function matt(g,part){
 const {color:c,normal:n,position:p}=g.attributes
 for(let i=0;i<c.count;i++){
  const w=part(p.getX(i));if(w<=0)continue
  const l=.80-.10*ramp(-n.getY(i),0,.9);c.setXYZ(i,lerp(c.getX(i),l,w),lerp(c.getY(i),l*.985,w),lerp(c.getZ(i),l*.975,w))
 }
}
function thumbFinger(){
 const {bones:[a,b,c],r}=thumb,L=a+b+c
 const map=[[0,.012],[.395,a],[.62,a+b],[.78,a+b+.0125],[.9,L-.0062],[.96,L-.0016],[1,L]]
 const rows=[],K=20
 for(let i=0;i<=K;i++){
  const t=i/K,j=max(1,map.findIndex(m=>m[0]>=t-1e-9)),[t0,x0]=map[j-1],[t1,x1]=map[j]
  const x=lerp(x0,x1,(t-t0)/(t1-t0)),base=x<a?lerp(r[0],r[1],x/a):x<a+b?lerp(r[1],r[2],(x-a)/b):lerp(r[2],r[3],(x-a-b)/c)
  const swell=.05*exp(-(((x-a-b)/.007)**2))+.10*exp(-(((x-L+.0135)/.0085)**2))-.03*exp(-(((x-a-.017)/.01)**2))
  const e=L-x,R=.0115,tip=e<R?sqrt(max(0,1-(1-e/R)**2)):1,w=max(.00008,base*(1+swell)*tip)
  // The last joint broadens and flattens towards the nail.
  const pad=ramp(x,a+b+.004,a+b+.016)
  rows.push([x,0,0,w*lerp(1,.9,pad),w*lerp(1.02,1.08,pad),.86+.12*ramp(t,.3,.5)])
 }
 const g=sweep(rows,72,22)
 // The sculpting takes the back of the thumb to lie at this angle.
 const lean=Math.atan2(.56,.84);g.rotateX(lean);sculptDigit(g,22,[.395,.62],4,'cup');g.rotateX(-lean)
 return g
}
// The nail is laid on the finished flesh, so that its edges sink in all round
// and never stand off, however the thumb is turned.
const NAIL=.0172
function thumbNail(flesh){
 const p=flesh.attributes.position,W=23,at=thumb.bones[0]+thumb.bones[1]+NAIL,A=26,B=20,xyz=[],rgb=[],ix=[]
 const centre=[];for(let i=0;i<p.count;i+=W)centre.push(p.getX(i))
 // How far out the flesh lies at this place and angle from the back.
 const out=(x,th)=>{
  let i=centre.findIndex(c=>c>=x);if(i<1)i=centre.length-1
  const far=r=>{let best=9,d=0;for(let j=0;j<W-1;j++){const k=r*W+j,y=p.getY(k),z=p.getZ(k),e=abs(Math.atan2(sin(Math.atan2(z,y)-th),cos(Math.atan2(z,y)-th)));if(e<best){best=e;d=hypot(y,z)}}return d}
  return lerp(far(i-1),far(i),clamp((x-centre[i-1])/max(1e-6,centre[i]-centre[i-1]),0,1))
 }
 for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){
  const u=i/A*2-1,v=j/B*2-1,half=(.86-.10*ramp(u,.2,1))*(1-.20*ramp(-u,.35,1)),x=at+u*.0080-.0022*v*v*(u<0?-.5:1)
  const edge=max(abs(u),abs(v)),th=v*half,r=out(x,th)+lerp(.00062,-.00075,ramp(edge,.84,1))+.0002*(1-v*v)
  xyz.push(x-at,cos(th)*r,sin(th)*r)
  // A pale moon at the root and a worn ivory edge in front.
  const moon=1-ramp(u+.45*v*v,-.72,-.50),worn=ramp(u-.10*v*v,.66,.80),l=.86+.05*(1-abs(v))+.02*sin(23*v)
  rgb.push(l+.10*moon+.10*worn,l+.17*moon+.27*worn,l+.18*moon+.28*worn)
  if(i&&j){const k=i*(B+1)+j,o=k-B-1;ix.push(o-1,k-1,o,o,k-1,k)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals()
 if(g.attributes.normal.getY((B+1)*(A>>1)+(B>>1))<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix);g.computeVertexNormals()}
 return g
}
// The knuckles lie on a slant and an arch, not on a straight line.
function settlePalm(g){
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),k=ramp(x,.03,.085)
  p.setXYZ(i,x-k*(.0125*max(0,z/.045)**1.3+.0035*max(0,-z/.045)),p.getY(i)-k*.0042*(z/.045)**2,z)
 }
 g.computeVertexNormals();return g
}
function seam(g,sides){
 // Join the normals where the tube closes on itself.
 const n=g.attributes.normal,w=sides+1,a=V(),b=V()
 for(let i=0;i<n.count;i+=w){a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,i+sides)).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i+sides,a.x,a.y,a.z)}
 return g
}
function glove(){
 const g=sweep([
  [-.030,0,0,.0235,.0285,.72],[-.018,0,0,.0245,.0300,.84],[-.004,-.0005,0,.0243,.0322,.93],[.012,-.0012,0,.0242,.0362,.98],
  [.028,-.0015,.0004,.0240,.0408,1],[.044,-.0008,.0012,.0232,.0440,1],[.058,0,.002,.0216,.0455,1],[.068,.0008,.0024,.0202,.0452,.99],
  [.075,.0012,.0026,.0192,.0444,.95],[.080,.0016,.0026,.0180,.0432,.86],[.083,.0018,.0026,.0160,.0412,.62]
 ],44,56)
 gatherWool(g,56)
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,.53+uv.getY(i)*.43)
 return seam(settlePalm(g),56)
}
function palmSkin(){
 const g=sweep([
  [.058,0,.002,.0150,.0390,.42],[.070,.0008,.0025,.0156,.0402,.5],[.080,.0014,.0026,.0152,.0400,.62],[.087,.0018,.0026,.0138,.0384,.8],
  [.093,.0018,.0026,.0112,.0350,.84],[.0975,.0016,.0024,.0074,.0290,.78],[.0995,.0014,.0022,.0036,.0200,.72],[.1003,.0014,.0022,.0001,.0001,.7]
 ],30,PALM)
 seam(settlePalm(g),PALM);matt(g,x=>ramp(x,.081,.089));return g
}
function gusset(){
 const g=sweep([
  [-.014,0,.002,.0110,.0130,.62],[-.004,0,.0015,.0180,.0200,.84],[.010,0,.001,.0192,.0212,.97],[.024,0,.0004,.0180,.0192,1],
  [.034,0,0,.0162,.0170,1],[.0405,0,0,.0154,.0160,.93],[.0440,0,0,.0160,.0166,1],[.0470,0,0,.0158,.0163,.92],[.0486,0,0,.0144,.0149,.7],[.0484,0,0,.0128,.0133,.42]
 ],30,36)
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.42,.53+uv.getY(i)*.17)
 return g
}

// The sleeve goes on in the same yarn: single light stitches scattered over
// the green, the way mountain jerseys are knitted, and a band of stars above
// the elbow. A hundred and twenty rows, wrist at the bottom.
let jersey
function sleeveYarn(){
 if(jersey)return jersey
 const c=document.createElement('canvas'),W=768,H=1536,ROWS=120;c.width=W;c.height=H
 const q=c.getContext('2d');let seed=8123
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 q.fillStyle='#243d3a';q.fillRect(0,0,W,H);q.lineCap='round'
 const star=['0001000','0101010','0011100','1110111','0011100','0101010','0001000'],at=62
 for(let i=0;i<72;i++)for(let j=-1;j<=ROWS;j++){
  const x=(i+.5)*W/72,y=j*12.8,r=ROWS-1-j,b=r-at
  const line=r===4||r===6||b===-6||b===-4||b===12||b===14
  const gold=(b===-2||b===10)&&i%3===0||b===4&&i%9===8
  const motif=b>=1&&b<8&&star[b-1][i%9]==='1'
  // Every sixth stitch in every fifth row, each row half a step along.
  const louse=(r>8&&r<at-9||r>at+18)&&r%5===2&&(i+(r%10>4?3:0))%6===1
  const paint=gold?'#bd642b':line||motif||louse?'#f3d7a0':b>-4&&b<12?'#203d38':'#37584d'
  for(const d of [-1,1]){
   q.beginPath();q.moveTo(x+d*3.85,y-2);q.quadraticCurveTo(x+d*4,y+4,x+d*.83,y+10)
   q.globalAlpha=.9;q.strokeStyle='#14201a';q.lineWidth=6;q.stroke()
   q.strokeStyle=paint;q.lineWidth=4.78;q.stroke()
   q.globalAlpha=.12+rand()*.17;q.strokeStyle='#fff1cc';q.lineWidth=2;q.stroke()
  }
 }
 for(let i=0;i<64000;i++){const x=rand()*W,y=rand()*H;q.globalAlpha=.13*rand();q.fillStyle=i%2?'#fff2ce':'#110c00';q.fillRect(x,y,1.2,1+rand()*7)}
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 // The cuff ends its own sheet at one, where this one begins.
 map.repeat.y=.5;map.offset.y=-.5
 return jersey=map
}

let kit
function materials(){
 if(kit)return kit
 const map=yarn(),plain=sleeveYarn()
 return kit={
  skin:new T.MeshStandardMaterial({color:0xc6876c,vertexColors:true,roughness:.74}),
  nail:new T.MeshStandardMaterial({color:0xd9947d,vertexColors:true,roughness:.43}),
  knit:new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0018,roughness:.95,side:T.DoubleSide,vertexColors:true}),
  jersey:new T.MeshStandardMaterial({map:plain,bumpMap:plain,bumpScale:.0018,roughness:.95,side:T.DoubleSide,vertexColors:true})
 }
}
let cast
function shapes(){
 if(cast)return cast
 const parts=[palmSkin(),...digits.map((_,n)=>finger(n)),thumbFinger()],skin=mergeGeometries(parts)
 const wool=[glove(),gusset()],knit=mergeGeometries(wool)
 const spans=parts.map(g=>g.attributes.position.count)
 return cast={skin,knit,spans,wool:wool.map(g=>g.attributes.position.count),nail:thumbNail(parts[5])}
}

// ── Kinematics ─────────────────────────────────────────────────────────
// Frame of the thumb for its two swing angles. out: 0 beside the index
// finger, 1 at right angles. round: 0 in the plane of the palm, 1.5 facing it.
const tx=V(),ty=V(),tz=V(),thumbBasis=new T.Matrix4()
export function thumbFrame(spread,round,q){
 const o=spread,c=cos(round),s=sin(round)
 tx.set(cos(o),-sin(o)*s,-sin(o)*c).normalize()
 // Its nail looks away from whatever it closes on.
 ty.set(-sin(o)*.35,cos(round*.62+.55),-sin(round*.62+.55)).addScaledVector(tx,-ty.dot(tx))
 ty.addScaledVector(tx,-ty.dot(tx)).normalize()
 tz.crossVectors(tx,ty)
 return q.setFromRotationMatrix(thumbBasis.makeBasis(tx,ty,tz))
}
const Q=new T.Quaternion(),P=V(),FAN=digits.map(d=>new T.Quaternion().setFromAxisAngle(V(0,1,0),-d.fan))
// Fingers draw together as they bend, and in a fist they lie side by side.
const SHUT=[.035,.008,-.022,-.062].map(a=>new T.Quaternion().setFromAxisAngle(V(0,1,0),-a))
const fanned=(n,bend,q)=>q.copy(FAN[n]).slerp(SHUT[n],clamp(bend*.72,0,1))
export const digitFrame=(n,a,q)=>n===4?thumbFrame(a[14],a[15]??.62,q):fanned(n,a[3*n],q)

// Centre line of one digit as points along its bones, for touching things.
// Writes [x,y,z,r]* in hand space: three to a bone, eight or nine in all.
export const BEADS=9
const spot=[.42,.76,1.0]
export function beads(n,a1,a2,a3,q,out){
 const d=n===4?thumb:digits[n],[l1,l2,l3]=d.bones
 let k=0,x=0,y=0,th=0
 const put=(px,py,r)=>{P.set(px,py,0).applyQuaternion(q).add(d.at);out[k++]=P.x;out[k++]=P.y;out[k++]=P.z;out[k++]=r}
 const bones=[l1,l2,l3-(n===4?.0095:.0078)],turns=n===4?[0,a1,a2]:[a1,a2,a3]
 for(let b=0;b<3;b++){
  th+=turns[b]
  for(let i=0;i<3;i++){const u=spot[i]*bones[b];put(x+cos(th)*u,y-sin(th)*u,lerp(d.r[b],d.r[b+1],spot[i])*(b===2?.96:.98))}
  x+=cos(th)*bones[b];y-=sin(th)*bones[b]
 }
 return out
}

export function buildHand(){
 const shape=shapes(),mat=materials()
 const root=new T.Group();root.name='Held hand'
 const own=g=>{const c=new T.BufferGeometry();for(const k of ['color','uv'])c.setAttribute(k,g.attributes[k]);c.setIndex(g.index)
  for(const k of ['position','normal'])c.setAttribute(k,new T.BufferAttribute(g.attributes[k].array.slice(),3).setUsage(T.DynamicDrawUsage));return c}
 const flesh=new T.Mesh(own(shape.skin),mat.skin),wool=new T.Mesh(own(shape.knit),mat.knit),nail=new T.Mesh(shape.nail,mat.nail)
 root.add(flesh,wool,nail)
 for(const m of [flesh,wool,nail]){m.frustumCulled=false;m.receiveShadow=true;m.userData.trim=true;m.userData.soft=true}
 const from=shape.skin.attributes,to=flesh.geometry.attributes,kFrom=shape.knit.attributes,kTo=wool.geometry.attributes
 const q=new T.Quaternion(),row=V(),bones=digits.map(()=>new Float32Array(12)),angles=new Float32Array(JOINTS+1).fill(99)
 // Carry each ring of flesh round the bend as a rigid slice.
 function bend(start,count,sides,d,frame,turns,joints,core){
  const src=from.position.array,sn=from.normal.array,dst=to.position.array,dn=to.normal.array,w=sides+1
  const e=frameMatrix(frame),A=d.at
  let px=0,py=0,last=0,began=false,mark=0
  for(let i=start;i<start+count;i+=w){
   // Rings keep their own x. The first few lie behind the joint.
   let s=0;for(let j=0;j<sides;j++)s+=src[3*(i+j)];s/=sides
   if(!began){px=s;last=s;began=true}
   const steps=2,h=(s-last)/steps
   for(let k=0;k<steps;k++){const th=angleAt(last+h*(k+.5),turns,joints);px+=cos(th)*h;py-=sin(th)*h}
   last=s
   // A few points of the bone near the knuckle, for joining it to the palm.
   if(core&&mark<4&&s>=CORE[mark]){core[3*mark]=A.x+e[0]*px+e[3]*py;core[3*mark+1]=A.y+e[1]*px+e[4]*py;core[3*mark+2]=A.z+e[2]*px+e[5]*py;mark++}
   const th=angleAt(s,turns,joints),c=cos(th),z=sin(th)
   for(let j=0;j<w;j++){
    const o=3*(i+j),u=src[o]-s,v=src[o+1],x=px+c*u+z*v,y=py-z*u+c*v,l=src[o+2]
    dst[o]=A.x+e[0]*x+e[3]*y+e[6]*l;dst[o+1]=A.y+e[1]*x+e[4]*y+e[7]*l;dst[o+2]=A.z+e[2]*x+e[5]*y+e[8]*l
    const nx=c*sn[o]+z*sn[o+1],ny=-z*sn[o]+c*sn[o+1],nz=sn[o+2]
    dn[o]=e[0]*nx+e[3]*ny+e[6]*nz;dn[o+1]=e[1]*nx+e[4]*ny+e[7]*nz;dn[o+2]=e[2]*nx+e[5]*ny+e[8]*nz
   }
  }
  row.set(px,py,last)
 }
 // Fingers grow out of the hand. Where two of them or a finger and the palm
 // come close, the skin between is drawn out into a web instead of a notch.
 const near=V(),WEB=.011
 function bone(c,r,x,y,z){
  let best=1e9
  for(let k=0;k<3;k++){
   const ax=c[3*k],ay=c[3*k+1],az=c[3*k+2],bx=c[3*k+3]-ax,by=c[3*k+4]-ay,bz=c[3*k+5]-az
   const u=clamp(((x-ax)*bx+(y-ay)*by+(z-az)*bz)/(bx*bx+by*by+bz*bz+1e-12),0,1),dx=x-ax-bx*u,dy=y-ay-by*u,dz=z-az-bz*u,d=hypot(dx,dy,dz)
   if(d<best){best=d;near.set(dx,dy,dz)}
  }
  near.divideScalar(best||1);return best-r
 }
 // The front of the palm as an egg, bent like settlePalm bends it.
 function heel(x,y,z){
  const w=z/.045,k=ramp(x,.03,.085),X=max(0,x+k*(.0125*max(0,w)**1.3+.0035*max(0,-w))-.086)/.0145,Y=(y+k*.0042*w*w-.0016)/.0142,Z=(z-.0026)/.0387
  const e=hypot(X,Y,Z)||1;near.set(X/.0145,Y/.0142,Z/.0387).normalize();return (e-1)*.0142/max(.37,near.y*near.y+near.x*near.x+near.z*near.z*.4)
 }
 function weld(){
  const p=to.position.array,n=to.normal.array
  // The palm itself never bends. Start again from its own shape.
  for(let i=3*8*(PALM+1),m=3*shape.spans[0];i<m;i++){p[i]=from.position.array[i];n[i]=from.normal.array[i]}
  let at=0
  for(let part=0;part<5;part++){
   const own=part-1,w=own<0?PALM+1:21,first=own<0?at+8*w:at,last=own<0?at+shape.spans[0]:at+ROOTS*w
   for(let v=first;v<last;v++){
    const o=3*v,x=p[o],y=p[o+1],z=p[o+2],i=(v-at)/w|0,fade=ramp(x,.079,.089)*(own<0?1:1-ramp(i,ROOTS*.55,ROOTS-1));if(fade<=0)continue
    let mx=0,my=0,mz=0,nx=n[o],ny=n[o+1],nz=n[o+2]
    for(let f=-1;f<4;f++){
     if(f===own||own>=0&&f>=0&&abs(f-own)>1)continue
     const d=f<0?heel(x,y,z):bone(bones[f],digits[f].r[0]*.97,x,y,z),h=(1-abs(d)/WEB)*(d>-WEB?1:0);if(h<=0)continue
     // The slope of both skins agrees where they meet.
     const s=h*h*WEB*.25*fade,k=h/(2-h),u=fade*(d>0?h*.5:1-h*.5)
     mx+=s*(n[o]+k*near.x);my+=s*(n[o+1]+k*near.y);mz+=s*(n[o+2]+k*near.z)
     nx+=(near.x-nx)*u;ny+=(near.y-ny)*u;nz+=(near.z-nz)*u
    }
    const m=hypot(mx,my,mz),c=m>.0034?.0034/m:1,l=hypot(nx,ny,nz)||1
    p[o]=x+mx*c;p[o+1]=y+my*c;p[o+2]=z+mz*c;n[o]=nx/l;n[o+1]=ny/l;n[o+2]=nz/l
   }
   at+=shape.spans[part]
  }
 }
 const e9=new Float32Array(9),m4=new T.Matrix4()
 function frameMatrix(f){const e=m4.makeRotationFromQuaternion(f).elements;e9[0]=e[0];e9[1]=e[1];e9[2]=e[2];e9[3]=e[4];e9[4]=e[5];e9[5]=e[6];e9[6]=e[8];e9[7]=e[9];e9[8]=e[10];return e9}
 const t3=[0,0,0],j3=[0,0,0]
 function angleAt(s,turns,joints){
  let th=0
  for(let k=0;k<3;k++)if(turns[k]){const w=zone[k];th+=turns[k]*ramp(s,joints[k]-w,joints[k]+w)}
  return th
 }
 // a: fifteen joint angles and, last, how far round the thumb has come.
 function pose(a){
  let same=true
  for(let i=0;i<=JOINTS;i++)if(abs(angles[i]-(a[i]??.62))>4e-4){same=false;break}
  if(same)return false
  for(let i=0;i<=JOINTS;i++)angles[i]=a[i]??.62
  let at=shape.spans[0]
  for(let n=0;n<4;n++){
   const d=digits[n]
   t3[0]=angles[3*n];t3[1]=angles[3*n+1];t3[2]=angles[3*n+2]
   j3[0]=0;j3[1]=d.bones[0];j3[2]=d.bones[0]+d.bones[1]
   bend(at,shape.spans[n+1],20,d,fanned(n,angles[3*n],q),t3,j3,bones[n]);at+=shape.spans[n+1]
  }
  weld()
  thumbFrame(angles[14],angles[15],q)
  t3[0]=0;t3[1]=angles[12];t3[2]=angles[13];j3[0]=0;j3[1]=thumb.bones[0];j3[2]=thumb.bones[0]+thumb.bones[1]
  bend(at,shape.spans[5],22,thumb,q,t3,j3)
  // The knitted thumb opening swings with the ball of the thumb.
  const e=frameMatrix(q),s=kFrom.position.array,n=kFrom.normal.array,d=kTo.position.array,dn=kTo.normal.array
  for(let i=shape.wool[0];i<shape.wool[0]+shape.wool[1];i++){
   const o=3*i,x=s[o],y=s[o+1],z=s[o+2],u=n[o],v=n[o+1],w=n[o+2]
   d[o]=thumb.at.x+e[0]*x+e[3]*y+e[6]*z;d[o+1]=thumb.at.y+e[1]*x+e[4]*y+e[7]*z;d[o+2]=thumb.at.z+e[2]*x+e[5]*y+e[8]*z
   dn[o]=e[0]*u+e[3]*v+e[6]*w;dn[o+1]=e[1]*u+e[4]*v+e[7]*w;dn[o+2]=e[2]*u+e[5]*v+e[8]*w
  }
  // Measured back from the tip, which the bent flesh has just reached.
  const th=angles[12]+angles[13],back=thumb.bones[0]+thumb.bones[1]+NAIL-row.z
  P.set(row.x+cos(th)*back,row.y-sin(th)*back,0)
  nail.position.copy(P.applyQuaternion(q)).add(thumb.at)
  nail.quaternion.copy(q).multiply(Q.setFromAxisAngle(ZED,-th))
  to.position.needsUpdate=to.normal.needsUpdate=kTo.position.needsUpdate=kTo.normal.needsUpdate=true
  return true
 }
 const ZED=V(0,0,1)
 pose([...poses.rest,.62])
 return {root,pose,angles,meshes:[flesh,wool,nail]}
}

// ── The arm ──────────────────────────────────────────────────────────────
// Two bones that never change their length, in metres. The hand comes on top.
export const FORE=.27,UPPER=.30
// Where the elbow lies between a wrist and a shoulder. It never quite
// straightens, so it can always be seen, and it keeps to the side of pole.
// What the shoulder cannot do is left to the upper arm, outside the view.
export function elbowOf(wrist,shoulder,pole,out){
 const x=shoulder.x-wrist.x,y=shoulder.y-wrist.y,z=shoulder.z-wrist.z,d=max(.05,hypot(x,y,z))
 const a=clamp((FORE*FORE-UPPER*UPPER+d*d)/(2*d),-.08,.258),h=sqrt(FORE*FORE-a*a)
 const k=(pole.x*x+pole.y*y+pole.z*z)/(d*d),px=pole.x-x*k,py=pole.y-y*k,pz=pole.z-z*k,m=h/(hypot(px,py,pz)||1)
 return out.set(wrist.x+x/d*a+px*m,wrist.y+y/d*a+py*m,wrist.z+z/d*a+pz*m)
}
// Rings of the sleeve, from inside the glove to past the elbow. They stand
// close where the wool gathers. The rest are spread over the upper arm.
const RINGS=[0,.003,.006,.010,.014,.018,.023,.029,.036,.044,.052,.060,.068,.076,.085,.095,.107,.121,.136,.151,.166,.179],BENT=RINGS.length
for(let s=.187;s<.372;s+=.0078)RINGS.push(s)
const KNEE=RINGS.length,LAST=KNEE+11
// Radius of the wool along the arm: narrow above the cuff, full below the
// elbow, and wide enough above it to be pulled over a shirt.
const girth=s=>.0355+.0185*ramp(s,.09,.215)+.0055*ramp(s,.31,.50)

// The sleeve is drawn afresh each frame in the space of the camera. Rings
// keep a parallel frame so the pattern never twists.
export function buildSleeve(){
 const N=LAST,K=32,W=K+1,count=(N+1)*W
 const g=new T.BufferGeometry(),p=new Float32Array(count*3),n=new Float32Array(count*3),c=new Float32Array(count*3),uv=new Float32Array(count*2),ix=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=K;j++){
  uv[2*(i*W+j)]=j/K
  if(i&&j){const k=i*W+j;ix.push(k-W-1,k-W,k,k-W-1,k,k-1)}
 }
 for(const [name,arr,size] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(arr,size).setUsage(T.DynamicDrawUsage))
 g.setIndex(ix)
 // The cuff wears the band of the glove, everything above it the jersey.
 const cut=RINGS.findIndex(s=>.627+s*3.74>=1)*K*6
 g.addGroup(0,cut,0);g.addGroup(cut,ix.length-cut,1)
 const mat=materials(),mesh=new T.Mesh(g,[mat.knit,mat.jersey]);mesh.name='Held sleeve'
 mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.userData.trim=true;mesh.userData.soft=true
 const cs=new Float32Array(W),sn=new Float32Array(W);for(let j=0;j<=K;j++){cs[j]=cos(2*PI*j/K);sn[j]=sin(2*PI*j/K)}
 const lean=new Float32Array(N+1),d1=V(),d2=V(),mid=V(),on=V(),axis=V(),u=V(),v=V(),inner=V()
 let a,joint,back,l1=0,l2=0
 function along(s,out){
  const r=min(.062,l1*.4,l2*.4)
  if(s<l1-r)out.copy(a).addScaledVector(d1,s)
  else if(s>l1+r)out.copy(joint).addScaledVector(d2,s-l1)
  else{const k=(s-l1+r)/(2*r);out.copy(joint).addScaledVector(d1,-r*(1-k)**2).addScaledVector(d2,r*k*k)}
  // It leaves the glove the way the hand points.
  const w=s*exp(-((s/.072)**2));return out.addScaledVector(back,w).addScaledVector(d1,-w)
 }
 // wrist and its two directions, elbow and shoulder, all in camera space.
 // lead brings the arm nearer in depth without moving it in the picture:
 // reaching over a table it must not be cut by the edge of the board.
 function draw(wrist,behind,top,elbow,shoulder,lead=0){
  a=wrist;joint=elbow;back=behind
  l1=d1.subVectors(elbow,wrist).length();d1.divideScalar(l1||1)
  l2=d2.subVectors(shoulder,elbow).length();d2.divideScalar(l2||1)
  // Nought when the arm is straight, one when it is bent square.
  const crook=ramp(1-d1.dot(d2),.02,.8),end=l1+max(l2,.14)+.03
  inner.subVectors(d2,d1);u.copy(top)
  for(let i=0;i<=N;i++){
   const s=i<KNEE?RINGS[i]:RINGS[KNEE-1]+(end-RINGS[KNEE-1])*(i-KNEE+1)/(N-KNEE+1)
   along(s,mid);axis.copy(along(s+.004,on)).sub(mid).normalize()
   lean[i]=1-.36*lead*ramp(s,.02,.10)
   v.crossVectors(axis,u).normalize();u.crossVectors(v,axis).normalize()
   // The cuff starts inside the glove, rolls back once, then widens.
   const turn=ramp(s,.001,.014),wool=ramp(s,.060,.092),roll=.0021*exp(-(((s-.017)/.0055)**2)),fold=exp(-(((s-.071)/.0075)**2))
   // Loose wool pushed up behind the ribbing lies in two soft rolls.
   const slack=.0030*exp(-(((s-.094)/.010)**2))+.0018*exp(-(((s-.121)/.011)**2))
   const rad=lerp(.0215+.0135*turn+roll,girth(s)+slack,wool)
   const e=s-l1,near=exp(-((e/.070)**2)),iu=inner.dot(u),iv=inner.dot(v),im=hypot(iu,iv)||1
   const yarnV=.627+s*3.74
   for(let j=0;j<=K;j++){
    const k=i*W+j,h=2*PI*j/K,cu0=cs[j],sv0=sn[j]
    // One on the inside of the elbow, minus one over the point of it.
    const side=(cu0*iu+sv0*iv)/im,turnto=(sv0*iu-cu0*iv)/im,in0=max(0,side),out0=max(0,-side)
    // Folds crowd into the crook, run round the sleeve in a slant and die
    // away over the elbow, where the wool is stretched smooth.
    const slant=e/.0265+.55*turnto*(1+.5*turnto),ridge=abs(cos(PI*slant))
    const crease=near*(.16+.84*in0*in0)*(.30+.70*crook)*wool,pleat=(ridge-.62)*.0125*crease
    const drape=wool*(.0016*sin(2*h+s*31+1.1)+.0012*sin(3*h-s*44))*(1-.7*near)
    const point=.0065*crook*exp(-((e/.034)**2))*out0*out0
    // It hangs a little below the arm inside it.
    const sag=wool*.0032*max(0,-(u.y*cu0+v.y*sv0))
    const rib=.016*cos(15*h)*(1-wool)
    const r=rad*(1+rib)-.0028*fold+pleat+drape+point+sag,wide=ramp(s,0,.13)
    // Broader than deep at the wrist, like the arm inside it.
    const cu=cu0*r*lerp(.87,.98,wide),cv=sv0*r*lerp(1.07,1.02,wide)
    p[3*k]=mid.x+u.x*cu+v.x*cv;p[3*k+1]=mid.y+u.y*cu+v.y*cv;p[3*k+2]=mid.z+u.z*cu+v.z*cv
    const light=(.46+.52*turn-.26*fold)*(.93+.07*cu0)*(1-crease*(.52*(1-ridge)**1.4+.10*in0))
    c[3*k]=c[3*k+1]=c[3*k+2]=light;uv[2*k+1]=yarnV
   }
  }
  // Normals from the grid itself, so nothing is allocated.
  for(let i=0;i<=N;i++)for(let j=0;j<K;j++){
   const k=i*W+j,r=i*W+(j+1),l=i*W+(j+K-1)%K,f=min(N,i+1)*W+j,s=max(0,i-1)*W+j
   const ax=p[3*r]-p[3*l],ay=p[3*r+1]-p[3*l+1],az=p[3*r+2]-p[3*l+2],bx=p[3*f]-p[3*s],by=p[3*f+1]-p[3*s+1],bz=p[3*f+2]-p[3*s+2]
   let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax;const m=hypot(x,y,z)||1
   x/=m;y/=m;z/=m
   if(x*(p[3*k]-p[3*((k-j)+(j+K/2)%K)])+y*(p[3*k+1]-p[3*((k-j)+(j+K/2)%K)+1])+z*(p[3*k+2]-p[3*((k-j)+(j+K/2)%K)+2])<0){x=-x;y=-y;z=-z}
   n[3*k]=x;n[3*k+1]=y;n[3*k+2]=z
   if(!j){const e=k+K;n[3*e]=x;n[3*e+1]=y;n[3*e+2]=z}
  }
  if(lead>.01)for(let i=0,k=0;i<=N;i++)for(let j=0;j<=K;j++,k+=3){p[k]*=lean[i];p[k+1]*=lean[i];p[k+2]*=lean[i]}
  for(const k of ['position','normal','color','uv'])g.attributes[k].needsUpdate=true
 }
 return {mesh,draw}
}
