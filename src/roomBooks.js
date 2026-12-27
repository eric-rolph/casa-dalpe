import * as T from 'three'
import {V,TAU,PAPER,HIDE,PAGE,CLOTH,Model,Sheet,model,noise,stuff,clamp,lerp,curve} from './roomKit.js'
import {slot,leafTall} from './roomInk.js'
import {breath} from './sound.js'

// Books open at the spine, pages bend as they turn, and paper keeps its folds.
const {sin,cos,PI,min,max,abs,random}=Math,UP=V(0,1,0)
const smooth=t=>t*t*(3-2*t)

// The side that shows on the right of the spine, and the one that shows on the left.
function leafUV(sheet,right,left){
 const uv=sheet.geometry.attributes.uv,m=uv.count/2
 for(let k=0;k<uv.count;k++){const j=k%m,i=j%(sheet.nu+1)/sheet.nu,v=Math.floor(j/(sheet.nu+1))/sheet.nv,on=k>=m,[a,b]=slot((on?right:left)&3);uv.setXY(k,a+.012+(on?i:1-i)*.476,b+.01+(1-v)*(leafTall-.01))}
 uv.needsUpdate=true
}

// Lying flat: spine at -x, head toward -z, thickness up.
export function bookModel(W,H,D,cover,trim=0xc9a055,{cloth=false,label=false}={}){
 return model(m=>{
  const b=.0032,k={c:cover,kind:cloth?CLOTH:HIDE,r:cloth?.95:.62},worn=p=>1+.35*(clamp((abs(p.z)-H*.44)*40,0,1)*clamp((p.x-W*.36)*30,0,1))
  for(const y of [b/2,D-b/2])m.box(W,b,H,{...k,bevel:.0014,at:[0,y,0],shade:worn})
  m.box(W-.011,D-b*2,H-.012,{c:0xdccba2,kind:PAPER,r:.95,bevel:.001,at:[-.002,D/2,0],shade:(p,n)=>abs(n.y)>.5?1:.78+.2*abs(sin(p.y*1700))})
  m.in(new T.Matrix4().makeTranslation(-W/2+.002,D/2,0),()=>{
   m.put(new T.CylinderGeometry(D/2,D/2,H,16,1,true,PI,PI).rotateX(PI/2).scale(.62,1,1),{...k,shade:p=>1.05-.2*abs(p.y)/D})
   for(const z of [-.36,-.18,.18,.36])m.put(new T.TorusGeometry(D/2,.0016,6,14,PI).rotateZ(PI/2).scale(.66,1,1),{c:trim,r:.5,m:.25,at:[0,0,z*H]})
   if(label)m.box(.0012,D*.62,H*.16,{c:0xe4d1a2,kind:PAPER,r:.9,bevel:.0004,steps:1,at:[-D*.31,0,-H*.27]})
  })
  m.box(.006,.0009,.05,{c:0x9a2e22,kind:CLOTH,r:.9,bevel:.0003,steps:1,at:[.01,D*.52,H/2+.018],turn:[.25,.1,0]})
 })
}
export function addBook(kit,h,id,{w=.15,tall=.21,d=.03,cover=0x643529,trim,cloth,label,lying=true,stand,peg,gift,...o}){
 const {hands,world}=kit,root=stand||kit.stand(h,o.at,o.turn||0)
 const shut=bookModel(w,tall,d,cover,trim,{cloth,label}).mesh('Book');root.add(shut)
 let spread=null,left,right,leaf,turning=0,page=Math.floor(random()*4),open=0,want=0,turns=0
 // Made the first time somebody opens it.
 function unfold(){
  spread=new T.Group();spread.name='Open book'
  const boards=model(m=>{const k={c:cover,kind:cloth?CLOTH:HIDE,r:.8,bevel:.0014};for(const s of [-1,1])m.box(w,.0032,tall,{...k,at:[s*(w/2+d*.32),.0016,0]});m.box(d*.7,.0026,tall,{...k,at:[0,.0013,0]});for(const s of [-1,1])m.box(w-.01,d*.3,tall-.014,{c:0xdccba2,kind:PAPER,r:.95,bevel:.001,at:[s*(w/2+d*.2),.003+d*.15,0],shade:(p,n)=>.8+.18*abs(sin(p.y*1700))})}).mesh('Open covers')
  const half=()=>new Sheet(12,6,{thick:.0012}).dress({kind:PAGE,r:.94})
  left=half();right=half();leaf=half()
  for(const s of [left,right,leaf]){const m=s.mesh('Page');m.userData.live=true;spread.add(m);s.m=m}
  spread.add(boards);root.add(spread);face()
 }
 const arc=(s,lift)=>(u,v,out)=>{const x=u*(w-.006);return out.set(s*(x+.002),.004+d*.3+.0105*sin(min(1,u*2.6)*PI/2)*(1-u*.8)+lift*u*u,(v-.5)*(tall-.012))}
 function face(){
  left.shape(arc(-1,0));right.shape(arc(1,0));leafUV(right,page*2+1,0);leafUV(left,0,page*2)
 }
 function turnTo(t){
  // One leaf swings over in a bow, tip trailing.
  const a=PI*smooth(t);leaf.shape((u,v,o)=>{const lag=.75*sin(PI*t)*u*u,b=a-lag,x=u*(w-.006),y=.006+d*.3+.008*sin(min(1,u*2.6)*PI/2)*(1-u*.8);return o.set(cos(b)*x,y+abs(sin(b))*x*1.0,(v-.5)*(tall-.012))})
 }
 const t=kit.loose(id,h,root,{material:'paper',mass:max(.12,w*tall*d*650),shape:'box',box:new T.Box3(V(-w/2,0,-tall/2),V(w/2,d,tall/2)),hold:[.12,-.2,-.42],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(.62,0,0)),rattle:false,shade:.7,...o})
 t.book=true
 const show=()=>{shut.visible=open<.02;if(spread)spread.visible=open>=.02}
 const rustle=v=>{breath(2700+random()*900,.1*v*hands.near(root.position),.16,0,.9,hands.pan(root.position));kit.tell('recipePage',.5*v,root.position)}
 t.sign='read'
 t.use=t.act=()=>{
  if(!want){want=1;turns=0;if(!spread)unfold();rustle(.8)
   if(gift&&!t.given){t.given=true;hands.store(t);gift(root.position.clone().addScaledVector(UP,.05),t)}
  }else if(turning)return
  else if(turns<3){turns++;turning=.001;leafUV(leaf,page*2+1,page*2+2);page++;leafUV(right,page*2+1,0);rustle(1)}
  else{want=0;hands.knock('paper','paper',.75,.2,hands.pan(root.position),hands.near(root.position));world.emit('dust',{at:root.position,n:5,dir:UP,speed:.25,spread:.9})}
 }
 t.thrown=t.shutUp=()=>{want=0}
 t.tick=dt=>{
  if(open!==want){open=clamp(open+(want?dt*4:-dt*6),0,1);show();if(spread){const k=smooth(open);spread.children.at(-1).scale.x=k;spread.scale.set(max(.06,k),1,1)}}
  if(turning){turning=min(1,turning+dt*1.9);leaf.m.visible=true;turnTo(turning);if(turning===1){turning=0;leaf.m.visible=false;leafUV(left,0,page*2)}}
  else if(leaf&&leaf.m.visible)leaf.m.visible=false
 }
 t.keep=()=>t.given?1:0;t.restore=k=>{t.given=!!k;want=open=0;show()}
 if(peg){const s=new T.Matrix4().makeBasis(V(0,0,-1),V(1,0,0),V(0,-1,0));t.hangTurn=new T.Quaternion().setFromRotationMatrix(s);t.hang=V(-w/2,d/2,tall/2);t.startPeg=peg;t.hangLength=.03;t.sail=0
  t.taken=()=>{for(const o of kit.things)if(o.book&&o!==t&&o.peg&&o.root.position.distanceTo(root.position)<.12){o.svz=(o.svz||0)+(random()-.3)*1.6;hands.knock('paper','wood',.1,.2,hands.pan(root.position))}}}
 return t
}
// A run of slots along a shelf. Every book fits every slot.
export function bookRow(kit,h,name,x0,y,z,step,n,when){
 return Array.from({length:n},(_,j)=>kit.hands.peg(name+' '+j,h.p(x0+j*step,y,z),{yaw:h.yaw,r:.07,material:'wood',takes:t=>t.book,when}))
}

