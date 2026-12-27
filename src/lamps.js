import * as T from 'three'

// Four lamps, always four. Every change of their number would make the card
// translate all materials again, so a lamp that nobody needs burns at nought.
// The first is the one nearest to a hand or a bed and throws shadows to all
// sides, the other three light one room each and stop at its walls. Flames for
// which there is no lamp left only glow and give their light to the room as a
// whole: daylight.js asks for the list and does that.
const {max,PI}=Math
// A small paraffin flame. Candela, because that is what falls off with the
// square of the distance.
export const LUMEN=250,CANDELA=LUMEN/(4*PI),COUNT=4
// A yellow flame gives its lumens in red and green. So its colour is lifted
// until it is as bright as white would be.
const full=c=>c.multiplyScalar(1/(.2126*c.r+.7152*c.g+.0722*c.b))
export const flame=full(new T.Color(0xffbe78))

export function lamps(scene,{shadow=true}={}){
 const lights=Array.from({length:COUNT},(_,i)=>{const l=new T.PointLight(flame,0,0,2);l.name='lamp '+i;scene.add(l);return l}),first=lights[0],claims=[],was=new T.Vector3(0,-99,0)
 // Six views of 512 points side by side in one picture.
 if(shadow){
  first.castShadow=true;first.shadow.autoUpdate=false;first.shadow.mapSize.set(512,512);first.shadow.radius=1.6;first.shadow.bias=-.004;first.shadow.normalBias=.018
  Object.assign(first.shadow.camera,{near:.05,far:16})
  // Its picture ends there, and past it no wall would hold the light back: a
  // lantern in a room lit the trees behind the house.
  first.distance=16
 }
 // The same claims with the one in greatest need in front, and whose light each
 // lamp is.
 const order=[],whose=Array(COUNT).fill(null)
 // Whoever has a flame asks once and moves the thing it gets: `at` where the
 // flame is, `power` as a share of 250 lumens, `hue`. free() gives it back.
 function claim(owner,weight=1){
  const c={owner,weight,at:new T.Vector3(),power:1,hue:flame.clone(),light:null,room:-1,need:0,free(){for(const l of [claims,order]){const i=l.indexOf(c);if(i>=0)l.splice(i,1)}c.light=null}}
  claims.push(c);order.push(c);return c
 }
 // `unit` is how bright one candela looks at this hour, `where` tells the room.
 // This runs in every picture, so it makes no new lists.
 function tick(head,unit,where){
  let n=0
  for(let i=0;i<order.length;i++){
   const c=order[i];c.room=where(c.at)
   // The one that has a lamp keeps it until another is clearly nearer.
   c.need=c.power>.004?c.weight*(.2+c.power)/(1+.03*c.at.distanceToSquared(head))*(c.light?1.3:1):0
   let j=i;while(j>0&&order[j-1].need<c.need){order[j]=order[j-1];j--}order[j]=c
  }
  while(n<COUNT&&n<order.length&&order[n].need>0)n++
  for(let i=n;i<order.length;i++)order[i].light=null
  const lead=n?order[0]:null
  if(lead&&lead.light!==first){for(let i=1;i<n;i++)if(order[i].light===first)order[i].light=lead.light;lead.light=first}
  whose.fill(null);for(let i=0;i<n;i++)if(order[i].light)whose[lights.indexOf(order[i].light)]=order[i]
  for(let i=0;i<n;i++)if(!order[i].light){const k=whose.indexOf(null);whose[k]=order[i];order[i].light=lights[k]}
  for(let i=0;i<COUNT;i++){
   const l=lights[i],c=whose[i];l.intensity=c?CANDELA*c.power*unit:0
   if(c){l.position.copy(c.at);l.color.copy(c.hue)}
  }
  // A shadow is drawn again once the flame has moved by a finger's breadth.
  const moved=shadow&&!!lead&&was.distanceToSquared(first.position)>6e-5;if(moved)was.copy(first.position)
  return moved
 }
 return {lights,claims,claim,tick,
  // Which room each lamp belongs to. The one with the shadow needs no wall.
  rooms(out){for(let i=0;i<COUNT;i++)out[i]=!i&&shadow?-2:whose[i]?whose[i].room:-1;return out},
  // Light that stands at one place, for the eye: softened, or a lamp in the
  // hand would count for more than the room. One that burns in another room,
  // or in the house while the head is out of doors, blinds nobody.
  at(p,room=-1){let e=0;for(let i=0;i<COUNT;i++){const l=lights[i];if(l.intensity)e=max(e,l.intensity*(whose[i]?.room===room?1:.1)/(2.2+l.position.distanceToSquared(p)))}return e},
  dispose(){for(const l of lights){scene.remove(l);l.dispose()}claims.length=order.length=0}
 }
}
