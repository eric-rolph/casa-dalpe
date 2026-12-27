from workshop import *
from byhand import borrow,lend
import av
# With `hand` at the end the snow, the panel, the firewood and the fire are real.
HAND=sys.argv[-1]=='hand'
# The film comes from the other tour.
if HAND:av.start=av.stop=lambda *a:None
out=Path('rounds')/sys.argv[1]/'judge_packet'
with sync_playwright() as p:
 v=Visitor(p,out,sys.argv[2] if len(sys.argv)>2 else None,hands=HAND)
 a=v.a
 def hands(name,slow=False):
  v.operate(name,True,slow)
  if v.tele()['review']:v.key('Escape')
 def work(id,name):
  # The journal leads there. The rest is done by hand.
  v.go(id,mode='walk');day=borrow(v);assert day.until('!app.walk.data.route',60),day.eye()
  day.wait(.6);{'snow':day.snow,'solar':day.sun,'kindling':day.firewood,'fire':day.billet}[id]();day.lose();v.snap(name);lend(v)
 def change(command,name):
  v.key('t');v.click(command);v.wait(975);v.snap(name)
 def draw():
  v.key('j');v.click('journal:3');v.click('draw:0')
  v.waitfor('work');v.wait(500)
  for x,y,*rest in [[516,368,646,255,786,368,516,368],[545,368,545,462,758,462,758,368],[623,462,623,393,668,393,668,462],[581,423,581,397,556,397,556,423,581,423],[700,298,700,267,723,267,723,316]]:
   a.mouse.move(x,y);a.mouse.down()
   for i in range(0,len(rest),2):a.mouse.move(rest[i],rest[i+1],steps=6)
   a.mouse.up()
  v.snap('sketch');a.locator('.pencils button').last.click();v.waitfor('walk')
  assert v.tele()['pages']==1
 try:
  v.start();v.snap('arrival')
  v.go('Ahome',1);v.wait(400)
  v.snap('bed-approach')
  v.use(v.tele()['work'])
  v.key('Escape')
  assert not v.tele()['repairs']['Ahome']
  v.snap('cancelled')
  a.reload();a.wait_for_function('app?.ready');v.wait(695)
  av.start(a);v.start();v.wait(600)
  v.go('coffee');hands('espresso',True)
  v.go('Aroof',1);hands('slate',True)
  v.go('Abeam',1);hands('beam',True)
  v.go('Awall',1);hands('mortar',True)
  v.go('Agutter',1);hands('gutter',True)
  v.go('Ahome',1);hands('bed',True)
  draw();v.wait(320)
  av.stop(a,out/'workshop.webm')
  a.reload();a.wait_for_function('app?.ready');v.wait(650)
  av.start(a);v.start()
  assert sum(v.tele()['repairs'].values())==5
  v.key('j');v.click('journal:3');v.click('draw:0');v.wait(580);v.snap('saved-page');v.key('Escape')
  change('day:1','visitor');v.go('guest',mode='guest');v.snap('chat');v.click('accept');v.snap('gift')
  v.key('j');v.click('journal:2');v.click('pot');v.click('meal:13');hands('chestnuts',True)
  change('hour:3','moon');change('next','snow')
  if HAND:work('snow','clear-done');work('solar','winter-sun-done')
  else:
   v.go('snow');hands('clear',True)
   v.go('solar');hands('winter-sun',True)
  change('next','spring')
  if HAND:work('kindling','axe')
  else:
   v.go('kindling',mode='split');v.snap('axe')
   for _ in range(3):
    a.wait_for_selector('#split-wood[data-ready="true"]')
    a.mouse.move(640,257);a.mouse.down();a.mouse.move(640,492,steps=16);a.mouse.up()
   v.waitfor('walk')
  v.snap('woodrack');assert v.tele()['logs']==3
  v.go('pick6',2);hands('harvest',True)
  v.key('j');v.click('journal:2');v.click('pot');v.click('meal:38');hands('supper',True)
  change('next','summer');v.wait(350);av.stop(a,out/'trail.webm')
  a.reload();a.wait_for_function('app?.ready');v.wait(650);v.start()
  assert v.tele()['logs']==3
  if HAND:work('fire','embers')
  else:v.go('fire');hands('embers')
  assert v.tele()['logs']==2
  print('PASS',len(v.report),v.errors,'by hand' if HAND else '',flush=True)
 finally:v.end()
