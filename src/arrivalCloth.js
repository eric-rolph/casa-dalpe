import * as T from 'three'
import {breath,heard} from './sound.js'
import {ground as turf} from './world.js'
import {snowAt} from './landscape.js'
import {rod} from './pinch.js'

// The green storm cover. It hangs over whatever it is thrown on, keeps the
// shape of the crates below, and lifts at the corners in the wind unless
// something heavy sits there. Folded it goes under an arm.
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,UP=V(0,1,0),{clamp,lerp}=T.MathUtils
const rand=(a,b)=>a+Math.random()*(b-a),ground=(x,z)=>turf(x,z)+snowAt(x,z)
export function cover({game,state:s,hands,world,sound,shop,field}){
 const {scene}=game,{kit,mats}=shop,{goods}=field
 const NX=27,NZ=21,W=2.34,D=1.78,n=NX*NZ,dx=W/(NX-1),dz=D/(NZ-1)
 const p=new Float32Array(3*n),q=new Float32Array(3*n),low=new Float32Array(n).fill(-9),grip=new Float32Array(n)
 const id=(i,j)=>i+j*NX,links=[]
 const join=(a,b,k)=>links.push([a,b,Math.hypot(((a%NX)-(b%NX))*dx,((a/NX|0)-(b/NX|0))*dz),k])
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){if(i)join(id(i-1,j),id(i,j),1);if(j)join(id(i,j-1),id(i,j),1);if(i&&j){join(id(i-1,j-1),id(i,j),.35);join(id(i,j-1),id(i-1,j),.35)}if(i>1)join(id(i-2,j),id(i,j),.07);if(j>1)join(id(i,j-2),id(i,j),.07)}
 const A=new Uint16Array(links.map(l=>l[0])),B=new Uint16Array(links.map(l=>l[1])),R0=new Float32Array(links.map(l=>l[2])),K=new Float32Array(links.map(l=>l[3])),M=links.length
 // ── Drawing ──────────────────────────────────────────────────────────
 const g=new T.BufferGeometry(),uv=[],col=[],idx=[],c=new T.Color(),pos=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  uv.push(i/(NX-1)*W*1.7,j/(NZ-1)*D*1.7);const e=i===0||j===0||i===NX-1||j===NZ-1,fold=(i%9===4||j%7===3)?.88:1
  c.setHex(0x55705c).multiplyScalar((e?.7:.93+.09*Math.sin(i*2.3)*Math.cos(j*1.9))*fold).toArray(col,col.length)
  if(i&&j){const a=id(i-1,j-1),b=id(i,j-1),d=id(i-1,j),f=id(i,j);(i+j)%2?idx.push(a,d,b,b,d,f):idx.push(a,d,f,a,f,b)}
 }
 g.setAttribute('position',pos);g.setAttribute('normal',new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
 const root=new T.Group();root.name='Storm sheet';scene.add(root)
 const sheet=new T.Mesh(g,mats.cloth);sheet.castShadow=sheet.receiveShadow=true;sheet.frustumCulled=false;sheet.name='storm sheet cloth';root.add(sheet)
 // Brass eyes round the hem and a loop of cord at every corner.
 const eyes=[];for(const [i,j] of [[0,0],[9,0],[17,0],[26,0],[0,10],[26,10],[0,20],[9,20],[17,20],[26,20]])eyes.push([i,j])
 const ring=new T.InstancedMesh(new T.TorusGeometry(.0135,.0034,6,18).rotateX(PI/2),mats.metal,eyes.length);ring.userData.trim=true;{const a=new Float32Array(ring.geometry.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=.62;a[i+1]=.42;a[i+2]=.16}ring.geometry.setAttribute('color',new T.BufferAttribute(a,3))}ring.frustumCulled=false;root.add(ring)
 const corner=[[0,0,-1,-1],[NX-1,0,1,-1],[0,NZ-1,-1,1],[NX-1,NZ-1,1,1]]
 const tail=(()=>{const k=kit();k.cord(0xcab389,[[0,.004,0],[.03,.007,.016],[.07,.003,.02],[.085,.003,-.002],[.06,.003,-.018],[.02,.007,-.008],[0,.004,0]],.0036,24,true);k.cord(0xcab389,[[.082,.003,0],[.13,.005,.02],[.18,.003,-.004]],.0033,10);return k.done('tie loop')})()
 const ties=corner.map(()=>{const m=tail.clone();root.add(m);return m})
 const m4=new T.Matrix4(),nn=V(),qq=new T.Quaternion(),one=V(1,1,1),at=V()
 function draw(){
  pos.needsUpdate=true;g.computeVertexNormals();const N=g.attributes.normal
  eyes.forEach(([i,j],k)=>{const ii=i===0?.35:i===NX-1?NX-1.35:i,jj=j===0?.35:j===NZ-1?NZ-1.35:j,a=id(Math.floor(ii),Math.floor(jj)),b=id(Math.ceil(ii),Math.ceil(jj)),f=.5;at.set(lerp(p[3*a],p[3*b],f),lerp(p[3*a+1],p[3*b+1],f)+.002,lerp(p[3*a+2],p[3*b+2],f));nn.fromBufferAttribute(N,a);if(nn.lengthSq()<.1)nn.copy(UP);ring.setMatrixAt(k,m4.compose(at,qq.setFromUnitVectors(UP,nn.normalize()),one))});ring.instanceMatrix.needsUpdate=true
  corner.forEach(([i,j,sx,sz],k)=>{const a=id(i,j),b=id(i-Math.sign(i||-1),j-Math.sign(j||-1)),m=ties[k];m.position.set(p[3*a],p[3*a+1]+.004,p[3*a+2]);const x=p[3*a]-p[3*b],z=p[3*a+2]-p[3*b+2];const y=Math.max(m.position.y,low[a]>-8?low[a]+.004:-9),d=clamp((p[3*a+1]-low[a])*5,0,1.25);m.position.y=y;m.rotation.set(0,Math.atan2(-z,x),-d,'YXZ')})
 }
 // ── Weight, wind and what is underneath ──────────────────────────────
 let still=0,walkIdx=0,awake=0,breeze={x:0,z:0,power:0},flap=0,wet=0
 const under=V(),down=V(0,-1,0)
 // A small relief map of whatever is below: turf, crates, stones, a table.
 // Edges are taken one square too wide, so no corner can poke through.
 const GX=56,GZ=46,GS=.06,H=new Float32Array(GX*GZ).fill(-9),mid={x:0,z:0};let crest=0
 function feel(count){
  crest=-9;for(let i=1;i<3*n;i+=6)if(p[i]>crest)crest=p[i]
  for(let k=0;k<count;k++){
   const c=walkIdx=(walkIdx+1)%(GX*GZ),x=mid.x+(c%GX-(GX-1)/2)*GS,z=mid.z+((c/GX|0)-(GZ-1)/2)*GS
   under.set(x,crest+.45,z);const h=hands.cast(under,down,4,{skip:t});let y=h?h.point.y:ground(x,z)
   // A stone that lies on the cloth is above it, and holds it down.
   if(h?.thing?.kind==='loose'&&h.thing.on===t){const b=hands.cast(under.setY(h.point.y-.001),down,3,{skip:h.thing});y=Math.min(y,b&&b.thing!==t&&b.thing!==h.thing?b.point.y:ground(x,z))}
   H[c]=y+.013
  }
 }
 const hull=new T.Box3()
 function outline(x,z){
  mid.x=x;mid.z=z;for(let c=0;c<GX*GZ;c++)H[c]=ground(x+(c%GX-(GX-1)/2)*GS,z+((c/GX|0)-(GZ-1)/2)*GS)+.013
  for(const o of hands.things){
   if(!o.shown||o===t||o===folded||o.held||Math.abs(o.root.position.y)>3)continue
   hull.setFromObject(o.root);if(hull.isEmpty()||hull.min.x>x+1.7||hull.max.x<x-1.7||hull.min.z>z+1.4||hull.max.z<z-1.4||hull.max.x-hull.min.x>1.6||hull.max.z-hull.min.z>1.6)continue
   const a=v=>Math.round((v-x)/GS+(GX-1)/2),b=v=>Math.round((v-z)/GS+(GZ-1)/2)
   for(let j=Math.max(0,b(hull.min.z));j<=Math.min(GZ-1,b(hull.max.z));j++)for(let i=Math.max(0,a(hull.min.x));i<=Math.min(GX-1,a(hull.max.x));i++)H[j*GX+i]=Math.max(H[j*GX+i],hull.max.y+.013)
  }
 }
 function aim(){centre();if(Math.abs(t.centre.x-mid.x)+Math.abs(t.centre.z-mid.z)>.3){mid.x=t.centre.x;mid.z=t.centre.z;feel(GX*GZ)}}
 const lowAt=(x,z)=>{
  const u=(x-mid.x)/GS+(GX-1)/2,v=(z-mid.z)/GS+(GZ-1)/2,a=u|0,b=v|0;if(!(u>0&&v>0&&a<GX-1&&b<GZ-1))return ground(x,z)+.013
  const k=a+b*GX,h00=H[k],h10=H[k+1],h01=H[k+GX],h11=H[k+GX+1],top=Math.max(h00,h10,h01,h11)
  // Gentle ground is followed smoothly, a real edge is not.
  if(top-Math.min(h00,h10,h01,h11)>.07)return top
  const f=u-a,g=v-b;return (h00*(1-f)+h10*f)*(1-g)+(h01*(1-f)+h11*f)*g+.003
 }
 function weigh(){
  grip.fill(0)
  for(const o of hands.physics.loose){
   if(!o.shown||o.held||o===folded||o.mass<.35)continue
   const a=o.root.position;if(Math.abs(a.x-t.centre.x)>1.9||Math.abs(a.z-t.centre.z)>1.9)continue
   const r=Math.min(.3,o.size*.5+.03);let on=false
   for(let i=0;i<n;i++){const X=p[3*i]-a.x,Z=p[3*i+2]-a.z;if(X*X+Z*Z<r*r&&a.y+o.box.min.y>p[3*i+1]-.09&&a.y<p[3*i+1]+.4){grip[i]=Math.max(grip[i],clamp(o.mass/2.2,.2,1));on=true}}
   if(on)o.on=t;else if(o.on===t)o.on=null
  }
 }
 function step(h,now){
  const w=breeze,hold=t.hold
  for(let i=0;i<n;i++){
   const a=3*i,x=p[a],y=p[a+1],z=p[a+2],vx=(x-q[a])*.986,vy=(y-q[a+1])*.986,vz=(z-q[a+2])*.986
   q[a]=x;q[a+1]=y;q[a+2]=z
   const N=g.attributes.normal.array,dot=N[a]*w.x+N[a+2]*w.z,edge=(i%NX===0||i%NX===NX-1||i<NX||i>=n-NX)?1.5:.42
   const gust=w.power*w.power*(6.4+4.4*Math.sin(now*5.3+x*3.1+z*2.2))*edge,free=1-grip[i]
   p[a]=x+vx+(dot*N[a]*5+w.x*.5)*h*h*free;p[a+1]=y+vy+(-9.81+gust*(.5+Math.abs(dot)))*h*h;p[a+2]=z+vz+(dot*N[a+2]*5+w.z*.5)*h*h*free
  }
  for(let it=0;it<6;it++){
   for(let k=0;k<M;k++){const a=3*A[k],b=3*B[k],X=p[b]-p[a],Y=p[b+1]-p[a+1],Z=p[b+2]-p[a+2],l=Math.sqrt(X*X+Y*Y+Z*Z)||1e-6,f=(l-R0[k])/l*.5*(l>R0[k]?1:K[k]);const wa=grip[a/3]>.6?.12:1,wb=grip[b/3]>.6?.12:1;p[a]+=X*f*wa;p[a+1]+=Y*f*wa;p[a+2]+=Z*f*wa;p[b]-=X*f*wb;p[b+1]-=Y*f*wb;p[b+2]-=Z*f*wb}
   if(hold){const a=3*hold.i;p[a]=hold.x;p[a+1]=hold.y;p[a+2]=hold.z}
   for(let i=0;i<n;i++){
    const a=3*i;let l=lowAt(p[a],p[a+2])
    if(p[a+1]<l){
     // Swinging against the side of a box stops there. It never climbs in.
     if(l-p[a+1]>.05){const m=lowAt(q[a],q[a+2]);if(m<=q[a+1]+.02){p[a]=q[a];p[a+2]=q[a+2];l=m}}
     if(p[a+1]<l){p[a+1]=l;const f=grip[i]?.02:it?.7:.3;p[a]=q[a]+(p[a]-q[a])*f;p[a+2]=q[a+2]+(p[a+2]-q[a+2])*f}
    }
    low[i]=l
   }
  }
  // Between two threads the cloth must clear the edge of the box as well.
  for(let k=0;k<M;k++){
   if(K[k]<.3)continue
   const a=3*A[k],b=3*B[k],d=lowAt((p[a]+p[b])*.5,(p[a+2]+p[b+2])*.5)-(p[a+1]+p[b+1])*.5
   if(d>.002){p[a+1]+=d;p[b+1]+=d;q[a+1]+=d;q[b+1]+=d}
  }
 }
 // ── The two shapes it takes ──────────────────────────────────────────
 const t=hands.add({kind:'cloth',id:'storm sheet',root,material:'cloth',size:2,cursor:'open',reach:3.2,shape:R=>[R.ColliderDesc.ball(.01).setTranslation(0,-40,0)],when:()=>there()&&t.open===1})
 t.open=1;t.centre=V();let rest=null,turn0=0
 const homes=[[()=>!!s.farm&&s.farm.camp>=2&&s.farm.cargo<2,[1.13,null,8.92],0]]
 const there=()=>!s.farm||s.farm.camp>=2
 function lay(x,z,yaw,height=.75){
  const e=Math.cos(yaw),f=Math.sin(yaw);let y=-9;for(let j=0;j<NZ;j+=2)for(let i=0;i<NX;i+=2){const X=(i/(NX-1)-.5)*W,Z=(j/(NZ-1)-.5)*D,wx=x+X*e+Z*f,wz=z-X*f+Z*e;under.set(wx,2.4,wz);const h=hands.cast(under,down,4,{skip:t});y=Math.max(y,h?h.point.y:ground(wx,wz))}
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=3*id(i,j),X=(i/(NX-1)-.5)*W,Z=(j/(NZ-1)-.5)*D;p[a]=q[a]=x+X*e+Z*f;p[a+2]=q[a+2]=z-X*f+Z*e;p[a+1]=q[a+1]=y+height+.05*Math.sin(i*1.1)*Math.cos(j*.9)}
  low.fill(-9);grip.fill(0);mid.x=99;t.centre.set(x,y,z);turn0=yaw;awake=5
 }
 function centre(){let x=0,z=0,y=0;for(let i=0;i<n;i++){x+=p[3*i];y+=p[3*i+1];z+=p[3*i+2]}t.centre.set(x/n,y/n,z/n);root.userData.y=y/n}
 // The cloth bears what is laid on it. What it was thrown over must not feel
 // it at all: caught between the sheet and the turf, a board would be pushed
 // through the ground.
 const ON=256
 function sort(){
  for(const o of hands.physics.awake){
   if(o.held||o===folded||!o.colliders?.length||Math.abs(o.root.position.x-t.centre.x)>2.2||Math.abs(o.root.position.z-t.centre.z)>2.2)continue
   const a=o.root.position;let y=-9,near=.05;for(let i=0;i<n;i++){const X=p[3*i]-a.x,Z=p[3*i+2]-a.z,d=X*X+Z*Z;if(d<near){near=d;y=p[3*i+1]}}
   const g=o.colliders[0].collisionGroups(),on=!!(g>>>16&ON),e=o.root.matrixWorld.elements,b=o.box,h=Math.abs(e[1])*(b.max.x-b.min.x)+Math.abs(e[5])*(b.max.y-b.min.y)+Math.abs(e[9])*(b.max.z-b.min.z),mid=a.y+e[1]*(b.max.x+b.min.x)/2+e[5]*(b.max.y+b.min.y)/2+e[9]*(b.max.z+b.min.z)/2
   const over=y>-8&&(on?mid+h/2>y+.005:mid-h/2>y-.012);if(over!==on)for(const c of o.colliders)c.setCollisionGroups(over?g|ON<<16:g&~(ON<<16))
  }
 }
 let mesh=null
 function solidify(){
  const ph=hands.physics;if(!t.body||t.open!==1)return
  centre();for(const o of t.colliders){ph.owners.delete(o.handle);ph.world.removeCollider(o,false)}
  t.body.setTranslation({x:0,y:0,z:0},false)
  const d=ph.R.ColliderDesc.trimesh(new Float32Array(p),new Uint32Array(idx)).setFriction(.95).setCollisionGroups((4<<16)|(ON|16)),o=ph.world.createCollider(d,t.body);ph.owners.set(o.handle,t);t.colliders=[o];ph.touch();mesh=o
 }
 const clear=()=>{for(const o of t.colliders||[])o.setEnabled(false);hands.physics?.touch()}
 // Folded: eight layers with soft rounded folds and the cord round it.
 const k=kit(),fw=.42,fd=.31
 for(let i=0;i<7;i++){const y=.008+i*.0128,gg=new T.BoxGeometry(fw-.012*(i%2),.0145,fd-.01*((i+1)%2),16,2,12),pp=gg.attributes.position;for(let v=0;v<pp.count;v++){const x=pp.getX(v),z=pp.getZ(v),e=Math.max(Math.abs(x)/fw*2,Math.abs(z)/fd*2);pp.setY(v,pp.getY(v)*(1.08-.35*e**8)+.004*Math.sin(x*13+i)*Math.cos(z*11-i)+.002*i*Math.cos(x*5));pp.setX(v,x*(1+.012*Math.sin(z*17+i*2)));pp.setZ(v,z*(1+.014*Math.sin(x*15+i*3)))}gg.computeVertexNormals();k.add('cloth',q=>new T.Color(0x55705c).multiplyScalar(Math.abs(q.x)>fw*.485||Math.abs(q.z)>fd*.485?.72:.94+.06*Math.sin(q.x*21+i)),gg,[0,y,0])}
 for(const [x,z] of [[-.16,.12],[.15,.125]])k.ring('metal',0x9a6a2c,.0125,.0032,[x,.0995,z],[PI/2,0,0],18)
 for(const e of [-1,1])k.cord(0xcab389,[[e*.09,.0,-fd/2-.004],[e*.09,.05,-fd/2-.011],[e*.09,.099,-fd/2+.01],[e*.088,.1035,0],[e*.09,.099,fd/2-.01],[e*.09,.05,fd/2+.011],[e*.09,.0,fd/2+.004]],.0042,30)
 k.cord(0xcab389,[[-.09,.104,.02],[-.03,.106,.03],[.02,.108,.018],[.09,.104,.03]],.004,14);for(const e of [-1,1])k.cord(0xcab389,[[0,.109,.022],[e*.03,.116,.045],[e*.05,.112,.066],[e*.028,.107,.052],[0,.109,.026]],.0038,16)
 const board=[-10.75,.2,3.98]
 const folded=goods('folded sheet',k.done('Folded storm sheet'),{material:'cloth',mass:1.9,shape:'box',hold:[.14,-.33,-.56],sign:'fold'},[[()=>there(),[board[0],.695,board[2]],.12]],{seat:.55})
 const fw0=folded.when;folded.when=st=>t.open===0&&fw0(st)
 // Which of the two is out is remembered with the sheet.
 t.keep=()=>[t.open,Math.round(t.centre.x*100)/100,Math.round(t.centre.z*100)/100,Math.round(turn0*100)/100]
 t.restore=v=>{rest=v||null;t.open=v?v[0]:s.farm&&s.farm.cargo<2?1:0;t.fresh=true;t.rough=false;t.pause=.35}
 function swap(){const a=t.open===1&&there();t.shown=a;root.visible=a;t.body?.setEnabled(a);const b=t.open===0&&fw0(s);folded.shown=b;folded.root.visible=b;if(!b&&folded.body){folded.body.setEnabled(false);hands.physics.awake.delete(folded)}hands.shadow()}
 const swish=(v,at)=>{const m=hands.near(at),a=hands.pan(at);for(let i=0;i<4;i++)breath(rand(420,900)*(1+i*.2),.2*v*m,.14,i*.075,.7,a);sound('linen',.7*v*m,{pan:a});heard('sheet')}
 t.sign='fold'
 t.act=()=>{
  // Shaken out, dust and leaves, and folded in the arms.
  swish(1,t.centre);world.emit('leaf',{at:t.centre,n:4,dir:UP,speed:.9,spread:1,box:V(.7,.1,.5)});world.emit(wet>.3?'drop':'dust',{at:t.centre,n:14,dir:UP,speed:.7,spread:1,box:V(.8,.1,.6)})
  for(const o of hands.physics.loose)if(o.on===t){o.on=null;o.body.wakeUp();hands.physics.awake.add(o)}
  t.open=0;clear();swap();folded.homeAt=folded.homes[0];const r=folded.root;r.position.copy(t.centre).y+=.25;r.updateMatrixWorld(true)
  if(folded.body){folded.body.setTranslation(r.position,true);folded.body.setEnabled(true);if(!hands.held)hands.take(folded);else hands.physics.awake.add(folded)}
  hands.store(t);hands.store(folded)
 }
 folded.use=hit=>{
  const a=hit&&hit.distance<2.75?hit.point:hands.camera.position.clone().addScaledVector(hands.camera.getWorldDirection(V()).setY(0).normalize(),1.3)
  hands.release(folded);t.open=1;t.fresh=false;lay(a.x,a.z,hands.walk.data.yaw,.5);const f=hands.camera.getWorldDirection(V()).setY(0).normalize()
  for(let i=0;i<n;i++){q[3*i]-=f.x*.012;q[3*i+2]-=f.z*.012}
  swap();swish(1.2,a);hands.store(t);if(s.things)delete s.things['folded sheet']
 }
 folded.sign=(h,hit)=>'open';folded.act=()=>{hands.take(folded);folded.use({point:folded.root.position.clone(),distance:1})}
 const ray=V(),eye=V(),ndc=new T.Vector2()
 const nearest=a=>{let b=1e9,i0=0;for(let i=0;i<n;i++){const d=(p[3*i]-a.x)**2+(p[3*i+1]-a.y)**2+(p[3*i+2]-a.z)**2;if(d<b){b=d;i0=i}}return i0}
 t.grabbed=hit=>{t.pick=nearest(hit.point)}
 // A fold of it is taken from above between thumb and fingers.
 t.knob=a=>{
  const i=3*nearest(a),up=hands.camera.position.clone().sub(a).normalize().multiplyScalar(.7).add(UP).normalize(),x=V().crossVectors(up,hands.camera.getWorldDirection(V())).normalize(),turn=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,up,V().crossVectors(x,up)))
  return {at:[0,0,0],axis:[1,0,0],out:[0,1,0],r:.008,as:'pinch',soft:true,cloud:rod(.008,.1),now(at,q){at.set(p[i],p[i+1],p[i+2]);q.copy(turn)}}
 }
 t.dragged=(x,y,gr)=>{if(!t.hold){t.hold={i:t.pick,x:p[3*t.pick],y:p[3*t.pick+1],z:p[3*t.pick+2]};swish(.4,V(t.hold.x,t.hold.y,t.hold.z))}t.far2=gr.far}
 // A tap sends a ripple across it.
 t.tap=hit=>{if(!hit)return true;for(let i=0;i<n;i++){const d=Math.hypot(p[3*i]-hit.point.x,p[3*i+2]-hit.point.z);if(d<.4)q[3*i+1]-=.022*(1-d/.4)}awake=2.5;swish(.35,hit.point);return true}
 let watch=0,was=0
 t.tick=(dt,now)=>{
  if(!hands.physics)return
  const eyeAt=hands.camera.position
  if(t.fresh){
   // Wait for solid ground under it before letting go.
   const h=homes.find(h=>h[0]()),[x,z,yaw]=rest?[rest[1],rest[2],rest[3]]:h?[h[1][0],h[1][2],h[2]]:[board[0],board[2],0]
   if([-1.3,0,1.3].some(a=>[-1.1,0,1.1].some(b=>!hands.physics.ready(x+a,z+b)))){
    // From up the trail there is no solid ground to feel yet. The outlines
    // of what stands there will do until someone comes near.
    if(!t.rough){if((t.pause=(t.pause??.35)-dt)>0){root.visible=false;return}t.rough=true;lay(x,z,yaw,.05);outline(x,z);for(let i=0;i<150;i++){step(1/75,now);if(i%10===0)g.computeVertexNormals()}for(let i=0;i<3*n;i++)q[i]=p[i];draw();centre();root.visible=true;hands.shadow()}
    return
   }
   const known=t.rough;t.rough=t.fresh=false;root.visible=true;t.pause=.35;let near=known
   if(known){mid.x=99;aim();let off=0;for(let i=0;i<n;i++)if(Math.abs(Math.max(0,lowAt(p[3*i],p[3*i+2])-p[3*i+1]))>.07)off++;near=off<9}
   if(!near)lay(x,z,yaw,.05);awake=5;aim();breeze={x:0,z:0,power:0}
   for(let i=0;i<(near?40:170);i++){step(1/75,now);if(i%10===0)g.computeVertexNormals()}
   for(let i=0;i<3*n;i++)q[i]=p[i];draw();solidify();centre();awake=1
  }
  const far=t.centre.distanceToSquared(eyeAt);if(far>260)return
  if((watch-=dt)<0){watch=.25;breeze=world.wind(t.centre);wet=clamp(wet+(world.sky().rain&&world.exposed(t.centre.clone().setY(t.centre.y+.3),t)?.02:-.004),0,1);weigh()
   if(world.sky().rain&&Math.random()<.6&&far<50){const i=Math.random()*n|0;under.set(p[3*i],p[3*i+1],p[3*i+2]);world.emit('drop',{at:under,n:1,dir:UP,speed:.5,spread:.7,floor:p[3*i+1],size:.6});breath(rand(700,1500),.05*hands.near(t.centre),.03,0,1.2,hands.pan(t.centre))}}
  if(t.hold){
   if(hands.grip?.thing!==t){t.hold=null;awake=3;swish(.3,t.centre)}
   else{const {pointer:o,camera:cam}=hands;cam.getWorldPosition(eye);ndc.set(o.x/innerWidth*2-1,1-o.y/innerHeight*2);ray.set(ndc.x,ndc.y,.5).unproject(cam).sub(eye).normalize();const f=t.hold.f=lerp(t.hold.f||Math.min(2.5,t.far2||1.5),Math.min(1.25,t.far2||1.5),1-Math.exp(-dt*5)),e=1-Math.exp(-dt*12);t.hold.x=lerp(t.hold.x,eye.x+ray.x*f,e);t.hold.y=lerp(t.hold.y,Math.max(low[t.hold.i],eye.y+ray.y*f),e);t.hold.z=lerp(t.hold.z,eye.z+ray.z*f,e);awake=3}
  }
  if(far<60)sort()
  if(hands.physics.movers.size&&far<30)awake=Math.max(awake,.6)
  awake-=dt;if(awake<0&&breeze.power<.3)return
  aim();feel(awake>0?96:32)
  const m=dt>.02?2:1;for(let i=0;i<m;i++)step(Math.min(.016,dt/m),now)
  let e=0;for(let i=0;i<n;i+=5)e+=Math.abs(p[3*i+1]-q[3*i+1])
  draw();e*=5/n/Math.max(dt/m,.004)
  if(e>.02)hands.shadow()
  // Canvas slaps when an edge comes down hard.
  if(e>.09&&(flap-=dt)<0&&far<120){flap=rand(.12,.4);const v=clamp(e*1.6,.1,.7),nr=hands.near(t.centre),a=hands.pan(t.centre);breath(rand(260,520),.24*v*nr,.09,0,.8,a);breath(rand(1300,2400),.07*v*nr,.06,.01,.9,a);heard('flap')}
  if((still+=dt)>(awake>0?.5:1.4)&&!t.hold){still=0;solidify();if(awake<=0)hands.physics.touch()}
  if(was!==awake>0){was=awake>0;if(!was){centre();hands.store(t)}}
 }
 // Lift an edge to lever up a lid: the lids move the cloth above them too.
 t.report=()=>({open:t.open,y:Math.round(t.centre.y*100)/100,corner:corner.map(([i,j])=>Math.round((p[3*id(i,j)+1]-Math.max(-1,low[id(i,j)]))*100)/100),load:grip.filter(Boolean).length})
 t.stir=()=>awake=3
 t.work=o=>!(o.pos&&t.open===1&&Math.hypot(o.pos.x-t.centre.x,o.pos.z-t.centre.z)<1.9)
 const fh=folded.homes;field.watch(first=>{
  // The delivery is unpacked and the sheet is folded away on the timber.
  if(first)return;const near=Math.hypot(t.centre.x-1.2,t.centre.z-8.9)<1.3
  if(s.farm&&s.farm.camp>=2&&s.farm.cargo<2&&!s.things?.['storm sheet']&&t.open===0&&!s.things?.['folded sheet']){t.open=1;rest=null;t.fresh=true;t.rough=false;t.pause=.35;swap()}
  if((!s.farm||s.farm.cargo>=2)&&t.open===1&&(near||t.fresh)&&s.farm){t.open=0;t.fresh=false;clear();if(s.things)delete s.things['folded sheet'];const [,at,y]=fh[0];folded.root.position.set(...at);folded.root.rotation.set(0,y,0);hands.unsnowed(folded);folded.body?.setTranslation(folded.root.position,false);swap();hands.store(t)}
 })
 t.restore(s.things?.['storm sheet']?.[1]);return {sheet:t,folded}
}
