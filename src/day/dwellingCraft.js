import * as T from 'three'
import {roofButton} from './highRoofCraft.js'
import {ground} from '../site.js'
import {bench,charges,DOORS,position} from './dwellingPlan.js'

// Roughness is shared across the yard. The same fine pores run long down
// a length of timber, sit square on end grain and break over a stone's edge.
const {sin,cos,PI,max,min,hypot,abs}=Math,TAU=2*PI
export const oak=0x986642,sap=0xc49968,cut=0xdbbb8c,iron=0x514a44,old=0x7c7060,
 rock=0x77756e,felt=0x445b66,hemp=0xb69a6c,milk=0xddd2b5,red=0x883f2b
export const dice=n=>()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296
export function shop(game){
 const n=128,r=dice(255),bytes=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=TAU*x/n,v=TAU*y/n,h=205+11*sin(7*v+sin(3*u))+
   8*sin(23*v+sin(3*u)+sin(v-u))+10*sin(17*u+13*v)*sin(19*v-u)+38*(r()-.5)
  const i=(y*n+x)*4
  bytes[i]=bytes[i+1]=bytes[i+2]=h;bytes[i+3]=255
 }
 const pores=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 pores.wrapS=pores.wrapT=T.RepeatWrapping;pores.generateMipmaps=true
 pores.minFilter=T.LinearMipmapLinearFilter;pores.magFilter=T.LinearFilter;pores.needsUpdate=true
 const mat=opt=>{const m=new T.MeshStandardMaterial({vertexColors:true,...opt});game.dress(m);return m}
 const dry=mat({map:pores,bumpMap:pores,bumpScale:.0018,roughness:.87,side:T.DoubleSide})
 const glass=mat({transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.28,roughness:.18,metalness:.12})
 return {dry,glass,dispose(){dry.dispose();glass.dispose();pores.dispose()}}
}
const V=(a,b,c)=>new T.Vector3(a,b,c)
const one=new T.Color()
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function clear(root){
 for(const child of [...root.children]){child.removeFromParent();child.geometry?.dispose()}
}
export function batch(seed=11){
 const r=dice(seed),fresh=()=>({p:[],c:[],uv:[]}),body=fresh(),light=fresh()
 let g=body,local=null
 function within(p,draw){
  const old=local
  local=old?{at:position(old,...p.at),yaw:old.yaw+p.yaw}:p
  draw()
  local=old
 }
 function vertex(a,k,v,u,w){
  if(local)a=position(local,...a)
  const c=one.setHex(k)
  g.p.push(...a);g.c.push(c.r*v,c.g*v,c.b*v);g.uv.push(u,w)
 }
 function quad(a,b,c,d,k,v=1,u=3,w=3){
  const X=dist(a,b)*u,Y=dist(a,d)*w,o=r()*7,t=r()*5
  vertex(a,k,v*.96,o,t);vertex(b,k,v,o+X,t);vertex(d,k,v,o,t+Y)
  vertex(b,k,v,o+X,t);vertex(c,k,v*1.04,o+X,t+Y);vertex(d,k,v,o,t+Y)
 }
 function grainFace(a,b,c,d,k,v){
  // On long faces the pores follow the fibre. Keep the cross section
  // near full resolution while stretching the grain down the stave.
  const X=dist(a,b)*8,Y=dist(a,d)*.68,o=r()*7,t=r()*5
  vertex(a,k,v*.96,o,t);vertex(b,k,v,o,t+X);vertex(d,k,v,o+Y,t)
  vertex(b,k,v,o,t+X);vertex(c,k,v*1.04,o+Y,t+X);vertex(d,k,v,o+Y,t)
 }
 function fan(a,b,mid,k,v){vertex(a,k,v,0,0);vertex(b,k,v*.94,.4,0);vertex(mid,k,v*.82,.17,.19)}
 function pane(a,b,c,d){
  g=light;quad(a,b,c,d,0xb6d0c8)
  // A skim of imperfect crown glass along the puttied edge.
  const blend=(a,b,k)=>a.map((x,i)=>x*(1-k)+b[i]*k)
  quad(blend(a,b,.03),blend(a,b,.064),blend(d,c,.14),blend(d,c,.071),0xe9f3f0)
  g=body
 }
 function box(x,y,z,w,h,d,k,v=1){
  const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,m=z-d/2,n=z+d/2
  const A=[a,l,m],B=[b,l,m],C=[b,l,n],D=[a,l,n],E=[a,t,m],F=[b,t,m],G=[b,t,n],H=[a,t,n]
  quad(D,C,G,H,k,v);quad(B,A,E,F,k,v*.91);quad(A,D,H,E,k,v*.81)
  quad(C,B,F,G,k,v*.84);quad(H,G,F,E,k,v*1.04);quad(A,B,C,D,k,v*.64)
 }
 // A polygonal stave along any two endpoints. Its two worn arrises catch
 // the light separately. Long thin tool marks stop short of the ends.
 function shaft(a,b,w,h,k,sides,grain=0){
  const u=V(...b).sub(V(...a)),len=u.length()
  if(len<.0001||w<=0||h<=0)return
  u.normalize()
  const e=V(0,abs(u.y)>.92?0:1,abs(u.y)>.92?1:0).cross(u).normalize()
  const top=u.clone().cross(e)
  const xyz=(o,x,y,s=0)=>[o[0]+x*e.x+y*top.x+u.x*s,o[1]+x*e.y+y*top.y+u.y*s,o[2]+x*e.z+y*top.z+u.z*s]
  const x=w/2,y=h/2,d=min(x*.26,y*.26,.007)
  const rings=sides?Array.from({length:sides},(_,i)=>[x*cos(TAU*i/sides),y*sin(TAU*i/sides)]):
   [[x-d,-y],[x,-y+d],[x,y-d],[x-d,y],[-x+d,y],[-x,y-d],[-x,-y+d],[-x+d,-y]]
  for(let i=0;i<rings.length;i++){
   const [X,Y]=rings[i],[U,W]=rings[(i+1)%rings.length]
   const A=xyz(a,X,Y),B=xyz(a,U,W),C=xyz(b,U,W),D=xyz(b,X,Y)
   const edge=!sides&&i%2===0
   const hue=(.9+.14*r())*(edge?1.23:1)
   if(grain)grainFace(A,B,C,D,k,hue);else quad(A,B,C,D,k,hue)
   fan(B,A,a,k,.9);fan(D,C,b,k,1.12)
   if(!edge&&grain&&len>.09)for(let j=0;j<grain;j++){
    const at=.08+r()*.8,ww=min(.07,.0019/dist(A,B)),s=r()*len*.60,f=min(len-.004,s+len*(.09+r()*.43))
    const mark=(t,l)=>xyz(a,1.008*(X+(U-X)*t),1.008*(Y+(W-Y)*t),l)
    quad(mark(at,s),mark(at+ww,s+.002),mark(at+ww*.43,f),mark(at+.002,f),k,.53+.33*r())
   }
  }
 }
 const wood=(a,b,w,h,k=oak,grain=1)=>shaft(a,b,w,h,k,0,grain)
 const rod=(a,b,R,k=iron,sides=7)=>shaft(a,b,R*2,R*2,k,sides)
 function loop(x,y,z,rx,ry,t,k=hemp){
  let a=[x+rx,y,z]
  for(let i=1;i<=14;i++){const b=[x+rx*cos(TAU*i/14),y+ry*sin(TAU*i/14),z];rod(a,b,t,k,5);a=b}
 }
 // Split schist. A ragged lip and a second dark cleavage plane interrupt
 // the edge. The centre is proud, like a stone turned good face up.
 function stone(x,y,z,w,h,d,k=rock,round=false){
  const ring=round?Array.from({length:12},(_,i)=>[cos(i*TAU/12),sin(i*TAU/12)]):
   [[-.96,-.81],[-.68,-1],[.57,-.98],[.93,-.89],[1,.37],[.87,.92],[.12,1],[-.75,.96],[-1,.64]]
  const pts=ring.map(([a,b])=>[w*.5*a*(.95+.06*r()),d*.5*b*(.96+.05*r())])
  const layer=(v,t)=>pts.map(([a,b])=>[x+a*v,y+h*(t+r()*.033),z+b*v])
  const A=layer(.967,-.5),B=layer(1,.20),C=layer(.954,.47),O=[x,y+.51*h,z]
  const shift=r()*4,angle=r()*PI,ca=cos(angle),sa=sin(angle)
  const mineral=(q,v)=>{
   const u=q[0]-x,t=q[2]-z
   vertex(q,k,v,shift+(u*ca-t*sa)*1.86,(t*ca+u*sa)*3.05)
  }
  for(let i=0;i<pts.length;i++){
   const j=(i+1)%pts.length
   quad(A[j],A[i],B[i],B[j],k,.54+.15*r());quad(B[j],B[i],C[i],C[j],k,.82+.2*r())
   const v=.92+.13*r()
   mineral(C[j],v);mineral(C[i],v*.96);mineral(O,v*1.12)
   fan(A[i],A[j],[x,y-.5*h,z],k,.53)
   if(i%3===1&&w>.12){
    const mid=(s,t)=>B[i].map((q,n)=>(1-t)*(q+(B[j][n]-q)*s)+t*(C[i][n]+(C[j][n]-C[i][n])*s))
    const lip=(s,t)=>{const [u,Y,v]=mid(s,t);return [u+(u-x)*.014,Y,v+(v-z)*.014]}
    quad(mid(.08,.1),mid(.89,.1),lip(.68,.23),lip(.17,.29),k,1.21)
   }
  }
 }
 function show(root,shop,solid=false,sound='wood'){
  for(const [a,m] of [[body,shop.dry],[light,shop.glass]]){
   if(!a.p.length)continue
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(a.c,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2))
   geo.computeVertexNormals();geo.computeBoundingSphere()
   const mesh=new T.Mesh(geo,m)
   mesh.receiveShadow=true;mesh.castShadow=a===body
   Object.assign(mesh.userData,{solid,surface:a===body?sound:'glass'})
   root.add(mesh)
  }
  root.updateMatrixWorld(true)
  return root
 }
 return {box,wood,rod,loop,stone,pane,quad,within,show,r}
}

