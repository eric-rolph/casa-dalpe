"""Exercise an arbitrary slate, a missed placement, snow clearing and solar storage."""
from workshop import Visitor,sync_playwright,sys,Path
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'decisions',sys.argv[2] if len(sys.argv)>2 else None)
 a=v.a
 def day(cmd):
  v.key('t');v.click(cmd);v.wait(1350)
 def load():
  a.reload();a.wait_for_function('app?.ready');v.wait(900);v.start()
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
  assert len(v.tele()['slates']['Aroof'])==1
  v.key('Escape');load();v.snap('one-restored')
  assert len(v.tele()['slates']['Aroof'])==1
  v.go('Aroof',1);v.wait(640)
  assert v.tele()['work']['total']==21
  v.operate('others');v.key('Escape')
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
  v.key('Escape');v.go('pipe');v.operate('running-water',True);v.key('Escape')
  v.go('Awall',1);v.wait(640)
  assert v.tele()['work']['turns']<first
  v.snap('fresh-mix')
  v.key('Escape')
  day('next')
  assert v.tele()['canvasCovered']
  v.go('snow');v.operate('snow');v.key('Escape')
  day('hour:3')
  assert not v.tele()['lamp'] and not v.tele()['canvasCovered']
  v.snap('before-charge')
  v.go('solar');v.operate('panels');v.key('Escape')
  load()
  assert v.tele()['lamp']>.75 and not v.tele()['canvasCovered'] and v.tele()['repairs']['Aroof']==1
  v.snap('powered')
  v.key('j');v.click('journal:3');v.click('draw:0');v.wait(700);v.snap('writing-at-night')
  v.key('Escape')
  day('next')
  assert not v.tele()['lamp'] and not v.tele()['canvasCovered']
  v.snap('spring')
  assert not v.errors and not v.tele()['errors']
  print('PASS choice, release, water, snow, lamp, reload and thaw',flush=True)
 finally:v.end()
