"""Real mouse tests for the neighboring terrace, washstand, camp cat and sketchbook."""
from workshop import Visitor, Path, sync_playwright, sys
from math import sin
import av
build,url,case=sys.argv[1:4]
film='--film' in sys.argv
out=Path('rounds')/build/'judge_packet'/'life'
with sync_playwright() as p:
 v=Visitor(p,out/case,url)
 a=v.a
 def work():return v.tele()['work']
 def ready():
  a.wait_for_function('app.telemetry.work?.ready')
  v.wait(550)
 def leave():
  if v.tele()['review'] or v.tele()['screen']=='work':v.key('Escape')
  v.waitfor('walk')
 def reload():
  a.reload();a.wait_for_function('app.ready');v.start();v.wait(350)
 def run(id,name=None):
  v.go(id);v.operate(name or id,True,film)
 def goNext(cmd):
  v.click('go:'+cmd);v.waitfor('work')
 def plant(id):
  run(id)
  assert v.tele()['beds'][id]['built']
  v.click('go:'+id);v.waitfor('work')
  v.operate('plant-'+id,True,film)
  assert v.tele()['beds'][id]['count']==3
  leave()
 def sleep():
  v.key('t');v.click('day:1');v.wait(1350)
 def pet():
  ready();v.snap('fur');s=work();x,y=s['from']['x'],s['from']['y'];u,w=s['to']['x'],s['to']['y']
  v.report.append(['cat',s])
  m=a.mouse
  m.move(x,y);m.down()
  for j in range(6):
   m.move(*( (x,y) if j%2 else (u,w)),steps=26 if film else 13)
   v.wait(115)
   if not j:v.snap('scratch')
  m.up();v.wait(610);v.snap('purr')
  assert work()['purring'] and v.tele()['pets']==1
  a.click('button.returnWalk');v.waitfor('walk')
 try:
  if film:av.start(a)
  v.start()
  if case=='cat':
   v.go('cat');pet()
   if not film:
    v.go('cat');ready()
    a.keyboard.down('Space')
    a.wait_for_function('app.telemetry.pets===2')
    a.keyboard.up('Space');leave();reload();assert v.tele()['pets']==2
  elif case=='basin':
   run('basin');assert v.tele()['washed']==1 and v.tele()['basinFitted']
   leave()
   if not film:
    reload()
    v.go('basin',mode='rinsed');v.snap('dry')
    assert v.tele()['washed']==1 and v.tele()['pantry']['Golden carrots']==1
    assert a.locator('[data-do="jar:1"]').is_visible()
  elif case=='beds':
   plant('sunbed')
   if not film:reload()
   plant('springbed')
   sleep()
   v.key('o');v.waitfor('survey');v.wait(636);v.snap('ripe')
   assert v.tele()['survey']['count']==2
   v.key('o');v.waitfor('walk')
   for id in ['sunbed','springbed']:
    assert v.tele()['beds'][id]['ripe']
    run(id,'pick-'+id);leave()
   assert v.tele()['pantry']['Aubergines']==1
   assert v.tele()['pantry']['Striped beets']==1
   v.go('basin',mode='rinsed');v.snap('choices')
   v.click('wash:4');v.waitfor('work');v.operate('wash-choice',True)
   assert v.tele()['basinCrop']==4 and v.tele()['pantry']['Aubergines']==1
  elif case=='journal':
   v.key('j');v.click('journal:3');v.click('draw:0')
   v.waitfor('work');v.wait(1050);v.snap('page')
   a.mouse.move(775,310);a.mouse.down();a.mouse.move(944,419,steps=24);a.mouse.up()
   for command in ['Notes','Closer','Right page','Both pages','Back to drawing','Eraser','Undo','Save']:
    a.locator('.pencils button:visible').filter(has_text=command).first.click(timeout=5000)
    v.wait(652);v.snap(command.replace(' ',''))
  elif case=='gardenlife':
   plant('sunbed')
   sleep();run('sunbed','pick')
   goNext('basin');v.operate('basin',True,film)
   assert v.tele()['basinCrop']==7
   goNext('conserve');v.operate('spread',True,film)
   assert v.tele()['jars']==[7] and v.tele()['pantry']['Aubergines']==0
   leave()
   v.go('cat');pet()
  elif case in ('jar','picnic','phone'):
   if case=='phone':a.set_viewport_size(dict(width=390,height=844))
   run('basin')
   goNext('conserve');v.operate('spread',True,film)
   assert v.tele()['jars']==[1]
   leave()
   if not film:reload()
   assert v.tele()['jars']==[1]
   if case=='picnic':
    run('bread')
    goNext('share')
    ready();v.snap('startSpread')
    assert work()['mode']=='spread' and work()['flavor']=='Carrot and cumin spread'
    for index,(start,end) in enumerate(work()['paths']):
     if index==1:start,end=end,start
     a.mouse.move(*start);a.mouse.down();a.mouse.move(*end,steps=36);a.mouse.up()
     v.wait(222);v.snap('breadSpreading'+str(index))
     if not index and not film:
      covered=work()['coverage'];level=work()['level'];assert covered>.1 and level<.94
      leave();reload();v.go('share');ready()
      assert v.tele()['jars']==[1] and abs(work()['coverage']-covered)<.01 and abs(work()['level']-level)<.01
     if work()['mode']=='place':break
    a.wait_for_function('app.telemetry.work?.mode==="place"')
    v.wait(525);v.snap('give');v.use(work(),True)
    a.wait_for_function('app.telemetry.work?.served')
    for time,label in [(2.52,'lift'),(3.45,'taste'),(5.55,'thanks')]:
     a.wait_for_function('n=>app.telemetry.work?.seconds>=n',arg=time)
     v.snap(label)
    assert work()['tasted'] and v.tele()['story']['line'] in a.locator('#worksite h2').inner_text()
    v.key('Space');v.waitfor('walk')
    if not film:reload()
    t=v.tele()
    assert t['sharedJars']==1 and not t['jars'] and not t['loaves']
    assert t['story']['topping']=='Carrot and cumin spread'
   if case=='phone':
    v.go('cat');pet()
  elif case=='survey':
   v.key('o');v.waitfor('survey');v.wait(600);v.snap('overview')
   a.locator('button[data-site="sunbed"]').click();v.wait(930);v.snap('sun')
   assert v.tele()['survey']['selected']=='sunbed'
   a.mouse.move(452,328);a.mouse.down();a.mouse.move(633,367,steps=15);a.mouse.up();a.mouse.wheel(0,-221)
   v.wait(860);v.snap('turn')
   assert v.tele()['survey']['angle']<-.24 and v.tele()['survey']['zoom']<.92
   v.key('ArrowRight');v.wait(930);v.snap('sink')
   assert v.tele()['survey']['selected']=='basin'
   a.locator('.wide').click();v.wait(860)
   v.key('Escape');v.waitfor('walk')
   a.set_viewport_size(dict(width=390,height=844))
   v.key('j');v.click('survey');v.waitfor('survey');v.wait(980);v.snap('vertical')
   a.locator('[aria-label="Previous station"]').click()
   v.wait(810);v.snap('rain')
   a.locator('#terraceView .visit').click();v.waitfor('work');ready()
   assert work()['id']=='draw'
   v.snap('visit')
  elif case=='pause':
   v.go('sunbed');ready()
   for i in range(3):
    v.use(work());a.wait_for_function('n=>app.telemetry.work?.step===n',arg=i+2)
   leave();reload()
   assert v.tele()['beds']['sunbed']['stage']==3
   run('sunbed','continue');assert v.tele()['beds']['sunbed']['built']
  else:raise ValueError(case)
  if film:v.wait(1600);av.stop(a,out/(case+'.webm'))
  assert not v.errors and not v.tele()['errors'],v.errors
  print('PASS',case,v.tele()['activity'],flush=True)
 finally:v.end()
