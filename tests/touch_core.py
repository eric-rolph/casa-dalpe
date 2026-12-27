"""Pick up, place, throw, hang, bite, sit, pour, and find it all again."""
import sys
from reach import Hands
V='app.game.camera.position.constructor'
with Hands(shots='capture-hands') as h:
 js=h.js
 h.stand(4.35,7.6,0,-.42)
 h.pick('green mug');h.throw(640,200)
 far=h.thing('green mug')['at'];assert far[2]<5,far
 js("app.hands.peg('test',new %s(4.75,1.75,6.25),{r:.3})&&0"%V)
 h.pick('table lantern');h.put(*js("(()=>{const p=new %s(4.75,1.75,6.25).project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]})()"%V),wait=.6)
 l=h.thing('table lantern');assert l['peg']=='test',l;h.shot('hung')
 h.wait(.4);h.pick('table lantern');assert h.thing('table lantern')['peg'] is None
 h.use();assert h.thing('table lantern')['lit'] is False;h.use();assert h.thing('table lantern')['lit'] is True
 h.put(700,470)
 js("""(()=>{const a=app.hands,m=a.get('green mug').root.clone();app.game.scene.add(m);m.position.set(4.6,.89,6.2);m.rotation.set(0,0,0);const t=a.spawn(m,{material:'bread',shape:'can'});a.elements.food(t,{bites:3});window.crust=t.id;return 0})()""")
 crust=js('crust');h.wait(.4);h.pick(crust);h.use();h.shot('bitten');h.use();h.use();assert crust not in h.all()
 js("app.hands.vanish(app.hands.get('green mug'))");assert not h.thing('green mug')['shown']
 js("app.state.day++;app.refresh()");h.wait(.2);m=h.thing('green mug');assert m['shown'] and abs(m['at'][0]-4.23)<.02,m
 y=js('app.game.camera.position.y');js("app.hands.sit({x:4.6,z:7,eye:1.15,yaw:0})");h.wait(1);low=js('app.game.camera.position.y');assert y-low>.4,(y,low)
 h.page.keyboard.down('w');h.wait(.25);h.page.keyboard.up('w');h.wait(.6);assert js('app.game.camera.position.y')>y-.12
 h.stand(-10.5,6.35);assert not js('app.game.blocked(-10.5,6.35)')
 h.look_at(-10,1.2,4.7);h.drag('spring wheel',[(-150,30)],dx=20,dy=8);assert h.thing('spring wheel')['value']>.6,h.thing('spring wheel')
 h.look_at(-10.4,.6,5);h.pick('pail');h.look_at(-10,.55,5);h.put(640,360);h.wait(1.6);w=js('app.hands.elements.report().vessels.pail');assert w>.1,(w,h.thing('pail'));h.shot('filling')
 h.pick('pail');h.look_at(-11.6,.1,6.6);h.use(hold=1.6);h.shot('poured');left=js('app.hands.elements.report()');assert left['vessels']['pail']<w,(w,left);assert left['marks']>0,left
 at=h.thing('table lantern')['at'];kept=h.saved();h.wait(1);h.reload();now=h.thing('table lantern')['at'];assert max(abs(a-b) for a,b in zip(now,at))<.04,(at,now,kept,h.saved())
 assert not h.logs,h.logs
 print('ok',h.frame_ms())
