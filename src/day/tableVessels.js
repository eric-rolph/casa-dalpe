import {tau,CLOTH,GLAZE,IRON,WOOD,STONE,CRUST} from './tableArt.js'
import {sample,tint} from './tableProduce.js'

const {cos,sin,PI,sqrt}=Math
export const blue=0x255f62,white=0xf4ebcc,rust=0x923b25,ash=0x383129,oak=0x8c5f3b,bronze=0xb0824c

// Willow wales crossing alternating stakes, with a doubled rim.
export function basket(b,x,y,z,r,h){
 for(let i=0;i<12;i++){
  const a=tau*i/12
  b.rod(0x906038,[x+.8*r*cos(a),y,z+.8*r*sin(a)],[x+r*cos(a),y+h,z+r*sin(a)],.006,.004,5)
 }
 for(let i=0;i<5;i++){
  const row=[],p=i/4
  for(let j=0;j<=12;j++){
   const a=j*tau/12,q=r*(.8+.2*p)+(i%2===j%2?.005:-.003)
   row.push([x+q*cos(a),y+p*h,z+q*sin(a)])
  }
  b.tube(i%2?0xa77540:0xc79459,row,.011,5,WOOD)
 }
 b.disk(0x7a502a,x,y,z,r*.83,.012,12)
 b.ring(0x865528,x,y+h+.009,z,r,.008,16,WOOD)
}
export function bowl(b,x,y,z,c=blue,inverted=false){
 const profile=[[0,0],[.047,0],[.051,.007],[.061,.012],[.091,.041],[.109,.076],
  [.107,.079],[.101,.072,c],[.084,.042,white],[.059,.018,white],[0,.013,white]]
 b.turn(c,x,y,z,inverted?profile.map(([r,h,c])=>[r,.079-h,c]).reverse():profile,22,GLAZE)
 for(const h of [.061,.068])b.ring(white,x,y+(inverted?.079-h:h),z,.101+(h-.061)*.44,.0018,22,GLAZE)
}
export function iron(b){
 // Camp's scorched enamel base, tide mark inside the rolled edge and a
 // pair of black loop handles. Lowered a little to see over it from above.
 b.turn(0x973620,0,0,0,[[0,.002,ash],[.154,.002,ash],[.169,.009,0x55271b],[.183,.027,0x772b1e],
  [.196,.082],[.204,.141],[.197,.143,ash],[.192,.13,white],[.187,.103,0xd1b589],
  [.181,.054,0xe9d7b0],[.166,.017,0xd5b88d],[0,.011,0xd7bd91]],32,GLAZE)
 b.ring(0x393637,0,.142,0,.201,.005,32,IRON)
 for(const j of [-1,1]){
  b.tube(ash,[[.189*j,.101,-.048],[.227*j,.111,-.051],[.238*j,.115,-.039],[.238*j,.114,.04],[.227*j,.111,.05],[.19*j,.101,.048]],.009,7,IRON)
  for(const z of [-.047,.047])b.oval(0x604536,j*.19,.104,z,.013,.012,.013,8,IRON)
 }
}
export function burner(b){
 b.turn(0x626258,0,0,0,[[0,.001],[.221,.001],[.221,.036],[.186,.049],[.068,.032],[0,.032]],21,STONE)
 for(let j=0;j<6;j++){
  const a=j*PI/3
  b.box(ash,.164*cos(a),.06,.164*sin(a),.101,.042,.016,IRON,-a)
 }
 b.ring(0x342e2b,0,.053,0,.113,.015,20,IRON)
}
export function flames(b,wood){
 for(let j=0;j<16;j++){
  const a=j*tau/16,x=.14*cos(a),z=.14*sin(a)
  b.rod(wood?0xff871c:0x458dc9,[x,.045,z],[x*.88,.079,z*.88],wood?.022:.012,.002,5)
 }
}
export function knife(b){
 // Thin blade with a straight spine above a tapered bevel. The tang is
 // sandwiched by beech scales and pinned with three brass rivets.
 const face=[[.017,.051],[.017,.004],[.186,.006],[.228,.036],[.228,.05]]
 for(const s of [-1,1]){
  const ids=face.map(([z,y])=>b.pt(s*(y<.01?.0007:.0023),y,z,0xb5b9af,y<.01?1.24:.84,z/.24,y/.057,IRON))
  b.ix.push(ids[0],ids[1],ids[2],ids[2],ids[3],ids[4],ids[4],ids[0],ids[2])
 }
 b.rod(0xbfbfb5,[0,.05,.018],[0,.05,.228],.002,.002,5,IRON)
 b.box(0x66472b,0,.037,-.05,.137,.031,.026,WOOD,PI/2)
 b.box(bronze,0,.037,.014,.012,.032,.027,IRON,PI/2)
 for(const z of [-.097,-.05,-.004])b.rod(bronze,[-.014,.037,z],[.014,.037,z],.003,.003,7,IRON)
}
export function ladle(b){
 b.turn(0x91572a,0,0,0,[[0,-.014],[.039,-.006],[.05,.012],[.046,.014],[.032,.004],[0,-.006]],14,WOOD,0,1,1.18)
 b.tube(0x956133,[[0,0,.042],[0,.073,.083],[0,.239,.192],[0,.353,.246]],[.011,.009,.012,.016],8,WOOD)
 b.rod(0x60381a,[0,.317,.229],[0,.34,.24],.015,.016,9,WOOD)
}
export function dough(b,stage){
 const r=.109+.008*stage,h=.046-.004*stage
 b.oval(0xf4d797,0,.012+h,0,r,h,r*.81,17,CRUST)
 for(let i=0;i<stage;i++){
  const x=(i-(stage-1)/2)*.045
  b.box(0xbe8a4a,x,.013+h*(2-.086*i),0,.008,.005,.089,CRUST,.43,.001)
 }
}
function loaf(b,y,r){
 b.oval(0xb86328,0,y+r*.32,0,r,r*.48,r*.76,22,CRUST)
 for(let j=-1;j<=1;j++){
  const x=r*.4*j,h=y+r*(.8-.051*j*j)
  b.tube(0xf4c679,[[x-.007,h-r*.078,-.027],[x,h,0],[x+.008,h-r*.066,.029]],[.001,r*.081,.001],6,CRUST)
 }
 for(let i=0;i<16;i++){
  const a=2.4*i,d=sqrt((i+1)/18)
  b.oval(0xf5cf88,r*d*cos(a),y+r*(.34+.5*sqrt(1-d*d)),.76*r*d*sin(a),r*.022,.0015,r*.042,5)
 }
}

