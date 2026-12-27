"""Inside both cabins, part three: chair, books, map, bed, rugs, then the workshop and its tools."""
from touch_rooms import Rooms
def main():
 with Rooms() as h:
  low=h.js('app.game.camera.position.y')
  h.at('A',1.2,-.58,'A chair');h.poke('A chair',1.2);assert h.js('!!app.walk.seat'),'not sitting';assert h.js('app.game.camera.position.y')<low-.3;h.shot('seated')
  # Seated at the desk: a notebook opens, the map folds, the mug is drunk from.
  h.grab('A notebook');h.use(wait=1.2);h.shot('reading');h.use(wait=.8);h.use(wait=.8);h.aside()
  h.poke('A survey map',1.3);h.shot('folded');h.poke('A survey map',1.2)
  h.grab('A desk mug');n=h.get('A desk mug','t.vessel.level');h.look_at(*h.js("(()=>{const w=app.walk.data,p=app.game.camera.position;return [p.x-Math.sin(w.yaw)*3,p.y+.5,p.z-Math.cos(w.yaw)*3]})()"));h.use(wait=.8);assert h.get('A desk mug','t.vessel.level')<n,(n,h.get('A desk mug','t.vessel.level'));h.aside()
  h.js('app.walk.stand()');h.wait(.8);assert not h.js('!!app.walk.seat')
  # Bed: turn the blanket back, lie down, get up.
  h.at('A',1.4,.6,'A blanket')
  h.swing('A blanket',.6);h.shot('blanket')
  h.poke('A pillow',1.4);assert h.js('!!app.walk.seat'),'not lying';h.shot('lying');h.js('app.walk.stand()');h.wait(.8)
  # Rug corner and what lies under it.
  h.at('A',-.4,.9,'A rug corner 1');h.swing('A rug corner 1',.8);h.shot('rug');assert h.thing('A copper coin')['shown'];h.grab('A copper coin');h.use(wait=.3);h.shot('coin');h.aside()
  # The workshop.
  h.at('B',-1.4,-1.0,'B frame saw');h.poke('B frame saw',.2);h.grab('B frame saw');h.shot('saw')
  h.at('B',-1.5,-.7,'B log 9')
  for i in range(4):h.aim('B log 9');h.use(wait=1.1)
  h.shot('sawn');h.wait(.8);assert not h.thing('B log 9')['shown'],h.thing('B log 9');h.aside()
  h.at('B',-1.6,-1.0,'B gouge 3');h.grab('B gouge 3');h.shot('gouge');h.aside()
  h.at('B',.7,-.58,'B plane');h.poke('B plane',.4);h.shot('blown');h.grab('B plane');h.aside()
  h.pull('B vise',(60,60),(0,120),(-60,60),(0,0));h.shot('vise')
  h.at('B',1.2,-.58,'B parts drawer 3');h.pull('B parts drawer 3',(0,90),(0,200));assert h.val('B parts drawer 3')>.08,h.val('B parts drawer 3');h.poke('B parts drawer 3',.6);assert h.held;h.shot('part');h.use(wait=.4)
  assert not h.logs,h.logs
  print('ok',h.frame_ms())
if __name__=='__main__':main()
