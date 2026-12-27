"""Hand-driven garden tests. All decisions use the visible controls or telemetry."""
from workshop import Visitor, Path, sync_playwright, sys
import av
from byhand import borrow, lend

build, url, case = sys.argv[1:4]
film = '--film' in sys.argv
# `barrel hand` draws the last jug at the real tap.
hand = sys.argv[-1] == 'hand'
out = Path('rounds') / build / 'judge_packet' / 'terrace'
rows = [[0, 1, 2], [4, 5, 6], [7, 8, 9], [10, 11, 12]]
names = ['Ribbed tomatoes', 'Golden carrots', 'Red chicory', None, 'Striped beets', 'Purple turnips', 'Breakfast radishes', 'Aubergines', 'Yellow peppers', 'Striped courgettes', 'Fluted pumpkins', 'Florence fennel', 'Winter leeks']
with sync_playwright() as pw:
 v=Visitor(pw,out/case,url,hands=hand or case!='barrel')
 a=v.a
 def w():return v.tele()['work']
 def watch(target):
  a.wait_for_function(target,timeout=23000)
 def snap(name):v.snap(name)
 def site():
  v.go('garden');ready();v.wait(130)
 def leave():
  if v.tele()['review']:v.key('Escape')
  v.waitfor('walk')
 def reload():
  a.reload();watch('app.ready');v.start();v.wait(550)
 def choose(id):
  s=w()
  q=next(q for q in s['choices'] if q['label'].startswith(names[id]))
  v.report.append(['choose',s]);v.use({**s,**q},film)
 def sleep():
  v.go('garden',mode='growing');v.click('day:1');v.wait(1300)
 def ready():
  watch('app.telemetry.work?.ready');v.wait(330)
  if not film:a.wait_for_function('n=>app.telemetry.frames>=n+5',arg=v.tele()['frames'],timeout=14000)
 def page():
  a.locator('button[aria-label="Next tray"]').click()
  v.wait(260)
 def water():
  s=w();m=a.mouse;x,y=s['from']['x'],s['from']['y'];dx=s['to']['x']-x;dy=s['to']['y']-y
  m.move(x,y);m.down()
  m.move(x+dx*.44,y+dy*.44,steps=20)
  v.wait(500);snap('spray');m.up();v.wait(285)
  old=v.tele()['garden']['moist']
  assert old[0]>.8 and old[2]==0,old
  if not film:
   v.key('Escape');reload();site()
   assert old==v.tele()['garden']['moist']
   snap('resumed')
   v.use(w(),True)
  else:
   s=w();m.move(s['from']['x'],s['from']['y']);m.down()
   m.move(s['to']['x'],s['to']['y'],steps=32);m.up()
  v.waitfor('walk')
 try:
  if film:av.start(a)
  v.start()
  if film:v.wait(1260)
  winter=case=='winter'
  if case=='barrel' and hand:
   borrow(v).jug('!app.state.rainJar');lend(v);snap('full')
   assert v.tele()['rainJar']==0 and v.tele()['drawn']==v.tele()['day']
   reload();assert v.tele()['rainJar']==0 and v.tele()['drawn']==v.tele()['day']
  elif case=='barrel':
   v.go('draw');ready();snap('barrel')
   v.use(w(),True);ready();snap('jug')
   v.use(w(),True);a.wait_for_selector('button.nextWalk');v.wait(560);snap('full')
   assert v.tele()['rainJar']==0 and v.tele()['drawn']==v.tele()['day']
   a.click('button.returnWalk:not(.nextWalk)');leave()
  if winter:
   v.key('t');v.click('next');v.wait(1420)
   v.go('melt');ready()
   for j in range(4):
    step=w();v.use(step,film);a.wait_for_function('i=>app.telemetry.work?.ready&&app.telemetry.work.step!==i',arg=step['step']);v.wait(350)
   u=w()['from'];a.mouse.move(u['x'],u['y']);a.mouse.down()
   a.wait_for_selector('button.nextWalk');a.mouse.up()
   v.wait(460);snap('full');a.click('button.returnWalk:not(.nextWalk)');leave()
  if case=='rain':
   v.key('t');a.locator('summary').filter(has_text='Choose the weather').click()
   v.click('weather:Light rain');v.wait(1450)
  if case=='phone':a.set_viewport_size(dict(width=390,height=844))
  site();snap('before');v.use(w(),True);watch('app.telemetry.work?.choices?.length===3')
  preset=int(case) if case.isdigit() else 2 if case=='early' else 0
  plan=rows[preset] if case.isdigit() or case=='early' else [0,4,8] if case in ['mixed','phone'] else [1,1,1]
  for _ in range(preset):page()
  for i,id in enumerate(plan):
   if i and case in ['mixed','phone']:page()
   v.wait(380);snap('choose'+str(i))
   choose(id)
   watch('app.telemetry.garden.count==='+str(i+1))
   if i<2:ready()
  if case=='rain':
   v.waitfor('walk')
  else:
   ready();water()
  v.wait(520);snap('planted');t=v.tele()
  assert t['garden']['row']==plan and t['garden']['sown']==t['day'],t['garden']
  leave()
  if case in ('1','3'):
   v.go('garden',mode='growing');v.click('cover');ready();v.operate('cover',True,film)
   leave()
  sleep()
  for visit in range(2):
   if not v.tele()['garden']['ripe']:sleep()
   site();snap('ripe'+str(visit))
   if case in ('early','1'):
    # Try both directions on the vine. Pull a root vertically, then drag the others.
    ready()
    if not w()['choices']:
     s=w();v.use(s,True);watch('app.telemetry.work?.choices?.length>0');ready()
    s=w()
    for j in range(len(s['choices']) if case=='early' else 1):
     s=w();m=a.mouse;x,y=s['from']['x'],s['from']['y']
     dx,dy=((1 if x<640 else -1)*109,1) if case=='early' else (0,-105)
     m.move(x,y);m.down()
     m.move(x+dx*.49,y+dy*.49,steps=7)
     snap('grip-'+str(visit)+'-'+str(j))
     m.move(x+dx,y+dy,steps=9);m.up()
     watch('!app.telemetry.work || app.telemetry.work.step!=='+str(s['step']))
     if len(s['choices'])>1:ready()
    if case=='early':watch('!app.telemetry.work')
    else:v.operate('pick'+str(visit),True,film)
   else:v.operate('pick'+str(visit),True,film)
   v.wait(660);snap('crate'+str(visit))
   if not v.tele()['garden']['count']:break
   assert all(v.tele()['pantry'][names[plan[i]]]==1 for i in v.tele()['garden']['pickedIds'])
   if case=='early':
    v.click('go:tripod');v.waitfor('work');ready()
    assert w()['choices'][0]['label']=='Courgette and mint soup'
    v.operate('firstsupper',True,film);assert v.tele()['pantry'][names[9]]==0
   leave()
   if not film:reload()
   sleep()
  t=v.tele()
  if case=='early':
   label=a.locator('#note').text_content()
   assert 'Courgette' not in label and 'Aubergine · Pepper' in label,label
  assert t['basket']==plan,(t.get('basket'),t['garden'])
  assert all(t['pantry'][names[i]]==(0 if case=='early' and i==9 else 1) for i in set(plan)),t['pantry']
  v.click('go:tripod');v.waitfor('work');ready();snap('board')
  first=plan[0]
  assert len(w()['choices'])==min(3,len(set(plan))+1)
  v.operate('supper',True,film)
  assert v.tele()['pantry'][names[first]]==0
  assert not v.errors and not v.tele()['errors'],v.errors
  v.wait(625);v.click('go:bowl');v.waitfor('work');ready();snap('guest')
  assert not w()['secondAtHearth']
  v.use(w(),True);watch('app.telemetry.work?.served')
  if not film or case=='early':
   for moment,label in [(2.43,'spoon'),(3.37,'taste'),(5.5,'story')]:
    watch('app.telemetry.work?.supperTime>='+str(moment));snap(label)
  else:v.wait(1130);snap('story');v.wait(3150)
  assert '“' in a.locator('#worksite h2').text_content()
  a.click('button.returnWalk');v.waitfor('walk')
  assert v.tele()['bowls']==1 and v.tele()['bowlsDay']==v.tele()['day']
  assert not v.errors and not v.tele()['errors'],v.errors
  if film:v.wait(1250);av.stop(a,out/(case+'.webm'))
  print('PASS',case,'by hand' if hand else '',plan,v.tele()['supper'],flush=True)
 finally:v.end()
