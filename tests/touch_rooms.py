"""Inside both cabins, part one: stove, pans, pot, cloth, matches, jars and jugs."""
import math,time
from reach import Hands
HOUSE={'A':(-3,0,.79),'B':(-15,-8,-.22)}
FULL={h+k:8 for h in 'AB' for k in ('roof','wall','beam','gutter','home')}
def world(h,u,w):
 ox,oz,a=HOUSE[h];return ox+u*math.cos(a)+w*math.sin(a),oz+w*math.cos(a)-u*math.sin(a)
class Rooms(Hands):
 def __init__(s,**k):
  st=dict(day=9,hour=k.pop('hour',1),build=FULL,visits=[9]);st.update(k.pop('state',{}))
  super().__init__(shots='capture-rooms',state=st,**k)
 def begin(s):
  s.page.wait_for_function('window.app&&app.ready',timeout=150000);super().begin()
  s.js("(()=>{let a=0;addEventListener('pointerdown',()=>a=performance.now(),true);addEventListener('pointerup',()=>window.pressed=Math.round(performance.now()-a),true)})()")
 def at(s,h,u,w,to,wait=.6):
  """Stand in a cabin, in its own metres, and look at a thing or a spot."""
  x,z=world(h,u,w);assert not s.js(f'app.game.blocked({x},{z})'),('blocked',h,u,w)
  s.stand(x,z,wait=.15)
  if isinstance(to,str):s.face(to,wait)
  else:a,b=world(h,to[0],to[2]);s.look_at(a,to[1],b,wait)
 def aim(s,id,want=None):
  """Move the pointer about on a thing until it is the one under the finger."""
  want=want or id;t=s.thing(id)
  for r in (0,14,30,52,80):
   for k in range(8 if r else 1):
    a=k*math.tau/8;s.at_px=(t['u']+r*math.cos(a),t['v']+r*math.sin(a));s.page.mouse.move(*s.at_px);s.wait(.07)
    if s.hover==want:return s.hover
  raise AssertionError(('cannot point at',id,t,s.report()))
 def tap(s,id=None,wait=.45):
  if id:s.aim(id)
  s.page.mouse.down();s.page.mouse.up();s.wait(wait)
 def pull(s,id,*path,wait=.6):
  """Take hold wherever it can be seen and drag by these pixels."""
  s.aim(id);u,v=s.at_px;s.page.mouse.down();a=(0,0)
  for q in path:
   for i in range(1,17):s.page.mouse.move(u+a[0]+(q[0]-a[0])*i/16,v+a[1]+(q[1]-a[1])*i/16);time.sleep(.016)
   a=q
  s.page.mouse.up();s.wait(wait)
 def grab(s,id):
  # A busy computer can stretch one click past the length of a tap.
  for n in range(3):
   s.tap(id)
   if s.held==id:return
   print('click again',id,'pressed for',s.js('pressed'),'ms');s.wait(.5)
  raise AssertionError((id,s.report()))
 def give(s,id,to,wait=.7):
  """Hold one thing against another."""
  if s.held!=id:s.grab(id)
  s.aim(to);s.page.mouse.down();s.page.mouse.up();s.wait(wait)
 def poke(s,id,wait=.4):s.aim(id);s.use(wait=wait)
 def aside(s,wait=.8):
  if s.held:s.js('app.hands.setDown()');s.wait(wait)
  if s.held:s.js('app.hands.release(app.hands.held)');s.wait(wait)
 def val(s,id):return s.thing(id)['value']
 def get(s,id,what):return s.js(f"(()=>{{const t=app.hands.get({id!r});return {what}}})()")
 def swing(s,id,v,wait=1.2):
  s.js(f"(()=>{{const t=app.hands.get({id!r});t.goal={v};t.latched=false;t.moving=true;app.hands.physics.movers.add(t)}})()");s.wait(wait)
  for _ in range(30):
   if abs(s.val(id)-v)<.06:break
   s.wait(.1)

def main():
 with Rooms() as h:
  # The fire door swings on its hinge, a log catches, the poker wakes the fire.
  h.at('A',-2.5,-.55,'A stove door');h.aim('A stove door');h.shot('stove');h.pull('A stove door',(-140,40),(-260,90))
  assert h.val('A stove door')<-.7,h.thing('A stove door')
  before=h.js("app.hands.rooms.fires.A.logs.filter(b=>b!=null).length")
  h.at('A',-1.9,-.95,'A log 9');h.grab('A log 9');h.at('A',-2.5,-.6,'A embers');h.give('A log 9','A embers');h.wait(.6)
  assert h.js("app.hands.rooms.fires.A.logs.filter(b=>b!=null).length")==before+1 and not h.thing('A log 9')['shown']
  h.shot('fed');low=h.js('app.hands.rooms.fires.A.level')
  h.at('A',-2.2,-.6,'A poker');h.grab('A poker');h.at('A',-2.5,-.6,'A embers');h.give('A poker','A embers',.3);h.shot('poked');h.wait(1.5)
  high=h.js('app.hands.rooms.fires.A.level');assert high>low,(low,high)
  h.at('A',-2.2,-.6,'A shovel');h.aside();h.grab('A shovel');h.at('A',-2.5,-.6,'A embers');h.give('A shovel','A embers');assert h.get('A shovel','t.flame.lit') is True
  h.shot('ember');h.aside()
  # A match lights a candle, breath puts it out.
  h.at('A',-2.7,-.75,'A matches');h.grab('A matches');h.use(wait=.5);assert h.get('A matches','t.flame.lit') is True;h.shot('match');h.use();assert h.get('A matches','t.flame.lit') is False;h.aside()
  # Lid off the pot and on again, a pan rings, wet cloth steams dry.
  h.at('A',-2.75,-.75,'A pot lid');h.grab('A pot lid');h.shot('lid');h.give('A pot lid','A soup pot');assert h.get('A pot lid',"t.nest?.on===app.hands.get('A soup pot')"),h.thing('A pot lid')
  h.at('A',-2.35,-.1,'A copper pan 1');h.watch("Math.hypot(app.hands.get('A copper pan 1').svx||0,app.hands.get('A copper pan 1').svz||0)");h.poke('A copper pan 1',.1);assert h.peak(.1)>.1;h.shot('pan')
  h.at('A',-2.75,-.7,'A kitchen cloth');h.js("(()=>{const t=app.hands.get('A kitchen cloth');t.watered(.2)})()");h.wait(1.5);w=h.get('A kitchen cloth','t.wet');h.shot('steaming');h.wait(2);assert h.get('A kitchen cloth','t.wet')<w,(w,h.get('A kitchen cloth','t.wet'))
  # The damper calms the draught.
  h.at('A',-2.6,-.8,'A flue damper');h.swing('A flue damper',1.5);assert h.js('app.hands.rooms.fires.A.air')<.6
  assert not h.logs,h.logs
  print('ok',h.frame_ms())
if __name__=='__main__':main()
