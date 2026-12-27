import * as T from 'three'
import {V,TAU,PLAIN,WOOD,CLOTH,KNIT,METAL,RUG,Model,Sheet,model,at,noise,stuff,foldRun,clamp,lerp} from './roomKit.js'
import {between,soaks} from './roomStove.js'
import {breath} from './sound.js'
import {scrape} from './knock.js'
import {tag,pressed} from './pinch.js'

// Where one lies down, and what is underfoot: the bed with its blanket and
// pillow, the rug with corners that lift, the striped throw.
const {sin,cos,PI,min,max,abs,random,hypot,exp,sqrt}=Math,UP=V(0,1,0)
const ease=t=>t*t*(3-2*t),steps=(a,b,x)=>ease(clamp((x-a)/(b-a),0,1))
const lie=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))

export function rest(kit){
 for(const h of [kit.homes.A,kit.homes.B]){bed(kit,h);rug(kit,h)}
 throwOver(kit,kit.homes.B)
}

// ── The blanket ─────────────────────────────────────────────────────────────
// The wool that the bed was made up with stays: same weave, same cover chosen
// on the job. Its points are laid out again by how far it is turned back and by
// whoever is under it.
function wool(mesh){
 const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,nu=34,nv=44,main=nu*nv*6
 g.userData.whole??=P.array.slice()
 const grid=new Float32Array((nu+1)*(nv+1)*3),nor=new Float32Array(grid.length),id=(i,j)=>3*(j*(nu+1)+i),o=[0,0,0]
 const under=(u,v,out)=>{
  const dx=(u-.5)*1.577,side=Math.sign(dx),a=abs(dx),t=max(0,a-.447),angle=min(PI/2,t/.09),hang=max(0,t-.09*PI/2),fall=hang/.2
  const wave=.015*sin(24*v+dx*3)+.009*sin(54*v-2.7*dx),shift=.008*cos(dx*12)+.009*sin(dx*6)
  out[0]=2.981+side*(min(.447,a)+sin(angle)*.09+fall*(.014+wave))
  out[1]=.507+.1*(1-(min(.447,a)/.507)**(2/.42))**.21+.002+.003*(1+sin(8*dx+17*v))+.002*cos(10*v-17*dx)-.09*(1-cos(angle))-hang+.031*fall*sin(8*v+side)
  out[2]=.121+1.538*v+shift+fall*(.024*sin(10*v)-.014)
  return angle*side
 }
 const point=(u,v,s,out)=>{
  let along=v,off=0;const line=s.back,r=.013+.05*s.loft,d=(line-v)*1.538
  if(d>0){const a=min(PI,d/r);along=line+(-r*sin(a)+max(0,d-PI*r))/1.538;off=r*(1-cos(a))}
  const tilt=under(u,along,out),dx=(u-.5)*1.577,hem=.028*exp(-(((v-.055)/.055)**2))+.013*exp(-(((v-.11)/.014)**2))
  off+=(d>0?.35:1)*hem
  // A sleeper: chest, knees, two feet.
  const top=max(0,cos(tilt)),z=out[2]
  if(s.legs){const mid=exp(-((dx/(.2-.06*steps(.5,1.4,z)))**2)),toes=exp(-(((abs(dx)-.075)/.062)**2));off+=s.legs*top*(steps(-.2,.35,z)*(1-steps(1.36,1.52,z))*.1*mid*(1+.12*sin(z*9+2))+.105*toes*exp(-(((z-1.36)/.075)**2)))}
  if(s.sag)out[1]-=s.sag*.036*exp(-(((dx+.4)/.24)**2)-(((z-.75)/.27)**2))
  out[0]+=sin(tilt)*off;out[1]+=cos(tilt)*off
  // Mid-air the whole flap billows.
  if(d>0&&s.loft)out[1]+=s.loft*.16*sin(PI*min(1,d/.7))*top
  return tilt
 }
 return s=>{
  const p=P.array,n=N.array
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){point(i/nu,j/nv,s,o);const k=id(i,j);grid[k]=o[0];grid[k+1]=o[1];grid[k+2]=o[2]}
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const l=id(max(0,i-1),j),r=id(min(nu,i+1),j),b=id(i,max(0,j-1)),f=id(i,min(nv,j+1)),k=id(i,j)
   const ax=grid[r]-grid[l],ay=grid[r+1]-grid[l+1],az=grid[r+2]-grid[l+2],bx=grid[f]-grid[b],by=grid[f+1]-grid[b+1],bz=grid[f+2]-grid[b+2]
   let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax;const q=1/(hypot(x,y,z)||1)
   // Turned over, its other face looks up.
   const flip=(s.back-j/nv)*1.538>PI*(.013+.05*s.loft)*.5?-1:1;nor[k]=x*q*flip;nor[k+1]=y*q*flip;nor[k+2]=z*q*flip
  }
  const w=N.itemSize
  for(let t=0;t<main;t++){const i=Math.round(uv.getX(t)*nu),j=Math.round(uv.getY(t)*nv),k=id(i,j);p[3*t]=grid[k];p[3*t+1]=grid[k+1];p[3*t+2]=grid[k+2];if(w===3)N.setXYZ(t,nor[k],nor[k+1],nor[k+2])}
  // The rolled welts at both ends.
  for(const end of [0,1]){
   const first=main+end*nu*30,turn=end?0:clamp((s.back)*1.538/(.013+.05*s.loft),0,PI),c=cos(turn),q=sin(turn)
   for(let t=first;t<first+nu*30;t++){const i=Math.round(uv.getX(t)*nu),a=(uv.getY(t)-.002)/.009*PI,k=id(i,end*nv),dz=(end?1:-1)*.009*sin(a),dy=-.009*(1-cos(a));p[3*t]=grid[k];p[3*t+1]=grid[k+1]+dy*c-dz*q;p[3*t+2]=grid[k+2]+dz*c+dy*q}
  }
  P.needsUpdate=N.needsUpdate=true
 }
}

