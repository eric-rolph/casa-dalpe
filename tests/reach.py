"""Handle the world with a real mouse. Shared by the touch_*.py replays.

    from reach import Hands
    with Hands(shots='capture-joinery') as h:
        h.stand(-2.9,5.1,yaw=0,pitch=-.4)
        h.pick('green mug'); h.drop_at('table lantern',dx=-90)
"""
import os,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright,Page
BASE=os.environ.get('CASA_URL','http://127.0.0.1:51632')
FLAGS=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']
class Mouse:
 """The real pointer, with the time of each press sent along. On a slow machine
 the gap between down and up grows, and a tap would arrive as a throw."""
 def __init__(s,page):s.c=page.context.new_cdp_session(page);s.old=MOUSE.fget(page);s.x=s.y=0;s.at=None;s.quick=False
 def send(s,kind,when,**k):s.c.send('Input.dispatchMouseEvent',dict(type=kind,x=s.x,y=s.y,timestamp=when,**k))
 def move(s,x,y,steps=1):
  s.quick=False;a,b=s.x,s.y
  for i in range(1,steps+1):s.x,s.y=a+(x-a)*i/steps,b+(y-b)*i/steps;s.send('mouseMoved',time.time(),button='left' if s.at else 'none',buttons=1 if s.at else 0)
 def down(s,button='left',click_count=1):s.at=time.time();s.quick=True;s.send('mousePressed',s.at,button=button,buttons=1,clickCount=click_count)
 def up(s,button='left',click_count=1):
  when=s.at+.07 if s.quick and s.at else time.time();s.at=None;s.send('mouseReleased',when,button=button,buttons=0,clickCount=click_count)
 def click(s,x,y,**k):s.move(x,y);s.down();s.up()
 def wheel(s,dx,dy):s.old.move(s.x,s.y);s.old.wheel(dx,dy)
class Keys:
 def __init__(s,page):s.c=page.context.new_cdp_session(page);s.old=KEYS.fget(page)
 def __getattr__(s,k):return getattr(s.old,k)
 def press(s,key,**k):
  low=key.lower()
  if low not in('g','e'):return s.old.press(key,**k)
  t=time.time();o=dict(key=low,code='Key'+low.upper(),windowsVirtualKeyCode=ord(low.upper()))
  s.c.send('Input.dispatchKeyEvent',dict(type='keyDown',timestamp=t,text=low,**o));s.c.send('Input.dispatchKeyEvent',dict(type='keyUp',timestamp=t+.07,**o))
