import * as T from 'three'

// Plants of the larch wood, the hay meadow and the old walls between 1400 and
// 1800 metres, modelled leaf by leaf in metres. A bed collects the surfaces of
// any number of them, so that a whole colony is one draw.
const {sin,cos,PI,abs,max,min,pow,hypot,sqrt,floor}=Math,TAU=PI*2
export const chanceOf=seed=>{let n=seed*7919+4177;return (a=0,b=1)=>{n=Math.imul(n^n>>>15,0x2c1b3c6d)+0x6d2b79f5|0;return a+(b-a)*((n^n>>>13)>>>0)/4294967296}}
const shades=new Map(),hue=h=>{let c=shades.get(h);if(!c)shades.set(h,c=new T.Color(h).toArray());return c}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const wave=(t,k=.7)=>pow(max(0,sin(PI*t)),k)

export function bed(){
 const p=[],c=[],idx=[],uv=[]
 // Where the next plant stands: a foot, its axes and its size.
 let O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],S=1
 const put=(x,y,z,h,f=1)=>{x*=S;y*=S;z*=S;p.push(O[0]+X[0]*x+Y[0]*y+Z[0]*z,O[1]+X[1]*x+Y[1]*y+Z[1]*z,O[2]+X[2]*x+Y[2]*y+Z[2]*z);const k=typeof h==='number'?hue(h):h;c.push(k[0]*f,k[1]*f,k[2]*f);return p.length/3-1}
 const b={p,c,idx,uv,put,
  at(o=[0,0,0],up=[0,1,0],turn=0,size=1){O=o;Y=unit(up);const u=unit(abs(Y[2])>.9?cross(Y,[1,0,0]):cross(Y,[0,0,1])),v=cross(Y,u);X=add([u[0]*cos(turn),u[1]*cos(turn),u[2]*cos(turn)],v,sin(turn));Z=cross(X,Y);S=size;return b},
  tri(i,j,k){idx.push(i,j,k)},
  // A round stalk through any points, tapering.
  stalk(list,r0,r1,h,n=5){
   const first=p.length/3,m=list.length-1
   list.forEach((q,i)=>{
    const d=unit(add(list[min(m,i+1)],list[max(0,i-1)],-1)),u=unit(cross(d,abs(d[1])>.95?[1,0,0]:[0,1,0])),v=cross(d,u),r=r0+(r1-r0)*i/m
    for(let k=0;k<n;k++){const a=TAU*k/n;put(q[0]+(u[0]*cos(a)+v[0]*sin(a))*r,q[1]+(u[1]*cos(a)+v[1]*sin(a))*r,q[2]+(u[2]*cos(a)+v[2]*sin(a))*r,h,.8+.25*i/m+.1*cos(a))}
    if(i)for(let k=0;k<n;k++){const e=first+i*n+k,g=first+i*n+(k+1)%n;idx.push(e-n,g-n,e,g-n,g,e)}
   })
  },
  bead([x,y,z],r,h,paint,n=6,m=4){
   const first=p.length/3
   for(let j=0;j<=m;j++)for(let k=0;k<n;k++){const v=-cos(PI*j/m),s=sin(PI*j/m),a=TAU*(k+.5*(j%2))/n;put(x+cos(a)*s*r,y+v*h,z+sin(a)*s*r,paint,.86+.2*v)
    if(j){const e=first+j*n+k,g=first+j*n+(k+1)%n;if(j>1)idx.push(e-n,e,g-n);if(j<m)idx.push(g-n,e,g)}}
  },
  // One leaf from its foot outwards. It starts at an elevation, bends over
  // along its length and is folded along the midrib. Ribs run lengthwise.
  leaf({at=[0,0,0],yaw=0,rise=.8,bend=.9,roll=0,L=.1,W=.03,fold=.25,rows=5,cols=2,ribs=0,shape=t=>wave(t,.75),color=0x5d7a33,tip=null,shade=null,cup=0,curl=1.3}){
   // A row without width is a tip: one triangle there, not two.
   const first=p.length/3;let q=[...at],sharp=false
   const col=hue(color),end=tip==null?col:hue(tip),ca=cos(yaw),sa=sin(yaw)
   for(let j=0;j<=rows;j++){
    const t=j/rows,e=rise-bend*pow(t,curl)
    if(j){const s=L/rows;q=[q[0]+ca*cos(e)*s,q[1]+sin(e)*s,q[2]+sa*cos(e)*s]}
    const tw=roll*(.4+.6*t),nx=-ca*sin(e),ny=cos(e),nz=-sa*sin(e),sx=-sa,sz=ca
    const Sx=sx*cos(tw)+nx*sin(tw),Sy=ny*sin(tw),Sz=sz*cos(tw)+nz*sin(tw),Nx=nx*cos(tw)-sx*sin(tw),Ny=ny*cos(tw),Nz=nz*cos(tw)-sz*sin(tw)
    const w=W*shape(t),point=w*S<1e-5
    for(let k=0;k<=cols;k++){
     const v=k*2/cols-1,h=fold*abs(v)*w+cup*v*v*w+(ribs?ribs*w*(k%2?1:-1)*(1-.5*abs(v)):0),f=(shade?shade(t,v,k):.8+.3*t-.1*abs(v)+(v===0?.16:0))
     put(q[0]+Sx*v*w+Nx*h,q[1]+Sy*v*w+Ny*h,q[2]+Sz*v*w+Nz*h,[col[0]+(end[0]-col[0])*t*t,col[1]+(end[1]-col[1])*t*t,col[2]+(end[2]-col[2])*t*t],f)
     if(j&&k){const i=first+j*(cols+1)+k,o=i-cols-1;if(!point)idx.push(o-1,i-1,i);if(!sharp)idx.push(o-1,i,o)}
    }
    sharp=point
   }
   return q
  },
  geometry(){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
  },
  get triangles(){return idx.length/3}
 }
 return b
}

