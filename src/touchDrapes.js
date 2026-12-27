import * as T from 'three'
import {windows,onWall} from './leafwork.js'
import {knock,scrape} from './knock.js'
import {tone,breath} from './sound.js'
import {rod as pole,pressed} from './pinch.js'

// Linen on rings in one cabin, striped blinds on rollers in the other. The
// cloth is drawn from its state: how far it is pulled, how hard the wind
// leans on it, and what stands behind it.
const {sin,cos,PI,exp,abs,max,min,random}=Math,{clamp,lerp,smoothstep}=T.MathUtils,TAU=2*PI
const V=(...a)=>new T.Vector3(...a)
const linear=(hex,k=1)=>{const c=new T.Color(hex);return [c.r*k,c.g*k,c.b*k]}

// Cloth against the light. The weave shader of the cabin does the rest.
function backlit(C,source){
 const m=source.clone(),base=source.onBeforeCompile;m.defines={...source.defines};m.side=T.DoubleSide;m.name='Drawn cloth '+C.id
 m.customProgramCacheKey=()=>'drawn cloth '+base.toString().length
 m.onBeforeCompile=(sh,r)=>{
  base.call(source,sh,r);Object.assign(sh.uniforms,m.shine)
  sh.vertexShader='attribute float sky;varying float vSky;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSky=sky;')
  sh.fragmentShader='uniform vec3 behind;varying float vSky;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*behind*vSky;')
   // A candle on the sill stands a hand away. The cloth glows by it, it does not
   // turn into a lamp.
   .replace('directLight.color*=casaReach(','directLight.color/=1.+.62*max(directLight.color.r,directLight.color.g);directLight.color*=casaReach(')
 }
 m.shine={behind:{value:new T.Color()}}
 return m
}
export function drapes(C,kit){
 const {hands,world,game,state:s}=kit,{scene}=game
 const ticking=C.cabin.getObjectByName(C.id+'/ticking').material,mat=backlit(C,ticking)
 const cloths=[]
 const hang=(w,geo,name,pivot)=>{
  const root=new T.Group(),mesh=new T.Mesh(geo,mat);root.name=name
  root.position.copy(C.world(pivot));root.quaternion.setFromRotationMatrix(C.cabin.matrixWorld)
  mesh.matrixAutoUpdate=false;mesh.matrix.makeTranslation(-pivot[0],-pivot[1],-pivot[2]);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
  root.add(mesh);scene.add(root);root.updateMatrixWorld(true);return root
 }
 // The way a wall looks, for a hand that has to find something on it.
 const facing=(w,q)=>C.cabin.getWorldQuaternion(q).multiply(turnY.setFromAxisAngle(UP,w.turn))
 for(const w of C.win)C.A?pair(w):blind(w)

 // ── Curtains on rings ────────────────────────────────────────────────
 function pair(w){
  w.cloth={}
  w.cover=()=>(w.cloth[-1].t.value+w.cloth[1].t.value)/2
  for(const k of [-1,1])w.cloth[k]=curtain(w,k)
 }
 function curtain(w,k){
  // Rows stand close where a woven stripe begins, so its edge stays sharp.
  const T0=[0,.035,.08,.13,.19,.25,.31,.37,.43,.49,.54,.58,.62,.66,.71,.76,.81,.848,.851,.878,.881,.906,.909,.936,.939,.972,1]
  const N=42,M=T0.length-1,R=9,B=26,reach=w.w/2+.125,top=w.sill+w.h-.118,len=w.h-.262,rod=w.sill+w.h-.072,zRod=-.552,HOLD=-.625
  const count=(N+1)*(M+1),ringV=8*4*R+B*3,geo=new T.BufferGeometry()
  const pos=new Float32Array(3*(count+ringV)),uv=[],col=[],index=[],sky=new Float32Array(count+ringV)
  const flax=linear(0xffeac4),madder=linear(0x973427),gold=linear(0xe5b465),iron=linear(0x4a443f)
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   const u=i/N,t=T0[j];uv.push(u*1.9,t*2.7)
   const c=t>.85&&t<.88||t>.908&&t<.938?madder:flax,q=(.95+.05*sin(21*u+t*3+k))*(t>.975?.86:1)
   col.push(c[0]*q,c[1]*q,c[2]*q)
   if(i<N&&j<M){const a=j*(N+1)+i,b=a+1,d=a+N+1,e=d+1;index.push(...(k<0?[a,d,b,b,d,e]:[a,b,d,b,e,d]))}
  }
  // A ring is a thin band. It leans with the pull of the cloth.
  for(let r=0;r<R;r++)for(let i=0;i<8;i++){
   for(let j=0;j<4;j++){uv.push(.1,.1);col.push(...iron)}
   const a=count+(r*8+i)*4,b=count+(r*8+(i+1)%8)*4
   for(let j=0;j<4;j++){const e=(j+1)%4;index.push(a+j,b+j,b+e,a+j,b+e,a+e)}
  }
  // The tie, a band of the same red weave.
  const tie=count+8*4*R
  for(let i=0;i<B;i++){
   for(let j=0;j<3;j++){uv.push(i*.06,j*.03);const e=j===1?1.08:.9;col.push(madder[0]*e,madder[1]*e,madder[2]*e)}
   const a=tie+i*3,b=tie+(i+1)%B*3
   for(let j=0;j<2;j++)index.push(...(k<0?[a+j,a+j+1,b+j,b+j,a+j+1,b+j+1]:[a+j,b+j,a+j+1,b+j,b+j+1,a+j+1]))
  }
  const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',P);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(pos.length),3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('sky',new T.BufferAttribute(sky,1).setUsage(T.DynamicDrawUsage));geo.setIndex(index)
  const pivot=onWall(w,k*reach*.55,top-len*.5,zRod),id='curtain '+C.id+' '+w.key+' '+(k<0?'left':'right')
  const q={w,k,lag:0,lagV:0,belly:0,bellyV:0,drift:0,seed:w.slot*2.3+k,far:0,live:3,geo,on:pressed(),v:.5}
  // Wall frame to cabin frame, without a matrix per point.
  const cs=cos(w.turn),sn=sin(w.turn),[ox,oy,oz]=w.at
  const sash=()=>w.sash[k].value
  // A leaf that stands past the rod sweeps the cloth to the side.
  const room=()=>{const a=sash();return a<.62?9:reach-(w.w-.25)/2+.3/Math.tan(a)-.035}
  const most=()=>clamp((room()-.38)/(reach-.384),0,1)
  q.swept=()=>{const m=most();if(t.value>m+.002){t.value=m;t.v=0;t.goal=null;t.changed(m,true);hands.store(t)}}
  // How far row v reaches from the wall when it is pulled to x.
  const span=(v,x,tied)=>{const down=v-.62,gather=down<0?lerp(.45,.15,smoothstep(v,.02,.62)**1.35):lerp(.15,.235,1-exp(-down*8.5));return min(room(),lerp(lerp(.38,gather,tied),reach-.004,x))}
  // Where a hand holds the bunch it has made of the leading edge.
  const bunch=()=>k*(reach-span(q.v,t.value,1-smoothstep(t.value,.02,.2))-q.lag*q.v*q.v*k+.012)
  const place=(i,x,y,z)=>{pos[3*i]=x*cs+z*sn+ox;pos[3*i+1]=y+oy;pos[3*i+2]=z*cs-x*sn+oz}
  q.draw=()=>{
   const x=t.value,tied=1-smoothstep(x,.02,.2),a=sash(),half=(w.w-.25)/2,clear=room(),leafTop=w.sill+w.h-.16,bunchX=bunch()
   for(let j=0;j<=M;j++){
    // Gathered to the wall by its tie. Below that it hangs from the tie.
    const v=T0[j],hem=v*v,down=v-.62,pinch=exp(-((down/(down>0?.13:.085))**2))*tied
    const width=span(v,x,tied),fist=q.on.k*exp(-(((v-q.v)*len/.085)**2))
    const full=clamp(1-width/reach,0,1),fold=min(.0095+.025*full,width*.062)*(1-.4*pinch)*(.45+.55*smoothstep(v,0,.1))
    const y=top-len*v
    for(let i=0;i<=N;i++){
     const u=i/N,ph=TAU*(6.5*u)+k+v*.9*sin(q.seed),f=sin(ph)+.2*sin(2*ph+v*2)+.35*sin(ph*.31+q.seed)
     let X=reach-u*width-q.lag*hem*(.4+.6*u)*k,z=zRod-.004-fold*f-.012*sin(v*PI*2)*tied
     // The wind fills the lower half, most where nothing holds it.
     const slack=(.25+.75*u)*(1-.985*tied*exp(-((down/.17)**2)))*sin(min(1,v*1.12)*PI*.62)
     z-=q.belly*slack*(1+.16*sin(ph*.5+world.now*3.1+v*4))
     const flap=q.drift*hem*sin(world.now*5.2+u*3+q.seed)
     z-=flap;X+=flap*.35
     z=min(z,X<half-.02&&y<leafTop&&q.belly<0?.02:-.512+.006*f)
     if(fist>.02&&u>.7){
      // A fist gathers the edge and draws it a little into the room.
      const g=fist*smoothstep(u,.7,.84),a=(1-u)*42,r=.0125-.022*(1-u)
      X=lerp(X,k*bunchX+r*cos(a),g);z=lerp(z,HOLD+r*sin(a),g)
     }
     place(j*(N+1)+i,k*X,y-.012*v*f*tied+(.004*sin(ph)*(1-v)),z)
     sky[j*(N+1)+i]=X<half?(1-.55*smoothstep(X,half-.12,half))*w.day:.12*(.3+.7*w.day)
    }
   }
   for(let r=0;r<R;r++){
    const u=(r+.5)/R,X=reach-u*min(clear,lerp(lerp(.38,.45,tied),reach-.004,x)),lean=clamp(q.lagV*.5+.12*sin(r*2.7),-.5,.5)
    for(let i=0;i<8;i++){const g=i*TAU/8,cy=rod-.007+.0165*cos(g),cz=zRod+.0165*sin(g)
     for(let j=0;j<4;j++){const e=j===0||j===3?-.0022:.0022,o=j<2?-.0011:.0011;place(count+(r*8+i)*4+j,k*(X+e+lean*(rod-cy)),cy+o*cos(g),cz+o*sin(g))}}
   }
   // The tie goes round the gather. Let go, it hangs on its peg by the frame.
   const hold=smoothstep(tied,.35,.8),yT=top-len*.62,zT=zRod-.004-.012*tied,sag=q.lagV*.02
   for(let i=0;i<B;i++){
    const g=i*TAU/B,X=reach-.075,rx=lerp(.012,.088,hold),rz=lerp(.03,.036,hold),up=lerp(-.085*(1-cos(g)),.016*cos(g),hold)
    for(let j=0;j<3;j++){
     const edge=(j-1)*.0125,fat=j===1?.0022:0
     place(tie+i*3+j,k*(lerp(reach+.004,X,hold)+(rx+fat)*(hold>.5?cos(g):sin(g*2)*.4+edge*1.3)+sag*(1-hold)),yT+up+(hold>.5?edge:0),zT+(rz+fat)*(hold>.5?sin(g):.35*sin(g)))
    }
   }
   P.needsUpdate=true;geo.attributes.sky.needsUpdate=true;geo.computeVertexNormals()
  }
  let t,last=0,clicked=0
  const root=hang(w,geo,'Linen curtain '+C.id,pivot),along=V(-k*cs,0,k*sn),mid=C.world(onWall(w,k*.4,top-.4,zRod))
  t=q.t=hands.axis(id,{root,min:0,max:1,start:0,mass:.55,friction:3.2,bounce:0,drag2:3,material:'cloth',size:.7,when:C.built,reach:2.6,cursor:'fist',creak:null,big:true,
   pose(){},drag:()=>along.clone().transformDirection(C.cabin.matrixWorld).multiplyScalar(reach),
   knob(p){
    q.v=clamp((top-C.cabin.worldToLocal(tmp.copy(p)).y+oy)/len,.16,.9)
    // It stands out into the room, so a hand comes from wherever you are.
    const e=tmp.copy(hands.camera.position).sub(C.world(onWall(w,bunch(),top-len*q.v,HOLD))).setY(0).normalize().applyQuaternion(facing(w,turned).invert())
    return {at:[0,0,0],axis:[0,1,0],out:[e.x,.1,min(e.z,-.3)],front:[0,0,-1],r:.0145,as:'bar',cloud:pole2(),now(a,b){q.on.touch();a.copy(C.world(onWall(w,bunch(),top-len*q.v,HOLD)));facing(w,b)}}
   },
   shape:R=>[R.ColliderDesc.cuboid(...boxOf(w,.22,len*.5,.035)).setTranslation(0,0,0)],
   sounds:{start:()=>scrape('cloth',.6,.6,hands.pan(mid),hands.near(mid)),stop:null},
   changed(x,quiet,speed=0){
    t??=this
    if(!quiet&&w.sash?.[k]&&x>most()&&x>last){x=t.value=max(last,most());t.v=0;t.goal=null}
    const d=x-last;last=x;C.dirty=true;q.live=2.2
    if(quiet)return
    q.lagV+=d*1.9
    clicked+=abs(d);if(clicked>.062){clicked=0
     const p=hands.pan(mid),n=hands.near(mid),v=clamp(abs(speed)*.2,.04,.22)
     tone(2100+900*random(),.05*v*n,.06,0,2000,p,.001);tone(3300+700*random(),.03*v*n,.04,.012*random(),3100,p,.001);breath(780,.09*v*n,.12,0,.8,p)}
    solid()
   },
   tick(dt){
    if(!t.shown)return
    const c=q.root??=root,far=mid.distanceToSquared(hands.camera.position)
    if(far>150)return
    // Air through the open half of the window, or a slammed door.
    const wd=world.wind(w.centre),into=-(wd.x*w.sun.x+wd.z*w.sun.z),open=w.open*w.day,a=open*(into*.62+.16*wd.power*sin(world.now*1.9+q.seed))
    const kick=w.kick||0;if(kick)w.kick=max(0,kick-dt*1.6)
    // Suction draws it out through the frame, a gust fills it into the room.
    const goal=clamp(a,-.13,.42)+kick*.12*sin(world.now*9)
    q.bellyV+=((goal-q.belly)*26-q.bellyV*3.4)*dt;q.belly+=q.bellyV*dt
    q.drift+=((open*wd.power*.045)-q.drift)*min(1,dt*2)
    q.lagV+=(-q.lag*42-q.lagV*4.2)*dt;q.lag=clamp(q.lag+q.lagV*dt,-.16,.16)
    const stir=abs(q.belly)+abs(q.bellyV)+abs(q.lagV)+abs(q.lag)*2+q.drift*4
    if(stir>.006)q.live=max(q.live,.25)
    const held=q.on.step(dt)||q.on.k
    if(held)q.live=max(q.live,.1)
    if(q.live<=0)return
    q.live-=dt
    if((q.skip=(q.skip||0)+1)%(far>30?4:2)&&!held)return
    q.draw()
   },
   // Brush it with the hand and it swings.
   grabbed(){q.lagV+=.25*(random()-.5)}
  })
  function solid(){
   const c=t.colliders?.[0];if(!c)return
   const width=lerp(.38,reach,t.value),b=boxOf(w,width/2,len*.5,.035);c.setHalfExtents({x:b[0],y:b[1],z:b[2]})
   const at=onWall(w,k*(reach-width/2),top-len*.5,zRod-.02-max(0,q.belly)*.3)
   c.setTranslationWrtParent({x:at[0]-pivot[0],y:at[1]-pivot[1],z:at[2]-pivot[2]});hands.physics.touch()
  }
  const settle=()=>{if(!q.fit&&t.colliders?.length){q.fit=true;solid()}}
  world.rules.push(()=>{if(!q.fit)settle()})
  t.pose(0);q.draw();q.wake=()=>{q.live=max(q.live,.6)}
  cloths.push(q);return q
 }

 // ── Roller blinds ────────────────────────────────────────────────────
 function blind(w){
  // Rows are counted from the hem, so the woven stripes keep their edges.
  const H=[0,.03,.031,.07,.071,.10,.101,.16,.23,.31,.42,.421,.44,.441,.455,.456,.463,.464,.56,.68,.82,.98,1.14,1.3]
  const N=20,M=H.length-1,half=w.w/2+.055,top=w.sill+w.h-.07,z0=-.562,len=w.h-.25
  const cols=N+1,flat=cols*(M+1),SR=14,rolls=SR*2+2,lathV=24,cordV=5*2*12+48,total=flat+SR*2*2+lathV*2+cordV
  const pos=[],uv=[],col=[],index=[],sky=[]
  const flax=linear(0xf7d99d),green=linear(0x346963),wood=linear(0xcead7b),ash=linear(0xe9ad6a),twine=linear(0xd0b37c)
  const vert=(c,s0=0,u=.1,v=.1)=>{pos.push(0,0,0);uv.push(u,v);col.push(...c);sky.push(s0);return pos.length/3-1}
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++)vert(flax,1)
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*cols+i;index.push(a,a+cols,a+1,a+1,a+cols,a+cols+1)}
  // The roll, its ends, a lath in the hem and the cord with its toggle.
  const roll=[0,1].map(()=>Array.from({length:SR},()=>vert(flax))),ends=[0,1].map(()=>vert(wood))
  for(let i=0;i<SR;i++){const j=(i+1)%SR;index.push(roll[0][i],roll[0][j],roll[1][j],roll[0][i],roll[1][j],roll[1][i]);index.push(ends[0],roll[0][j],roll[0][i],ends[1],roll[1][i],roll[1][j])}
  const tube=(rows,c,n)=>{const g=Array.from({length:rows},()=>Array.from({length:n},()=>vert(c)));for(let r=0;r<rows-1;r++)for(let i=0;i<n;i++){const j=(i+1)%n;index.push(g[r][i],g[r+1][i],g[r+1][j],g[r][i],g[r+1][j],g[r][j])}for(let i=1;i<n-1;i++){index.push(g[0][0],g[0][i],g[0][i+1],g[rows-1][0],g[rows-1][i+1],g[rows-1][i])}return g}
  const lath=tube(2,ash,8),cord=tube(9,twine,5),bob=tube(6,ash,9)
  const geo=new T.BufferGeometry(),P=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),U=new T.Float32BufferAttribute(uv,2),K=new T.Float32BufferAttribute(col,3),S=new T.Float32BufferAttribute(sky,1)
  geo.setAttribute('position',P);geo.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(pos.length),3));geo.setAttribute('uv',U);geo.setAttribute('color',K);geo.setAttribute('sky',S);geo.setIndex(index)
  const pivot=onWall(w,0,top,z0),id='blind '+C.id+' '+w.key,cs=cos(w.turn),sn=sin(w.turn),[ox,oy,oz]=w.at
  const put=(i,x,y,z)=>P.setXYZ(i,x*cs+z*sn+ox,y+oy,z*cs-x*sn+oz)
  const q={w,sway:0,swayV:0,puff:0,puffV:0,live:3,sx:0,sv:0}
  // The striped edge is woven in at the hem, so stripes travel with the cloth.
  const stripe=d=>d<.0305||d>.0705&&d<.1005||d>.4205&&d<.4405||d>.4555&&d<.4635?green:flax
  q.draw=()=>{
   const x=t.value,d=x*len,R=.019+.017*Math.sqrt(1-x*.94),zf=z0+R*.96,pushed=max(w.sash[-1].value,w.sash[1].value)
   for(let j=0;j<=M;j++){
    const up=min(H[M-j],d),v=1-up/d,y=top-d+up,c=stripe(up)
    for(let i=0;i<=N;i++){
     const u=i/N,X=(u-.5)*2*(half-.012)
     const puff=q.puff*sin(PI*min(1,v*1.02))*(1-(2*u-1)**4*.6)+q.sway*v
     put(j*cols+i,X,y+.002*sin(u*21)*v,min(zf,-.514)-puff-.0025*sin(u*17+v*5)*v)
     K.setXYZ(j*cols+i,...c);U.setXY(j*cols+i,u*2.2,(1-v)*d*2.1);S.setX(j*cols+i,abs(X)<(w.w-.25)/2?w.day:.1)
    }
   }
   const spin=-d/max(.02,R)
   for(let e=0;e<2;e++){const X=(e*2-1)*half;put(ends[e],X,top,z0);for(let i=0;i<SR;i++){const a=spin+i*TAU/SR,r=R*(1+.05*(i===0));put(roll[e][i],X,top+r*sin(a),z0+r*cos(a));const c=stripe(d+.02+i*.012+(e?0:0));K.setXYZ(roll[e][i],...c)}}
   const yl=top-d,zl=min(zf,-.514)-q.sway
   for(let e=0;e<2;e++)for(let i=0;i<8;i++){const a=i*TAU/8;put(lath[e][i],(e*2-1)*(half-.004),yl-.012+.0135*sin(a),zl+.008*cos(a))}
   // Down goes the blind, up goes the cord, until it is caught on its cleat.
   const cx=w.w/2+.105,drop=lerp(.78,.36,x)
   const at=v=>[cx+sin(q.sx)*drop*v,top-drop*v*cos(q.sx),z0+.012-.01*v]
   for(let r=0;r<9;r++){const p=at(r/8);for(let i=0;i<5;i++){const a=i*TAU/5;put(cord[r][i],p[0]+.0022*cos(a),p[1],p[2]+.0022*sin(a))}}
   const shape=[.003,.0095,.012,.0125,.0085,.003];for(let r=0;r<6;r++){const p=at(1+r*.055/5/drop);for(let i=0;i<9;i++){const a=i*TAU/9;put(bob[r][i],p[0]+shape[r]*cos(a),p[1]+.004,p[2]+shape[r]*sin(a))}}
   for(const a of [P,K,U,S])a.needsUpdate=true
   geo.computeVertexNormals()
  }
  let t,last=.13,tick=0
  const root=hang(w,geo,'Roller blind '+C.id,pivot),mid=C.world(onWall(w,0,top-.2,z0))
  w.cover=()=>smoothstep(t.value,.02,1);w.drop=()=>t.value
  t=hands.axis(id,{root,min:.05,max:1,start:.13,stops:[.13,.52,1],mass:.8,friction:9,bounce:0,drag2:2.4,material:'cloth',size:.8,when:C.built,reach:2.6,cursor:'fist',creak:null,big:true,
   // By the cord it goes the other way: that is pulled down to raise it.
   pose(){},drag:(_,p)=>V(0,byCord(p)?.42:-len,0),
   knob(p){
    const a=onSill(p),X=clamp(a.x,-half+.09,half-.09),cord=byCord(p)
    return {at:[0,0,0],axis:cord?[0,1,0]:[1,0,0],out:[0,-.6,-.8],front:[0,0,-1],r:cord?.0125:.0115,as:cord?'pinch':'bar',cloud:cord?knob2():pole(.0115,.24),now(m,n){
     const x=t.value,drop=lerp(.78,.36,x),R=.019+.017*Math.sqrt(1-x*.94)
     m.copy(C.world(cord?onWall(w,w.w/2+.105+sin(q.sx)*drop,top-(drop+.026)*cos(q.sx),z0+.002):onWall(w,X,top-x*len-.012,min(z0+R*.96,-.514)-q.sway)));facing(w,n);q.on=1}}
   },
   shape:R=>[R.ColliderDesc.cuboid(...boxOf(w,half,.09,.035)),R.ColliderDesc.cuboid(...boxOf(w,.035,.42,.03)).setTranslation(...rel(onWall(w,w.w/2+.105,top-.42,z0)))],
   sounds:{start:()=>scrape('cloth',.4,.5,hands.pan(mid),hands.near(mid)),stop:(vol,p)=>knock('wood','wood',vol*.5,.3,p,hands.near(mid))},
   changed(x,quiet,speed=0){
    t??=this
    // It cannot come down through a sash that stands open.
    const top0=max(w.sash?.[-1].value??0,w.sash?.[1].value??0)
    if(!quiet&&top0>.74&&x>.24&&x>last){t.value=x=max(last,.24);t.v=0;t.goal=null}
    const d=x-last;last=x;C.dirty=true;q.live=1.6
    if(quiet){fit();return}
    q.swayV+=d*.6;q.sv+=d*3.4
    // Pawl over the ratchet. The spring hums when it runs up.
    if((tick+=abs(d))>.034){tick=0;const p=hands.pan(mid),n=hands.near(mid);knock('iron','wood',.07+.05*min(1,abs(speed)),.05,p,n);if(d<0&&abs(speed)>.7)breath(1250,.03*n,.05,0,1.6,p)}
    fit()
   },
   tick(dt){
    if(!t.shown)return
    const far=mid.distanceToSquared(hands.camera.position);if(far>150)return
    const wd=world.wind(w.centre),into=-(wd.x*w.sun.x+wd.z*w.sun.z),open=w.open*w.day
    const kick=w.kick||0;if(kick)w.kick=max(0,kick-dt*1.6)
    const goal=open*clamp(into*.3,-.02,.2)*(.4+t.value)+kick*.06*sin(world.now*11)
    q.puffV+=((goal-q.puff)*60-q.puffV*4)*dt;q.puff=clamp(q.puff+q.puffV*dt,-.03,.24)
    q.swayV+=(-q.sway*30-q.swayV*2.2+open*into*1.2*t.value)*dt;q.sway=clamp(q.sway+q.swayV*dt,-.012,.2)
    if(q.sway<=-.012&&q.swayV<-.12){q.swayV*=-.4;knock('wood','stone',.12,.25,hands.pan(mid),hands.near(mid))}
    q.sv+=(-9.81/.5*sin(q.sx)-.7*q.sv+open*wd.power*.8*sin(world.now*2.1))*dt;q.sx=clamp(q.sx+q.sv*dt,-.5,.5)
    if(abs(q.puffV)+abs(q.swayV)+abs(q.sv)*.4+abs(q.sx)*.4>.006)q.live=max(q.live,.25)
    if(q.live<=0&&!q.on)return
    q.live-=dt;if((q.skip=(q.skip||0)+1)%2&&!q.on)return
    q.on=0
    q.draw()
   },
   grabbed(){q.sv+=.5*(random()-.5)}
  })
  function rel(a){return a.map((n,i)=>n-pivot[i])}
  function onSill(p){C.cabin.worldToLocal(tmp.copy(p));const x=tmp.x-ox,z=tmp.z-oz;return tmp.set(x*cs-z*sn,tmp.y-oy,x*sn+z*cs)}
  function byCord(p){return !!p&&onSill(p).x>w.w/2+.065}
  function fit(){
   const c=t.colliders?.[0];if(!c)return
   const d=t.value*len,b=boxOf(w,half,d/2+.05,.03);c.setHalfExtents({x:b[0],y:b[1],z:b[2]});c.setTranslationWrtParent({x:0,y:-d/2,z:0});hands.physics.touch()
  }
  world.rules.push(()=>{if(!q.fit&&t.colliders?.length){q.fit=true;fit()}})
  q.t=t;q.draw();q.wake=()=>{q.live=max(q.live,.6)};cloths.push(q)
 }

 // Drawn cloth takes the colour of the day behind it.
 let poll=0
 world.rules.push(dt=>{
  if((poll-=dt)>0)return;poll=.35
  const u=C.light.u,day=world.sky().night?0:.34+.4*u.casaSunTint.value.g
  mat.shine.behind.value.setRGB(day*1.02,day*.93,day*.74)
  for(const q of cloths){const k=q.w.sash[-1].value+q.w.sash[1].value*1.7+q.w.day*5;if(k!==q.seen){q.seen=k;q.swept?.();q.wake()}}
 })
}
const tmp=V(),turnY=new T.Quaternion(),turned=new T.Quaternion(),UP=V(0,1,0)
// The same rod stands along y.
let stem=null;const pole2=()=>{if(stem)return stem;stem=pole(.0145,.2);for(let i=0;i<stem.length;i+=3){const x=stem[i];stem[i]=stem[i+1];stem[i+1]=x}return stem}
let ball=null;const knob2=()=>{if(ball)return ball;const p=[];for(let i=0;i<=14;i++){const y=-.026+i*.052/14,r=.0125*Math.sqrt(max(0,1-(y/.0275)**2));for(let k=0;k<20;k++)p.push(r*cos(k*TAU/20),y,r*sin(k*TAU/20))}return ball=new Float32Array(p)}
const boxOf=(w,x,y,z)=>w.turn&&w.turn<3?[z,y,x]:[x,y,z]
