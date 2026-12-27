"""Inside both cabins, part five: one thing put to another. Tongs, vise, creel, kettle, snowshoe, letter, sweets, marbles, top."""
from touch_rooms import Rooms,world
def spot(h,c,u,y,w):
 x,z=world(c,u,w);h.look_at(x,y,z);h.wait(.3)
def drawer(h,id,u,out=.36):
 """Open the drawer that this thing lies in."""
 k=h.get(id,'t.nest?.on?.id');h.at(id[0],u,-.58,k);h.swing(k,out);h.at(id[0],u,-.58,id);return k
def main():
 with Rooms() as h:
  # The tongs lift out a burning log. It lights a candle and goes back in the stove.
  n="app.hands.rooms.fires.A.logs.filter(b=>b!=null).length"
  h.at('A',-2.5,-.55,'A stove door');h.swing('A stove door',-1.9);full=h.js(n)
  h.at('A',-2.2,-.6,'A tongs');h.grab('A tongs');h.at('A',-2.5,-.6,'A embers');h.give('A tongs','A embers')
  assert h.js(n)==full-1 and h.get('A tongs','t.brand')>0;h.shot('brand')
  h.at('A',-1.3,-1.0,'A pantry candle');h.give('A tongs','A pantry candle');assert h.get('A pantry candle','t.flame.lit') is True;h.shot('candle')
  h.at('A',-2.5,-.6,'A embers');h.give('A tongs','A embers');assert h.js(n)==full and h.get('A tongs','t.brand') is None;h.aside()
  # A letter unfolds, the sweet tin shows what it holds.
  k=drawer(h,'A old letter',1.2);h.grab('A old letter');spot(h,'A',1.2,1.3,-1.6);h.use(wait=1.2);h.shot('letter');h.use(wait=.8);h.aside()
  h.at('A',1.2,-.58,'A honey drops');h.poke('A honey drops',1);assert h.thing('A honey drop 1')['shown'];h.shot('sweets');h.poke('A honey drops',1);h.swing(k,0)
  # Water from the kettle goes into the mug.
  h.at('B',-2.5,-.55,'B kettle');h.js("(()=>{const v=app.hands.get('B kettle').vessel;v.level=.7})()");h.grab('B kettle');m=h.js("(()=>{const v=app.hands.get('B desk mug').vessel;return v.level=.2})()")
  h.at('B',.7,-.58,'B desk mug');h.page.keyboard.down('e');h.wait(1.5);h.shot('poured');h.wait(1.8);h.page.keyboard.up('e');h.wait(.8);v=h.get('B desk mug','t.vessel.level');assert .7<v<1,(m,v);h.aside()
  # A ruler is wound up in the vise, and falls out when the jaws open.
  h.at('B',.7,-.58,'B ruler');h.grab('B ruler');h.at('B',.2,-1.4,'B vise');h.give('B ruler','B vise',1.6)
  assert h.get('B ruler','t.nest?.on?.id')=='B vise',h.thing('B ruler');h.shot('clamped')
  h.swing('B vise',6,1.6);assert h.get('B ruler','t.nest?.on?.id') is None
  # The top spins on the desk, a marble rolls away over the floor.
  k=drawer(h,'B spinning top',.9);h.grab('B spinning top');h.swing(k,0,.5);h.at('B',.9,-.58,(1.15,.948,-1.55));h.use(wait=1.6);assert h.held is None;h.shot('spinning')
  k=drawer(h,'B marble 2',.9);h.grab('B marble 2');h.swing(k,0,.5);h.at('B',-.4,.9,(-1.5,.1,-.6));h.use(wait=1.2);assert h.held is None and h.thing('B marble 2')['at'][1]<.2,h.thing('B marble 2');h.shot('marble')
  # A creel comes down from the loft, takes a log and is tipped out.
  h.at('B',.9,.9,'B creel 1');h.grab('B creel 1');spot(h,'B',.1,.1,.3);h.page.mouse.move(640,360);h.wait(.1);h.page.mouse.down();h.page.mouse.up();h.wait(1);assert h.thing('B creel 1')['at'][1]<.5,h.thing('B creel 1')
  h.at('B',-1.5,-.7,'B log 9');h.grab('B log 9');h.at('B',.9,.9,'B creel 1');h.give('B log 9','B creel 1');assert h.get('B log 9','t.nest?.on?.id')=='B creel 1';h.shot('creel')
  h.grab('B creel 1');h.use(wait=1.4);assert h.get('B log 9','t.nest?.on?.id') is None;h.aside()
  # Out in the snow a snowshoe comes up caked, and sheds when clapped.
  u,w=next(q for q in [(2,1.2),(1.8,1.4),(2.4,1.4),(1.6,1.2)] if not h.js('app.game.blocked(%f,%f)'%world('B',*q)));h.at('B',u,w,'B snowshoe 1');h.grab('B snowshoe 1');h.stand(-9,2);h.look_at(-9,0,.6);h.wait(.5);h.use(wait=.5);assert h.get('B snowshoe 1','t.caked')==1;h.shot('snowshoe')
  h.look_at(-6,3,-6);h.use(wait=.4);assert h.get('B snowshoe 1','t.caked')<.6;h.aside()
  assert not h.logs,h.logs
  print('ok',h.frame_ms())
if __name__=='__main__':main()
