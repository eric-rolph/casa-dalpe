"""Install a real gutter section, fill the barrel in rain and draw a jug."""
from workshop import Visitor, Path, sync_playwright, sys

with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'cistern',sys.argv[2])
 a=v.a
 def draw():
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
  print('PASS repair, rain, no double fill, draw, reload, seed notebook')
 finally:v.end()
