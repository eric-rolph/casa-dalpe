// Places to stand and things to do for tests/dayThings.py. An expression, as
// bench.js is: the browser gets it as it is, with the page's own game.
(()=>{
 const {game}=app,{walk,hands,camera,journey}=game,V=camera.position.constructor,W=innerWidth,H=innerHeight
 const wait=s=>new Promise(r=>setTimeout(r,s*1e3))
 // Quicker than the clock of the screen, and as the page does it.
 const run=async s=>{for(let i=0,n=Math.round(s*60);i<n;i++){game.tick(1/60);if(i%40===39)await new Promise(r=>setTimeout(r))}}
 const face=to=>{const d=new V(...to).sub(camera.position);walk.place(walk.data.x,walk.data.z,Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),walk.data.y)}
 const stand=async([x,z,y],to,s=1.6)=>{walk.place(x,z,0,0,y);game.tick(1/60);face(to);await run(s)}
 const on=p=>{const q=new V(...p).project(camera);return [(q.x+1)*W/2,(1-q.y)*H/2]}
 let clock=0
 const event=(x,y,type='mouse',id=1)=>({pointerId:id,button:0,clientX:x,clientY:y,pointerType:type,timeStamp:clock})
 const middle=t=>t.box.getCenter(new V()).applyMatrix4(t.root.matrixWorld).toArray()
 const tap=async p=>{const [x,y]=on(p);hands.pointer.inside=true;const r=hands.down(event(x,y));await run(.05);hands.up(event(x,y));return r}
 const take=async id=>{const t=hands.get(id);if(hands.held===t)return true;if(hands.held){hands.setDown(false);await run(.8)}face(middle(t));await run(.1);await tap(middle(t));await run(.8);return hands.held===t}
 const door=(id,a)=>{const t=hands.get('hinge '+id);t.value=a;t.v=0;t.latched=false;t.pose(a);if(t.body){t.body.setTranslation(t.root.getWorldPosition(new V()));t.body.setRotation(t.root.getWorldQuaternion(camera.quaternion.clone()))}hands.shadow();hands.store(t)}
 // The light of an hour at once.
 const light=async at=>{for(const k of ['gold','gold.cup','evening','blue'])journey.wait(k,()=>true);journey.worked(30);let n=0;while(journey.now.at<at&&n++<4e4)journey.tick(.1,{rest:.5});await run(1.5);return journey.now.at}
 const stroke=async(a,b,s=.7)=>{const [x,y]=on(a),[u,v]=on(b);const held=[];hands.down(event(x,y));for(let i=1;i<=s*60;i++){clock+=16.7;const k=i/(s*60);hands.move(event(x+(u-x)*k,y+(v-y)*k));await run(1/60)}hands.up(event(u,v));await run(.12)}
 const eye=()=>+game.daylight.eye[0].toFixed(2)
 const all={
  async arrival(){await stand([22,41],[-1.6,-1,-4.7]);return eye()},
  async passage(){await stand([-1.05,-1.0],[-2.5,.1,-4.6]);return eye()},
  async door(){await stand([-1.75,-3.55,-.7],[-2.7,.35,-4.6]);return eye()},
  async lantern(){await stand([-2.0,-4.1,-.7],[-2.6,.62,-4.45]);return eye()},
  async heap(){await stand([6.4,1.7],[6.5,.9,4.6]);return eye()},
  async bucket(){await stand([5.0,1.3],[5.7,.35,2.4]);return eye()},
  async field(){await stand([7.2,-.4],[4.6,.5,-1.6]);return eye()},
  async room(){door('F.pass.door',1.5);await stand([-2.3,-3.75,-.7],[-6.6,-.6,-3.9],4);return eye()},
  async bed(){await stand([-4.9,-4.6,-.7],[-6.8,-.65,-3.5],4);return eye()},
  async hill(){await stand([3.4,-1.0,.05],[1.4,.1,-2.9],5);return eye()},
  async stable(){await stand([-3.6,-5.9,-2.7],[-4.8,-2,-6.2],5);return eye()},
  async broom(){door('F.pass.door',1.5);await stand([-2.0,-4.3,-.7],[-2.5,-.2,-4.9]);const r=await take('old broom');await stand([-4.1,-4.6,-.7],[-5.6,-.75,-5.2],3);return [r,eye()]},
  async swept(){for(let i=0;i<7;i++)await stroke([-5.6+i*.16,-.75,-5.5],[-4.75+i*.12,-.75,-4.45],.55);return [eye(),game.find('first day').userData.floors[0].at(-5,-5)]},
  async lying(){await stand([-5.7,-4.0,-.7],[-6.7,-.6,-3.6],1);hands.setDown(false);await run(.6);const ok=await tap([-6.7,-.62,-3.75]);await run(4);return [ok,!!walk.seat?.bed,eye()]},
  async evening(){walk.stand();await run(2);const a=await light(2.4);await stand([-2.0,-4.1,-.7],[-2.6,.62,-4.45]);return [a,eye()]},
  async lit(){await stand([-1.9,-4.2,-.7],[-2.6,.62,-4.45],.5);const r=await take('lantern');hands.use();await run(1.2);await stand([-1.2,-1.6],[-1.6,-.3,-5]);return [r,hands.get('lantern').lit,eye()]},
  // The lantern set down at one end of the bench, and somebody beside it.
  async bench(){await stand([2.2,2.0],[1.5,.36,.25],.6);await tap([1.5,.36,.25]);await run(1.5);const down=!hands.held;await stand([2.4,1.7],[2.6,.36,.25],.6);const ok=await tap([2.6,.36,.25]);await run(3);const sat=!!walk.seat;return [down,ok,sat,eye()]},
  async beside(){walk.stand?.();await run(1);await stand([3.6,2.6],[1.7,.4,.25],2);return eye()},
  async blue(){walk.stand?.();door('F.pass.door',1.5);await stand([2.2,2.0],[1.5,.4,.25],.6);await take('lantern');const a=await light(3.2);await stand([-2.2,-3.7,-.7],[-5.6,-.4,-4.2],2);return [a,eye()]},
  async within(){await stand([-4.4,-4.4,-.7],[-6.7,-.4,-3.7],4);return eye()},
  async night(){const a=await light(4);await stand([-4.4,-4.4,-.7],[-6.7,-.4,-3.7],4);return [a,eye()]},
  async hung(){face([-5.95,.6,-2.9]);await run(.3);await stand([-5.5,-4.1,-.7],[-5.95,.62,-2.95],.6);await tap([-5.95,.62,-2.95]);await run(1.2);await stand([-4.3,-5.9,-.7],[-6.4,-.1,-3.2],2.5);return [hands.get('lantern').peg?.id,eye()]},
  // On the leaves the night goes by, and there is a second morning.
  async asleep(){await stand([-5.7,-4.0,-.7],[-6.7,-.6,-3.6],1);await tap([-6.7,-.62,-3.75]);await run(3);return [!!walk.seat?.bed,journey.now.at,eye()]},
  async next(){let n=0;while(journey.now.at>=3&&n++<60)await run(1);await run(4);return [n,journey.now.at,eye()]},
  async out(){walk.stand?.();await run(1);await stand([-1.2,-1.6],[-1.6,-.1,-5],2);return [journey.now.at,eye()]}
 }
 // Pictures one after the other, small. A point that goes up and down again by
 // more than a step or two flickers. Also what a picture costs the card.
 const small=document.createElement('canvas');small.width=640;small.height=360;const pen=small.getContext('2d',{willReadFrequently:true})
 function still(n=7){
  const l=[];for(let i=0;i<n;i++){game.tick(1/60);game.render();pen.drawImage(game.renderer.domElement,0,0,640,360);l.push(pen.getImageData(0,0,640,360).data)}
  // And where: the box of picture and row that has the most of them.
  let most=0,many=0,where=null;for(let i=1;i<n-1;i++){let c=0,x0=640,y0=360,x1=0,y1=0;for(let j=1;j<l[0].length;j+=4){const d=Math.abs(l[i][j]-(l[i-1][j]+l[i+1][j])/2);if(d>most)most=d;if(d>8){c++;const k=j>>2,x=k%640,y=k/640|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}if(c>many){many=c;where=[i,x0,y0,x1,y1]}}
  const {calls,triangles}=game.renderer.info.render;return {most,many,where,calls,triangles}
 }
 // On a telephone: before the shut door, and where on the screen things are.
 async function before(){const t=hands.get('hinge F.pass.door');if(hands.held)hands.setDown(false);door('F.pass.door',0);await stand([-1.75,-3.75,-.7],[-3.2,.2,-3.8],.4);return {middle:on([-3.2,.25,-3.7]),edge:on([-3.2,.25,-4.13])}}
 async function low(){await stand([-1.75,-4.55,-.7],[-2.3,.55,-4.85],.4);return on([-2.42,-.35,-4.92])}
 return {before,low,names:()=>Object.keys(all),go:n=>all[n](),stage(){},still}
})()
