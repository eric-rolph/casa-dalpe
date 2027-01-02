
import * as T from 'three'
import {ground} from '../site.js'
import {stir} from '../ladle.js'
import {crocks} from './tableRecipes.js'
import {sample,tint} from './tableProduce.js'
import {tau,IRON,GLAZE,STONE,WOOD,CLOTH} from './tableArt.js'
import {ash,blue,bronze,oak,rust,white,basket,bowl,burner,iron,knife,ladle,dough,serving,flames} from './tableVessels.js'

const {sin,cos,min,max,PI}=Math
const X=8.08,Z=1.06,Y=ground(X,Z)+.872
// The basket sits flush with the trestle. Leave passing space to the tap.
const stoolX=6.525,stoolZ=Z
const rail=8.16,slot=.236,hamp=8.414,step=.279
const hull=0x604026,fir=0xb98048,cord=0xdbbb7c,reed=0xe6d1a6
const rim=(b,x,z,r)=>b.ring(bronze,x,.008,z,r,.003,14,IRON)

function table(b){
 for(const s of [-1,1]){
  for(const j of [-1,1]){
   const x=s*1.128,z=.37*j,foot=ground(X+x,Z+z)-Y-.11
   b.box(hull,x,foot*.5,z,.11,-foot,.117)
   b.box(0x776953,x,foot+.08,z,.158,.142,.15,STONE)
   b.disk(0x633819,x,-.004,z,.012,.006,7,IRON)
  }
  b.box(oak,s*1.124,-.113,0,.118,.139,.962)
  b.box(0x80532b,s*1.124,-.5,0,.117,.092,.882)
  // Draw-bored trestles, a split wedge left proud on the outside.
  b.box(fir,1.207*s,-.473,0,.054,.184,.045)
  b.box(oak,0,-.122,s*.392,2.281,.105,.065)
 }
 b.box(0x825b39,0,-.472,0,2.47,.096,.113)
 for(let j=0;j<5;j++)b.box([0x9a6840,0xad7e53,0x90603c,0x936542,0xa17750][j],0,-.03,(j-2)*.204,2.6,.06,.2)
}
function benches(b){
 // Match the person standing on the upslope side of the serving ledge.
 const ty=ground(8.99,2.731)+.756-Y
 for(const a of [-1,1])for(const v of [-1,1]){
  const x=.91+.29*a,z=.9+.184*v,low=ground(X+x,Z+z)-Y-.10
  b.box(hull,x,(low+ty)*.5,z,.076,ty-low,.077)
 }
 for(let i=-1;i<=1;i++)b.box(oak,.91,ty-.028,.9+.198*i,.804,.056,.195)
 for(const a of [-1,1])for(const v of [-1,1]){
  const under=ground(stoolX+.163*a,stoolZ+.189*v)-Y-.09
  b.box(oak,stoolX-X+.163*a,(under-.254)*.5,stoolZ-Z+.189*v,.053,-.254-under,.061)
 }
 b.box(hull,stoolX-X,-.277,stoolZ-Z,.49,.046,.531)
 for(let j=0;j<2;j++){
  const x=rail-X
  b.box(oak,x,.213+j*.286,.334,1.52,.038,.255)
  b.box(fir,x,.272+j*.286,.449,1.51,.098,.024)
 }
 for(const s of [-1,1]){
  b.box(hull,rail-X+s*.736,.415,.417,.055,.83,.071)
  b.rod(0x714a2d,[1.142*s,-.11,.371],[1.145*s,1.346,.377],.056,.04,9,WOOD)
  b.rod(oak,[1.145*s,1.292,.42],[1.145*s,1.183,-.59],.045,.039,8,WOOD)
  b.rod(0x714e2d,[1.142*s,.901,.38],[1.145*s,1.215,-.32],.027,.027,7,WOOD)
  for(let j=0;j<3;j++)b.ring(cord,s*1.145,1.171+j*.017,.376,.046,.009,11)
 }
 b.rod(0x574333,[-1.216,1.291,.403],[1.216,1.291,.403],.045,.046,8,WOOD)
}
function awning(b,open){
 if(!open){
  b.rod(reed,[-1.208,1.378,.351],[1.208,1.378,.351],.062,.057,14,CLOTH)
  for(const x of [-1.14,-1.04,1.015,1.122])b.rod(rust,[x-.011,1.378,.351],[x+.011,1.378,.351],.066,.066,13,CLOTH)
  return
 }
 // Bowed between battens, handwoven ochre selvedge and a loose hem.
 let prev
 for(let j=0;j<=12;j++){
  const v=j/12,z=.476-v*1.124,row=[]
  for(let i=0;i<=30;i++){
   const x=2*i/30-1
   const y=1.354-.114*v-.063*(1-x*x)*(v*.83+.17)+.007*sin(x*43+2*v)-(j===12?.079:0)
   const col=[1,3,27,29].includes(i)?rust:i%4===0?0xe5ce9e:0xf2e5c6
   row.push(b.pt(x*1.214,y,z,col,.97+.042*cos(x*47),i/30,v,CLOTH))
  }
  if(prev)b.join(prev,row,30)
  prev=row
 }
}
function linen(b,x,z,w,d){
 b.box(0xeedfc0,x,.004,z,w,.008,d,CLOTH,0,.002)
 for(const q of [-1,1])for(const v of [0,.021]){
  b.box(rust,x+q*(w*.5-.03-v),.0085,z,.008,.001,d,CLOTH,0,0)
  b.box(0xae6650,x,.0095,z+q*(d*.5-.03-v),w,.001,.008,CLOTH,0,0)
 }
}
function railSling(b){
 b.box(0x6b492e,0,-.089,0,step*6,.03,.222)
 for(const s of [-1,1]){
  b.box(fir,0,-.042,s*.1,step*6,.078,.024)
  b.box(oak,.827*s,-.034,0,.028,.142,.217)
 }
 for(let j=1;j<6;j++)b.box(oak,step*(j-3),-.038,0,.021,.09,.212)
 for(let j=0;j<6;j++){
  const x=step*(j-2.5)
  b.oval(0xc5a665,x,-.048,0,.117,.043,.082,8,CLOTH)
  for(let i=0;i<5;i++)b.rod(0xdcbc7f,[x-.055,-.027,.054*sin(i*2.4)],[x+.081,-.014,.047*cos(i*2.4)],.002,.002,4)
 }
}
function pantry(b,i){
 for(let j=0;j<6;j++){
  const x=slot*(j-2.5),key=crocks[6*i+j],c=i?0xbe764b:blue
  b.turn(c,x,0,0,[[0,0],[.063,.002],[.081,.028],[.088,.056],[.081,.059,white],[.076,.043,white],[0,.025,white]],14,GLAZE)
  b.ring(white,x,.05,0,.087,.003,14)
  sample(b,key,x,.036,0,.134)
 }
}
function keepsakes(b,s){
 const found=Object.keys(s.picked),line=[]
 for(let i=0;i<19;i++){
  const x=-.981+i*.11,h=.963-.128*(1-(x/.99)**2)
  line.push([x,h,.366])
  if(i<found.length){
   b.rod(cord,[x,h,.364],[x,h-.109,.352],.0026,.002,4)
   b.leaf(0x92824a,x,h-.053,.353,1.6,.04,-.123,.026,.011)
   b.oval(tint[found[i]],x,h-.129,.339,.033,.045,.029,8,CLOTH)
  }
 }
 b.tube(cord,line,.0033,5)
 for(let i=0;i<min(12,s.cooked);i++){
  const r=.003+b.r()*.008
  b.oval(0x4c301d,-.69+b.r()*.29,.002,-.274+b.r()*.346,r,.001,r*.56,6,STONE)
 }
 for(let i=0;i<min(8,s.shared);i++)b.box(0x583d2d,1.164-i*.028,-.028,-.508,.006,.027,.005,WOOD,.1,0)
}

