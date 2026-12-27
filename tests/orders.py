"""Compare opposite batten grips in fresh profiles, including a hand-set slate."""
from workshop import Visitor,sync_playwright,sys,Path

def profile(p,side):
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'orders'/side,sys.argv[2] if len(sys.argv)>2 else None)
 def roof():
  v.go('bench',mode='bench');v.click('job:Aroof')
 def slates():
  return (v.tele().get('slates') or {}).get('Aroof',[])
 def place(w,choice):
  gesture={**w,**choice}
  v.report.append([side,gesture]);v.use(gesture)
  v.a.wait_for_function('i=>app.telemetry.work?.ready&&app.telemetry.work.step!==i',arg=w['step'],timeout=6500)
  return slates()
 try:
  v.start();roof()
  assert not slates()
  # The first visit brings in the batten by itself after one course. Ask for
  # hand work to count every stone, plus the last tap, then take the batten.
  v.key('b');v.key('b')
  full=v.tele()['work']['total']
  assert full==int(v.a.locator('#worksite small').inner_text().split('/')[1].split()[0])+1
  v.key('b')
  rows=[];turned=[]
  for i in range(2):
   w=v.tele()['work'];before=slates()
   if w['mode']=='turn':
    # One uneven load per section is squared up first. No stone is set by it.
    assert 'parallel to the eaves' in w['hint'] and place(w,{})==before
    turned.append(i);w=v.tele()['work']
   grip=next(g for g in w['choices'] if side in g['label'])
   after=place(w,grip);row=after[len(before):]
   assert after[:len(before)]==before and len(row) in (2,3) and len(set(after))==len(after)
   assert row==sorted(row,reverse=side=='right'),row
   rows.append(row);v.snap('course-'+str(i+1))
  assert turned==[1],turned
  v.key('b');w=v.tele()['work']
  assert slates()==after and w['total']==full-len(after)
  saved=place(w,w['choices'][-1])
  assert saved[:-1]==after and saved[-1] not in after
  v.snap('by-hand');v.key('b')
  assert slates()==saved and v.tele()['work']['total']<full-len(saved)
  v.snap('batten-again')
  v.a.reload();v.a.wait_for_function('window.app?.ready');v.start();roof()
  assert slates()==saved and v.tele()['work']['total']<full-len(saved)
  v.snap('reloaded');v.key('b')
  assert slates()==saved and v.tele()['work']['total']==full-len(saved)
  v.snap('retained')
  assert not v.errors and not v.tele()['errors']
  print(side,'courses',rows,'retained',slates(),flush=True)
  return rows
 finally:v.end()

with sync_playwright() as p:
 left=profile(p,'left');right=profile(p,'right')
 assert left==[row[::-1] for row in right],(left,right)
 print('PASS opposite grip order, hand placement, tool switches and reload')
