"""First days, part two: the storm sheet, three crates, straw, slates, boards,
and what comes out of them: flask, bowl, string bag, washstand, hammer."""
from arrivalHands import Days
levels='app.hands.elements.report().vessels'
with Days('capture-arrival') as h:
 js=h.js;value=lambda i:h.thing(i)['value'];extra=lambda i:h.thing(i).get('extra')
 def lid(id,x,z):
  h.stand(x,10.15,wait=.2);assert h.aim((x-.24,.51,z))==id,(id,h.hover);h.click(wait=.8);assert value(id)<.1,'nails give at the first pull';h.click(wait=1.6);assert value(id)>1.5,(id,value(id))
 def straw(id,n,x,z):
  for _ in range(n):
   h.stand(x,9.8,wait=.15);assert h.aim((x,.36,z))==id,(id,h.hover);h.use();h.wait(.4);assert h.held.startswith('brief');h.look_at(3.4,0,10.4,wait=.15);h.lose()
 # Nothing that is only waiting may sink or slide off its rest.
 def still(low,*ids):
  for i in ids:assert h.thing(i)['at'][1]>low,(i,h.thing(i))
 h.stage(clear=3,camp=2);assert {'storm sheet','schist slate 0','larch board 5','pry bar'}<=h.shown('') and not h.shown('lid cucina','tin of nails','offcut','slate hammer','folded sheet')
 # The sheet lifts at a pull, folds over the arm and spreads anywhere.
 h.stand(.9,11.2,wait=.3);assert h.aim((1.1,.5,9.1))=='storm sheet';h.pull(240,-90,24);h.shot('sheet');h.drop(.5)
 def fold():
  c=js("app.hands.get('storm sheet').centre.toArray()");assert h.beside('storm sheet',c,1.6),c;h.use();h.wait(.6)
 fold();assert h.held=='folded sheet' and not h.thing('storm sheet')['shown'];h.stand(4.6,12.4,wait=.2);h.look_at(4.4,0,10.7,wait=.3);h.page.mouse.move(640,360);h.wait(.2);h.use();h.wait(1.4)
 assert h.thing('storm sheet')['shown'] and h.held is None;h.shot('spread');fold();h.lose()
 # Nails squeal, the bar makes short work of the next lid, straw comes out by the handful.
 lid('lid larice',.761,9.2);h.shot('crate');straw('straw larice',2,.761,9.0);assert {'tin of nails','offcut 0'}<=h.shown('');h.stand(.761,9.95,wait=.2);h.look_at(.761,.15,8.95);h.shot('nest')
 h.lift('pry bar',0);h.stand(1.9,10.2,wait=.2);assert h.aim((1.679,.5,9.0))=='lid lose';h.click(wait=1.4);assert h.held=='pry bar' and value('lid lose')>1.5;h.lose()
 straw('straw lose',2,1.679,8.8);h.stand(1.679,9.75,wait=.2);h.aim(h.thing('slate hammer')['at']);h.click(wait=.5);assert h.held=='slate hammer',h.report();h.shot('hammer')
 h.near('schist rope',1.3,0);h.use();h.wait(.4);h.lose();h.near('schist rope',1.2,0);h.aim(h.on('schist rope',0,.13,.01));h.click(wait=.5);assert extra('schist rope') is None;h.lift('schist slate 5',0);h.wait(.3);h.shot('slate');h.lose()
 h.stand(2.1,7.3,wait=.2);assert h.aim(h.on('larch board 5',0,.9,.01))=='larch board 5';h.click(wait=.6);assert h.held=='larch board 5';h.down(3.2,8.3)
 still(.1,*['larch board %d'%i for i in range(4)])
 # Kitchen crate.
 h.stage(clear=3,camp=2,cargo=2);assert not h.shown('lid larice','lid lose','larch board 0','schist rope','schist slate 0') and h.shown('lid cucina')
 lid('lid cucina',1.536,9.05);straw('straw cucina',2,1.536,8.95);h.stand(1.536,9.75,wait=.2);h.look_at(1.536,.2,8.85);h.shot('kitchen');assert {'orange bowl','carved spoon','string bag'}<=h.shown('')
 for _ in range(3):
  if h.held!='orange bowl':h.aim(h.thing('orange bowl')['at']);h.click(wait=.5)
 assert h.held=='orange bowl',h.report();h.down(2.4,10.4)
 # Everything finds its place once the camp stands.
 h.stage(clear=3,camp=3,cargo=3,heat=1);assert not h.shown('lid ','straw ','storm sheet') and {'wash stand','enamel basin','enamel jug','orange bowl','string bag','hemp coil','steel flask','work gloves','slate hammer','pry bar','folded sheet'}<=h.shown('')
 assert h.thing('string bag')['peg']=='wash post left' and h.thing('hemp coil')['peg']=='wash post right'
 h.lift('steel flask');h.use();h.wait(.6);assert h.thing('flask cup')['shown'];h.stand(5.6,7.25,wait=.2);h.aim((5.62,.884,5.85));h.click(wait=.9);h.lift('flask cup');h.stand(5.6,7.25,wait=.2);h.aim((5.45,.884,6.35));h.click(wait=.9)
 h.aim(h.thing('steel flask')['at']);h.click(wait=.5);assert h.aim(h.thing('flask cup')['at'])=='flask cup';h.page.keyboard.down('e');h.wait(1.4);h.shot('tea');h.page.keyboard.up('e');h.wait(.5);full=js(levels);assert full['flask cup']>.1 and full['steel flask']<.9,full
 h.aim((5.65,.884,5.8));h.click(wait=.9);h.aim(h.thing('flask cup')['at']);h.click(wait=.5);h.look_at(5,1.6,3)
 for _ in range(4):
  if js(levels)['flask cup']>.02:h.use();h.wait(.85)
 assert js(levels)['flask cup']<.03;h.aim(h.thing('steel flask')['at']);h.use();h.wait(.6);assert not h.thing('flask cup')['shown']
 h.stand(-1.8,11.2,wait=.2);h.aim(h.thing('string bag')['at']);h.use();h.wait(.5);assert h.held.startswith('brief');h.use();h.wait(.4);h.shot('fruit');h.lose()
 still(.7,'enamel basin');still(.28,'enamel jug');h.stand(.76,4.2,wait=.2);assert h.aim((.68,.72,2.95))=='enamel basin',(h.report(),h.thing('enamel basin'),h.thing('wash stand')['at']);h.use();h.wait(.3);h.shot('wash');h.aim(h.thing('enamel jug')['at']);h.click(wait=.5);h.aim((.68,.72,2.95));a=js(levels);h.page.keyboard.down('e');h.wait(1.1);h.page.keyboard.up('e');h.wait(.4);b=js(levels);assert b['enamel basin']>a['enamel basin'] and b['enamel jug']<a['enamel jug'],(a,b);h.lose()
 assert not h.logs,h.logs
 print('ok',h.frame_ms())