// ── A folded survey map ─────────────────────────────────────────────────────
function chart(){
 const c=document.createElement('canvas');c.width=512;c.height=440
 const q=c.getContext('2d'),r=noise(31);q.fillStyle='#e6d3a4';q.fillRect(0,0,512,440)
 for(let i=0;i<2200;i++){q.fillStyle=['#a7864a1a','#fff2cf22'][i%2];q.fillRect(r(0,512),r(0,440),r(1,6),r(1,2))}
 const line=(p,w,col,dash=[])=>{q.strokeStyle=col;q.lineWidth=w;q.setLineDash(dash);q.lineJoin='round';q.beginPath();p.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.stroke();q.setLineDash([])}
 q.fillStyle='#8aa06a40';q.beginPath();q.ellipse(150,120,150,84,.3,0,TAU);q.fill();q.beginPath();q.ellipse(420,90,110,70,-.4,0,TAU);q.fill()
 for(let j=0;j<17;j++){const p=[];for(let k=0;k<=70;k++){const u=k/70*512;p.push([u,30+j*25+26*sin(u*.011+j*.23)+11*sin(u*.031-j*.5)])}line(p,j%4?.7:1.5,'#8a6238a8')}
 // The brook winds, and widens on its way down. The path goes round what is steep.
 const brook=curve([[60,-4],[78,34],[72,58],[104,82],[122,122],[152,136],[158,176],[150,206],[186,226],[206,262],[244,276],[246,318],[268,344],[258,382],[290,408],[300,444]],96)
 for(let i=0;i<96;i++)line([brook[i],brook[i+1]],1.5+2.6*i/96,'#4f7f9a');line(brook.map(([x,y])=>[x-3.4,y+1]),.6,'#3f6880a0')
 line(curve([[516,320],[468,316],[430,296],[398,284],[360,260],[330,250],[300,238],[240,232],[196,250],[148,266],[90,300],[44,310],[-4,330]],80),1.8,'#a03c26',[8,5])
 // Two cabins in ink, the terrace, a spring, tiny firs.
 for(const [x,y,a] of [[300,214,.6],[232,206,-.2]]){q.save();q.translate(x,y);q.rotate(a);q.fillStyle='#3b2b22';q.fillRect(-15,-10,30,20);q.fillStyle='#e6d3a4';q.fillRect(-12,-7,24,14);line([[-15,0],[15,0]],1.4,'#3b2b22');q.restore()}
 for(let i=0;i<54;i++){const x=i<34?r(30,250):r(330,500),y=i<34?r(50,180):r(30,150);line([[x-3,y+4],[x,y-5],[x+3,y+4],[x-3,y+4]],.9,'#48603a')}
 q.strokeStyle='#4f7f9a';q.lineWidth=2;q.beginPath();q.arc(262,246,5,0,TAU);q.stroke()
 // A star of north and one ring in pencil.
 q.save();q.translate(462,392);for(let i=0;i<8;i++){q.rotate(PI/4);q.fillStyle=i%2?'#8a6238':'#3b2b22';q.beginPath();q.moveTo(0,i%2?-14:-26);q.lineTo(4,-4);q.lineTo(-4,-4);q.fill()}q.restore()
 q.strokeStyle='#a03c26';q.lineWidth=1.6;q.beginPath();q.ellipse(118,330,11,9,.4,.3,6.7);q.stroke()
 line([[8,8],[504,8],[504,432],[8,432],[8,8]],1.2,'#3b2b22');line([[13,13],[499,13],[499,427],[13,427],[13,13]],.6,'#3b2b22')
 for(let i=1;i<4;i++){q.fillStyle='#7a5a2c22';q.fillRect(i*128-2,0,4,440)}q.fillRect(0,218,512,4)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map
}
export function addMap(kit,h,id,where,turn,W=.53,L=.455){
 const {hands}=kit,mat=stuff({page:chart()}),sheet=new Sheet(32,16,{thick:.0009,wide:1,long:1}).dress({kind:PAGE,r:.9})
 const uv=sheet.geometry.attributes.uv,n=uv.count/2;for(let i=0;i<uv.count;i++)i<n?uv.setXY(i,.03,.03):uv.setXY(i,uv.getX(i),1-uv.getY(i))
 let open=1,want=1
 const P=4,pw=W/P
 // Pleated like a bellows, then folded over once.
 const fold=(u,v,o)=>{
  const a=clamp(open*1.7-.7,0,1),b=clamp(open*2,0,1),th=(1-smooth(a))*1.545,x=u*P,i=min(P-1,Math.floor(x)),f=x-i,c=cos(th)*pw,s=sin(th)*pw
  let px=(i+f)*c-P*c/2,py=.0014+(i%2?1-f:f)*s*.02+(1-a)*(i*.0011),z=(v-.5)*L
  const crease=.0028*Math.exp(-(((f<.5?f:1-f)/.05)**2))*(i%2^(f>.5)?1:-.2),curl=a*(.02*max(0,abs(u-.5)*2-.72)**2*8*(.6+.4*sin(v*5)))
  if(a<1){px=(i%2?1-f:f)*pw-pw/2+(1-(1-a))*((i+.5)*pw-W/2);px=lerp((i%2?1-f:f)*pw-pw/2,(i+f)*pw-W/2,smooth(a));py=.0014+lerp(i*.0012+.0,0,a)+sin(PI*a)*.05*sin(PI*f)*(i%2?1:-1)*.8+.05*sin(PI*a)*.8}
  py+=crease*a+curl
  const g=(1-smooth(b))*PI;if(z>0&&g>.001){const zz=z;z=zz*cos(g);py+=zz*sin(g)+(1-b)*(.005)}
  // Never less than a few millimetres over the wood, whatever the table does.
  return o.set(px,max(.0008,py)+.0032,z)
 }
 sheet.shape(fold)
 const g=kit.stand(h,where,turn,sheet.mesh('Survey map',mat));Object.assign(mat,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6})
 const t=kit.loose(id,h,g,{material:'paper',mass:.06,shape:'box',box:new T.Box3(V(-W/2,0,-L/2),V(W/2,.008,L/2)),hold:[.02,-.1,-.52],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(.95,0,0)),flat:true})
 t.sign='fold';t.use=t.act=()=>{want=want?0:1;kit.tell('paper',.9,g.position);breath(3200,.12*hands.near(g.position),.35,.05,.8,hands.pan(g.position));hands.store(t)}
 t.keep=()=>want;t.restore=k=>{want=open=k??1;sheet.shape(fold)}
 const paper=g.children[0]
 t.tick=dt=>{
  // Something heavy on it presses the body a little into the wood. The paper stays on top.
  const low=t.held||t.peg||!t.lain?0:clamp(t.lain.p.y-g.position.y,0,.006);if(low!==paper.position.y){paper.position.y=low;g.updateMatrixWorld(true)}
  if(open===want)return;open=clamp(open+(want?1:-1)*dt*1.15,0,1);sheet.shape(fold)}
 return t
}