// The end of a blanket, as thumb and fingers feel it.
const tmp=V();let felt=null
const hemmed=()=>{if(felt)return felt;const p=[];for(let i=-26;i<=26;i++)for(let j=0;j<=38;j++)for(const y of j?[-.007,.007]:[-.004,0,.004])p.push(i*.003,y,-.011+j*.003);return felt=new Float32Array(p)}
function bed(kit,h){
 const {hands,world,walk}=kit,A=h.id==='A',one=()=>h.home(1)
 const cover=h.batch(A?'home/madder':'home/bracken'),lay=wool(cover),pose={back:.0,loft:0,legs:0,sag:0},goal={legs:0,sag:0}
 const board=h.p(2.981,.6,.7);let was=''
 const relay=()=>{lay(pose);hands.shadow()}
 // Pull the top end down toward the feet, or let it be drawn up again.
 const flap=new T.Group(),skin=new T.Mesh(new T.BoxGeometry(.98,.08,.2),new T.MeshBasicMaterial({visible:false}));skin.userData.trim=false;flap.add(skin)
 flap.position.copy(h.p(2.981,.655,.2));flap.quaternion.setFromAxisAngle(UP,h.yaw);flap.name='Turned blanket'
 const foot=V(0,0,1).applyAxisAngle(UP,h.yaw),LEN=.62
 const turn=kit.axis(h.id+' blanket',h,flap,{min:0,max:1,mass:1.6,friction:2.4,creak:null,when:one,material:'wool',size:.6,sounds:{start:'linen',stop:'linen'},shape:R=>[R.ColliderDesc.cuboid(.48,.036,.1)],
  pose:v=>{flap.position.copy(h.p(2.981,.65,.2+v*LEN*.92));flap.updateMatrixWorld(true)},
  drag:()=>foot.clone().multiplyScalar(LEN*1.6),
  changed:(v,quiet,vel)=>{pose.back=v*.47;pose.loft=quiet?0:clamp(abs(vel||0)*.28,0,1)*sin(PI*clamp(v,0,1))*.8;relay();if(!quiet&&abs(vel)>.4&&random()<.05)breath(1400,.05*hands.near(flap.position),.2,0,.6)},
  stopped:()=>{kit.tell('linen',.5,flap.position);world.emit('dust',{at:flap.position,n:3,dir:UP,speed:.2,spread:.9})}})
 // Thumb on top and fingers under: at its end, and at the fold once it is
 // turned back.
 turn.knob=p=>{
  const x=clamp(flap.worldToLocal(tmp.copy(p)).x,-.36,.36)
  return {at:[0,0,0],axis:[1,0,0],out:[0,.3,-.95],face:[0,1,0],r:.013,as:'sheet',soft:true,cloud:hemmed(),now(a,q){const c=h.p(2.981+x,.632+.012*min(1,turn.value*8),.128+.713*turn.value);a.copy(c);q.setFromAxisAngle(UP,h.yaw)}}
 }
 foldRun(h.batch('home/ticking'),2736,5376)
 // Linen pillow with piped seams. It holds the shape of the last head.
 const stripe=A?0xbd6042:0x58807d,linen=0xf0e2c6,mat=stuff(),geo=model(m=>{
  // Both faces meet at one seam, so the edge is as thin as the linen.
  // Woven stripes are strips of their own, so their edges stay sharp.
  const cuts=[-1,-.875,-.845,-.79,-.71,.71,.79,.845,.875,1]
  for(const side of [1,-1])for(let k=0;k<9;k++)m.sheet(k===4?26:k%8?2:5,22,(u,v)=>{const X=lerp(cuts[k],cuts[k+1],side>0?u:1-u),z=2*v-1,e=max(0,(1-X*X)*(1-z*z))**.52
   const g=(sin(21*X+z*1.4)+sin(12*z+X*2.6))*(1-e)*min(1,e*3)*.006+.0035*e*sin(X*7+z*4)*sin(z*6-X*3);return [X*(.4+.014*z*z),.052+g+side*e*(side>0?.122:.052),z*(.2+.012*X*X)]},{c:k%2?stripe:linen,kind:CLOTH,r:.95,thick:.0012,wide:(cuts[k+1]-cuts[k])*.4,long:.4})
  const pipe=[];for(let i=0;i<56;i++){const a=i/56*TAU,f=v=>Math.sign(v)*abs(v)**.3;pipe.push([f(cos(a))*.411,.052+.004*sin(a*19),f(sin(a))*.209])}
  m.tube(pipe,.0036,{c:stripe,kind:CLOTH,r:.95,closed:true,sides:8,n:180})
 }),pm=geo.mesh('Pillow',mat);pm.userData.live=true
 const flat=pm.geometry.attributes.position.array.slice()
 const t=kit.loose(h.id+' pillow',h,kit.stand(h,[2.978,.6085,-.125],0,pm),{material:'cloth',mass:.55,when:one,shape:'box',box:new T.Box3(V(-.4,0,-.2),V(.4,.145,.2)),hold:[.06,-.34,-.62],gripOut:[0,1,0],gripTurn:lie(.35,.2),shade:.5})
 let dent=.35,seen=-1
 const press=k=>{if(abs(k-seen)<.004)return;seen=k;const p=pm.geometry.attributes.position,a=p.array;for(let i=0;i<a.length;i+=3){const x=flat[i],y=flat[i+1],z=flat[i+2],w=exp(-(((x-.02)/.15)**2)-((z/.115)**2)),rim=exp(-(((hypot(x/1.3,z)-.15)/.06)**2)),up=clamp((y-.05)/.1,0,1);a[i+1]=y-k*up*(.062*w-.012*rim)}p.needsUpdate=true;pm.geometry.computeVertexNormals()}
 const fluff=(n,p=t.root.position)=>world.emit('fluff',{at:p,n,dir:UP,speed:.7,spread:1,color:0xf6efdf,size:.8})
 const inBed=()=>t.root.position.distanceTo(t.home.p)<.5&&!t.held
 t.sign=()=>t.held?'shake':inBed()?'sit':null
 t.use=()=>{t.puff=1;dent=0;kit.tell('linen',.9,t.root.position);hands.knock('cloth','cloth',.9,.6);fluff(random()<.4?2:1);world.emit('dust',{at:t.root.position,n:6,dir:UP,speed:.4,spread:1})}
 t.knocked=v=>{if(v<1.6)return;kit.tell('linen',min(1,v*.25),t.root.position);if(v>3)fluff(min(6,Math.round(v*.7)))}
 // Down on the pillow, looking at the beams, feet under the wool.
 t.act=()=>{if(!inBed())return
  const p=h.p(2.985,0,.0),out=h.p(1.95,0,.75);kit.sit({x:p.x,z:p.z,eye:.86,yaw:h.yaw+PI,pitch:.02,exit:[out.x,out.z],bed:h.id,lying:true});dent=1;kit.tell('linen',.8,p);setTimeout(()=>scrape('wood',.35,.9,0),260);turn.goal=.02;turn.latched=false;hands.physics?.movers.add(turn);turn.moving=true}
 t.keep=()=>Math.round(dent*20)/20;t.restore=k=>{dent=k??.35;press(dent)}
 t.tick=dt=>{if(t.puff>0){t.puff=max(0,t.puff-dt*2.6);if(t.held){t.root.rotateX(.4*sin(t.puff*9)*t.puff);t.root.position.y+=.04*abs(sin(t.puff*9))*t.puff}}}
 // Anywhere else on the mattress is a place to sit.
 const seat=kit.stand(h,[2.981,.52,.76],0),mattress=new T.Mesh(new T.BoxGeometry(1.1,.2,1.75),new T.MeshBasicMaterial({visible:false}));mattress.userData.trim=true;seat.add(mattress)
 kit.press(h.id+' bed',h,seat,{material:'wool',when:one,sign:()=>'sit',cursor:'open',shape:R=>[R.ColliderDesc.cuboid(.552,.1,.88)],
  act:()=>{const p=h.p(2.62,0,.76),out=h.p(1.95,0,.8);kit.sit({x:p.x,z:p.z,eye:1.17,yaw:h.yaw+PI/2,pitch:-.12,exit:[out.x,out.z],bed:h.id});kit.tell('linen',.7,p);setTimeout(()=>scrape('wood',.3,.8,0),180)}})
 world.rules.push(dt=>{
  if(!h.near)return
  const here=walk.seat?.bed===h.id;goal.legs=here&&walk.seat.lying?1:0;goal.sag=here&&!walk.seat.lying?1:0
  press((was=seen<0?dent:lerp(seen,here&&walk.seat.lying?1:dent,min(1,dt*5))));if(!here&&dent>.4)dent=.4
  let any=false;for(const k of ['legs','sag']){const d=goal[k]-pose[k];if(abs(d)>.004){pose[k]+=d*min(1,dt*(d>0?3:5));any=true}else if(pose[k]!==goal[k]){pose[k]=goal[k];any=true}}
  if(any)relay()
 })
 // A line of dust and lint along the wall side, and one lost sock.
 kit.fix(h,model(m=>{const r=noise(h.n+91);for(let i=0;i<34;i++)m.ball(1,{c:0x8d857a,kind:KNIT,r:1,steps:7,rows:5,size:[r(.003,.012),r(.002,.005),r(.003,.012)],at:[3.46+r(-.06,.1),.111,r(-.4,1.7)],turn:[0,r(0,6),0]})}).mesh('Lint'),h.batch('home/larch'))
}

