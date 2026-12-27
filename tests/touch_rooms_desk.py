"""Inside both cabins, part two: crocks, jugs, cheese, candles, books, the desk and what is in it."""
from touch_rooms import Rooms
def main():
 with Rooms() as h:
  # A crock gives something to eat, and closes again.
  h.at('A',1.2,-.58,'A crock 2 lid');h.shot('crocks');h.aside()
  h.grab('A crock 2 lid');n=h.get('A crock 2','t.level');h.give('A crock 2 lid','A crock 2');assert h.get('A crock 2 lid',"t.nest?.on?.id")=='A crock 2',h.thing('A crock 2 lid')
  h.poke('A crock 2')
  h.grab('A crock 1 lid');h.aside();h.poke('A crock 1',.6);assert (h.held or '')and h.held!='A crock 1',h.held;h.shot('nut');h.use(wait=.8);assert not h.held
  # Slices of toma, and a candle lit from a match.
  h.at('A',-1.3,-1.0,'A toma');left=h.get('A toma','t.left');h.poke('A toma',.7);assert h.get('A toma','t.left')==left-1 and h.held;h.shot('toma');cut=h.held;h.look_at(*h.js("(()=>{const w=app.walk.data,p=app.game.camera.position;return [p.x+Math.sin(w.yaw)*3,p.y,p.z+Math.cos(w.yaw)*3]})()"));h.use(wait=.6);assert h.js('app.hands.held.bites')==1,cut;h.shot('bitten');h.aside();h.at('A',-1.3,-1.0,'A toma')
  h.poke('A pantry candle',.4);assert h.get('A pantry candle','t.flame.lit') is True;h.shot('candle')
  # A jug rings, and pours into a mug.
  h.at('A',-2.4,.5,'A jug 1');h.grab('A jug 1');full=h.get('A jug 1','t.vessel.level')
  h.look_at(*h.js("(()=>{const w=app.walk.data;return [w.x-Math.sin(w.yaw)*.9,.2,w.z-Math.cos(w.yaw)*.9]})()"));h.use(hold=1.2);h.shot('pour');assert h.get('A jug 1','t.vessel.level')<full-.05,(full,h.get('A jug 1','t.vessel.level'));h.aside()
  # The desk: drawer, lantern, mug, map, book, letter, box, ruler, chair.
  h.at('A',1.2,-.58,'A desk drawer 1');h.pull('A desk drawer 1',(0,90),(0,240));assert h.val('A desk drawer 1')>.1,h.thing('A desk drawer 1');h.swing('A desk drawer 1',.4);h.shot('drawer')
  h.poke('A compass');h.shot('compass')
  h.at('A',1.8,-.58,'A desk lantern');lit=h.get('A desk lantern','t.flame.lit');h.poke('A desk lantern');assert h.get('A desk lantern','t.flame.lit')!=lit;h.poke('A desk lantern');h.shot('lantern')
  assert not h.logs,h.logs
  print('ok',h.frame_ms())
if __name__=='__main__':main()
