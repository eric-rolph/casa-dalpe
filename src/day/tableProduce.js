import {tau,GLAZE,WOOD,CLOTH,LEAF,CRUST} from './tableArt.js'

const {cos,sin,PI}=Math
export const tint={
 bean:0x9d4436,squash:0xe68721,rye:0xe2b560,thyme:0x849249,tomato:0xdc4025,carrot:0xe78c24,
 chicory:0xa02d41,beet:0x852743,turnip:0xc397ad,radish:0xde4254,aubergine:0x442747,pepper:0xf1b924,
 courgette:0x699035,fennel:0xd7de96,leek:0x77964d,garlic:0xf4e6c4,mint:0x6a9957,violet:0x8e68b7,
 potato:0xc59252,onion:0xcb7931,toma:0xf5d478,sage:0x859864,butter:0xffe386,egg:0xdfb28c,
 flour:0xecd59e,rice:0xffeed0,pasta:0xffca54,honey:0xd08320,lemon:0xf1d242,milk:0xfdf0dc,
 apple:0xc54022,quince:0xe0b338,cream:0xffebc6,berry:0x472544,rosehip:0xeb5636,barberry:0xc32332,bilberry:0x385088,
 lingonberry:0xb52a32,buckthorn:0xe49b23,plum:0xeeb435,pine:0xe8c489,hazelnut:0xb66e37,chestnut:0x783619,
 truffle:0x39271d,chanterelle:0xffb232,drycap:0xa27751,porcini:0x88512c,morel:0x99764b,
 dandelion:0xfaca33,coffee:0x45261a,bread:0x9f572b
}
const stem=0x557235,gold=0xe6bb65,ivory=0xf6e7b8
export function ear(b,x,y,z,h){
 b.rod(0xb08f46,[x,y,z],[x+.04*h,y+.94*h,z],.014*h,.009*h,4)
 for(let i=0;i<6;i++){
  const a=i*PI+.3,p=.62+i*.051
  b.rod(gold,[x+h*.027,y+h*p,z],[x+h*(.04+.056*cos(a)),y+h*(p+.12),z+h*.03*sin(a)],.033*h,.004*h,4)
 }
}
export function pod(b,x,y,z,scale){
 b.tube(0x6d8b37,[[x,y,z],[x+.009*scale,y-.032*scale,z+.014*scale],[x+.004*scale,y-.07*scale,z+.024*scale],[x-.012*scale,y-.112*scale,z+.024*scale]],
  [.004,.013,.011,.001].map(n=>n*scale),6,LEAF)
 for(let i=0;i<3;i++)b.oval(i===2?0xecd6a3:0xb26251,x+.008*scale,y-(.03+i*.02)*scale,z+(.024+i*.004)*scale,.008*scale,.01*scale,.006*scale,6)
}
export function flower(b,x,y,z,c,r=.015){
 for(let j=0;j<5;j++){
  const a=tau*j/5
  b.leaf(c,x,y,z,a,r,.4*r,.5*r,.001,2)
 }
 b.oval(gold,x,y+.003,z,.29*r,.22*r,.29*r,5)
}

