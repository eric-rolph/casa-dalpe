import {people} from './companyLife.js'
import {onBoard} from './companyHome.js'
import {enamel,provisions,wood,oak,worn,brass,iron,paper,linen,blue,red} from './companyWare.js'

const {sin,cos}=Math
export function two(b,x,y,z,c,set){
 b.board(x,y+.008,z,.234,.016,.121,linen)
 for(const k of [-1,1]){
  b.board(x+k*.091,y+.017,z,.009,.003,.121,c)
  enamel(b,x+k*.056,y+.018,z,k===1?c:blue,set)
 }
}
function linenTop(b,site,c,stitch){
 const {board,stick,hoop}=b
 if(!site.reuse){
  // Removable plank on two braces. A hand-planed edge, end grain, pins
  // and two cuts where someone has tried the knife.
  for(let j=-1;j<=1;j++)board(0,-.019,j*.145,.92,.038,.143,j?wood:worn)
  for(const d of [-1,1]){
   const x=d*.343
   board(x,-.066,0,.062,.055,.433,oak)
   board(x,-.27,-.20,.062,.46,.051,oak)
   stick([x,-.435,-.184],[x,-.068,.157],.023,wood,6)
   for(const j of [-1,1])stick([x,-.004,j*.15],[x,.001,j*.15],.005,iron)
  }
  for(let j=0;j<2;j++)board(.408+j*.012,.0007,.1,.002,.001,.085,oak,0,-.21)
 }
 board(-.012,.003,0,.759,.006,.421,linen)
 for(const d of [-1,1]){
  for(const i of [0,1])board(-.012+d*(.345-.015*i),.0066,0,i?.004:.009,.001,.418,c)
  board(-.012,.0066,d*.165,.751,.001,.005,red)
 }
 b.cloth(-.013,.009,.225,.737,.144,linen)
 if(stitch?.home===site.home){
  const thread=people[stitch.id]?.colour||red
  for(let j=0;j<5;j++){
   const x=-.334+.022*j
   if(stitch.piece==='nuts')hoop(x,.0075,.184,.006,.008,.0017,thread,false,7)
   else board(x,.008,.184,.024,.002,.004,thread,0,j%2?.65:-.65)
  }
 }
}
// The same satchel hangs by its loop on the player's end of the board.
export function satchel(b,c,x=0,y=0,z=0){
 b.hoop(x,y-.047,z,.041,.056,.006,oak,'side')
 b.board(x-.002,y-.144,z,.074,.133,.143,c,.09)
 b.board(x-.013,y-.11,z,.08,.047,.149,oak)
 b.board(x-.025,y-.141,z+.076,.022,.053,.014,wood)
 b.fruit(x-.023,y-.139,z+.088,.009,brass)
}
function after(b,v,c){
 const {stick,fruit,hoop,board,crock}=b,nuts=v.piece==='nuts'
 if(!v.piece||nuts){
  const x=v.piece?-.062:-.177,z=.079
  crock(x,.008,z,[[.001,0],[.062,.001],[.081,.014],[.08,.02],[.061,.012],[.001,.01]],oak,12)
  for(let j=0;j<7;j++){
   const u=x+.048*sin(j*2.4),p=z+.033*cos(j*2.4)
   fruit(u,.034,p,.012,v.tied?paper:j%2?0x874421:0x985631,1,1.19,1)
   if(!v.tied)fruit(u,.045,p,.006,worn,1,.43,1)
  }
  // The guest slides the hinged cracker over, handles first.
  if(!v.tied){
   const u=v.piece?-.306:x-.093
   for(const d of [-1,1]){
    stick([u,.022,z+d*.032],[u+.165,.029,z],.008,iron,6)
    stick([u-.032,.022,z+d*.036],[u+.055,.025,z+d*.021],.013,worn,7)
   }
   stick([u+.153,.021,z],[u+.153,.046,z],.011,brass)
  }else for(let i=0;i<4;i++){
   crock(x-.167+.027*i,.008,z+sin(i*8)*.032,[[.002,0],[.013,.006],[.014,.013],[.01,.009],[.003,.004]],wood,7)
  }
 }
 if(!v.piece||!nuts){
  const x=v.piece?-.018:.017,z=.08
  for(let j=0;j<7;j++){
   const h=.023+.019*(j%3),k=z+(j%3-1)*(v.tied?.019:.027)
   stick([x-.062,h,k],[x+.127+.02*sin(j),h+.006,k+.017*cos(j*7)],.012,j%2?oak:worn,6,.009)
  }
  if(v.tied){
   for(const dx of [.004,.018,.025])hoop(x+dx,.044,z,.054,.042,.003,c,'side')
   hoop(x+.032,.089,z,.023,.009,.004,c)
  }else{
   const u=v.piece?-.269:x+.022
   for(let j=0;j<2;j++)board(u,.013+j*.057,z-.058,.081,.009,.081,oak)
   for(let j=0;j<7;j++)hoop(u,.021+j*.007,z-.058,.031,.031,.004,j%3?c:paper,false)
   if(v.piece)stick([u,.042,z-.03],[x+.043,.078,z],.0028,c,6)
  }
 }
}

