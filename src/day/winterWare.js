import * as T from 'three'
import {withUniforms} from './dress.js'
import {ware} from '../ware.js'
import {ground} from '../site.js'

// Reuse the ware programs and their grain, wear and wet highlights. Only the
// uniform bindings differ: protected iron and timber stay dry, the enamel in
// the yard can bead up even while the listener is inside. No writes to the
// shared camp rain or its three circular shelters.
export function finishes(game){
 const pairs=new Map(),rain={value:0},dry={value:0}
 const clear={value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]}
 function copy(base,wet){
  const m=withUniforms(base,{rain:wet?rain:dry,shelter:clear})
  game.dress?.(m)
  return m
 }
 function choose(base,wet){
  if(!pairs.has(base))pairs.set(base,[])
  const pair=pairs.get(base),i=wet?1:0
  return pair[i]??=copy(base,wet)
 }
 return {choose,rain,dispose(){for(const pair of pairs.values())for(const m of pair)m?.dispose()}}
}

// Keep the bevels for edges a hand touches and batch each rigid piece.
const {PI,sin,cos,abs,min,max}=Math,TAU=2*PI
const iron=['iron',{c:0x443e38,m:.48}],old=['grey',{c:0x776551}],brass=['brass',{c:0xbb904c,m:.63}]
const blue=['green',{c:0x35595c}],hose=['horn',{c:0x252827,r:.61}]
const V=(...p)=>new T.Vector3(...p)
export function part(name,n,draw){
 const k=ware(n);draw(k)
 const m=k.mesh('winter '+name);m.userData.solid=false
 return m
}
function bar(k,st,size,at,rot,options){
 const [x,y,z]=size
 k.put(st,new T.BoxGeometry(x,y,z),{at,rot,along:x>=y&&x>=z?'x':y>z?'y':'z',...options})
}
function pin(k,st,r,h,at,rot,n=9){
 k.put(st,new T.CylinderGeometry(r,r,h,n),{at,rot,along:'y',wear:.33})
}
const rod=(k,st,a,b,r)=>k.tube(st,[a,b],r,{n:7,caps:false})
function ring(k,st,R,r,at,rot,n=18){
 k.ring(st,R,r,{at,rot,steps:n,n:5,wear:.56})
}
function bolt(k,x,y,z,r=.007){pin(k,brass,r,.009,[x,y,z],[PI/2,0,0],6)}
function slab(k,at,w,d,h,seed){
 const g=new T.BoxGeometry(w,h,d,6,1,4),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),l=sin(x*47+seed)*cos(z*31+seed)
  p.setXYZ(i,x+.006*l,p.getY(i)+.0018*l,z+.009*sin(l*5))
 }
 g.computeVertexNormals()
 k.put(['stone',{c:seed%2?0x666159:0x575758}],g,{at,shade:(p,n)=>n.y>.4?.84+.15*cos(33*p.x+40*p.z):.66})
}

