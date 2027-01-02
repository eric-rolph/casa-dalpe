import {ground} from '../site.js'
import {seeds} from './tableRecipes.js'
import {tau,GLAZE,WOOD,CLOTH,STONE,IRON,LEAF} from './tableArt.js'
import {sample,tint,ear,pod,flower} from './tableProduce.js'

const {sin,cos,PI,max,min}=Math
const chestnut=0x825437,sap=0xba8652,bark=0x61412c,twine=0xe0bd84,moss=0x637044
const X=10.89,Z=.91,D=.62,side=i=>i?-1:1
const center=i=>(i*2-1)*Z,loam=i=>ground(X,center(i))+.515
const navy=0x326867,clay=0xb05835

function walls(b,z){
 // Three recovered boards with the unpainted side out. The last one
 // reaches below the turf, including at the lower corner of this bed.
 for(const v of [-1,1]){
  for(let i=0;i<3;i++){
   const y=-.555+.226*i
   b.box([bark,chestnut,sap][i],0,y,v*.342,1.945,.221,.046,WOOD,0,.007)
   b.box([bark,chestnut,sap][i],v*.944,y,0,.642,.222,.048,WOOD,PI/2)
   for(const x of [-.894,.894]){
    b.rod(0x3c3023,[x,y,v*.359],[x,y,v*.37],.012,.009,7,IRON)
    b.box(0x523322,x*.94,y+.031,v*.366,.104,.002,.002,WOOD)
   }
  }
  for(const x of [-.885,.885]){
   const floor=ground(X+x,z+v*.285)-ground(X,z)-.54
   b.box(0x775736,x,(floor+.061)*.5,v*.279,.072,.061-floor,.069)
   b.disk(0x44392b,x,.061,v*.279,.013,.006,8,IRON)
  }
  // A weathered old blue-painted strip on the battens, broken in places.
  for(let i=0;i<7;i++)b.box(i===2?0x817953:0x527671,-.779+i*.263,-.034,v*.365,.224+b.r()*.045,.014,.004,WOOD,0,.001)
 }
 b.box(0x402918,0,-.196,0,1.85,.35,.65,STONE)
}
function soil(b,p,size){
 const wet=p.wet||size>.42,earth=wet?0x4e3524:0x795537
 b.box(earth,0,-.036,0,.621,.066,.645,STONE)
 for(let i=0;i<4;i++){
  const z=-.23+.154*i
  b.oval(wet?0x513722:0x815b37,0,-.013,z,.302,.042,.084,9,STONE)
 }
 for(let j=0;j<21;j++){
  const x=b.r()*.55-.275,z=b.r()*.56-.28,r=.008+b.r()*.016
  if(j%4===0)b.rod(p.mulched?0xbb985e:0x98713d,[x,.02,z],[x+.037,.028,z-.016],.003,.002,4)
  else b.oval(j%3?earth:0x857258,x,.018,z,r,r*.62,r*.96,5,STONE)
 }
 if(p.mulched)for(let i=0;i<21;i++){
  const a=i*2.4,x=cos(a)*(.14+b.r()*.07),z=sin(a)*.15
  b.rod(0xc09e68,[x,.029,z],[x+.072,.031,z+.04*sin(a)],.004,.002,4)
 }
 if(wet)for(let i=0;i<7;i++)b.oval(0x917f61,(b.r()-.5)*.32,.025,i%2?.084:-.088,.009,.005,.006,5,GLAZE)
}
function climb(b,k,h,ripe,tied){
 const bean=k==='bean',col=bean?0x558439:0x486c34
 for(let j=-1;j<=1;j+=2){
  const x=.15*j
  b.rod(bark,[x,0,.084],[x*.88,.75,.066],.012,.008,6,WOOD)
  b.ring(twine,x*.89,.682,.067,.012,.003,8)
 }
 b.rod(sap,[-.195,.679,.066],[.19,.692,.066],.009,.01,6,WOOD)
 for(let j=-1;j<=1;j+=2){
  const path=[],x=.146*j
  for(let i=0;i<=10;i++){
   const a=i*1.32,h0=i/10*h,dx=x-.018*j*h0+.036*cos(a),z=.062+.039*sin(a)
   path.push([dx,h0,z])
   if(i%2){
    for(let q=-1;q<=1;q+=2)b.leaf(col,dx,h0,z,a+q*.73,.119*h+.072,.058*h,.042+h*.018,.047*h,5)
    if(ripe&&i>1){
     if(bean)pod(b,dx,h0,z,1.34)
     else sample(b,k,dx,h0-.079,z-.047,i===5?.117:.094)
    }else if(h>.3)flower(b,dx,h0,z-.028,bean?0xc74d32:0xffd041)
   }
  }
  b.tube(0x598443,path,.006,5)
  if(tied)b.ring(0xc57949,x,.56*h,.066,.033,.005,11,CLOTH)
 }
}
function plants(b,p,st,season){
 const key=p.seed,ripe=st.phase==='ripe',size=st.size
 if(!key)return
 const c=key==='chicory'?0x8d3444:key==='beet'?0x6d5737:season==='winter'?0x57704a:0x59823b
 if(st.phase==='seed'){
  for(let i=-1;i<=1;i++)b.oval(tint[key],i*.127,.031,-.066,.014,.007,.011,7)
 }else if(key==='bean'||key==='tomato')climb(b,key,size*.676,ripe,p.tied)
 else if(key==='rye'){
  for(let i=0;i<18;i++){
   const x=(b.r()-.5)*.446,z=(b.r()-.5)*.31,h=(.42+.26*b.r())*size
   b.leaf(ripe?0xbb983e:0x6e873e,x,.012,z,i*2.4,.15*size,h*.68,.012,h*.21,4)
   if(ripe)ear(b,x,0,z,h)
   else b.rod(0x859c4d,[x,.01,z],[x+.023,h,z],.004,.002,4)
  }
 }else if(['squash','courgette','aubergine','pepper'].includes(key)){
  const bush=key==='aubergine'||key==='pepper',h=(bush?.44:.163)*size
  b.rod(0x648b36,[0,0,0],[0,h,0],.014,.007,6)
  for(let j=0;j<10;j++){
   const a=j*2.4,y=h*(j+1)/10,x=.135*size*cos(a),z=.14*size*sin(a)
   b.rod(0x677f34,[0,y*.59,0],[x,y,z],.006,.004,5)
   for(let i=-1;i<=1;i++)b.leaf(c,x,y,z,a+i*.56,(bush?.105:.143)*size,-.053*size,.041*size,.036*size,4)
   if(j%4===1&&size>.5)flower(b,x,y+.014,z,bush?0xf1c6b9:0xffab19,.035)
  }
  if(ripe){
   sample(b,key,.105,bush?.172:.017,-.125,bush?.134:.235)
   sample(b,key,-.146,bush?.138:.017,-.084,bush?.11:.15)
  }
 }else{
  const herbs=['thyme','mint','violet'].includes(key),bulb=['beet','radish','turnip','garlic','fennel'].includes(key)
  for(let j=0;j<5;j++){
   const x=j===0?0:.164*cos(j*PI/2+.42),z=j===0?0:.156*sin(j*PI/2+.42)
   const s=(.86+.18*b.r())*size
   if(ripe&&bulb)sample(b,key,x,-.011,z,.095)
   if(ripe&&key==='carrot')b.oval(tint[key],x,.015,z,.036,.031,.038,8,STONE)
   const h=(key==='leek'?.414:herbs?.19:.24)*s
   if(herbs||key==='leek')b.rod(0x96a052,[x,0,z],[x,h,z],.007,.003,5)
   for(let i=0;i<8;i++){
    const a=i*2.4+j,v=i/9,y=herbs?v*h:.02
    b.leaf(c,x,y,z,a,(herbs?.086:.12)*s,h*(herbs?.23:.32+.65*v),
     (key==='chicory'?.054:herbs?.022:key==='leek'?.016:.032)*s,h*.21,4)
   }
   if(herbs&&size>.5)flower(b,x,h,z,key==='violet'?0x9363c0:0xe2c6bf,key==='violet'?.037:.019)
  }
 }
 if(p.tied){
  b.rod(bark,[-.18,0,-.128],[-.205,.28,-.128],.01,.007,6)
  b.ring(0xcb6f4d,-.2,.221,-.128,.014,.005,9)
 }
}