// One mesh for the indoor setting. All grips and the guest's right hand
// are transformed from the very same board coordinates.
export function laySupper(site,life,l,pad,layer,next,v){
 const {s}=life,t=s.today,id=t.setting?.id
 if(!site){layer('cups',null);layer('supper',null);return}
 const c=people[id]?.colour??people[s.stitch?.id]?.colour??red
 const x=l.table+.424,y=l.T+.634,z=l.z-.105
 pad('cover',[x,y+.057,z],.249,.132,.141,'ceramic')
 layer('cups',[c,id].join(),b=>two(b,x,y,z,c,!!id))
 const hit=(key,x,y,z,w,h,d,m)=>pad(key,onBoard(site,x,y,z),site.turn?d:w,h,site.turn?w:d,m)
 hit('place',-.246,.068,-.094,.25,.124,.126,'ceramic')
 if(v){
  hit('satchel',-.455,-.16,.138,.104,.172,.165,'cloth')
  if(v.brings&&!v.carried)hit('gift.'+id,.268,.078,.065,.267,.139,.21,'wicker')
  if(!v.served&&next)hit('meal',-.047,.077,.063,.264,.14,.209,'ceramic')
  if(v.served&&!v.tied){
   if(v.piece)hit('finish',-.269,.054,.064,.196,.1,.16,v.piece==='nuts'?'iron':'cloth')
   else{
    hit('nuts',-.23,.054,.079,.257,.1,.167,'wood')
    hit('twine',.037,.06,.062,.18,.115,.191,'cloth')
   }
  }
 }
 const signature=[site.key,c,id,v?.id,v?.served,v?.ate,v?.piece,v?.tied,v?.carried,v?.brings,
  v&&!v.served?next:'',s.stitch?.day,s.stitch?.piece].join('|')
 layer('supper',signature,b=>{
  linenTop(b,site,c,s.stitch)
  two(b,-.246,.008,-.094,c,!!id)
  if(v){
   b.stick([-.393,-.03,.138],[-.462,-.03,.138],.009,iron)
   satchel(b,c,-.457,-.03,.138)
   if(v.brings&&!v.carried)provisions(b,.268,.009,.065,v.brings,c,id==='noemi')
   if(v.served){
    after(b,v,c)
    b.crock(.051,.008,-.106,[[.002,0],[.082,.003],[.108,.025],[.103,.028],[.091,.014],[.003,.01]],paper,14,1,.73)
    for(let j=0;j<6;j++)b.fruit(.053+.046*sin(j),.021,-.104+.029*cos(j*7),.004,worn)
    b.stick([.091,.024,-.122],[.242,.042,-.104],.005,iron)
    b.fruit(.073,.025,-.124,.015,iron,1.32,.287,.79)
   }else if(next)provisions(b,-.047,.009,.063,next,blue)
  }else{
   for(const i of [0,1]){
    const u=.012+i*.182
    b.crock(u,.008,.04,[[.002,0],[.056,.001],[.085,.043],[.081,.046],[.055,.016],[.003,.012]],paper)
    b.hoop(u,.051,.04,.085,.085,.003,i?c:blue,false)
   }
  }
 },site)
}