// The axe leaves two crescents with faces a little out of true. The same
// timber stands on the block, lies in the rack and shows through the door.
function billet(k,r,l,side=0,burnt=false){
 const arc=side?PI:TAU,start=side<0?PI:0,n=side?7:13,f=k.rnd(0,6),shade=k.rnd(.83,1.06)
 const bark=burnt?'char':['bark',{c:0x695649}],cut=burnt?['cut',{c:0x371c10}]:['cut',{c:0xb78353}]
 const point=(u,v,t=1)=>{
  const a=start+arc*u,R=r*t*(.992+.025*sin(3*a+f)+.026*cos(5*a-f)+.022*(v-.5))
  return [sin(a)*R,(v-.5)*l+.0025*cos(a*2+f)*t,cos(a)*R]
 }
 k.sheet(bark,(u,v)=>point(u,v),n,3,{solid:true,along:'y',shade:p=>shade*(.85+.17*sin(157*p.x+61*p.z+f))})
 for(const e of [0,1]){
  k.sheet(cut,(u,v)=>point(u,e,.003+.997*v),n,3,{flip:!!e,solid:true,along:'y',
   shade:p=>shade*(.84+.13*sin(Math.hypot(p.x+.004,p.z)*273+f))})
  if(!burnt){
   const u=k.rnd(.22,.78),a=point(u,e,.32),b=point(u+.026,e,.67),c=point(u,e,.98)
   for(const v of [a,b,c])v[1]+=e?.0008:-.0008
   k.tube('walnut',[a,b,c],.00085,{steps:3,n:3,caps:false})
  }
 }
 if(side)k.sheet(burnt?'char':'beech',(u,v)=>[side*.001*sin(7*u+v),l*(v-.5),(2*u-1)*r],4,2,
  {flip:side<0,solid:true,along:'y',shade:p=>shade*(.83+.15*sin(264*p.z+f))})
}
export function armful(n){
 return part('billets',33,k=>{
  for(let i=0;i<n;i++)k.within({at:[n===1?0:(i-1)*.161,0,0],rot:[PI/2,PI/2,0]},()=>billet(k,.078,.31,1))
  if(n>1)for(const z of [-.08,.08])k.tube('rope',[[-.22,.003,z],[-.164,.079,z],[0,.083,z],[.164,.079,z],[.22,.003,z],[0,-.004,z]],.005,{n:5,closed:true,steps:23})
 })
}
export function timber(){
 const rack=part('drying rack',87,k=>{
  for(const z of [-.15,.15])bar(k,old,[1.07,.07,.065],[0,.035,z])
  for(const x of [-.486,.486]){
   for(const z of [-.15,.15])bar(k,old,[.058,.728,.052],[x,.41,z],[0,0,-x*.045])
   for(const y of [.175,.649]){bar(k,'grey',[.047,.052,.357],[x*.956,y,0]);bolt(k,x,y,.18)}
  }
  for(const z of [-.10,.096])bar(k,'larch',[.91,.035,.117],[0,.087,z])
  bar(k,'grey',[1.04,.06,.025],[0,.346,-.189],[0,0,.42])
 })
 const ends=[0]
 const logs=part('stack',53,k=>{
  for(let i=0;i<15;i++){
   const row=Math.floor(i/5),x=((i%5)-2)*.168+k.rnd(-.004,.004),y=.105+row*.089
   k.within({at:[x,y,k.rnd(-.012,.017)],rot:[PI/2,PI/2,k.rnd(-.022,.022)]},()=>billet(k,.082,.35,1))
   ends.push(k.parts.reduce((n,p)=>n+p.index.count,0))
  }
 })
 const starter=part('bound kindling',42,k=>{
  for(let i=0;i<11;i++){
   const a=i*2.4,r=.054*Math.sqrt(i/10)
   rod(k,i%3?'ash':'bark',[r*cos(a),r*sin(a),-.17],[r*cos(a)+k.rnd(-.016,.016),r*sin(a),k.rnd(.13,.20)],.016)
  }
  for(const z of [-.076,.075])ring(k,'rope',.069,.006,[0,0,z],[PI/2,0,0],14)
  k.tube('rope',[[.056,.043,.08],[.082,.072,.088],[.088,.016,.11],[.108,-.018,.17]],.005,{steps:6,n:5})
 })
 const stump=part('chopping block',19,k=>{
  k.turn(['bark',{c:0x685343}],[[.225,-.006],[.227,.04],[.19,.24],[.195,.423]],{n:21,wob:.043,shade:p=>.68+.72*p.y})
  k.turn('cutDark',[[.196,.422],[.18,.433],[.09,.43],[0,.426]],{n:21,wob:.024})
  ring(k,iron,.197,.004,[0,.36,0],null,24)
  for(let i=0;i<17;i++){
   const a=i*2.4,d=k.rnd(.09,.16)
   bar(k,'walnut',[.002,.001,k.rnd(.021,.07)],[d*sin(a),.433,d*cos(a)],[0,a+.42,0])
  }
  for(let i=0;i<23;i++){
   const a=i*2.39,d=k.rnd(.229,.34)
   bar(k,i%4?'beech':'bark',[.012,.005,k.rnd(.024,.081)],[d*sin(a),.003,d*cos(a)],[0,a-.72,.13])
  }
  // Two rounds stood on end beside the stump.
  for(const [x,z,h] of [[-.33,-.20,.33],[-.32,.016,.285]])k.within({at:[x,h/2,z]},()=>billet(k,.097,h))
 })
 const halves=[-1,1].map(s=>part(s<0?'split left':'split right',31,k=>billet(k,.091,.295,s)))
 const axe=part('splitting iron',67,k=>{
  k.tube('ash',[[0,.128,-.054],[0,.14,.06],[.016,.105,.28],[.026,.127,.42]],t=>.016+.005*cos(6*t),{steps:11,n:9,flat:1.17,wear:.55})
  k.box(iron,[.069,.077,.112],{at:[0,.126,0],r:.009,plain:true})
  const g=new T.BoxGeometry(.064,.104,.112),p=g.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setXYZ(i,p.getX(i)*.06,p.getY(i),p.getZ(i)*1.32)
  g.computeVertexNormals();k.put(iron,g,{at:[0,.052,0],shade:(p,n,c)=>{if(p.y<0)c.set(0xb8bec0)}})
  bar(k,'steel',[.003,.009,.146],[0,.004,0])
  bolt(k,0,.123,.061,.012)
 })
 return {rack,logs,starter,stump,halves,axe,show(n){
  logs.visible=n>0;logs.geometry.setDrawRange(0,ends[min(n,15)])
  starter.position.set(-.262,.176+Math.ceil(min(n,15)/5)*.089,.015)
 }}
}

