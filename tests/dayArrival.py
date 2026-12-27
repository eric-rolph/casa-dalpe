"""Fresh car, a real pickup and save recovery. Also captures the same hill from both sides.
Usage: python tests/dayArrival.py <output folder> <journey URL or file URI> [desktop|phone|offline].
Start a site on the supplied URL before running. The browser is disposable.
"""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
target=sys.argv[2]
mode=sys.argv[3] if len(sys.argv)>3 else 'desktop'
phone=mode=='phone'
offline=mode=='offline'
width,height=(390,844) if phone else (1360,784)
bad=[]
shots=[]
key='casa-dalpe.journey.1'
opts={'viewport':dict(width=width,height=height),'device_scale_factor':1,'has_touch':phone,'is_mobile':phone}
if not offline:opts.update(record_video_dir=str(out),record_video_size={'width':width,'height':height})
url=target+('&' if '?' in target else '?')+'review'
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--use-angle=d3d11','--autoplay-policy=no-user-gesture-required'])
 c=b.new_context(**opts)
 if offline:c.set_offline(True)
 page=c.new_page()
 page.on('pageerror',lambda e:bad.append(str(e)[:650]))
 page.on('console',lambda m:bad.append(m.text[:650]) if m.type=='error' else None)
 page.on('requestfailed',lambda q:bad.append((q.failure+' '+q.url)[:140]) if not q.url.startswith('data:') and 'ABORTED' not in str(q.failure) else None)
 page.on('response',lambda r:bad.append(str(r.status)+' '+r.url[:100]) if r.status>=400 else None)
 def stage():
  page.wait_for_function('window.app?.ready&&app.game?.hands?.ready',timeout=95000)
  page.wait_for_timeout(1550)
 def snap(name):
  frame=page.evaluate("""()=>{const g=app.game,{x,y,z,yaw,pitch,room}=g.walk.data,{calls,triangles}=g.renderer.info.render;return {at:[x,y,z,yaw,pitch],room,calls,triangles,day:g.journey.now.day,hour:g.journey.now.hour,held:g.hands.held?.id,road:g.road.report()}}""")
  shots.append(dict(frame,name=name))
  print(name,frame['calls'],frame['triangles'],frame.get('held'),flush=True)
  page.screenshot(path=out/(name+'.jpg'),quality=91)
 def point(name):
  return page.evaluate("""id=>{const g=app.game,o=g.hands.get(id),u=o.box.getCenter(o.root.position.clone()).applyMatrix4(o.root.matrixWorld).project(g.camera);return [(1+u.x)*innerWidth/2,(1-u.y)*innerHeight/2]}""",name)
 def view(pos,tag):
  page.evaluate('a=>app.game.walk.place(...a)',pos)
  page.wait_for_timeout(820)
  snap(tag)
 report={'mode':mode,'size':[width,height],'shots':shots,'errors':bad}
 try:
  page.goto(url,wait_until='commit')
  stage()
  snap('01-coat')
  data=page.evaluate("""()=>{let a=app.game.walk.data;return [a.x,a.z]}""")
  assert abs(data[0]-23.61)<.8 and abs(data[1]-51.51)<.8,data
  spots=[point(id) for id in ['field key','mushroom basket','tool board']]
  assert all(0<u<width and 0<v<height for u,v in spots),spots
  i=1 if phone else 2 if offline else 0
  u,v=spots[i]
  if phone:page.touchscreen.tap(u,v)
  else:page.mouse.click(u,v)
  page.wait_for_function('i=>app.game.road.report().first===i',arg=['key','basket','board'][i],timeout=4500)
  page.wait_for_timeout(640)
  snap('02-in-hand')
  assert shots[-1].get('held')==['field key','mushroom basket','tool board'][i]
  assert not bad,bad
  page.reload(wait_until='commit')
  stage()
  snap('03-return')
  assert shots[-1]['road']['first']==['key','basket','board'][i]
  assert not shots[-1].get('held')
  assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).books.arrival.first',key)==['key','basket','board'][i]
  assert page.evaluate('()=>app.game.store.plan.site.begin')==['key','basket','tools'][i]
  assert page.evaluate("()=>['casa-dalpe.1','casa-dalpe.arrival.1'].every(k=>localStorage.getItem(k)===null)")
  if not offline:
   view([22,41,.492,-.29],'04-above')
   page.keyboard.down('w')
   page.wait_for_timeout(1450)
   page.keyboard.up('w')
   page.wait_for_timeout(350)
   snap('05-descent')
   view([-.9,-1.65,2.51,-.11],'06-passage')
   view([-4.54,-3.84,1.94,-.19,-.7],'07-first-room')
   page.evaluate("""()=>{const g=app.game;g.journey.drive();g.hands.get('lantern').setLit(true)}""")
   page.wait_for_timeout(1950)
   snap('08-first-light')
   view([-.85,-4.6,1.72,-.18],'09-window')
  assert not bad,bad
  print('PASS',mode,'fresh start, interaction, old saves and recovery')
 except BaseException as e:
  print('FAIL',str(e)[:450],bad[:3])
  try:page.screenshot(path=out/'failure.jpg',quality=88,timeout=6500)
  except Exception:pass
  raise
 finally:
  (out/'run.json').write_text(json.dumps(report,indent=1),encoding='utf8')
  c.close()
  b.close()
