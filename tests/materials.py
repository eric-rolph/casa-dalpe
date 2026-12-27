"""Test the optional batten on the starter course and the new wheelbarrow.

With `hand` at the end the barrow is taken by its handles."""
from workshop import Visitor,sync_playwright,sys,Path
from byhand import borrow,lend
HAND=sys.argv[-1]=='hand'
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'materials',sys.argv[2] if len(sys.argv)>2 else None,hands=HAND)
 try:
  v.start()
  if HAND:
   day=borrow(v);was=day.js('app.state.gravel||0');day.gravel();lend(v)
   v.a.reload();v.a.wait_for_function('app?.ready');v.start();assert v.a.evaluate('app.state.gravel')==was+1
  else:
   v.go('barrow')
   v.operate('barrow',True)
   if v.tele()['review']:v.key('Escape')
  v.key('Escape');v.click('settings');v.click('rack');v.key('Escape')
  v.go('bench',mode='bench');v.click('job:Aroof');v.operate('batten',True)
  assert v.tele()['repairs']['Aroof']==1
  assert len([w for name,w in v.report if name=='batten'])<22
  assert not v.errors
  print('PASS starter batten and gravel',len(v.report),'by hand' if HAND else '')
 finally:v.end()