export const rack={
 larch:[-1.04,0,.00],slate:[-.61,0,.02],lime:[-.19,0,.03],cloth:[.20,0,0],
 glass:[.61,0,.03],iron:[1.02,0,0],beam:[-.04,-.32,-.52]}
const [X,Z]=bench
export const top=ground(X,Z)+.81
export const rackAt=m=>[X+rack[m][0],top+rack[m][1],Z+rack[m][2]]
export const dims={
 larch:[.216,.121,.576,3.6],slate:[.354,.119,.423,8.1],lime:[.221,.143,.31,1.74],
 cloth:[.267,.232,.46,2.5],glass:[.294,.39,.115,2.9],iron:[.10,.074,.445,1.3],
 beam:[1.28,.127,.123,10],paintedDoor:[.772,1.65,.077,28],greyDoor:[.757,1.63,.077,26]}
export function trestle(k){
 for(const i of [-1,1]){
  const x=i*.97
  for(const f of [-1,1]){
   const z=f*.34,y=ground(X+x,Z+z)-top-.06
   k.wood([x,y,z],[x,-.094,f*.22],.087,.086,old,3)
   k.wood([x,-.42,z*.85],[x*.58,-.084,z*.7],.053,.049,oak)
   k.rod([x-.058,-.24,f*.26],[x+.058,-.24,f*.26],.014,iron)
  }
  k.wood([x,-.417,-.67],[x,-.417,.34],.092,.107,old)
  k.wood([x,-.10,-.39],[x,-.10,.39],.11,.088,oak)
 }
 for(let i=0;i<4;i++){
  const z=(i-1.5)*.206
  k.wood([-1.27,-.033,z],[1.27,-.033,z],.20,.066,i%2?old:oak,4)
  for(const s of [-1,1])k.rod([s*.97,-.003,z],[s*.97,.002,z],.009,iron)
 }
 k.wood([-1.27,-.345,-.52],[1.27,-.345,-.52],.23,.05,oak)
 k.wood([-1.1,-.4,.26],[1.1,-.4,.26],.061,.086,old)
 // A stack of flecked waste, caught between the feet at the uphill end.
 for(let j=0;j<22;j++){
  const x=(k.r()-.5)*1.44,z=.14+k.r()*.23,y=ground(x+X,z+Z)-top+.013+k.r()*.016
  k.wood([x,y,z],[x+.05+k.r()*.13,y+.013,z+.024],.022,.009,j%3?cut:sap,0)
 }
}
function door(k,m){
 const [w,h]=dims[m],hue=m==='paintedDoor'?0x53675c:0x908b80
 for(let i=0;i<5;i++){
  const x=w*(i-2)/5
  k.wood([x,.006,0],[x,h-.006,0],w/5-.003,.043,hue,3)
  for(let j=0;j<8;j++){
   const l=k.r()*.123+.005,y=.1+k.r()*(h-.24)
   k.box(x+k.r()*.136-.068,y,.022,.002+k.r()*.004,l,.0018,i%2?old:oak)
  }
 }
 for(const y of [.25,h-.26]){
  k.wood([-w*.48,y,-.036],[w*.48,y,-.036],.036,.092,old)
  k.box(-.14,y,.026,.494,.049,.009,iron)
  for(let i=0;i<4;i++)k.rod([-.34+i*.13,y,.025],[-.34+i*.13,y,.037],.009,iron)
 }
 k.loop(.23,.83,.067,.041,.052,.008,iron)
 k.rod([.23,.88,0],[.23,.88,.071],.012,iron)
 if(m==='paintedDoor')scores((u,v,w)=>k.box(.025+u,.49+v,.023,w,.004,.002,cut))
}
// A pattern that travels with the painted door. The three groups stay in
// the same order even after the edge of the panel is trimmed off.
export function scores(stroke){
 for(let i=0;i<3;i++)for(let j=0;j<7-i;j++)
  stroke(i*.11,j*.098+i*.041,.021+.012*((i*3+j*7)%4))
}
export function jamb(k,m){
 const tone=m==='paintedDoor'?0x53675c:0x908b80
 k.wood([0,.024,0],[0,1.32,0],.103,.037,tone,4)
 for(const y of [.09,1.21])k.rod([0,y,-.038],[0,y,.026],.006,iron)
 for(let i=0;i<11;i++)k.box(.067*k.r()-.033,.17+i*.089,-.019,.002,.02+.07*k.r(),.002,old)
 if(m==='paintedDoor')scores((u,v,w)=>k.box(u*.28-.03,.49+v,-.021,w*.38,.004,.003,cut))
}
export function bundle(k,m,n=1,worn=0){
 if(DOORS.includes(m)){door(k,m);return}
 if(m==='beam'){
  k.wood([-.64,.061,0],[.64,.061,0],.123,.122,worn?old:oak,4)
  for(const x of [-.5,.5]){
   k.box(x,.123,0,.006,.003,.117,milk)
   for(let j=0;j<3;j++)k.box(x+j*.021,.064,.062,.003,.092,.002,iron)
   k.rod([x,.053,-.064],[x,.053,.065],.011,sap)
  }
 }else if(m==='larch'){
  for(let i=0;i<n;i++){
   const y=.015+i*.03
   k.wood([.004*i,y,-.287],[0,y,.287],.196,.029,i<worn?old:i%2?sap:0xaf8058,3)
   if(i<worn)k.rod([-.064,y+.007,.176],[-.064,y+.016,.176],.007,iron)
  }
  for(let i=0;i<3;i++){
   const z=.134+i*.009
   k.box(0,n*.03,z,.224,.007,.008,hemp)
   for(const x of [-.108,.108])k.box(x,n*.015,z,.008,n*.03,.008,hemp)
  }
 }else if(m==='slate'){
  for(let j=0;j<n;j++)k.stone(0,.019+j*.039,0,.348,.038,.419,j<worn?0x63675d:j%2?0x878782:rock)
  for(let i=0;i<13;i++)k.box(k.r()*.09-.09,.039*n+.001,.088+k.r()*.07,.012,.001,.005,worn?0x96956a:old)
 }else if(m==='glass'){
  for(let i=0;i<n;i++){
   const z=i*.049-.021
   for(const x of [-.132,.132])k.wood([x,0,z],[x,.377,z],.027,.041,i<worn?old:oak)
   for(const y of [.016,.362])k.wood([-.119,y,z],[.119,y,z],.041,.031,sap)
   k.pane([-.119,.027,z],[.119,.027,z],[.119,.35,z],[-.119,.35,z])
   k.rod([-.126,.081,z+.015],[.127,.081,z+.015],.008,hemp)
  }
 }else if(m==='cloth'){
  for(let i=0;i<n;i++){
   const x=(i-(n-1)*.5)*.123,y=.065
   k.rod([x,y,-.216],[x,y,.216],.063,i<worn?0x79665a:felt,13)
   for(const z of [-.146,.14])for(let j=0;j<3;j++)k.rod([x,y,z+j*.013],[x,y,z+j*.013+.009],.065,j===1?red:hemp,13)
   for(const z of [-.217,.217])for(let j=0;j<3;j++)k.loop(x,y,z,(j+1)*.015,(j+1)*.016,.002,j===1?milk:old)
  }
 }else if(m==='lime'){
  k.wood([0,.011,-.151],[0,.011,.151],.215,.021,old,2)
  for(let i=0;i<17;i++){
   const x=k.r()*.14-.07,z=k.r()*.2-.1,h=.01+k.r()*.009*n
   k.stone(x,.023+h*.5,z,.052+k.r()*.028,h,.06,i%2?milk:0xc2b59e)
  }
  for(const z of [-.072,.072])k.rod([0,.019,z],[0,.12,z],.013,iron)
  k.rod([0,.12,-.099],[0,.12,.099],.022,sap,9)
 }else if(m==='iron'){
  k.rod([0,.022,-.216],[0,.022,.142],.018,iron,8)
  k.rod([0,.022,-.184],[0,.022,-.063],.027,red,10)
  k.rod([0,.022,.14],[0,.061,.188],.022,iron)
  for(const x of [-.02,.02])k.wood([x*.42,.061,.171],[x,.044,.219],.019,.012,0x817c72,0)
 }
}
export function supply(k,m,spent,spare){
 // A short grain or two in the bottom of the cradle remains when the
 // bundle is away. The string on the end can be pulled to retrieve it.
 const [w,,d]=dims[m]
 if(!spent)bundle(k,m,charges[m],spare)
 else{
  const z=min(.12,d*.36)
  k.wood([-w*.42,.012,-z],[w*.42,.012,z],.042,.02,old)
  k.loop(0,.055,0,.034,.048,.005)
 }
 for(let i=0;i<min(spare,4);i++){
  const x=min(w/2,.14)-.058+i*.014
  k.rod([x,.002,d*.48],[x,.019,d*.48],.005,sap)
 }
}
export function button(k,p,m,job){
 if(roofButton(k,p,m,job))return
 const n=job?.k||0,a=job?n/job.n:0
 const mat=job?.m||m,foot=p.foot||p.overhead
 const h=foot?.015:.02
 // A tenon behind the loose stone, a wedge under the shoe and a block
 // against the hand chain. All terminate inside their supporting face.
 if(p.overhead){
  for(const x of [-.074,.074])k.wood([x,.004,0],[x,p.chain,0],.025,.032,old,0)
  k.loop(0,-.046,0,.028,.039,.005,hemp)
 }else if(p.foot){
  for(const x of [-.085,.085])k.wood([x,-.071,0],[x,-.011,0],.039,.098,old,0)
 }else{
  const depth=p.kind==='outer'?.11:p.kind==='slot'?.15:p.kind==='upper'?.185:.285
  k.wood([0,0,-depth],[0,0,-.017],p.rope?.067:.045,.042,old,0)
 }
 if(p.rope){
  k.wood([0,-.137,-.032],[0,.151,-.032],.076,.068,old)
  k.rod([-.066,.066,.017],[.066,.066,.017],.056,sap,12)
  k.rod([-.074,.066,.017],[.074,.066,.017],.014,iron)
  k.loop(0,-.091,.055,.064,.164,.011,hemp)
  k.wood([-.104,-.212,.058],[.106,-.212,.058],.031,.037,oak)
 }else if(p.closed&&!job){
  for(let i=0;i<3;i++)k.stone(0,(i-1)*.048,.009,.207,.043,.11,i===2?0x989488:rock)
 }else if(foot){
  k.wood([-.136,0,0],[.136,0,0],.123,.031,mat==='iron'?old:sap)
  for(const x of [-.095,.095])k.rod([x,-.025,0],[x,.024,0],.009,iron)
  k.wood([-.078,h,.02],[.081,h,-.021],.023,.014,red)
 }else if(mat==='lime'){
  for(let i=0;i<5+n;i++)k.box((k.r()-.5)*.082,(k.r()-.5)*.16,-.023+i*.002,.115,.093,.075,i%2?milk:0xc9b596)
 }else{
  k.wood([0,-.12,-.024],[0,.12,-.024],.093,.062,mat==='iron'?old:sap)
  k.rod([0,.05,-.026],[0,.05,.05],.012,iron)
  k.loop(0,.014,.049,.026,.038,.005,iron)
  if(mat==='glass')k.pane([-.09,-.084,.032],[.08,-.084,.032],[.08,.101,.032],[-.09,.101,.032])
  if(mat==='cloth')k.box(0,-.091,.022,.123,.12,.021,felt)
 }
 if(!job)return
 // A driven peg, a growing lap, or the end of the fitted piece.
 const reach=.141+.12*a
 if(!foot){
  if(mat==='slate'||job.kind==='open')k.stone(0,-.082,.064,reach*1.37,.053,.116)
  else if(mat!=='lime')k.wood([-reach,-.054,.064],[reach,-.019+.025*a,.064],.042,.05,mat==='cloth'?felt:oak)
  k.rod([.025,-.039,.052],[.025,-.039,.164-.06*a],.013,sap)
 }else{
  k.wood([-.113,.027,.032],[.113,.027,.032],.028,.03,oak)
  k.rod([0,0,.03],[0,.097-.04*a,.03],.014,sap)
 }
}
export function hingeRope(k,v){
 k.loop(0,.011,.015,.056,.078,.011,v?cut:hemp)
 k.wood([-.102,-.019,.024],[.102,-.019,.024],.034,.033,v===2?red:old)
}
export function lifted(k,a,b,ends,p,c){
 const end=(p,i)=>[p[0],p[1]+.13+.127*ends[i],p[2]]
 const A=end(a,0),B=end(b,1)
 k.wood(A,B,.103,.103,sap,3)
 const yaw=Math.atan2(A[2]-B[2],B[0]-A[0])
 for(const [i,x] of [A,B].entries()){
  const foot=i?b:a,move=i?-.088:.088,h=x[1]-foot[1]
  const floor=['front','join'].includes(p.kind)?ground(foot[0],foot[2]):c.floors[p.kind==='slot'?c.rooms[c.open[p.id].room].level:1]
  k.within({at:foot,yaw},()=>{
   const y0=floor-foot[1]-.018
   for(const s of [-1,1]){
    k.wood([move,y0,s*.17],[move,.039,s*.065],.045,.053,old,1)
    k.wood([move,.009,s*.078],[move,.42,s*.078],.041,.038,old,1)
   }
   k.wood([move,.045,-.109],[move,.045,.109],.061,.071,oak)
   for(let n=0;n<3;n++){
    const y=.065+.127*n
    k.rod([move-.023,y,.078],[move+.024,y,.078],.008,iron)
   }
   k.rod([move,h-.066,-.13],[move,h-.066,.136],.016,ends[i]===2?red:sap)
   for(const j of [-.018,0,.018]){
    k.rod([j,h+.054,-.056],[j,h+.054,.056],.006,hemp)
    for(const s of [-1,1])k.rod([j,h+.054,s*.056],[j,h-.052,s*.056],.006,hemp)
   }
   k.rod([0,.022,.03],[0,h-.04,.054],.01,hemp)
  })
 }
}
