import * as T from 'three'
import {groundwork} from './arrivalGround.js'
import {rolls} from './arrivalRolls.js'
import {crates} from './arrivalCrates.js'
import {props} from './arrivalProps.js'
import {stones} from './arrivalStones.js'
import {cover} from './arrivalCloth.js'
import {stakes} from './arrivalStakes.js'
import {brambles} from './arrivalBrambles.js'
import {fell} from './arrivalFell.js'
import {slab,weathered,dice} from './craft.js'
import {ground} from './world.js'
import {turned} from './clasp.js'

// The first days: crates, bundles, ropes and what lies under the brambles.
// Everything here belongs to one of the arrival stages, or has travelled on
// to the finished camp.
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,E=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a)),READY=turned([0,-1,0],[-.52,.40,-.75],[0,0,1],[.3,.8,.4])
export function arrival(tools){
 const {game,state:s,hands,world,sound}=tools,shop=game.props.shop,{scene}=game
 const field=groundwork({game,state:s,hands,world,sound}),kit={...tools,shop,field}
 hands.reveal=field.reveal // What lives under a stone, for stones elsewhere.
 const {goods}=field,{roll}=rolls(kit),{crate,slates,plank}=crates(kit),make=props(kit)
 const f=()=>s.farm,stage=(...q)=>()=>!!f()&&q.every(([k,a,b=a])=>f()[k]>=a&&f()[k]<=b)
 const packed=stage(['clear',3],['camp',0]),deck=stage(['camp',1]),pitched=stage(['camp',2]),landed=()=>!!f()&&f().camp>=2&&f().cargo<2,last=stage(['cargo',2])
 const settled=()=>!f()||f().cargo>=3,early=()=>!!f()&&f().cargo<3
 const doing=(...ids)=>o=>ids.includes(o.id)
 const G=ground,at=(x,z,y=0)=>[x,G(x,z)+y,z]
 const lying=yaw=>E(0,yaw,0).multiply(E(PI/2,0,PI/2))

 // ── The bell tent, as it came off the mule ───────────────────────────
 const tent={busy:doing('camp')}
 roll('tent canvas',{width:1.24,length:8.6,radius:.18,far:1.02,color:0xd2c199,mass:15,...tent},[[packed,at(6,2.74),0],[deck,[6.965,.191,1.79],-.04]])
 roll('oilcloth roll',{width:1.19,length:5.2,radius:.15,far:.95,color:0x677867,lining:0x8a8668,strap:0x5d3a22,mass:11,...tent},[[packed,at(6.02,2.31),.03]])
 roll('bedroll',{width:.76,length:1.9,radius:.137,core:.022,far:1.5,thick:.03,color:0x9c4326,lining:0xe6d6b4,stripe:{every:3.226,w:.075,color:0x8a3a22},strap:0x4d3524,mass:3.4,sitting:true,opts:{mark:null},...tent},[[pitched,[7.13,.19,1.32],PI]])
 const pole=(id,len,homes,i,r=.026)=>{
  const k=shop.kit(),c=new T.Color([0xb38658,0xc69865,0xa97b4f][i%3])
  k.rod('wood',p=>c.clone().multiplyScalar(.9+.14*Math.sin(p.y*7+i)),[0,.004,0],[0,len-.06,0],r,r*.97,18)
  k.lathe('metal',0xb88a45,[[0,len-.115],[r+.0016,len-.115],[r+.0026,len-.112],[r+.0026,len-.03],[r+.0012,len-.026],[r*.62,len-.022],[r*.6,len],[0,len]],22)
  k.lathe('metal',0xb88a45,[[0,0],[r+.001,0],[r+.0024,.003],[r+.0024,.05],[r,.052]],22)
  for(const y of [.016,.04,len-.1,len-.045])k.add('metal',0x7d5c2c,new T.SphereGeometry(.0028,7,5),[r+.0022,y,0])
  const t=goods(id,k.done('Tent pole'),{material:'wood',mass:1.5,shape:R=>[R.ColliderDesc.capsule(len/2-r,r).setTranslation(0,len/2,0)],hold:[.3,-.9,-.5],gripTurn:E(-.16,0,.1),upright:E(PI/2,0,PI/2),lean:true},homes,{busy:doing('camp'),seat:.45})
  // Seasoned ash with a brass sleeve. Two of them clack like skittles.
  t.knocked=(v,on)=>{if(on==='wood'||on==='stone')hands.knock('brass',on,.18*Math.min(1,v),.2,hands.pan(t.root.position),hands.near(t.root.position))}
  return t
 }
 for(let i=0;i<3;i++)pole('tent pole '+i,1.68,[[packed,at(5.12+.02*i,2.05-.085*i,.03),lying(PI+.012*(i-1))],[deck,[5.86+.09*i,.218,2.0+.02*i],lying(PI/2+.03*(i-1))]],i)
 for(let i=0;i<4;i++)pole('short spar '+i,.86,[[deck,[4.68+.02*(i%2),.215+.0*i,1.84+.075*i],lying(PI+.02*(i-1.5))]],i+1,.021)
 for(let i=0;i<6;i++)peg('packed peg '+i,[[packed,at(6.93+.052*i,2.74+.03*Math.sin(i*14),.02),E(PI/2,0,.1*Math.sin(i*5),'YXZ')],[deck,[6.42+.05*i,.208,2.16+.03*Math.sin(i*14)],E(PI/2,0,.1*Math.sin(i*5),'YXZ')]],i)
 // Hornbeam pegs. Push one into the turf and it stands. The point is ahead.
 function peg(id,homes,i){
  const k=shop.kit(),c=new T.Color([0xa97b4f,0xc69865,0xb38658][i%3])
  k.add('wood',p=>c.clone().multiplyScalar(p.y>.25?1.1:.72+.3*p.y/.25),new T.LatheGeometry([[0,0],[.006,.012],[.0155,.09],[.0165,.2],[.0165,.24],[.0125,.247],[.0125,.257],[.0165,.262],[.0165,.283],[.0135,.29],[0,.291]].map(p=>new T.Vector2(...p)),10).scale(1,1,.82))
  k.ring('cord',0xc2a77c,.0135,.0022,[0,.252,0],[PI/2,0,0],16)
  const t=goods(id,k.done('Tent peg'),{material:'wood',mass:.16,shape:'can',hold:[.17,-.19,-.4],hand:[.2,-.165,-.42],grip:'shaft',gripAt:[0,.19,0],gripAxis:[0,-1,0],gripTurn:READY,upright:E(PI/2,0,PI/2),sign:(h,hit)=>soft(hit)&&hit.distance<2.3?'strike':null},homes,{busy:doing('camp'),seat:.3})
  t.use=hit=>{
   if(!soft(hit)){
    // Boards and stone refuse it.
    if(hit&&!hit.thing&&hit.distance<2.3){hands.knock('wood',hit.surface,.6,.25,hands.pan(hit.point),hands.near(hit.point));t.recoil=.24}
    return
   }
   hands.release(t);t.root.position.set(hit.point.x,hit.point.y-.13,hit.point.z);t.root.quaternion.copy(E(.24*Math.cos(i*3),i,.2*Math.sin(i*5)));t.root.updateMatrixWorld(true);drive(t,true)
   const p=t.root.position,n=hands.near(p),q=hands.pan(p);hands.knock('wood','turf',.7,.3,q,n);sound('soil',.4*n,{pan:q});world.emit('soil',{at:V(p.x,p.y+.14,p.z),n:6,dir:V(0,1,0),speed:.5,spread:.9,size:.8});hands.store(t)
  }
  const soft=hit=>!!hit&&!hit.thing&&['turf','gravel','soil','moss'].includes(hit.surface)&&hit.normal.y>.6
  const plant=()=>{t.root.updateMatrixWorld(true);t.body?.setTranslation(t.root.position,true);t.body?.setRotation(t.root.quaternion,true);t.was=null}
  const drive=(t,v)=>{t.driven=v;t.want=true;plant()}
  t.keep=()=>t.driven?1:0;t.restore=v=>drive(t,!!v);t.driven=!!s.things?.[id]?.[7]
  // A tap with something heavy sends it further in.
  t.knocked=(v,on,by)=>{if(!t.driven||!by?.strikes||t.root.position.y+.291-G(t.root.position.x,t.root.position.z)<.07)return
   t.root.position.y-=.028;t.want=true;plant();sound('soil',.35*hands.near(t.root.position),{pan:hands.pan(t.root.position)});world.emit('soil',{at:V(t.root.position.x,G(t.root.position.x,t.root.position.z)+.01,t.root.position.z),n:3,dir:V(0,1,0),speed:.3,spread:.8,size:.7});hands.shadow();hands.store(t)}
  t.taken=()=>{if(t.driven){drive(t,false);sound('root',.5);world.emit('soil',{at:t.root.position,n:5,dir:V(0,1,0),speed:.4,spread:.8,size:.8})}}
  t.tick=dt=>{if(t.recoil>0){t.recoil-=dt;t.gripTurn=t.recoil>0?E(-.5*Math.sin(t.recoil*13),0,0).multiply(READY):READY}if(t.body&&t.want&&!t.held){t.want=false;t.body.setBodyType(t.driven?hands.physics.R.RigidBodyType.Fixed:hands.physics.R.RigidBodyType.Dynamic,true);t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);t.was=null;hands.physics.touch()}else if(t.held&&t.body?.isFixed())t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true)}
  return t
 }

 // ── The delivery ─────────────────────────────────────────────────────
 const load=scene.getObjectByName('Pack delivery · schist and larch'),chest=scene.getObjectByName('Final box · kitchen tools'),cargo={busy:doing('cargo')}
 const A=crate('larice',{x:.761,z:9,w:.92,h:.46,d:.69,tag:'LARICE 01',seed:1,group:load,when:landed,...cargo})
 const B=crate('lose',{x:1.679,z:8.77,w:.677,h:.4,d:.62,tag:'LOSE 02',seed:4,group:load,when:landed,...cargo})
 const C=crate('cucina',{x:1.536,z:8.884,w:.768,h:.4,d:.52,tag:'CUCINA 03',seed:3,group:chest,when:last,...cargo})
 slates('schist',{x:-.32,z:9.12,yaw:.25,when:landed,...cargo})
 // They lie on two bearers, not on the ground, and stay put until one is drawn.
 for(let i=0;i<6;i++)field.bed(plank('larch board '+i,1.78+.07*Math.sin(i*18),{i},[[landed,at(2.07+.04*Math.sin(i*7),8.25+(i%2-.5)*.168,.125+.033*(i>>1)),lying(.012*Math.sin(i*5))]],{busy:cargo.busy,seat:i<2?.6:.25})).exact=true
 {const k=shop.kit();for(const e of [-1,1])k.box('wood',0x6e4a30,.1,.11,.36,[1.18+e*.6,G(1.18,8.25)+.055,8.25],null,.008);k.done('Bearers under the boards',load).userData.hard=true}

 // ── From the rucksack and the kitchen crate ──────────────────────────
 const [ax,ay,az]=A.nest,[bx,by,bz]=B.nest,[cx,cy,cz]=C.nest
 A.pack(make.nails([[landed,[ax-.24,ay,az+.1],.4],[()=>!!f()&&f().cargo>=2,at(-7.55,7.62),.4]]),landed)
 for(let i=0;i<2;i++)A.pack(plank('offcut '+i,.56,{i:i+2,w:.11,h:.022},[[landed,[ax+.36,ay+.012+i*.024,az-.1+i*.03],lying(.1*i)]],{busy:cargo.busy,seat:.3}),landed)
 const stone=(()=>{const k=shop.kit(),r=dice(8123);k.add('stone',weathered(0xa9a597,r,{h:.17,moss:.5}),slab(.78,.19,.56,r,{cuts:9}));const g=k.done('Resting stone');g.position.set(-3.62,G(-3.62,16.6)-.03,16.6);g.rotation.y=.3;g.userData.hard=true;scene.add(g);field.trace('shade').lay(-3.62,16.6,1.05,.8,.3).show(.9);return g})()
 const sy=stone.position.y+.19
 const camp={gloves:[-11.32,.692,3.86],flask:at(4.72,8.25)}
 make.gloves([[early,[-3.8,sy,16.68],.5],[settled,camp.gloves,1.1]])
 const flaskHomes=[[early,[-3.44,sy,16.56],.4],[settled,camp.flask,.9]]
 make.flask(flaskHomes,flaskHomes)
 // The slates came with the hammer that trims them.
 B.pack(make.hammer([[landed,[bx+.03,by+.012,bz-.05],E(PI/2,0,.5,'YXZ').multiply(E(0,PI/2,0))],[()=>!!f()&&f().cargo>=2,at(-7.12,7.66,.014),E(PI/2,0,1.2,'YXZ').multiply(E(0,PI/2,0))]]),landed)
 const bowl=make.bowl([[last,[cx-.2,cy,cz+.02],0],[settled,[5.75,.884,6.345],0]],[[last,[cx+.01,cy+.004,cz-.07],.9],[settled,[5.98,.884,6.33],2.6]])
 C.pack(bowl,last);C.pack(bowl.spoon,last)
 const rubble=stones({...kit,make}),wild=brambles({...kit,stone:rubble.stone})
 const storm=cover(kit),setting=stakes(kit),wood=fell(kit)
 const post=make.post(-2.45,10.1,{when:()=>true})
 make.coil('hemp coil',[[packed,at(4.96,2.78,.004),.4],[deck,[6.97,.194,2.36],1.1],[()=>!f()||f().camp>=2,at(-2.1,10.5,.004),.3,'wash post right']])
 make.bar([[landed,at(.36,9.62,.004),1.2],[last,at(1.02,9.4,.004),1.9],[settled,[-12.05,.695,4.12],1.45]])
 C.pack(make.stringBag([[last,[cx+.2,cy,cz-.02],.6],[settled,at(-2.8,10.4),0,'wash post left']],{busy:cargo.busy}),last)
 // Clear of the split wood beside the range.
 const wx=.68,wz=2.95,ground0=G(wx,wz)
 make.washing([[settled,at(wx,wz,.004),.5]],[[settled,[wx,ground0+.665,wz],.2]],[[settled,[wx,ground0+.194,wz],1.9]])
 return {field,make,post,A,B,C,rubble,wild,storm,setting,wood}
}
