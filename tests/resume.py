"""Interrupt wool, an enamel cup and a loaded batten with the pointer still down."""
from workshop import Visitor,sync_playwright,sys,Path
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'resumed',sys.argv[2] if len(sys.argv)>2 else None)
 a=v.a
 def at_bench():
  if v.tele()['review']:v.key('Escape')
  v.go('bench',mode='bench')
 def ready(prev=0):
  a.wait_for_function('i=>app.telemetry.work?.ready&&app.telemetry.work.step!==i',arg=prev,timeout=8500)
  v.wait(430)
  return v.tele()['work']
 def tally():
  # The step count is spoken only. The roof also shows its slates.
  label=a.locator('#worksite').get_attribute('aria-label')
  assert ', step ' in label,label
  return label,a.locator('#worksite small').inner_text()
 def cancel(id,needle,again=None):
  before=v.tele()['repairs'][id];w=ready()
  while needle not in w['hint']:
   v.report.append([id,w]);v.use(w);w=ready(w['step'])
  original=tally()
  m=a.mouse
  x,y=w['from']['x'],w['from']['y']
  if w['mode']=='turn':
   m.move(x+49,y);m.down();m.move(x,y+49,steps=8)
  elif w['mode']=='hold':
   m.move(x,y);m.down();a.wait_for_function('app.telemetry.work.phase>.28')
  else:
   m.move(x,y);m.down();m.move(.48*x+.52*w['to']['x'],.48*y+.52*w['to']['y'],steps=6)
  assert 0<v.tele()['work']['phase']<1
  v.snap(id+'-moving')
  v.key('Escape');m.up();v.waitfor('walk')
  assert not v.tele()['work'] and v.tele()['repairs'][id]==before
  assert not a.locator('#worksite').count()
  a.reload();a.wait_for_function('app?.ready');v.wait(770);v.start();at_bench();v.click('job:'+id)
  new=ready()
  if again:
   # The outlet is only saved once water has run through it. Choose it again.
   assert again in new['hint'] and len(new['choices'])==2,new
   v.use(new);new=ready(new['step'])
  v.snap(id+'-resumed')
  assert tally()==original,(tally(),original)
  assert new['phase']==0 and new['hint']==w['hint'],(new,w)
  v.operate(id,True)
  assert v.tele()['repairs'][id]==before+1
  print('PASS resumed',*original,w['hint'],flush=True)
 try:
  v.start();at_bench();v.click('job:Bhome')
  for i in range(3):
   v.operate('joinery'+str(i));v.click('again')
  cancel('Bhome','around the meadow sage')
  at_bench();v.click('job:Bgutter');cancel('Bgutter','Tip a cup','Barrel on the left')
  at_bench();v.click('job:Aroof');v.operate('starter');v.key('Escape')
  # The starter stones bring in the batten. Check the setting both ways.
  v.key('Escape');v.click('settings')
  rack=a.locator('[data-do="rack"]')
  assert 'Batten' in rack.inner_text()
  v.click('rack');assert 'By hand' in rack.inner_text()
  v.click('rack');assert 'Batten' in rack.inner_text()
  v.key('Escape')
  at_bench();v.click('job:Aroof');cancel('Aroof','leather grip')
  assert not v.errors
  print('PASS checkpoints',v.errors)
 finally:v.end()
