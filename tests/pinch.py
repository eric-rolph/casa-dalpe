"""Use two emulated fingers on a planted patch, then verify the stored result."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
out=Path('rounds')/sys.argv[1]/'judge_packet'/'hands'/'touch'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,channel='msedge',args=['--use-angle=d3d11','--enable-gpu'])
 a=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 # A clean profile opens on the ruins. The bench belongs to the established camp.
 a.add_init_script("if(!localStorage.getItem('casa-dalpe.visit'))localStorage.setItem('casa-dalpe.visit','casa-dalpe.1')")
 cdp=a.context.new_cdp_session(a)
 errors=[]
 a.on('pageerror',lambda err:errors.append(str(err)))
 def tap(item):a.locator('[data-do="'+item+'"]:visible').last.tap()
 def go(k):
  tap('journal');tap('go:'+k);a.wait_for_function('app.telemetry.work?.ready',timeout=42000);a.wait_for_timeout(600)
 def snap(n):a.screenshot(path=str(out/(n+'.jpg')),quality=92)
 def w():return a.evaluate('app.telemetry.work')
 def finger(action,*pts):
  if action=='End':a.wait_for_timeout(147)  # Settle before lifting to avoid a synthetic fling.
  cdp.send('Input.dispatchTouchEvent',{'type':'touch'+action,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
 try:
  a.goto(sys.argv[2]);a.wait_for_function('app?.ready');tap('walk');go('meadow')
  x,y=[w()['samples'][1][k] for k in ('x','y')]
  finger('Start',(x-70,y));finger('Move',(x-30,y));finger('Move',(x,y));finger('Move',(x+70,y));finger('End')
  a.wait_for_timeout(550)
  old=w();assert old['clusters']>=3,old
  snap('planted')
  a.locator('button[data-seed="lift"]').tap()
  a.wait_for_function('app.telemetry.work.seed==="lift"',timeout=3500)
  finger('Start',(x-41,y));finger('Move',(x-45,y));finger('Move',(x-78,y))
  a.wait_for_timeout(190)
  assert w()['clusters']<old['clusters'],(w(),old)
  finger('Start',(x-78,y),(x+29,y))
  for i in range(9):finger('Move',(x-78-i*5,y),(x+29+i*5,y))
  finger('End',(x-118,y));finger('Move',(x-47,y));finger('End')
  a.wait_for_timeout(610);snap('pinch')
  assert (w()['clusters'],w()['undo'])==(old['clusters'],old['undo']) and w()['range']<old['range']
  a.locator('button.leave').tap();go('pane');snap('glass')
  x,y=w()['center']
  finger('Start',(x-90,y));finger('Move',(x+90,y));finger('End')
  a.wait_for_timeout(300);snap('wiped')
  assert w()['coverage']>.08,w()
  a.locator('button.leave').tap();a.set_viewport_size({'width':844,'height':390})
  go('meadow');snap('sideways')
  assert w()['clusters']==old['clusters']
  a.locator('button.leave').tap()
  assert not errors and not a.evaluate('app.telemetry.errors')
  print('PASS one-finger painting, pinch, undo count, touch wipe, portrait and landscape')
 finally:b.close()
