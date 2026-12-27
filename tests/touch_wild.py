"""Signs, cairns, boulders, rails, bark, fruit, sticks and stones along the trail, and all of it still there tomorrow."""
import math
from trail import Trail
dist=lambda a,b:math.dist(a,b)
with Trail(shots='capture-wild',state=dict(day=0,hour=1,handy=1,weather='Clear skies')) as h:
 T=h.T
 # A board tips under the hand and swings back to its own idea of level.
 h.go('sign Il Rivo',1.2);h.pull(0,70,up=False);assert abs(T('sign Il Rivo','t.value'))>.08;h.shot('sign');h.page.mouse.up()
 h.until("Math.abs(app.hands.get('sign Il Rivo').value)<.06",8)
 # The top of the cairn comes off and goes back on.
 top=h.thing('cairn 1.9')['at'];h.take('cairn 1.9',1.0);under=h.thing('cairn 1.8')['at']
 h.shot('cairn');h.aim(under[0],under[1]+.02,under[2]);h.click(wait=1.6);now=h.thing('cairn 1.9')['at'];assert dist(now,top)<.07,(top,now)
 # Under the boulder: damp earth. It stays up when it is leaned right over.
 h.go('boulder 3');h.pull(0,-230,24,up=False);h.until("app.hands.get('boulder 3').value>.8",3);h.page.mouse.up();h.wait(1.4);assert T('boulder 3','t.value')>1,T('boulder 3','t.value')
 assert h.js("app.hands.wild.lures.ground.some(o=>o.kind==='soil')");h.shot('boulder')
 # Stand well back and keep still, and the robin comes to see.
 b=h.thing('boulder 3')['at'];h.goto(b,2.7);h.until("app.game.birds.report().birds.some(b=>b.site==='lure'&&b.state!=='flight')",40,'robin');h.shot('robin')
 # A larch rail lifts out of its pegs and drops back in.
 r=h.thing('rail 1 upper')['at'];h.go('rail 1 upper',1.2);h.click();assert h.held=='rail 1 upper';assert h.thing('rail 1 upper')['peg'] is None;h.shot('rail')
 h.aim(*r);h.click(wait=1);assert h.thing('rail 1 upper')['peg'],h.thing('rail 1 upper')
 # Loose bark comes away and hooks on again.
 h.take('bark plate 1');at=h.js("app.hands.pegs.find(p=>p.id==='bark 1').at.toArray()");h.shot('bark');h.aim(*at);h.click(wait=1);assert h.thing('bark plate 1')['peg']=='bark 1'
 # Stones by the post have a socket each.
 h.take('foot stone 3.1',1.0);h.aim(*h.js("app.hands.pegs.find(p=>p.id==='socket 3.1').at.toArray()"));h.click(wait=1);assert h.thing('foot stone 3.1')['peg']=='socket 3.1'
 # The fallen beech is a seat in dry weather.
 h.go('fallen beech',1.2);h.click(wait=1.6);assert h.js('!!app.walk.seat');low=h.js('app.game.camera.position.y');l=h.thing('fallen beech')['at'];assert .5<low-l[1]<1.1,(l,low);h.shot('seat')
 h.page.keyboard.down('w');h.wait(.3);h.page.keyboard.up('w');assert not h.js('!!app.walk.seat')
 # An apple is eaten a bite at a time.
 h.take('apple 2');h.use();h.use();assert T('apple 2','t.bites')>0;h.shot('apple');h.drop()
 # Chestnuts come out of the burr.
 h.take('burr 2');n=h.js('app.hands.things.length');h.use(wait=.8);assert h.js('app.hands.things.length')>=n+2;h.shot('burr');h.drop()
 # A flat stone goes across the pool, a cone rides on it.
 W=h.js("(()=>{const w=app.hands.wild.water;return [w.pool.x,w.level,w.pool.z]})()")
 cone=next(k for k,t in h.all().items() if k.startswith('cone') and t['shown'])
 h.take(cone,.9);h.goto([W[0],W[1],W[2]],2.3);h.throw(640,360,.3,2.2);c=h.thing(cone)['at']
 for _ in range(40):
  if abs(c[1]-W[1])<.05:break
  h.wait(.1);c=h.thing(cone)['at']
 if dist((c[0],c[2]),(W[0],W[2]))<.8:assert abs(c[1]-W[1])<.05,(c,W)
 h.gather(h.pebbles("o.r>.04&&o.r<.1",W[0],W[2]+2,9,30),'stone');s=h.held;assert s.startswith('stone')
 h.goto([W[0],W[1],W[2]],2.3);h.throw(640,360,.5,1.6);h.shot('pool');assert not h.held
 # What was moved is found where it was left.
 keep=['cairn 1.9','boulder 3',s,cone,'bark plate 1'];was={k:h.thing(k)['at'] for k in keep};h.wait(1.2)
 # The cone on the water drifts on, so its place is the one it is saved with.
 was[cone]=h.thing(cone)['at'];h.reload();h.wait(.6)
 for k in keep:assert dist(h.thing(k)['at'],was[k])<.06,(k,was[k],h.thing(k)['at'])
 h.go('cairn 1.4',1.15,check=False);h.wait(1);assert dist(h.thing('cairn 1.9')['at'],was['cairn 1.9'])<.06
 assert not h.logs,h.logs
 print('ok',h.frame_ms())