export function putage(at,only=false){
 const bed=!only&&part('hearthstone',91,k=>{
  slab(k,[0,.019,.064],.724,.611,.038,2)
  slab(k,[0,.012,.434],.67,.158,.023,3)
  for(const x of [-.29,.29])bar(k,'stone',[.065,.017,.22],[x,.045,.04])
 })
 const shell=part('putage',47,k=>{
  for(const s of [-1,1]){
   for(const z of [-.163,.165])k.tube(iron,[[s*.208,.145,z],[s*.222,.086,z*1.04],[s*.246,.055,z*1.12]],.019,{n:8,steps:4})
   k.box(iron,[.041,.512,.424],{at:[s*.225,.386,0],r:.009})
   for(const z of [-.147,-.074,0,.074,.147])bar(k,'iron',[.014,.413,.016],[s*.25,.403,z])
   for(const y of [.187,.595])bolt(k,s*.188,y,.234)
  }
  k.box(iron,[.522,.037,.464],{at:[0,.136,0],r:.009})
  bar(k,'soot',[.44,.483,.036],[0,.39,-.195])
  k.box('black',[.532,.042,.469],{at:[0,.644,0],r:.009})
  // Flat hotplate, two concentric lift rings and an ash pan.
  pin(k,'black',.149,.008,[0,.668,.061],null,32)
  for(const r of [.067,.12,.146])ring(k,iron,r,.003,[0,.673,.061],null,28)
  rod(k,'iron',[-.044,.676,.061],[.044,.676,.061],.005)
  for(const [y,h] of [[.215,.139],[.581,.091]])bar(k,iron,[.434,h,.041],[0,y,.198])
  bar(k,'black',[.356,.083,.024],[0,.212,.224])
  for(let i=-3;i<=3;i++)bar(k,'soot',[.016,.035,.005],[i*.04,.218,.237])
  k.tube(brass,[[-.065,.196,.233],[-.062,.202,.27],[.062,.202,.27],[.065,.196,.233]],.006,{n:7,steps:8})
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)
   bar(k,['brick',{c:j===2?0x352524:0x594039}],[.078,.084,.031],[i*.081,.33+j*.087,-.168])
  for(let i=-4;i<=4;i++)rod(k,'black',[i*.04,.28,-.155],[i*.04,.28,.203],.009)
  k.turn('black',[[.104,.665],[.104,.686],[.082,.69],[.082,.711]],{at:[0,0,-.119],n:18})
  for(let i=-2;i<=2;i++)pin(k,brass,.005,.008,[i*.039,.555,.223],[PI/2,0,0],6)
 })
 const door=part('three panes',48,k=>{
  for(const y of [-.121,.121])k.box(iron,[.427,.035,.038],{at:[.214,y,0],plain:true})
  for(const x of [0,.145,.282,.428])bar(k,'black',[x===0||x===.428?.032:.014,.24,.031],[x,0,.004])
  for(const y of [-.083,.083])pin(k,'iron',.02,.062,[0,y,.019])
  k.tube('iron',[[.404,.004,0],[.418,.004,.054],[.498,.004,.055]],.009,{steps:5,n:6})
  pin(k,brass,.014,.061,[.476,.004,.056],[0,0,PI/2])
 })
 const fuel=part('laid beech',13,k=>{
  for(const z of [-.053,.077])k.within({at:[0,.292,z],rot:[0,0,PI/2]},()=>billet(k,.061,.335,1))
  for(let i=0;i<7;i++)bar(k,'ash',[.164,.008,.009],[0,.356+i*.005,0],[.04,(i%2?1:-1)*1.15,.03])
 })
 const coals=part('embers',29,k=>{
  for(let i=0;i<16;i++){
   const x=k.rnd(-.149,.149),z=k.rnd(-.114,.138)
   bar(k,'char',[.066,.029,.037],[x,.306+k.rnd(-.01,.012),z],[.15,k.rnd(-1,1),.17])
  }
 })
 if(only)return {shell,door,fuel,coals}
 const pipe=part('elbow',53,k=>{
  const reach=at.shaft[1]-at.stove[2]
  k.tube(iron,[[0,.667,-.119],[0,.822,-.119],[0,.91,-.172],[0,.933,-.29],[0,.933,-reach+.114],[0,.956,-reach],[0,1.045,-reach]],.076,{steps:19,n:14,caps:false})
  for(const y of [.7,.786])ring(k,'iron',.078,.006,[0,y,-.119])
  for(const z of [-.301,-.369])ring(k,iron,.078,.005,[0,.933,z],[PI/2,0,0])
 })
 const spare=part('short bend',25,k=>{
  k.tube('iron',[[0,0,-.174],[0,0,.034],[0,.041,.122],[0,.184,.122]],.076,{caps:false,n:13,steps:11})
  ring(k,iron,.076,.007,[0,0,-.174],[PI/2,0,0])
  ring(k,iron,.076,.007,[0,.184,.122])
  // One looks into soot, and not through a tube with one skin.
  k.tube('black',[[0,0,-.164],[0,0,-.15]],.075,{n:13,steps:1})
  k.tube('black',[[0,.174,.122],[0,.16,.122]],.075,{n:13,steps:1})
 })
 const cap=part('flue cowl',2,k=>{
  k.turn(iron,[[.09,-.117],[.091,.005],[.079,.012],[.077,-.007]],{n:15})
  for(const s of [-1,1])bar(k,'iron',[.012,.125,.017],[s*.078,.057,0])
  k.turn(iron,[[.15,.108],[.15,.116],[0,.17]],{n:14})
 })
 return {bed,shell,door,fuel,coals,pipe,spare,cap}
}

