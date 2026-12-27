"""One disposable browser. Real notebook controls, stored photos and shared-screen input.
The four camera station fixtures use walk.place. This is never the arrival film.
Run via the hardware queue from the build folder. No external URLs.
"""
from pathlib import Path
import json,sys,hashlib,math,subprocess
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1])
target=sys.argv[2]
mode=sys.argv[3] if len(sys.argv)>3 else 'desktop'
phone=mode=='phone'
offline=mode=='offline'
view={'width':391,'height':843} if phone else {'width':1367,'height':769}
out.mkdir(exist_ok=False,parents=True)
revision=Path('COMMIT.txt').read_text().strip() if Path('COMMIT.txt').exists() else subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
report={'revision':revision,'mode':mode,'bundle':hashlib.sha256(Path('dist/journey.js').read_bytes()).hexdigest(),
 'viewport':view,'checks':[],'shots':{},'errors':[],'done':False}
bad=report['errors']
def write():
 (out/'report.json').write_text(json.dumps(report,indent=1,ensure_ascii=False,allow_nan=False),encoding='utf8')
def ok(step,detail):
 report['checks'].append([step,detail]);write()
 print('PASS',step,flush=True)
def move(a,b):return math.hypot(a['x']-b['x'],a['z']-b['z'])
def turn(a,b):return abs(math.remainder(a['yaw']-b['yaw'],2*math.pi))
url=target+('&' if '?' in target else '?')+'review'
with sync_playwright() as web:
 b=web.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--use-angle=d3d11','--autoplay-policy=no-user-gesture-required'])
 ctx=b.new_context(viewport=view,device_scale_factor=1.5 if phone else 1,has_touch=phone,is_mobile=phone,reduced_motion='reduce' if phone else 'no-preference')
 if offline:ctx.set_offline(True)
 page=ctx.new_page();page.set_default_timeout(11500)
 page.on('pageerror',lambda e:bad.append(str(e)[:500]))
 page.on('console',lambda m:bad.append(m.text[:370]) if m.type=='error' else None)
 page.on('response',lambda r:bad.append(str(r.status)+' '+r.url[:116]) if r.status>=400 else None)
 get=page.evaluate;check=page.wait_for_function;key=page.keyboard.press;wait=page.wait_for_timeout
 def ready():
  check('window.app?.ready&&app.game?.hands?.ready',timeout=135000)
  wait(1510)
 def frames(n=22):
  get('n=>new Promise(ok=>{const go=()=>--n?requestAnimationFrame(go):ok();requestAnimationFrame(go)})',n)
 def click(i):
  o=page.locator('#'+i)
  if phone:o.tap()
  else:o.click()
 def posed():
  return get("""()=>{const g=app.game,q=g.tandem.report(),p=g.hostPane
   return {guest:q.active?q.data:null,pad:q.pad,host:{...g.walk.data},fold:p,aspect:g.camera.aspect,
    second:g.tandem.camera?.aspect,book:document.querySelector('dialog').open,
    pair:document.body.classList.contains('paired'),calls:g.renderer.info.render.calls,held:g.hands.held?.id||''}}""")
 def snap(label):
  entry=posed()
  page.screenshot(path=out/(label+'.jpg'),quality=95,scale='css')
  report['shots'][label]=entry
  return entry
 def album():
  if page.locator('#flip').is_visible():click('flip')
 def opened():
  check("document.querySelector('#leaflet').open")
  return get("""()=>{const q=document.querySelector('#leaflet main')
   return {width:q.clientWidth,content:q.scrollWidth,height:q.clientHeight,extent:q.scrollHeight}}""")
 def image(label):
  check("""()=>{const v=document.querySelector('#after');return !v.hidden&&v.naturalWidth>20&&v.complete}""")
  data=get("""()=>{const v=document.querySelector('#after'),c=document.createElement('canvas')
   c.width=64;c.height=40
   const p=c.getContext('2d');p.drawImage(v,0,0,64,40)
   const d=p.getImageData(0,0,64,40).data
   let a=0,b=0,s=0
   for(let i=0;i<d.length;i+=4){let l=(d[i]+d[i+1]+d[i+2])/3;a+=l;b+=l*l;s++}
   return {w:v.naturalWidth,h:v.naturalHeight,title:v.alt,brightness:a/s,dev:Math.sqrt(b/s-(a/s)**2)}
  }""")
  assert data['dev']>4 and data['brightness']>5,data
  ok(label,data)
  return data
 try:
  page.goto(url,wait_until='commit');ready()
  assert not posed()['guest']
  if phone:click('openBook')
  else:key('h')
  layout=opened()
  snap('01-notebook')
  assert layout['width']>=layout['content']-1,layout
  compass=page.locator('#sketch').get_attribute('aria-label')
  assert 'coat' in compass,compass
  click('steady');click('mute')
  steady=page.locator('#steady').get_attribute('aria-pressed')
  muted=page.locator('#mute').get_attribute('aria-pressed')
  assert muted=='true'
  click('nextGuide');click('prevGuide')
  assert page.locator('#sketch').get_attribute('aria-label')==compass
  click('compass')
  assert not posed()['book']
  if page.locator('#needle').is_visible():click('needle')
  ok('Coat sketch and bearing',layout)
  if phone:click('openBook');album();click('expose')
  else:key('p')
  opened();im=image('An actual free photograph')
  assert im['w']==get('document.querySelector("#view").width')
  snap('02-photograph')
  click('paint')
  pad=page.locator('#pad')
  rect=pad.bounding_box();assert rect,rect
  pt=lambda x,y:(rect['x']+rect['width']*x,rect['y']+rect['height']*y)
  page.mouse.move(*pt(.23,.65));page.mouse.down()
  for xy in [(.41,.35),(.48,.51),(.57,.27),(.83,.66)]:page.mouse.move(*pt(*xy),steps=5)
  page.mouse.up();assert page.locator('#undo').is_enabled()
  snap('03-sketch')
  with page.expect_download() as d:click('savePrint')
  d.value.save_as(out/'sketch.png')
  assert (out/'sketch.png').read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
  key('Escape');frames(4)
  page.reload(wait_until='commit');ready()
  key('h');opened()
  assert page.locator('#steady').get_attribute('aria-pressed')==steady
  assert page.locator('#mute').get_attribute('aria-pressed')==muted
  click('mute');album();image('Saved photograph after reload')
  click('paint')
  assert page.locator('#undo').is_enabled()
  click('undo');assert page.locator('#undo').is_disabled()
  click('prints')
  with page.expect_download() as d:click('savePrint')
  d.value.save_as(out/'photograph.jpg')
  assert (out/'photograph.jpg').read_bytes()[:2]==b'\xff\xd8'
  key('Escape');frames(4)
  ok('Drawing, mute, steady head and two downloads',{'muted':muted,'steady':steady})
  if phone:click('openBook');click('share')
  else:key('2')
  check('!!app.game.hostPane')
  frames()
  a=snap('04-together')
  assert a['guest'] and a['pair'] and a['fold'],a
  fold=a['fold']
  assert abs(a['aspect']-fold['px']/fold['py'])<1e-5
  edge=get("document.querySelector('#openBook').getBoundingClientRect().toJSON()")
  assert edge['right']<=fold['w'] and edge['bottom']<=fold['h']
  cx=view['width']*.75 if fold['w']<view['width']*.8 else view['width']*.5
  cy=view['height']*.75 if fold['h']<view['height']*.8 else view['height']*.5
  page.mouse.move(cx,cy);page.mouse.down(button='right');page.mouse.move(cx-57,cy-23,steps=5);page.mouse.up(button='right');frames(4)
  u=posed()
  assert turn(u['host'],a['host'])<.002
  page.keyboard.down('ArrowRight');wait(390);page.keyboard.up('ArrowRight')
  frames(12)
  v=posed()
  assert turn(u['guest'],v['guest'])>.12 and turn(u['host'],v['host'])<.002,(u,v)
  page.keyboard.down('j');wait(410);page.keyboard.up('j')
  frames(12)
  assert not posed()['book']
  x,y=fold['w']*.72,fold['h']*.45
  page.mouse.move(x,y);page.mouse.down(button='right')
  page.mouse.move(x+fold['w']*.36,y+fold['h']*.17,steps=10);page.mouse.up(button='right')
  frames(10)
  n=posed();assert turn(v['host'],n['host'])>.35,(n,v)
  # Resizing swaps the split axis even with both people already present.
  # The control and the input seam must move with the actual render viewport.
  rotated={'width':view['height'],'height':view['width']}
  for size in (rotated,view):
   page.set_viewport_size(size)
   frames(8)
   pair=posed()
   pane=pair['fold']
   assert pair['pair'] and pane and pair['guest'],pair
   assert abs(pair['aspect']-pane['px']/pane['py'])<1e-5
   side=size['width']>=size['height']*1.24
   assert (pane['w']<size['width']*.8)==side,pane
   control=get("document.querySelector('#openBook').getBoundingClientRect().toJSON()")
   assert control['right']<=pane['w']+.5 and control['bottom']<=pane['h']+.5,(control,pane)
   if size==rotated:snap('04-rotated')
  ok('Joined during rotation and return',{'rotated':rotated,'back':pane})
  key('h');opened();click('share')
  check('!app.game.hostPane')
  frames(10)
  solo=posed()
  assert not solo['guest'] and not solo['pair']
  ok('Shared keyboard, independent looks, seam, leave',{'hostTurn':turn(v['host'],n['host']),'guestTurn':turn(u['guest'],v['guest'])})
  # Isolate the browser adapter from hardware availability. Never report this
  # as a controller test with a physical pad.
  if mode=='desktop':
   get("""()=>{const c=window.padMock={mapping:'standard',index:0,id:'Fixture',connected:true,axes:[0,0,0,0],
    buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>c.connected?[c]:[]})}""")
   frames(5);get('padMock.buttons[9].pressed=true');frames(6);get('padMock.buttons[9].pressed=false');frames(6)
   check('!!app.game.hostPane')
   before=posed()
   get('padMock.axes[2]=.74');wait(360);get('padMock.connected=false')
   frames(14);after=posed();frames(20)
   assert turn(before['guest'],after['guest'])>.04 and turn(after['guest'],posed()['guest'])<.02
   assert after['pad'] is None,after
   snap('05-controller-fixture')
   key('2');check('!app.game.hostPane')
   ok('Injected browser Gamepad API and disconnect',{'physical':False})
  # Posed QA fixtures. This does not count as a walking or navigation result.
  for i,(x,z) in enumerate([(22,41),(18,-22),(-2.2,2.4),(-.6,-1)]):
   get('([x,z])=>app.game.walk.place(x,z,.6,-.13)',[x,z])
   frames(43)
   check("!document.querySelector('#printHere').hidden")
   wait(460)
   a=posed()['host']
   click('printHere');opened()
   p=image('Fixed sight line '+str(i+1))
   assert (p['w'],p['h'])==(1440,960),p
   if page.locator('#range').is_hidden():
    key('Escape');frames();click('printHere');opened();image('Retook a fixed view')
   page.locator('#range').wait_for(state='visible')
   page.locator('#range').focus();key('Home');key('ArrowRight')
   assert get("document.querySelector('#range').value")=='1'
   key('End');key('ArrowLeft')
   assert get("document.querySelector('#range').value")=='99'
   for _ in range(5):key('PageDown')
   snap('06-view-'+str(i+1))
   assert move(a,posed()['host'])<.02
   key('Escape');frames()
  assert not bad,bad
  report['done']=True
  print('PASS',revision,mode)
 except BaseException as exc:
  report['exception']=str(exc)[:1200]
  try:page.screenshot(path=out/'failure.jpg',quality=94,timeout=5300)
  except Exception:pass
  raise
 finally:
  write()
  ctx.close();b.close()