// ── Ferns of the wood ───────────────────────────────────────────────────
// Male fern: a shuttlecock of eight arched fronds, one metre high at size 1.
// Close by every feather has its lobes, further off it is a folded blade.
// Laid down by the frost it is a handful of loose brown fronds, each fallen its
// own way, with curled feathers, gaps and ends that go under the snow.
export function shuttlecock(seed,close,fallen=false){
 const r=chanceOf(seed),b=bed(),n=fallen?6:8+(seed%3===1?1:0)
 for(let i=0;i<n;i++){
  if(fallen){
   const yaw=TAU*(i*.618%1)+r(-.3,.3),L=r(.5,1),steps=close?14:8,path=[],dirs=[],hook=r(-.5,.5),up=r(.35,.75),hollow=r(.02,.05),lit=r(.75,1.15)
   let q=[cos(yaw)*.03,.05,sin(yaw)*.03]
   for(let j=0;j<=steps;j++){const t=j/steps,y=yaw+hook*t*t,e=t<.22?up*(1-t/.22):-.2*sin(PI*min(1,(t-.22)/.5))-(t>.72?.12*(t-.72)/.28:0),d=[cos(y)*cos(e),sin(e),sin(y)*cos(e)];path.push([q[0],q[1]+hollow*sin(t*7+i),q[2]]);dirs.push(y);q=add(q,d,L/steps)}
   b.stalk(path,.0062,.0012,0x9a7c58,3)
   const m=close?19:13
   for(let j=0;j<m;j++)for(const s of [-1,1]){
    if(r(0,1)<.16)continue
    const t=.16+.83*(j+(s>0?.4:0))/m,k=min(steps-1,floor(t*steps)),at=add(path[k],add(path[k+1],path[k],-1),t*steps-k),y=dirs[k]
    // A dry feather rolls up along its rib and points towards the tip.
    const l=(L*.17*pow(sin(PI*min(1,.2+.8*t)),.8)*(1.05-.35*t)+.012)*r(.6,1.1),w=l*.085+.003,out=unit(add([-sin(y)*s,r(-.35,.12),cos(y)*s],[cos(y),0,sin(y)],r(.45,1.1))),hues=[.95,.8,.62],f0=lit*r(.7,1.2)
    const P=(u,v,h)=>add(add(add(at,out,l*u),[-out[2],0,out[0]],v),[0,1,0],h)
    const a=b.put(...P(0,0,.002),hues,f0*.8),tip=b.put(...P(1,0,-l*.12),hues,f0*1.15),one=b.put(...P(.42,w,.35*w),hues,f0*1.1),two=b.put(...P(.42,-w,.35*w),hues,f0*.75),mid=b.put(...P(.5,0,-w*.5),hues,f0*.7)
    b.idx.push(a,one,mid,one,tip,mid,a,mid,two,mid,tip,two)
   }
   continue
  }
  const inner=i>=n-2,yaw=TAU*i/n*(inner?2.3:1)+r(-.24,.24),L=(inner?.82:1.12)*r(.88,1.1),rise=inner?1.45:r(1.16,1.36),bend=inner?r(.7,1.1):r(1.3,1.85),lit=r(.84,1.12),side=r(-.18,.18)
  const steps=close?16:8,path=[],dirs=[]
  let q=[cos(yaw)*.035,-.02,sin(yaw)*.035]
  for(let j=0;j<=steps;j++){const t=j/steps,e=rise-bend*pow(t,1.75),y=yaw+side*t*t*1.6;const d=[cos(y)*cos(e),sin(e),sin(y)*cos(e)];path.push(q);dirs.push([d,y,e]);q=add(q,d,L/steps)}
  b.stalk(path,.0075,.0014,0x8b7a48,close?4:3)
  const along=t=>{const f=min(.9999,t)*steps,k=floor(f),u=f-k;return [add(path[k],add(path[min(steps,k+1)],path[k],-1),u),dirs[k]]}
  const m=close?21:15
  for(let j=0;j<m;j++)for(const s of [-1,1]){
   const t=.13+.86*(j+(s>0?.3:0))/m,[at,[d,y,e]]=along(t),l=L*.2*pow(sin(PI*min(1,.16+.86*t)),.8)*(1.1-.35*t)+.012
   // A feather leaves the rib at right angles, leans to the tip and droops.
   const sideways=[-sin(y)*s,0,cos(y)*s],n0=[-cos(y)*sin(e),cos(e),-sin(y)*sin(e)],out=unit(add(add(sideways,d,.3),n0,.1)),down=[0,-1,0]
   const w=close?l*.12+.0035:l*.17+.006,hues=[.72,.92,.62],lobes=close?5:1,f0=lit*(.74+.34*t)*(s>0?1.04:.94)
   const P=(u,v,z=0)=>{const x=add(add(add(at,out,l*u),down,l*.2*u*u),d,v);return add(x,n0,z)}
   if(!close){const a=b.put(...P(0,0,.002),hues,f0),e1=b.put(...P(1,l*.08),hues,f0*1.08),up=b.put(...P(.36,w,-w*.28),hues,f0*1.05),dn=b.put(...P(.36,-w,-w*.28),hues,f0*.85);b.idx.push(a,up,e1,a,e1,dn);continue}
   let last=b.put(...P(0,0,.002),hues,f0*.82)
   for(let k=0;k<lobes;k++){
    const u0=k/lobes,u1=(k+1)/lobes,wide=w*pow(1-u0*.93,.62)*(k?1:.72),next=b.put(...P(u1,l*.06*u1*u1,.002),hues,f0*(.84+.2*u1))
    for(const v of [1,-1]){const m0=(u0+u1)/2,o=b.put(...P(m0+.6/lobes*.5,v*wide+l*.06*u1*u1,-wide*.3),hues,f0*(v>0?1.12:.9)),i0=b.put(...P(u0+.12/lobes,v*wide*.82,-wide*.22),hues,f0*(v>0?1.05:.84));if(v>0)b.idx.push(last,i0,o,last,o,next);else b.idx.push(last,o,i0,last,next,o)}
    last=next
   }
  }
 }
 return b.geometry()
}
// The ferns within a few steps of the walker. Further away they are cards on
// the shared sheet, which fade out where these begin. See landscape.js.
export function fernery(list,material){
 const root=new T.Group();root.name='Fern Canopy bed'
 const CLOSE=11,MOST=190,stood=[shuttlecock(4,true),shuttlecock(4,false)],fell=[shuttlecock(5,true,true),shuttlecock(5,false,true)],near=new T.InstancedMesh(stood[0],material,CLOSE),far=new T.InstancedMesh(stood[1],material,MOST)
 for(const m of [near,far]){m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.name='Fern Canopy';m.userData.soft=true;m.setColorAt(0,new T.Color());root.add(m)}
 const at=new T.Matrix4(),turn=new T.Quaternion(),size=new T.Vector3(),foot=new T.Vector3(),up=new T.Vector3(0,1,0),c=new T.Color(),dry=new T.Color(0x7a4f28),fresh=new T.Color(0x9cc146),got=[]
 let lx=1e9,lz=1e9,ls=-1
 // Spring: short and light green. Summer: full. Autumn: bronze. Winter: flat
 // and brown on the ground, most of it under the snow.
 return {root,tick(x,z,season,green,winter,snow){
  const key=Math.round(season*50)+Math.round(snow*20)*1000
  if(hypot(x-lx,z-lz)<.45&&key===ls)return
  lx=x;lz=z;ls=key;got.length=0
  // On the snow no painted fern stands in for them further off, so they are
  // laid out twice as far and get smaller towards the end.
  const lying=winter>.55,wide=lying?182:46
  for(const f of list){const d=(f[0]-x)**2+(f[2]-z)**2;if(d<wide){f[6]=d;got.push(f)}}
  got.sort((a,b)=>a[6]-b[6])
  let i=0,j=0
  const young=max(0,1-abs(season-1.75)/.55),shape=lying?fell:stood
  near.geometry=shape[0];far.geometry=shape[1]
  for(const f of got){
   const close=i<CLOSE&&f[6]<9.6;if(!close&&j>=MOST)break
   const h=f[3]*(1-.38*young)
   foot.set(f[0],f[1]-.02+(lying?.024+.062*snow:0),f[2]);turn.setFromAxisAngle(up,f[4]);lying?size.setScalar(f[3]*(.95+.2*sin(f[4]*7))*min(1,(13.5-sqrt(f[6]))/3)):size.set(f[3],h*(1-.8*winter),f[3]);at.compose(foot,turn,size)
   c.copy(f[5][0]).lerp(f[5][1],green).lerp(fresh,young*.45).lerp(dry,winter*.92)
   const m=close?near:far,k=close?i++:j++;m.setMatrixAt(k,at);m.setColorAt(k,c)
  }
  near.count=i;far.count=j
  for(const m of [near,far]){m.visible=m.count>0;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
 }}
}

// ── Yellow gentian ──────────────────────────────────────────────────────
// Gentiana lutea. Broad bluish leaves in opposite pairs, five to seven strong
// ribs that run from foot to tip, and in its later years a stout stem with
// whorls of yellow stars. season: 0 autumn, 1 winter, 2 spring, 3 summer.
// form: 0 a young rosette, 1 a grown rosette, 2 a plant in flower.
export function gentian(form,season,seed=form*7+3){
 const r=chanceOf(seed),b=bed(),tall=form===2,green=[0x9a8a3a,0,0x8fae4a,0x6f9250][season],rim=[0xc2963c,0,0xa9c25c,0x86a85c][season],stem=[0x8d6b38,0x6e5231,0x9bb055,0x84994d][season]
 const broad=t=>pow(max(0,sin(PI*pow(t,.8))),.62)*(1-.22*t)
 const pleat=(t,v,k)=>(.7+.3*t)*(k%2?1.12:.8)*(1-.14*abs(v))
 const blade=(at,yaw,L,W,rise,bend,o={})=>b.leaf({at,yaw,L,W,rise,bend,fold:.36,rows:season===2?7:8,cols:10,ribs:.05,shape:broad,color:green,tip:rim,shade:pleat,curl:1.5,...o})
 if(season!==1){
  const pairs=[3,4,3][form],H=[.2,.31,.29][form]
  for(let i=0;i<pairs;i++)for(const s of [0,PI]){
   const inner=i/pairs,L=H*(1.06-.42*inner)*r(.9,1.1),spring=season===2?.55:0,turned=floor(r(0,3)),own=season?{}:{color:[0x8f9242,0xa3843a,0x7a6236][turned],tip:[0xc4a144,0x8a5c30,0xa07c44][turned]}
   // Old leaves in autumn lie on the grass, the young ones in spring stand up in a cone.
   blade([0,.004+.012*i,0],i*(PI/2+.38)+s+r(-.13,.13),L*(1-.25*spring),L*r(.2,.25)*(1-spring*.45),(season===0?.42:.62)+.55*inner+spring*.62,(season===0?1.02:.95)-.32*inner-spring*.5,{roll:r(-.16,.16),fold:.36+spring*.7,...own})
  }
 }
 if(tall&&season!==2){
  const h=r(.74,.86),lean=r(-.03,.03),at=t=>[lean*t*t*2,h*t,lean*t*.8];b.stalk([0,.25,.5,.75,1].map(at),.0085,.0036,stem,7)
  const tiers=7
  for(let i=0;i<tiers;i++){
   const t=.24+.73*pow(i/(tiers-1),.9),o=at(t),turn=i*PI/2,flowering=i>1
   if(season!==1)for(const s of [0,PI])blade(o,turn+s,(.15-.105*i/(tiers-1))*r(.9,1.1),(.052-.036*i/(tiers-1)),season===0?.15:.72,season===0?1.3:.8,{rows:5,cols:6,cup:.32})
   if(!flowering)continue
   const n=season===3?7:6
   for(let k=0;k<n;k++){
    const a=turn+TAU*k/n+r(-.15,.15),d=.017,q=[o[0]+cos(a)*d,o[1]+.016+r(-.004,.006),o[2]+sin(a)*d]
    b.stalk([o,q],.0011,.0011,stem,3)
    if(season===3)for(let j=0;j<6;j++)b.leaf({at:q,yaw:a+(j-2.5)*1.02,L:r(.017,.022),W:.0031,rise:.95-.18*abs(j-2.5),bend:.5,rows:2,cols:1,fold:0,color:0xe9c62c,tip:0xf7dc4e,shape:t=>pow(max(0,sin(PI*pow(t,.6))),.7)})
    // Dry pods stay on the stalk until the thaw.
    else b.leaf({at:q,yaw:a,L:r(.021,.027),W:.0052,rise:1.2,bend:.12,rows:4,cols:4,fold:-.7,color:0x8c6a3a,tip:0x5f4527,shape:t=>pow(max(0,sin(PI*pow(t,.7))),.6)})
   }
  }
 }else if(season===1){
  // What the frost leaves: brown rags of leaf, flat on the ground.
  for(let i=0;i<4;i++)b.leaf({at:[0,.012,0],yaw:i*1.7+r(-.3,.3),L:r(.1,.17),W:.024,rise:.25,bend:.4,rows:4,cols:4,fold:-.4,ribs:.1,color:0x6b4b2a,tip:0x8a6a3c,shape:broad})
 }
 return b.geometry()
}

// Small groups of them: one or two in flower among younger rosettes.
export function gentians(spots,free,height,material){
 const root=new T.Group();root.name='Gentian Canopy bed'
 const r=chanceOf(88),groups=[],plants=[[],[],[]],taken=[]
 const roomy=(x,z,d)=>{for(let k=0;k<6;k++)if(!free(x+cos(k*1.05)*d,z+sin(k*1.05)*d))return false;return free(x,z)}
 for(const [x,z] of spots){
  if(groups.length>23)break
  if(groups.some(g=>hypot(g[0]-x,g[1]-z)<2.6))continue
  let n=0
  for(let k=0;k<26&&n<5;k++){
   const a=r(0,TAU),d=r(.34,1.15),X=x+cos(a)*d,Z=z+sin(a)*d,form=n===0||n===3?2:n===1?1:r()<.5?0:1,wide=form?.24:.16
   if(!roomy(X,Z,wide)||taken.some(q=>hypot(q[0]-X,q[1]-Z)<q[2]+wide*.8))continue
   taken.push([X,Z,wide]);plants[form].push([X,height(X,Z),Z,r(0,TAU),r(.8,1.16)]);n++
  }
  if(n)groups.push([x,z])
 }
 const shapes=new Map(),one=new T.BufferGeometry(),at=new T.Matrix4(),turn=new T.Quaternion(),size=new T.Vector3(),foot=new T.Vector3(),up=new T.Vector3(0,1,0)
 const meshes=plants.map((list,form)=>{
  const m=new T.InstancedMesh(one,material,max(1,list.length));m.count=list.length;m.name='Gentian Canopy';m.userData.soft=true;m.receiveShadow=true;m.castShadow=form===2;m.visible=list.length>0
  root.add(m);return m
 })
 const set=(stays=()=>true)=>meshes.forEach((m,form)=>{plants[form].forEach(([x,y,z,a,k],i)=>{foot.set(x,y-.008,z);turn.setFromAxisAngle(up,a);size.setScalar(stays(x,z)?k:0);m.setMatrixAt(i,at.compose(foot,turn,size))});m.instanceMatrix.needsUpdate=true})
 set()
 let now=-1
 return {root,plants,yield(room){set((x,z)=>room(x,z)>.6&&[0,1,2,3,4,5].every(k=>room(x+cos(k*1.05)*.13,z+sin(k*1.05)*.13)>.4))},season(k){
  if(k===now)return;now=k
  meshes.forEach((m,form)=>{const key=form*4+k;let g=shapes.get(key);if(!g)shapes.set(key,g=gentian(form,k));m.geometry=g;m.boundingSphere=null;m.visible=m.count>0&&g.index.count>0})
 }}
}

// ── What roots in an old wall ───────────────────────────────────────────
// Each takes a bed that is already placed, with up pointing out of the joint.
export const wall={
 // Houseleek. Thick pointed leaves in a tight spiral, red at the tips, and
 // small daughters on runners round the mother.
 houseleek(b,o,up,size,r){
  const heads=[[0,0,1]];for(let i=0;i<6;i++){const a=i*1.05+r(-.3,.3),d=r(1.35,2.1);heads.push([cos(a)*d,sin(a)*d,r(.42,.78)])}
  for(const [x,z,k] of heads){
   b.at(o,up,0,size);const R=.03*k,n=k>.8?34:22,cx=x*.03,cz=z*.03
   for(let i=0;i<n;i++){const t=i/n,a=i*2.39996,L=R*(1.05-.62*t),red=r()<.7
    b.leaf({at:[cx+cos(a)*R*.06,.002+.011*k*t,cz+sin(a)*R*.06],yaw:a,L,W:L*.3,rise:.16+1.22*pow(t,1.25),bend:-.42,rows:3,cols:2,fold:.5,cup:.1,color:t<.18?0x7d7a3c:0x7c9a4b,tip:red?0x8d3b2c:0x9fae55,shape:v=>[.62,1,.86,0][Math.round(v*3)]})}
  }
 },
 // Maidenhair spleenwort: black shining ribs, a row of round leaflets on each side.
 spleenwort(b,o,up,size,r){
  b.at(o,up,r(0,TAU),size)
  for(let i=0;i<11;i++){
   const yaw=i*2.4+r(-.3,.3),L=r(.075,.14),rise=r(.75,1.35),bend=r(.9,1.9);let q=[0,0,0];const steps=8,path=[q],e0=[]
   for(let j=1;j<=steps;j++){const e=rise-bend*pow(j/steps,1.4);q=add(q,[cos(yaw)*cos(e),sin(e),sin(yaw)*cos(e)],L/steps);path.push(q);e0.push(e)}
   b.stalk(path,.0008,.0004,0x2e211a,3)
   for(let j=0;j<13;j++)for(const s of [-1,1]){
    const t=.14+.85*j/13,f=t*steps,k=min(steps-1,floor(f)),at=add(path[k],add(path[k+1],path[k],-1),f-k)
    b.leaf({at,yaw:yaw+s*1.45,L:.0098*(1.06-.55*t),W:.0043*(1.05-.5*t),rise:.12,bend:.5,rows:2,cols:1,fold:.1,color:i%4===0?0x8f9340:0x55762f,shape:v=>[.5,1,.55][Math.round(v*2)]})
   }
  }
 },
 // White stonecrop: a mat of short stems beaded with fat little leaves.
 stonecrop(b,o,up,size,r){
  for(let i=0;i<26;i++){
   const a=i*2.39996,d=.0135*sqrt(i),h=r(.014,.03)*(1.15-d*6);b.at(o,up,0,size)
   const x=cos(a)*d,z=sin(a)*d,tilt=.5*d/.07,rust=r()<.38
   for(let j=0;j<6;j++){const t=j/5,u=j*2.4+i;b.bead([x+cos(a)*tilt*h*t+cos(u)*.0032*(1-.6*t),h*t+.002,z+sin(a)*tilt*h*t+sin(u)*.0032*(1-.6*t)],.0026*(1.1-.3*t),.0034,rust?(t>.5?0xb4603c:0x8d7a44):t>.6?0x9db45c:0x6f8d42,4,2)}
  }
 },
 // Creeping thyme. Thin woody runners follow the stone over its edge.
 thyme(b,o,up,size,r){
  b.at(o,up,0,size)
  for(let i=0;i<12;i++){
   const yaw=r(-.35,PI+.35),L=r(.06,.15);let q=[0,.004,0];const path=[q],n=7
   for(let j=1;j<=n;j++){const t=j/n,y=yaw+.4*sin(i*2+t*4);q=add(q,[cos(y)*L/n,(.35-1.15*t*t)*L/n,sin(y)*L/n]);path.push(q)}
   b.stalk(path,.0011,.0005,0x6d4a35,3)
   path.forEach((at,j)=>{if(!j)return;for(const s of [0,PI])b.leaf({at,yaw:yaw+1.57*(j%2)+s+.4,L:r(.0065,.0092),W:.0023,rise:.5,bend:.3,rows:2,cols:2,fold:.12,color:0x5d7340,tip:i%3?0x7f8f4c:0x8f5b46,shape:v=>[.35,1,.2][Math.round(v*2)]})})
   if(i%3===0)for(let k=0;k<9;k++){const a=k*2.4;b.bead(add(q,[cos(a)*.0044,.004+.0011*k,sin(a)*.0044]),.0017,.0024,k%3?0xa06a94:0x7e5068,4,2)}
  }
 },
 // Livelong saxifrage: grey-green rosettes with a white crust of lime along every edge.
 saxifrage(b,o,up,size,r){
  for(const [x,z,k] of [[0,0,1],[.034,.012,.8],[-.02,.03,.72],[.008,-.034,.84],[-.036,-.012,.66]]){
   b.at(o,up,0,size);const n=26
   for(let i=0;i<n;i++){const t=i/n,a=i*2.39996,L=.024*k*(1.05-.55*t)
    b.leaf({at:[x,.002+.007*t,z],yaw:a,L,W:L*.2,rise:.12+1.1*t,bend:-.3,rows:3,cols:4,fold:.18,color:0x71875a,tip:0x8fa06c,shape:v=>[.55,.8,1,.35][Math.round(v*3)],shade:(t,v)=>abs(v)>.9?1.9:.86+.2*t})}
  }
 },
 // Sheep's fescue: a cushion of hair-fine blades and a few leaning straws.
 fescue(b,o,up,size,r){
  b.at(o,up,0,size)
  for(let i=0;i<64;i++){const yaw=i*2.39996,L=r(.07,.165);b.leaf({at:[cos(yaw)*r(0,.012),0,sin(yaw)*r(0,.012)],yaw,L,W:.00115,rise:r(.62,1.5),bend:r(.5,1.7),rows:4,cols:2,fold:.5,color:i%4?0x7f8f55:0xb09a5b,tip:0xc0a766,shape:t=>1-.85*t*t})}
  for(let i=0;i<5;i++){const yaw=i*1.3+r(0,.6),L=r(.2,.29),q=b.leaf({at:[0,0,0],yaw,L,W:.0007,rise:r(1.2,1.5),bend:r(.35,.8),rows:6,cols:2,fold:.3,color:0xa3925a,shape:()=>1});for(let k=0;k<7;k++)b.leaf({at:add(q,[-cos(yaw)*.004*k,-.0065*k,-sin(yaw)*.004*k]),yaw:yaw+(k%2?1:-1)*.5,L:.0095,W:.0013,rise:1,bend:.3,rows:2,cols:2,color:0xb79e62,shape:v=>[.5,1,0][Math.round(v*2)]})}
 },
 // Shield-leaved sorrel, the one of the screes: blue-green spear heads on
 // thin stalks, and a loose spike of reddish seeds on every third plant.
 sorrel(b,o,up,size,r,seeded){
  b.at(o,up,r(0,TAU),size)
  for(let i=0;i<9;i++){
   const yaw=i*2.4+r(-.3,.3),L=r(.07,.15),lean=r(.35,1.05),q=[cos(yaw)*sin(lean)*L,cos(lean)*L,sin(yaw)*sin(lean)*L],rust=i%5===3
   b.stalk([[0,0,0],[q[0]*.38,q[1]*.62,q[2]*.38],q],.0021,.0014,rust?0xa05a40:0x8f9c58,3)
   b.leaf({at:q,yaw:yaw+r(-.4,.4),L:r(.034,.055),W:r(.012,.017),rise:r(.1,.8),bend:.7,rows:6,cols:4,fold:.24,color:rust?0xa8603a:0x6d8a5c,tip:rust?0xb98645:0x8da36b,shape:t=>[.95,.6,.78,.8,.6,.33,0][Math.round(t*6)]})
  }
  if(seeded){
   const yaw=r(0,TAU),L=r(.2,.31),tip=[cos(yaw)*L*.22,L,sin(yaw)*L*.22]
   b.stalk([[0,0,0],[tip[0]*.35,L*.5,tip[2]*.35],tip],.0022,.0012,0x9a5a3e,4)
   for(let k=0;k<26;k++){const t=.45+.55*k/26,a=k*2.4;b.leaf({at:[tip[0]*t*t,L*t,tip[2]*t*t],yaw:a,L:.0105,W:.0034,rise:.4-.9*(k%2),bend:.6,rows:2,cols:2,fold:.3,color:0xa14f35,tip:0xc58a5b,shape:v=>[.4,1,.5][Math.round(v*2)]})}
  }
 }
}

// Moss on the top of a stone. at(x,h,z) gives a point over it: h above the
// top, z outwards. Cushions of every size run into each other, thin out to
// nothing and hang down over the front and the back edge. The mat goes to a
// bed with stone texture, the fine shoots on it to one without.
export function moss(mat,shoots,at,w,front,back,r){
 const tone=floor(r(0,3)),pads=4+floor(r(0,3)),mid=r(-.2,.2)*w,line=r()<.7?front-r(.06,.13):r(back+.12,front-.12)
 mat.at();shoots.at()
 for(let i=0;i<pads;i++){
  const first=i<2,R=first?r(.09,.14):r(.035,.085),cx=max(-w*.42,min(w*.42,mid+(first?r(-.07,.07):r(-.5,.5)*w))),cz=max(back+.03,min(front-.01,line+(first?r(-.05,.05):r(-.16,.1)))),thick=(first?r(.016,.026):r(.012,.024)),f=[r(0,TAU),r(0,TAU),r(0,TAU)],sx=r(.85,1.35),sz=r(.75,1.1),n=first?22:14,rings=first?6:4
  const paint=[[0x78813f,0x8d9449],[0x69713a,0x7c8a42],[0x847d43,0x9b9250]][(tone+(i%4===3?1:0))%3]
  const point=(a,t)=>{
   const e=t*(1+(.13*sin(2*a+f[0])+.1*sin(5*a+f[1])+.07*sin(11*a+f[2]))*t);let x=cx+cos(a)*R*sx*e,z=cz+sin(a)*R*sz*e
   x=max(-w*.492,min(w*.492,x))
   const lump=.5+.26*sin(x*93+f[0])*cos(z*81+f[1])+.24*sin(x*41-z*57+f[2])
   const h=thick*pow(max(0,1-pow(t,2.4)),.6)*(.72+.5*lump)-.005*pow(t,8),over=z>front?z-front:z<back?back-z:0,s=z>front?1:-1
   // Past the edge the mat turns downwards and lies against the face.
   if(over){const lip=min(1,over/.02);return [at(x,h*(1-lip)-over*1.25*lip,(s>0?front:back)+s*(.002+h*lip+.3*min(over,.02))),lump,x,z]}
   return [at(x,h,z),lump,x,z]
  }
  // The stone texture has layers, so each cushion turns it another way.
  const base=mat.p.length/3,put=(a,t)=>{const [q,l,x,z]=point(a,t),k=mat.put(...q,t>.85?paint[0]:paint[1],(.62+.62*l)*(t>.95?.72:1));mat.uv.push((x*cos(f[2])-z*sin(f[2]))*1.15+f[0],(x*sin(f[2])+z*cos(f[2]))*1.15+f[1]);return k}
  put(0,0)
  for(let j=1;j<=rings;j++)for(let k=0;k<n;k++){
   put(TAU*(k+.5*(j%2))/n,pow(j/rings,.75))
   const e=base+1+(j-1)*n+k,g=base+1+(j-1)*n+(k+1)%n
   if(j===1)mat.tri(base,g,e);else mat.tri(e-n,g-n,e),mat.tri(g-n,g,e)
  }
  // Tiny shoots break up the surface and its outline.
  for(let j=0;j<(first?46:20);j++){
   const a=r(0,TAU),t=j%2?r(.72,1.02):sqrt(r(0,.7)),[q,l]=point(a,t),h=r(.004,.011),u=r(0,TAU),i0=shoots.p.length/3
   for(let k=0;k<3;k++)shoots.put(q[0]+cos(u+k*2.1)*.0028,q[1]-.003,q[2]+sin(u+k*2.1)*.0028,0x3a401e,.9)
   shoots.put(q[0]+cos(u)*.0025,q[1]+h,q[2]+sin(u)*.0025,[0x6a7236,0x5b6a30,0x776f38][tone],.85+.5*l)
   shoots.tri(i0,i0+3,i0+1);shoots.tri(i0+1,i0+3,i0+2);shoots.tri(i0+2,i0+3,i0)
  }
  // Now and then it carries its capsules on red hairs.
  if(first&&r()<.4)for(let j=0,a=r(0,TAU);j<8;j++){const [q]=point(a+r(-.5,.5),r(.1,.6)),lean=r(-.006,.006),tip=[q[0]+lean,q[1]+r(.016,.027),q[2]+lean];shoots.stalk([q,tip],.0006,.0005,0x8c452b,3);shoots.bead([tip[0]+.001,tip[1],tip[2]],.0015,.003,0x9a6a38,4,2)}
 }
}

// ── The box under the window ────────────────────────────────────────────
// Summer is planted in houses.js. These are the other three: heather and ivy
// in autumn, fir twigs with rose hips in winter, primroses and violas in
// spring. The soil lies at y 1.119, the front board at z 3.35.
export function windowBox(season,side,first){
 const r=chanceOf(400+season*17+side*3+(first?50:0)),b=bed(),X=2.38*side,soil=1.117
 const at=(k,n,j=.03)=>[X-.53+1.06*(k+.5)/n+r(-j,j),soil,r(3.19,3.318)]
 // Lobed ivy that hangs over the front board. It stays through the winter.
 const ivy=(n,color,tip)=>{
  for(let i=0;i<n;i++){
   const x=X+r(-.55,.55),L=r(.1,.24),lean=r(-.09,.09),path=[[x,soil,3.3],[x,soil+.045,3.36],[x+lean*.3,soil-.03,3.395],[x+lean*.7,soil-L*.6,3.385],[x+lean,soil-L,3.392]]
   b.at();b.stalk(path,.0026,.0012,0x5b5a34,4)
   for(let k=0;k<7;k++){const f=.3+k*.6,j=min(3,floor(f)),q=add(path[j],add(path[j+1],path[j],-1),f-j),s=k%2?1:-1,size=r(.026,.038)
    b.leaf({at:q,yaw:PI/2-s*r(.6,1.2),rise:r(-.2,.3),bend:r(.7,1.4),L:size*1.25,W:size*.62,rows:5,cols:4,fold:-.1,color,tip:r()<.4?tip:color,shape:t=>[.55,1,.62,.72,.36,.02][Math.round(t*5)],shade:(t,v)=>v===0?1.25:.82+.2*t})}
  }
 }
 if(season===0){
  for(let i=0;i<13;i++){
   const o=at(i,13),pink=i%4===1?[0xd9c6cc,0xeedfe0]:i%3?[0xa8567f,0xcf86a4]:[0x8e4a86,0xb77cae]
   for(let j=0;j<12;j++){
    const a=j*2.4+i,d=.05*sqrt(j/12),h=r(.15,.265)*(1-.35*j/12),lean=r(.02,.08),foot=[o[0]+cos(a)*d*.5,soil,o[2]+sin(a)*d*.35],tip=[foot[0]+cos(a)*lean,soil+h,min(3.42,foot[2]+sin(a)*lean*.8+.012)],on=t=>[foot[0]+(tip[0]-foot[0])*t*t,foot[1]+(tip[1]-foot[1])*t,foot[2]+(tip[2]-foot[2])*t*t]
    b.at();b.stalk([foot,on(.5),tip],.0016,.0007,0x5b4a35,3)
    for(let k=0;k<11;k++)b.leaf({at:on(.12+.4*k/11),yaw:k*2.4,rise:.9,bend:.2,L:.011,W:.0016,rows:1,cols:1,fold:0,color:0x5f7443,shape:t=>1-.7*t})
    for(let k=0;k<14;k++){const t=.48+.52*k/14;b.leaf({at:on(t),yaw:k*2.4+j,rise:.5-.9*(k%2),bend:.3,L:.0098*(1.25-.45*t),W:.0042*(1.2-.4*t),rows:2,cols:1,fold:.5,color:pink[0],tip:pink[1],shape:v=>[.5,1,.55][Math.round(v*2)]})}
   }
  }
  ivy(12,0x4c6a33,0x8d4a33)
 }else if(season===1){
  // Twigs of fir pushed into the soil, needles in flat rows on every shoot.
  const shoot=(o,yaw,rise,L,w)=>{
   const path=[],n=5;let q=o
   for(let j=0;j<=n;j++){path.push(q);const e=rise-.95*pow(j/n,1.3);q=add(q,[cos(yaw)*cos(e)*L/n,sin(e)*L/n,min(.42,sin(yaw))*cos(e)*L/n])}
   b.stalk(path,.0034*w,.0013*w,0x6d5236,4)
   const on=t=>{const f=min(.999,t)*n,k=floor(f);return add(path[k],add(path[k+1],path[k],-1),f-k)},m=floor(L*230)
   for(let k=0;k<m;k++){const t=.06+.94*k/m,s=k%2?1:-1;b.leaf({at:on(t),yaw:yaw+s*r(.7,1.2),rise:r(.05,.6),bend:.3,L:r(.019,.027)*(1.05-.35*t),W:.0021,rows:1,cols:1,fold:0,color:k%5?0x3d6442:0x55804c,tip:0x7da06a,shape:v=>1-.55*v})}
   return on
  }
  for(let i=0;i<17;i++){
   const front=i%3!==0,yaw=(front?PI/2:-PI/2)+r(-1.25,1.25),L=r(.17,.27)*(front?1:.8),rise=front?r(.45,1.05):r(1,1.4),on=(b.at(),shoot(at(i,17,.02),yaw,rise,L,1))
   for(const [t,s] of [[.3,1],[.38,-1],[.6,1],[.68,-1]])shoot(on(t),yaw+s*r(.65,.95),rise*.55,L*(.62-.4*t),.6)
  }
  for(let i=0;i<5;i++){const o=at(i,5,.06),tip=[o[0]+r(-.05,.05),soil+r(.17,.24),o[2]+.03];b.at();b.stalk([o,[o[0],soil+.1,o[2]],tip],.0019,.001,0x6b3f2b,4);for(let k=0;k<4;k++){const a=k*1.9+i,q=add(tip,[cos(a)*.021,-.012*k+.004,sin(a)*.014]);b.stalk([add(tip,[0,-.012*k-.01,0]),q],.0007,.0006,0x6b3f2b,3);b.bead(add(q,[0,.008,0]),.0068,.0095,0xb5301f,7,5)}}
  ivy(8,0x3d5a30,0x6b4a35)
 }else if(season===3){
  // Pelargoniums, on every balcony of the valley from June to the first frost.
  // Upright and red on one house, pale and hanging with the ivy on the other.
  for(let i=0;i<7;i++){
   const o=at(i,7,.02),tone=first?[[0xc9291c,0xe8503a],[0xd23a24,0xf0694a],[0xc22a2a,0xe35a50]][i%3]:[[0xe8a3b4,0xf7d3da],[0xf3ece4,0xfffaf4],[0xd9798f,0xefabb8]][i%3],tall=first?1:.86
   for(let j=0;j<3;j++){
    const a=j*2.1+i,top=[o[0]+cos(a)*r(.03,.06),soil+r(.09,.15)*tall,min(3.38,o[2]+sin(a)*.03+.022)]
    b.at();b.stalk([o,add(o,[cos(a)*.012,.05,.008]),top],.0052,.0036,0x6f8344,5)
    for(let k=0;k<6;k++){
     const y=k*2.4+j,c=cos(y),e=sin(y),from=[o[0]+(top[0]-o[0])*(.3+.12*k),soil+(top[1]-soil)*(.3+.12*k),o[2]+(top[2]-o[2])*(.3+.12*k)],reach=r(.03,.055),end=[from[0]+c*reach,from[1]+r(.018,.04),min(3.43,from[2]+e*reach*(e<0?.5:1))],size=r(.05,.072)
     b.stalk([from,add(from,[c*reach*.5,.02,e*reach*.4]),end],.0015,.0012,0x7f9a4c,3)
     // A round scalloped leaf with the dark ring that gives the plant its name.
     b.leaf({at:add(end,[-c*size*.3,.004,-e*size*.3]),yaw:y,rise:r(.1,.6),bend:r(.2,.7),L:size,W:size*.56,rows:6,cols:6,fold:.12,cup:.1,ribs:.05,color:0x4d7a35,tip:0x6f9b47,shape:t=>[.42,.84,1,1,.88,.62,.2][Math.round(t*6)],shade:(t,v)=>abs(hypot(1.7*(t-.3),v)-.55)<.17?.62:1.02+.1*t})
    }
    if((i+j)%4===3)continue
    // Twenty small flowers in a ball on one long stalk, buds hanging below.
    const hub=[top[0]+r(-.03,.03),top[1]+r(.075,.13)*tall,min(3.4,top[2]+r(.0,.03))]
    b.stalk([top,add(top,[0,.05,.004]),hub],.0019,.0016,0x86a052,4)
    for(let k=0;k<20;k++){
     const u=1-1.45*(k+.5)/20,w=sqrt(1-u*u),q=k*2.4,d=[cos(q)*w,u,sin(q)*w],f=add(hub,d,r(.026,.031));f[1]+=.006
     b.stalk([hub,f],.0005,.0005,0x8ea457,3)
     if(k>17){b.bead(add(f,[0,-.004,0]),.0024,.0052,tone[0],5,3);continue}
     b.at(f,[d[0],d[1]*.8+.25,d[2]+.25],k,1)
     for(let m=0;m<5;m++)b.leaf({yaw:TAU*m/5+(m<2?.08:0),rise:.35,bend:.3,L:.0135,W:.0062,rows:2,cols:1,fold:.1,color:tone[0],tip:tone[1],shape:v=>[.3,1,.72][Math.round(v*2)],shade:()=>r(.92,1.1)})
     b.at()
    }
   }
  }
  ivy(first?8:15,0x55803a,0x86a54c)
 }else{
  for(let i=0;i<9;i++){
   const o=at(i,9,.02),viola=i%3===2,petal=viola?(first?[0x6a4bb4,0xb39be6]:[0xf0d35a,0xf7e79a]):first?[0xf2d24a,0xfaeb9c]:[0xf0e6c0,0xfdf8e6]
   b.at()
   for(let k=0;k<(viola?13:9);k++){const a=k*2.4+i;b.leaf(viola?{at:[o[0]+cos(a)*.02,soil,o[2]+sin(a)*.014],yaw:a,rise:r(.7,1.2),bend:.8,L:r(.04,.062),W:.0125,rows:4,cols:2,fold:.2,color:0x4c7434,tip:0x76994a}:{at:[o[0],soil,o[2]],yaw:a,rise:r(.35,.95),bend:.9,L:r(.062,.098),W:.021,rows:6,cols:4,fold:.22,ribs:.07,color:0x68903f,tip:0x97b55c,shape:t=>.34+.66*pow(max(0,sin(PI*pow(t,1.35))),.8)-(t>.99?.3:0)})}
   for(let k=0;k<(viola?7:8);k++){
    const a=k*2.4+i*1.3,h=viola?r(.075,.115):r(.085,.13),q=[o[0]+cos(a)*r(.016,.05),soil+h,min(3.41,o[2]+sin(a)*r(.012,.04)+.018)]
    b.stalk([o,[(o[0]+q[0])/2,soil+h*.62,(o[2]+q[2])/2-.004],q],.0013,.001,0x86a052,4)
    // The face looks out to the light, over the front board.
    b.at(q,[cos(a)*.35,.62,.75],k,1)
    for(let j=0;j<5;j++)b.leaf({at:[0,0,0],yaw:TAU*j/5,rise:.28,bend:.12,L:viola?(j<2?.017:.0145):.0142,W:viola?.0088:.0074,rows:3,cols:2,fold:.05,color:viola&&j>1?petal[1]:petal[0],tip:petal[1],shape:v=>[.22,.75,1,.62][Math.round(v*3)],shade:()=>1.08})
    b.bead([0,.0015,0],.0024,.0016,viola?0xe8b62c:0xd9a127,6,3);b.at()
   }
  }
  ivy(9,0x5d8338,0x86a54c)
 }
 return b.geometry()
}
