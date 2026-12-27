"""First days, part three: real work goes on around whatever was left lying
about, and the same things have a place in the finished camp."""
from arrivalHands import Days
with Days('capture-arrival') as h:
 js=h.js
 # Leave things where the tent will stand. The floor is laid over nothing.
 h.stage(clear=3);left={'work gloves':(6.3,.6),'steel flask':(6.8,.2),'packed peg 1':(5.2,.3)}
 h.lift('packed peg 1');h.stand(6.1,3.7,wait=.2);h.down(5.3,1.75);left['packed peg 1']=(5.3,1.75)
 for id in('work gloves','steel flask'):h.lift(id);x,z=left[id];h.stand(x-.4,z+1.5,wait=.2);h.down(x,z)
 h.work('camp','laying the floor');h.wait(1.2)
 for id,(x,z) in left.items():
  a=h.thing(id)['at'];assert h.thing(id)['shown'] and abs(a[0]-x)+abs(a[2]-z)<.4 and .17<a[1]<.45,(id,a)
 h.stand(6,4.4,wait=.2);h.look_at(6.1,.2,.8);h.shot('on the deck')
 h.work('camp','raising');h.stand(6.1,3.6,wait=.3);h.look_at(6.2,.3,.6);h.shot('inside the tent')
 # The gentians that stood on this spot have made room.
 grown=js("(()=>{const l=[];app.game.scene.traverse(o=>{if(o.name==='Gentian Canopy')for(let i=0;i<o.count;i++){const e=o.instanceMatrix.array.subarray(i*16,i*16+16);if(Math.hypot(e[0],e[1],e[2])>.01&&Math.hypot(e[12]-6,e[14]-1.1)<1.9)l.push([e[12],e[14]])}});return l})()");assert not grown,grown
 # Another roll, a rope and a board in the way of the old corner.
 h.stage(clear=3,camp=2,cargo=2);h.lift('hemp coil');h.stand(-1.2,4.9,wait=.2);h.look_at(-1.7,.1,3.6);h.click(wait=.9);assert h.held is None
 h.work('Aentry','corner');assert h.js('app.state.farm.base.A')==1 and h.thing('hemp coil')['shown']
 assert not h.logs,h.logs;print('built',h.frame_ms())
with Days('capture-arrival',established=True) as h:
 js=h.js;h.wait(1.5);here=h.shown('')
 assert {'work gloves','steel flask','orange bowl','carved spoon','string bag','hemp coil','folded sheet','pry bar','wash stand','enamel basin','enamel jug'}<=here
 assert not any(i.startswith(('bramble','cut cane','lid ','straw ','packed peg','tent pole ','tent canvas','stake','line ','fallen stone','wall stone','larch board','schist','storm sheet','slate hammer')) for i in here),sorted(here)
 assert h.thing('string bag')['peg']=='wash post left' and h.thing('hemp coil')['peg']=='wash post right'
 h.stand(-1.2,12.2,wait=.2);h.look_at(-2.4,.8,10.1);h.shot('wash post')
 # The basin lifts off its ring, stands on the grass, and goes back.
 at=h.thing('enamel basin')['at'];h.lift('enamel basin');h.stand(1.2,6.6,wait=.2);h.down(.3,6.0)
 h.lift('enamel basin');assert h.beside('wash stand',(.68,.7,2.95));h.click(wait=1.4);assert max(abs(a-b) for a,b in zip(h.thing('enamel basin')['at'],at))<.04,(at,h.thing('enamel basin'));h.shot('washstand')
 # The spoon rings the bowl. The bowl takes water and keeps it.
 h.lift('carved spoon');h.near('orange bowl',1.2);h.use();h.wait(.2);h.shot('ring');h.stand(4.6,7.4,wait=.2);h.look_at(4.2,0,6.9);h.lose()
 # The sheet unfolds over the bench or the grass and is folded again.
 h.lift('folded sheet');h.stand(-8.8,3.6,wait=.2);h.look_at(-7.8,0,4.8,wait=.3);h.page.mouse.move(640,360);h.wait(.2);h.use();h.wait(1.2);assert h.thing('storm sheet')['shown'] and h.held is None;h.shot('sheet out')
 kept={i:h.thing(i)['at'] for i in('enamel basin','carved spoon','storm sheet')};h.wait(1.2);h.reload();h.wait(1.5)
 for i,p in kept.items():assert h.thing(i)['shown'] and max(abs(a-b) for a,b in zip(h.thing(i)['at'],p))<.06,(i,p,h.thing(i))
 h.stand(-8.8,3.6,wait=2);c=js("app.hands.get('storm sheet').centre.toArray()");h.look_at(*c);h.shot('sheet kept');assert h.beside('storm sheet',c,1.6);h.use();h.wait(.6);assert h.held=='folded sheet';h.lose()
 assert not h.logs,h.logs;print('ok',h.frame_ms())
