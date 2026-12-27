"""Install a real gutter section, fill the barrel in rain and draw a jug.

With `hand` at the end the water is drawn at the real tap, into the pail."""
from workshop import Visitor, Path, sync_playwright, sys
from byhand import borrow, lend
HAND=sys.argv[-1]=='hand'

with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'cistern',sys.argv[2],hands=HAND)
 a=v.a
 def draw():
  if HAND:
   # A pail is a jug, though it only takes a fifth of what the scene poured
   # away. What is really left is still there after a reload.
   day=borrow(v);full=day.left();day.jug();t=v.tele();one=day.left();assert t['drawn']==t['water']==t['day'] and t['rainJar']==2 and .1<full-one<.7,(full,one)
   lend(v);reload();assert v.tele()['drawn']==t['day'];day=borrow(v);assert abs(day.left()-one)<.02,(one,day.left())
   said=[l for l in day.js('app.state.log') if 'rainwater' in l[2]];assert len(said)==1,said
   # The same tap goes on until a whole jug is gone. The diary has its line already.
   day.jug('app.state.rainJar<2');assert len([l for l in day.js('app.state.log') if 'rainwater' in l[2]])==1;v.snap('running');return lend(v)
  v.go('draw')
  a.wait_for_function('app.telemetry.work?.ready');v.wait(340);v.snap('tap')
  v.use(v.tele()['work'])
  a.wait_for_function('app.telemetry.work?.step===2');v.wait(410)
  v.use(v.tele()['work'])
  v.wait(1150);v.snap('running')
  a.wait_for_selector('button.nextWalk')
  a.click('button.returnWalk:not(.nextWalk)');v.waitfor('walk')
 def reload():
  a.reload();a.wait_for_function('app.ready');v.start();v.wait(350)
 try:
  v.start();assert v.tele()['rainJar']==1
  v.go('Agutter',1);v.operate('gutter',True)
  v.key('Escape')
  assert v.tele()['repairs']['Agutter']==1
  v.key('t');a.locator('summary').filter(has_text='Choose the weather').click()
  v.click('weather:Light rain');v.wait(1380)
  assert v.tele()['rainJar']==2
  reload();assert v.tele()['rainJar']==2
  draw();assert v.tele()['rainJar']==1
  reload();assert v.tele()['rainJar']==1
  v.key('j');v.click('journal:2')
  a.locator('summary').filter(has_text='Seed notebook').click()
  a.locator('.seedBook h3').first.scroll_into_view_if_needed()
  v.wait(360);v.snap('book')
  assert a.locator('.seedBook h3').count()==4
  assert not v.errors and not v.tele()['errors']
  print('PASS repair, rain, no double fill, draw, reload, seed notebook','by hand' if HAND else '')
 finally:v.end()
