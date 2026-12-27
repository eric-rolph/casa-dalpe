"""The hand: reaches, closes with a fitting grip, places where shown, pours, bites, throws and hides."""
import math
from pathlib import Path
from reach import Hands
V='app.game.camera.position.constructor'
GRIPS=dict(apple='palm',coin='pinch',pencil='pinch',spoon='shaft',stick='shaft',axe='shaft',plate='edge',book='edge',loaf='under',bowl='under',bottle='wrap',crate='two',log='two')
with Hands(shots='capture-grasp') as h:
 js=h.js;arms=lambda:js('app.hands.limbs.report()')
 def until(test,t=6,step=.1):
  for _ in range(int(t/step)):
   if test():return True
   h.wait(step)
  return False
 def serve(name,extra='{}'):
  js(f"(()=>{{const H=app.hands,t=H.held;if(t)t.brief?H.remove(t.id):H.setDown();H.take(serve('{name}',{extra}));return 0}})()");h.wait(.75)
 js(Path(__file__).with_name('shapes.js').read_text(encoding='utf8'))
 # The driver waits for the page between button down and button up. When the
 # machine stalls there the click grows into a real throw, so do it again.
 js("window.press=0;addEventListener('pointerdown',e=>{press=-e.timeStamp},true);addEventListener('pointerup',e=>{press+=e.timeStamp},true);0")
 def put(u,v,wait,what):
  for _ in range(5):
   h.put(u,v,wait)
   if js('press')<250:return
   js(f"app.hands.take({what});0");h.wait(.9)
 # Reach, close, carry. The hand is there before the mug moves.
 h.stand(4.35,7.6,0,-.42);h.wait(.4);h.point('green mug');before=h.thing('green mug')['at']
 h.pick('green mug');assert until(lambda:(arms()['right'] or {}).get('u')==1),arms()
 a=arms();assert a['kind']=='handle' and a['left'] is None and min(a['fit']['right']['touch'])>=1,a;h.wait(.5);h.shot('mug')
 # The preview is where it lands.
 h.page.mouse.move(700,400);h.wait(.6);want=js('(()=>{const p=app.hands.preview;return p&&p.p.toArray()})()');assert want,h.report();h.shot('preview')
 put(700,400,1.3,"app.hands.get('green mug')");at=js("app.hands.get('green mug').root.position.toArray()")
 assert max(abs(x-y) for x,y in zip(want,at))<.006,(want,at)
 assert until(lambda:arms()['right'] is None),arms()
 # Close to the edge it stands wholly on the board.
 h.pick('green mug');h.wait(.4);u,v=js(f"(()=>{{const p=new {V}(4.5,.884,6.585).project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}})()")
 put(u,v,1.3,"app.hands.get('green mug')");m=h.thing('green mug');assert m['at'][1]>.92,m
 # Every shape in the tray, near and with the head turned.
 h.stand(1.2,12.5,2.6,-.25);seen={}
 for name,grip in GRIPS.items():
  serve(name);a=arms();seen[name]=a['fit'];touch=a['fit']['right']['touch']
  assert a['kind']==grip,(name,a);assert touch[4]>=1 and max(touch[:4])>=1,(name,a);assert bool(a['left'])==(grip=='two'),(name,a);h.shot('hold-'+name)
 h.stand(1.2,12.5,2.6,-.9);h.shot('hold-log-down')
 # A bite brings it to the mouth, and the last one leaves the hand empty.
 serve('apple');js("app.hands.elements.food(app.hands.held,{bites:2})&&0");h.use(wait=.35);assert js('app.hands.held.bites')==1;h.shot('bite');h.use(wait=.6);assert h.held is None
 # Pour from one into another. The bowl stands clear of the notebook and of the stone on the recipe.
 h.stand(4.35,7.6,0,-.42)
 js(f"(()=>{{const H=app.hands,b=serve('bowl');b.root.position.set(4.5,.884,6.03);b.root.updateMatrixWorld(true);b.body.setTranslation(b.root.position,true);H.elements.vessel(b,{{radius:.108,taper:.45,floor:.012,rim:.085}});window.bowl=b;H.elements.add(H.get('green mug'),1,'milk');return 0}})()")
 h.pick('green mug');h.wait(.5);u,v=js("(()=>{const p=bowl.root.position.clone().project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2-8]})()")
 h.page.mouse.move(u,v);h.wait(.3);h.page.keyboard.down('e');h.wait(1.1);h.shot('pour');h.wait(.7);h.page.keyboard.up('e');h.wait(.4)
 left=js("[app.hands.get('green mug').vessel.level,bowl.vessel.level]");assert left[0]<.8 and left[1]>.04,left
 # An apple goes into a bowl and comes along when the bowl is lifted.
 js("(()=>{const H=app.hands;H.setDown();H.remove(bowl.id);const b=window.bowl=serve('bowl');b.root.position.set(4.5,.884,6.03);b.root.updateMatrixWorld(true);b.body.setEnabled(true);b.body.setTranslation(b.root.position,true);H.physics.awake.add(b);window.fruit=serve('apple');H.take(fruit);return 0})()");h.wait(.8)
 mid=lambda y,z:js(f"(()=>{{const p=bowl.root.position.clone();p.y+={y};p.z+={z};p.project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}})()")
 put(*mid(.05,0),1.2,'fruit');inside=js("bowl.root.worldToLocal(fruit.root.position.clone()).toArray()");assert math.hypot(inside[0],inside[2])<.07 and inside[1]<.03,inside
 h.page.mouse.click(*mid(.03,.075));h.wait(.9);assert js("app.hands.held===bowl&&fruit.aboard===bowl"),h.report();h.shot('fruit');js("app.hands.leave()")
 # The keyboard alone: a short G puts down, a long one throws.
 js("app.hands.leave()");h.page.keyboard.press('g');h.wait(1);assert h.held is None
 h.stand(1.2,12.5,2.6,-.1);serve('stick');h.page.keyboard.down('g');h.wait(.9);h.shot('cocked');h.page.keyboard.up('g');h.wait(.12);assert h.held is None;h.wait(1.3)
 far=js("(()=>{const p=app.hands.things.at(-1).root.position,d=app.walk.data;return Math.hypot(p.x-d.x,p.z-d.z)})()");assert far>2.2,far
 # A palm on the door and fingers on the wheel, gone again afterwards.
 h.stand(2.7,4.7,0,-.75);t=h.point('range door');h.page.mouse.down()
 for i in range(12):h.page.mouse.move(t['u']-i*8,t['v']);h.wait(.03)
 assert until(lambda:arms()['right']),h.report();h.shot('door');h.page.mouse.up();assert until(lambda:arms()['right'] is None),arms()
 h.stand(-10,6.1,0,-.35);t=h.point('spring wheel');h.page.mouse.move(t['u']+28,t['v']);h.page.mouse.down()
 for i in range(20):h.page.mouse.move(t['u']+32*math.cos(i*.2),t['v']+32*math.sin(i*.2));h.wait(.03)
 assert until(lambda:arms()['right']),h.report();h.shot('wheel');h.page.mouse.up()
 h.stand(-10.5,6.35);h.look_at(-10.4,.6,5);h.pick('pail');h.wait(.6);a=arms();assert a['kind']=='bail',a;h.shot('pail')
 # Not in the way of photographs.
 h.page.keyboard.press('v');assert until(lambda:arms()['right'] is None and not js("app.hands.get('pail').root.visible")),arms();h.page.keyboard.press('Escape');assert until(lambda:arms()['right']),arms()
 # Seven books lie flat on one another.
 h.stand(4.35,7.6,0,-.42);h.wait(.4)
 # The mug and the bowl come off the table first.
 js("(()=>{const H=app.hands;for(const t of H.things.filter(t=>t.brief))H.remove(t.id);H.take(H.get('green mug'));return 0})()");h.wait(.5)
 js("(()=>{window.pile=[];for(let i=0;i<7;i++){const t=serve('book');t.root.position.set(4.35,.8845+i*.0283,5.75);t.root.updateMatrixWorld(true);t.body.setEnabled(true);t.body.setTranslation(t.root.position,true);app.hands.physics.awake.add(t);pile.push(t)}return 0})()")
 h.wait(2.5);ys=js('pile.map(t=>t.root.position.y)');gaps=[b-a for a,b in zip(ys,ys[1:])];assert min(gaps)>.0255 and max(gaps)<.03,gaps;h.shot('pile')
 assert not h.logs,h.logs
 print('ok',h.frame_ms())
