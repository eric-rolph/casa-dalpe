"""Exercise both starts and the journal through public controls on a desktop and phone viewport."""
from pathlib import Path
import sys, json
from check import openpage,sync_playwright
r=sys.argv[1]
out=Path('rounds')/r/'judge_packet/quiet'
out.mkdir(exist_ok=True,parents=True)
url=sys.argv[2] if len(sys.argv)>2 else (Path('rounds')/r/'Casa-dAlpe.html').resolve().as_uri()
def run(p,est):
 b,a=openpage(p,url,(1280,720),est)
 a.set_default_timeout(16000)
 errors=[];counts={}
 a.on('pageerror',lambda e:errors.append(str(e)))
 def snap(tag):
  a.wait_for_timeout(310)
  a.screenshot(path=str(out/(tag+'.jpg')),quality=93)
  state=a.evaluate("""()=>{let rows=[...document.querySelectorAll('button,summary')].filter(el=>el.offsetWidth>0),root=document.querySelector('.sheet');return [document.body.innerText,rows.map(x=>x.dataset.do||x.getAttribute('aria-label')||x.textContent),root?[root.scrollWidth-root.clientWidth,root.scrollHeight,root.clientHeight]:null]}""")
  counts[tag]={'words':len(state[0].split()),'labels':state[0],'actions':state[1],'sheet':state[2]}
  if state[2]:
   assert state[2][0] <= 1, (tag,'horizontal overflow',state[2])
  if tag in ('places','phone-places'):
   actions=[x for x in state[1] if x and x.startswith('go:')]
   assert len(set(actions))==len(actions),actions
   assert {'go:bench','go:coffee','go:garden','go:kindling','go:Aentry','go:Bentry'}<=set(actions),actions
  if tag=='bench':
   assert a.locator('.benchPlans .elevation').first.bounding_box()['height']>=70
   for h in 'AB':
    for job in ['roof','wall','gutter','beam','home']:
     assert f'job:{h}{job}' in state[1]
  print(tag,counts[tag]['words'],state[2],flush=True)
 def size(w,h):a.set_viewport_size({'width':w,'height':h})
 def click(act):a.locator('[data-do="'+act+'"]:visible').last.click()
 def key(k):a.keyboard.press(k);a.wait_for_timeout(135)
 try:
  a.wait_for_function('app?.ready');a.wait_for_timeout(475)
  if not est:
   snap('title');size(390,844);snap('phone-title');size(1280,720)
   click('help');snap('controls');click('settings');snap('settings');key('Escape')
   assert not a.locator('#title').evaluate('el=>el.inert')
   a.click('#walk');snap('arrival')
   assert a.locator('#waypoint').is_visible()
   key('j');snap('first-journal');size(390,844);snap('phone-journal');size(1280,720)
   click('go:clear');snap('route');a.wait_for_selector('#worksite');a.wait_for_timeout(480);snap('clearing')
   size(390,844);snap('phone-clearing');return
  snap('camp-title');a.click('#walk');snap('camp')
  for k,tag in [('t','weather'),('l','map'),('j','places')]:
   key(k);snap(tag)
   if k!='j':key('Escape')
  for i,tag in enumerate(['repairs','pantry','drawings','logbook'],1):
   click('journal:'+str(i));snap(tag)
  click('journal:0');size(390,844);snap('phone-places');size(1280,720)
  for shortcut,target in [('l','map'),('o','survey'),('v','camera'),('r','pot')]:
   if shortcut=='r':click('journal:2')
   assert a.locator('[aria-keyshortcuts="'+shortcut.upper()+'"]').is_visible()
   key(shortcut)
   if target=='camera':a.wait_for_selector('#viewfinder:visible')
   else:a.wait_for_function('target=>app.telemetry.screen===target',arg=target)
   key('Escape');key('j')
   a.wait_for_function("app.telemetry.screen==='journal'")
  click('go:bench');a.wait_for_function("app.telemetry.screen=='bench'",timeout=52000);snap('bench')
  click('job:Agutter');a.wait_for_selector('#worksite');a.wait_for_timeout(490);snap('knife')
  key('Escape');key('r');a.wait_for_timeout(450);snap('recipes')
 finally:
  (out/('camp.json' if est else 'fresh.json')).write_text(json.dumps(counts,indent=1))
  b.close()
  assert not errors,errors
with sync_playwright() as p:
 run(p,False);run(p,True)
print('PASS')
