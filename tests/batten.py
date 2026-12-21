"""Use the setting batten, reload with stones seated, then finish by hand."""
from workshop import Visitor,sync_playwright,sys,Path
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'batten',sys.argv[2])
 try:
  v.start()
  v.go('bench',mode='bench');v.click('job:Aroof');v.operate('starter',True)
  early=[w for k,w in v.report if k=='starter']
  assert 'slate' in early[0]['hint'].lower() and any(any(c.get('label')=='Lower the whole row evenly' for c in (w.get('choices') or [])) for w in early[:6]), early[:6]
  v.click('again');v.wait(875)
  batten=v.tele()['work']
  assert batten['mode']=='place' and len(batten['choices'])==3,batten
  v.key('b');v.wait(875)
  full=v.tele()['work']['total']
  assert full>batten['total']
  v.key('Escape')
  def toggle():
   v.key('Escape');v.click('settings');v.click('rack');v.key('Escape')
  toggle()
  v.go('bench',mode='bench');v.click('job:Aroof');v.wait(740)
  w=v.tele()['work'];v.snap('batten')
  assert w['total']<full and w['mode']=='place' and len(w['choices'])==3,w
  v.use(w,True);v.wait(650)
  count=len(v.tele()['slates']['Aroof'])
  assert count in (2,3)
  v.key('Escape');v.a.reload();v.a.wait_for_function('app?.ready');v.wait(730);v.start()
  assert len(v.tele()['slates']['Aroof'])==count
  toggle()
  v.go('bench',mode='bench');v.click('job:Aroof');v.wait(720)
  assert v.tele()['work']['total']==full-count
  v.operate('by-hand');v.key('Escape')
  toggle()
  v.go('bench',mode='bench');v.click('job:Aroof');v.operate('third',True)
  for name in ('starter','third'):
   turns=[w for k,w in v.report if k==name and 'parallel to the eaves' in w['hint']]
   assert len(turns)<=1,(name,turns)
  assert v.tele()['repairs']['Aroof']==3
  assert w['total']==batten['total']
  print('PASS',full,w['total'],count,v.errors)
 finally:v.end()