// Each family leaves a different top surface. The actual ingredients, in
// the same order as on the board, determine the visible garnish.
export function serving(b,meal,y,r){
 const {key,items,color}=meal
 if(key==='bread'){loaf(b,.023,r);return}
 const cake=['cake','tart','pancake'].includes(key),wet=['tea','jam','soup'].includes(key)
 const high=y+(cake?r*.22:wet?.006:.012)
 const lip=cake?0xb76b37:color
 const pan=r>.12
 b.turn(lip,0,0,0,[[0,.014],[pan?.157:.05,.014],[pan?.183:.092,y],[r,high],[0,high]],23,wet?GLAZE:CRUST)
 if(cake)b.ring(0xe7a343,0,high,0,r*.9,r*.076,23,CRUST)
 if(key==='tea'||key==='jam'){
  for(let j=1;j<=2;j++)b.ring(key==='tea'?0xeab864:0xc24b38,0,high+.001,0,r*j*.34,.0014,18,GLAZE)
 }else if(key==='risotto'||key==='gnocchi'){
  const rice=key==='risotto'
  for(let j=0;j<(rice?25:9);j++){
   const a=j*2.4,d=r*sqrt((j+1)/(rice?32:13)),q=r*(rice?.072:.229),x=cos(a)*d,z=sin(a)*d
   b.oval(0xffdc90,x,high+.002,z,q,q*.47,q*.66,7)
   if(!rice)for(let i=-1;i<=1;i++)b.box(0xe6ae5a,x+q*i*.32,high+q*.51,z,.0015,.001,.74*q,CRUST,0,0)
  }
 }else if(key==='pasta'||key==='polenta'){
  for(let j=0;j<3;j++){
   const a=j*.95
   b.ring(j===1?0xffdc66:0xe3ac45,r*.23*cos(a),high+.003*j,r*.21*sin(a),r*.53,r*.078,17)
  }
 }else if(key==='salad'){
  for(let i=0;i<10;i++)b.leaf(i%2?0x729931:0xa8b95e,0,high,0,i*2.4,r*.9,r*.21,r*.25,.022,4)
 }
 const garnish=items.filter(k=>!['flour','rye','milk','coffee','rice','cream','honey','butter','pasta'].includes(k))
 for(let j=0;j<garnish.length;j++){
  const k=garnish[j],a=j*tau/garnish.length+.89,q=garnish.length===1?.23:.51
  const x=q*r*cos(a),z=q*r*sin(a),c=tint[k]||0xc78b30
  if(['thyme','mint','sage','garlic','violet','berry','hazelnut','bean'].includes(k)){
   sample(b,k,x,high+.002,z,r*.46)
  }else if(k==='egg'&&!cake){
   b.oval(white,x,high+.004,z,r*.34,r*.066,r*.29,9,GLAZE)
   b.oval(0xf1a02e,x,high+.012,z,r*.162,r*.094,r*.167,10,GLAZE)
  }else{
   const d=r*(cake?.16:.21)
   for(let i=0;i<(cake?4:2);i++){
    const h=high+.001+i*.003,dx=x+cos(a+1.56)*d*.74*(i-1),dz=z+sin(a+1.56)*d*.74*(i-1)
    b.disk(c,dx,h,dz,d,.004,10,GLAZE)
    if(['apple','lemon','tomato','plum','potato','quince'].includes(k))b.disk(k==='tomato'?0xff7252:0xffdda2,dx,h+.004,dz,d*.84,.001,9)
   }
  }
 }
 if(items.includes('cream')||items.includes('honey')){
  const path=[]
  for(let j=-5;j<=5;j++)path.push([r*.12*j,high+.012,.26*r*sin(j*1.58)])
  b.tube(items.includes('cream')?white:0xe19831,path,.003,5,GLAZE)
 }
}
