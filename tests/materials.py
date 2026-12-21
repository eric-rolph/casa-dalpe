"""Test the optional batten on the starter course and the new wheelbarrow."""
from workshop import Visitor,sync_playwright,sys,Path
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'materials',sys.argv[2] if len(sys.argv)>2 else None)
 try:
  v.start()
  v.go('barrow')
  v.operate('barrow',True)
  if v.tele()['review']:v.key('Escape')
  v.key('Escape');v.click('settings');v.click('rack');v.key('Escape')
  v.go('bench',mode='bench');v.click('job:Aroof');v.operate('batten',True)
  assert v.tele()['repairs']['Aroof']==1
  assert len([w for name,w in v.report if name=='batten'])<22
  assert not v.errors
  print('PASS starter batten and gravel',len(v.report))
 finally:v.end()
