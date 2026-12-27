"""Doors, shutters, sashes, curtains, blinds, hatches and the two hidden caches.

Every leaf is moved with a real mouse. The checks ask what it changed: where a
walker can go, how much day and weather a room gets, and what a flame does."""
import math
from reach import Hands
CAB={'A':(-3,0,.79),'B':(-15,-8,-.22)}
FULL=dict(day=3,hour=1,build={h+k:8 for h in 'AB' for k in ('beam','wall','roof','gutter','home')})
V='app.game.camera.position.constructor'
class Cabin(Hands):
 def spot(s,c,u,w):
  x,z,a=CAB[c];return x+u*math.cos(a)+w*math.sin(a),z+w*math.cos(a)-u*math.sin(a)
 # Stand at u,w in the plan of a cabin and look at another point of it.
 def at(s,c,u,w,tu,y,tw,wait=.4):
  s.stand(*s.spot(c,u,w),wait=.15);x,z=s.spot(c,tu,tw);s.look_at(x,y,z,wait=wait)
 def near(s,i,dx,dz):
  p=s.root(i);s.stand(p[0]+dx,p[2]+dz,wait=.15);s.look_at(*p,wait=.45)
 def root(s,i):return s.js("app.hands.things.find(t=>t.id==='%s').root.getWorldPosition(new %s).toArray()"%(i,V))
 def px(s,x,y,z):return s.js("(()=>{const p=new %s(%f,%f,%f).project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]})()"%(V,x,y,z))
 def pix(s,c,u,y,w):x,z=s.spot(c,u,w);return s.px(x,y,z)
 def tap(s,c,u,y,w,want,wait=.4):
  x,z=s.spot(c,u,w);return s.press(x,y,z,want,wait)
 def press(s,x,y,z,want,wait=.5):
  s.page.mouse.move(*s.px(x,y,z));s.wait(.2);assert s.hover==want,(s.hover,want);s.page.mouse.down();s.page.mouse.up();s.wait(wait)
 def touch(s,i,dy=0,want=None,wait=.5):x,y,z=s.root(i);s.press(x,y+dy,z,want or i,wait)
 def v(s,i):return s.js("(t=>[+t.value.toFixed(3),!!t.latched])(app.hands.things.find(t=>t.id==='%s'))"%i)
 def room(s,c,k):return s.js("app.hands.things.find(t=>t.id==='cabin door %s').room.%s"%(c,k))
 def until(s,f,far=4):
  for _ in range(int(far/.15)):
   if f():return True
   s.wait(.15)
  return False
 def me(s):return s.js('[app.walk.data.x,app.walk.data.z]')
 # Where the walker stands in the plan of a cabin.
 def plan(s,c):
  x,z,a=CAB[c];p,q=s.me();p-=x;q-=z;return p*math.cos(a)-q*math.sin(a),q*math.cos(a)+p*math.sin(a)
 # How far a flame leans, averaged over a second.
 def lean(s,i):return s.js("new Promise(r=>{const f=app.hands.things.find(t=>t.id==='%s').flame;let n=0,a=0;const k=setInterval(()=>{a+=f.lean.length();if(++n>30){clearInterval(k);r(a/n)}},33)})"%i)

