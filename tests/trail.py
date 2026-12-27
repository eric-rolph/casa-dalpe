"""Ways of getting about the hill, shared by the touch_wild replays."""
from reach import Hands
class Trail(Hands):
 def until(self,text,limit=12,why=''):
  for _ in range(int(limit/.1)):
   v=self.js(text)
   if v:return v
   self.wait(.1)
  raise AssertionError((why or text,self.report()))
 def T(self,id,f):return self.js("(()=>{const t=app.hands.get('%s');return %s})()"%(id,f))
 def spot(self,x,z,d):
  """Nearest clear ground about d from a point, keeping to the path side."""
  for k in (1,1.25,1.5,1.8,.7):
   p=self.js("(([x,z,d])=>{const g=app.game;let b=null,s=1e9;for(let a=0;a<6.28;a+=.2)for(const r of [d,d*1.15,d*.85]){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(g.blocked(X,Z,.2))continue;const c=app.hands.wild.pathAt(X,Z);if(c<s){s=c;b=[X,Z]}}return b})([%f,%f,%f])"%(x,z,d*k))
   if p:return p
 def aim(self,x,y,z,wait=.35):
  self.look_at(x,y,z,.12);self.look_at(x,y,z,.05);self.page.mouse.move(640,361);self.page.mouse.move(640,360);self.wait(wait)
 def go(self,id,d=1.05,dy=0,check=True):
  a=self.thing(id)['at'];p=self.spot(a[0],a[2],d);self.stand(*p,wait=.3);self.aim(a[0],a[1]+dy,a[2])
  if check:self.until("app.hands.hover?.thing?.id==='%s'"%id,4,'aim at '+id)
 def goto(self,p,d=1.):q=self.spot(p[0],p[2],d);self.stand(*q,wait=.3);self.aim(*p)
 def under(self):return self.js("app.hands.get('underfoot').report().kind")
 def pull(self,dx,dy,n=16,dt=.03,up=True):
  self.page.mouse.down()
  for i in range(1,n+1):self.page.mouse.move(640+dx*i/n,360+dy*i/n);self.wait(dt)
  if up:self.page.mouse.up()
 def take(self,id,d=1.05,dy=0):self.go(id,d,dy);self.click();assert self.held==id,(id,self.report())
 def drop(self):
  if self.held:self.js("app.hands.vanish(app.hands.held)");self.wait(.15)
 def stems(self,test,x,z,r=6,n=12):
  return self.js("(([x,z,r,n])=>{const w=app.hands.wild,out=[];w.around(w.turf,x,z,r,o=>{if(!o.gone&&(%s)&&!app.game.blocked(o.x,o.z,.3))out.push([o.x,o.m.geometry.attributes.position.getY(o.i),o.z,Math.hypot(o.x-x,o.z-z)])});return out.sort((a,b)=>a[3]-b[3]).slice(0,n)})([%f,%f,%f,%d])"%(test,x,z,r,n))
 def pebbles(self,test,x,z,r=6,n=12):
  return self.js("(([x,z,r,n])=>{const w=app.hands.wild,out=[];w.around(w.stones,x,z,r,o=>{if(!o.taken&&(%s)&&!app.game.blocked(o.x,o.z,.3))out.push([o.x,o.y,o.z,Math.hypot(o.x-x,o.z-z),o.id])});return out.sort((a,b)=>a[3]-b[3]).slice(0,n)})([%f,%f,%f,%d])"%(test,x,z,r,n))
 def gather(self,spots,kind,count=1):
  """Pick a few of one kind, wherever the hand can reach them."""
  k=0
  for p in spots:
   self.goto(p[:3],.9)
   if self.under()==kind:self.click();k+=1
   if k==count:return k
  raise AssertionError((kind,k,self.report()))
 def weather(self,day,name=None,hour=1):
  self.js("(([d,w,h])=>{const s=app.state;s.day=d;s.hour=h;if(w)s.weather=w;app.refresh()})([%d,%s,%d])"%(day,"'%s'"%name if name else 'null',hour));self.wait(1.2)
