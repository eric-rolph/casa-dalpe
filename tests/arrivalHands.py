"""Shared steps for the first arrival replays: jump to a stage, find a free
place to stand beside a thing, and aim at a point on it."""
import json,math
import playwright.sync_api as pw
from reach import Hands
# Several builds share this machine. A slow first load is not a failure.
_go=pw.Page.goto;pw.Page.goto=lambda s,u,**k:_go(s,u,**{'timeout':120000,**k})
from workshop import Visitor
V='app.game.camera.position.constructor'
CLEAN=dict(clear=0,camp=0,cargo=0,heat=0,herbs=0,path=0,rounds=0,base=dict(A=0,B=0))
class Days(Hands):
 def __init__(self,shots,established=False,**k):super().__init__(established=established,shots=shots,**k)
 def stage(self,**k):
  """Set the camp to a stage the way finished work does, and let things settle."""
  self.js('(f=>{Object.assign(app.state.farm,f);app.refresh()})(%s)'%json.dumps({**CLEAN,**k}));self.wait(1.4)
 def shown(self,*starts):return {i for i,t in self.all().items() if t['shown'] and i.startswith(starts)}
 def free(self,x,z):return not self.js(f'app.game.blocked({x},{z})')
 def near(self,id,d=1.3,turn=.4):
  x,y,z=self.thing(id)['at']
  for k in range(32):
   a=turn+k*math.pi/8;r=d+.3*(k>15);X,Z=x+math.sin(a)*r,z+math.cos(a)*r
   if self.free(X,Z):self.stand(X,Z,wait=.2);return self.aim((x,y,z))
  raise AssertionError('no room beside '+id+str((x,y,z)))
 def on(self,id,x,y,z):return self.js("app.hands.get('%s').root.localToWorld(new %s(%s,%s,%s)).toArray()"%(id,V,x,y,z))
 def aim(self,p):
  self.look_at(*p,wait=.3);u,v=self.js("(p=>{const v=new %s(...p).project(app.game.camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]})(%s)"%(V,json.dumps(list(p))))
  self.page.mouse.move(u,v);self.wait(.2);return self.hover
 def beside(self,id,p,d=1.4):
  """Find a side from which that point of the thing can be touched."""
  for k in range(16):
   a=.4+k*math.pi/8;X,Z=p[0]+math.sin(a)*d,p[2]+math.cos(a)*d
   if self.free(X,Z):
    self.stand(X,Z,wait=.12)
    if self.aim(p)==id:return True
  return False
 def lift(self,id,turn=.4):
  """Walk round until the thing itself is under the pointer, then take it."""
  for k in (0,1.6,3.1,4.7):
   if self.near(id,1.15,turn+k)==id:break
  self.click(wait=.5);assert self.held==id,(id,self.report())
 def down(self,x,z,y=None):
  """Set what is held on the ground there."""
  self.aim((x,0 if y is None else y,z));self.click(wait=.9);assert self.held is None,self.report()
 def lose(self):
  if self.held:self.js('app.hands.setDown(false)&&0');self.wait(.6)
 def pull(self,du,dv,steps=20):
  u,v=640,360;self.page.mouse.down()
  for i in range(1,steps+1):self.page.mouse.move(u+du*i/steps,v+dv*i/steps);self.wait(.016)
 def drop(self,wait=.7):self.page.mouse.up();self.wait(wait)
 def work(self,task,shot=None):
  """Do one stage of a real activity through the journal with real gestures."""
  v=Visitor.__new__(Visitor);v.a=self.page;v.errors=[];v.samples=[];v.report=[[task,0]];v.out=self.shots;last=0
  v.go(task)
  for _ in range(36):
   self.page.wait_for_function('n=>!app.telemetry.work||(app.telemetry.work.ready&&app.telemetry.work.settled&&app.telemetry.work.step!==n)',arg=last,timeout=40000)
   w=v.tele().get('work')
   if not w:break
   if not last:
    self.wait(.6);w=v.tele()['work']
    if shot:self.shot(shot)
   if 'copper keeper' in w['hint']:self.wait(.6);w=v.tele()['work']
   last=w['step'];v.use(w);self.wait(.1)
  v.waitfor('walk');self.wait(.3)
  if v.tele()['review']:v.key('Escape')
  self.wait(.9)