function cock(k){
 pin(k,brass,.013,.115,[0,.05,0])
 for(let i=0;i<3;i++){
  const a=TAU*i/3
  rod(k,'iron',[0,.106,0],[sin(a)*.067,.106,cos(a)*.067],.006)
 }
 ring(k,['red',{c:0x8a4031}],.069,.009,[0,.106,0],null,21)
 pin(k,brass,.017,.018,[0,.108,0],null,6)
 pin(k,'cream',.004,.003,[0,.116,.069])
}
export function coupling(){
 return part('union',26,k=>{
  for(const [z,r,h,st,n] of [[-.071,.026,.09,hose,9],[.021,.027,.11,brass,10],[.038,.037,.032,brass,6],[.070,.021,.021,'black',12]])
   pin(k,st,r,h,[0,.04,z],[PI/2,0,0],n)
  for(const z of [-.017,.011,.060])ring(k,'copper',.028,.003,[0,.04,z],[PI/2,0,0],12)
  k.tube(hose,[[0,.04,-.09],[.033,.04,-.155],[.105,.04,-.142],[.107,.04,-.012],[.035,.04,.006]],.016,{steps:13,n:7})
  ring(k,'rope',.061,.004,[.053,.04,-.032],[PI/2,0,0],14)
 })
}
export function plumbing(at){
 const well=part('spring strainer',32,k=>{
  pin(k,'iron',.183,.018,[.168,.241,-.197],null,23)
  ring(k,'zinc',.173,.009,[.168,.25,-.197],null,21)
  for(let i=-4;i<=4;i++)bar(k,'zinc',[.011,.007,2*Math.sqrt(.158**2-(i*.034)**2)],[.168+i*.034,.254,-.197])
  for(const i of [-1,1])bolt(k,.168+i*.125,.259,-.09)
  k.tube(iron,[[.224,.166,-.415],[.224,.204,-.543],[.224,.206,-.724],[.224,.171,-.752]],.028,{n:9,steps:10,caps:false})
  ring(k,brass,.027,.005,[.224,.172,-.752])
  for(const s of [-1,1]){
   k.tube(hose,[[.29,.17,-.475],[.33,.089,-.51],[.5,.019,-.55],[.708,-.128,-.466]],.014,{steps:7,n:6,caps:false,at:[0,0,s*.016]})
  }
 })
 const lid=part('spring lid',56,k=>{
  slab(k,[0,.021,.186],.395,.379,.043,5)
  for(const x of [-.126,.126])pin(k,iron,.017,.103,[x,.009,0],[0,0,PI/2])
  k.tube('iron',[[-.059,.04,.314],[-.05,.089,.322],[.055,.089,.322],[.06,.04,.314]],.009,{steps:7,n:7})
 })
 const valve=part('spring wheel',33,cock)
 const coil=part('black coil',45,k=>{
  for(const z of [-.204,.204]){
   const x=at.coil[0],y=at.coil[1],low=ground(x,at.coil[2]+z)-y-.047
   bar(k,'grey',[.47,.115-low,.055],[0,(.115+low)/2,z])
  }
  for(const x of [-.12,.12])bar(k,'oak',[.057,.031,.5],[x,.128,0])
  for(const a of [.33,2.75,4.48]){
   const x=sin(a)*.198,z=cos(a)*.198
   k.within({at:[x,.205,z],rot:[0,a,0]},()=>ring(k,'leather',.073,.005,[0,0,0],[0,0,PI/2],13))
  }
 })
 const loops=part('hose roll',6,k=>{
  for(let j=0;j<4;j++)for(let i=0;i<2;i++)
   ring(k,hose,.176+i*.032,.015,[0,.158+j*.031,0],null,25)
  k.tube('copper',[[0,.25,.193],[.046,.253,.235],[.088,.289,.236],[.16,.292,.235]],.019,{steps:7,n:8})
  pin(k,brass,.031,.056,[.14,.292,.235],[0,0,PI/2],6)
 })
 // A new packing nut and lever dress the existing Dead tap, whose mouth
 // projects 130 mm from the riser. The standing bucket keeps its place.
 const nut=part('tap collar',24,k=>{
  pin(k,brass,.033,.052,[0,.363,0],null,6)
  for(const y of [.343,.38])ring(k,'copper',.03,.004,[0,y,0],null,14)
  k.tube('iron',[[0,.363,0],[-.043,.363,0],[-.099,.333,0],[-.101,.269,0]],.014,{steps:7,n:7,caps:false})
  bar(k,'iron',[.104,.021,.017],[.074,.646,0])
 })
 const handle=part('tap handle',27,k=>{
  pin(k,brass,.014,.026,[0,0,0],null,6)
  for(const z of [-.047,.047])pin(k,brass,.009,.09,[0,.011,z],[PI/2,0,0])
  pin(k,blue,.019,.096,[0,.012,.104],[PI/2,0,0])
 })
 const join=part('tap branch',63,k=>{
  pin(k,brass,.025,.052,[-.101,.263,0],null,6)
  k.tube(hose,[[-.101,.26,0],[-.108,.16,0],[-.16,.065,-.017],[-.226,.012,-.011]],.016,{steps:7,n:8,caps:false})
 })
 const basin=part('enamel basin',4,k=>{
  k.turn(['bark',{c:0x736353}],[[.232,-.07],[.228,.093],[.185,.53],[.198,.641]],{wob:.035,n:19,shade:p=>min(1,.68+p.y)})
  pin(k,'cut',.197,.031,[0,.642,0],null,24)
  for(const a of [.133,2,4.15]){
   k.tube('cutDark',[[.21*sin(a),.004,.21*cos(a)],[.216*sin(a),.22,.212*cos(a)],[.196*sin(a),.47,.196*cos(a)]],.013,{n:6,steps:5})
  }
  for(const h of [.122,.56])ring(k,iron,h<.2?.223:.193,.005,[0,h,0],null,21)
  // Double wall, rolled lip, chips of exposed steel at the rim.
  k.turn(['cream',{c:0xd1d1b8,r:.31}],[[0,.658],[.132,.658],[.146,.666],[.205,.744],[.232,.797],[.236,.804],[.226,.805],[.2,.748],[.139,.672],[0,.666]],{n:31,wob:.006,shade:(p,n,c)=>{
   if(p.y>.79&&sin(170*p.x)+cos(p.z*132)>1.63)c.set(0x625147)
   return n.y>0?.89+.11*sin(p.y*41):1
  }})
  ring(k,blue,.234,.005,[0,.803,0],null,32)
  for(const x of [-.235,.235])k.tube(blue,[[x*.942,.771,-.043],[x*1.125,.773,-.033],[x*1.125,.77,.037],[x*.942,.77,.043]],.006,{n:6,steps:8})
  // Washed linen, a woven blue pair of stripes and an edge gone awry.
  k.tube('iron',[[-.086,.554,.168],[-.086,.552,.224],[.1,.552,.224],[.1,.554,.168]],.006,{steps:6,n:6})
  const towel=(u,v)=>[-.074+u*.154+.013*sin(v*3),.558-.30*v+.007*sin(u*11+v),.224+.012*sin(16*u+v*1.5)+.015*v]
  k.sheet(['linen',{c:0xbcb099}],towel,15,7,{flip:true,thick:.002})
  for(const t of [.80,.86])k.sheet(blue,(u,v)=>{const p=towel(u,t+.016*v);p[2]+=.002;return p},15,1,{flip:true})
 })
 const spout=part('wash pipe',51,k=>{
  k.tube('copper',[[0,-.04,-.27],[0,1.01,-.27],[0,1.29,-.241],[0,1.33,-.117],[0,1.287,-.067]],.013,{n:8,steps:18,caps:false})
  for(const y of [.3,.59,.88])ring(k,brass,.014,.004,[0,y,-.268],null,12)
  pin(k,brass,.018,.026,[0,1.281,-.067])
 })
 return {well,lid,valve,coil,loops,nut,handle,join,basin,spout}
}