// ── The rug ─────────────────────────────────────────────────────────────────
function pattern(A){
 const c=document.createElement('canvas');c.width=512;c.height=336
 const q=c.getContext('2d'),r=noise(A?3:4),W=512,H=336,K=A?{ground:'#6b2a22',edge:'#c69147',line:'#e0c38a',dark:'#2f2426',cool:'#48605c'}:{ground:'#2f4a4a',edge:'#b98645',line:'#e4d3a6',dark:'#1f2b30',cool:'#8a3b2a'}
 const S=4,cell=(x,y,col)=>{q.fillStyle=col;q.fillRect(x*S,y*S,S,S)},nx=W/S,ny=H/S
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const ex=min(x,nx-1-x),ey=min(y,ny-1-y),e=min(ex,ey);let col=K.ground
  if(e<2)col=K.dark;else if(e<4)col=K.edge
  else if(e<14){
   // Running wolf's tooth along the border.
   const s=ex<ey?y:x,d=(e-4),t=s%12;col=abs(t-6)<=6-d*.6?K.line:K.cool;if(d===9)col=K.dark;if(abs(t-6)<1.2&&d>1&&d<5)col=K.ground}
  else if(e===15)col=K.edge
  else{
   // Three eight-pointed stars in stepped diamonds, small crosses between.
   for(let k=-1;k<=1;k++){const X=abs(x+.5-nx/2-k*33),Y=abs(y+.5-ny/2),dia=X*.95+Y;if(dia<21)col=K.edge;if(dia<19.5)col=k?K.cool:K.dark;if(dia<16)col=K.ground
    const star=min(max(X,Y),(X+Y)*.71);if(star<7.4)col=K.line;if(star<7.4&&(X<.8||Y<.8||abs(X-Y)<1))col=K.ground;if(X+Y<3)col=K.edge}
   for(let k=-2;k<2;k++)for(const s of [-1,1]){const X=abs(x+.5-nx/2-k*33-16.5),Y=abs(y+.5-ny/2-s*17);if(X+Y<5.2&&(X<1.1||Y<1.1||X+Y>4))col=K.line}
  }
  cell(x,y,col)
 }
 // Every dye lot took a little differently, and the middle has been walked on.
 for(let y=0;y<H;y+=2){q.fillStyle=`rgba(${r()<.5?'255,235,200':'20,10,8'},${r(0,.085)})`;q.fillRect(0,y,W,2)}
 const g=q.createRadialGradient(W*.46,H*.55,20,W*.46,H*.55,W*.42);g.addColorStop(0,'rgba(214,190,150,.2)');g.addColorStop(1,'rgba(214,190,150,0)');q.fillStyle=g;q.fillRect(0,0,W,H)
 for(let i=0;i<260;i++){q.fillStyle='rgba(20,12,8,.13)';q.fillRect(r(0,W),r(0,H),r(1,5),1)}
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m
}
function rug(kit,h){
 const {hands,world}=kit,two=()=>h.home(2),A=h.id==='A',W=2.56,L=1.68,cx=.42,cz=.319
 kit.clear(h,[-1,.1055,-.56,1.8,.155,1.2,/home\/plain/])
 const mat=stuff({page:pattern(A)}),yarn=A?0xc9ab78:0xc7b083,mesh=model(m=>{
  const r=noise(h.n+17);m.sheet(52,34,(u,v)=>{const x=(u-.5)*W,z=(v-.5)*L,e=min(u,1-u)*W;return [x,.0072+.0016*sin(x*5+z*3)*sin(z*4-x)+.003*exp(-((e/.03)**2)),z*(1+.004*sin(x*7))]},{kind:RUG,r:.98,thick:.0085})
  // Knotted ends of the warp.
  for(const s of [-1,1])for(let i=0;i<58;i++){const z=(i/57-.5)*(L-.03),a=r(-.2,.2),l=r(.055,.08);m.tube([[s*W/2,.0075,z],[s*(W/2+.014),.0068,z],[s*(W/2+l*.6),.004,z+a*.02],[s*(W/2+l),.0032,z+a*.045]],u=>.0021+.0009*exp(-(((u-.22)/.07)**2)),{c:yarn,kind:CLOTH,r:1,sides:5,n:5,shade:()=>r(.8,1.08)})}
 }).mesh('Rug',mat)
 mesh.userData.live=true;mesh.userData.soft=true;mesh.userData.when=two;mesh.position.set(cx,.1082,cz);kit.fix(h,mesh)
 const P=mesh.geometry.attributes.position,N=mesh.geometry.attributes.normal,p0=P.array.slice(),n0=N.array.slice(),lift=[0,0],ons=[]
 const ends=[[-1,1],[1,1]].map(([x,z])=>[x,z,V(x*.76,0,z*.65)])
 // Each corner rolls over a bent line that creeps inward as it is pulled.
 const bend=()=>{
  const a=P.array,n=N.array;a.set(p0);n.set(n0)
  ends.forEach(([sx,sz,d],c)=>{const k=lift[c];if(k<.004)return
   const reach=lerp(.12,.74,k),line=(W/2*.76+L/2*.65)-reach,th=PI*min(1,.18+k*1.05)*min(1,k*8),r=.034
   for(let i=0;i<a.length;i+=3){const s=a[i]*d.x+a[i+2]*d.z-line;if(s<=0)continue
    const q=min(th,s/r),free=s-q*r,y=a[i+1],C=cos(q),S=sin(q),along=line+r*S+free*C-y*S-(a[i]*d.x+a[i+2]*d.z)
    a[i]+=d.x*along;a[i+2]+=d.z*along;a[i+1]=r*(1-C)+free*S+y*C+.012*k*sin(s*9)*S
    const nd=n[i]*d.x+n[i+2]*d.z,ny=n[i+1],m=nd*C-ny*S-nd;n[i]+=d.x*m;n[i+2]+=d.z*m;n[i+1]=nd*S+ny*C}})
  P.needsUpdate=N.needsUpdate=true;mesh.geometry.boundingSphere=null;hands.shadow()
 }
 ends.forEach(([sx,sz,d],c)=>{
  const at0=h.p(cx+sx*(W/2-.2),.118,cz+sz*(L/2-.2)),g=new T.Group(),skin=new T.Mesh(new T.BoxGeometry(.42,.022,.42),new T.MeshBasicMaterial({visible:false}));skin.userData.trim=true;g.add(skin);g.quaternion.setFromAxisAngle(UP,h.yaw);g.position.copy(at0);g.name='Rug corner'
  const inward=V(-d.x,0,-d.z).applyAxisAngle(UP,h.yaw)
  const t=kit.axis(h.id+' rug corner '+(c+1),h,g,{min:0,max:1,mass:1.3,friction:3,creak:null,when:two,material:'wool',size:.4,sounds:{start:'linen'},shape:R=>[R.ColliderDesc.cuboid(.2,.011,.2)],
   pose:v=>{g.position.copy(at0).addScaledVector(inward,v*.55);g.position.y+=.07*sin(PI*min(1,v*1.05))+.05*v;g.updateMatrixWorld(true)},
   drag:()=>inward.clone().multiplyScalar(.85).addScaledVector(UP,.35),
   changed:(v,quiet)=>{const before=lift[c]>.3;lift[c]=max(v,.09*(ons[c]?.k||0));bend();if(before!==v>.3)hands.sync()},
   dropped:v=>{t.goal=v>.5?1:0;t.moving=true;hands.physics?.movers.add(t)},
   stopped:(edge)=>{kit.tell('linen',.8,g.position);hands.knock('wool','wood',.5,.6,hands.pan(g.position),hands.near(g.position));if(!edge)world.emit('dust',{at:at0,n:14,dir:inward.clone().multiplyScalar(-1).setY(.3),speed:.6,spread:.7})}})
  // The corner is picked up between thumb and fingers, and comes off the
  // boards a little as soon as it is.
  const on=ons[c]=pressed(),near=(x,z)=>{let best=1e9,id=0;for(let i=0;i<p0.length;i+=3){const d=(p0[i]-x)**2+(p0[i+2]-z)**2-p0[i+1]*.01;if(d<best){best=d;id=i/3}}return id}
  const at=[near(sx*(W/2-.04),sz*(L/2-.03)),near(sx*(W/2-.17),sz*(L/2-.0)),near(sx*(W/2-.16),sz*(L/2-.14))]
  t.knob=p=>tag(mesh,p,[at[0]],()=>[at[1],at[2]],{r:.0085,on,turns:.5})
  const tick=t.tick;t.tick=dt=>{tick?.call(t,dt);if(on.step(dt)&&t.value<.1){lift[c]=max(t.value,.09*on.k);bend()}}
  t.accepts=o=>o.stick||o.tool||o.brush?'strike':null;t.accept=o=>{o.jab=.6;kit.tell('linen',1,g.position);hands.knock('wool','wood',.9,.7,hands.pan(g.position),hands.near(g.position));world.emit('dust',{at:g.position,n:18,dir:UP,speed:.8,spread:1});return true}
  t.watered=()=>true
 })
 const under=c=>()=>two()&&lift[c]>.3
 find(kit,h,A,c=>h.p(cx+ends[c][0]*(W/2-.22),.1078,cz+ends[c][1]*(L/2-.17)),under)
 // What the broom never reached.
 kit.fix(h,model(m=>{const r=noise(h.n+61);for(const [sx,sz] of ends)for(let i=0;i<46;i++)m.box(r(.001,.007),r(.0006,.002),r(.001,.004),{c:[0x9b8a72,0x6a5138,0xcbb592,0x4d4238][i%4],r:1,bevel:.0003,steps:1,at:[cx+sx*(W/2-r(0,.4)),.1086,cz+sz*(L/2-r(0,.34))],turn:[0,r(0,6),0]})}).mesh('Grit under the rug'),h.batch('home/larch'))
}
// Small losses of other years.
function find(kit,h,A,where,when){
 const {hands,world}=kit
 const put=(id,mdl,c,o)=>{const g=new T.Group();g.add(mdl.mesh(id));g.position.copy(where(c));g.quaternion.setFromAxisAngle(UP,h.yaw+.7);let t;t=kit.loose(id,h,g,{small:true,shape:'can',flat:true,when:()=>t&&(t.held||!t.rest)?h.built():when(c)(),...o});return t}
 if(A){
  // An old copper coin, an edelweiss on one side and a goat's horn on the other.
  const c={c:0x8e5a34,kind:METAL,r:.38,m:.55},t=put('A copper coin',model(m=>{
   m.lathe([[0,.0003],[.0128,.0003],[.0133,0],[.0146,.0002],[.015,.0011],[.0146,.002],[.0133,.0022],[.0128,.0019],[0,.0019]],{...c,steps:48,shade:p=>hypot(p.x,p.z)>.0131?1.25:.82})
   for(let i=0;i<8;i++){const a=i*TAU/8;m.ball(1,{...c,size:[.0016,.0004,.0042],turn:[0,a,0],at:[sin(a)*.0052,.002,cos(a)*.0052],steps:10,rows:6})}m.ball(.0017,{...c,size:[1,.4,1],at:[0,.002,0],steps:12,rows:8})
   m.tube([[-.005,.0001,.006],[.002,.0001,.005],[.006,.0001,-.001],[.003,.0001,-.006],[-.001,.0001,-.005]],u=>.0016*(1-u*.75)+.0002,{...c,flat:.3,n:18})
  }),0,{material:'brass',mass:.03,hold:[.05,-.1,-.27]})
  t.sign='throw';t.use=()=>{if(t.toss>0)return;t.toss=1;t.side=random()<.5;hands.knock('brass','bone',.5,.03)}
  t.tick=dt=>{if(t.toss>0){t.toss=max(0,t.toss-dt*1.35);const u=1-t.toss;t.root.position.y+=.62*u*(1-u)*1.6;t.root.quaternion.copy(new T.Quaternion().setFromAxisAngle(V(1,0,0).applyQuaternion(kit.camera.quaternion),u*(24+(t.side?PI:0))));if(!t.toss)hands.knock('brass','cloth',.6,.03)}else if(t.held)t.root.quaternion.multiply(lie(.55+(t.side?PI:0),0,0))}
 }else{
  const c={c:0x31606b,r:.3},t=put('B lost button',model(m=>{m.lathe([[.0022,.001],[.009,.0008],[.0118,.0002],[.0128,.0012],[.0124,.0032],[.0105,.0036],[.0085,.0026],[.0022,.0024]],{...c,steps:40});for(let i=0;i<4;i++){const a=i*PI/2+.78;m.lathe([[0,.0027],[.0013,.0027]],{c:0x101416,at:[cos(a)*.0036,.0001,sin(a)*.0036],steps:12})}m.lathe([[0,.0012],[.0025,.0024]],{...c,steps:20})}),1,{material:'bone',mass:.01,hold:[.05,-.1,-.25]})
  t.sign='shake';t.use=()=>{hands.knock('bone','bone',.6,.03);t.toss=1};t.tick=dt=>{if(t.toss>0){t.toss=max(0,t.toss-dt*2);if(t.held)t.root.rotateY(t.toss*22)}}
 }
}