function hoops(b,open,side){
 for(let j=-1;j<=1;j++){
  const x=j*.742,path=[]
  for(let i=0;i<=20;i++){
   const a=PI*i/20
   path.push([x,.03+.81*sin(a),.328*cos(a)])
  }
  b.tube(0xa58a56,path,.009,6,WOOD)
  if(!open)b.ring(twine,x,.834,0,.019,.005,8)
 }
 // A bound roll of linen. Drawn over the crop, leave broad gaps on the
 // picking side. Light can reach the soil even with both frames covered.
 if(open){
  for(let i=0;i<13;i++){
   const x=-.9+i*.15,r=.058
   let prev
   for(let j=0;j<=9;j++){
    const a=(.03+.72*j/9)*PI,row=[],h=.032+.815*sin(a),z=-side*.333*cos(a)
    for(const u of [-1,1]){
     const v=u*r
     row.push(b.pt(x+v,h-.012*(i%2),z,u===1?0xd4c696:0xefe3c1,.92,(1+u)/2,j/9,CLOTH))
    }
    if(prev)b.join(prev,row,1)
    prev=row
   }
  }
 }
}
function barrel(b,y){
 b.turn(chestnut,0,0,0,[[0,-y],[.181,-y],[.208,-.32],[.19,-.023],[.171,-.023],[.17,-.14],[0,-.14]],16,WOOD)
 for(const h of [-.49,-.18,-.053])b.ring(0x594f43,0,h,0,h===-.053?.194:.201,.011,18,IRON)
 b.box(0xad7c44,0,-.015,0,.418,.03,.26)
}
function can(b){
 b.turn(navy,0,0,0,[[0,0],[.107,0],[.118,.019],[.123,.194],[.115,.211],[.075,.222],[.066,.217],[.061,.172],[0,.167,0x254341]],18,GLAZE)
 for(const y of [.02,.163,.193])b.ring(0x93a889,0,y,0,.12,.004,20,IRON)
 b.tube(0x3b7c73,[[-.093,.088,0],[-.16,.16,0],[-.148,.273,0],[-.097,.335,0],[.04,.336,0],[.094,.198,0]],.013,8,GLAZE)
 b.rod(0x477d6d,[.08,.042,0],[.332,.249,0],.038,.014,10,GLAZE)
 b.rod(0xb88a51,[.319,.241,0],[.361,.272,0],.014,.044,12,IRON)
}
export function garden({game,art,touch,life,aim}){
 const {s}=life,plots=[],covers=[]
 for(let j=0;j<2;j++){
  const z=center(j),y=loam(j)
  art.fixed(null,'planks.'+j,[X,y,z],b=>walls(b,z),'wood')
  art.block('box.'+j,X,z,1.95,.735,y+.35)
  const roll=touch('cover.'+j,[X,y+.088,z-side(j)*.37],[1.89,.125,.122],'cloth',()=>life.cover(j))
  art.fixed(roll.root,'roll.'+j,[0,0,0],b=>{
   b.rod(twine,[-.952,0,0],[.952,0,0],.047,.048,11,CLOTH)
   for(const x of [-.744,-.678,.68,.744]){
    b.rod(0x924531,[x-.012,0,0],[x+.012,0,0],.051,.051,11,CLOTH)
    b.rod(bark,[x,.01,.01],[x,-.128,side(j)*.04],.01,.01,6,WOOD)
   }
  })
  covers.push(art.part(null,'hoops.'+j,[X,y,z]))
  for(let u=0;u<3;u++){
   const i=j*3+u,x=X+(u-1)*D
   const control=touch('row.'+i,[x,y+.076,z],[.599,.177,.59],'wood',()=>life.bed(i),{
    gesture:()=>life.stage(i).phase==='ripe'?'pick':!s.rows[i].seed?'sow':s.rows[i].wet?'tie':'sweep',
    watered:(n,liquid='water')=>n>0&&/water|melt/.test(liquid)&&life.bed(i,true)})
   const earth=art.part(control.root,'dirt.'+i,[0,-.076,0]),plant=art.part(control.root,'vines.'+i,[0,-.076,0])
   plots.push({control,earth,plant,x,z,y})
  }
 }
 const nx=12.405,nz=.015,pitch=.243,ny=ground(nx,nz)+.633
 // A stepped potting bench. The whole length of each open crate is a
 // target, divided by the real partitions, so a thumb in the straw counts.
 art.fixed(null,'seedbox',[nx,ny,nz],b=>{
  for(const x of [-.292,.292])for(const z of [-.66,.66]){
   const low=ground(nx+x,nz+z)-ny-.06
   b.box(bark,x,low*.5,z,.072,-low,.075)
  }
  for(let i=0;i<3;i++){
   const x=(i-1)*.23,y=i*.158
   b.box(sap,x,y-.07,0,1.516,.136,.228,WOOD,PI/2)
   if(i)b.box(bark,x,(y-.136)/2,0,.216,y+.136,1.48)
   b.box(0x553e29,x,y+.002,0,.206,.01,1.467,STONE)
   b.box(chestnut,x-.104,y+.043,0,.022,.088,1.491)
   for(let j=-3;j<=3;j++)b.box(sap,x,y+.03,pitch*j,.216,.067,.017)
  }
 },'wood')
 art.block('dresser',nx,nz,.708,1.52,ny+.31)
 const seedsAt={}
 for(let i=0;i<3;i++){
  const x=nx+(i-1)*.23,y=ny+i*.158
  const group=touch('starts.'+i,[x,y+.083,nz],[.221,.176,pitch*6],'ceramic',j=>life.seed(seeds[i*6+j]),
   {axis:'z',n:6})
  art.fixed(group.root,'pots.'+i,[0,-.083,0],b=>{
   for(let j=0;j<6;j++){
    const z=pitch*(j-2.5),key=seeds[i*6+j]
    seedsAt[key]=[x,y+.105,z+nz];aim('seed.'+key,seedsAt[key])
    b.turn(clay,0,0,z,[[0,0],[.053,.002],[.075,.074],[.081,.08],[.081,.092],[.065,.092],[.064,.08,0x463521],[0,.077,0x443223]],11,STONE)
    sample(b,key,0,.079,z,.121)
   }
  })
 }
 const ring=art.fixed(null,'selection',seedsAt[s.seed],b=>{
  b.ring(0xf8cd71,0,-.013,0,.085,.009,17,IRON)
  b.tube(0xd24b2b,[[-.078,0,.027],[-.113,-.04,.045],[-.148,-.098,0]],.012,6,CLOTH)
 })
 const ax=10.88,az=1.745,ay=ground(ax,az)+.58
 art.fixed(null,'cask',[ax,ay,az],b=>barrel(b,.64),'wood')
 art.block('barrel',ax,az,.415,.408,ay)
 const tap=touch('can',[ax,ay+.147,az],[.38,.325,.277],'tin',life.can,{gesture:()=>'pour'})
 const jug=art.fixed(tap.root,'rose',[0,-.147,0],can)
 const water=art.part(tap.root,'fill',[0,-.147,0])
 const drops=art.fixed(null,'drops',[ax,ay,az],b=>{
  for(let i=0;i<22;i++){
   const x=(b.r()-.5)*.1,y=b.r()*.31,z=(b.r()-.5)*.113
   b.rod(0x9fcbd7,[x,y,z],[x*.9,y+.029,z*.93],.003,.0015,4,GLAZE)
  }
 })
 drops.visible=false;drops.castShadow=false
 art.moving(ring,jug,drops)
 // From the houses the silhouette, sowing pattern and colour remain.
 // Each thorn, strand of straw and seed pot is left for a closer look.
 const distant=art.away(art.part(null,'far.beds'))
 function outline(b){
  for(let j=0;j<2;j++){
   const y=loam(j),z=center(j)
   b.box(0x5a3b27,X,y-.01,z,1.856,.055,.65,STONE,0,0)
   b.rod(twine,[X-.95,y+.088,z-side(j)*.37],[X+.95,y+.088,z-side(j)*.37],.048,.048,5,CLOTH)
   if(s.hoops[j])hoops(b,true,side(j))
   else for(const x of [X-.742,X,X+.742]){
    const path=[]
    for(let i=0;i<=8;i++)path.push([x,y+.03+.81*sin(i*PI/8),z+.328*cos(i*PI/8)])
    b.tube(0xa58a56,path,.009,4,WOOD)
   }
  }
  for(let i=0;i<6;i++){
   const p=s.rows[i],st=life.stage(i)
   if(!p.seed||st.phase==='seed')continue
   const {x,y,z}=plots[i],k=p.seed,rye=k==='rye',vine=k==='bean'||k==='tomato'
   const c=rye&&st.phase==='ripe'?tint.rye:k==='chicory'?tint.chicory:0x60823c
   const h=st.size*(vine||rye?.65:k==='leek'||k==='pepper'||k==='aubergine'?.416:.226)
   for(const m of [-1,1]){
    const u=x+.128*m
    if(vine)b.rod(bark,[u,y,z+.07],[u,y+.75,z+.07],.011,.009,4)
    b.oval(c,u,y+.52*h,z,h<.13?.072:.135,h*.51,.158,6,LEAF)
    if(rye)for(let n=-1;n<=1;n++)b.rod(c,[u,y+.02,z],[u+.07*n,y+h*1.05,z+.066*n],.016,.008,4)
    if(st.phase==='ripe'&&!rye&&!['bean','thyme','leek','mint'].includes(k)){
     const r=k==='squash'?.085:.046
     b.oval(tint[k],u,y+.42*h,z+side(i<3?0:1)*.141,r,r,r,6)
    }
   }
  }
  for(let i=0;i<3;i++){
   const x=nx+(i-1)*.23,y=ny+.05+i*.158
   b.box(clay,x,y,nz,1.39,.083,.135,STONE,PI/2,0)
   for(let n=0;n<6;n++)b.oval(tint[seeds[i*6+n]],x,y+.078,nz+pitch*(n-2.5),.045,.034,.043,5)
  }
  b.rod(navy,[ax,ay,az],[ax,ay+.22,az],.115,.109,7,GLAZE)
  b.rod(navy,[ax+.09,ay+.046,az],[ax+.36,ay+.272,az],.037,.016,5)
  b.tube(navy,[[ax-.11,ay+.136,az],[ax-.083,ay+.331,az],[ax+.05,ay+.336,az],[ax+.09,ay+.197,az]],.012,4)
 }
 const stitch=covers.map((cover,i)=>art.row('bed.'+i,[cover,...plots.slice(3*i,3*i+3).flatMap(p=>[p.earth,p.plant])]))
 function draw(){
  const season=game.journey.now.season
  for(let j=0;j<2;j++)art.update(covers[j],s.hoops[j],b=>hoops(b,s.hoops[j],side(j)))
  plots.forEach(({earth,plant},i)=>{
   const p=s.rows[i],st=life.stage(i)
   art.update(earth,[p.wet,p.mulched,st.phase].join(),b=>soil(b,p,st.size))
   art.update(plant,[p.seed,st.phase,st.size,p.tied,season].join(),b=>plants(b,p,st,season))
   // Hands pick at the height of the fruit, not at the top of a bare stake.
   const height=({rye:.645,bean:.662,tomato:.662,leek:.39,pepper:.435,aubergine:.435})[p.seed]||.235
   plots[i].control.grow(st.size*height)
  })
  for(const sew of stitch)sew()
  art.update(distant,[s.hoops,...s.rows.map((p,i)=>p.seed+life.stage(i).size)].join(),outline)
  ring.position.fromArray(seedsAt[s.seed])
  art.update(water,s.can,b=>{if(s.can)b.disk(0x71a6a1,0,.17+s.can*.011,0,.059,.004,16,GLAZE)})
 }
 function tick(){
  let pour=0,target
  for(let i=0;i<6;i++){
   const o=plots[i],k=o.control.motion
   if(k>pour&&o.control.gesture==='sweep'&&s.rows[i].wet){pour=k;target=o}
  }
  drops.visible=pour>.42
  if(target){
   const w=min(1,pour*2)
   jug.position.set((target.x-.37-ax)*w,-.147+(target.y+.47-ay)*w,(target.z-az)*w)
   jug.rotation.z=-1.04*w
   drops.position.set(target.x+.036,target.y+.046,target.z)
   drops.scale.y=max(.01,w)
  }else{jug.position.set(0,-.147,0);jug.rotation.z=tap.motion*-.28}
  water.visible=!!s.can&&!target
 }
 // Clip falling drops to the actual thirteen bands of cloth. There are
 // gaps near the picking edge and between neighbouring strips.
 function rainTop(x,z){
  if(x<X-.96||x>X+.96)return -Infinity
  for(let j=0;j<2;j++){
   const p=plots[3*j+1]
   if(Math.abs(z-p.z)>.37)continue
   if(!s.hoops[j])return p.y+.025
   const strip=Math.round((x-X+.9)/.15),v=(z-p.z)*side(j)/.333
   if(Math.abs(x-X+.9-strip*.15)>.058||v<-.99556||v>.70711)return p.y+.025
   return p.y+.032+.815*Math.sqrt(1-v*v)-.012*(strip%2)
  }
  return -Infinity
 }
 return {draw,tick,rainTop}
}
