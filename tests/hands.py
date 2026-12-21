"""Play the optional hand interactions using visible controls, reading telemetry only."""
from workshop import Visitor, Path, sync_playwright, sys, math
import av

out=Path('rounds')/sys.argv[1]/'judge_packet'/'hands'
url=sys.argv[2]
movie='--film' in sys.argv
trial=sys.argv[3]
with sync_playwright() as p:
 v=Visitor(p,out/trial,url)
 a=v.a
 m=a.mouse
 def work():return v.tele()['work']
 def wait():a.wait_for_function('app.telemetry.work?.ready');v.wait(370)
 def go(key):
    v.go(key,int(key=='Aroof'));wait();v.snap(key)
    print('Reached',key,work().get('mode'),flush=True)
 def reload():
    a.reload();a.wait_for_function('app?.ready')
    v.start();v.wait(270)
 def pt(q):return q['x'],q['y']
 def stroke(points,steps=18):
    if movie and trial=='wild':steps=42
    m.move(*points[0]);m.down()
    for q in points[1:]:m.move(*q,steps=steps)
    m.up()
 def xy(w,u,f):
    l,r,b,c=w['corners']
    return [((1-u)*l[i]+u*r[i])*(1-f)+((1-u)*c[i]+u*b[i])*f for i in [0,1]]
 def record(key):
    go(key)
 def endfilm(name):
    if movie:v.wait(850);av.stop(a,out/(name+'.webm'))
 try:
    if movie:
     av.start(a);v.start();v.wait(2600)
    else:v.start()
    if trial=='glass':
     record('pane')
     w=work()
     assert w['coverage']==0
     path=[xy(w,u,.48) for u in (.09,.91)]
     stroke(path);v.wait(220);partial=work()['coverage'];v.snap('first')
     assert .04<partial<.6,partial
     stroke(path[::-1]);v.wait(220)
     assert abs(work()['coverage']-partial)<.015
     print('Unique area',partial,flush=True)
     if not movie:
      v.key('Escape');reload();go('pane');assert abs(work()['coverage']-partial)<.015
     path=[]
     for n in range(6):
      for u in ([.07,.93] if n%2==0 else [.93,.07]):path.append(xy(w,u,.06+n*.176))
     stroke(path,38 if movie else 23)
     v.wait(680);v.snap('clean')
     v.wait(1430)
     assert work()['done'] and v.tele()['activity']['pane']==1
     m.click(624,362)
     v.waitfor('walk')
     assert v.tele()['activity']['pane']==1
     endfilm('glass')
     go('pane');assert not work()['coverage']
     a.keyboard.down('Space');a.wait_for_function('app.telemetry.work?.done');a.keyboard.up('Space')
     v.key('Space');v.waitfor('walk')
     assert v.tele()['activity']['pane']==2
    if trial=='wild':
     record('meadow')
     assert work()['plants']==0
     sample=[pt(q) for q in work()['samples']]
     stroke(sample[:3]);v.wait(410)
     before=work()['clusters']
     assert before>=5,work()
     v.snap('daisies')
     for index,(name,path) in enumerate([('poppy',[3,4]),('violet',[0,5,2])]):
      a.click('[data-seed="'+name+'"]')
      stroke([sample[i] for i in path]);v.wait(520);v.snap(name)
     size=work()['clusters'];assert size>before
     a.click('[data-seed="lift"]');stroke(sample[:2]);v.wait(280)
     assert work()['clusters']<size
     a.click('button.undo');v.wait(350)
     assert work()['clusters']==size
     old=work()
     m.move(*sample[1]);m.down(button='right');m.move(sample[1][0]+145,sample[1][1]-54,steps=30);m.up(button='right')
     m.wheel(0,-370);v.wait(750);v.snap('orbit')
     assert work()['clusters']==size and work()['range']!=old['range'] and work()['yaw']!=old['yaw']
     print('Painted',size,'clusters, lifted, undo and orbit',flush=True)
     endfilm('wild')
     v.key('Escape');v.wait(340);v.snap('walking');reload();assert v.tele()['meadowCount']==size
     go('meadow');assert work()['clusters']==size
     a.keyboard.press('Control+z');v.wait(320)
     assert work()['clusters']!=size
     v.key('Escape')
    if trial=='stone':
     record('Aroof')
     first=work();assert len(first['choices'])==3
     for j in range(3):
      w=work();q=w['choices'][0]
      x,y=pt(q['from']);u,t=pt(q['to'])
      m.move(x,y,steps=18)
      if not j:
       m.down();m.move(.5*(x+u),.5*(y+t),steps=16);m.wheel(0,-80);m.wheel(0,-80)
       v.wait(270);v.snap('turn')
      m.move(u+14,t-8,steps=36 if movie else 22);v.wait(240)
      v.snap('seated'+str(j+1))
      assert len(v.tele()['slates']['Aroof'])==j+1
     m.up();v.wait(270)
     endfilm('stone')
     v.key('Escape');reload();go('Aroof')
     assert len(v.tele()['slates']['Aroof'])==3
     v.key('b')
     assert work()['ready']
     v.key('Escape')
     print('Single physical press seated three stones and survived reload',flush=True)
    if trial=='fruit':
     record('pick2')
     w=work();assert w['mode']=='sweep' and w['total']==6
     stroke([(30,620),(185,580)])
     assert work()['picked']==0
     pts=[pt(c['from']) for c in w['choices']]
     pts.sort()
     if not movie:
      stroke(pts[:1]);v.wait(350)
      partial=work()['picked']
      assert 0<partial<6
      stroke(pts[:1]);assert work()['picked']==partial
      v.snap('partial')
     stroke(pts,steps=24 if movie else 9)
     v.wait(120);v.snap('inflight')
     v.waitfor('walk');v.wait(370)
     assert v.tele()['activity']['gather']==1 and v.tele()['pantry']['Rose hips']==1
     endfilm('fruit')
     print('Six berries gathered, one reward',flush=True)
    if trial=='roots':
     go('garden')
     v.use(work());a.wait_for_function('app.telemetry.work?.choices?.length===3')
     w=work();v.use({**w,**w['choices'][1]})
     a.wait_for_function('app.telemetry.work?.ready && app.telemetry.garden.count===1')
     v.operate('plant')
     if v.tele()['review']:v.key('Escape')
     v.go('garden',mode='growing');v.click('day:1');v.wait(1410)
     assert v.tele()['garden']['ripe']
     record('garden')
     for i in range(3):
      wait()
      x,y=pt(work()['choices'][[1,1,0][i]]['from'])
      if not i:
       stroke([(x,y),(x,y-28)],steps=9)
       assert v.tele()['garden']['picked']==0
      m.move(x,y);m.down();m.move(x+7,y-57,steps=16);v.snap('resist'+str(i))
      m.move(x+9,y-101,steps=6);m.up()
      if i==2 and not movie:
       v.key('Escape')
       assert v.tele()['pantry']['Golden carrots']==1
       reload();break
      v.wait(86);v.snap('free'+str(i));v.wait(490)
      if not i:
       assert v.tele()['garden']['pickedIds']==[1]
       if not movie:
        v.key('Escape');reload();go('garden')
        assert len(work()['choices'])==2 and v.tele()['garden']['pickedIds']==[1]
        v.snap('middle-saved')
      if i==1:assert v.tele()['garden']['pickedIds']==[1,2]
     v.waitfor('walk')
     endfilm('roots')
     assert v.tele()['pantry']['Golden carrots']==1
     print('Three tugs in chosen order and one harvest', flush=True)
    if trial=='exit':
     go('pick2')
     pts=sorted(pt(c['from']) for c in work()['choices'])
     stroke(pts,steps=3)
     assert v.tele()['pantry']['Rose hips']==1
     v.key('Escape')
     go('pane')
     w=work()
     stroke([xy(w,u,.068+n*.17) for n in range(6) for u in ([.07,.93] if n%2==0 else [.93,.07])],steps=4)
     assert work()['done']
     v.key('Escape');reload()
     assert v.tele()['activity']['pane']==1 and v.tele()['pantry']['Rose hips']==1
     print('Escape during both animations preserved rewards exactly once',flush=True)
    assert not v.errors and not v.tele()['errors'], v.errors
    print('PASS',trial,flush=True)
 finally:v.end()
