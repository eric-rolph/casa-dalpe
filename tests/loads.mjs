// node tests/loads.mjs     what is laid on something else stays above the floor,
// and a crate can be put down beside the car, wherever one looks
import assert from 'node:assert/strict'
import {V,page} from './stub/hand.mjs'
import {parked} from '../src/day/roadArt.js'
const g=await page(),{hands,walk}=g,STILL={x:0,y:0,z:0};g.run(1)
// A ray from above that meets the floor before it meets the thing.
const under=t=>{const m=g.middle(t),h=hands.cast(V(m.x,m.y+.6,m.z),V(0,-1,0),1.5);return h&&!h.thing&&h.point.y>m.y+.004?h.point.y-m.y:0}
const free=t=>{hands.unhang(t);if(hands.held===t)hands.release(t,STILL,STILL)}
let piles=0
for(const [x,z,y] of [[-1.98,-4.1,-.78],[2.25,-3.4,0],[2.25,-7,-2.35]])for(const base of ['loose slab 3','sack'])for(const id of ['coffee cup 1','bucket','loose slab 5'])for(let k=0;k<3;k++){
 const b=hands.get(base),t=hands.get(id);free(b);free(t)
 walk.place(x,z+1,0,-.8,y+.05);hands.put(b,{x,y:y+.05,z},k*.7);g.run(.6)
 hands.take(t);g.run(.6);g.face(V(x+.04*k,b.root.position.y+.05,z));hands.setDown(hands.look());g.run(3.5);piles++
 for(const o of [b,t])assert(!under(o),`${o.id} is ${(100*under(o)).toFixed(0)} cm under the floor at ${x}, ${z} after ${id} was laid on ${base}`)
 if(hands.held)free(t);hands.put(t,{x:x+1.6,y:y+.1,z:z+.4});g.run(.3)
}
// Beside the car: a tap on whatever is there, a frame, a seat or the bonnet.
const crate=hands.get('coffee crate');let taps=0
innerWidth=1360;innerHeight=784;g.w.resize(1360,784,1)
for(const [sx,sz] of [[0,1],[0,-1],[1,0],[-1,0]])for(const along of sx?[-.4,0,.4]:[-1.3,-.2,.9])for(const gap of [.35,.9])for(const pitch of [-.35,-.65,-.95]){
 if(hands.held!==crate){hands.take(crate);g.run(1)}
 walk.place(parked.x+(sx?sx*(1.86+gap):along),parked.z+(sz?sz*(.79+gap):along),Math.atan2(sx,sz),pitch);g.run(.3)
 const hit=hands.look();if(!hit||hit.distance>2.75)continue
 taps++;g.down([innerWidth/2,innerHeight/2]);g.run(.05);g.up()
 assert(hands.held!==crate,`the crate stays in the hands: ${hit.surface}, ${[sx,sz,along,gap,pitch]}`);g.run(1.5)
 // Wherever it went, somebody who walks round it finds it, or what stands in it.
 const {x,y,z}=g.middle(crate);let found=false
 for(let k=0;k<10&&!found;k++){
  walk.place(x+1.25*Math.sin(k*Math.PI/5),z+1.25*Math.cos(k*Math.PI/5),0,-.6);g.run(.05);g.face(V(x,y,z));g.run(.05)
  for(let o=hands.look()?.thing;o;o=o.peg?.seat?.host?.thing)if(o===crate)found=true
 }
 assert(found,`nobody finds the crate again: ${hit.surface}, ${[sx,sz,along,gap,pitch]}`)
}
assert(taps>30);console.log(`PASS ${piles} piles stay above the floor, ${taps} taps beside the car put the crate down`);process.exit()
