"""The fire ring by hand: a root from the bed into the pot, sparks, flame, a swinging cauldron, the rug and the cat."""
from reach import Hands
from touch_yard import SHOTS,at,tap,grab,near,until
grown=dict(patch=dict(prepared=True,row=[0,1,2],count=3,sown=-6,picked=0,fruit=0,moist=[1,1,1]))
def fire():
 with Hands(shots=SHOTS,state=dict(hour=2,**grown)) as h:
  # A root comes up out of the bed into the hand, and into the pot.
  h.stand(-7.3,11.15);h.face('bed plant 2');h.drag('bed plant 2',[(0,-90),(10,-190)],dx=20,dy=12,wait=.6);assert until(h,lambda:h.held),h.report();h.shot('pulled')
  h.js("app.hands.elements.add(app.hands.get('cauldron'),.6,'water')")
  h.stand(3.9,10.6);h.face('cauldron');h.point('cauldron');tap(h,.6);assert until(h,lambda:h.held is None),h.held
  # Steel, sparks, flame. The stones and the stool stay put until they are asked.
  grab(h,'flint and steel');h.face('camp fire');h.page.mouse.move(640,360)
  for i in range(10):
   if h.js("app.hands.elements.report().lights")and h.js("app.game.places.fire.lit.visible"):break
   h.use(wait=.4)
  assert h.js('app.game.places.fire.lit.visible'),'no flame';h.page.keyboard.press('g');h.wait(1);h.shot('lit')
  assert h.thing('hearth stone 3')['awake'] is False
  # The pot swings and slops, the ladle fills a bowl.
  h.face('cauldron');h.drag('cauldron',[(60,0)],wait=.3);assert h.thing('cauldron')['sway']>.01,h.thing('cauldron')
  # Rug under the arm, cat at the heel. Taken at its corner: nothing is taken through the cat.
  h.stand(2.35,10.75);h.face('tartan rug')
  for i in range(3):
   if h.held=='tartan rug':break
   h.click('tartan rug',dx=-90,dy=40);h.wait(.9)
  assert h.held=='tartan rug',h.report()
  where="app.hands.get('Micio').root.getWorldPosition(new app.game.camera.position.constructor).toArray()"
  h.stand(.9,10.4);at(h,.25,.05,9.7);tap(h,.8);rug=h.thing('tartan rug')['at'];assert h.held is None
  there=lambda:(lambda c:near((c[0],c[2]),(rug[0],rug[2]),.25))(h.js(where))
  assert until(h,there,25),(h.js(where),rug);h.wait(1.2);h.shot('cat-on-rug')
  h.face('Micio');h.drag('Micio',[(60,0),(-50,0),(60,0),(-50,0),(50,0)],wait=.05);assert h.js('app.game.micio.act.affection')>.3
  assert not h.logs,h.logs;print('fire and cat',h.frame_ms())
if __name__=='__main__':fire()