export function kitchen({game,art,touch,life,aim}){
 const {s}=life,origin=[X,Y,Z],guest=ground(8.99,2.731)+.756
 art.fixed(null,'trestle',origin,table,'wood')
 art.fixed(null,'shelves',origin,benches,'wood')
 art.block('counter',X,Z,2.6,1.023,Y)
 art.block('annex',8.99,1.96,.806,.599,guest)
 art.block('stool',stoolX,stoolZ,.49,.531,Y-.254)
 const roof=art.part(null,'sheet',origin),traces=art.part(null,'line',origin)
 const aw=touch('shade',[9.225,Y+.816,1.347],[.145,.397,.155],'cloth',life.linen)
 art.fixed(aw.root,'haul',[0,0,0],b=>{
  b.rod(cord,[0,0,0],[0,.46,.049],.007,.007,6)
  b.tube(0xd7b466,[[0,.168,-.049],[-.031,.02,-.067],[0,-.036,-.068],[.035,.02,-.069],[0,.166,-.052]],.006,5)
  b.rod(blue,[-.06,0,-.079],[.06,0,-.079],.018,.018,9,GLAZE)
 })
 const invite=touch('invite',[7.018,Y+.49,1.361],[.291,.349,.175],'cloth',life.invite)
 const flag=art.part(invite.root,'flag')
 const returned=touch('parcel',[stoolX,Y-.122,stoolZ],[.454,.27,.466],'wicker',life.parcel)
 art.fixed(returned.root,'willow',[0,-.132,0],b=>basket(b,0,0,0,.21,.143))
 const parcel=art.part(returned.root,'gift',[0,-.132,0])
 // The pantry is fixed above the bench. The wicker tray below belongs
 // to the whole household and holds only what is actually in the bag.
 for(let i=0;i<2;i++){
  const y=Y+.232+i*.286
  const c=touch('crocks.'+i,[rail,y+.087,1.392],[6*slot,.188,.213],'ceramic',j=>life.add(crocks[i*6+j]),{n:6})
  art.fixed(c.root,'crockery.'+i,[0,-.087,0],b=>pantry(b,i))
  for(let j=0;j<6;j++)aim('crock.'+crocks[i*6+j],[rail+slot*(j-2.5),y+.108,1.38])
 }
 const harvest=touch('harvest',[hamp,Y+.104,1.117],[step*6,.204,.215],'wicker',j=>life.add(life.tray()[j]),{n:6})
 art.fixed(harvest.root,'tray',[0,0,0],railSling)
 const edible=art.part(harvest.root,'stored')
 for(let j=0;j<6;j++)aim('harvest.'+j,[hamp+step*(j-2.5),Y+.146,1.117])
 const handle=touch('handle',[7.438,Y+.248,1.172],[.16,.226,.172],'wood',()=>life.turn())
 art.fixed(handle.root,'bow',[0,0,0],b=>{
  b.tube(oak,[[.146,-.157,.06],[-.041,-.073,.051],[-.061,.018,.012],[-.059,.045,-.062],[.146,-.132,-.063]],.014,8,WOOD)
  b.rod(0xbb7641,[-.056,-.046,-.022],[-.059,.074,-.023],.027,.031,9)
 })
 const board=touch('board',[8.1,Y+.026,.782],[.687,.054,.437],'wood',
  ()=>s.board.length?s.cuts<s.board.length?life.chop():life.pan():life.spoon(),{gesture:()=>life.gesture()||'tap'})
 art.fixed(board.root,'block',[0,-.026,0],b=>{
  b.box(0xc79258,0,.026,0,.686,.052,.427,WOOD,0,.012)
  for(let i=0;i<36;i++)b.box(i%3?0xa5784a:0xe4b678,(b.r()-.5)*.45,.0527,(b.r()-.5)*.224,
   .031+b.r()*.108,.0007,.0012,WOOD,b.r()*1.06-.53,0)
  for(const x of [-.289,.289])rim(b,x,.132,.013)
 })
 const food=art.part(board.root,'board.food',[0,.027,0])
 const blade=art.fixed(board.root,'knife',[.268,.028,-.046],knife)
 const pestle=art.fixed(board.root,'pestle',[0,0,0],b=>{
  b.turn(0x7a6b5a,0,0,0,[[0,0],[.016,.003],[.021,.011],[.019,.038],[.011,.051],[.014,.146,oak],
   [.017,.153,oak],[.014,.163,oak],[0,.17,oak]],11,STONE)
  b.ring(bronze,0,.061,0,.013,.002,11,IRON)
 })
 const measure=art.fixed(board.root,'measure',[0,0,0],b=>{
  b.oval(0x9f6844,0,.005,0,.018,.005,.023,9,WOOD)
  b.rod(0x98613c,[0,.008,-.011],[0,.142,-.09],.005,.007,7,WOOD)
 })
 const towel=touch('towel',[7.663,Y+.048,.767],[.148,.104,.401],'cloth',(_j,_hit,rub)=>life.putBack(rub))
 art.fixed(towel.root,'wipe',[0,0,0],b=>{
  for(let j=0;j<4;j++)b.box(j===2?rust:reed,.006*j,j*.013-.041,.009*j,.118,.015,.301,CLOTH,.024*j)
  b.box(rust,.019,.006,-.064,.114,.005,.021,CLOTH)
  b.box(blue,.019,.008,-.088,.114,.003,.006,CLOTH)
 })
 const fav=touch('spoon',[8.532,Y+.051,.793],[.141,.109,.411],'wood',(_j,_hit,slide)=>life.spoon(slide))
 art.fixed(fav.root,'house',[0,-.04,0],b=>{
  b.rod(0xa36536,[0,.016,-.184],[0,.021,.061],.021,.013,8,WOOD)
  b.turn(oak,0,0,.104,[[0,0],[.041,.02],[.045,.026],[.038,.024],[0,.009]],12,WOOD,0,1,1.34)
 })
 const tied=art.part(fav.root,'threads')
 const fire=touch('wood',[6.977,Y+.103,.833],[.21,.209,.48],'wood',life.fuel)
 const split=art.part(fire.root,'fuel')
 const pan=touch('pan',[7.338,Y+.123,.807],[.437,.248,.435],'iron',life.pan,
  {gesture:()=>life.gesture()||'stir',round:true})
 art.fixed(pan.root,'range',[0,-.123,0],b=>{burner(b)})
 const skillet=art.fixed(pan.root,'enamel',[0,-.042,0],iron)
 const spoon=art.fixed(pan.root,'ladle',[0,0,0],ladle)
 const pot=art.part(pan.root,'filling',[0,-.042,0])
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const glaze=new T.MeshBasicMaterial({color:0xfef0df,transparent:true,opacity:.139,depthWrite:false,side:T.DoubleSide})
 const flame=art.part(pan.root,'burn',[0,-.123,0],false,light),steam=art.part(pan.root,'steam',[0,.103,0],false,glaze)
 flame.castShadow=steam.castShadow=false
 const eat=touch('eat',[8.77,Y+.057,.783],[.245,.117,.274],'ceramic',()=>life.dine(false),{round:true})
 const share=touch('share',[9.09,Y+.057,.783],[.252,.117,.274],'ceramic',(_slot,_hit,slide)=>life.dine(true,slide),{round:true,gesture:()=>s.offered?'tap':'pass'})
 // The spare spoon also passes a meal with a single key or tap.
 // A second tap at the receiving end can never spend another portion.
 const passing=touch('pass',[9.304,Y+.036,.789],[.126,.072,.336],'wood',()=>life.dine(true,true),{gesture:()=>s.offered?'tap':'pass'})
 art.fixed(passing.root,'rest',[0,-.036,0],b=>{
  b.box(rust,0,.007,0,.116,.014,.329,CLOTH)
  for(const z of [-.105,-.091,.125])b.box(reed,0,.015,z,.114,.002,.007,CLOTH,0,0)
 })
 const spare=art.part(passing.root,'spare',[0,-.02,0])
 function eatingSpoon(b,x,y,z){
  b.rod(fir,[x,y+.011,z-.118],[x,y+.011,z+.053],.011,.006,7,WOOD)
  b.rod(rust,[x,y+.011,z-.11],[x,y+.011,z-.091],.012,.012,8,CLOTH)
  b.turn(oak,x,y,z+.082,[[0,0],[.024,.009],[.026,.016],[.021,.014],[0,.005]],13,WOOD,0,1,1.43)
 }
 const ledge=touch('guest',[8.99,guest+.063,1.96],[.41,.128,.321],'ceramic',life.clear)
 const mine=art.part(eat.root,'bowl',[0,-.045,0]),other=art.part(share.root,'second',[0,-.045,0]),passed=art.part(ledge.root,'place',[0,-.051,0])
 art.fixed(null,'napkins',origin,b=>{linen(b,.848,-.266,.692,.406)})
 art.fixed(null,'second.cloth',[8.99,guest,1.96],b=>linen(b,0,0,.605,.425))

 const pin=art.fixed(pan.root,'rolling',[0,.087,0],b=>{
  b.rod(fir,[-.111,0,0],[.111,0,0],.032,.032,13,WOOD)
  for(const i of [-1,1])b.rod(hull,[.111*i,0,0],[.151*i,0,0],.014,.014,8,WOOD)
 })
 const sparks=art.fixed(null,'coals',[7.335,Y+.048,.81],b=>{
  for(let i=0;i<8;i++){
   const a=tau*i/8
   b.rod(i%2?0x5e3d2e:ash,[cos(a)*.091,0,sin(a)*.091],[cos(a)*.222,.014,sin(a)*.212],.012,.018,6,STONE)
  }
 })
 // A glazed jug with a pinched spout. Its stream begins at the lip
 // after the wrist turns, and ends exactly at the current broth level.
 const jug=art.fixed(pan.root,'jug',[-.199,-.123,.414],b=>{
  b.turn(0x476f71,0,0,0,[[0,.001],[.054,.001],[.071,.036],[.074,.095],[.06,.124],[.052,.152],
   [.058,.173],[.054,.176,white],[.048,.153,white],[.056,.122,white],[0,.106,0x779b9b]],19,GLAZE)
  b.tube(0x385858,[[-.041,.138,0],[-.089,.143,0],[-.112,.11,0],[-.113,.073,0],[-.065,.042,0]],.01,8,GLAZE)
  b.rod(0x45777b,[.036,.143,0],[.09,.169,0],.025,.013,8,GLAZE)
  b.ring(white,0,.089,0,.074,.003,18)
 })
 const stream=art.fixed(pan.root,'pour',[0,0,0],b=>b.rod(0xb7d6d1,[0,-.5,0],[0,.5,0],.004,.007,8,GLAZE))
 stream.visible=false;stream.castShadow=false
 const lip=new T.Vector3(),pool=new T.Vector3(-.012,.043,.026),up=new T.Vector3(0,1,0)
 art.moving(blade,skillet,pin,spoon,sparks,jug,stream,pestle,measure)
 art.skyline(roof)
 const cake=k=>['bread','cake','tart'].includes(k)
 const rolling=()=>s.heat&&cake(life.current().key)&&['knead','roll','score','fold'].includes(life.next())
 const face=(b,item,stamp,invert=false)=>{
  bowl(b,0,0,0,stamp,invert)
  if(item)serving(b,item,.054,.092)
 }
 const distant=art.away(art.part(null,'far.meal'))
 function outline(b){
  // Preserve the invitation at the far end of the path.
  b.rod(hull,[7.018,Y+.51,1.442],[7.018,Y+1.231,1.442],.039,.028,5)
  if(s.invited)b.box(white,6.80,Y+.469,1.54,.374,.351,.027,CLOTH,-.08,0)
  b.rod(0x973620,[7.338,Y+.047,.807],[7.338,Y+.215,.807],.179,.204,11,GLAZE)
  b.disk(white,7.338,Y+.215,.807,.185,.002,11)
  b.rod(oak,[7.338,Y+.181,.807],[7.338,Y+.466,.533],.013,.016,4)
  b.box(fir,8.1,Y+.026,.782,.686,.052,.427,WOOD,0,0)
  b.box(reed,8.928,Y+.008,.794,.69,.017,.406,CLOTH,0,0)
  b.box(oak,hamp,Y+.058,1.117,1.674,.114,.219,WOOD,0,0)
  b.box(0xb68649,stoolX,Y-.179,stoolZ,.39,.15,.393,WOOD)
  if(s.parcel.length)b.oval(0xd2ad7b,stoolX,Y-.096,stoolZ,.18,.063,.182,7,CLOTH)
  for(const [x,y,z,c] of [[8.77,Y,.783,blue],[9.09,Y,.783,rust],[8.99,guest,1.96,s.offered?.human?rust:blue]]){
   b.rod(c,[x,y+.014,z],[x,y+.091,z],.049,.105,8,GLAZE)
   b.disk(white,x,y+.091,z,.097,.002,8)
  }
  for(let j=0;j<12;j++){
   const x=rail+slot*(j%6-2.5),y=Y+.232+(j<6?0:.286)
   b.rod(j<6?blue:rust,[x,y,1.392],[x,y+.057,1.392],.062,.087,6,GLAZE)
   b.oval(tint[crocks[j]],x,y+.078,1.392,.052,.042,.053,5)
  }
 }
 let hot=false,roll=false,boardN=0
 function draw(){
  const tray=life.tray().slice(0,6),dish=life.current(),meal=life.plate()
  art.update(roof,s.cloth,b=>awning(b,s.cloth))
  art.update(distant,[s.invited,s.offered?.human,!!s.parcel.length].join(),outline)
  art.update(traces,[s.cooked,s.shared,Object.keys(s.picked)].join(),b=>keepsakes(b,s))
  art.update(flag,[s.invited,s.guest,s.joined].join(),b=>{
   b.rod(hull,[0,.061,.081],[0,.741,.084],.039,.028,7,WOOD)
   for(const v of [.157,.141])b.ring(0xd9b887,0,v,.08,.046,.006,11)
   if(s.invited){
    let prev
    for(let j=0;j<=8;j++){
     const row=[]
     for(let i=0;i<=8;i++){
      const u=i/8,v=j/8,x=-.032-u*.371,y=.166-.334*v-.048*u,z=.051+.058*sin(10*u+v)*u
      row.push(b.pt(x,y,z,white,1-.09*u,u,v,CLOTH))
     }
     if(prev)b.join(prev,row,8)
     prev=row
    }
   }else b.rod(white,[-.024,.144,.027],[-.024,-.146,.027],.044,.057,11,CLOTH)
   b.tube(s.joined?blue:rust,[[0,.165,0],[.038,.018,-.048],[.041,-.17,-.047]],.014,6,CLOTH)
   if(s.guest||s.joined)b.ring(0xe4b667,.039,-.073,-.047,.024,.01,13,IRON)
  })
  art.update(parcel,s.parcel.join(),b=>{
   if(!s.parcel.length)return
   b.oval(0xd1b88c,0,.129,0,.203,.044,.191,10,CLOTH)
   s.parcel.forEach((key,i)=>{
    const a=tau*i/s.parcel.length
    sample(b,key,.11*cos(a),.156,.105*sin(a),.122)
   })
   b.tube(hull,[[-.2,.14,0],[-.146,.293,0],[0,.339,0],[.146,.293,0],[.2,.14,0]],.011,6,WOOD)
  })
  art.update(edible,tray.join(),b=>tray.forEach((key,j)=>sample(b,key,step*(j-2.5),-.015,0,.151)))
  art.update(tied,s.spoon.join(),b=>s.spoon.forEach((k,i)=>{
   const z=-.151+.028*i
   b.rod(tint[k], [0,-.026,z],[0,-.026,z+.022],.022,.022,9,CLOTH)
  }))
  art.update(split,[s.smoke,life.count('wood')>0].join(),b=>{
   b.box(0x776959,0,-.078,0,.176,.048,.415,STONE)
   b.turn(blue,0,-.051,-.081,[[0,0],[.064,.003],[.069,.074],[.051,.107],[.019,.113],[.014,.134],[0,.134]],14,GLAZE)
   b.rod(0x453728,[0,.086,-.081],[0,.086,.064],.007,.006,6,IRON)
   b.rod(bronze,[-.045,.094,-.081],[.045,.094,-.081],.009,.009,7,IRON)
   if(life.count('wood')||s.smoke)for(let j=0;j<3;j++)b.rod(j===1?fir:hull,[-.052+j*.045,-.037,.04],[.01+j*.032,.028,.164],.023,.022,6,WOOD)
  })
  sparks.visible=s.smoke
  boardN=s.board.length
  art.update(food,[s.board,s.cuts,s.heat].join(),b=>{
   if(s.heat)return
   for(let j=0;j<boardN;j++){
    const k=s.board[j],x=(j-(boardN-1)*.5)*.116,z=(j%2-.5)*.104
    art.piece(b,k,x,.001,z,j<s.cuts?.097:.114,j<s.cuts,j*.51-.23)
   }
  })
  art.update(pot,[s.board,s.heat].join(),b=>{
   if(!s.heat)return
   if(cake(dish.key)){dough(b,s.heat);return}
   serving(b,dish,.077,.183)
  })
  const sig=item=>item?[item.key,...item.items].join():''
  art.update(mine,sig(meal),b=>face(b,meal,blue))
  const two=meal&&life.count(meal.key)>1
  art.update(other,[sig(meal),!!two,s.invited].join(),b=>face(b,two?meal:null,rust,!s.invited&&!two))
  art.update(passed,[sig(s.offered),s.offered?.human,s.invited].join(),b=>{
   face(b,s.offered,s.offered?.human?rust:blue,!s.invited&&!s.offered)
   if(s.offered?.human)eatingSpoon(b,.149,-.003,0)
  })
  art.update(spare,!!s.offered?.human,b=>{if(!s.offered?.human)eatingSpoon(b,0,0,0)})
  hot=!!s.heat&&dish.key!=='salad'&&(!cake(dish.key)||life.next()==='bake')
  roll=!!rolling()
  art.update(flame,s.smoke,b=>flames(b,s.smoke))
  art.update(steam,'air',b=>{
   for(let i=0;i<3;i++){
    const path=[],r=[]
    for(let j=0;j<8;j++){
     const v=j/7,a=v*5+i
     path.push([.072*cos(i*2.1)+.023*sin(a),.29*v,.057*sin(i*2.1)+.019*cos(a)])
     r.push(.001+.006*sin(PI*v))
    }
    b.tube(white,path,r,4)
   }
  })
  steam.visible=flame.visible=hot
  pin.visible=roll;spoon.visible=!roll
 }
 function simmer(){
  if(!hot)return
  const time=game.hands.time||0
  steam.rotation.y=.44*time
  steam.scale.y=.96+.14*sin(2*time)
  flame.scale.y=1+.071*sin(time*24.3)
 }
 function tick(){
  const hand=board.motion>=pan.motion?board:pan,k=hand.motion,how=hand.gesture
  const chop=how==='chop'?k:0,mill=how==='mill',spooning=how==='measure'
  const motion=chop||mill||spooning?0:k
  const i=hand.index||0,x=(i-(boardN-1)*.5)*.116,z=(i%2-.5)*.104
  pestle.visible=mill&&k>.006;measure.visible=spooning&&k>.006
  if(pestle.visible||measure.visible){
   const o=mill?pestle:measure,a=k*tau*1.41
   const lift=1-T.MathUtils.smoothstep(k,0,.31)
   o.position.set(x+.012*cos(a),.055+.111*lift+(mill?.006:0),z+.012*sin(a))
   o.rotation.set(-.16+.08*sin(a),.39*cos(a),-.24+.08*cos(a))
   o.scale.setScalar(1-lift*.98)
  }
  blade.position.x=.278+chop*(x-.278)
  blade.position.z=-.046+chop*(z-.064)
  blade.position.y=.028+.054*sin(PI*chop)
  blade.rotation.x=.43*sin(PI*chop)
  blade.rotation.z=1.395*(1-chop)
  blade.position.y+=.011*(1-chop)
  if(roll){
   const press=sin(PI*motion)
   pin.position.z=.046*sin(motion*PI*2)
   pin.rotation.x=pin.position.z/.032
   pot.scale.y=1-.15*press;pot.scale.x=1+.075*press
   pin.position.y=.002+(.092-.008*s.heat)*pot.scale.y
  }else{
   pot.scale.set(1,1,1)
   stir(spoon,motion)
   spoon.position.y-=.626
   spoon.rotation.y+=PI
  }
  const pour=max(pan.gesture==='pour'?pan.motion:0,board.gesture==='pour'?board.motion:0)
  const raised=T.MathUtils.smoothstep(pour,0,.61)
  jug.position.set(-.199+raised*.011,-.123+raised*.496,.414-raised*.389)
  jug.rotation.z=-1.35*T.MathUtils.smoothstep(pour,.4,.91)
  stream.visible=pour>.61
  if(stream.visible){
   lip.set(.09,.169,0).applyQuaternion(jug.quaternion).add(jug.position)
   stream.position.lerpVectors(lip,pool,.5)
   lip.sub(pool)
   stream.scale.y=lip.length()
   stream.quaternion.setFromUnitVectors(up,lip.normalize())
  }
  const turn=pan.gesture==='turn'||pan.gesture==='toss'?motion:0
  skillet.rotation.x=pot.rotation.x=.257*sin(turn*PI)
  skillet.position.y=pot.position.y=-.042+.059*sin(turn*PI)
  simmer()
  // Lift the serving over the produce and pass between the last
  // crock and the awning post. A diner may take it at any point.
  const offered=max(share.gesture==='pass'?share.motion:0,passing.gesture==='pass'?passing.motion:0)
  const pass=s.offered?T.MathUtils.smoothstep(offered,.04,.94):0
  const arc=sin(PI*pass)
  passed.position.set(.10*pass+.024*arc,-.051+(Y-guest)*pass+.321*arc,-1.177*pass)
  passed.rotation.y=ledge.motion*.31-.84*arc
  mine.position.y=-.045+eat.motion*.094
  other.visible=pass<.91
  other.position.y=-.045+(pass?0:share.motion*.073)
  flag.rotation.z=invite.motion*.29;roof.rotation.x=aw.motion*.017
  tied.rotation.z=fav.motion*.18
  edible.position.y=handle.motion*.053
 }
 return {draw,tick,simmer,dispose(){light.dispose();glaze.dispose()}}
}
