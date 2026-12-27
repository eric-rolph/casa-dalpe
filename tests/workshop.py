"""Replay gestures through pointer and keyboard. All state reads are telemetry only."""
from pathlib import Path
import json,math,sys,time
from check import openpage,sync_playwright

class Visitor:
 def __init__(self,p,folder,url=None,size=(1280,720),established=True,hands=True):
  self.out=Path(folder);self.out.mkdir(exist_ok=True,parents=True)
  self.b,self.a=openpage(p,url,size,established,hands)
  # A busy PC needs half a minute to make the valley. How soon the title stands is asked in opening.py.
  self.a.set_default_timeout(90000)
  self.errors=[];self.samples=[];self.report=[];self.index=0
  self.a.on('pageerror',lambda e:self.errors.append(str(e)))
  self.a.on('console',lambda m:self.errors.append(m.text[:230]) if m.type=='error' else None)
  self.told=hands
  self.a.on('domcontentloaded',lambda _:setattr(self,'told',hands))
  self.a.on('console',lambda m:'Handling is unavailable' in m.text and setattr(self,'told',True))
  self.a.wait_for_function('app?.ready');self.wait(610)
 def start(self):
  self.a.click('#walk')
  # The title answers before everything is made. The walk begins when it is.
  self.a.wait_for_function("window.app?.ready&&app.telemetry.screen!=='title'")
  # The journal asks what a hand can do. First it has to know that there is none.
  for _ in range(400):
   if self.told:return
   self.wait(50)
  raise AssertionError('the hand is ready although it has no physics')
 def wait(self,t):self.a.wait_for_timeout(t)
 def key(self,k):self.a.keyboard.press(k);self.wait(80)
 def tele(self):return self.a.evaluate('app.telemetry')
 def click(self,cmd):
  self.a.locator('[data-do="'+cmd+'"]:visible').last.click()
  # Another season or hour is laid out behind a veil. How long that takes is up
  # to the PC, and until then the page answers no key.
  if cmd.split(':')[0] in('next','day','hour','weather','night'):self.a.wait_for_function("!+document.querySelector('#veil').style.opacity")
 def snap(self,name):
  self.a.screenshot(path=str(self.out/(name+'.jpg')),quality=93)
  t=self.tele();t['audio']=t['audio'][-6:]
  self.samples.append([name,t])
 def go(self,id,tab=0,mode='work'):
  self.key('j')
  if tab:self.click('journal:'+str(tab))
  self.click('go:'+id);self.waitfor(mode)
 def waitfor(self,mode):self.a.wait_for_function('s=>app.telemetry.screen===s',arg=mode,timeout=90000)
 def use(self,w,slow=False):
  a=self.a;m=a.mouse;move=m.move
  x,y=w['from']['x'],w['from']['y']
  def delay(): self.wait(90 if slow else 16)
  if w['mode']=='sweep':
   choices=w['choices']
   def point(q):return q['from']['x'],q['from']['y']
   move(*point(choices[0]));m.down()
   try:
    for choice in choices[1:]:move(*point(choice),steps=9 if slow else 3)
   finally:m.up()
  elif w['mode']=='turn':
   n=math.ceil((w.get('turns') or 1)*2*math.pi/.43)+2
   for i in range(n):
    move(x+53*math.cos(i*.43),y+53*math.sin(i*.43))
    if not i:m.down()
    if slow:self.wait(30)
   m.up()
  elif w['mode']=='hold':
   pour='Tip a cup' in w['hint']
   if pour and a.locator('#worksite .contact').is_visible():self.key('g')
   move(x,y);m.down()
   try:
    if 'Tip a cup' in w['hint']:
     prefix=self.report[-1][0]
     for u in (.22,.52,.81):
      a.wait_for_function('u=>!app.telemetry.work||app.telemetry.work.phase>=u',arg=u,timeout=5500)
      if not self.tele().get('work'):break
      self.snap(prefix+'-pour-'+str(round(100*u)))
    a.wait_for_function('s=>!app.telemetry.work?.ready||app.telemetry.work?.step!==s',arg=w['step'],timeout=6500)
   finally:m.up()
  elif w['mode']=='tap':
   move(x,y);delay();m.down();delay();m.up()
  elif w.get('to'):
   u,v=w['to']['x'],w['to']['y']
   move(x,y);m.down();delay()
   for n in range(math.ceil(w.get('passes') or 3) if w['mode']=='scrub' else 1):
    if n==0 and ('Tuck the flowering' in w['hint'] or 'pack the soil' in w['hint']):
     move((x+u)/2,(y+v)/2,steps=7)
     self.snap(self.report[-1][0]+'-mid-'+str(w['step']))
    move(*( (x,y) if n%2 else (u,v)),steps=20 if slow else 5)
   m.up()
  else:raise AssertionError(w)
 def operate(self,name,snap=False,slow=False):
  self.waitfor('work')
  prev=0;start=time.monotonic()
  for i in range(35):
   self.a.wait_for_function('last=>!app.telemetry.work||(app.telemetry.work.ready&&app.telemetry.work.step!==last)',arg=prev,timeout=22000)
   w=self.tele().get('work')
   if not w:break
   if 'copper keeper' in w['hint']:self.wait(600)
   elif not prev or slow:
    self.wait(395)
    # A camera easing into a new worksite needs several rendered frames.
    if not prev:self.a.wait_for_function('n=>app.telemetry.frames>=n+6',arg=self.tele()['frames'],timeout=14000)
   elif snap:self.wait(107)
   else:self.wait(34)
   # Read screen coordinates only after the camera has stopped moving.
   self.a.wait_for_function('app.telemetry.work?.settled',timeout=6000)
   w=self.tele()['work']
   if w['mode']!='sweep' and not prev and not self.a.locator('#worksite .contact').first.is_visible():self.key('g')
   if snap:self.snap(name+'-'+str(w['step']))
   self.report.append([name,w])
   if not w.get('ready'):raise RuntimeError(w)
   prev=w['step'];self.use(w,slow)
  else:raise RuntimeError('stuck')
  t=self.tele()
  assert not self.errors and not t['errors'],(self.errors,t['errors'])
  if snap:self.wait(400);self.snap(name+'-done')
  print(name,prev,'steps',round(time.monotonic()-start,2),t['activity'],flush=True)
 def end(self):
  try:
   if sys.exc_info()[0]:self.snap('interrupted');print(self.tele().get('work'),self.errors,flush=True)
   (self.out/'input-log.json').write_text(json.dumps({'gestures':self.report,'events':self.samples,'errors':self.errors},indent=2))
  finally:self.b.close()

if __name__=='__main__':
 with sync_playwright() as p:
  v=Visitor(p,'rounds/'+sys.argv[1]+'/checks')
  try:
   v.start()
   for name in sys.argv[2:]:
    v.go(name,int(name[0] in 'AB'))
    v.operate(name,True)
    if v.tele()['review']:v.key('Escape')
  finally:v.end()
