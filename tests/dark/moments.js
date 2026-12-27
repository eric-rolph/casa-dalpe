// The moments of the trial. Each sets hour, doors and lamp, lets the eye get
// used to it, draws, and gives back a picture with the numbers read from it.
const marks=[.1,.25,.5,.75,1,1.5,2,3,4]
export function moments(d){
 const {V,hour,look,settle,step,draw,read,frame,hole,shot,house,hold,lamp,claim,where,camera,ground,game}=d,door=(id,k)=>house.leaves[id].open(k)
 const put=(shown,...at)=>{hold.shown=shown;hold.on=false;if(at.length){lamp.position.set(...at);lamp.rotation.set(0,.4,0)}d.parts.bail.rotation.x=1.17}
 const seen=()=>{const s=game.daylight.seen();return {eye:+s.eye.toFixed(2),ratio:+s.ratio.toPrecision(3)}}
 // The hand that carries: its back and the first of the sleeve.
 const hand=()=>{const p=V(0,.386,0).applyMatrix4(lamp.matrixWorld).applyMatrix4(camera.matrixWorldInverse),b=[];for(const [x,y] of [[-.07,.05],[.13,-.07]])b.push(V(p.x+x,p.y+y,p.z).applyMatrix4(camera.matrixWorld).toArray());return frame(...b)}
 const reset=()=>{for(const id in house.leaves)house.leaves[id].open(0);put(false);where.room=1;hour(10,12)}
 const take=(boxes={},leave=[])=>{draw();const all=read(undefined,leave),out={...seen(),all,leave};for(const k in boxes)out[k]=read(boxes[k]);return {numbers:out,picture:shot()}}
 // The camera goes in through a door at a walking pace. What counts is the time
 // since the head went in under the lintel.
 function enter(from,to,aim,inside,marks){
  const pictures=[];look(from,[from[0]+(to[0]-from[0]),from[1]-.12,from[2]+(to[2]-from[2])]);settle(3);let t=-1,s=0;const L=Math.hypot(to[0]-from[0],to[2]-from[2])
  for(let i=0;i<900&&marks.length;i++){
   s=Math.min(1,s+1.35/60/L);const p=[0,1,2].map(k=>from[k]+(to[k]-from[k])*s),k=Math.min(1,Math.max(0,s*1.6-.5));look(p,[0,1,2].map(j=>(from[j]+(to[j]-from[j])*1.6)*(1-k)+aim[j]*k));step(1/60)
   if(t<0&&inside(p))t=0;else if(t>=0)t+=1/60
   if(t>=marks[0]){draw();const at=marks.shift();pictures.push([at,{...seen(),...read()},[.5,1,2,4].includes(at)?shot():null])}
  }
  return pictures
 }
 const M={
  // Faggio with the door shut, twelve o'clock in October.
  shut(){reset();look([-3.55,.86,-3.45],[-6.5,-.42,-5.75]);settle();return take()},
  shutSpot(){reset();look([-4.55,.32,-4.6],[-5.75,-.62,-5.85],42);settle();return take()},
  shutUp(){reset();look([-4.0,.78,-5.6],[-6.2,1.25,-4.2]);settle();return take()},
  shutMorning(){reset();hour(10,10.5);look([-3.6,.86,-3.3],[-6.9,.0,-5.6]);settle();return take()},
  cup(){reset();look([-4.35,.12,-4.75],[-4.93,-.33,-5.44],38);settle();return take()},
  open(){reset();door('F.pass.door',1);look([-4.35,.86,-3.2],[-6.6,-.35,-5.6]);settle();return take()},
  out(){reset();door('F.pass.door',1);look([-6.4,.86,-4.6],[-2.7,.35,-3.85]);settle();const b=hole('F.pass.door');return take({},[b])},
  sole(){reset();where.room=4;look([1.35,1.62,-4.3],[3.1,.45,-1.3]);settle();return take()},
  soleDoors(){reset();where.room=4;look([3.3,1.62,-4.5],[.6,.9,-1.8]);settle();return take({},[hole('S.pass.door'),hole('S.pass.slit')])},
  // Lantern in the hand, the last blue before night. The flame is a metre from
  // the wall.
  blue(){reset();hour(10,17.86,3);hold.shown=hold.on=true;look([-6.08,.86,-3.45],[-7.25,.1,-4.75]);for(let i=0;i<3;i++){settle(i?.1:3.5);look([camera.position.x+1-(claim.at.x+7.25),.86,-3.45],[-7.25,.1,-4.75])}settle();const {x,y,z}=claim.at,r=take({wall:frame([-7.25,y+.2,z-.2],[-7.25,y-.2,z+.2]),corner:frame([-7.22,.3,-6.6],[-7.22,-.4,-6.2]),hand:hand()});r.numbers.metre=+(x+7.25).toFixed(2);return r},
  blueRoom(){reset();hour(10,17.86,3);hold.shown=hold.on=true;look([-3.75,.86,-3.4],[-6.6,-.2,-5.6]);settle();return take({hand:hand()})},
  blueCup(){reset();hour(10,17.86,3);put(true,-5.25,-.75,-5.0);look([-4.15,.35,-4.55],[-5.15,-.5,-5.45],50);settle();return take()},
  // The lantern on the floor before the crate: the wall behind it and the place
  // on that wall which the crate hides from the flame.
  blueEdge(){reset();hour(10,17.86,3);put(true,-4.72,-.75,-4.88);look([-4.0,.86,-3.7],[-5.3,-.3,-6.6]);settle();const {x,y,z}=claim.at,k=(-6.62-z)/(-5.42-z),X=x+(-4.93-x)*k;return take({edge:frame([X-.4,-.55,-6.62],[X+.2,-.15,-6.62])})},
  blueDark(){reset();hour(10,17.86,3);look([-3.55,.86,-3.45],[-6.5,-.42,-5.75]);settle();return take()},
  // Night, seen from the meadow through the open door of the long cabin.
  door(){reset();hour(10,19.2,3);door('S.field.door',1);where.room=4;put(true,2.55,.0,-3.1);const x=14.5,z=-2.4;look([x,ground(x,z)+1.635,z],[4.5,.8,-3.4]);settle();const b=frame([4.5,.05,-4.03],[4.5,1.68,-3.27]);return take({door:b,wall:frame([4.5,.3,-3.0],[4.5,1.5,-1.4])})},
  doorNear(){const m=M.door();look([9.2,ground(9.2,-2.2)+1.635,-2.2],[4.3,.55,-3.3],40);settle();return take({door:frame([4.5,.05,-4.03],[4.5,1.68,-3.27]),wall:frame([4.5,.3,-3.0],[4.5,1.5,-1.8])})},
  shutDoor(){reset();hour(10,19.2,3);where.room=4;put(true,2.55,0,-3.1);look([9.2,ground(9.2,-1.2)+1.635,-1.2],[4.3,.75,-2.9],44);settle();return take()},
  hay(){reset();hour(10,19.2,3);where.room=4;put(true,2.25,0,-2.2);look([5.4,ground(5.4,5)+1.635,5],[2.6,1.0,0],44);settle();return take()},
  passage(){reset();hour(10,19.2,3);door('F.pass.door',1);put(true,-4.7,-.75,-4.2);const y=ground(-.7,1.6)+1.635;look([-.7,y,1.6],[-2.75,.15,-3.8],50);settle();return take()},
  nightRoom(){reset();hour(10,19.2,3);hold.shown=hold.on=true;look([-3.75,.86,-3.4],[-6.6,-.2,-5.6]);settle();return take({hand:hand()})},
  nightWalk(){reset();hour(10,19.2,3);hold.shown=hold.on=true;look([8.4,ground(8.4,-.6)+1.635,-.6],[4,.2,-3.2]);settle();return take({hand:hand()})},
  front(){reset();look([13,ground(13,3)+1.635,3],[1,.6,-3]);settle();return take()}
 }
 const go={
  enterFaggio:at=>{reset();door('F.pass.door',1);return enter([-1.25,.86,-3.75],[-4.1,.86,-3.9],[-6.6,-.3,-5.5],p=>p[0]<-2.75,[...at])},
  enterSole:at=>{reset();where.room=4;return enter([-1.15,1.45,-1.5],[1.45,1.62,-2.35],[3.0,.55,-2.0],p=>p[0]>0,[...at])}
 }
 return {marks,names:Object.keys(M),walks:Object.keys(go),moment:n=>M[n](),walk:(n,at=marks)=>go[n](at),reset}
}