with Cabin(state=FULL,shots='capture-openings') as h:
 h.wait(1);all_=h.all()
 assert sum(k.startswith('shutter ') for k in all_)==16 and sum(k.startswith('window ') for k in all_)==16 and sum(k.startswith('hatch ') for k in all_)==4,len(all_)
 # A click swings the door shut behind you. It latches and the room goes quiet.
 h.at('A',0,4.5,0,1.2,2.3);wide=h.room('A','air');assert not h.js('app.game.blocked(%f,%f)'%h.spot('A',0,2.33))
 h.at('A',.2,.9,-1.58,1.2,2.11);h.shot('open')
 p=h.pix('A',-1.58,1.2,2.11);h.page.mouse.move(*p);h.wait(.2);assert h.hover=='cabin door A',h.hover
 h.page.mouse.down();h.page.mouse.up();assert h.until(lambda:h.v('cabin door A')==[0,True]),h.v('cabin door A')
 h.wait(.5);shut=h.room('A','air');assert shut<.35*wide,(wide,shut)
 assert h.js('app.game.blocked(%f,%f)'%h.spot('A',0,2.33));h.at('A',.4,-.6,0,1.1,2.3);h.shot('shut')
 # Walking into it finds the latch, from inside and then from outside.
 for w,yaw in ((1.5,math.pi),(4.2,0)):
  h.at('A',.1,w,.1,1.4,2.33);h.page.keyboard.down('w');ok=h.until(lambda:(h.plan('A')[1]>3.1) if w<2 else (h.plan('A')[1]<1.5),6);h.page.keyboard.up('w')
  assert ok,(w,h.plan('A'),h.v('cabin door A'))
  h.at('A',0,4.5,0,1.2,2.3)
  if h.v('cabin door A')[0]>.1 and w<2:
   h.at('A',.2,.9,-1.58,1.2,2.11);h.tap('A',-1.58,1.2,2.11,'cabin door A');assert h.until(lambda:h.v('cabin door A')[1])
 # A planned walk treats a shut door as a way in.
 h.js("(()=>{const t=app.hands.things.find(t=>t.id==='cabin door B');t.value=0;t.latched=true;t.goal=null;t.v=0;t.pose(0);t.changed(0,true);t.moving=true;app.hands.physics.movers.add(t)})()")
 h.at('B',.4,6,0,1.4,2.3);x,z=h.spot('B',0,0);assert h.js("app.walk.route({id:'way in',label:'',pos:new %s(%f,0,%f)},()=>{})"%(V,x,z)) is not False
 assert h.until(lambda:h.plan('B')[1]<1.4,9),(h.plan('B'),h.v('cabin door B'));assert h.v('cabin door B')[0]>1;h.wait(.6)
 # Shutters: a push folds them over the window, and the dog holds them back.
 h.at('A',2.4,4.9,2.38,1.7,2.9);day=h.room('A','win[1].day');h.tap('A',3.3,1.9,2.95,'shutter A east right',.2);assert h.until(lambda:h.v('shutter A east right')==[0,True]),h.v('shutter A east right')
 h.wait(.5);half=h.room('A','win[1].day');assert half<day-.3,(day,half);h.shot('shutter')
 h.tap('A',2.7,1.9,2.93,'shutter A east right',.2);assert h.until(lambda:h.v('shutter A east right')[1] and h.v('shutter A east right')[0]>3),h.v('shutter A east right')
 h.page.mouse.move(*h.pix('A',3.3,1.9,2.95));h.wait(.2);h.use(wait=.4);assert not h.v('shutter A east right')[1];assert h.until(lambda:h.v('shutter A east right')[0]<3.085),h.v('shutter A east right')
 # The flowers under it part for a hand, and one comes away. A click at a wall only knocks with it, the key lets go.
 h.page.mouse.move(*h.pix('A',2.38,1.33,3.3));h.wait(.2);assert h.hover=='flower box A east',h.hover;h.use(wait=.6);assert h.held;h.shot('flower');h.page.keyboard.press('g');h.wait(.9);assert h.held is None,h.held
 # A sash swings in and lets the wind at the candle.
 if h.v('cabin door A')[0]>.1:h.at('A',.2,.9,-1.58,1.2,2.11);h.tap('A',-1.58,1.2,2.11,'cabin door A');assert h.until(lambda:h.v('cabin door A')[1]);h.wait(1)
 h.at('A',-2.2,1.2,-2.38,1.55,2.8);still=h.lean('sill candle A west')
 h.tap('A',-2.18,1.7,2.55,'window A west right',.2);assert h.until(lambda:h.v('window A west right')[0]>1.2),h.v('window A west right')
 h.wait(1.2);blown=h.lean('sill candle A west');assert blown>still*1.5+.01,(still,blown);h.shot('sash')
 # A sash that meets a candle on the sill stops against it.
 h.at('A',2.3,1.2,2.38,1.55,2.8);h.tap('A',2.58,1.7,2.55,'window A east right');h.wait(1);h.tap('A',2.13,1.7,2.55,'window A east left');h.wait(1);assert h.v('window A east left')[0]<.4,h.v('window A east left')
 # Carry that candle off, and the sash is free. Another flame lights it again.
 h.touch('sill candle A east',.1);assert h.held=='sill candle A east',h.held;h.use();assert not h.thing('sill candle A east')['lit']
 h.at('A',2.3,.9,2.38,1.05,2.6);h.put(*h.pix('A',2.5,1.1,2.42),wait=1);assert h.held is None and h.thing('sill candle A east')['at'][1]>1,h.thing('sill candle A east')
 # Curtains and blind.
 h.at('A',-2.2,1,-2.38,1.55,2.8);cloth=h.room('A','win[0].cover()');h.tap('A',-2.98,1.9,2.25,'curtain A west left',1.6);assert h.room('A','win[0].cover()')>cloth+.2,(cloth,h.room('A','win[0].cover()'));h.shot('curtain')
 h.at('B',2.3,1,2.38,1.7,2.8);h.tap('B',2.38,2.36,2.2,'blind B east',1.4);a=h.v('blind B east')[0];assert a>.4,a
 x,z=h.spot('B',2.38,2.2);p=h.px(x,2.2,z);h.page.mouse.move(*p);h.wait(.2);assert h.hover=='blind B east',h.hover;h.page.mouse.down()
 for i in range(1,13):h.page.mouse.move(p[0],p[1]+i*7);h.wait(.016)
 h.page.mouse.up();h.wait(.8);b=h.v('blind B east')[0];assert a+.05<b<.99,(a,b);h.shot('blind')
 # A cord opens the hatch in the gable.
 h.at('A',-1.9,1.9,-3.7,1.7,.95);h.touch('hatch A west',wait=.2);assert h.until(lambda:h.v('hatch A west')[0]>.9),h.v('hatch A west');h.at('A',-1.2,.2,-4,4.1,0);h.shot('hatch')
 # The loose board, the tin beneath it, and what is in the tin.
 h.near('loose floorboard',-.55,-.9);h.touch('loose floorboard',.06);assert h.held=='loose floorboard',h.held
 # Turn away first. Let go over the gap and it would drop back into it.
 h.look_at(*(h.spot('A',-.5,.9)[0],.11,h.spot('A',-.5,.9)[1]));h.put(640,400);assert h.held is None and not h.js("app.hands.things.find(t=>t.id==='loose floorboard').bedded()")
 h.near('keepsake tin',-.35,-.6);x,y,z=h.root('keepsake tin');h.page.mouse.move(*h.px(x,y+.025,z));h.wait(.2);assert h.hover=='keepsake tin',h.hover;h.use(wait=1.2);assert h.thing('old photograph')['shown'];h.shot('tin');assert abs(h.root('keepsake tin')[1]-y)<.002
 h.near('loose deck board',-.1,.62);h.touch('loose deck board',.05);assert h.held=='loose deck board',h.held;h.put(980,650);assert h.held is None
 h.touch('lettered brick',.05);assert h.held=='lettered brick',h.held
 for _ in range(3):h.use();h.wait(.25)
 h.wait(.3);h.shot('brick');h.put(330,560)
 # All of it is as it was left when the visitor comes back.
 ids=['cabin door A','cabin door B','shutter A west left','window A west right','window A east left','curtain A west left','blind B east','hatch A west'];kept=[h.v(i)[0] for i in ids];h.wait(1);h.reload();h.wait(.6)
 now=[h.v(i)[0] for i in ids];assert all(abs(a-b)<.03 for a,b in zip(now,kept)),(kept,now)
 assert abs(h.thing('loose deck board')['at'][0]-5.6)>.05
 assert not h.logs,h.logs
 ms=h.frame_ms()
# On the first morning there is no cabin yet, and nothing of one.
with Cabin(established=False,shots='capture-openings') as h:
 h.wait(1);seen=[k for k,t in h.all().items() if t['shown'] and k.split()[0] in('cabin','shutter','window','curtain','blind','hatch','sill','flower')]
 assert not seen,seen;assert h.js('app.game.scene.visible');assert not h.js('app.game.blocked(%f,%f)'%h.spot('A',0,2.33));h.shot('arrival');assert not h.logs,h.logs
print('ok',ms)