// Small botanical studies for the nursery and pantry, with the same
// colours across ripe plant, basket and pot. x,y,z is the resting point.
export function sample(b,key,x,y,z,d){
 const c=tint[key]||ivory,r=d/2
 if(key==='rye'){
  for(let j=-1;j<=1;j++)ear(b,x+j*d*.21,y,z,j===0?d:d*.87)
 }else if(key==='bean'||key==='chestnut'||key==='pine'||key==='hazelnut'){
  for(let i=0;i<4;i++){
   const a=i*2.4,dx=x+.24*d*cos(a),dz=z+.23*d*sin(a),h=y+r*(i===3?.73:.36)
   b.oval(c,dx,h,dz,d*.19,d*.16,d*.13,7)
   b.oval(ivory,dx+.018*d,h+.135*d,dz,.061*d,.032*d,.034*d,5)
  }
 }else if(['thyme','mint','sage','violet','dandelion','chicory','leek','fennel'].includes(key)){
  const flowered=key==='violet'||key==='dandelion'
  const blade=flowered?0x657440:c
  for(let j=0;j<7;j++){
   const a=j*2.4
   b.leaf(blade,x,y,z,a,d*(key==='leek'?.17:.44),d*(j+3)*.08,d*(key==='chicory'?.19:.092),d*.14,3)
  }
  if(flowered||key==='thyme')flower(b,x,y+d*.64,z,flowered?c:0xcca4b8,d*.23)
  if(key==='leek'||key==='fennel')b.oval(ivory,x,y+d*.18,z,d*.17,d*.22,d*.16,7)
 }else if(['porcini','drycap','morel','chanterelle'].includes(key)){
  const cap=key==='morel'
  b.rod(ivory,[x,y,z],[x,y+d*.59,z],d*.19,d*.13,8)
  b.oval(c,x,y+d*.6,z,d*(cap?.25:.48),d*(cap?.38:.25),d*(cap?.22:.43),10,CRUST,cap?5:0)
 }else if(['berry','barberry','lingonberry','rosehip','bilberry','buckthorn'].includes(key)){
  for(let j=0;j<7;j++){
   const dx=x+(j===6?0:cos(j*tau/6)*d*.3),dz=z+(j===6?0:sin(j*tau/6)*d*.3)
   b.oval(c,dx,y+d*(j===6?.41:.166),dz,d*.17,d*.17,d*.17,6,GLAZE)
  }
 }else if(key==='butter'||key==='toma'){
  b.box(c,x,y+d*.16,z,.86*d,.32*d,.64*d,GLAZE,.16)
  if(key==='toma')b.box(0xc57a32,x,y+d*.165,z-.29*d,.87*d,.33*d,.062*d,CRUST,.16,.001)
 }else if(['honey','milk','cream','coffee'].includes(key)){
  b.turn(c,x,y,z,[[0,0],[.7*r,0],[.8*r,d*.59],[.61*r,d*.75],[.61*r,d*.8,ivory],[0,d*.8,c]],10,GLAZE)
  b.ring(0x735134,x,y+d*.69,z,.35*d,.032*d,12,WOOD)
 }else if(key==='flour'||key==='rice'||key==='pasta'){
  if(key==='pasta'){
   for(let j=0;j<3;j++)b.ring(c,x,y+d*(.08+j*.13),z,.37*d,.075*d,11)
  }else{
   b.oval(c,x,y+d*.17,z,d*.45,d*.21,d*.43,12)
   for(let j=0;j<6;j++)b.oval(ivory,x+d*.24*cos(2.4*j),y+.36*d,z+.24*d*sin(2.4*j),.053*d,d*.025,.032*d,5)
  }
 }else if(key==='carrot'||key==='courgette'){
  b.rod(c,[x-d*.48,y+d*.12,z],[x+d*.36,y+d*.15,z],d*(key==='carrot'?.02:.12),d*.16,8)
  b.leaf(stem,x+d*.36,y+d*.15,z,.4,.14*d,.14*d,.06*d,.02*d,2)
 }else if(key==='bread'){
  b.oval(c,x,y+.23*d,z,r,d*.25,.38*d,12,CRUST)
  for(let j=-1;j<=1;j++)b.box(0xf4c482,x+j*.16*d,y+d*(.48-.035*j*j),z,.044*d,d*.014,.31*d,CLOTH,.53,.0003)
 }else{
  const h=d*({squash:.32,tomato:.35,onion:.37,egg:.46,potato:.29,aubergine:.48,pepper:.42}[key]||.39)
  const w=key==='egg'||key==='aubergine'?.31*d:key==='squash'?.48*d:.416*d
  const lobes=({tomato:6,squash:9,pepper:4,garlic:6,truffle:4})[key]||0
  b.oval(c,x,y+h,z,w,h,w*.94,lobes?20:10,key==='truffle'?CRUST:GLAZE,lobes)
  if(['egg','potato','truffle'].includes(key))return
  b.rod(stem,[x,y+1.83*h,z],[x+d*.071,y+h*2.25,z],d*.045,d*.023,5)
  if(!['onion','garlic'].includes(key))for(let j=0;j<3;j++)b.leaf(stem,x,y+2*h,z,j*2.09,.22*d,-.02*d,.06*d,.032*d,2)
 }
}