// ── The striped throw ───────────────────────────────────────────────────────
function throwOver(kit,h){
 const {hands,world}=kit,W=.46,L=1.24,beam=()=>h.built()&&kit.s.build[h.id+'beam']>=8
 kit.clear(h,[2.74,1.95,-1.56,3.26,2.72,-1.14,/creels\/(ticking|plain)/])
 const mat=stuff(),teal=new T.Color(0x3f7670).toArray(),sheet=new Sheet(22,96,{thick:.0055,wide:W,long:L}).dress({c:0xffffff,kind:KNIT,r:1,shade:(u,v)=>{const e=min(v,1-v),c=e<.03||e>.115&&e<.14||abs(e-.34)<.011?0xf0dcae:e>.05&&e<.1||e>.155&&e<.18||abs(e-.375)<.011||abs(e-.305)<.011?0x9a4028:0;return c?new T.Color(c).toArray():teal.map(k=>k*(.94+.06*sin(u*140)))}})
 const r=noise(5),jitter=Array.from({length:44},()=>r(-1,1))
 // Over the loft beam: the short end lies on the boards, the rest hangs free.
 const loft=(u,v,o)=>{const s=(v-.24)*L,w=(.02+.014*v)*sin(u*14+v*1.5)+.006*sin(u*39+1);if(s<0)return o.set((u-.5)*W,s>-.045?-s*s*8:-.0165+.002*sin(u*20+s*30),s);const a=min(PI/2,max(0,s-.03)/.018),d=max(0,s-.03-.018*PI/2);return o.set((u-.5)*W*(1-.1*min(1,d*2)),.018*cos(a)-.018-d,min(s,.03)+.018*sin(a)+w*min(1,d*6)+d*.015)}
 const hung=(u,v,o)=>{const s=(v-.34)*L,a=clamp(s/.03,-PI/2,PI/2),d=max(0,abs(s)-.047),side=Math.sign(s),pl=(.012*sin(u*17+side)+.006*sin(u*37))*min(1,d*6);return o.set((u-.5)*W*(1-.13*min(1,d*2.2)),.03*cos(a)-.03-d,.03*sin(a)+side*(.002+d*.03)+pl)}
 // Folded in four, a corner never quite square.
 const folded=(u,v,o)=>{const k=v*4,i=min(3,Math.floor(k)),f=k-i,x=i%2?1-f:f,edge=min(f,1-f);return o.set((u-.5)*W+.008*i*sin(i*2.4),.006+i*.0125+(i<3&&f>.94?(f-.94)*.1:0)-(i&&f<.06?(.06-f)*.1:0)+.003*sin(u*9+i*2)*sin(x*7)+.002*(3-i)*exp(-((min(u,1-u)/.04)**2)),(x-.5)*L/4)}
 sheet.shape(loft);const wool=sheet.mesh('Striped throw',mat);wool.userData.live=true
 const peg=hands.peg('B throw rail',h.p(3.0,2.6765,-1.307),{yaw:h.yaw,r:.3,material:'wool',when:beam,takes:t=>t.drapes&&t.id==='B throw'})
 const t=kit.loose('B throw',h,kit.stand(h,[3.0,2.6765,-1.307],0,wool),{material:'wool',mass:.9,when:beam,hang:V(0,0,0),startPeg:peg,hangLength:.42,sail:.12,reach:3.5,shape:'box',box:new T.Box3(V(-W/2,0,-L/8),V(W/2,.056,L/8)),hold:[.1,-.3,-.56],shade:.55})
 t.drapes=true;soaks(kit,t,mat.userData.own,-.3);const tick=t.tick
 t.tick=dt=>{const k=t.peg?t.peg===peg?loft:hung:folded;if(t.peg===peg)t.sx=t.sz=t.svx=t.svz=0;if(t.lies!==k){t.lies=k;sheet.shape(k)}if(t.flap>0){t.flap=max(0,t.flap-dt*2.4);const f=t.flap;if(t.held){const w=sin(f*PI);sheet.shape((u,v,o)=>{folded(u,v,o);const s=(v-.5)*L;return o.set(lerp(o.x,(u-.5)*W,w),lerp(o.y,.1-abs(s)*.5+.07*sin(v*9+f*16)*w,w),lerp(o.z,s*.55-.1,w))})}if(!f)sheet.shape(k)}tick(dt)}
 t.sign='shake';t.use=()=>{t.flap=1;kit.tell('linen',1,t.root.position);breath(420,.2,.22,.05,.5);world.emit(world.sky().snow>.3&&world.exposed(t.root.position)?'snow':'dust',{at:t.root.position,n:14,dir:UP,speed:.6,spread:1});t.wet=max(0,t.wet-.1)}
}
