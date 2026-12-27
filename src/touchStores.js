import * as T from 'three'
import {knock,chime} from './knock.js'
import {ground} from './world.js'
import {groups} from './bodies.js'
import {panelDrive} from './panelDrive.js'
import {V,UP,clamp,lerp,smoothstep,damp,maker,twin,tight,seen} from './yardKit.js'

// What the yard keeps: strapped roof slates, larch boards, the solar panel
// with its crank and pin, jars, herbs, and a caller at the table.
export function stores({game,state:s,hands,world,save,sound,lift,carve,walk,bed,K}){
 const {scene}=game,pan=p=>hands.pan(p),near=p=>hands.near(p)
 const tmp=V(),tmp2=V(),open=()=>!s.farm||s.farm.cargo>=2
 const measure=(mesh,test)=>{const found=[];try{carve(mesh,(b,o)=>{if(test(b))found.push(b.clone());return false})}catch{/* only measuring */}return found}
 const mid=b=>b.getCenter(V()),span=b=>b.getSize(V())
 const inYard=(x0,z0,x1,z1)=>{const out=[];scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.name||!o.geometry.attributes.position)return;const g=o.geometry;g.boundingBox||g.computeBoundingBox();const b=tmpBox.copy(g.boundingBox).applyMatrix4(o.matrixWorld);if(b.min.x>x0&&b.max.x<x1&&b.min.z>z0&&b.max.z<z1)out.push(o)});return out}
 const tmpBox=new T.Box3()

 // ── Roof slates under their straps ───────────────────────────────────
 // The straps are done up tight. Undo both and the slates come off one by one.
 const stacks=[{x:-7.16,z:6.63,n:5},{x:-8.31,z:7.06,n:4}].map((o,i)=>({...o,i,straps:[],slabs:[]}))
 {
  const parts=inYard(-9.2,5.2,-6.3,7.8)
  for(const k of stacks){
   const flat=[]
   for(const m of parts)for(const b of measure(m,b=>{const c=mid(b),d=span(b);return d.x>.6&&d.y<.12&&d.z>.5&&Math.abs(c.x-k.x)<.2&&Math.abs(c.z-k.z)<.2}))flat.push({m,b,y:mid(b).y})
   flat.sort((a,b)=>b.y-a.y)
   flat.slice(0,k.n).forEach(({m,b},j)=>{
    const c=mid(b),root=carve(m,x=>mid(x).distanceTo(c)<.003,{name:'Roof slate'})
    const t=hands.loose(`roof slate ${k.i+1}.${j+1}`,root,{material:'slate',mass:8,size:.7,hold:[.02,-.5,-.72],when:open,shape:tight(.97),seat:{dark:.72,wide:1.06}})
    t.stack=k;t.tap=()=>{if(!t.bed||k.straps.every(p=>p.off)){sound('schistLift',.5,{pan:pan(t.root.position)});return false}tug(k);return true}
    t.placed=(o,surface)=>{sound('schist',.55,{pan:pan(t.root.position)});if(/turf|soil/.test(surface||''))world.emit('dust',{at:t.root.position,n:5,dir:UP,speed:.3,spread:1})}
    t.knocked=v=>{if(v>1.2)chime(720+90*j,.05,'pan',pan(t.root.position),near(t.root.position))}
    bed.add(t,{reach:0});k.slabs.push(t)
   })
   const hide=parts.filter(m=>m.material.name==='strap').map(m=>[m,measure(m,b=>{const c=mid(b);return Math.abs(c.x-k.x)<.45&&Math.abs(c.z-k.z)<.55})]).filter(o=>o[1].length)
   for(const side of [-1,1]){
    let root=null
    for(const [m,list] of hide){
     const mine=list.filter(b=>Math.sign(mid(b).x-k.x)===side);if(!mine.length)continue
     root=carve(m,b=>mine.some(o=>mid(o).distanceTo(mid(b))<.003),{name:'Slate strap'});break
    }
    if(!root)continue
    // Undone, it lies in a loose loop beside the pallet.
    const m=maker(game,610+k.i*2+side),g=new T.Group(),x=k.x+side*.17+(k.i?-.05:.04),z=k.z+.62,y=ground(x,z)
    m.pipe([[-.3,.012,.02],[-.16,.05,.07],[.02,.018,.05],[.2,.012,-.02],[.24,.02,-.13],[.08,.045,-.15],[-.1,.03,-.06],[-.02,.014,.09],[.17,.012,.16],[.33,.012,.1]],.0175,{c:0x5d3522,kind:'skin',edges:10,n:60,flat:.24,wear:.4})
    m.board(.05,.012,.036,{c:0x77736a,kind:'iron',at:[-.3,.014,.02],turn:[0,.2,0],edge:.004,wear:.6});m.done(g,'Loose strap');g.position.set(x,y,z);g.rotation.y=side*.4;scene.add(g)
    const p={off:false,wag:0,root,g}
    p.t=hands.press(`slate strap ${k.i+1}${side<0?'a':'b'}`,root,{material:'cloth',size:.3,cursor:'open',when:open,shape:R=>{const b=new T.Box3().setFromObject(root),i=root.matrixWorld.clone().invert(),c=mid(b).applyMatrix4(i),d=span(b);return [R.ColliderDesc.cuboid(.034,d.y/2+.014,d.z/2+.03).setTranslation(c.x,c.y,c.z)]},sign:()=>p.off?null:'open',
     keep:()=>+p.off,restore(v){p.off=!!v;p.show=null},tap(){if(!p.off)undo(p,k);return true},act(){if(!p.off)undo(p,k)}})
    p.l=hands.press(`loose strap ${k.i+1}${side<0?'a':'b'}`,g,{material:'cloth',size:.3,cursor:'open',when:()=>open()&&p.off,shape:R=>[R.ColliderDesc.cuboid(.32,.03,.17).setTranslation(0,.03,0)],sign:()=>home(k)?'open':null,tap(){if(home(k))redo(p,k);else{p.kick=1;sound('cloth',.25)}return true},act(){p.l.tap()}})
    g.children[0].userData.soft=true;k.straps.push(p)
   }
  }
 }
 const home=k=>k.slabs.every(t=>t.bed||t.root.position.distanceTo(t.home.p)<.05)
 function tug(k){for(const p of k.straps)if(!p.off)p.wag=1;sound('strain',.4,{pan:pan(k.slabs[0].root.position)})}
 function undo(p,k){p.off=true;p.fall=0;sound('tie',.5);knock('iron','slate',.3,.8,pan(p.g.position),near(p.g.position));hands.store(p.t);hands.sync()}
 function redo(p,k){p.off=false;p.show=null;p.wag=.6;sound('tie',.5);sound('strain',.35);hands.store(p.t);hands.sync()}
 function straps(dt){
  for(const k of stacks)for(const p of k.straps){
   if(p.show!==p.off&&p.fall==null){p.show=p.off;p.root.visible=open()&&!p.off;p.t.body?.setEnabled(!p.off)}
   if(p.fall!=null){
    p.fall+=dt*3.2;const u=Math.min(1,p.fall);p.root.scale.y=1-.8*u*u;p.g.scale.setScalar(.4+.6*smoothstep(u,.3,1));if(u>=1){p.fall=null;p.root.scale.y=1;sound('cloth',.3,{pan:pan(p.g.position)});hands.shadow()}
   }
   if(p.wag>.01){p.wag=damp(p.wag,0,6,dt);p.x??=p.root.position.x;p.root.position.x=p.x+.006*p.wag*Math.sin(world.now*42);if(p.wag<=.01)p.root.position.x=p.x}
  }
 }

 // ── Larch boards ─────────────────────────────────────────────────────
 const boards=[]
 {
  const all=[];for(const m of inYard(-13.6,3.3,-9.5,4.75))for(const b of measure(m,b=>{const d=span(b);return d.x>2&&d.y>.05&&mid(b).y>.6}))all.push({m,b})
  all.sort((a,b)=>mid(a.b).z-mid(b.b).z).forEach(({m,b},i)=>{
   const c=mid(b),root=carve(m,x=>mid(x).distanceTo(c)<.003,{name:'Larch board'})
   const t=hands.loose('spare board '+(i+1),root,{material:'wood',mass:4.2,size:.75,hold:[.42,.2,.86],gripTurn:new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2+.05,.04)),when:open,shape:'box',seat:{dark:.62,wide:1.03,grow:.015},
    // Laid across two things it makes a bench.
    sign:()=>bench(t)?'sit':null,act(h){if(!bench(t))return hands.tap({thing:t});const p=h?.point||t.root.position;hands.sit({x:p.x,z:p.z,yaw:walk.data.yaw+Math.PI,eye:clamp(t.root.position.y-ground(p.x,p.z)+.72,.9,1.35)});sound('wood',.3);t.root.position.y-=0}})
   t.placed=()=>sound('pallet',.35,{pan:pan(t.root.position)});bed.add(t,{reach:0});boards.push(t)
  })
 }
 const bench=t=>{if(t.held||t.bed)return false;const p=t.root.position,h=p.y-ground(p.x,p.z);tmp.set(0,1,0).applyQuaternion(t.root.quaternion);return Math.abs(tmp.y)>.94&&h>.2&&h<.75}

 const {G,wind,setPin,solar}=panelDrive({game,state:s,hands,world,save,sound})

 // ── Preserves ────────────────────────────────────────────────────────
 // Each jar on the shelf can be held to the light, turned, and opened.
 const cellar=game.conserva,row=i=>cellar.base.localToWorld(V(-.807+i*.201,1.283,-.298))
 const jars=[0,1,2].map(i=>{
  const g=new T.Group(),box=new T.Box3(V(-.078,0,-.078),V(.078,.2,.078));g.name='Jar of preserves';g.position.copy(row(i));scene.add(g)
  const t=hands.loose('preserve jar '+(i+1),g,{material:'glass',mass:.7,size:.22,box,grip:'two',when:()=>(s.jars||[]).slice(-3)[i]!=null,work:k=>k.kind!=='conserve',shape:R=>[R.ColliderDesc.cylinder(.095,.068).setTranslation(0,.096,0)],seat:{dark:.55},
   sign:'shake',use(){t.turn=1;sound('bowl',.12);chime(1500,.05,'glass',pan(g.position))},
   tick(dt){t.turn=damp(t.turn||0,0,2.4,dt);if(t.held&&t.turn>.02){g.position.lerp(tmp.copy(game.camera.position).addScaledVector(game.camera.getWorldDirection(tmp2),.42).addScaledVector(UP,-.1),t.turn);g.rotateY(Math.sin(t.turn*Math.PI*2)*.6*t.turn);g.updateMatrixWorld(true)}}})
  t.placed=()=>chime(1700+140*i,.05,'glass',pan(g.position),near(g.position))
  return bed.add(t,{reach:0})
 })
 const stock=cellar.update
 cellar.update=st=>{stock(st);shelve()}
 function shelve(){
  const own=hands.task?.kind==='conserve',shown=cellar.base.children.filter(o=>o.isGroup&&(o.visible||o.userData.lent)&&Math.abs(o.position.y-1.283)<.02&&Math.abs(o.position.z+.298)<.02)
  for(const o of cellar.base.children)if(o.userData.lent){o.visible=own&&o.userData.now}
  jars.forEach((t,i)=>{
   const src=shown.find(o=>o.visible&&Math.abs(o.position.x-(-.807+i*.201))<.02);if(!src)return
   if(t.src!==src){t.src=src;t.root.clear();const c=twin(src,'Jar of preserves');c.position.set(0,0,0);c.quaternion.identity();t.root.add(c)}
   for(const o of cellar.base.children)if(o.userData.lent&&Math.abs(o.position.x-src.position.x)<.02)o.userData.now=false
   src.userData.lent=src.userData.now=true;src.visible=own
  })
 }
 shelve()

 // ── Herbs and spices ─────────────────────────────────────────────────
 // They are only hung up once the settlement has a rail, so they join late.
 const herbs={},done=new Set()
 function late(){
  const rail=scene.getObjectByName('Larch herb rail'),hung=rail?.children.find(o=>o.name==='Mountain herbs'),shelf=scene.getObjectByName('Painted spice cupboard')
  if(!done.has(1)&&hung?.visible&&rail.visible&&hung.children.length){
   done.add(1);rail.updateWorldMatrix(true,true)
   for(let j=0;j<6;j++){
    const x=2.054+(j-2.5)*.271,at=V(x,1.794-(.079+.024*Math.sin(j*17))+.03,2.099)
    let root;try{root=lift([x-.133,.96,1.9,x+.133,1.98,2.3],{name:'Bunch of herbs',within:hung,pivot:at.clone(),most:90000})}catch{continue}
    const peg=hands.peg('herb hook '+(j+1),at,{r:.16,material:'wood',when:()=>seen(hung)})
    const t=hands.loose('herb bunch '+(j+1),root,{material:'straw',mass:.12,size:.3,hold:[.15,-.05,-.42],hang:V(0,0,0),startPeg:peg,hangLength:.3,sail:.8,when:()=>seen(hung),sign:'shake',use(){t.shaken=1;sound('leaves',.4);world.emit('leaf',{at:t.root.position,n:4,dir:V(0,-1,0),speed:.3,spread:.8,size:.4})},seat:{wide:.6},
     tick(dt){t.shaken=damp(t.shaken||0,0,5,dt);if(t.held&&t.shaken>.02){t.root.rotateZ(.3*t.shaken*Math.sin(world.now*30));t.root.updateMatrixWorld(true)}}})
    t.crop='herbs';herbs[j]=t
   }
   hands.sync()
  }
  if(!done.has(2)&&shelf?.visible&&shelf.children.length){
   done.add(2);shelf.updateWorldMatrix(true,true)
   for(let j=0;j<6;j++){
    const c=shelf.localToWorld(V((j-2.5)*.168,1.42,.067)),b=new T.Box3()
    for(const u of [-.074,.074])for(const w of [-.078,.078])for(const y of [1.417,1.68])b.expandByPoint(shelf.localToWorld(V((j-2.5)*.168+u,y,.067+w)))
    let root;try{root=lift([b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z],{name:'Spice jar',within:shelf,pivot:c,most:90000})}catch{continue}
    const t=hands.loose('spice jar '+(j+1),root,{material:'ceramic',mass:.4,size:.24,hold:[.15,-.2,-.4],when:()=>seen(shelf),shape:R=>[R.ColliderDesc.cylinder(.1,.064).setTranslation(0,.1,0)],seat:{dark:.5},sign:'shake',
     use(){t.shaken=1;sound('sprinkle',.4);world.emit('dust',{at:tmp.copy(t.root.position).setY(t.root.position.y+.02),n:5,dir:V(0,-1,0),speed:.3,spread:.35,color:[0xb8902e,0x8a3d1c,0x6a7a3a][j%3],size:.5});const h=hands.hover?.thing;if(h?.vessel)h.vessel.wave=.5},
     tick(dt){t.shaken=damp(t.shaken||0,0,3.2,dt);if(t.held&&t.shaken>.02){t.root.rotateX(-1.9*Math.min(1,t.shaken*1.6));t.root.position.y+=.012*Math.sin(world.now*26)*t.shaken;t.root.updateMatrixWorld(true)}}})
    bed.add(t,{reach:0})
   }
   hands.sync()
  }
 }

 // ── A caller at the table ────────────────────────────────────────────
 // Hold something out and it is taken, looked over and thanked for.
 const seat=new T.Group(),seatAt=V(5.55,0,6.927);seat.name='Caller';seat.position.copy(seatAt);scene.add(seat)
 const someone=()=>(game.props.visitorAtTable??-1)>=0,H={t:-1}
 // Head, chest, arms, lap and satchel. Nothing is taken through a person.
 const limb=(R,a,b,r)=>{const d=V(...b).sub(V(...a)),l=d.length();return R.ColliderDesc.capsule(l/2,r).setTranslation((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2).setRotation(new T.Quaternion().setFromUnitVectors(UP,d.divideScalar(l)))}
 const caller=hands.press('caller',seat,{kind:'person',alive:true,material:'cloth',size:.8,reach:2.3,get cursor(){return hands.held?'open':'tap'},box:new T.Box3(V(-.3,.7,-.3),V(.3,1.5,.2)),
  shape:R=>[limb(R,[0,.7,-.025],[0,.95,-.025],.225),R.ColliderDesc.ball(.166).setTranslation(0,1.3,-.095),limb(R,[-.1,1.03,-.01],[.1,1.03,-.01],.14),R.ColliderDesc.cylinder(.075,.24).setTranslation(0,.555,.0),
   ...[-1,1].flatMap(k=>[limb(R,[.205*k,.985,-.128],[.265*k,.906,-.31],.098),limb(R,[.265*k,.906,-.31],[.22*k,.95,-.45],.086),limb(R,[.22*k,.95,-.45],[.056+.1*k,.95,-.575],.066),limb(R,[.11*k,.565,-.16],[.13*k,.53,-.36],.092),limb(R,[.13*k,.5,-.37],[.13*k,.09,-.4],.065),limb(R,[.15*k,.085,-.35],[.16*k,.075,-.6],.08)]),
   // Nobody reaches between her chin and her cup either.
   limb(R,[0,1.1,-.2],[.05,1.02,-.56],.085),R.ColliderDesc.ball(.112).setTranslation(.056,.955,-.632),R.ColliderDesc.cuboid(.145,.165,.105).setTranslation(-.45,.643,.0),
   // Aldo's cap stands higher than a bonnet or a parting.
   R.ColliderDesc.ball(.142).setTranslation(0,1.378,-.095).setEnabled(false)],
  accepts:t=>t.mass<2.6&&t!==share.poker?'open':null,accept(t){give(t)},tap(hit){if(hands.held)give(hands.held);else greet();return true}})
 const share={}
 function give(t){
  const from=tmp.set(5.36,1.3,6.42),h=hands.cast(from,V(0,-1,0),1,{skip:caller});if(!h)return false
  const soup=!!t.vessel&&t.vessel.level>.05;hands.setDown({...h,distance:1})
  if(!scene.userData.breadVisit){H.v=scene.userData.breadVisit={slide:0,seconds:0,soup,handed:true};H.t=0;H.sip=soup?t:null}
  sound('cloth',.35,{pan:pan(seatAt)})
 }
 // A hand on the arm is answered with a look and a nod.
 function greet(){
  const c=game.camera.position;scene.userData.greet={age:0,yaw:clamp(Math.atan2(seatAt.x-c.x,seatAt.z-.12-c.z),-1.15,1.15)}
  sound('cloth',.22,{pan:pan(seatAt)})
 }
 function guest(dt){
  const on=someone()&&!hands.task,body=caller.body
  // Arms and lap stop the pointer. Only the chest and the head stop a thrown
  // crust, so nothing on the table is pushed aside when she sits down.
  if(body&&H.body!==body){H.body=body;for(const c of caller.colliders.slice(4))c.setCollisionGroups(groups(['moving'],['held']))}
  if(body&&body.isEnabled()!==on){body.setEnabled(on);hands.physics.touch()}
  const who=game.props.visitorAtTable;if(body&&(H.who!==who||H.of!==body)){H.who=who;H.of=body;caller.colliders.at(-1).setEnabled(who===1);hands.physics.touch()}
  const hi=scene.userData.greet;if(hi&&(hi.age+=dt)>2.6)delete scene.userData.greet
  if(H.t<0)return
  H.t+=dt;if(H.v)H.v.seconds=H.t
  if(H.sip&&H.t>1.9&&!H.drunk){H.drunk=true;sound('sip',.3,{pan:pan(seatAt)});world.add(H.sip,-.18)}
  if(H.t>2.5){H.t=-1;H.drunk=false;if(scene.userData.breadVisit===H.v)delete scene.userData.breadVisit;H.v=null}
 }

 K.marks([{x:-7.14,z:6.65,w:.75,d:.62,color:0x2e2a22,k:.45,soft:1},{x:-8.28,z:7.1,w:.75,d:.62,color:0x2e2a22,k:.45,soft:1},{x:-11.4,z:4,w:1.6,d:.62,color:0x332818,k:.4,soft:1},{x:8.6,z:4.95,w:1.1,d:.4,color:0x4a3a22,k:.4,soft:1}],open)
 let slow=0
 return {stacks,boards,jars,share,G,wind,setPin,
  tick(dt){straps(dt);solar(dt);guest(dt);if((slow-=dt)<0){slow=1;late();const own=hands.task?.kind==='conserve';if(own!==H.own){H.own=own;shelve()}}}}
}
