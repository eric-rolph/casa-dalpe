import * as T from 'three'

// Everything drawn with a pen in the two rooms, on one small sheet.
const {sin,cos,PI,abs}=Math,TAU=PI*2
const rolls=seed=>{let n=seed*7919+13;return (lo=0,hi=1)=>lo+(hi-lo)*((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
// Corner of page n, and of label n, in texture units. Pages are half a sheet wide.
const TALL=950
export const slot=n=>[(n&1)*.5,1-((n&2)?512:256)/TALL],leafTall=243/TALL
export const tag=n=>[n%8*.125,1-(576+Math.floor(n/8)*64)/TALL],tagTall=60/TALL
// The old letter lies on its side at the foot: across is u, down is v.
export const leaf=(u,v)=>[(4+332*v)/512,1-(706+240*(1-u))/TALL]
// Four pages from somebody's field notebook. Ink, a little wash, no words.
let sheetMap=null
export function sketches(){
 if(sheetMap)return sheetMap
 const c=document.createElement('canvas');c.width=512;c.height=TALL
 const q=c.getContext('2d'),r=rolls(77)
 q.fillStyle='#ecdfbf';q.fillRect(0,0,512,512)
 for(let i=0;i<2600;i++){q.fillStyle=['#b99a5e18','#fff7e022','#8d6c3c14'][i%3];q.fillRect(r(0,512),r(0,512),r(1,5),r(1,2))}
 const ink='#3b2b22',line=(pts,w=1.2,col=ink)=>{q.strokeStyle=col;q.lineWidth=w;q.lineJoin=q.lineCap='round';q.beginPath();pts.forEach(([x,y],i)=>i?q.lineTo(x+r(-.35,.35),y+r(-.35,.35)):q.moveTo(x,y));q.stroke()}
 const note=(x,y,w,n)=>{for(let j=0;j<n;j++){let u=x;while(u<x+w*(j===n-1?.6:1)){const l=r(7,22),p=[];for(let k=0;k<l;k+=1.6)p.push([u+k,y+j*9+1.7*sin(k*1.9+u)*(r(0,1)<.2?1.8:1)]);line(p,.75,'#4a372be0');u+=l+r(3,6)}}}
 const wash=(col,pts)=>{q.fillStyle=col;q.beginPath();pts.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();q.fill()}
 // A gentian, life size.
 q.save();q.translate(0,0);line([[128,226],[125,180],[130,140],[127,108]],2,'#53653c')
 for(const [y,s,l] of [[196,-1,48],[190,1,44],[162,-1,36],[158,1,38]]){const p=[];for(let k=0;k<=12;k++){const t=k/12;p.push([127+s*l*t,y-26*t+(-9)*sin(PI*t)])}for(let k=12;k>=0;k--){const t=k/12;p.push([127+s*l*t,y-26*t+9*sin(PI*t)*.6])}wash('#7c9360b0',p);line(p,.9)}
 // Five pointed lobes round a deep throat, green specks running down inside.
 {const lobe=(x,y,tx,ty,u,v)=>{const p=[];for(let k=0;k<=8;k++){const t=k/8;p.push([x+(tx-x)*t+(tx-x)*.18*sin(PI*t),y+(ty-y)*t-(ty-y)*.2*sin(PI*t)])}for(let k=1;k<=8;k++){const t=k/8;p.push([tx+(u-tx)*t-(tx-u)*.18*sin(PI*t),ty+(v-ty)*t+(v-ty)*.2*sin(PI*t)])}return p}
  const back=[lobe(108,76,112,50,124,71),lobe(131,71,143,50,147,76)];for(const p of back){wash('#3f5fb0c0',p);line(p,1,'#22315c')}
  wash('#1f2f68e0',Array.from({length:20},(_,k)=>[127+cos(k/19*TAU)*20,76+sin(k/19*TAU)*6]))
  const cup=[[120,113],[116,99],[110,86],...lobe(105,78,88,66,112,82),...lobe(112,82,127,98,142,82),...lobe(142,82,166,66,150,78),[144,86],[138,99],[134,113]];wash('#2f4fa0d0',cup);line(cup,1.1,'#22315c')
  for(const s of [-1,0,1])line([[127+s*4.5,111],[127+s*7,96]],.8,'#1c2a58');for(let i=0;i<9;i++){q.fillStyle='#8fa35ab0';q.fillRect(r(115,139),r(73,80),1.4,1.4)}}
 note(24,236,206,2);note(172,52,62,7);q.restore()
 // The cabin, stone by stone.
 q.save();q.translate(256,0);line([[40,190],[40,112],[128,58],[216,112],[216,190],[40,190]],1.6);line([[28,120],[128,52],[228,120]],2.4)
 for(let j=0;j<8;j++)for(let i=0;i<9;i++){const x=43+i*19.5+(j%2)*8,y=116+j*9.4;if(x>198||x>104&&x<152&&y>128)continue;line([[x,y],[x+17,y],[x+17,y+8],[x,y+8],[x,y]],.6,'#4a372bb0')}
 line([[108,190],[108,132],[148,132],[148,190]],1.4);line([[96,128],[160,128]],3);wash('#a5713e55',[[108,190],[108,132],[148,132],[148,190]]);note(30,206,196,4);q.restore()
 // Contours, brook, path.
 q.save();q.translate(0,256);for(let j=0;j<11;j++){const p=[];for(let k=0;k<=60;k++){const a=k/60*TAU,d=12+j*10.5;p.push([132+cos(a)*d*(1.15+.18*sin(a*3+j*.2)),112+sin(a)*d*(.82+.16*cos(a*2+j*.3))])}line(p.filter(([x,y])=>x>18&&x<238&&y>16&&y<206),j%4?.6:1.2,'#7a5b3c')}
 line([[30,24],[70,62],[88,120],[140,158],[190,200]],2,'#4a7391');line([[226,40],[180,72],[150,98],[104,96],[60,150],[34,196]],1.4,'#a5402b');q.fillStyle='#a5402b';for(const [x,y] of [[150,98],[104,96]])q.fillRect(x-4,y-3,8,6);note(30,222,180,2);q.restore()
 // Cone, twig, mushroom.
 q.save();q.translate(256,256);for(let j=0;j<8;j++)for(let i=-2;i<=2;i++){const w=24*sin(PI*(j+1)/9.4);line([[70+i*w*.42-6,60+j*11],[70+i*w*.42,70+j*11],[70+i*w*.42+6,60+j*11]],1,'#6b4327')}
 line([[30,34],[70,52],[118,44],[160,24]],2,'#5d4429');for(let i=0;i<30;i++){const x=36+i*4;line([[x,38+8*sin(i*.12)],[x+r(-8,8),r(14,30)]],.7,'#5d7a3c')}
 wash('#a8673c90',[[140,122],[150,98],[176,86],[204,98],[214,122]]);line([[140,122],[150,98],[176,86],[204,98],[214,122],[140,122]],1.4);line([[166,122],[160,176],[190,176],[186,122]],1.4);for(let i=0;i<9;i++)line([[146+i*7.6,122],[172+i*1.4,132]],.6);note(28,200,200,4);q.restore()
 // Crock labels: a drawing each, along the foot of the sheet.
 const small=(n,fn)=>{q.save();q.translate(n%8*64+32,512+Math.floor(n/8)*64+32);fn();q.restore()}
 q.fillStyle='#e6d4a6';q.fillRect(0,512,512,192);for(let i=0;i<500;i++){q.fillStyle=['#b99a5e22','#fff7e033'][i%2];q.fillRect(r(0,512),r(512,TALL),r(1,5),1)}
 for(let n=0;n<24;n++)small(n,()=>{line([[-27,-24],[27,-24],[27,24],[-27,24],[-27,-24]],1.4,'#8a5a3a')})
 const ring=(x,y,a,b,w=1.6)=>line(Array.from({length:22},(_,i)=>[x+cos(i/21*TAU)*a,y+sin(i/21*TAU)*b]),w)
 small(0,()=>{wash('#a8673c70',[[-14,0],[0,-14],[14,0],[0,16]]);ring(0,2,13,13);line([[-13,-3],[0,-9],[13,-3]],1.6);line([[0,-14],[2,-20]],2)})
 small(1,()=>{ring(0,0,17,15);ring(0,0,6,5);for(let i=0;i<5;i++)line([[cos(i*1.26)*8,sin(i*1.26)*7],[cos(i*1.26)*12,sin(i*1.26)*11]],1)})
 small(2,()=>{wash('#6b321c90',[[-15,6],[0,-15],[15,6],[0,13]]);line([[-15,5],[-8,-8],[0,-16],[8,-8],[15,5],[8,13],[-8,13],[-15,5]],1.7);line([[-12,8],[12,8]],1)})
 small(3,()=>{wash('#a8673c70',[[-17,0],[-8,-13],[8,-13],[17,0]]);line([[-17,0],[-10,-11],[0,-14],[10,-11],[17,0],[-17,0]],1.7);line([[-5,0],[-6,16],[6,16],[5,0]],1.6)})
 small(4,()=>{for(const [x,y] of [[-9,-6],[8,-8],[0,4],[-10,11],[11,9]])ring(x,y,6,4,1.3)})
 small(5,()=>{for(const [x,y,a] of [[-7,-4,.4],[8,3,-.5],[-3,12,.1]]){q.save();q.translate(x,y);q.rotate(a);wash('#c9a37a90',[[-9,0],[0,-6],[9,0],[0,4]]);line([[-9,2],[-6,-5],[2,-6],[9,-1],[7,4],[0,1],[-6,5],[-9,2]],1.4);q.restore()}})
 small(6,()=>{wash('#d99a2c80',[[-8,14],[-9,-8],[0,-18],[9,-8],[8,14]]);line([[-8,14],[-9,-8],[0,-18],[9,-8],[8,14]],1.6);for(let j=0;j<5;j++)for(let i=-1;i<2;i++)ring(i*5,-8+j*5,2.2,2.2,.9);line([[-8,14],[-17,2],[-14,16],[0,18],[14,16],[17,2],[8,14]],1.3)})
 for(const n of [7,9,10])small(n,()=>{line([[0,20],[0,-18]],1.5);for(let j=0;j<6;j++)for(const s of [-1,1]){const y=-14+j*5;line([[0,y+5],[s*6,y],[s*2,y-1],[0,y+3]],1.2);if(n<10)line([[s*5,y],[s*12,y-9]],.7)}})
 small(8,()=>{line([[-13,8],[0,-14],[13,8],[-13,8]],1.6);line([[0,-14],[3,10]],1);line([[-15,14],[15,14]],1.2)})
 small(11,()=>{for(const [x,y,a] of [[-6,-4,.7],[7,5,-.4]]){q.save();q.translate(x,y);q.rotate(a);wash('#3a211690',[[-9,0],[0,-7],[9,0],[0,7]]);ring(0,0,9,6.5);line([[-9,0],[-3,2],[3,-2],[9,0]],1.4);q.restore()}})
 // The six parts drawers: cut nail, screw, butt hinge, button, twine, dowel.
 small(12,()=>{wash('#5a585560',[[-20,-8],[14,-2],[20,2],[13,3],[-20,8]]);line([[-20,-9],[-20,9]],2.4);line([[-19,-4],[13,-2],[20,1],[13,3],[-19,4]],1.5)})
 small(13,()=>{line([[-17,-10],[-17,10]],2.2);line([[-17,-10],[-9,-4],[-9,4],[-17,10]],1.5);line([[-9,-4],[13,-3],[20,0],[13,3],[-9,4]],1.4);for(let i=0;i<6;i++)line([[-6+i*4,-5],[-4+i*4,5]],1.1)})
 small(14,()=>{line([[-18,-15],[18,-15],[18,15],[-18,15],[-18,-15]],1.6);line([[0,-18],[0,18]],3);for(const x of [-10,10])for(const y of [-9,0,9])ring(x,y,1.8,1.8,1.1)})
 small(15,()=>{wash('#8a3b2c60',[[-13,-9],[0,-15],[13,-9],[15,4],[6,14],[-8,13],[-15,3]]);ring(0,0,15,15,1.8);ring(0,0,11,11,.9);for(const x of [-3.5,3.5])for(const y of [-3.5,3.5])ring(x,y,1.5,1.5,1.3)})
 small(16,()=>{wash('#b99a5e80',[[-13,-9],[0,-16],[13,-9],[15,4],[6,14],[-8,13],[-15,3]]);ring(0,0,15,15,1.5);for(let i=-2;i<3;i++)line([[-13+abs(i)*2,i*4+5],[0,i*4-5],[13-abs(i)*2,i*4+2]],1);line([[10,11],[18,17],[22,12]],1.3)})
 small(17,()=>{wash('#c69a6060',[[-19,-6],[17,-6],[17,6],[-19,6]]);line([[-19,-6],[17,-6]],1.5);line([[-19,6],[17,6]],1.5);ring(-19,0,3,6,1.4);ring(17,0,3,6,1.4);for(let i=0;i<3;i++)line([[-13,-3+i*3],[12,-3+i*3]],.6)})
 // A letter kept in a drawer: greeting, two paragraphs, a small drawing, a name.
 q.save();q.beginPath();q.rect(0,704,512,246);q.clip();q.fillStyle='#e9dab4';q.fillRect(0,704,512,246);for(let i=0;i<500;i++){q.fillStyle=['#b99a5e1c','#fff7e02a','#8d6c3c12'][i%3];q.fillRect(r(0,512),r(704,950),r(1,5),r(1,2))}
 q.translate(4,946);q.rotate(-PI/2);note(150,24,70,1);note(22,48,92,1);note(34,66,186,1);note(22,75,198,7);note(34,148,186,1);note(22,157,196,5)
 // Two roofs and a larch, drawn from memory.
 line([[34,262],[34,240],[58,224],[82,240],[82,262]],1.3);line([[28,245],[58,222],[88,245]],2);line([[92,264],[92,250],[108,239],[124,250],[124,264]],1.1);line([[88,253],[108,237],[128,253]],1.7);line([[140,264],[140,214]],1.4);for(let j=0;j<8;j++)for(const s of [-1,1])line([[140,220+j*5],[140+s*(3+j*1.5),226+j*5]],.9);line([[20,266],[60,263],[110,266],[158,264]],1,'#7a5b3c');wash('#a5402b40',[[34,240],[58,224],[82,240]])
 note(130,292,58,1);line([[122,312],[134,300],[140,314],[150,302],[156,313],[170,304],[182,311],[204,306]],1.5);line([[126,322],[200,317]],.9)
 for(const y of [110.7,221.3]){line([[0,y],[240,y]],1.2,'#b99a5e70');line([[0,y+1.4],[240,y+1.4]],.8,'#fff7e080')}q.restore()
 // Foxing and a coffee ring.
 q.strokeStyle='#8a5a2a30';q.lineWidth=3;q.beginPath();q.arc(420,420,34,0,5);q.stroke()
 sheetMap=new T.CanvasTexture(c);sheetMap.colorSpace=T.SRGBColorSpace;sheetMap.anisotropy=8;return sheetMap
}
