"""Exercise an arbitrary slate, a missed placement, snow clearing and solar storage.

With `hand` at the end the spring, the snow and the panel are done by hand."""
import re
from workshop import Visitor,sync_playwright,sys,Path
from byhand import borrow,lend
HAND=sys.argv[-1]=='hand'
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'decisions',sys.argv[2] if len(sys.argv)>2 else None,hands=HAND)
 a=v.a
 def work(id,name,snap=False):
  if not HAND:v.go(id);v.operate(name,snap);return v.key('Escape')
  v.go(id,mode='walk');day=borrow(v);day.until('!app.walk.data.route',30);{'pipe':day.spring,'snow':day.snow,'solar':day.sun}[id]();v.snap(name);lend(v)
 def lit(on):
  # Its light comes up and fades within a moment.
  a.wait_for_function('on=>on?app.telemetry.lamp>.75:app.telemetry.lamp<.01',arg=on,timeout=20000)
 def day(cmd):
  v.key('t');v.click(cmd);v.wait(1350)
 def load():
  a.reload();a.wait_for_function('app?.ready');v.wait(900);v.start()
 def tally():
  # The roof counts its stones on screen, "1 / 21 seated".
  return [int(n) for n in re.findall(r'\d+',a.locator('#worksite small').inner_text())]
 def put(part,wrong=False):
  x,y=part['from']['x'],part['from']['y']
  m=a.mouse
  m.move(x,y);m.down()
  m.move(x-103,y+21,steps=6)
  if wrong:
   v.snap('loose')
  else:
   m.move(part['to']['x'],part['to']['y'],steps=12)
  m.up();v.wait(690)
 try:
  v.start();v.go('Aroof',1);v.wait(800)
  choices=v.tele()['work']['choices']
  assert len(choices)>=2
  put(choices[-1],True)
  assert not v.tele()['repairs']['Aroof'] and v.tele()['work']['phase']==0
  v.snap('returned')
  put(choices[-1])
  w=v.tele()['work']
  assert len(w['choices'])+1==len(choices) and choices[-1]['label'] not in [q['label'] for q in w['choices']]
  v.snap('narrow-first')
  first=v.tele()['slates']['Aroof'];count=tally()[1]
  assert len(first)==1 and tally()[0]==1
  v.key('Escape');load();v.snap('one-restored')
  assert v.tele()['slates']['Aroof']==first
  v.go('Aroof',1);v.wait(640)
  assert tally()==[1,count]
  # Two stones are left in the hand-set course. The batten then arrives and
  # takes up to three at a time, so there are fewer moves than stones.
  total=v.tele()['work']['total']
  assert 2+(count-3)/3<=total-1<count-1,total
  v.operate('others',True)
  # Every other stone goes in once, after the one kept from the last visit.
  laid=[(t.get('slates') or {}).get('Aroof',[]) for name,t in v.samples if name.startswith('others-')]
  laid=max(laid,key=len)
  assert laid[:1]==first and sorted(laid)==list(range(count)),laid
  v.key('Escape')
  v.go('Ahome',1)
  while True:
   a.wait_for_function("app.telemetry.work?.ready")
   w=v.tele()['work']
   if w.get('choices'):
    w={**w,**w['choices'][1]}
    v.snap('wools');v.use(w);break
   v.use(w);v.wait(560)
  v.operate('green',True)
  assert v.tele()['covers']['A']=='bracken'
  v.key('Escape');load()
  assert v.tele()['covers']['A']=='bracken'
  v.go('Awall',1);v.wait(700)
  first=v.tele()['work']['turns']
  v.key('Escape');work('pipe','running-water',True)
  v.go('Awall',1);v.wait(640)
  assert v.tele()['work']['turns']<first
  v.snap('fresh-mix')
  v.key('Escape')
  day('next')
  assert v.tele()['canvasCovered']
  work('snow','snow')
  day('hour:3')
  lit(False);assert not v.tele()['canvasCovered']
  v.snap('before-charge')
  work('solar','panels')
  load()
  lit(True);assert not v.tele()['canvasCovered'] and v.tele()['repairs']['Aroof']==1
  v.snap('powered')
  v.key('j');v.click('journal:3');v.click('draw:0');v.wait(700);v.snap('writing-at-night')
  v.key('Escape')
  day('next')
  lit(False);assert not v.tele()['canvasCovered']
  v.snap('spring')
  assert not v.errors and not v.tele()['errors']
  print('PASS choice, release, water, snow, lamp, reload and thaw','by hand' if HAND else '',flush=True)
 finally:v.end()
