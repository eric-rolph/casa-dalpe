"""Continuous first walk with the game canvas and the original stereo master.
Usage from a frozen build: python tests/dayFilm.py rounds/name <journey.html URL>
Runs only in the shared queue. No motion commands except mouse and keyboard input.
"""
import base64,hashlib,json,math,subprocess,sys,time
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=False)
target=sys.argv[2]
url=target+('&' if '?' in target else '?')+'review'
width,height=1600,900
build=Path('COMMIT.txt').read_text().strip() if Path('COMMIT.txt').exists() else subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
digest=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
log={'build':build,'bundle':digest('dist/journey.js'),'script':digest(__file__),'size':[width,height],'url':url,'actions':[],'errors':[],'complete':False}
film=out/'opening.webm'
tap="""(()=>{
 const q=window.take={events:[],video:[],clocks:[],chunks:[],changes:[],notes:[],source:[]},connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...more){
  const r=connect.call(this,dest,...more)
  if(dest===this.context.destination&&!q.tap){
   q.ctx=this.context;q.tap=q.ctx.createMediaStreamDestination()
   connect.call(this,q.tap)
   // The meter copies short windows of the output bus for an independent
   // correlation check. It has no speakers, microphone or return path.
   q.meter=q.ctx.createAnalyser();q.meter.fftSize=4096;q.windows=[]
   connect.call(this,q.meter)
  }
  return r
 }
 for(const key of ['keydown','keyup','pointerdown','pointerup','pointermove']){
  addEventListener(key,e=>{
   if(!q.start||q.ended)return
   q.events.push([+(performance.now()-q.start).toFixed(1),key,e.code||e.button,e.clientX,e.clientY,e.isTrusted])
  },true)
 }
})()"""
start="""()=>{
 const q=take,view=document.getElementById('view')
 if(!q.tap||q.ctx.state!=='running')throw Error('No live game audio')
 const s=view.captureStream(30)
 s.addTrack(q.tap.stream.getAudioTracks()[0])
 const mimeType=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus'].find(x=>MediaRecorder.isTypeSupported(x))
 const rec=q.rec=new MediaRecorder(s,{mimeType,videoBitsPerSecond:9700000,audioBitsPerSecond:192000})
 rec.ondataavailable=e=>{if(e.data.size)q.chunks.push(e.data)}
 rec.onerror=e=>q.failure=String(e.error)
 q.start=performance.now()
 q.sound=q.ctx.currentTime
 rec.start(1000)
 // Observe source timestamps. Forward no frames and never read the pixels
 // back during play. This trace and the decoder run at their native rates.
 if(typeof MediaStreamTrackProcessor!=='undefined'){
  const track=s.getVideoTracks()[0].clone()
  q.track=track
  q.frames=(async()=>{
   const reader=q.reader=new MediaStreamTrackProcessor({track}).readable.getReader()
   try{
    while(!q.ended){
     const {value,done}=await reader.read()
     if(done)break
     q.source.push([value.timestamp,+(performance.now()-q.start).toFixed(3)])
     value.close()
    }
   }finally{reader.releaseLock()}
  })().catch(e=>q.traceError=String(e))
 }
 let last=-1000,ear=-1800,prior='',sound=-1
 const seen=new WeakSet(),lamp=app.game.hands.get('lantern'),door=app.game.hands.get('hinge F.pass.door')
 const listen=()=>{
  for(const evt of app.audioEvents()){
   if(evt[1]<q.start||seen.has(evt))continue
   seen.add(evt)
   q.notes.push([+(evt[1]-q.start).toFixed(2),evt[0],evt[2]])
  }
 }
 q.listen=listen
 const pcm=new Float32Array(q.meter.fftSize),buf=new Uint8Array(pcm.buffer)
 const watch=t=>{
  if(q.ended)return
  const g=app.game,w=g.walk.data,h=g.hands,ms=t-q.start
  q.video.push(+ms.toFixed(2))
  if(ms>=sound){listen();sound=ms+125}
  const arm=h.limbs,arms=(arm.left?.group?.visible?1:0)+(arm.right?.group?.visible?2:0)
  const stamp=[h.held?.id||'',arms,Math.abs(door.value)>.1,!!lamp.lit,lamp.peg?.id||'',w.room||'',!!g.walk.seat?.bed]
  const label=stamp.join('|')
  if(label!==prior){
   prior=label
   q.changes.push([+(performance.now()-q.start).toFixed(3),+ms.toFixed(3),...stamp])
  }
  if(ms>260&&ms-ear>=2000){
   ear=ms
   q.meter.getFloatTimeDomainData(pcm)
   const end=(q.ctx.currentTime-q.sound)*1e3
   q.windows.push({end,wall:performance.now()-q.start,hz:q.ctx.sampleRate,raw:btoa(String.fromCharCode(...buf))})
  }
  if(ms-last>=200){
   last=ms
   q.clocks.push([Math.round(ms),Math.round((q.ctx.currentTime-q.sound)*1e3),
    w.x,w.y,w.z,w.yaw,w.pitch,w.room,h.held?.id||'',g.scene.children.filter(c=>c.name==='Held arm'&&c.visible).length,g.renderer.info.render.calls])
  }
  requestAnimationFrame(watch)
 }
 requestAnimationFrame(watch)
 return {mimeType,sampleRate:q.ctx.sampleRate,state:q.ctx.state,tracks:s.getTracks().map(a=>[a.kind,a.readyState,a.getSettings()])}
}"""
stop="""async()=>{
 const q=take
 q.ended=performance.now()
 q.listen()
 await new Promise(ok=>{q.rec.onstop=ok;q.rec.stop()})
 if(q.track){q.track.stop();await q.reader?.cancel().catch(()=>{});await q.frames}
 q.blob=new Blob(q.chunks,{type:q.rec.mimeType})
 return {duration:q.ended-q.start,inputs:q.events,frames:q.video,positions:q.clocks,windows:q.windows,
  notes:q.notes,changes:q.changes,source:q.source,traceError:q.traceError||'',size:q.blob.size,failure:q.failure||''}
}"""
pose="""()=>{
 const g=app.game,d=g.walk.data,h=g.hands,v=g.camera.position,light=h.get('lantern')
 return {feet:[d.x,d.y,d.z],eye:[v.x,v.y,v.z],yaw:d.yaw,pitch:d.pitch,room:d.room,bed:!!g.walk.seat?.bed,
 held:h.held?.id||'',door:h.get('hinge F.pass.door').value,lit:!!light.lit,peg:light.peg?.id,first:g.road.report().first,at:(performance.now()-take.start)*.001}
}"""
with sync_playwright() as p:
 browser=p.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--use-angle=d3d11','--autoplay-policy=no-user-gesture-required'])
 ctx=browser.new_context(viewport=dict(width=width,height=height),device_scale_factor=1)
 page=ctx.new_page()
 page.on('pageerror',lambda e:log['errors'].append(str(e)[:350]))
 page.on('console',lambda m:log['errors'].append(m.text[:350]) if m.type=='error' else None)
 page.on('response',lambda r:log['errors'].append(str(r.status)+' '+r.url[:130]) if r.status>=400 else None)
 page.add_init_script(tap)
 get=page.evaluate
 wait=page.wait_for_timeout
 def state():return get(pose)
 def mark(name,probe=False):
  a=state()
  a['name']=name
  if probe:a['grip']=get('()=>app.game.hands.limbs.probe()')
  print('%6.2f'%a['at'],name,[round(x,2) for x in a['feet']],a['room'],a['held'],flush=True)
  log['actions'].append(a)
  (out/'actions.json').write_text(json.dumps(log,indent=1),encoding='utf8')
  return a
 def look(yaw,pitch,linger=145):
  c=state()
  a=math.remainder(c['yaw']-yaw,2*math.pi)
  b=c['pitch']-pitch
  size=math.hypot(a,b)
  if size>.007:
   x,y=a/.0044,b/.0044
   duration=.19+size*.57
   sx,sy=(width-x)/2,(height-y)/2
   page.mouse.move(sx,sy)
   page.mouse.down(button='right')
   begin=time.perf_counter()
   try:
    while True:
     t=min(1,(time.perf_counter()-begin)/duration)
     f=t*t*(3-2*t)
     page.mouse.move(sx+x*f,sy+y*f)
     if t>=1:break
     get('()=>new Promise(done=>requestAnimationFrame(done))')
   finally:page.mouse.up(button='right')
  wait(linger)
 def middle(key):
  return get('id=>{const g=app.game,h=g.hands.get(id);return h.box.getCenter(h.root.position.clone()).applyMatrix4(h.root.matrixWorld).toArray()}',key)
 def face(at):
  x,y,z=state()['eye']
  look(math.atan2(x-at[0],z-at[2]),math.atan2(at[1]-y,math.hypot(x-at[0],z-at[2])),340)
 def tap_at(at,name):
  face(at)
  u,v=get("""a=>{const g=app.game,p=g.camera.position.clone().fromArray(a).project(g.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}""",at)
  assert 0<u<width and 0<v<height,(name,u,v)
  page.mouse.move(u,v)
  wait(160)
  page.mouse.click(u,v,delay=85)
  wait(1060)
  return mark(name,True)
 def walk(x,z,r=.41,pitch=-.26):
  old=state()
  u,_,v=old['feet']
  dist=math.hypot(x-u,z-v)
  if dist<=r:return
  look(math.atan2(u-x,v-z),pitch,65)
  page.keyboard.down('w')
  try:
   # A full crate can brush a tree and carry the walker sideways. Make
   # small right-drag corrections with W held, keeping the same destination.
   end=time.monotonic()+5.4+dist*2.5
   while True:
    a=state()
    dx,dz=a['feet'][0]-x,a['feet'][2]-z
    left=math.hypot(dx,dz)
    if left<r:break
    if time.monotonic()>end:raise RuntimeError(('walk',x,z,left,a))
    yaw=math.atan2(dx,dz)
    angle=math.remainder(yaw-a['yaw'],2*math.pi)
    if abs(angle)>.025 and abs(math.sin(angle))*left>.087:
     # Turn only as far as a hand can move in one short sweep. Close
     # to the target, sample every animation frame for a prompt release.
     want=max(-.38,min(.38,angle))
     sx,sy=width*.54,height*.48
     page.mouse.move(sx,sy);page.mouse.down(button='right')
     begin=time.perf_counter()
     try:
      while True:
       t=min(1,(time.perf_counter()-begin)/(.088+.36*abs(want)))
       page.mouse.move(sx-want*t*t*(3-2*t)/.0044,sy)
       if t>=1:break
       get('()=>new Promise(done=>requestAnimationFrame(done))')
     finally:page.mouse.up(button='right')
    else:wait(74 if left>r+.28 else 8)
  finally:page.keyboard.up('w')
  wait(420)
  a=mark('walk')
  assert math.hypot(x-a['feet'][0],z-a['feet'][2])<r+.26,a
  assert a['held']==old['held']
 def take_object(key):
  a=tap_at(middle(key),'take '+key)
  assert a['held']==key,a
  assert any(k in a['grip'] for k in ['left','right']),a
  return a
 try:
  page.goto(url,wait_until='commit')
  page.wait_for_function('window.app?.ready&&app.game?.hands?.ready',timeout=115000)
  wait(1550)
  log['renderer']=get("""()=>{
   const r=app.game.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {vendor:ext&&gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),webgl:gl.getParameter(gl.VERSION),dpr:devicePixelRatio,client:navigator.userAgent}
  }""")
  log['media']=get(start)
  a=mark('car')
  assert abs(a['feet'][0]-23.61)<.8 and abs(a['feet'][2]-51.51)<.8,a
  wait(1900)
  a=take_object('field key')
  assert a['first']=='key'
  wait(1050)
  page.keyboard.press('g')
  wait(950)
  assert not mark('let go')['held']
  walk(21.05,51.21,pitch=-.19)
  walk(21.09,48.18,pitch=-.14)
  wait(900)
  walk(22,41.22,pitch=-.21)
  crate=middle('coffee crate')
  walk(crate[0],crate[2],1.48,-.51)
  take_object('coffee crate')
  wait(790)
  for i,(x,z) in enumerate([(10,34.5),(4,31.5),(9,26),(20,19),(23,15.5),(17,11),(9,6.5),(3,2),(2.3,1.42)]):
   if i in (2,5):
    a=state()
    look(a['yaw']+(.55 if i==2 else -.54),-.08,1050)
   walk(x,z,pitch=[-.17,-.21,-.24,-.18,-.27,-.26,-.17,-.27,-.4][i])
  a=tap_at([2.25,.36,.22],'lay the crate on the stone')
  log['bench']=middle('coffee crate')
  assert not a['held'] and math.dist(log['bench'],[2.25,.51,.22])<.35,log['bench']
  for x,z in [(-.95,1.19),(-1.12,-1.2),(-1.88,-2.52),(-1.87,-3.76)]:walk(x,z)
  tap_at([-3.23,.25,-3.96],'push door')
  wait(1400)
  a=mark('threshold')
  assert abs(a['door'])>.64,a
  take_object('lantern')
  page.keyboard.press('e')
  wait(1350)
  assert mark('light a lantern',True)['lit']
  walk(-4.45,-3.74,pitch=-.11)
  walk(-5.52,-4.06,pitch=-.13)
  a=tap_at([-5.95,.80,-2.865],'hang lantern')
  assert a['lit'] and a.get('peg')=='nail bed' and a['room']=='F.up',a
  wait(1000)
  tap_at([-6.65,-.75,-4.03],'lie down')
  wait(4700)
  a=mark('settled')
  assert a['bed'] and a['room']=='F.up' and a['lit'],a
  assert not log['errors'],log['errors']
  log['complete']=True
 except BaseException as e:
  log['exception']=str(e)[:2000]
  try:
   mark('failure')
   page.screenshot(path=out/'failure.jpg',quality=92,timeout=6500)
  except Exception:pass
  raise
 finally:
  try:
   if 'media' in log:
    data=get(stop)
    size=data['size']
    (out/'input.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
    with film.open('wb') as f:
     for k in range(0,size,600000):
      a=get("""i=>new Promise((ok,err)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=err;r.readAsDataURL(take.blob.slice(i,i+600000))})""",k)
      f.write(base64.b64decode(a))
    assert film.stat().st_size==size and not data['failure'],data.get('failure')
    log['movie']={'seconds':data['duration']*.001,'bytes':size,'sha256':digest(film)}
    print('movie',log['movie'],flush=True)
    # The recorder is stopped and the original stream sealed. Verify a whole
    # night with the very same save, separately from the uninterrupted take.
    if log['complete']:
     ret=log['returnTest']={'pass':False}
     def morning(label):
      rec=ret[label]=get("""()=>{const g=app.game,w=g.walk.data,k=g.hands.get('lantern')
       return {day:g.journey.now.day,room:w.room,feet:[w.x,w.y,w.z],peg:k.peg?.id,lit:k.lit,
       first:g.road.report().first,morning:g.road.report().morning,keys:Object.keys(localStorage).filter(k=>k.startsWith('casa-dalpe.'))}
      }""")
      rec['crate']=middle('coffee crate')
      page.screenshot(path=out/(label+'.jpg'),quality=95)
      return rec
     prior=morning('bedside')
     page.keyboard.press('e')
     page.wait_for_function('day=>app.game.journey.now.day>day',arg=prior['day'],timeout=47000)
     wait(9550)
     awake=morning('morning')
     page.reload(wait_until='commit')
     page.wait_for_function('window.app?.ready&&app.game?.hands?.ready',timeout=115000)
     wait(2100)
     back=morning('return')
     for a in (awake,back):
      assert a['day']==prior['day']+1 and a['morning']==a['day'],a
      assert a['first']=='key' and a['room']=='F.up' and not a['lit'] and a.get('peg')=='nail bed',a
      assert math.dist(a['crate'],log['bench'])<.25 and math.dist(a['feet'],prior['feet'])<2.75,a
      assert 'casa-dalpe.journey.1' in a['keys'] and not {'casa-dalpe.1','casa-dalpe.arrival.1'}.intersection(a['keys']),a
     assert not log['errors'],log['errors']
     ret['pass']=True
     print('PASS morning after sleep, reload, crate, lantern, origin and separate slots',flush=True)
  finally:
   (out/'actions.json').write_text(json.dumps(log,indent=1),encoding='utf8')
   ctx.close()
   browser.close()
print('PASS raw arrival recording • review the movie, controls and mix before acceptance')
