"""Walk the full beech circuit using only keyboard and mouse input."""
from workshop import Visitor, Path, sync_playwright, sys, math
from playwright.sync_api import TimeoutError
import av

out=Path('rounds')/sys.argv[1]/'judge_packet'
with sync_playwright() as p:
 v=Visitor(p,out/'foot',sys.argv[2]);a=v.a
 def look(x,z,pitch=-.16):
  t=v.tele()['player']
  d=math.remainder(t['yaw']-math.atan2(t['x']-x,t['z']-z),2*math.pi)/.0044
  dy=(t['pitch']-pitch)/.0044
  x0=320 if d>0 else 960
  if abs(d)+abs(dy)>2:
   a.mouse.move(x0,341);a.mouse.down();a.mouse.move(x0+d,341+dy,steps=round(3+abs(d)/21));a.mouse.up()
 def point(id):
  # Dragging the view leaves the mouse at its edge. The prompt comes when the
  # mouse is on the mark, or while one is still walking.
  a.wait_for_function("id=>document.querySelector(`#hints [data-do='go:${id}']`)?.hidden===false",arg=id,timeout=9000)
  a.mouse.move(*a.evaluate("id=>{const s=document.querySelector(`#hints [data-do='go:${id}']`).style;return [parseFloat(s.left),parseFloat(s.top)]}",id))
  try:a.wait_for_function('id=>app.telemetry.focus===id',arg=id,timeout=9000)
  except TimeoutError:raise AssertionError((id,v.tele()['focus'],v.tele()['player']))
 def walk(x,z):
  look(x,z)
  a.keyboard.down('w')
  try:
   # Checked on every frame, so a busy computer cannot walk past the place.
   a.wait_for_function('([x,z])=>{const p=app.telemetry.player;return Math.hypot(p.x-x,p.z-z)<.48}',arg=[x,z],timeout=14000)
  except TimeoutError:raise AssertionError((x,z,v.tele()['player']))
  finally:a.keyboard.up('w')
  v.wait(138)
  print('Reached',x,z,flush=True)
 try:
  av.start(a);v.start();v.key('j');v.click('journal:2');v.click('go:pick6')
  v.wait(680);assert v.tele()['player']['route']
  a.keyboard.down('d');v.wait(310);a.keyboard.up('d')
  assert not v.tele()['player']['route']
  v.key('l');v.wait(240);v.snap('map');v.wait(760);v.click('mark:pick2')
  assert v.tele()['bearing']=='pick2'
  walk(-.12,18.45);walk(1.4,20);look(-1,25);v.snap('saddle')
  walk(-1,25);look(-2.05,26.7,-.55);v.snap('patch')
  point('pick2')
  v.key('e');v.operate('gather',True,True)
  assert not v.tele()['bearing'] and v.tele()['pantry']['Rose hips']==1
  v.key('l');v.wait(240);v.snap('ledger');v.click('mark:bench')
  for i,pt in enumerate([(-6,27),(-11,30),(-17,31),(-22,28),(-24,23),(-23,18),(-26,13),(-25,8),(-21,6),(-16,6),(-10,7),(-6,9.6)]):
   walk(*pt)
   if i%2==0:v.snap('bend'+str(i))
  look(-4,7.43,-.38);v.snap('home')
  point('bench')
  v.key('e');v.waitfor('bench')
  assert not v.tele()['bearing']
  v.key('Escape');v.wait(330)
  assert not v.errors and not v.tele()['errors']
  assert v.tele()['screen']=='walk'
  print('PASS')
 finally:
  try:av.stop(a,out/'hike.webm')
  finally:v.end()
