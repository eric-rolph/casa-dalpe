import * as T from 'three'
import {buildHand,buildSleeve,elbowOf,poses,beads,digitFrame,BEADS} from './hand.js'
import {surface,appraise,solve,plans,around,principal,gap,tips,girth} from './clasp.js'
import {ways,pincher} from './pinch.js'
import {riding} from './carry.js'

// The hand that closes round whatever is being held. It comes in from below
// the view, meets the thing, goes with it, and leaves again when it is let
// go. A left hand joins for anything wide or heavy.
const {clamp,lerp,smoothstep:ease}=T.MathUtils,V=(...a)=>new T.Vector3(...a)
const {abs,min,max,exp,hypot}=Math,UP=V(0,1,0),ONE=V(1,1,1)
const flips=[new T.Matrix4(),new T.Matrix4().makeScale(-1,1,1)]
// Below the frame, fingers loosely forward.
const REST={p:V(.33,-.66,-.30),q:new T.Quaternion().setFromEuler(new T.Euler(-.2,1.75,.35,'YXZ')),a:Float32Array.from([...poses.rest,.62])}

export function grasp({game,hands,walk}){
 const {scene,camera,renderer}=game,gl=renderer.getContext()
 const ride=riding({game,walk})
 // Things in the hand are drawn in the near part of the depth range, so a
 // wall or a table edge can never cut through them.
 // A flat hand is always on the near side of what it strokes or presses, so
 // the arm alone is drawn there too and never sinks into the table below. The
 // sleeve of a hand that holds cloth is not covered by what hangs from it.
 const near={k:1,arm:1,sleeve:1}
 const before=()=>gl.depthRange(0,near.k),after=()=>gl.depthRange(0,1),front=()=>gl.depthRange(0,min(near.k,near.arm)),above=()=>gl.depthRange(0,min(near.k,near.arm,near.sleeve))

 // ── One arm ──────────────────────────────────────────────────────────
 function limb(side){
  const hand=buildHand(),sleeve=buildSleeve(),group=new T.Group()
  group.name='Held arm';group.matrixAutoUpdate=false;group.userData.soft=true;group.add(hand.root,sleeve.mesh);scene.add(group)
  for(const o of [...hand.meshes,sleeve.mesh]){o.onBeforeRender=o===sleeve.mesh?above:front;o.onAfterRender=after}
  const from={p:REST.p.clone(),q:REST.q.clone(),a:REST.a.slice()},p=REST.p.clone(),q=REST.q.clone(),a=REST.a.slice()
  const wrist=V(),back=V(),top=V(),elbow=V(),joint=V(),aim=V(),open=new Float32Array(16)
  let seated=false,wide=false
  const L={side,group,hand,sleeve,p,q,a,key:null,u:1,time:.2,on:false,away:0,flare:0,
   get met(){return L.key!=null&&L.u>=1},
   begin(key,time){L.key=key;L.u=0;L.time=time;from.p.copy(p);from.q.copy(q);from.a.set(a)}
  }
  const S=flips[side<0?1:0]
  // to: {key, m: world matrix of the hand, a: joints, quick, soft}
  let step=0
  L.step=(dt,to,now)=>{
   step=dt;L.flare+=((to?.flare||0)-L.flare)*min(1,dt*9)
   if(to){
    into.multiplyMatrices(S,inverse).multiply(to.m).decompose(tp,tq,ts)
    if(to.key!==L.key){
     if(!L.on){p.copy(REST.p);p.x+=.0;q.copy(REST.q);a.set(REST.a)}
     L.begin(to.key,to.time??clamp(.10+tp.distanceTo(p)*.12,.12,.27)*(to.quick?.62:1));L.on=true;if(now)L.u=1
    }
    L.u=min(1,L.u+dt/L.time)
    const e=L.u<1?L.u*L.u*(3-2*L.u):1
    // Arrive from the side of the palm, already half closed.
    aim.copy(tp);if(e<1)aim.addScaledVector(top.set(0,1,0).applyQuaternion(tq),(to.under?.23:.055)*(1-ease(e,.55,1)))
    p.lerpVectors(from.p,to.keep?tp:aim,to.under?min(1,e*1.7):e);if(e<1&&!to.keep)p.y+=.03*Math.sin(Math.PI*e)
    q.slerpQuaternions(from.q,tq,min(1,e*1.25))
    const shut=ease(e,.62,1)
    for(let i=0;i<16;i++){
     const o=i>13?to.a[i]:i>11?to.a[i]*.35:lerp(poses.open[i],to.a[i],.32);open[i]=o
     a[i]=to.keep?lerp(from.a[i],to.a[i],e):lerp(lerp(from.a[i],o,min(1,e*2)),to.a[i],to.flat?min(1,e*1.6):shut)
    }
   }else if(L.on){
    if(L.key!==null){L.begin(null,.30);L.away=0}
    L.u=min(1,L.u+dt/L.time);const u=L.u
    // Open first, draw back off the thing, then drop out of sight.
    const lift=ease(u,0,.35)*(1-ease(u,.5,1)*.6),go=ease(u,.18,1)
    top.set(0,1,0).applyQuaternion(from.q)
    p.lerpVectors(from.p,REST.p,go*go*.35+go*.65).addScaledVector(top,.045*lift)
    q.slerpQuaternions(from.q,REST.q,go)
    for(let i=0;i<16;i++)a[i]=lerp(lerp(from.a[i],i>13?from.a[i]:poses.open[i],ease(u,0,.3)),REST.a[i],ease(u,.5,1))
    if(u>=1)L.on=false
   }
   L.show()
  }
  L.show=()=>{
   group.visible=L.on
   if(!L.on){seated=false;return}
   hand.pose(a);hand.root.position.copy(p);hand.root.quaternion.copy(q)
   back.set(-1,0,0).applyQuaternion(q);top.set(0,1,0).applyQuaternion(q)
   wrist.set(-.021,0,0).applyQuaternion(q).add(p)
   wide=shoulderOf(wrist,wide,want3)
   // A reach that changes sides does not make the shoulder jump.
   if(seated)joint.lerp(want3,1-exp(-step*16));else joint.copy(want3)
   seated=true
   poleOf(back)
   // Both elbows go out to the side of a tipped pail or can, clear of the water.
   if(L.flare>.01)pole.lerp(OUT,min(1,L.flare*4))
   elbowOf(wrist,joint,pole,elbow);L.bend=back.angleTo(aim.subVectors(elbow,wrist));L.long=wrist.distanceTo(elbow)+elbow.distanceTo(joint)
   sleeve.draw(wrist,back,top,elbow,joint,clamp((min(near.k,near.arm)-.8)/.2,0,1))
   group.matrix.multiplyMatrices(camera.matrixWorld,S);group.matrixWorldNeedsUpdate=true
  }
  L.hide=()=>{L.on=seated=false;L.key=null;L.u=1;group.visible=false}
  return L
 }
 // The shoulder hangs beside and below the eyes, whichever way they look. For
 // a long reach it comes forward, as far as it stays outside the picture:
 // below it, or beside it when the hand is out at that side. Everything here
 // is in the space of the camera, and a left arm sees itself in a mirror.
 const want3=V(),spot3=V(),POLE=V(.86,-.50,.10).normalize(),ARM=.545,ROOM=.068
 function shoulderOf(w,wide,out){
  const h=Math.tan(camera.fov*Math.PI/360),H=h*camera.aspect,c=hypot(1,h),C=hypot(1,H),e=camera.matrixWorld.elements
  const s=-e[9],k=hypot(e[8],e[10])
  out.set(.185,-.215*k+.05*s,.215*s+.05*k)
  const beside=max((out.x+H*out.z)/C,(-out.y+h*out.z)/c);if(beside<ROOM)out.z+=(ROOM-beside)*C/H
  const far=out.distanceTo(w)
  if(far<=ARM)return false
  // Nearest places outside the lower and the right edge of the picture.
  const low=max(0,ROOM-(-w.y+h*w.z)/c),far2=max(0,ROOM-(w.x+H*w.z)/C),side=wide?far2*1.05<low:far2*1.35<low
  if(side)spot3.set(w.x+far2/C,w.y-.10-.10*far2,w.z+far2*H/C)
  else spot3.set(w.x+.05+.16*low,w.y-low/c,w.z+low*h/c)
  // Only as far as the arm needs.
  let a=0,b=1;for(let i=0;i<9;i++){const u=(a+b)/2,x=out.x+(spot3.x-out.x)*u-w.x,y=out.y+(spot3.y-out.y)*u-w.y,z=out.z+(spot3.z-out.z)*u-w.z;if(x*x+y*y+z*z>ARM*ARM)a=u;else b=u}
  out.lerp(spot3,b);return side
 }
 const into=new T.Matrix4(),inverse=new T.Matrix4(),tp=V(),tq=new T.Quaternion(),ts=V()
 const right=limb(1),left=limb(-1),limbs=[right,left]
 // Both arms are drawn once under the loading screen so that taking the first
 // thing in hand never waits for a shader.
 let warm=3
 for(const l of limbs){l.group.position.set(0,-40,0);l.group.matrix.makeTranslation(0,-40,0)}

 // ── Finding the grip ─────────────────────────────────────────────────
 const m1=new T.Matrix4(),m2=new T.Matrix4(),qa=new T.Quaternion(),qb=new T.Quaternion(),va=V(),vb=V()
 // Shape of a thing near one point, kept for the next time.
 function near3(f,at){
  f.fine??=[]
  let c=f.fine.find(o=>o.at.distanceToSquared(at)<1e-5)
  // Not farther than the hand is long, or the boards of a big lid use up all
  // the points before its handle has any.
  if(!c){c={at:at.clone(),p:surface(f.part,.0028,at,.115,40000)};f.fine.push(c);if(f.fine.length>4)f.fine.shift()}
  return c.p
 }
 // Solve one hand. rel turns the thing into the axes of the view.
 function fit(f,rel,side,{kind=f.kind,at=f.at,plan:own,...more}={}){
  const g={...f,...more,kind,at:at.clone()},flip=side
  let plan
  if(kind==='tray'){const e=rim(f,rel,side,kind);g.at=e.at;g.front=e.front;g.kind='edge';g.wide=true;g.thick=seam(f,g.at)}
  else if(kind==='two'&&!f.fixed||kind==='edge'||kind==='under'){const e=rim(f,rel,side,kind);g.at=e.at;if(e.kind)g.kind=e.kind;if(kind==='edge')g.thick=seam(f,g.at)}
  else if(kind==='pinch'&&!f.r&&f.dims[0]>.026&&!f.fixed)g.at=foot(f,rel,side)
  plan=own||plans(g,{flip},rel)
  const r=solve({cloud:near3(f,g.at),q:rel,at:g.at,flip,plan})
  // Hand space to the frame of the gripped part.
  const M=new T.Matrix4().compose(r.p,r.q,ONE).premultiply(flips[flip<0?1:0]).premultiply(m1.makeRotationFromQuaternion(qa.copy(rel).invert())).premultiply(m2.makeTranslation(g.at.x,g.at.y,g.at.z))
  return {M,a:r.a,touch:r.touch,score:r.score,kind:g.kind,side,at:g.at,palm:V(.052,-.012,0).applyMatrix4(M)}
 }
 // The nearest edge on the side the hand comes from.
 function rim(f,rel,side,kind){
  f.rough??=surface(f.part,f.pitch)
  const p=f.rough,body=kind==='two'||kind==='under',want=kind==='tray'?va.set(side,0,0):kind==='two'?va.set(side,0,.12):kind==='under'?va.set(.93*side,0,.30):va.set(.80*side,0,.60);want.normalize()
  let lo=1e9,hi=-1e9,half=0
  for(let i=0;i<p.length;i+=3){vb.set(p[i],p[i+1],p[i+2]).sub(f.mid).applyQuaternion(rel);lo=min(lo,vb.y);hi=max(hi,vb.y);half=max(half,vb.x*side)}
  // A log is taken by its two ends as far as the arms are apart. A longer one,
  // or any on a narrow screen, lies on both hands near the middle. A wide slab
  // is held by its front edge there, or both hands would be out of the picture.
  const long=kind==='two'&&half>(game.camera.aspect<1?.25:.42)&&hi-lo<.3&&f.dims[0]>1.9*f.dims[1],tall=kind==='two'&&hi-lo>.13,front=kind==='tray'&&!f.out&&half>.27&&game.camera.aspect<1,from=lo+(hi-lo)*(body?tall?.4:.12:0),to=tall?hi-.052:lo+(hi-lo)*(body&&!(kind==='under')?.62:kind==='under'?.8:1),hollow=kind==='under'&&open(f,rel,lo,hi),level=tall?hi-.066:hollow?hi-.030:lo+(hi-lo)*.36
  let best=-1e9,at=f.mid.clone()
  for(let i=0;i<p.length;i+=3){
   vb.set(p[i],p[i+1],p[i+2]).sub(f.mid).applyQuaternion(rel)
   if(!long&&(vb.y<from-1e-4||vb.y>to+1e-4))continue
   const s=front?vb.z-abs(vb.x*side-.15)*3:long?-vb.y-abs(vb.x*side-.19)*3-abs(vb.z)*.35:vb.dot(want)-(kind==='tray'?abs(vb.z-f.dims[1]*.2)*.9:body?abs(vb.z-(kind==='two'?.03:0))*.5+abs(vb.y-level)*(tall?.9:.35):0)
   if(s>best){best=s;at.set(p[i],p[i+1],p[i+2])}
  }
  if(kind==='pinch')at.lerp(f.mid,min(.35,.014/max(.02,f.dims[0]/2)))
  return {at,kind:long?'below':null,front}
 }
 // How thick a flat thing is just there. A pillow is thin at its seam.
 function seam(f,at){
  const p=f.rough,n=f.axes[2].d;let lo=1e9,hi=-1e9
  for(let i=0;i<p.length;i+=3){vb.set(p[i],p[i+1],p[i+2]).sub(at);const d=vb.dot(n);if(vb.lengthSq()-d*d<9e-4){lo=min(lo,d);hi=max(hi,d)}}
  if(hi<lo)return f.dims[2]
  at.addScaledVector(n,(lo+hi)/2);return hi-lo
 }
 // The lower edge of a small thing, where the tips of the fingers close on it.
 function foot(f,rel,side){
  f.rough??=surface(f.part,f.pitch)
  const p=f.rough,n=va.copy(f.axes[2].d).applyQuaternion(rel).clone(),flat=f.dims[2]<.42*f.dims[1];let best=-1e9;const at=f.mid.clone()
  X2.set(tips.stands[0]*-side,-tips.stands[1],-tips.stands[2]);if(flat)X2.addScaledVector(n,-X2.dot(n)).normalize()
  for(let i=0;i<p.length;i+=3){vb.set(p[i],p[i+1],p[i+2]).sub(f.mid).applyQuaternion(rel);const s=vb.dot(X2);if(s-abs(vb.dot(n))*.3>best){best=s-abs(vb.dot(n))*.3;at.set(p[i],p[i+1],p[i+2])}}
  const d=at.distanceTo(f.mid),inset=min(d,flat?.0085:.35*d);at.lerp(f.mid,inset/max(1e-4,d))
  // On the middle of its thickness.
  if(flat)at.addScaledVector(f.axes[2].d,f.mid.clone().sub(at).dot(f.axes[2].d))
  return at
 }
 // A bowl, seen from above, has nothing in the middle near its rim.
 function open(f,rel,lo,hi){
  const p=f.rough,r=f.dims[1]*.2
  for(let i=0;i<p.length;i+=3){vb.set(p[i],p[i+1],p[i+2]).sub(f.mid).applyQuaternion(rel);if(vb.y>lo+(hi-lo)*.6&&hypot(vb.x,vb.z)<r)return false}
  return true
 }
 // Solutions are kept on the thing for as long as it is turned the same way.
 function hold(t,rel,wide,at){
  const f=appraise(t);let part=rel
  if(f.part!==t.root)part=rel.clone().multiply(t.gripRest||new T.Quaternion().copy(t.root.getWorldQuaternion(qb).invert()).multiply(f.part.getWorldQuaternion(new T.Quaternion())))
  const key=[part.x,part.y,part.z,part.w].map(n=>Math.round(n*24)).join()+wide+(at?at.toArray().map(n=>Math.round(n*60)).join():'')
  if(t.shaped?.key===key)return t.shaped
  const start=performance.now()
  let o={}
  if((f.kind==='two'||f.kind==='tray')&&!wide){o.right=fit(f,part,1);o.left=fit(f,part,-1)}
  else if(wide<0)o.left=fit(f,part,-1,at?{at}:{})
  else o.right=fit(f,part,1,at?{at}:{})
  // A long tool may ask for the other hand as well.
  const s=t.second;if(s&&!wide)o.left=fit(f,part,-1,{kind:s.kind||'shaft',at:V(...s.at),axis:V(...s.axis),out:s.out?V(...s.out):null,r:girth(f.part,V(...s.at),V(...s.axis))})
  o.key=key;o.ms=performance.now()-start;o.f=f;return t.shaped=o
 }
 // Two shafts that are pushed, one for each hand.
 function bars(t){
  return t.bars.map(({at,axis},i)=>{const f={part:t.root,at,axis,mid:at,r:girth(t.root,at,axis),dims:[.3,.04,.04],mass:9,told:true,fixed:true};return fit(f,qa.identity().clone(),i?-1:1,{kind:'shaft'})})
 }
 // Both hands on something that is being tipped. Solved once, the way it hangs then.
 function tipping(t,o){
  const f=appraise(t),{rel,lean,brace,D}=o.stance
  const right=fit(f,f.part===t.root?lean:rel.clone().multiply(t.gripRest||new T.Quaternion()),1)
  if(!brace)return {right,left:null,brace:true,f}
  const g={...f,...brace,part:t.root,fine:null},at=V(...(brace.at.isVector3?brace.at.toArray():brace.at))
  // The palm flat under the base, fingers up across it, in the mirrored view.
  const y=V(D.x*.84,-.54,-D.z*.84).normalize(),plan=brace.kind==='base'?[[-.42,.10,-.90],[-.30,.30,-.90],[-.56,-.05,-.82]].map(([a,b,c])=>{const x=V(a,b,c).addScaledVector(y,-(a*y.x+b*y.y+c*y.z)).normalize();return {x,y,z:V().crossVectors(x,y),rest:V(.066,-.0205,0),kind:'base',press:.05,open:poses.flat,lie:[.8,.7]}}):undefined
  if(!plan){g.axis=V(...brace.axis);g.out=V(...brace.out)}
  return {right,left:fit(g,lean,-1,{kind:brace.kind,at,...(plan&&{plan})}),brace:true,f}
 }
 // Something seen from anywhere, about to be dragged as it stands.
 function asItStands(t,point){
  const f=appraise(t),rel=qa.setFromAxisAngle(UP,-walk.data.yaw).multiply(t.root.quaternion).clone()
  const out=f.out&&f.out.clone().applyQuaternion(rel)
  let kind=f.kind
  if(kind==='handle'&&(out.x<-.25||out.z<-.62))kind=f.dims[1]<.112?'wrap':'edge'
  if(kind==='under')kind=f.dims[1]<.112?'wrap':'two'
  const far=t.root.position.distanceTo(camera.position)
  if(kind!==f.kind||kind==='two'){
   const g={...f,kind,at:f.mid,axis:kind==='wrap'?(f.dims[0]/f.dims[1]<1.35||f.kind==='handle'?UP:f.axes[0].d):f.axis}
   const o={f:g,right:fit(g,rel,1)};if(kind==='two'&&far<1.7)o.left=fit(g,rel,-1)
   return o
  }
  // Take a long thing where it was touched.
  if((kind==='shaft'||kind==='pinch'&&f.r)&&point){
   const p=t.root.worldToLocal(point.clone()),along=clamp(p.sub(f.at).dot(f.axis),-(f.run||.05)*.42,(f.run||.05)*.42)
   return {f,right:fit(f,rel,1,{at:f.at.clone().addScaledVector(f.axis,along)})}
  }
  return {f,right:fit(f,rel,1)}
 }

 // ── What each hand is doing ──────────────────────────────────────────
 // A door, a wheel, a string or a cat: follow the point that was touched.
 let touch=null
 // A hand that pulled a thing loose stays on it and slides to where it holds it.
 function slide(w,part,dt){
  const o=gripped;m1.compose(va,qb,ONE);m2.copy(m1).invert()
  if(!o.m){o.p=V();o.q=new T.Quaternion();o.a=right.a.slice();o.b=o.a.slice();o.m=new T.Matrix4().compose(right.p,right.q,ONE).premultiply(right.group.matrix).premultiply(m2);o.m.decompose(o.p,o.q,ts)}
  o.u=min(1,o.u+dt/.34);const e=ease(o.u,0,1);m2.multiply(w.m).decompose(X,qa,ts)
  w.m.compose(X.lerpVectors(o.p,X,e),qa.slerpQuaternions(o.q,qa,e),ONE).premultiply(m1);for(let i=0;i<o.b.length;i++)o.b[i]=lerp(o.a[i],w.a[i],e);w.a=o.b
 }
 // Cloth that lies in the hand, now and a frame ago.
 let bent=null,folded=null,gripped=null
 const wantR={m:new T.Matrix4()},wantL={m:new T.Matrix4()}
 const place=(to,part,sol)=>{part.updateWorldMatrix(true,false);part.matrixWorld.decompose(va,qb,ts);to.m.compose(va,qb,ONE).multiply(sol.M);to.a=sol.a;to.flat=to.quick=to.keep=false;to.time=undefined;return to}
 const steady=new T.Quaternion()
 let hid=false,last=null,serial=0,placing=null,fling=null,squeeze=null,load=null
 const drawn=[],along=[]
 // Coffee seats wrap their host to track nested moves and spills. Every
 // layer of a packed crate shares the hands' depth range, down to the spoon.
 function company(t){
  along.length=0
  const all=hands.things
  for(let i=-1;i<along.length;i++){
   const host=i<0?t:along[i]
   for(let j=0;j<all.length;j++){
    const item=all[j],seat=item.peg?.seat?.host
    if(item!==t&&(seat===host||seat?.thing===host||item.nest?.on===host)&&!along.includes(item))along.push(item)
   }
  }
 }
 function drawNear(t,on){
  if(on&&t)company(t)
  else along.length=0
  const cargo=t?.cargo||null
  if(on&&squeeze===t&&load===cargo){
   const start=1+(cargo?.length||0)
   let same=drawn.length===start+along.length
   for(let i=0;same&&i<along.length;i++)same=drawn[start+i]===along[i].root
   for(let i=0;same&&i<start-1;i++)same=drawn[1+i]===cargo[i].o.root
   if(same)return
  }else if(!on&&!squeeze)return
  for(const root of drawn)root.traverse(o=>{if(o.userData.alone){o.userData.alone=false;o.layers.set(31)}if(o.userData.nearDraw){o.onBeforeRender=o.userData.nearDraw[0];o.onAfterRender=o.userData.nearDraw[1];delete o.userData.nearDraw}})
  drawn.length=0;squeeze=null
  if(!on||!t)return
  squeeze=t;load=cargo
  // What lies in a carried bowl is drawn along with it.
  drawn.push(t.root);if(load)for(const c of load)drawn.push(c.o.root)
  for(const o of along)drawn.push(o.root)
  for(const root of drawn)root.traverse(o=>{
   if(!o.isMesh&&!o.isSprite&&!o.isLine&&!o.isPoints||o.userData.nearDraw)return
   if(o.userData.flock){o.userData.alone=true;o.layers.set(0)}
   const b=o.onBeforeRender,a=o.onAfterRender;o.userData.nearDraw=[b,a]
   o.onBeforeRender=(...x)=>{b.apply(o,x);before()};o.onAfterRender=(...x)=>{after();a.apply(o,x)}
  })
 }
 function frame(dt,{hide=false,busy=false,on=true}={}){
  if(warm){warm--;for(const l of limbs){l.group.visible=warm>0};if(warm)return}
  const {held,grip}=hands
  if(hide){for(const l of limbs)l.hide();drawNear(null,false);near.k=near.arm=1;last=placing=fling=touch=null;hid=true;folded?.end();folded=null;if(held?.ride){held.ride.off.set(.04,-.42,.06);held.ride.vel.set(0,0,0)}return}
  // Back from a task or a photograph: the hand brings the thing up with it.
  const back=hid&&!!held;hid=false
  camera.matrixWorldInverse;inverse.copy(camera.matrixWorld).invert()
  let r=null,l=null,depth=0;bent=null;wantR.flare=wantL.flare=0;wantR.under=wantL.under=false
  const t=held||placing
  if(placing&&(!placing.travel||held))placing=null
  if(t&&(t===held||placing)&&t.grip!=='none'){
   if(last!==t){last=t;serial++}
   const o=t.ride||ride.begin(t,busy),both=!busy&&!t.travel&&o.over>.1&&o.stance,fits=both?both.fits??=tipping(t,o):t===held||!t.shaped?hold(t,o.rel,busy?-1:0):t.shaped,{f}=o
   const u=t.travel?t.travel.age:0
   // Slip out from under a thing just before it touches the table.
   const low=t.travel&&(f.kind==='under'||f.kind==='two'||f.kind==='tray'||f.kind==='edge'||f.kind==='palm')&&u>.62
   if(!low)for(const [sol,w] of [[fits.right,wantR],[fits.left,wantL]])if(sol&&(both||!(sol===fits.left&&t.second?.when&&!t.second.when()))){
    // The second hand waits until the base has swung clear, and leaves first.
    if(both&&w===wantL){if(o.tip<(t.pouring?.45:.8))continue;place(w,t.root,sol)}
    else if(f.kind==='bail'&&!t.travel){
     // The ring hangs from the fingers. The hand itself stays level.
     steady.copy(o.q);if(f.part!==t.root)steady.multiply(t.gripRest||qb.identity())
     ride.grip(t,o,va).add(t.root.position)
     w.m.compose(va,steady,ONE).multiply(m1.makeTranslation(-sol.at.x,-sol.at.y,-sol.at.z)).multiply(sol.M);w.a=sol.a;w.flat=w.quick=w.keep=false;w.time=undefined
    }else place(w,f.part,sol)
    if(gripped&&gripped.t===t&&w===wantR&&gripped.u<1)slide(w,f.part,dt)
    w.flare=both?w===wantL?.32:.24:0;w.under=both&&w===wantL;w.key=(both?'tip':'hold')+serial;w.time=t.fetch?.time;if(sol===fits.right)r=w;else l=w
   }
   depth=t.travel||t.fetch?0:1
  }else if(grip?.dragging&&grip.thing.kind==='loose'&&grip.thing.held&&grip.thing.grip!=='none'){
   const g=grip.thing
   if(!grip.shaped){grip.shaped=asItStands(g,grip.point);serial++}
   r=place(wantR,grip.shaped.f.part,grip.shaped.right);r.key='drag'+serial;r.quick=true
   if(grip.shaped.left){l=place(wantL,grip.shaped.f.part,grip.shaped.left);l.key='drag'+serial;l.quick=true}
   last=null
  }else{
   last=null
   if(fling){
    // Follow through after a throw.
    fling.age+=dt;const u=fling.age/.16
    if(u<1){wantR.m.copy(fling.m).premultiply(m1.makeTranslation(fling.dir.x*.34*u,fling.dir.y*.34*u-.03*u,fling.dir.z*.34*u));for(let i=0;i<16;i++)wantR.a[i]=lerp(fling.a[i],i>13?fling.a[i]:poses.open[i],min(1,u*1.7));wantR.key=fling.key;wantR.flat=true;if(fling.side<0)l=wantR;else r=wantR}
    else fling=null
   }
   if(!r&&!l&&hands.pushed?.bars){const t=hands.pushed,o=t.bars.fits??=bars(t);r=place(wantR,t.root,o[0]);l=place(wantL,t.root,o[1]);r.key=l.key='bars';r.quick=l.quick=true}
   if(!r&&!l){touching(dt);r=pose2.r;l=pose2.l}
  }
  if(folded!==bent){folded?.end();folded=bent}
  // What has gone too far off is let go. It still follows the pointer.
  if(!t){if(r&&beyond(r,right))r=null;if(l&&beyond(l,left))l=null}
  if(placing&&!placing.travel)placing=null
  near.k+=((depth?.76:1)-near.k)*(1-exp(-dt*(depth?9:30)))
  if(!depth&&near.k>.985)near.k=1
  const flat=!!touch?.flat;near.arm+=((flat?.76:1)-near.arm)*(1-exp(-dt*(flat?30:5)));if(!flat&&near.arm>.985)near.arm=1
  near.sleeve=touch?.spec?.soft&&(pose2.l||pose2.r)?.76:1
  drawNear(squeeze&&!depth&&near.k===1?null:held||squeeze,near.k<1||!!depth)
  right.step(dt,r,back||!!gripped&&r===wantR&&gripped.t===t);left.step(dt,l,back)
 }

 // Whether an arm would have to be longer than one that leans in with it.
 function beyond(w,L){
  e1.setFromMatrixPosition(w.m).applyMatrix4(inverse);if(L.side<0)e1.x=-e1.x
  shoulderOf(e1,false,e2);return e1.distanceTo(e2)-max(0,bow.want-bow.now.length())>(L.key===w.key?1:.86)
 }

 // ── Doors, wheels, strings and animals ───────────────────────────────
 const X=V(),Y=V(),Z=V(),basis=new T.Matrix4(),pose2={r:null,l:null}
 // Where the held part is now. Cloth is redrawn and not moved, so it says so
 // itself.
 const bodyOf=(o,p,q)=>{const s=o.spec;if(s?.now)return s.now(p,q);const r=s?.part||o.t.root;r.updateWorldMatrix(true,false);r.matrixWorld.decompose(p,q,ts)}
 function touching(dt){
  pose2.r=pose2.l=null
  const g=hands.grip
  if(g&&g.thing&&g.mode!=='hand'&&g.mode!=='loose'&&g.point&&touch?.from!==g&&!touch?.kept){
   if(ahead?.from!==g){
    // It may have swung on since the press, so take the point from the thing.
    const {root}=g.thing;root.updateWorldMatrix(true,false)
    ahead=make(g.thing,g.local?{point:root.localToWorld(g.local.clone()),normal:g.face.clone().applyQuaternion(root.getWorldQuaternion(qb))}:g.hit,g)
   }
   if(ahead){
    think(ahead,2)
    if(g.dragging||performance.now()-g.start>90){think(ahead,6-ahead.tried);touch=ahead}
   }
  }else if(!g)ahead=null
  if(!touch)return
  if(!touch.a&&!(think(touch,99),touch.a)){touch=null;return}
  const {t}=touch,live=touch.kept||hands.grip===touch.from&&touch.from
  touch.age+=dt;touch.new+=dt;if(touch.work||touch.mate?.work){if(touch.new<(touch.work?.thin?.2:.08))think(touch,1);else touch.work=null}
  // A pushed drawer takes the hand along until it stops.
  if(!live&&touch.age>touch.stay&&!(touch.spec&&t.goal!=null&&touch.age<.95)||!t.shown||t.root.position.distanceTo(camera.position)>6&&!t.root.parent){touch=null;return}
  if(live)touch.stay=touch.age+.10
  if(touch.spec?.free?.())return
  bent=touch.spec?.bend?touch.spec:null
  bodyOf(touch,va,qb)
  if((live||touch.spec)&&!touch.kept&&(t.turning||t.rolls||touch.spec?.now)&&(!t.spins||touch.spec)&&!touch.loose)
   if(touch.spec){
    // The wrist cannot follow a door all the way round. Take a new hold in
    // the same place when it has turned a good way, or an edge once the knob
    // is behind the door.
    const L=touch.side<0?left:right;if(L.met)touch.bent??=L.bend
    if((touch.since+=dt)>.3&&(!touch.spec.now&&qa.copy(qb).angleTo(touch.turn)>.5||touch.spec.twist?.()>.95||L.met&&L.bend>1.15&&L.bend>touch.bent+.3||touch.spec.own&&faces(touch.spec)<-.1)){regrip(t);bodyOf(touch,va,qb)}
   }else if(live&&(touch.age>.12||!touch.seen)&&(!touch.again||touch.new>.4)){
    touch.seen=true
    // The knob may have come round to this side by now.
    if(t.knob&&touch.new>.4){touch.new=.1;const k=knobOf(t,X.copy(touch.spot).applyQuaternion(qb).add(va).clone());if(k)regrip(t);bodyOf(touch,va,qb)}
    // The face that was pushed can swing away. Take the edge or the near
    // side then, or the arm would reach through the door.
    const at=X.copy(touch.spot).applyQuaternion(qb).add(va),face=Y.copy(touch.face).applyQuaternion(qb)
    Z.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(.2).add(camera.position).sub(at);Z.y-=.2
    if(face.dot(Z)<.06*Z.length()){regrip(t);bodyOf(touch,va,qb)}
   }
  const w=touch.side<0?wantL:wantR;w.flat=touch.flat;w.keep=touch.again;w.quick=true;w.time=touch.pace;w.key=touch.key;w.a=touch.a
  if(touch.side<0)pose2.l=w;else pose2.r=w
  if(touch.rub&&live){
   // Stroke along the coat: palm on the skin, following the pointer.
   const hit=hands.aim();if(hit?.thing===t){touch.point.lerp(hit.point,1-exp(-dt*16));touch.normal.lerp(hit.normal,1-exp(-dt*7)).normalize()}
   flatOn(touch.point,touch.normal,w.m,.0165);return
  }
  w.m.compose(va,qb,ONE).multiply(touch.M);bent?.bend(va,qb)
  if(touch.loose){
   // On a wheel the wrist gives a little and the fingers slide round.
   qa.copy(qb).multiply(touch.was);qa.slerp(touch.held,.62)
   w.m.compose(ORIGIN,qa,ONE);X.copy(touch.local).applyMatrix4(t.root.matrixWorld);w.m.setPosition(X.add(Y.copy(touch.offset).applyQuaternion(qa.multiply(touch.heldInv))))
  }
  if(touch.mate){
   const o=touch.mate,v=o.side<0?wantL:wantR
   bodyOf(o,va,qb);v.m.compose(va,qb,ONE).multiply(o.M);v.a=o.a;v.flat=v.keep=false;v.quick=true;v.time=touch.pace;v.key=touch.key
   if(o.side<0)pose2.l=v;else pose2.r=v
  }
 }
 const ORIGIN=V()
 // Palm down on a surface, fingers running up and away.
 function flatOn(point,normal,out,lift=.0175,reach=.066){
  camera.getWorldDirection(Z);Y.copy(normal)
  X.copy(UP).multiplyScalar(abs(normal.y)>.75?.15:1).addScaledVector(Z,.55+.8*abs(normal.y)).addScaledVector(X2.setFromMatrixColumn(camera.matrixWorld,0),-.32)
  X.addScaledVector(Y,-X.dot(Y)).normalize();Z.crossVectors(X,Y)
  out.makeBasis(X,Y,Z).setPosition(va.copy(point).addScaledVector(Y,lift).addScaledVector(X,-reach))
  return out
 }
 const X2=V()
 // A click, or a new hold: at once. A press has thought about it already.
 let ahead=null
 function lay(t,hit,from=null,again=false){
  let o=!again&&ahead?.t===t?ahead:make(t,hit,from,again)
  if(!o)return
  if(o===ahead&&!from){o.from=null;o.stay=t.kind==='press'?.34:.42;o.age=0}
  think(o,6-o.tried);touch=o
  return {hold(s){o.stay=s}}
 }
 function make(t,hit,from=null,again=false){
  if(t.grip==='none'||!hit?.point||!t.root)return null
  serial++
  t.root.updateWorldMatrix(true,true)
  const old=again&&touch,o={t,from,key:'touch'+serial,age:old?old.age:0,stay:old?old.stay:from?.1:t.kind==='press'?.34:.42,flat:false,M:new T.Matrix4(),a:null,side:1,again,spec:null,tried:99,since:0,new:0,anchor:old?old.anchor:hit.point.clone(),base:old?old.base:t.root.position.clone()}
  const point=hit.point.clone(),local=toLocal(t.root,point),normal=hit.normal.clone().normalize();if(normal.dot(X.subVectors(point,camera.position))>0)normal.negate()
  o.pace=again?.2:clamp(.13+point.distanceTo(camera.position)*.11,.18,.36)
  const world=new T.Matrix4(),want=t.grip||(t.rub?'stroke':t.kind==='press'||t.kind==='swing'&&!from?t.cursor==='turn'?'rim':'tap':!t.knob&&(t.cursor==='turn'||t.wheel||t.spins)?'rim':'')
  // Look at the few centimetres round the touched point: a knob or a bar that
  // was named, one that is found there, or the nearest edge.
  let spec=want===''||want==='tap'&&t.knob?knobOf(t,point):null
  const cloud=spec||want==='tap'||want==='stroke'||want===''&&t.big?null:surface(t.root,.0032,local,.13)
  // A solid shape is often plumper than the thing that is drawn. The hand goes
  // to the thing, straight behind the point if there is something of it there.
  if(cloud){
   let best=9,x=0,y=0,z=0;X.subVectors(point,camera.position).normalize().applyQuaternion(qa.copy(t.root.getWorldQuaternion(qb)).invert())
   for(let i=0;i<cloud.length;i+=3){Y.set(cloud[i],cloud[i+1],cloud[i+2]).sub(local);const deep=Y.dot(X),d=deep*deep*.12+Y.lengthSq()-deep*deep;if(d<best){best=d;x=cloud[i];y=cloud[i+1];z=cloud[i+2]}}
   Y.set(x,y,z);if(best<9&&Y.distanceTo(local)>.012){local.copy(Y);point.copy(toWorld(t.root,local))}
  }
  const g=cloud&&local3(t,cloud,local,normal,point)
  if(!spec&&!g&&want==='')broad(t,local,normal,point)
  if(!spec&&want===''&&t.knob!==false)spec=g?{at:g.at.toArray(),axis:g.axis.toArray(),out:g.out.toArray(),r:g.r,as:'bar',cloud}:edgeOf(t,local,normal)
  if(want==='stroke'){o.rub=!!from;o.flat=true;o.a=STROKE;o.point=point.clone();o.normal=normal;flatOn(point,normal,world,.0165)}
  else if(spec){
   take(o,t,spec)
   if(spec.also)take(o.mate={M:new T.Matrix4()},t,{...spec.also,part:spec.part})
  }else if(g){
   const rel=qa.setFromAxisAngle(UP,-walk.data.yaw).multiply(t.root.getWorldQuaternion(new T.Quaternion())).clone()
   const plan=around(g.axis.clone().applyQuaternion(rel),g.r,{out:g.out.clone().applyQuaternion(rel),kind:want==='rim'?'bail':'shaft',swing:[-1.1,-.7,-.35,0,.35,.7,1.1]})
   const s=solve({cloud,q:rel,at:g.at,flip:1,plan:towards(plan,point,1)})
   o.a=s.a;o.touched=s.touch
   world.compose(s.p,s.q,ONE).premultiply(m1.makeRotationFromQuaternion(qa.setFromAxisAngle(UP,walk.data.yaw)))
   world.premultiply(m2.makeTranslation(...toWorld(t.root,g.at).toArray()))
  }else if(want==='tap'){o.flat=true;o.a=POINT;finger(point,normal,world)}
  else{o.flat=true;o.a=FLAT;flatOn(point,normal,world)}
  t.root.matrixWorld.decompose(va,qb,ts)
  if(!spec){m1.compose(va,qb,ONE).invert();o.M.multiplyMatrices(m1,world)}
  o.spot=local;o.face=normal.applyQuaternion(qa.copy(qb).invert());bodyOf(o,va,qb);o.turn=qb.clone()
  if(want==='rim'){t.root.matrixWorld.decompose(va,qb,ts);o.loose=true;world.decompose(va,qa,ts);o.held=qa.clone();o.heldInv=qa.clone().invert();o.was=qb.clone().invert().multiply(qa);o.local=t.root.worldToLocal(point.clone());o.offset=va.clone().sub(point)}
  return o
 }
 // The same place again, seen from where the thing has turned to.
 function regrip(t){
  const o=touch
  // Cloth is taken where the hand has brought it.
  if(o.spec?.now){bodyOf(o,va,qb);return lay(t,{point:va.clone(),normal:camera.position.clone().sub(va).normalize()},o.from,true)}
  const turns=t.rolls||t.wheel||t.spins
  // From the knob of a door the hand moves on to the edge beside it, wherever
  // the door was pressed.
  if(o.spec&&!turns){bodyOf(o,va,qb);const point=V(...o.spec.at).applyQuaternion(qb).add(va);t.root.getWorldQuaternion(qb);return lay(t,{point,normal:o.face.clone().applyQuaternion(qb)},o.from,true)}
  t.root.matrixWorld.decompose(va,qb,ts)
  // A wheel goes on turning under the hand, so that reaches back to where it
  // began. So it does on a rolling trunk, which takes it along.
  lay(t,{point:t.rolls?o.anchor.clone().add(t.root.position).sub(o.base):t.wheel||t.spins?o.anchor.clone():o.spot.clone().applyQuaternion(qb).add(va),normal:t.rolls?camera.position.clone().sub(o.anchor).normalize():o.face.clone().applyQuaternion(qb)},o.from,true)
 }

 // ── Where fingers go on a door, a drawer or a cloth ──────────────────
 // knob: {at,out,axis,r,as} in the space of the root, several of them, or a
 // function that gives them. as: pinch for a small knob or a thin sheet, bar
 // for anything a fist can close on. Without one the nearest edge is taken.
 const toEye=V(),e1=V(),e2=V()
 // The edge of a cloth can be taken from either side.
 const faces=k=>{if(!k.out||k.soft)return 1;e1.fromArray(k.at).applyQuaternion(qb).add(va);return e2.fromArray(k.out).applyQuaternion(qb).dot(toEye.copy(camera.position).sub(e1).normalize())}
 function knobOf(t,point){
  const list=typeof t.knob==='function'?t.knob(point):t.knob
  let best=null,near=t.big?.75:.6,cost=9;armTo(point,1,armv);armv.applyAxisAngle(UP,walk.data.yaw)
  for(const k of Array.isArray(list)?list:list?[list]:[]){
   if(k.when&&!k.when())continue
   bodyOf({t,spec:k},va,qb);e1.fromArray(k.at).applyQuaternion(qb).add(va);const d=e1.distanceTo(point)
   // A knob that has swung round to the far side is out of reach.
   k.own=true;if(faces(k)<-.05)continue
   // Of two places close together the one that looks this way.
   const c=d-(k.out?e2.fromArray(k.out).applyQuaternion(qb).dot(armv)*.08:0)
   if(d<(k.within||near)&&c<cost){cost=c;best=k}
  }
  return best
 }
 // A board that was met on its narrow side still has its face for a front.
 function broad(t,p,normal,point){
  const c=outline(t),near=[];for(let i=0;i<c.length;i+=3)if(hypot(c[i]-p.x,c[i+1]-p.y,c[i+2]-p.z)<.12)near.push(c[i],c[i+1],c[i+2])
  if(near.length<60)return
  const {ax}=principal(new Float32Array(near));if(ax[2].len>ax[1].len*.5)return
  X.copy(ax[2].d).applyQuaternion(t.root.getWorldQuaternion(qb));if(abs(X.dot(normal))>.5)return
  normal.copy(X);if(normal.dot(Y.subVectors(point,camera.position))>0)normal.negate()
 }
 const outline=t=>t.outline??=surface(t.root,clamp((t.size||.5)/60,.005,.016))
 // The nearest edge of a board or a lid that is far enough from its hinge.
 function edgeOf(t,p,normal){
  t.root.getWorldQuaternion(qb);const n=normal.clone().applyQuaternion(qa.copy(qb).invert())
  const c=outline(t),u=V().crossVectors(n,abs(n.y)<.8?UP:V(1,0,0)).normalize(),v=V().crossVectors(n,u)
  const S=24,far=new Float32Array(S)
  for(let i=0;i<c.length;i+=3){
   va.set(c[i]-p.x,c[i+1]-p.y,c[i+2]-p.z);if(abs(va.dot(n))>.05)continue
   const x=va.dot(u),y=va.dot(v),k=Math.round((Math.atan2(y,x)/(2*Math.PI)+1)*S)%S;far[k]=max(far[k],hypot(x,y))
  }
  const line=t.turning&&!t.spins&&t.drag?t.drag(t.value,toWorld(t.root,p)).length():0
  // The rim on this side is taken before the one behind: nobody reaches
  // across a slab to lift it.
  const me=t.root.worldToLocal(hands.camera.getWorldPosition(V())).sub(p);me.addScaledVector(n,-me.dot(n)).multiplyScalar(1/max(.6,me.length()))
  const list=[];let most=0
  for(let k=0;k<S;k++){
   const a=k/S*2*Math.PI,o=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a)),at=p.clone().addScaledVector(o,far[k])
   const w=far[k]+.07*(1-o.dot(me))
   const lever=line?t.drag(t.value,toWorld(t.root,at)).length():0;most=max(most,lever)
   if(far[k]>.42||line&&(lever<line*.85||lever<.07))continue
   list.push({o,at,far:far[k],w,lever})
  }
  // Nor does anybody lift it beside its hinge.
  for(const b of list)if(line)b.w+=.4*(1-b.lever/most)
  // The nearest one that a hand goes round.
  for(const b of list.sort((a,b)=>a.w-b.w).slice(0,9)){const k=rimAt(c,p,n,b);if(k)return k}
  return null
 }
 // How thick it is there.
 function rimAt(c,p,n,{o,at,far:reach}){
  const e=V().crossVectors(n,o);let lo=1e9,hi=-1e9,out=-1e9
  for(let i=0;i<c.length;i+=3){va.set(c[i]-p.x,c[i+1]-p.y,c[i+2]-p.z);const x=va.dot(o),h=va.dot(n);if(abs(va.dot(e))<.02&&x>reach-.022&&abs(h)<.09){lo=min(lo,h);hi=max(hi,h);out=max(out,x)}}
  if(hi<lo||hi-lo>.085)return null
  const r=max(.004,(hi-lo)/2);at.copy(p).addScaledVector(o,out-min(r,.02)).addScaledVector(n,(lo+hi)/2)
  return {at:at.toArray(),out:o.toArray(),axis:e.toArray(),face:n.toArray(),r,as:r<.0075?'sheet':'bar',found:true}
 }
 // From the wrist to where the shoulder will be, seen facing ahead.
 const SHOULDER=V(.20,-.30,.02),FROM=V(.36,-.50,.78).normalize()
 function armTo(point,side,out){
  const {x,z}=walk.data;out.set(point.x-x,point.y-camera.position.y,point.z-z).applyAxisAngle(UP,-walk.data.yaw);out.x*=side
  // The body leans in along the same line.
  const d=out.length();out.multiplyScalar(-(d-min(.45,max(0,d-.85)))/d);return out.add(SHOULDER).normalize()
 }
 const armv=V(),seenEye=(p,side)=>{const e=V().subVectors(camera.position,p).applyAxisAngle(UP,-walk.data.yaw).normalize();e.x*=side;return e}
 // Where wrist and elbow would be drawn for each of these ways, once the head
 // has leaned in. A wrist bends only so far, to the sides least of all, the
 // elbow stays below the shoulder, and the palm is seldom turned up or outward.
 const c4=V(),w4=V(),s4=V(),b4=V(),l4=V(),u4=V(),z4=V(),q4=new T.Quaternion()
 function towards(plan,point,side){
  c4.copy(camera.position).sub(bow.now);b4.subVectors(point,c4);const d=b4.length()
  c4.addScaledVector(b4,calm?0:clamp(d-NEAR,0,FAR)/d)
  q4.copy(camera.quaternion).invert();b4.subVectors(point,c4).applyQuaternion(q4);const [x0,y0,z0]=[b4.x*side,b4.y,b4.z]
  q4.multiply(qa.setFromAxisAngle(UP,walk.data.yaw));u4.copy(UP).applyQuaternion(q4);const dim=1/(hypot(x0,y0,z0)||1)
  for(const o of plan){
   const r=o.rest
   b4.copy(o.x).applyQuaternion(q4);const away=(b4.x*x0+b4.y*y0+b4.z*z0)*dim;z4.copy(o.z).applyQuaternion(q4);l4.copy(o.y).applyQuaternion(q4)
   w4.set(x0,y0,z0).addScaledVector(b4,-r.x-.021).addScaledVector(l4,-r.y).addScaledVector(z4,-r.z);b4.negate()
   shoulderOf(w4,false,s4);poleOf(b4);elbowOf(w4,s4,pole,l4)
   const high=l4.dot(u4)-s4.dot(u4);l4.sub(w4).normalize();const c=l4.dot(b4)
   o.bend=c;o.like=(o.like||0)+(c+FROM.dot(o.x))*1.15-max(0,.72-c)*2.4-max(0,abs(l4.dot(z4))-.35)*1.3-max(0,high+.06)*4-max(0,-.05-o.y.y)*1.2-max(0,-.2-o.y.x)*.9
   // A hand that points straight away is hidden behind its own cuff.
   o.like-=max(0,away-.62)*4.2
  }
  return plan
 }
 // The elbow swings to where the wrist need not bend so far.
 const OUT=V(1,-.22,.12).normalize(),pole=V(),poleOf=back=>{pole.copy(POLE).addScaledVector(back,.9);pole.y=min(pole.y,.25)}
 const sided=(p)=>{e1.copy(p).applyMatrix4(inverse);return e1.x<e1.z*.62?-1:1}
 const row=new Float32Array(BEADS*4)
 function meets(s,own,fist){
  let sum=0
  for(let n=0;n<5;n++){
   const a=s.a;beads(n,...(n===4?[a[12],a[13],0]:[a[3*n],a[3*n+1],a[3*n+2]]),digitFrame(n,a,qa),row)
   let deep=0,far=.03
   for(let i=2;i<BEADS;i++){
    va.set(row[4*i],row[4*i+1],row[4*i+2]).applyQuaternion(s.q).add(s.p);const r=row[4*i+3]
    deep=max(deep,r-gap(va.x,va.y,va.z,.016));if(i<4)continue
    let d=(far+r)**2;for(let k=0;k<own.length;k+=9){const x=own[k]-va.x,y=own[k+1]-va.y,z=own[k+2]-va.z,u=x*x+y*y+z*z;if(u<d)d=u}
    far=min(far,Math.sqrt(d)-r)
   }
   sum-=max(0,deep-.0015)*70+max(0,far)*(n===4||n===0?34:n===1?22:fist?10:0)
  }
  return sum
 }
 // A hand need not lie square across a bar.
 function slanted(list){
  const all=[...list]
  for(const o of list)for(const s of [-.55,.55]){const x=o.x.clone().multiplyScalar(Math.cos(s)).addScaledVector(o.z,Math.sin(s));all.push({...o,x,z:V().crossVectors(x,o.y),like:(o.like||0)-.16})}
  return all
 }
 // Close a hand on one such place.
 function take(o,t,spec){
  o.t=t;o.spec=spec;bodyOf(o,va,qb)
  const at=V(...spec.at),point=at.clone().applyQuaternion(qb).add(va),side=o.side=spec.side||sided(point),rel=qb.clone().premultiply(qa.setFromAxisAngle(UP,-walk.data.yaw))
  const seen=v=>{const w=V(...v).applyQuaternion(rel);if(side<0)w.x*=-1;return w}
  const cloud=spec.cloud||surface(spec.part||t.root,.0036,at,.10)
  let plan
  armTo(point,side,armv)
  if(spec.as!=='bar')plan=ways(seen(spec.out).negate(),armv,spec.as==='sheet'&&seen(spec.face),spec.as==='pinch'&&spec.axis&&seen(spec.axis))
  else plan=slanted(around(seen(spec.axis),spec.r,{out:spec.out&&seen(spec.out),kind:'shaft',swing:spec.swing||[-1.1,-.75,-.4,0,.4,.75,1.1],thumbUp:spec.thumbUp}))
  // The arm stays on the side of a board from which it was touched.
  const face=spec.soft?null:spec.front||spec.face||spec.out,front=face&&seen(face);if(front)for(const p of plan)p.like=(p.like||0)-max(0,p.x.dot(front)-.12)*1.8-(spec.found?max(0,-.1-p.y.dot(front))*.7:0)
  // And so does the wrist, or the sleeve would come out of the wood.
  const own2=!spec.soft&&(spec.front||(spec.found?spec.face:spec.out));if(own2){const n=seen(own2);for(const p of plan)p.like=(p.like||0)-max(0,.03+p.x.dot(n)*(p.rest.x+.021)+p.y.dot(n)*p.rest.y+p.z.dot(n)*p.rest.z)*26}
  towards(plan,point,side)
  // The most natural ways first, but every kind of them once before the next
  // of the same kind.
  for(const p of plan)p.rank=-FROM.dot(p.x)*1.15+p.y.x*.34+p.y.y*.22+p.y.z*.12+p.like
  plan.sort((p,q)=>q.rank-p.rank)
  const seen2=new Map();for(const p of plan){const n=seen2.get(p.kin)||0;seen2.set(p.kin,n+1);p.turn=p.kin==null?0:n}
  plan.sort((p,q)=>p.turn-q.turn||q.rank-p.rank)
  const own=[],line=spec.axis&&V(...spec.axis),wide=spec.r+(spec.as==='sheet'?.022:.009),fist=spec.as==='bar'
  for(let i=0;i<cloud.length;i+=3){
   va.set(cloud[i],cloud[i+1],cloud[i+2]).sub(at);const s=line&&spec.as!=='pinch'?va.dot(line):0
   if(abs(s)<.05&&va.lengthSq()-s*s<wide*wide){va.applyQuaternion(rel);own.push(side<0?-va.x:va.x,va.y,va.z)}
  }
  o.tried=0;o.score=-1e9;o.work={plan,cloud,rel,at,side,own,fist,thin:fist&&spec.own&&spec.r<.012,most:fist?spec.own&&spec.r<.012?30:10:18,solve:fist?null:pincher({cloud,rel,at,side,own,press:spec.as==='sheet'&&seen(spec.face),eye:spec.soft&&spec.as==='sheet'&&seenEye(point,side)})}
 }
 // Try a few ways and keep the one where the fingers meet the knob itself and
 // nothing goes through the board behind it. No time is lost: this runs while
 // the button goes down, a little in every frame.
 function think(o,n){
  if(o?.mate)think(o.mate,n)
  const w=o?.work;if(!w||n<1)return
  let s=null
  const one=p=>{if(w.solve){const a=w.solve(p);a.score=p.rank-a.bad;return a}const a=solve({cloud:w.cloud,q:w.rel,at:w.at,flip:w.side,plan:[p]});a.score+=meets(a,w.own,w.fist)
   // A thin bar lies in bent fingers. A flat hand over it holds nothing.
   if(w.thin)a.score-=max(0,2.1-(a.a[0]+a.a[1]+a.a[2]+a.a[3]+a.a[4]+a.a[5])/2)*3.5
   return a}
  while(n-->0&&o.work){
   const p=w.plan[o.tried++];if(!p||o.tried>w.most){o.work=null;break}
   if(p.rank<o.score)continue
   const a=one(p);if(a.score>o.score){o.score=a.score;s=a}
  }
  const {side,rel,at}=w
  if(s){
   o.a=s.a;o.touched=s.touch
   o.M.compose(s.p,s.q,ONE).premultiply(flips[side<0?1:0]).premultiply(m1.makeRotationFromQuaternion(qa.copy(rel).invert())).premultiply(m2.makeTranslation(at.x,at.y,at.z))
  }
  if(!o.work&&o.spec?.found&&o.spot&&o.touched.filter(Boolean).length<3)palm(o)
 }
 // An edge that no hand closes on is only a flat face after all.
 function palm(o){
  const world=new T.Matrix4(),{root}=o.t;o.spec=null;o.flat=true;o.a=FLAT;o.side=1
  root.matrixWorld.decompose(va,qb,ts);const n=o.face.clone().applyQuaternion(qb),p=o.spot.clone().applyQuaternion(qb).add(va)
  flatOn(p,n,world);root.matrixWorld.decompose(va,qb,ts);o.M.multiplyMatrices(m1.compose(va,qb,ONE).invert(),world)
 }
 const toLocal=(root,p)=>{root.matrixWorld.decompose(va,qb,ts);return p.clone().sub(va).applyQuaternion(qb.invert())}
 const toWorld=(root,p)=>{root.matrixWorld.decompose(va,qb,ts);return p.clone().applyQuaternion(qb).add(va)}
 // Is there a knob, bar or rim here to close a hand on, or only a flat face?
 function local3(t,cloud,p,normal,point){
  root3.copy(t.root.getWorldQuaternion(qb)).invert();const n=normal.clone().applyQuaternion(root3)
  const close=[];let ring=0
  const u=V().crossVectors(n,abs(n.y)<.8?UP:V(1,0,0)).normalize(),v=V().crossVectors(n,u),seen=new Uint8Array(12)
  for(let i=0;i<cloud.length;i+=3){
   va.set(cloud[i]-p.x,cloud[i+1]-p.y,cloud[i+2]-p.z);const d=va.length(),deep=va.dot(n),x=va.dot(u),y=va.dot(v),wide=hypot(x,y)
   if(d<.045)close.push(cloud[i],cloud[i+1],cloud[i+2])
   if(wide>.040&&wide<.062&&abs(deep)<.016)seen[((Math.atan2(y,x)/(2*Math.PI)+1)%1*12)|0]=1
  }
  for(const s of seen)ring+=s
  if(ring>=8||close.length<30)return null
  const {mid,ax}=principal(new Float32Array(close)),r=clamp(ax[1].len/2,.004,.045)
  if(ax[1].len>.10)return null
  return {at:mid,axis:ax[0].d,r,out:n}
 }
 const root3=new T.Quaternion()
 function finger(point,normal,out){
  // The tip of the forefinger meets the point.
  camera.getWorldDirection(Z);X.copy(Z).addScaledVector(normal,-1.1).normalize()
  Y.copy(UP).addScaledVector(X,-X.y).normalize();Z.crossVectors(X,Y)
  basis.makeBasis(X,Y,Z);qa.setFromRotationMatrix(basis).multiply(qb.setFromAxisAngle(X2.set(1,0,0),-.35))
  va.set(.1765,-.010,-.0335).applyQuaternion(qa);out.compose(va.negate().add(point).addScaledVector(normal,.002),qa,ONE);return out
 }
 const FLAT=Float32Array.from([...poses.flat,.12]),POINT=Float32Array.from([...poses.point,.8]),STROKE=Float32Array.from([.10,.20,.12,.11,.22,.13,.13,.24,.14,.17,.26,.15,.10,.14,.55,.25])

 // ── Leaning in ───────────────────────────────────────────────────────
 // An arm is as long as it is. For what lies low or far the head goes along,
 // straight at the place that is touched, so whatever is under the pointer
 // stays there. It keeps clear of walls and boards, and a step ends it.
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,NEAR=.92,FAR=.45
 const bow={way:V(),now:V(),vel:V(),head:V(),for:null,want:0}
 function lean(dt,on){
  const eye=camera.position,{now,vel,way}=bow
  if(!on||calm){bow.want=0;now.set(0,0,0);vel.set(0,0,0);bow.for=null;return}
  let want=0,pace=7.2
  const g=hands.grip,t=hands.held,to=touch&&!touch.kept?touch:g?.dragging&&g.thing.kind==='loose'?g:t?.fetch?t:null
  if(walk.moving){pace=16;bow.for=null}
  else if(to){
   const at=to===touch?touch.anchor:to===g?g.point:t.root.position
   if(bow.for!==to&&!(g&&bow.for===g&&to===touch&&touch.from===g)){bow.for=to;bow.head.copy(eye);way.subVectors(at,eye);bow.far=way.length();way.divideScalar(bow.far||1)}
   // As a drawer comes nearer the head goes back again.
   let far=bow.far;if(to===touch&&right.on)far=min(far,hand3.setFromMatrixPosition((touch.side<0?wantL:wantR).m).distanceTo(eye)+.09)
   // Nor does anyone lean after a door he has walked away from.
   want=to===touch&&far>2.35?0:clamp(far-NEAR,0,FAR);if(to===t)want*=.6
   // Standing close to a wall, a smaller ball may still get away from it.
   if(want>.01&&hands.physics){
    const {sweep,cast}=hands.physics;let free=sweep(eye,way,want+.05,.15);if(free===0)free=sweep(eye,way,want+.05,.08)
    // Nor does canvas behind the head hold it back.
    if(free===0&&!cast(eye,way,.2)){free=sweep(hand3.copy(eye).addScaledVector(way,.12),way,want-.07,.08);if(free)free+=.12}
    if(free!=null)want=min(want,max(0,free-.05))
   }
  }
  if(!want&&!to&&now.lengthSq()<1e-7){now.set(0,0,0);vel.set(0,0,0);return}
  bow.want=want
  // With a thing in the hand the head is back sooner than it went, so whoever
  // puts it down at once finds everything where it was.
  if(t&&!to&&!walk.moving)pace=13
  // A spring without any overshoot, exact for any length of frame.
  const k=exp(-pace*dt)
  for(const c of ['x','y','z']){const goal=way[c]*want,j=now[c]-goal,u=(vel[c]+pace*j)*dt;vel[c]=(vel[c]-pace*u)*k;now[c]=goal+(j+u)*k}
  camera.position.add(now);camera.updateMatrixWorld()
 }
 const hand3=V()

 // ── For the replays ──────────────────────────────────────────────────
 // How far each fingertip is from the drawn surface of what is touched, and
 // how long the arm is. Below nought the flesh is pressed in.
 function probe(){
  const o=touch,out={lean:+bow.now.length().toFixed(3)}
  for(const L of limbs){
   if(!L.on)continue
   const me=o&&(o.side===L.side?o:o.mate?.side===L.side?o.mate:null),row={long:+L.long.toFixed(3),u:+L.u.toFixed(2),bend:Math.round(L.bend*57.3)}
   if(me){
    bodyOf(me,va,qb);const M=new T.Matrix4().compose(va,qb,ONE).invert().multiply(L.group.matrix).multiply(new T.Matrix4().compose(L.hand.root.position,L.hand.root.quaternion,ONE)),at=me.spec?V(...me.spec.at):o.spot
    const c=me.spec?.cloud||surface(me.spec?.part||o.t.root,.003,at,.10),b=new Float32Array(BEADS*4),q=new T.Quaternion(),v=V()
    row.gap=[0,1,2,3,4].map(n=>{const a=L.a;beads(n,...(n===4?[a[12],a[13],0]:[a[3*n],a[3*n+1],a[3*n+2]]),digitFrame(n,a,q),b);let d=1;for(let i=n===4?3:3;i<BEADS;i++){v.set(b[4*i],b[4*i+1],b[4*i+2]).applyMatrix4(M);let e=1;for(let k=0;k<c.length;k+=3)e=min(e,hypot(c[k]-v.x,c[k+1]-v.y,c[k+2]-v.z));d=min(d,e-b[4*i+3])}return Math.round(d*1e4)/10})
    row.as=me.spec?.as||(o.flat?'flat':'found');row.touch=me.touched;row.score=me.score&&+me.score.toFixed(2);row.tried=me.tried
   }
   out[L.side<0?'left':'right']=row
  }
  return out
 }

 wantR.a=REST.a.slice();wantL.a=REST.a.slice()
 const api={
  frame,lean,probe,get bow(){return bow.now},get touching(){return touch},feel:ride.feel,carry:ride.carry,taste:ride.taste,lay,let(t){if(touch?.t===t)touch=null},right,left,appraise,get near(){return near.k},
  // Called by reach.js as things change hands.
  reachTime(t){const d=t.root.position.distanceTo(camera.position);return clamp(.10+max(0,d-.35)*.085,.12,.27)},
  taking(t,busy){gripped=touch?.t===t&&touch.spec&&right.on?{t,u:0,m:null}:null;fling=touch=null;t.ride=null;return ride.begin(t,!!busy)},
  placing(t){placing=t},
  thrown(t,dir){
   const s=t.shaped;if(!s)return
   const sol=s.right||s.left;t.root.updateMatrixWorld(true);place(wantR,s.f.part,sol);fling={age:0,m:wantR.m.clone(),a:sol.a.slice(),dir:dir.clone(),key:'fling'+(++serial),side:sol.side};wantR.a=REST.a.slice()
   const l=sol.side<0?left:right;l.begin(fling.key,.01)
  },
  report(){
   const t=hands.held,s=t?.shaped||hands.grip?.shaped
   const tell=o=>o&&{kind:o.kind,touch:o.touch,score:+o.score.toFixed(2)}
   return {right:right.on?{key:right.key,u:+right.u.toFixed(2),p:right.p.toArray().map(n=>+n.toFixed(3))}:null,left:left.on?{key:left.key,u:+left.u.toFixed(2)}:null,kind:s?.f.kind,fit:s&&{right:tell(s.right),left:tell(s.left),ms:s.ms&&+s.ms.toFixed(1)},near:+near.k.toFixed(2)}
  }
 }
 hands.limbs=api
}
