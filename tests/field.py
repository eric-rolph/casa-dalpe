"""Drive workshop tasks with real pointer input and read-only telemetry."""
from workshop import Visitor,sync_playwright,sys,Path
import av
round,url,name=sys.argv[1:4]
film='--film' in sys.argv
out=Path('rounds')/round/'judge_packet'/'field'
with sync_playwright() as p:
 v=Visitor(p,out/name,url)
 a=v.a
 def w():return v.tele()['work']
 def reload():
  a.reload();a.wait_for_function('app.ready');v.start();v.wait(400)
 def snap(n):v.snap(n)
 def go(key):
  v.go(key,int(key in ('Aroof','Broof','tarpA','tarpB')))
  a.wait_for_function('app.telemetry.work?.ready',timeout=16000)
  v.wait(410)
 def season():
  v.key('t');v.click('next');v.wait(1150)
 def act(key,capture=True):
  go(key)
  v.operate(key,capture,capture)
 try:
  if film:av.start(a)
  v.start()
  if film:v.wait(1850)
  raw=v.use
  def use(step,slow=False):
   if step['mode']=='pour':
    m=a.mouse;u=step['from'];p=step['to']
    m.move(u['x'],u['y']);m.down();m.move((u['x']+p['x'])*.5,(u['y']+p['y'])*.5,steps=22);snap('pouring');m.up()
    v.wait(370);snap('half')
    partial=w()['phase'];assert .25<partial<.85,partial
    v.wait(270);assert w()['phase']==partial
    x=w()['from'];m.move(x['x'],x['y']);m.down()
    if film:
     m.move(w()['to']['x'],w()['to']['y'],steps=44)
    a.wait_for_selector('button.returnWalk',timeout=8700)
    m.up();v.wait(930);snap('jug')
    if name=='gardenwater':
     a.click('button.nextWalk');v.waitfor('work')
     a.wait_for_function('app.telemetry.work?.id==="garden"',timeout=29000)
     v.wait(550);snap('watered');v.key('Escape')
    else:a.click('button.returnWalk:not(.nextWalk)')
   elif step['mode']=='hold' and name in ['melt','bread']:
    m=a.mouse;m.move(step['from']['x'],step['from']['y']);m.down()
    try:
     a.wait_for_function('()=>!app.telemetry.work?.ready || app.telemetry.work.phase>.54',timeout=6500)
     snap(name+'-hold'+str(step['step']))
     a.wait_for_function('s=>!app.telemetry.work?.ready||app.telemetry.work?.step!==s',arg=step['step'],timeout=7000)
    finally:m.up()
   else:raw(step,slow)
   if step['step']==step['total'] and name in ('bread','salvage','melt','tarpA','tarpB'):
    v.wait(800);snap('last')
  v.use=use
  if name=='rain':
   v.key('t');v.wait(300);a.locator('summary').filter(has_text='Choose the weather').click()
   v.click('weather:Light rain');v.wait(1350)
   assert v.tele()['sky']['rain']
   act('tarpA');v.wait(820);snap('runoff');v.wait(920);snap('runoff2')
   assert v.tele()['tarps']['A']
  if name=='gardenwater':
   season();act('melt',False)
   assert v.tele()['day']==v.tele()['melt']==v.tele()['water']
  if name in ['bread','melt','salvage']:
   if name=='melt':season()
   act(name)
   result=v.tele()
   assert result['activity'][name]==1
   if name=='melt':assert result['water']==result['day']==result['melt']
   if name=='salvage':assert result['stock']==3
   if name=='bread':assert result['loaves']==1
  if name in ('model','phone'):
   if name=='phone':a.set_viewport_size({'width':390,'height':844})
   go('modelA');snap('today')
   old=v.tele()['repairs'];m=a.mouse
   a.click('[data-edge=whole]');v.wait(440);snap('complete')
   assert w()['proposed']==40
   x,y=a.viewport_size['width']/2,a.viewport_size['height']*.43
   m.move(x,y);m.down();m.move(x+163,y+64,steps=42);m.up()
   m.wheel(0,-189);v.wait(440);snap('turn')
   a.click('button.other');v.wait(380);snap('swap')
   assert w()['house']=='B' and w()['proposed']==0
   q=a.locator('.modelSlider input').bounding_box()
   m.move(q['x']+7,q['y']+q['height']/2);m.down()
   m.move(q['x']+q['width']*.8,q['y']+q['height']/2,steps=38);m.up();v.wait(330)
   snap('preview');assert 20<w()['proposed']<40 and old==v.tele()['repairs']
   a.select_option('.modelControls select','roof');v.wait(450)
   a.click('button.visit');v.waitfor('work');a.wait_for_function('app.telemetry.work?.id==="Broof"')
   v.wait(430);snap('on-site');v.key('Escape')
   assert old==v.tele()['repairs']
  if name=='reuse':
   go('salvage')
   for i in range(2):
    v.use(w());v.wait(550);a.wait_for_function('app.telemetry.work?.ready')
   snap('part');old=w()['taken'];assert len(old)==1
   v.key('Escape');reload();go('salvage')
   assert old==w()['taken']
   v.operate('resume',True);assert v.tele()['stock']==3
   go('Aroof');snap('placed')
   for i in range(3):
    a.wait_for_function('app.telemetry.work?.ready')
    v.use(w());v.wait(440);snap('stone'+str(i))
    assert len(v.tele()['reuse']['Aroof'])==i+1 and v.tele()['stock']==2-i
   v.key('Escape');reload();assert len(v.tele()['reuse']['Aroof'])==3 and v.tele()['stock']==0
   go('Aroof');snap('loaded');v.key('Escape')
  if name in ('tarpA','tarpB'):
   if name=='tarpB':season()
   act(name);k=name[-1]
   assert v.tele()['tarps'][k]
   if not film:reload()
   else:v.key('Escape')
   v.wait(550);snap('covered')
   go(name);v.operate('uncover',True,True)
   assert not v.tele()['tarps'][k]
  if name=='mark':
   go('bread')
   for stage in (0,1,2):
    a.wait_for_function('i=>app.telemetry.work?.ready&&app.telemetry.work.breadStage===i',arg=stage);v.wait(200);v.use(w())
   a.wait_for_function('app.telemetry.work?.choices?.length===2')
   step=w();v.use({**step,**step['choices'][1]},True)
   a.wait_for_function('app.telemetry.work?.firstCut===1&&app.telemetry.work.ready')
   v.key('Escape');reload();go('bread')
   assert w()['firstCut']==1 and len(w()['choices'])==1
   snap('saved');v.operate('second');assert v.tele()['pattern']==1 and v.tele()['loaves']==1
  if name in ('share','preserve'):
   if name=='preserve':
    act('pick2',False);v.wait(300)
   act('bread',False);v.wait(410);snap('loaf')
   v.click('go:share');v.waitfor('work');v.wait(770)
   snap('start')
   assert w()['mode']=='spread'
   if name=='preserve':assert w()['flavor']=='Rose hip jelly',w()
   paths=w()['paths']
   for i,(p,q) in enumerate(paths):
    if i==1:p,q=q,p
    a.mouse.move(*p);a.mouse.down()
    a.mouse.move(*q,steps=33)
    a.mouse.up()
    v.wait(190);snap('line'+str(i))
    if i==0 and not film:
     part=w()['coverage'];assert part>.12
     v.key('Escape');reload();go('share')
     assert abs(w()['coverage']-part)<.01
    if w()['mode']=='place':break
   a.wait_for_function('app.telemetry.work?.mode==="place"',timeout=3200)
   v.wait(570);snap('plate');v.use(w(),True);a.wait_for_function('app.telemetry.work?.served',timeout=4400)
   v.wait(1100);snap('gift');v.wait(1050);a.keyboard.press('Space');v.waitfor('walk')
   t=v.tele()
   assert t['shared']==1 and t['loaves']==0 and t['story'] and t['visitorAtTable']!=None,t.get('story')
   if not film:
    reload();assert v.tele()['shared']==1
  if film:
   v.wait(780);av.stop(a,out/(name+'.webm'))
  assert not v.errors and not v.tele()['errors'],v.errors
  print('PASS',name)
 finally:v.end()
