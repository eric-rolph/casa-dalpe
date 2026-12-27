"""The yard's heavier things by hand: the barrow by its handles, the axe out of the block, slates out from under their straps."""
import math
from reach import Hands
from touch_yard import SHOTS,at,tap,grab,near,until
def work():
 with Hands(shots=SHOTS,state=dict(day=0)) as h:
  # Free the axe with a few tugs, then split a round where it stands.
  h.stand(2.75,24.35);h.face('splitting axe')
  for i in range(6):
   h.click('splitting axe')
   if until(h,lambda:h.held=='splitting axe',.6):break
  assert h.held=='splitting axe',h.report();at(h,1.72,6.02,23.45);h.shot('axe');h.page.keyboard.press('e')
  assert until(h,lambda:h.thing('split half 1a')['shown'] and not h.thing('fir round 1')['shown'],8);h.wait(.6);h.shot('split')
  # Let go, and it is where it was put.
  h.page.keyboard.press('g');assert until(h,lambda:h.held is None)
  # Undo a strap and take a slate off the top.
  h.stand(-7.3,7.9)
  for x in(-7.42,-6.9):at(h,x,.915,6.75);tap(h,.9)
  assert until(h,lambda:h.thing('loose strap 1a')['shown'] and h.thing('loose strap 1b')['shown']),h.report()
  grab(h,'roof slate 1.1');h.stand(-5.0,9.9);at(h,-5.5,.05,9.1);tap(h,.9);assert until(h,lambda:h.held is None);h.stand(-4.6,9.0);h.wait(1.2);slate=h.thing('roof slate 1.1')['at'];assert slate[1]<.2,slate;h.face('roof slate 1.1');h.shot('slate')
  # Push the barrow by its handles: it goes where you walk, wheel first.
  b=h.thing('wheelbarrow')['at'];h.stand(-1.9,7.2)
  grip=h.js("(()=>{const t=app.hands.get('wheelbarrow');return t.root.localToWorld(new t.root.position.constructor(.33,.72,1.6)).toArray()})()");at(h,*grip);tap(h,1.0)
  # Back until it has come along, then forward again. How far one gets in a second is up to the PC.
  far=lambda a:math.dist((a[0],a[2]),h.thing('wheelbarrow')['at'][::2])
  for k,way in (('s',.8),('w',.2)):
   start=h.thing('wheelbarrow')['at'];h.page.keyboard.down(k);came=until(h,lambda:far(start)>way);h.page.keyboard.up(k);h.wait(.3);assert came,(k,start,h.thing('wheelbarrow')['at'])
  h.shot('barrow');h.page.keyboard.press('g');h.wait(.8);now=h.thing('wheelbarrow')['at'];assert far(b)>.25,(b,now)
  half=h.thing('split half 1a')['at'];h.reload();h.wait(1.2)
  for id,p in (('roof slate 1.1',slate),('wheelbarrow',now),('split half 1a',half)):assert math.dist(h.thing(id)['at'],p)<.15,(id,p,h.thing(id)['at'])
  assert not h.logs,h.logs;print('wood, slate and barrow',h.frame_ms())
if __name__=='__main__':work()
