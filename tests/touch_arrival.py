"""First days, part one: brambles, windthrow, fallen schist, the packed tent and
the setting out. Everything is there in its stage, moves, and gets out of the way."""
from arrivalHands import Days
with Days('capture-arrival') as h:
 js=h.js;value=lambda i:h.thing(i)['value'];extra=lambda i:h.thing(i).get('extra')
 # What waits where, stage by stage.
 h.wait(1);first=h.shown('');assert {'work gloves','steel flask','bramble 0','bramble 7','waymark','bramble stone 1','windthrown larch','fallen stone 0'}<=first,first
 assert not h.shown('cut cane','tent canvas','bedroll','lid ','storm','folded','larch board','orange','string','hemp coil','stake','line ','enamel','old coin')
 # Gloves full of grit, a cane that catches and swings back, a berry, a loose post.
 h.lift('work gloves');h.use();h.wait(.5);h.shot('gloves');h.down(-2.9,17.0)
 h.near('bramble 2',1.4);h.pull(130,30);assert extra('bramble 2')['bend']>.2,extra('bramble 2');h.shot('cane');h.drop(1.3);assert extra('bramble 2')['bend']<.1,extra('bramble 2')
 h.stand(-.95,13.7,wait=.2);h.look_at(-.95,1.2,11,wait=.2);h.watch("app.hands.get('bramble 2').report().bend");h.page.keyboard.down('w');most=h.peak(.2,10);h.page.keyboard.up('w');assert most>.2,most
 h.lift('bramble stone 1');h.wait(.3);h.shot('bare earth');h.down(-3.2,13.2)
 # The windthrow rocks, sheds bark and carries a see-saw.
 h.stage(clear=1);assert not h.shown('bramble 0','bramble stone 0') and h.shown('cut cane','bramble stone 1')
 h.near('windthrown larch',1.8,0);h.pull(0,-150);assert abs(value('windthrown larch'))>.08;h.shot('trunk');h.drop(1.6)
 h.lift('larch bark 0');h.wait(.3);h.shot('galleries');h.use();h.wait(.4);h.lose()
 ends=[h.on('see-saw',e,.02,0) for e in(-.95,.95)];low=value('see-saw');assert h.beside('see-saw',max(ends,key=lambda p:p[1]))
 h.watch("app.hands.get('see-saw').value-(%f)"%low);h.click(wait=.3);high=h.peak(.1);assert high>.1,(low,high);h.wait(1.6);assert abs(value('see-saw')-low)<.05
 h.lift('cut cane 4');h.use();h.wait(.6);h.use();h.wait(.3);assert h.held!='cut cane 4';h.lose()
 # Under one of the stones lies something somebody lost.
 h.stage(clear=2);assert not h.shown('windthrown','larch bark 1','see-saw');assert not h.shown('old coin')
 h.lift('fallen stone 1');h.wait(.4);assert h.shown('old coin');h.shot('found');h.down(4.2,5.6);h.lift('old coin');h.use();h.wait(.8);assert h.held is None
 h.near('heavy stone 0',1.5);h.pull(0,-170);assert value('heavy stone 0')>.4;h.shot('heavy');h.drop(1.3);assert value('heavy stone 0')<.05,value('heavy stone 0')
 # The tent as it came: straps, rolls, poles and pegs.
 h.stage(clear=3);assert not h.shown('fallen stone 0','heavy');assert {'tent canvas','oilcloth roll','tent pole 0','packed peg 5','hemp coil'}<=h.shown('')
 h.lift('packed peg 2');h.stand(4.2,6.2,wait=.2);h.aim((4.4,0,4.9));h.use();h.wait(.4);y=h.thing('packed peg 2')['at'][1];assert h.held is None and y<.08,h.thing('packed peg 2')
 for e in(-.384,.384):h.near('tent canvas',1.4,-.1);h.aim(h.on('tent canvas',e,.306,.09));h.click(wait=.5)
 assert extra('tent canvas')['free']=='11',extra('tent canvas')
 # A rope in the way stops it. Take the rope up and it rolls on.
 h.lift('hemp coil');h.stand(6.1,4.7,wait=.2);h.down(6,3.4);h.stand(6,4.3,wait=.2);h.aim(h.on('tent canvas',0,.306,.09));h.click(wait=1.4);assert extra('tent canvas')['out']<.5,extra('tent canvas')
 h.lift('hemp coil');h.stand(4.6,4.4,wait=.2);h.down(4.6,3.2);h.near('tent canvas',1.4,-.1)
 h.aim(h.on('tent canvas',0,.3,extra('tent canvas')['out']+.04));h.click(wait=1.9);assert extra('tent canvas')['out']>.8,extra('tent canvas');h.shot('canvas')
 h.stage(clear=3,camp=1);assert {'tent canvas','short spar 0','tent pole 0'}<=h.shown('') and extra('tent canvas')['out']==0;h.shot('deck')
 h.stage(clear=3,camp=2);assert not h.shown('tent canvas','tent pole ','short spar','oilcloth');assert h.shown('bedroll')
 h.stand(6.2,2.1,wait=.2)
 for e in(-.236,.236):h.aim(h.on('bedroll',e,.24,.03));h.click(wait=.5)
 h.aim(h.on('bedroll',0,.2,.05));h.click(wait=1.8);h.aim(h.on('bedroll',0,.1,1.0));h.click(wait=1.6);h.shot('bed');assert extra('bedroll')['out']>1,extra('bedroll')
 # Stakes and hemp line round the old walls, until the footings are done.
 h.stage(clear=3,camp=2,cargo=2,base=dict(A=1,B=0));assert len(h.shown('stake A'))==4 and not h.shown('stake B')
 at=h.thing('stake A2')['at'];h.stand(at[0]+1.25,at[2]+.8,wait=.2);assert h.aim((at[0],.55,at[2]))=='stake A2';h.pull(150,0);h.shot('stake');h.drop()
 line=js("app.hands.pegs.find(g=>g.id==='line A1').at.toArray()");h.lift('hemp coil');h.stand(line[0]+1.2,line[2]+.8,wait=.2);h.aim(line);h.click(wait=1.2);assert h.thing('hemp coil')['peg']=='line A1',h.thing('hemp coil');h.shot('line')
 h.stage(clear=3,camp=2,cargo=2,base=dict(A=8,B=8));assert not h.shown('stake','line ','wall stone','beam')
 kept={i:h.thing(i)['at'] for i in('work gloves','packed peg 2')};h.wait(1);h.reload()
 for i,p in kept.items():assert max(abs(a-b) for a,b in zip(h.thing(i)['at'],p))<.05,(i,p,h.thing(i))
 assert not h.logs,h.logs
 print('ok',h.frame_ms())