export function sunbox(at){
 const [x,y,z]=at.panel,yaw=PI/9
 const dy=ground(x+.91*cos(yaw),z-.91*sin(yaw))-y
 const stand=part('sun frame',38,k=>{
  for(const a of [-.495,.495]){
   for(const b of [-.32,.32]){
    const u=x+cos(yaw)*a+sin(yaw)*b,v=z+cos(yaw)*b-sin(yaw)*a
    const bottom=ground(u,v)-y-.055
    bar(k,old,[.062,.166-bottom,.072],[a,(.166+bottom)/2,b])
   }
   bar(k,'larch',[.074,.067,.823],[a,.189,0])
   bar(k,'larch',[.063,.425,.066],[a,.43,0])
   rod(k,'iron',[a,.222,.316],[a,.59,.027],.012)
   rod(k,'iron',[a,.222,-.315],[a,.59,-.027],.012)
   pin(k,brass,.022,.202,[a,.621,0],[0,0,PI/2])
  }
  for(const b of [-.36,.36])bar(k,'grey',[1.22,.058,.053],[0,.188,b])
  // A fixed armoured cable runs down the back of the stand and enters the
  // wall under the floor. The short battery clamps are the moving links.
  const local=(u,h,v)=>[(u-x)*cos(yaw)-(v-z)*sin(yaw),h-y,(u-x)*sin(yaw)+(v-z)*cos(yaw)]
  const entry=at.lamp[2],height=at.lamp[1]-.057
  const fixed=[local(at.wall-.008,height,entry),local(at.wall+.11,height,entry)]
  for(let i=1;i<=7;i++){
   const f=i/7,u=at.wall+.11+(x-at.wall-.11)*f,v=entry+(z-.375-entry)*f
   fixed.push(local(u,ground(u,v)+.017,v))
  }
  fixed.push([.44,.169,-.363],[.827,dy+.258,-.174],[.906,dy+.357,-.116])
  k.tube('black',fixed,.011,{steps:32,n:6,caps:false})
  k.within({at:local(at.wall+.025,height,entry),rot:[0,-yaw,0]},()=>{
   bar(k,'grey',[.066,.137,.104],[0,0,0])
   pin(k,'cream',.035,.053,[.046,0,0],[0,0,PI/2])
  })
  k.tube('black',[[.26,.573,.02],[.37,.31,.09],[.495,.215,.22],[.655,.273+dy,.179]],.012,{n:6,steps:10})
  k.tube(['red',{c:0x843522}],[[.24,.569,.028],[.301,.315,.07],[.506,.225,.221],[.663,.256+dy,.22]],.008,{n:6,steps:10})
 })
 const panel=part('solar glass',39,k=>{
  k.box('zinc',[1.102,.844,.048],{at:[0,0,.038],r:.008,plain:true})
  bar(k,['graphite',{c:0x293038}],[1.074,.815,.012],[0,0,.063])
  // Cut corners on every cell, with alternating rows of fine silver ribbons.
  const tile=new T.Shape([[-.052,-.062],[.052,-.062],[.062,-.052],[.062,.052],[.052,.062],[-.052,.062],[-.062,.052],[-.062,-.052]].map(([a,b])=>new T.Vector2(a,b)))
  const g=new T.ShapeGeometry(tile)
  for(let j=0;j<6;j++)for(let i=0;i<8;i++){
   const px=(i-3.5)*.132,py=(j-2.5)*.132
   k.put(['graphite',{c:[0x243549,0x263950,0x263b4d,0x24374c][(i*13+j*3)%4],r:.158,m:.22}],g,
    {at:[px,py,.070],drift:.5,shade:p=>.8+p.y*.7+px*.18})
  }
  for(let i=0;i<16;i++)bar(k,'zinc',[.0018,.79,.0008],[(i-7.5)*.066,0,.071])
  for(const a of [-1,1]){
   bar(k,'tin',[1.101,.021,.02],[0,a*.412,.066])
   bar(k,'tin',[.02,.811,.02],[a*.54,0,.066])
   for(const b of [-1,1])bolt(k,a*.542,b*.408,.074,.005)
  }
 })
 const snow=part('drift on glass',7,k=>{
  k.sheet(['paper',{c:0xe0e9f0}],(u,v)=>{
   const a=1.086*(u-.5),b=-.413+v*(.73+.05*cos(a*17)+.04*sin(a*5))
   return [a,b,.081+.026*(1-v)**2+.006*sin(21*a+9*b)*sin(30*b)]
  },23,12,{thick:.012,shade:p=>.84+.13*cos(19*p.y+7*p.x)})
 })
 const box=part('battery case',37,k=>{
  for(const x of [-.158,.158])bar(k,'grey',[.055,.336,.254],[x,.085,0])
  k.box(['green',{c:0x364f45}],[.407,.273,.26],{at:[0,.377,0],r:.013})
  k.box('black',[.43,.045,.281],{at:[0,.514,0],r:.009})
  for(const a of [-1,1]){
   bar(k,'leather',[.041,.059,.032],[a*.145,.488,.132])
   bolt(k,a*.145,.476,.148)
   pin(k,a>0?'black':'red',.027,.032,[a*.122,.544,0])
  }
  for(let i=0;i<5;i++)bar(k,'black',[.013,.072,.008],[(i-2)*.029,.372,.132])
  bar(k,'iron',[.126,.028,.014],[0,.297,.135])
 })
 const lead=part('battery clip',27,k=>{
  k.tube(['red',{c:0x9a3726}],[[-.124,.565,0],[-.203,.59,.041],[-.247,.474,.111],[-.247,.256,.22]],.011,{n:7,steps:11})
  k.tube('black',[[.122,.565,0],[.11,.603,-.121],[-.162,.463,-.17],[-.255,.273,.179]],.011,{n:7,steps:11})
  for(const s of [-1,1])k.box('copper',[.049,.02,.046],{at:[s*.122,.566,0],r:.004})
 })
 const pendant=part('enamel shade',30,k=>{
  const length=at.edge-at.lamp[0]
  for(let i=0;i<4;i++){
   const x=i*length/4
   k.tube('black',[[x,-.023,0],[x+length/8,-.052,.008],[x+length/4,-.023,0]],.007,{n:5,steps:6,caps:false})
   if(i)pin(k,'cream',.013,.033,[x,-.016,0])
  }
  pin(k,'cream',.028,.048,[length-.015,-.029,0],[0,0,PI/2])
  pin(k,'iron',.051,.042,[0,-.021,0])
  k.tube('black',[[0,-.013,0],[.009,-.16,.004],[0,-.293,0]],.006,{steps:5,n:6})
  pin(k,'cream',.03,.083,[0,-.289,0])
  k.turn(blue,[[.027,-.319],[.053,-.329],[.12,-.362],[.152,-.403],[.155,-.412],[.151,-.414]].reverse(),{n:24,wob:.004})
  k.turn('cream',[[.029,-.324],[.115,-.364],[.15,-.41]],{n:24})
  ring(k,'black',.154,.004,[0,-.412,0],null,24)
  rod(k,'rope',[.092,-.36,0],[.092,-.632,0],.002)
  pin(k,'beech',.013,.046,[.092,-.65,0])
 })
 return {stand,panel,snow,box,lead,pendant,yaw}
}
