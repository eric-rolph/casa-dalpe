// The setting-out line, trench, bonds and door are measured from the same
// four outside corners as the finished batches in houses.js.
import * as T from 'three'
export const foundationNames=[
 'Mark the old corners','Open the drain bed','Bed the corner stones','Pack the wall core',
 'Fit the threshold and floor','Raise the sill courses','Stand the oak jambs','Lift the dated lintel'
]
const {sin,cos,PI}=Math
const V=a=>new T.Vector3(...a)
const lerp=(a,b,p)=>a+(b-a)*p
const sat=p=>Math.max(0,Math.min(1,p))
const bias=(p,a,b)=>sat((p-a)/(b-a))
const wave=p=>sin(PI*p)
const origin=[0,0,0],Y=V([0,1,0])
function setLength(o,a,b){
 const A=V(a),B=V(b)
 o.position.copy(A).lerp(B,.5)
 o.scale.y=Math.max(.0001,A.distanceTo(B))
 o.quaternion.setFromUnitVectors(Y,B.sub(A).normalize())
}
export function footing(r){
 const {group,box,rod,mesh,mat,metal,wood}=r
 const id=r.id[0],n=r.level,cabin=r.scene.getObjectByName('Baita '+id),west=id==='A',side=west?-1:1
 const site=group()
 site.position.copy(cabin.position);site.quaternion.copy(cabin.quaternion)
 const originX=[4.16,2.07,3.665,1.827,0,2.104,0,0][n]*side
 const bed=group([originX,0,2.8],site)
 const piece=(m,a,b,w,t=w,u=bed)=>rod(m,a,b,w,t,u,10)
 const line=(m,thick=.009,parent=bed)=>piece(m,origin,[0,1,0],thick,thick,parent)
 const oak=wood(0xa67446),pine=wood(0xd59e5c),heart=wood(0x76401e),ebony=wood(0x473328)
 const iron=metal(0x454340),brass=metal(0xc19149),rope=mat(0xd9b278),white=mat(0xf3e6bb)
 const clay=mat(0xa84123),moss=mat(0x78813f)
 const ref=cabin.getObjectByName(id+'wall/schist').material
 const rocks=[0xbeb39e,0xa99d83,0xd5cbb9,0x847970,0x74675b,0x5f4732].map(k=>mat(k,{map:ref.map,normalMap:ref.normalMap,roughness:.89}))
 let seed=2917+n*83+(west?271:17)
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const randStone=()=>rocks[Math.floor(rand()*5)]
 function slab(pos,size,m=randStone(),parent=bed){
   const [w,h,d]=size,shape=new T.Shape(),e=Math.min(w,d)
   const a=w*.5,b=d*.5,c=()=>e*(.043+.157*rand())
   shape.moveTo(-a+c(),b)
   for(const [x,y] of [[a-c(),b],[a,b-c()],[a,-b+c()],[a-c(),-b],[-a+c(),-b],[-a,-b+c()],[-a,b-c()]])shape.lineTo(x,y)
   const bevel=Math.min(h*.17,e*.061,.023)
   const g=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelSize:bevel*.59,bevelThickness:bevel,bevelSegments:1})
   g.translate(0,0,-.5*h+bevel);g.rotateX(-PI/2)
   const uv=g.attributes.uv,u=rand()
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+u,uv.getY(i)+u)
   return mesh(g,m,pos,parent)
 }
 const pebble=new T.DodecahedronGeometry(1)
 function chip(m,at,w,d=w,h=w,parent=bed){
   const o=mesh(pebble,m,at,parent)
   o.scale.set(w,h,d);o.rotation.set(rand()*.32,rand()*PI,rand()*.27)
   return o
 }
 function wrap(at,rad,num=4,parent=bed){
   for(let i=0;i<num;i++){
     const o=mesh(new T.TorusGeometry(rad,.006,5,16),i%4===1?heart:rope,[at[0],at[1]+i*.012,at[2]],parent)
     o.rotation.x=Math.PI*.5+.052*cos(i*7)
   }
 }
 function stake(parent=bed){
   const post=group(origin,parent)
   piece(oak,[0,-.28,0],[0,1.04,0],.035,.041,post)
   piece(pine,[0,1.039,0],[0,1.046,0],.042,.042,post)
   piece(clay,[0,.938,0],[0,.999,0],.043,.043,post)
   wrap([0,.715,0],.042,5,post)
   return post
 }
 function planks(y,z,extent=.83){
   for(let s of [-1,1]){
     box(oak,[0,y-.029,z+s*.135],[extent*2,.061,.246],.005,bed)
     for(let i of [-1,1])piece(iron,[i*(extent-.09),y,z+s*.133],[i*(extent-.09),y+.006,z+s*.133],.011)
   }
 }
 function hammer(){
   const h=group(origin,bed)
   piece(pine,[0,0,0],[.067,.152,.367],.021,.028,h)
   piece(heart,[.044,.1,.24],[.067,.152,.368],.027,.029,h)
   piece(brass,[.044,.1,.24],[.048,.11,.258],.028,.031,h)
   box(oak,[0,0,0],[.128,.171,.124],.017,h)
   for(const q of [-1,1]){
    piece(iron,[0,.057*q,0],[0,.067*q,0],.08,.081,h)
    piece(ebony,[0,.071*q,0],[0,.091*q,0],.066,.066,h)
   }
   return h
 }
 for(const o of cabin.children)if(o.name.startsWith('Site ')&&(n===1||n===4||/site(Stakes|Guides|Bearing|Remains)/.test(o.name)))r.hide(o)
 const queue=[]
 function work(hint,from,to,move,fx='wood',opts={}){
   queue.push({parent:bed,hint,from,to,move,fx,seconds:1.07,resumeDrag:true,surface:'beam',...opts})
 }
 function seat(o,from,to,hint,fx='stone',lift=.083,tilt=.07){
   const A=V(from),B=V(to)
   if(n===0){from=[from[0],from[1]+.58,from[2]];to=[to[0],to[1]+.58,to[2]]}
   o.position.copy(A)
   work(hint,from,to,(p,d)=>{
     o.position.lerpVectors(A,B,p)
     if(d)o.position.add(d)
     o.position.y+=lift*wave(p)
     o.rotation.z=tilt*wave(p)
   },fx,{mode:'place',surface:fx==='stone'?'wall':'beam'})
 }
 function knock(at,hint,action=()=>{},fx='wood',rise=.287){
   const tool=hammer()
   tool.visible=false
   const [x,y,z]=at,top=y+rise+.094
   work(hint,[x,top,z],[x,y+.087,z],p=>{
     tool.visible=p<1
     tool.position.set(x,y+.094+rise*(1-p*p),z)
     tool.rotation.x=.34*(1-p)
     action(bias(p,.7,1))
   },fx,{seconds:.72})
 }
 function view(y,z,height,reach,lens=41,x=.033){
   r.view([x,y+height,z+reach],[0,y,z],lens,bed)
   r.light([-.45,y+.81,z+.69],.84,2.08,bed)
 }
 function grain(p){
   return chip(randStone(),p,.028+rand()*.022,.021+rand()*.034,.009+rand()*.013)
 }
 function screed(y,z,width,hint){
   const rake=group(origin,bed)
   rake.visible=false
   box(pine,[0,0,0],[.109,.079,.472],.012,rake)
   piece(oak,[0,.018,0],[.047,.294,.157],.018,.021,rake)
   piece(iron,[.031,.164,.075],[.034,.187,.088],.024,.023,rake)
   for(const q of [-1,1])piece(iron,[0,.016,q*.181],[0,.045,q*.181],.01,.014,rake)
   const tracks=[]
   for(let i=0;i<47;i++){
     const x=(rand()*2-1)*width
     const o=grain([x,y+rand()*.057,z+rand()*.34-.17])
     tracks.push({o,x,h:o.position.y})
   }
   work(hint,[-width,y+.082,z],[width,y+.082,z],p=>{
     const u=width*(2*p-1)
     rake.visible=p<1
     rake.position.set(u,y+.043,z)
     for(const {o,x,h} of tracks)o.position.y=lerp(h,y-.007,sat((u-x+.071)*10))
   },'gravel',{surface:'wall',seconds:1.39})
 }
 if(n===0){
   view(.724,.16,.902,1.794,46)
   const post=stake()
   post.position.set(-.53*side,.24,.43)
   const drum=group(origin,bed)
   piece(heart,[0,-.096,0],[0,.096,0],.041,.041,drum)
   for(let q of [-1,1])piece(oak,[0,.075*q,0],[0,.092*q,0],.091,.091,drum)
   wrap([0,-.062,0],.065,11,drum)
   const cord=line(rope,.008)
   function pull(t){
     const x=-side*(1-t)*.864
     setLength(cord,[-side*1.63,.756,.16],[x,.76,.18])
     drum.position.set(x,.76,.208)
     drum.rotation.y=t*14
   }
   pull(0)
   seat(post,[-.53*side,.24,.43],[0,.11,.16],'Bring the survey stake to the old corner','soil',.06)
   knock([0,1.047,.16],'Tap the stake down to set the line',p=>post.position.y=.11*(1-p),'wood',.219)
   work('Draw the hemp line tight between the stakes',[-side*.864,.76,.208],[0,.76,.208],pull,'tie',{surface:'tarp'})
   work('Wind two turns around the stake',[0,.78,.17],null,p=>{
     const u=PI*4*p
     drum.position.set(.102*sin(u),.76,.16+.102*cos(u))
     drum.rotation.y=u
     drum.scale.setScalar(Math.max(.001,1-p**6))
   },'tie',{mode:'turn',turns:1.56,surface:'tarp'})
 }else if(n===1){
   view(.154,-.117,1.32,1.221)
   box(rocks[5],[0,.009,-.212],[1.612,.036,.666],.018,bed)
   for(let k of [-1,1])box(heart,[0,.067,-.212+k*.346],[1.609,.133,.042],.005,bed)
   const earth=[]
   for(let i=0;i<91;i++){
     const x=rand()*1.35-.676
     const o=chip(i%2?moss:rocks[5],[x,.076+rand()*.055,-.494+rand()*.543],.096,.081,.068)
     if(i%6===1){
       // Stems attached to the turf roll all the way over as it is lifted.
       for(const k of [-1,0,1])piece(moss,[.08*k,.45,0],[.55*k,1.32+rand()*.7,.31],.092,.007,o)
       piece(heart,[0,-.41,0],[.48,-1.32,.59],.12,.061,o)
       piece(oak,[.48,-1.32,.59],[.28,-1.72,.91],.062,.014,o)
     }
     earth.push([o,o.position.clone()])
   }
   const mattock=group(origin,bed)
   piece(oak,[0,.051,0],[.116,.347,.31],.022,.026,mattock)
   box(iron,[0,.048,0],[.23,.068,.049],.01,mattock)
   for(let k of [-1,1])box(iron,[k*.111,.001,0],[.044,.142,.11],.01,mattock)
   for(let [i,x] of [-.47,0,.47].entries()){
     work(['Hook the first mat of roots','Draw the loose turf toward you','Clear the last strip of clay'][i],[x,.234,-.508],[x,.234,.246],p=>{
       mattock.position.set(x,.149,-.508+p*.754)
       mattock.rotation.x=-.41+.83*p
       for(const [o,a] of earth)if(Math.min(2,Math.floor((a.x+.68)/.453))===i){
         const t=bias(p,(a.z+.5)*.86,.93)
         o.position.set(a.x,a.y+.13*wave(t)-.035*t,lerp(a.z,.25+.22*(a.z+.5),t))
         o.rotation.x=1.28*t
       }
       if(p===1&&i<2)mattock.position.set(x+.47,.149,-.508)
       if(i===2)mattock.visible=p<1
     },'root',{surface:'soil'})
   }
   screed(.061,-.213,.72,'Rake a shallow bed for the drain stones')
 }else if(n===2){
   view(.265,.126,1.04,1.553,44)
   const at=[0,.192,-.193],start=[-.327*side,.228,.37]
   planks(.089,.411,.637)
   const q=slab(start,[.682,.279,.415],rocks[1])
   const ring=group(origin,q)
   for(const xy of [-1,1])box(rope,[xy*.194,.145,0],[.022,.016,.429],.006,ring)
   for(const xy of [-1,1])for(let z of [-1,1])box(rope,[xy*.194,0,z*.218],[.022,.281,.012],.002,ring)
   screed(.04,-.174,.362,'Draw the high gravel off the bearing')
   seat(q,start,at,'Slide the broad quoin onto its bearing','basalt',.13)
   const lever=group(origin,bed)
   lever.visible=false
   piece(iron,[0,0,0],[.037,.417,.241],.02,.024,lever)
   piece(oak,[.037,.417,.241],[.053,.614,.355],.024,.03,lever)
   work('Ease down the bar to settle the weight',[.233,.627,.447],[.227,.232,.565],p=>{
     lever.visible=p<1
     lever.position.set(.194,.05,.081);lever.rotation.x=1.036*p
     q.position.y=.192-.043*p
     ring.visible=p<.91
   },'stone',{surface:'wall'})
   knock([-.156,.292,-.137],'Listen for the clear ring of a seated stone',()=>{},'schist')
 }else if(n===3){
   view(.309,.018,1.241,1.394,45)
   for(let q of [-1,1]){
     slab([q*.54,.222,-.232],[.426,.417,.444])
   }
   for(let i=0;i<34;i++)grain([rand()*.51-.255,.074,-.036-rand()*.379])
   const plugs=[0,1,2].map(i=>slab([-.342+.352*i,.067,.358],[.25-i*.021,.13,.21]))
   for(let i=0;i<3;i++){
     seat(plugs[i],plugs[i].position.toArray(),[i===2?0:i===0?-.135:.135,i===2?.336:.155,-.176],['Set the long tail toward the core','Bed a header alongside it','Wedge the last chip into the seam'][i])
   }
   const pestle=group(origin,bed);pestle.visible=false
   box(heart,origin,[.253,.134,.188],.013,pestle)
   piece(pine,[0,.041,0],[0,.307,0],.032,.032,pestle)
   work('Tamp the hearting down between the faces',[0,.792,-.187],[0,.497,-.187],p=>{
     pestle.visible=p<1
     pestle.position.set(0,.713-.245*p-.052*bias(p,.84,1),-.187)
     plugs[2].position.y=.336-.052*bias(p,.84,1)
   },'gravel',{surface:'wall'})
 }
 else if(n===4){
   view(.273,.046,1.571,1.403)
   planks(.105,-.61,1.25)
   const timber=group(origin,bed)
   box(oak,origin,[1.672,.112,.172],.006,timber)
   for(let sign of [-1,1]){
     box(pine,[.843*sign,0,0],[.014,.109,.17],.004,timber)
     for(let i=0;i<3;i++)box(heart,[sign*(.61+i*.035),.055,0],[.006,.002,.161],.001,timber)
   }
   const from=[0,.056,.337],to=[0,.073,-.256]
   if(!west){
     const plane=group([-.587,.112,.337],bed)
     box(heart,[0,.046,0],[.251,.089,.116],.008,plane)
     box(pine,[0,.006,0],[.253,.012,.117],.003,plane)
     piece(oak,[-.091,.064,0],[-.081,.163,0],.027,.033,plane)
     piece(brass,[-.091,.092,0],[-.09,.103,0],.033,.033,plane)
     const ironBlade=box(iron,[-.006,.08,0],[.015,.177,.086],.003,plane)
     ironBlade.rotation.z=.39
     const curls=[]
     for(let i=0;i<3;i++){
       const arc=[]
       for(let k=0;k<=36;k++){
         const a=.36*k,rad=.039-.0008*k
         arc.push(new T.Vector3(rad*sin(a),-rad*cos(a),k*.0007))
       }
       const g=new T.TubeGeometry(new T.CatmullRomCurve3(arc),36,.004,5,false)
       const curl=mesh(g,pine,origin,bed)
       curl.visible=false;curls.push(curl)
     }
     work('Plane the workshop bearer with the grain',[-.587,.22,.337],[.587,.22,.337],p=>{
       const x=.587*(1-2*Math.abs(p*3%2-1))
       plane.visible=p<1;plane.position.set(x,.112,.337)
       curls.forEach((curl,i)=>{
         const u=sat(p*3-i),t=bias(u,.54,1)
         curl.visible=u>0
         curl.geometry.setDrawRange(0,Math.floor(36*u)*30)
         curl.position.set(lerp(x+.064,i%2?-.54:.3+.12*i,t),.245-.205*t,.327+.14*t)
       })
     },'chisel',{mode:'scrub',passes:3,seconds:1.84,surface:'gutter'})
   }
   seat(timber,from,to,'Bed the oak bearer behind the threshold','floor',.159,.05)
   if(!west){
     const auger=group(origin,bed)
     auger.visible=false
     piece(iron,origin,[0,.233,0],.011,.012,auger)
     const spiral=[]
     for(let k=0;k<=64;k++)spiral.push(new T.Vector3(.016*cos(k*.44),.002*k,.016*sin(k*.44)))
     mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral),64,.006,6,false),iron,origin,auger)
     piece(brass,[0,.197,0],[0,.231,0],.022,.027,auger)
     piece(heart,[-.183,.236,0],[.183,.236,0],.023,.023,auger)
     for(const k of [-1,1])piece(pine,[.065*k,.236,0],[.187*k,.236,0],.029,.033,auger)
     const bore=piece(ebony,[0,.127,-.256],[0,.131,-.256],.023)
     bore.visible=false
     work('Turn the auger for the centre pin',[0,.329,-.256],null,p=>{
       auger.visible=p<1;auger.rotation.y=p*PI*3
       auger.position.set(0,.13-.121*sat(p/.8)+.151*bias(p,.8,1),-.256)
       bore.visible=p>.024
     },'chisel',{mode:'turn',turns:1.5,seconds:1.63,surface:'gutter'})
   }
   for(const s of west?[-1,1]:[0]){
     const peg=piece(pine,[.641*s,.115,-.256],[.641*s,.287,-.256],.023,.026)
     peg.visible=false
     knock([.641*s,.214,-.256],!s?'Seat the centre pin in the new bore':s<0?'Drive the first oak pin home':'Pin the far end level',p=>{
       peg.visible=true;peg.position.y=.201-.14*p
     },'pin')
   }
   const threshold=slab([0,.113,.321],[1.84,.143,.491],rocks[2])
   threshold.visible=false
   work('Pull the old threshold back to the door line',[0,.189,.513],[0,.189,.042],p=>{
     threshold.visible=true
     threshold.position.z=.513-.471*p
     threshold.position.y=.113-.042*p
   },'basalt',{surface:'wall'})
 }else if(n===5){
   view(.606,.125,1.145,1.633)
   const a=.792,ropeHeight=1.025
   piece(rope,[-a,ropeHeight,.047],[a,ropeHeight,.047],.006)
   for(const x of [-a,a])piece(pine,[x,.478,.047],[x,1.075,.047],.024)
   planks(.277,.456)
   for(const x of [-.553,.553]){
     box(heart,[x,.105,.456],[.153,.22,.496],.007,bed)
   }
   const order=west?[0,1,2,3,4]:[2,1,0,4,3]
   for(const i of order){
     const x=[-.477,0,.477,-.361,.357][i],h=i<3?.307:.211,w=i<3?.457:.684
     const dest=[x,i<3?.621:.891,-.216]
     const stone=slab([0,0,0],[w,h,.425])
     const start=[-.23*Math.sign(x||1),.283+.5*h,.443]
     const A=V(start),B=V(dest)
     stone.visible=false
     work(['Turn the return stone over the corner','Seat the broad face toward the line','Fill the bed without rocking its neighbour','Bridge the first joint with a long stone','Lay the last stone level with the cord'][i],start,dest,(p,d)=>{
       stone.visible=true
       stone.position.lerpVectors(A,B,p)
       if(d)stone.position.add(d)
       stone.position.y+=.142*wave(p)
       stone.rotation.y=.146*sin(p*PI)
     },'stone',{mode:'place',surface:'wall',seconds:1.2})
   }
 }else if(n===6){
   view(1.189,.292,.446,3.962,47)
   for(const s of [side,-side]){
     const post=group([s*.819,.164,-.211],bed)
     box(oak,[0,1.125,0],[.133,2.25,.42],.009,post)
     box(pine,[0,2.252,0],[.13,.014,.413],.004,post)
     for(let i=0;i<4;i++)box(heart,[0,.141+i*.031,.211],[.106,.008,.006],.001,post)
     for(let y of [.21,1.95])piece(iron,[0,y,.189],[0,y,.225],.022,.018,post)
     const start=[s*.819,.571,1.532],dest=[s*.819,1.97,-.024]
     post.rotation.x=1.318
     work(s===side?'Raise the first jamb from its foot':'Swing the second jamb into the reveal',start,dest,p=>{
       post.rotation.x=1.318*(1-p)
       post.position.y=.164-.053*p
     },'wood',{seconds:1.49})
   }
   const cord=line(rope,.009),bob=group(origin,bed)
   piece(brass,[0,-.108,0],[0,.022,0],.004,.057,bob)
   piece(iron,[0,.026,0],[0,.049,0],.041,.022,bob)
   const a=.695*side
   function plumb(p){
     const b=[a-.294*side*(1-p),2.046-p*1.492,.042]
     setLength(cord,[a,2.322,.042],b)
     bob.position.set(...b);bob.rotation.z=.392*wave(p)
   }
   cord.visible=bob.visible=false
   work('Lower the brass plumb bob beside the oak',[a-.294*side,2.046,.042],[a,.554,.042],p=>{
     cord.visible=bob.visible=true;plumb(p)
   },'tie',{surface:'tarp'})
   const pin=box(pine,origin,[1.815,.093,.055],.009,bed)
   pin.visible=false
   work('Pull the tie across to keep the opening square',[-.815,1.435,.023],[.815,1.435,.023],p=>{
     cord.visible=bob.visible=false
     pin.visible=true
     pin.position.set(.815*(p-1),1.435,.035)
     pin.scale.x=Math.max(.001,p)
   },'pin')
 }else{
   view(2.108,.106,.35,3.094,47)
   const lintel=group([0,1.579,.291],bed),h=2.426
   box(heart,origin,[2.081,.163,.528],.012,lintel)
   for(let k of [-1,1]){
     box(oak,[1.043*k,0,0],[.009,.151,.512],.004,lintel)
     box(rope,[.603*k,0,.268],[.03,.173,.02],.004,lintel)
     box(rope,[.603*k,.084,0],[.031,.015,.554],.004,lintel)
     piece(iron,[.862*k,0,.247],[.862*k,0,.285],.031,.026,lintel)
   }
   // The mason's date is picked out on the reclaimed beam.
   const digits=west?['bc','abcdefg','abc','acdfg']:['bc','abcdefg','acdfg','abcdfg']
   digits.forEach((digit,i)=>{
     const pts=[[0,0],[1,0],[1,1],[1,2],[0,2],[0,1]]
     const at=([x,y])=>[(i-1.5)*.079+(x-.5)*.049,(.96-y)*.043,.269]
     for(const code of digit){
       const j=code.charCodeAt(0)-97
       piece(white,at(pts[j===6?5:j]),at(pts[j===6?2:(j+1)%6]),.004,.004,lintel)
     }
   })
   for(const s of [-1,1]){
     box(oak,[1.244*s,1.584,.106],[.095,3.168,.159],.006,bed)
     wrap([1.244*s,3.023,.106],.094)
   }
   box(oak,[0,3.108,.106],[2.772,.161,.126],.006,bed)
   piece(iron,[0,2.929,.061],[0,2.929,.201],.129,.129)
   piece(brass,[0,2.929,.202],[0,2.929,.241],.047,.047)
   const slings=[line(rope,.014),line(rope,.014)],pull=line(rope,.016)
   const knot=group(origin,bed)
   if(west){
     piece(heart,[-.211,0,0],[.211,0,0],.037,.037,knot)
     wrap([0,0,0],.044,4,knot)
   }else{
     // A second sheave leads the rope out past the shoulder to a post winch.
     piece(iron,[1.244,2.926,.146],[1.244,2.926,.309],.101)
     piece(brass,[1.244,2.926,.306],[1.244,2.926,.345],.041)
     piece(rope,[.044,3.05,.182],[1.244,3.024,.242],.015)
     knot.position.set(1.244,1.893,.228)
     piece(heart,[0,0,-.066],[0,0,.123],.079,.079,knot)
     for(let k=0;k<5;k++)piece(rope,[0,0,.019*k],[0,0,.019*k+.018],.091,.091,knot)
     for(let w of [-.017,.114])piece(iron,[0,0,w],[0,0,w+.014],.11,.11,knot)
     piece(brass,origin,[0,0,.157],.036,.036,knot)
     piece(iron,[0,0,.148],[-.169,0,.148],.022,.022,knot)
     piece(pine,[-.169,0,.141],[-.169,0,.269],.026,.029,knot)
   }
   function hoist(p,q){
     lintel.position.set(0,1.579+.989*p-.142*q,.291-.508*q)
     lintel.rotation.z=.044*wave(p)
     for(const [j,w] of slings.entries()){
       const x=(j?1:-1)*.603
       setLength(w,[-.089,2.978,.136],[x,lintel.position.y+.085+lintel.rotation.z*x,lintel.position.z+.189])
     }
     if(west){
       knot.position.set(.321,2.633-p*1.202,.728)
       setLength(pull,[.11,2.978,.136],knot.position.toArray())
     }else{
       knot.rotation.z=-PI*3*(p-.13*q)
       setLength(pull,[1.344,2.926,.241],[1.335,1.893,.228+.078*p])
     }
   }
   hoist(0,0)
   if(west)work('Haul the dated lintel above its two shoulders',[.321,2.633,.728],[.321,1.431,.728],p=>hoist(p,0),'strain',{seconds:1.83,surface:'tarp'})
   else work('Wind the crank to raise the workshop lintel',[1.244,1.893,.393],null,p=>hoist(p,0),'strain',{mode:'turn',turns:1.5,seconds:1.88,surface:'tarp'})
   work('Guide the beam back onto both jambs',[-.354,2.56,.518],[-.354,2.218,.203],p=>hoist(1,p),'wood',{seconds:1.24})
   for(let s of [-1,1])knock([s*.861,h+.084,-.013],s<0?'Lock the left shoulder':'Lock the last shoulder and release the sling',()=>{},'pin')
 }
 r.total=queue.length
 function next(){
   const action=queue.shift()
   if(!action){r.finish();return}
   r.step({...action,done:next})
 }
 next()
}
