import {recordedMotion} from '../sound.js'

// The engine owns the audio context and all the clips. The brook belongs to
// the valley. Here only the little jet at the nearest open outlet is audible.
const {max,min,abs}=Math
export function voice(clip,hands){
 const track=recordedMotion(clip)
 let playing=false
 return function(gain,p,rate){
  if(gain>.00025){
   playing=track.move(gain,hands.pan?.(p)??0,rate)||playing
  }else if(playing){track.stop();playing=false}
 }
}
function fall(distance2,r){
 const k=max(0,1-distance2/(r*r))
 return k*k/(1+.26*distance2)
}

// In Sole two rooms share exactly the same x,z. The upper floor and the
// threshold stop the radiant heat. The sound still carries through a door.
export function shelter(game,plan,at,roots,w){
 const {camera,hands}=game,{s}=w,ear=camera.position
 const [sx,sy,sz]=at.stove
 let c=plan.sole
 const field={heat:0,fireGain:0,waterGain:0,waterAt:''}
 const fire=voice('fire',hands),water=voice('pour',hands)
 function low(x,y,z){
  const b=c.rooms.low.box
  return x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&y>=c.floors[0]-.01&&y<c.floors[1]-c.deck
 }
 function heatAt(x,y,z){
  if(!low(x,y,z)||!w.warm())return w.rooms.heatAt(x,y,z)
  const d=(x-sx)**2+(y-sy-.46)**2+(z-sz+.26)**2
  return (s.fire===2?1:.45)*(.24+.76/(1+.62*d))
 }
 function tick(){
  const {x,y,z}=ear,inRoom=low(x,y,z),inside=inRoom||!!game.walk?.data?.room
  field.heat=heatAt(x,y,z)
  const door=c.open['S.pass.stable-2']
  // At the open stable threshold the fire reaches the passage, falling
  // away either side of the opening. Brickwork carries much less.
  const nearDoor=x<c.rooms.low.box[0]&&y<c.floors[1]-c.deck&&door?.leaf==='hole'
  const pass=inRoom?1:nearDoor?.05+.38*max(0,1-abs(z-door.at)/1.3):inside?.095:.045
  field.fireGain=w.warm()?(s.fire===2?.117:.045)*pass*fall(ear.distanceToSquared(roots.stove.position),7):0
  fire(field.fireGain,roots.stove.position,s.fire===2?1:.86)
  const wet=w.runs()&&s.flow,branch=w.branch()
  let nearest=s.source?'spring':'',d=nearest?ear.distanceToSquared(roots.spring.position):Infinity
  if(wet){
   const a=ear.distanceToSquared(roots.tap.position)
   if(a<d){nearest='tap';d=a}
  }
  if(branch){
   const a=ear.distanceToSquared(roots.basin.position)
   if(a<d){nearest='basin';d=a}
  }
  field.waterGain=(inside?.095:1)*(nearest==='tap'?.082:.057)*fall(d,6.8)
  field.waterAt=field.waterGain>.00025?nearest:''
  water(field.waterGain,roots[nearest]?.position,nearest==='spring'?.91:1.08)
 }
 return {field,heatAt,tick,refresh(plan){c=plan.sole},dispose(){fire(0);water(0)}}
}
