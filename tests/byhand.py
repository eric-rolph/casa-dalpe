"""Work that used to be a scene of its own and is now done with the real
things: firewood, the cat, the barrow, the spring, the range and the panel.
The older replays borrow these steps through borrow(visitor)."""
import math
from reach import Hands,Mouse,Keys
V='app.game.camera.position.constructor'
class Day(Hands):
 def log(self,*a):print('  by hand:',*a,flush=True)
 def spot(self,id):return self.js("app.game.spots.find(o=>o.id==='%s').pos.toArray()"%id)
 def text(self):return self.js("document.querySelector('#bottom').innerText.replace(/\\s+/g,' ').trim()")
 def screen(self):return self.js('app.telemetry.screen')
 def eye(self):return [round(v,2) for v in self.js('app.game.camera.position.toArray()')]
 def middle(self,id):return self.js("(()=>{const t=app.hands.get('%s'),v=new %s;t.root.getWorldPosition(v);return (t.box?v.add(t.box.getCenter(new %s).applyQuaternion(t.root.quaternion)):v).toArray()})()"%(id,V,V))
 def around(self,p,far=(1.2,1.5,1.9)):
  for r in far:
   for k in range(16):
    x,z=p[0]+r*math.sin(.6+k*.39),p[2]+r*math.cos(.6+k*.39)
    if not self.js(f'app.game.blocked({x},{z},.24)'):yield x,z
 def aim(self,id,step=22,n=6):
  """Move the pointer until this very thing answers. Where that may be is asked
  of the game's own line of sight, so nobody waits for a picture at every try."""
  t=self.thing(id);w=self.page.viewport_size
  at=[(t['u']+dx,t['v']+dy) for dx,dy in sorted(((i*step,j*step) for i in range(-n,n+1) for j in range(-n,n+1)),key=lambda p:p[0]**2+p[1]**2)]
  at=[p for p in at if 4<p[0]<w['width']-4 and 4<p[1]<w['height']-4]
  hits=self.page.evaluate("([id,at])=>{const h=app.hands,p=h.pointer,o=[];p.inside=true;p.fresh=h.time;for(const [x,y] of at){p.x=x;p.y=y;if(h.look()?.thing?.id===id)o.push([x,y])}return o}",[id,at])
  for u,v in hits[:8]:
   self.page.mouse.move(u,v);self.wait(.05)
   if self.hover==id:
    self.wait(.12)
    if self.hover==id:return True
  return False
 def reach(self,id,p=None,**k):
  """Find a place to stand from which it can be touched."""
  p=p or self.middle(id)
  for x,z in self.around(p,**k):
   self.stand(x,z,wait=.3);self.look_at(*p,wait=.3)
   if self.aim(id):return True
  raise AssertionError(('out of reach',id,p,self.report()))
 def tap(self,wait=.5):self.page.mouse.down();self.page.mouse.up();self.wait(wait)
 def lose(self):self.js('app.hands.held&&app.hands.release(app.hands.held)');self.wait(.3)
 def take(self,id,**k):
  for _ in range(3):
   self.reach(id,**k);self.tap()
   if self.held==id:return
  raise AssertionError(('not in the hand',id,self.report()))
 def until(self,test,s=6):
  for _ in range(int(s/.1)):
   if self.js(test):return True
   self.wait(.1)
  return False
 def arrive(self,id):
  """An entry in the journal only walks there. The thing itself is what is found."""
  self.until('!app.walk.data.route',30);self.wait(.6);assert self.screen()=='walk',self.screen()
  at,me=self.middle(id),self.eye();assert math.dist((at[0],at[2]),(me[0],me[2]))<2.6,(id,at,me)
 def axe(self):
  """It bites deep. Work it to and fro and it lets go."""
  if self.held=='splitting axe':return
  self.reach('splitting axe')
  for _ in range(8):
   self.tap(.6)
   if self.held=='splitting axe':return
   # A splinter or a leaf from beside the block came along instead.
   if self.held:self.lose()
   self.aim('splitting axe')
  raise AssertionError(('the axe is stuck',self.report()))
 def split(self,*rounds):
  self.axe()
  for n in rounds:
   for _ in range(3):
    if self.thing('split half %da'%n)['shown']:break
    self.reach('fir round %d'%n);self.page.keyboard.press('e');self.wait(2.4)
   assert self.thing('split half %da'%n)['shown'] and self.thing('split half %db'%n)['shown'],n
 def stack(self,*halves):
  """Lay split halves on the rack, one at a time."""
  rack=self.middle('split larch rack')
  for id in halves:
   if self.held!=id:self.take(id)
   self.stand(rack[0]-.05,rack[2]+1.5,wait=.3);self.look_at(*rack)
   if not self.aim('split larch rack',30,8):self.reach('split larch rack')
   was=self.js('app.state.wood|0');self.page.keyboard.press('e');self.wait(.8)
   assert self.js('app.state.wood|0')==was+1,(id,was,self.report())
 def firewood(self):
  """Three logs, as many as one bundle gives."""
  self.split(1,2);self.lose();self.stack('split half 1a','split half 1b','split half 2a');self.wait(.5)
 def pet(self):
  """Stroke him until he purrs with his whole body."""
  was=self.js('app.state.pets||0');self.reach('Micio');t=self.page.mouse;u,v=t.x,t.y;t.down()
  for i in range(60):
   for k in range(1,9):t.move(u+(36 if i%2 else -36)*(k/4-1),v+3*(i%2));self.wait(.012)
   if self.js('app.state.pets||0')>was:break
  t.up();self.wait(.4);assert self.js('app.state.pets||0')==was+1,(was,self.js('app.game.micio.act.affection'))
 def spring(self):
  self.stand(-10.5,6.35);self.look_at(-10,1.2,4.7);self.drag('spring wheel',[(-150,30)],dx=20,dy=8)
  assert self.thing('spring wheel')['value']>.6 and self.js('app.state.water===app.state.day'),self.thing('spring wheel')
 def jug(self,until='app.state.drawn===app.state.day'):
  """Stand the pail under the tap of the rain barrel, let it run and shut it again."""
  under=(-9.5,.03,8.745);wheel="app.hands.get('rain butt wheel').value"
  if math.dist(self.thing('pail')['at'][::2],under[::2])>.15:
   if self.held!='pail':self.take('pail')
   self.stand(-9.4,7.65,wait=.3);self.look_at(*under);w=self.page.viewport_size;self.page.mouse.move(w['width']/2,w['height']/2);self.wait(.2);self.tap(1.2)
   assert self.held is None and math.dist(self.thing('pail')['at'][::2],under[::2])<.15,self.thing('pail')
  self.reach('rain butt wheel');self.tap();assert self.until(wheel+'>2.5'),self.js(wheel)
  ran=self.until(until,60)
  self.reach('rain butt wheel');self.tap();assert self.until(wheel+'<.1'),self.js(wheel)
  assert ran and self.js('app.state.drawn===app.state.day&&app.state.water===app.state.day'),(until,self.js('[app.state.rainJar,app.state.drawn,app.state.water,app.state.day]'),self.report())
 def left(self):
  """What is left in the barrel, in jugs. A pail is only a part of one."""
  return self.js("app.state.rainJar-(app.state.things['rain butt wheel']?.[1]||0)")
 def snow(self,far=(1.2,1.5,1.9)):
  """Knock at the pole or, from the yard, at a guy rope until the snow slides off."""
  me=self.eye();id='tent pole'
  if math.dist((me[0],me[2]),(6,1))>2.4:id=min((t for k,t in self.all().items() if k.startswith('guy rope') and t['shown']),key=lambda t:math.dist((t['at'][0],t['at'][2]),(me[0],me[2])))['id']
  self.look_at(*self.middle(id))
  if not self.aim(id):assert far,('out of reach where the journal led',id,me);self.reach(id,far=far)
  for _ in range(8):
   if not self.js('app.telemetry.canvasCovered'):break
   self.tap(.8)
  assert not self.js('app.telemetry.canvasCovered') and self.js('app.state.cleared===app.state.day'),(id,self.report())
 def wipe(self,part=1):
  """The flat of a hand over the glass, from the left edge as far as part of it."""
  m=self.page.mouse;dirty='app.game.solar.dirtyGlass()'
  for k in range(4 if part==1 else 1):
   if not self.js(dirty):break
   self.stand(8.15+.3*(k%2),6.2-.3*k);self.look_at(8.63,.95,4.3);assert self.aim('solar glass'),self.report()
   box=self.js("(()=>{const o=[];for(const [x,y] of [[-1,-.62],[1,-.62],[1,.62],[-1,.62]]){const p=app.hands.get('solar glass').root.localToWorld(new %s(x,y,0)).project(app.game.camera);o.push([(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2])}return o})()"%V)
   at=lambda u,w:[sum(q*c for q,c in zip(k,((1-u)*(1-w),u*(1-w),u*w,(1-u)*w))) for k in zip(*box)]
   m.down()
   for j in range(12):
    for i in range(13):m.move(*at((i if j%2==0 else 12-i)/12*part,j/11));self.wait(.02)
   m.up();self.wait(1)
  assert self.js(dirty)==(part<1),'leaves on the glass'
 def sun(self):
  """Wipe the glass, turn the crank until the panel looks at the sun, push the pin."""
  self.wipe();m=self.page.mouse
  day=self.js('app.state.day');goal=-.689+math.cos((day-8)*math.pi/16)*.25;tilt="app.hands.get('solar glass').root.rotation.x"
  if self.js("app.hands.get('panel pin').keep()[0]"):self.reach('panel pin');self.page.keyboard.press('e');self.wait(.4)
  self.reach('panel crank');way=1
  for _ in range(16):
   d=goal-self.js(tilt)
   if abs(d)<.05:break
   self.aim('panel crank');u,v=self.js("(()=>{const p=app.hands.get('panel crank').root.getWorldPosition(new %s).project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]})()"%V)
   r=max(30,math.hypot(m.x-u,m.y-v));a=math.atan2(m.y-v,m.x-u);m.down()
   # Slowly when it is nearly there. The crank runs on for a bit.
   by=.26 if abs(d)>.2 else .13
   for i in range(1,60):
    m.move(u+r*math.cos(a+way*i*by),v+r*math.sin(a+way*i*by));self.wait(.02);e=goal-self.js(tilt)
    if abs(e)<.03 or abs(e)>abs(d)+.05 or e*d<0:break
   m.up();self.wait(.3)
   # Which way it went tells which way to turn next. Against the stop it
   # does not move at all, and that is the wrong way too.
   e=goal-self.js(tilt);went=d-e
   if abs(went)<.01 or went*e<0:way=-way
  self.reach('panel pin');self.page.keyboard.press('e');self.wait(.6);assert self.js('app.state.aligned===app.state.day'),(goal,self.js(tilt),self.report())
 def stoke(self):
  """A split from the pile goes through the iron door."""
  self.stand(2.1,4.35);id=next(k for k,t in self.all().items() if k.startswith('split ') and t['shown'] and t['kind']=='loose' and k!='split larch rack' and 'half' not in k and math.dist(t['at'],(1.6,.4,2.9))<2.2)
  self.take(id);self.stand(2.72,4.35);self.look_at(2.72,.6,3.36)
  self.page.mouse.move(self.page.viewport_size['width']/2,self.page.viewport_size['height']/2);self.wait(.3)
  assert self.hover in('range door','range mouth'),self.hover
  self.page.keyboard.press('e');self.wait(1.8);assert self.held is None and self.js('app.state.fire===app.state.day'),self.report()
 def billet(self):
  """One of the logs from the rack, which keeps the fire in until tomorrow."""
  was=self.js('app.state.wood|0');self.reach('split larch rack');self.tap(.8);assert self.held and self.js('app.state.wood|0')==was-1,self.report()
  self.stand(2.72,4.35);self.look_at(2.72,.6,3.36);w=self.page.viewport_size;self.page.mouse.move(w['width']/2,w['height']/2);self.wait(.3);assert self.hover in('range door','range mouth'),self.hover
  self.page.keyboard.press('e');self.wait(1.8);assert self.held is None and self.js('app.state.wood|0')==was-1,self.report()
  assert self.js('app.state.fire===app.state.day&&app.state.longFire===app.state.day+1'),self.js('[app.state.fire,app.state.longFire,app.state.day]')
 def gravel(self):
  """Take the handles, wheel the load to the mixing boards and tip it out."""
  self.js("app.walk.place(-1.9,7.2,0,0)");self.wait(.4)
  at=self.js("(()=>{const t=app.hands.get('wheelbarrow');return t.root.localToWorld(new %s(.33,.72,1.6)).toArray()})()"%V)
  self.look_at(*at);self.aim('wheelbarrow');self.page.keyboard.press('e');self.wait(1);assert self.js('app.game.haul')<1,'the handles were not taken'
  was=self.js('app.state.gravel||0');keys=self.page.keyboard;goal=(1.32,4.81)
  for _ in range(90):
   d,wheel=self.js("[app.walk.data.x,app.walk.data.z,app.walk.data.yaw]"),self.middle('wheelbarrow')
   turn=math.atan2(-(goal[0]-d[0]),-(goal[1]-d[1]));self.js(f"app.walk.aim({(d[2]-turn+math.pi)%(2*math.pi)-math.pi}*.5,0)")
   if math.dist((wheel[0],wheel[2]),goal)<.75:break
   keys.down('w');self.wait(.18);keys.up('w');self.wait(.05)
  keys.press('e');self.wait(2.2);assert self.js('app.state.gravel||0')==was+1,(was,self.middle('wheelbarrow'),self.eye())
def borrow(v):
 """The same hands for a visitor that an older replay has already started."""
 assert v.a.evaluate('!!app.hands'),'the page shows its hands only under ?review'
 h=Day.__new__(Day);h.page=v.a;h.shots=v.out;h.logs=[]
 if not v.a.__dict__.get('casa_mouse'):v.a.casa_mouse=Mouse(v.a);v.a.casa_keys=Keys(v.a)
 v.a.wait_for_function('app.hands.ready',timeout=60000);return h
def lend(v):
 """Give the plain mouse back to the scenes."""
 v.a.__dict__.pop('casa_mouse',None);v.a.__dict__.pop('casa_keys',None)