MOUSE,KEYS=Page.mouse,Page.keyboard
Page.mouse=property(lambda s:s.__dict__.get('casa_mouse') or MOUSE.fget(s))
Page.keyboard=property(lambda s:s.__dict__.get('casa_keys') or KEYS.fget(s))
class Hands:
 def __init__(self,established=True,size=(1280,720),state=None,shots=None,touch=False):
  self.o=dict(established=established,size=size,state=state,touch=touch);self.logs=[]
  self.shots=Path(__file__).parent/shots if shots else None
  if self.shots:self.shots.mkdir(parents=True,exist_ok=True)
 def __enter__(self):
  o=self.o;self.p=sync_playwright().start()
  self.b=self.p.chromium.launch(channel='msedge',headless=True,args=FLAGS)
  self.page=self.b.new_context(viewport=dict(width=o['size'][0],height=o['size'][1]),has_touch=o['touch'],is_mobile=o['touch']).new_page()
  if not o['touch']:self.page.casa_mouse=Mouse(self.page);self.page.casa_keys=Keys(self.page)
  key='casa-dalpe.1' if o['established'] else 'casa-dalpe.arrival.1'
  boot="if(!localStorage.getItem('casa-dalpe.visit')){localStorage.setItem('casa-dalpe.visit','%s');"%key
  # state is merged into a fresh save, e.g. dict(day=9,hour=3,weather='rain').
  if o['state']:boot+="localStorage.setItem('%s',JSON.stringify(%s));"%(key,json.dumps(o['state']))
  self.page.add_init_script(boot+'}')
  self.page.on('console',lambda m:self.logs.append(m.text[:400]) if m.type in('error','warning') else None)
  self.page.on('pageerror',lambda e:self.logs.append('PAGE ERROR '+str(e.stack)[:900]))
  self.page.goto(BASE+'/camp.html?review',timeout=120000);self.begin();return self
 def watch(self,expr):
  """Remember the largest value from now on. A slow frame must not hide a short movement."""
  self.js("(()=>{const n=window.WATCH=(window.WATCH||0)+1;window.PEAK=0;const f=()=>{if(window.WATCH!==n)return;PEAK=Math.max(PEAK,Math.abs(%s)||0);requestAnimationFrame(f)};f()})()"%expr)
 def peak(self,over,far=4):
  for _ in range(int(far/.1)):
   if self.js('PEAK')>over:break
   self.wait(.1)
  return self.js('PEAK')
 def begin(self):
  # A script that broke will not start later either.
  for _ in range(360):
   if self.js('!!(window.app&&app.ready)'):break
   assert not any(l.startswith('PAGE ERROR') for l in self.logs),('did not start',self.logs[:6])
   self.page.wait_for_timeout(250)
  else:raise AssertionError(('did not start in 90 s',self.logs[:6]))
  self.page.click('#walk');self.page.wait_for_function('app.hands.ready',timeout=20000)
 def __exit__(self,*a):self.b.close();self.p.stop()
 def js(self,text):return self.page.evaluate(text)
 def wait(self,s):
  """Seconds of the game's own time, so a slow machine changes nothing."""
  t=time.time();m=self.page.__dict__.get('casa_mouse')
  if m:m.quick=False
  try:n=self.js('app.hands.time')
  except Exception:return time.sleep(s)
  while time.time()-t<s*12+6:
   self.page.wait_for_timeout(max(15,min(120,s*400)))
   if self.js('app.hands.time')-n>=s:return
 def stand(self,x,z,yaw=0,pitch=0,wait=.6):self.js(f'app.walk.place({x},{z},{yaw},{pitch})');self.wait(wait)
 def look_at(self,x,y,z,wait=.5):
  """Turn the head toward a point in metres. Placing resets nothing else."""
  self.js(f"(([x,y,z])=>{{const w=app.walk,d=w.data,e=app.game.camera.position;w.place(d.x,d.z,Math.atan2(d.x-x,d.z-z),Math.atan2(y-e.y,Math.hypot(x-d.x,z-d.z)))}})([{x},{y},{z}])");self.wait(wait)
 def face(self,id,wait=.5):at=self.thing(id)['at'];self.look_at(*at,wait=wait)
 def all(self):return {t['id']:t for t in self.js('app.hands.report(true).things')}
 def thing(self,id):return self.all()[id]
 def report(self):return self.js('app.hands.report()')
 @property
 def held(self):return self.report()['held']
 @property
 def hover(self):return self.report()['hover']
 def point(self,id,dx=0,dy=0):t=self.thing(id);self.page.mouse.move(t['u']+dx,t['v']+dy);self.wait(.2);return t
 def click(self,id=None,dx=0,dy=0,wait=.45):
  if id:self.point(id,dx,dy)
  self.page.mouse.down();self.page.mouse.up();self.wait(wait)
 def pick(self,id,dx=0,dy=0):self.click(id,dx,dy);assert self.held==id,(id,self.report())
 def put(self,u,v,wait=.9):self.page.mouse.move(u,v);self.wait(.15);self.page.mouse.down();self.page.mouse.up();self.wait(wait)
 def throw(self,u,v,hold=.8,wait=1.2):self.page.mouse.move(u,v);self.page.mouse.down();self.wait(hold);self.page.mouse.up();self.wait(wait)
 def drag(self,id,path,dx=0,dy=0,steps=16,wait=.7):
  """path: list of (du,dv) pixel offsets from where the thing was grabbed."""
  t=self.point(id,dx,dy);u,v=t['u']+dx,t['v']+dy;self.page.mouse.down();a=(0,0)
  for q in path:
   for i in range(1,steps+1):
    self.page.mouse.move(u+a[0]+(q[0]-a[0])*i/steps,v+a[1]+(q[1]-a[1])*i/steps);self.js('new Promise(requestAnimationFrame)')
   a=q
  self.page.mouse.up();self.wait(wait)
 def use(self,hold=.1,wait=.3):self.page.keyboard.down('e');self.wait(hold);self.page.keyboard.up('e');self.wait(wait)
 def shot(self,name):self.page.screenshot(path=str(self.shots/(name+'.jpg')),quality=90,type='jpeg')
 def saved(self):return self.js('app.state.things')
 def reload(self):self.js('app.state&&dispatchEvent(new Event("pagehide"))');self.page.reload();self.begin()
 def frame_ms(self,n=150):
  a=self.js("new Promise(r=>{const a=[];let l=performance.now();(function f(t){a.push(t-l);l=t;a.length<%d?requestAnimationFrame(f):r(a.slice(5).sort((x,y)=>x-y))})(l)})"%n)
  return dict(p50=round(a[len(a)//2],1),p95=round(a[int(len(a)*.95)],1),calls=self.js('app.game.renderer.info.render.calls'))
