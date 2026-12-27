from check import *
from pathlib import Path
import json
dest=Path('rounds')/sys.argv[1]/'judge_packet'
dest.mkdir(exist_ok=True,parents=True)
url=sys.argv[2] if len(sys.argv)>2 else 'http://127.0.0.1:51632/camp.html'
errors=[]
report=[]
with sync_playwright() as p:
 b,a=openpage(p,url+'?review',size=(1280,720))
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 a.set_default_timeout(90000)
 a.wait_for_function('window.app?.ready');a.wait_for_timeout(717)
 def snap(tag):
  a.wait_for_timeout(178);a.screenshot(path=str(dest/(tag+'.jpg')),quality=93)
 def click(act):a.locator('[data-do="'+act+'"]:visible').last.click()
 def size(w,h):a.set_viewport_size(dict(width=w,height=h));a.wait_for_timeout(142)
 def check(label):
  note=a.evaluate("""()=>({label:app.telemetry.screen,frames:app.telemetry.frames,median:app.telemetry.medianFrameMs,high:app.telemetry.p95FrameMs,issues:Array.from(document.querySelectorAll('#watch,#tools button,#walk,#guide,#bottom button,#worksite header,#worksite footer,#worksite .leave,.sheet')).filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.x<0||r.right>innerWidth+.2||r.y<0||r.bottom>innerHeight+.5)}).map(n=>n.textContent)})""")
  report.append([label,note])
  print(label,note['issues'],flush=True)
 for w,h in [(1024,640),(820,560),(390,844),(844,390),(1280,720)]:
  size(w,h);snap('title-'+str(w));check('title'+str(w))
 a.click('#walk')
 for w,h in [(1280,720),(1024,640),(820,560),(390,844),(844,390)]:
  size(w,h);snap('screen-'+str(w));check('walk'+str(w))
 size(1280,720)
 a.keyboard.down('w');a.wait_for_timeout(990);a.keyboard.up('w');a.wait_for_timeout(250)
 a.mouse.move(426,440);a.mouse.down();a.mouse.move(512,392,steps=11);a.mouse.up();snap('manual')
 a.keyboard.press('j');click('go:coffee');a.wait_for_timeout(510);a.keyboard.press('Escape');a.wait_for_timeout(260)
 assert not a.evaluate('app.telemetry.player.route')
 a.keyboard.press('j');click('go:coffee');a.wait_for_selector('#worksite')
 for w,h in [(1280,720),(1024,640),(820,560),(390,844),(844,390)]:
  size(w,h);snap('work-'+str(w));check('work'+str(w))
 a.keyboard.press('Escape');size(1440,810)
 def scene(id,tag):
  a.evaluate('s=>app.view(s)',id);a.wait_for_timeout(214);snap(tag)
 def time(cmd):
  a.keyboard.press('t');a.wait_for_timeout(88);click(cmd);a.wait_for_function("!+document.querySelector('#veil').style.opacity");a.wait_for_timeout(900)
 scene('overlook','gold')
 time('hour:3');scene('overlook','night');scene('late','firelight');scene('lantern','lantern-night')
 for i,tag in enumerate(['winter','spring','summer']):
  time('next');scene('overlook','season-'+tag);scene('trail','trail-'+tag)
  if i==0:
   scene('winter','tent-before')
   time('hour:3');scene('late','winter-night')
 assert not errors
 a.reload();a.wait_for_function('window.app?.ready');a.wait_for_timeout(700);a.click('#walk')
 a.keyboard.press('Escape');click('settings');click('reset');click('erase')
 assert a.evaluate('app.telemetry.day===0&&app.telemetry.screen==="title"')
 report.append(['reset','passed'])
 b.close()
 (dest/'responsive.json').write_text(json.dumps({'events':report,'errors':errors},indent=2))
