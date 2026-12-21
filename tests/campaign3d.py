from workshop import *
with sync_playwright() as p:
 v=Visitor(p,'rounds/'+sys.argv[1]+'/judge_packet/campaign',sys.argv[2] if len(sys.argv)>2 else None,(1088,644))
 try:
  v.start();a=v.a
  v.go('bench',mode='bench')
  for home in 'AB':
   for kind in ('home','beam','gutter','wall','roof'):
    name=home+kind
    if v.tele()['screen']!='bench':v.go('bench',mode='bench')
    v.click('job:'+name)
    for i in range(8):
     if i:v.click('again')
     v.operate(name+str(i+1),name=='Bhome' and i==3 or i in (0,7) and kind!='roof' or kind=='wall' and i in (1,2,3,4))
     assert v.tele()['repairs'][name]==i+1
     if i==3:v.snap(name+'-mid')
    v.key('Escape')
  assert sum(v.tele()['repairs'].values())==80
  a.reload();a.wait_for_function('app?.ready');v.wait(700);v.start()
  assert sum(v.tele()['repairs'].values())==80
  assert v.tele()['covers']=={'A':'madder','B':'bracken'}
  v.snap('completed')
  for kind in ['solar','barrow','pipe','fire']:
   v.go(kind)
   v.operate(kind,True)
   if v.tele()['review']:v.key('Escape')
  for h in 'BA':
   v.key('j');v.click('journal:1');v.click('night:'+h);v.wait(1350)
   assert v.tele()['player']['location']==h,v.tele()['player']
   v.snap('waking-'+h)
  assert not v.errors
  print('PASS',len(v.report),v.errors)
 finally:v.end()
