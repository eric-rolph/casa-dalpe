import * as T from 'three'
import {ground,pastureAt,snowAt,path,brushed} from './landscape.js'
import {V,limb,matter,mesh,stuff,paint,merge,dice} from './wildModels.js'
import {tone,breath} from './sound.js'
import {slope} from './touchTrail.js'

// Boughs that hang into the way. They give under a hand or a shoulder, swing
// back past where they started and let go of whatever the weather left on them.
const {sin,cos,min,max,abs,PI,hypot,floor,random}=Math,TAU=PI*2,{clamp,lerp}=T.MathUtils,UP=V(0,1,0)
const rand=(a,b)=>a+random()*(b-a)

export function boughs(wild){
 const {hands,world,sound,scene,game}=wild,near=p=>hands.near(p),pan=p=>hands.pan(p),all=[],lively=new Set()
 function register(o,i){
  o.pull=V();o.vel=V();o.sheds=0
  const root=new T.Group();root.name='Bough glow';root.position.set(o.x,o.y,o.z);scene.add(root)
  o.t=hands.press('bough '+(i+1),root,{material:'paper',size:.2,reach:2.5,cursor:'open',sign:'shake',shape:R=>[R.ColliderDesc.ball(o.r||.17)],
   act(){wakeUp(o);const d=hands.camera.getWorldDirection(V());o.vel.addScaledVector(d,1.5).y-=1.6;rustle(o,.7);drop(o,.7);wild.startle?.(root.position,.7);o.t.down=0},
   rub(dx,dy){wakeUp(o);o.held=true;const m=hands.camera.matrixWorld;o.pull.addScaledVector(side.setFromMatrixColumn(m,0),dx*.0034).addScaledVector(side.setFromMatrixColumn(m,1),-dy*.0034).clampLength(0,.44);if(abs(dx)+abs(dy)>5&&random()<.16)rustle(o,.2)}})
  all.push(o)
 }
 const side=V(),wakeUp=o=>{if(o.shared)for(const q of lively)if(q!==o&&q.shared){q.pull.set(0,0,0);q.vel.set(0,0,0);q.apply(q.pull);lively.delete(q)}lively.add(o)}
 const rustle=(o,v)=>{const p=o.t.root.position,dry=o.kind==='beech'?world.sky().index!==1:false;if(dry)sound('leaves',v*.42*near(p),{pan:pan(p)});breath(o.kind==='fir'?3600:2600,.05*v*near(p),.28,0,.8,pan(p))}
 function drop(o,k){
  if(hands.time<o.sheds)return;o.sheds=hands.time+.3
  const p=V(o.x,o.y+.06,o.z),w=world.sky(),box=V(.34,.12,.34),floorY=pastureAt(o.x,o.z)
  if(w.snow>.38&&o.bare!==wild.s.day){
   o.bare=wild.s.day;o.cap&&(o.cap.visible=false);world.emit('snow',{at:p,n:70,box,dir:V(0,-1,0),speed:.2,spread:.6,size:.45});sound('snow',.6*near(p),{pan:pan(p)})
   setTimeout(()=>{for(let i=0;i<3;i++){const X=o.x+rand(-.3,.3),Z=o.z+rand(-.3,.3);world.mark('flour',V(X,pastureAt(X,Z)+snowAt(X,Z)+.01,Z),slope(X,Z,.1),rand(.05,.1),0xd3dfea)};sound('snow',.3*near(p),{pan:pan(p)})},420)
  }else if(w.rain||w.fog){if(o.dry>hands.time&&!w.rain)return;o.dry=hands.time+40;world.emit('drop',{at:p,n:floor(40*k),box,speed:.1});breath(3800,.06*k*near(p),.4,.2,.6,pan(p))}
  else if(o.kind==='beech'&&w.index===0){wild.fling?.(p,floor(6*k),V(0,.2,0),.6);if(random()<k)wild.leaf?.(p,V(0,.1,0))}
  else if(o.kind==='fir')world.emit('leaf',{at:p,n:floor(12*k),box,color:w.index===0&&!o.evergreen?0xd09a30:0x3f5a30,size:.24,speed:.1})
 }

 // ── Branches of the trees beside the trail ──
 // One limb each on the few that stand near enough, turned toward the way.
 const sites=[];for(const t of wild.trees){
  if(sites.length>7||path(t.x,t.z)>(t.kind==='beech'?3.2:4.6)||sites.some(o=>hypot(o.x-t.x,o.z-t.z)<4)||t.r<.09)continue
  const d0=path(t.x,t.z),L=clamp(d0*.7,1.45,2.05);let a=0,best=99;for(let k=0;k<TAU;k+=.13){const X=t.x+cos(k)*L*.95,Z=t.z+sin(k)*L*.95,q=abs(path(X,Z)-.95)+(wild.crowds(X,Z,-.15)?.6:0)+(game.blocked(X,Z,.1)?1:0);if(q<best){best=q;a=k}}
  sites.push({...t,a,L})
 }
 sites.forEach(({x,z,r,kind,a,L,tone},i)=>{
  const larch=kind!=='beech'
  const c=cos(a),q=sin(a),reach=L*.72,X=x+c*(r*.7+reach),Z=z+q*(r*.7+reach),y=max(ground(X,Z)+1.36,ground(x,z)+1.15)
  const root=new T.Group();root.name='Branch in reach canopy glow';root.position.set(x+c*r*.7,y,z+q*r*.7);root.rotation.y=-a;scene.add(root)
  const tug={value:new T.Vector4(0,0,0,1/(L*L))},bark=matter({kind:'scale',scale:130,grain:.4,bump:.002,rough:.92,frost:1,spring:tug}),leaf=matter({scale:190,grain:.2,bump:.0004,rough:.66,side:T.DoubleSide,glow:.6,frost:1,spring:tug})
  const wood=mesh(new T.BufferGeometry(),bark,'Branch canopy'),green=mesh(new T.BufferGeometry(),leaf,'Branch canopy leaves');root.add(wood,green)
  for(const m of [wood,green]){m.userData.soft=true;m.customDepthMaterial=undefined}
  let season=-1
  const o={x:X,y:y+(larch?-.05:.06),z:Z,kind:larch?'fir':'beech',r:.2,evergreen:kind==='spruce',
   apply(p){tug.value.x=(p.x*c+p.z*q)*1.9;tug.value.z=(-p.x*q+p.z*c)*1.9;tug.value.y=p.y*1.9},
   season(k){if(k===season)return;season=k;const g=limb(i+3,{length:L,kind,season:k,tone});wood.geometry.dispose();wood.geometry=g.wood;green.visible=!!g.green;if(g.green){green.geometry.dispose();green.geometry=g.green}hands.shadow()},root}
  // Snow lies along the wood until it is shaken.
  o.lie=()=>{if(o.cap)return;const n=dice(i+90),list=[];for(let j=0;j<15;j++){const t=.08+.84*j/15,e=larch?.1*sin(t*2.6)-.24*t*t:.16*t-.17*t*t*t+.012*sin(t*16),g=new T.SphereGeometry(1,9,6,0,TAU,0,PI/2);g.scale(L*.047,n(.012,.021),.018*(1.2-t)+n(.004,.01));g.translate(L*t*(1-.05*t),e+.013*(1-t*.7),.12*t*t*((i+3)%2?1:-1));list.push(paint(g,0xe8eff5))}o.cap=mesh(merge(list),matter({scale:120,grain:.07,bump:.0018,rough:.93,wet:0,glow:.35,spring:tug}),'Snow on the branch canopy',false);o.cap.userData.soft=o.cap.userData.trim=true;root.add(o.cap)}
  register(o,all.length)
 })
 // ── The long arms of the big trees that reach down far enough ──
 const low=[]
 for(const m of wild.pasture.children)if(m.name==='Meadow · Canopy'){
  const {position:p,uv,flex}=m.geometry.attributes
  for(let i=0;i<p.count;i++){
   if(uv.getY(i)<.5||!flex.getX(i))continue
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(x<-29||x>9||z<3||z>34)continue
   const d=path(x,z);if(d>1.7)continue;const h=y-ground(x,z);if(h<.9||h>2.2)continue
   const o=low.find(b=>hypot(b.x-x,b.z-z)<1.3);if(o){o.n++;if(h<o.h)Object.assign(o,{x,y,z,h})}else low.push({x,y,z,h,n:1,shared:true,kind:uv.getX(i)%.5<.375?'fir':'beech'})
  }
 }
 for(const o of low.filter(b=>b.n>4&&!all.some(q=>hypot(q.x-b.x,q.z-b.z)<1.2)).slice(0,6)){o.apply=p=>{brushed.bough.set(o.x,o.y,o.z,.62);brushed.pull.copy(p);if(p.lengthSq()<1e-7)brushed.bough.y=-99};register(o,all.length)}

 // Anything thrown into the leaves sets them moving as well.
 wild.shake=(p,power)=>{for(const o of all)if(hypot(o.x-p.x,o.z-p.z)<.8&&abs(o.y-p.y)<.7){wakeUp(o);o.vel.add(V(rand(-1,1),rand(-.9,.2),rand(-1,1)).multiplyScalar(power*1.7));rustle(o,min(1,power));drop(o,min(1,power));return}}
 let peek=0,look=0;const flex=V()
 world.rules.push((dt,t,on)=>{
  const w=hands.walk.data,g=hands.grip,sky=world.sky(),pace=hypot(w.vx,w.vz)
  if((look-=dt)<0){look=.4;for(const o of all){const d=hypot(o.x-w.x,o.z-w.z);o.near=d<9;if(o.root){o.root.visible=d<26;if(d<26)o.season(sky.index);if(sky.snow>.38&&o.bare!==wild.s.day){o.lie();o.cap.visible=true}else if(o.cap)o.cap.visible=false}}}
  for(const o of all){
   if(!o.near)continue
   // A shoulder pushes it along and lets it go.
   const dx=o.x-w.x,dz=o.z-w.z,d=hypot(dx,dz)
   if(on&&d<.5&&pace>.25&&!w.location){if(!o.pushed){o.pushed=true;rustle(o,.4)}wakeUp(o);const k=(.5-d)*.85;o.pull.x+=(w.vx/pace*k-o.pull.x)*min(1,dt*7);o.pull.z+=(w.vz/pace*k-o.pull.z)*min(1,dt*7);o.shoulder=true}
   else{if(o.pushed&&d>.62){o.pushed=false;drop(o,.8);rustle(o,.5);wild.startle?.(o.t.root.position,.4)}o.shoulder=false}
   if(o.root&&!lively.has(o)){const a=world.wind(o.t.root.position);if(a.power>.15){flex.set(a.x*.035*(1+.5*sin(t*2.1+o.x)),.014*sin(t*1.6+o.z)*a.power,a.z*.035*(1+.5*sin(t*1.7+o.z)));o.pull.lerp(flex,min(1,dt*2.4));o.apply(o.pull)}}
  }
  for(const o of lively){
   if(o.held&&g?.thing!==o.t){o.held=false;const k=o.pull.length()/.44;if(k>.18){rustle(o,k);drop(o,k);breath(700,.08*k,.16,0,.7,pan(o.t.root.position));wild.startle?.(o.t.root.position,.6)}}
   if(!o.held&&!o.shoulder){const n=max(1,Math.ceil(dt/.01)),h=dt/n,stiff=o.root?74:120;for(let i=0;i<n;i++){o.vel.addScaledVector(o.pull,-stiff*h).multiplyScalar(Math.exp(-2.3*h));o.pull.addScaledVector(o.vel,h)}o.pull.clampLength(0,.46);if(o.pull.lengthSq()<2e-5&&o.vel.lengthSq()<2e-4){lively.delete(o);if(!o.root)o.pull.set(0,0,0)}}
   else o.vel.set(0,0,0)
   o.apply(o.pull)
  }
  if((peek-=dt)>0)return;peek=.04
  for(const o of hands.physics?.awake||[]){
   if(o.carried||o.held||!o.body||(o.brushed||0)>t)continue
   const v=o.body.linvel();if(hypot(v.x,v.y,v.z)<2.4)continue
   const p=o.root.position;for(const b of all)if(hypot(b.x-p.x,b.y-p.y,b.z-p.z)<.42){o.brushed=t+1;wild.shake(p,min(1.2,.3+o.mass));o.body.setLinvel({x:v.x*.7,y:v.y*.7,z:v.z*.7},true);break}
  }
 })
 wild.boughs=all
}
