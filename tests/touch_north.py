"""Nothing is taken through a visitor, what does not fit draws back, and the north side of the cabins."""
import json,math,sys
from reach import Hands
from touch_rooms import Rooms
OWN=('north ','eave ','found ','wash towel','wash sheet','wash shirt','wash socks','pin basket','clothes pin','split larch ','old slate','old board','salt block','fern ','bench cone','spoon blank','whittling')
HOVER="app.hands.hover?.thing?.id||null"
def cat(h):return h.js("(()=>{const C=app.game.scene.userData.micio.C;return [C.mode,C.perch]})()")
def visitor():
 """A visitor sits between the player and the table."""
 with Rooms(state=dict(day=1,visits=[],hour=1)) as h:
  assert h.js('app.game.props.visitorAtTable')==0
  behind=[t for t in('loaf','bread knife','orange bowl','bread board','carved spoon') if h.thing(t)['shown']];assert len(behind)==5,behind
  start={t:h.thing(t)['at'] for t in behind}
  h.stand(4.6,8.0);h.look_at(5.87,.95,6.08)
  for t in behind:h.point(t);assert h.hover in('caller',None),(t,h.hover);h.click(wait=.5);assert not h.held,(t,h.held)
  # The whole of her back and arms, not only the middle of the things behind her.
  seen={}
  for v in range(270,620,25):
   for u in range(540,800,25):h.page.mouse.move(u,v);h.page.wait_for_timeout(20);k=h.js(HOVER);seen[k]=seen.get(k,0)+1
  assert not set(seen)&set(behind),seen;assert seen.get('caller',0)>90,seen
  h.shot('visitor')
  # What is held out to her she takes, and it stands on the table in front of her, not behind her back.
  h.js("void app.hands.take(app.hands.get('green mug'))");h.wait(1);h.page.mouse.move(690,470);h.wait(.3);assert h.hover=='caller';h.click(wait=1.2);m=h.thing('green mug')['at'];assert not h.held and math.dist(m,(5.36,.92,6.42))<.3,m
  for t in behind:assert math.dist(start[t],h.thing(t)['at'])<.02,(t,start[t],h.thing(t))
  # From the other side of the table everything is taken as always.
  for t,(x,z) in {'loaf':(5.5,4.9),'bread knife':(5.5,4.9),'carved spoon':(5.5,4.9),'bread board':(6.7,4.9),'orange bowl':(4.7,4.9)}.items():
   h.stand(x,z,wait=.2);h.face(t);h.grab(t);h.js("app.hands.release(app.hands.held)");h.wait(.6)
  assert not h.logs,h.logs;print('visitor ok')
def knock():
 """Over a drawer that is full or too small, a thing finds a free place or knocks and comes back."""
 with Rooms(state=dict(visits=[9])) as h:
  h.at('A',1.2,-.58,'A desk drawer 1');h.swing('A desk drawer 1',.4);h.js("void app.hands.take(app.hands.get('green mug'))");h.wait(1)
  d=h.thing('A desk drawer 1');h.page.mouse.move(d['u'],d['v']-10);h.wait(.2);h.click(wait=.9);assert not h.held
  for id in('A desk lantern','stockpot','pail'):
   for du,dv in((-90,-60),(-30,-70),(0,-20),(60,-20)):
    if h.held!=id:h.js("(()=>{const H=app.hands;if(H.held)H.release(H.held);void H.take(H.get(%r))})()"%id);h.wait(1)
    h.page.mouse.move(d['u']+du,d['v']+dv);h.wait(.35);ghost=h.js('app.hands.preview&&app.hands.preview.point.toArray()')
    p=h.js("app.hands.get(%r).root.position.toArray()"%id);h.watch("(()=>{const p=app.hands.get(%r).root.position;return Math.hypot(p.x-(%s),p.y-(%s),p.z-(%s))})()"%(id,*p));h.click(wait=1.1)
    at=h.thing(id)['at']
    if ghost:assert h.held is None and math.hypot(at[0]-ghost[0],at[2]-ghost[2])<.08 and 0<at[1]-ghost[1]<.4,('not where the ghost was',id,ghost,at)
    # At eight pictures a second the farthest point of the knock falls between two of them.
    else:assert h.held==id and h.js('PEAK')>.05,('no knock',id,h.held,h.js('PEAK'))
   h.shot('drawer-'+id.split()[-1])
  assert not h.logs,h.logs;print('knock ok')
def north():
 with Rooms(state=dict(day=2,visits=[2],hour=1,weather='Clear skies')) as h:
  t=h.all();strip=[i for i in t if t[i]['shown']and -20<=t[i]['at'][0]<=9 and t[i]['at'][2]<-4.5 and not i.startswith('B ')and ' B ' not in i];assert len(strip)>=40,(len(strip),strip)
  own=[i for i in t if i.startswith(OWN)and t[i]['shown']];assert len(own)>=75,(len(own),own)
  # The way round the back is open, and there is always something near.
  line=[(2.8,-6),(1.7,-6.45),(.2,-6.95),(-1.7,-7),(-3.5,-6.2),(-5.1,-4.75),(-6.6,-3.35),(-8.1,-1.75),(-9.5,-.1),(-10.27,1.68)];far=0
  for (a,b),(c,e) in zip(line,line[1:]):
   n=int(math.dist((a,b),(c,e))/.2)
   for k in range(n):
    x,z=a+(c-a)*k/n,b+(e-b)*k/n;assert not h.js(f'app.game.blocked({x},{z})'),('blocked',x,z)
    far=max(far,min(math.dist((t[i]['at'][0],t[i]['at'][2]),(x,z)) for i in own))
  assert far<3,far
  h.stand(1.6,-9.0);h.look_at(3,.45,-7.2,wait=.8);h.shot('north-bench')
  # Tea that keeps warm on the bench, and the cat, who gives up the cushion when it is wanted.
  h.stand(2.7,-8.5);h.face('north cup');h.pick('north cup');full=h.get('north cup','t.vessel.level');h.use(hold=1.2,wait=.8);assert h.get('north cup','t.vessel.level')<full,'nothing was drunk';h.aside()
  for _ in range(40):
   if cat(h)[1]=='bench':break
   h.stand(-1.5,4,wait=1)
  assert cat(h)[1]=='bench',cat(h);h.stand(2.4,-8.5);h.look_at(3,.5,-7.2,wait=.8);h.shot('north-cat')
  h.js("void app.hands.get('north cushion').tap?.()");h.wait(3);assert h.held=='north cushion',(cat(h),h.held);h.aside()
  # Off the line and back on it.
  h.stand(-4.4,-9.0);h.face('wash shirt',wait=.8);h.pick('wash shirt');h.shot('north-wash');h.use(wait=.5)
  h.js("app.hands.release(app.hands.held)");h.wait(1);assert h.thing('wash shirt')['at'][1]<1.2,h.thing('wash shirt')
  # A stone, a slate, a board and a split log can all be lifted, and rest where they are put.
  for id,x,z in(('eave stone 5',-5.4,-5.0),('old slate 8',-4.1,-5.1),('old board 1',-4.6,-4.7),('split larch 17',-9.9,-4.7),('salt block',-7.0,-8.8)):
   h.stand(x,z,wait=.2);h.face(id);h.aim(id);h.tap();got=h.held;assert got,(id,h.report());print(id,'->',got);h.aside();h.wait(.5);assert h.thing(got)['at'][1]>-.05,h.thing(got)
  before=h.thing('north cup')['at'];h.reload();assert math.dist(before,h.thing('north cup')['at'])<.05
  assert not h.logs,h.logs;print('north ok',h.frame_ms())
def arrival():
 """In the first arrival it comes bit by bit."""
 with Hands(shots='capture-rooms',established=False) as h:
  shown=lambda:{i for i,t in h.all().items() if t['shown']and i.startswith(OWN)and i!='split larch rack'}
  def farm(**f):h.js('app.hands.sync&&(f=>{Object.assign(app.state.farm,f);app.refresh();app.hands.sync()})(%s)'%json.dumps(f));h.wait(.6);return shown()
  assert not shown(),shown()
  assert farm(clear=3,camp=3,cargo=3)=={'north bench'},shown()
  a=farm(heat=1);assert {'north cup','north cushion','wash shirt','pin basket'}<=a and not {'eave stone 1','salt block','split larch 1'}&a,a
  b=farm(base=dict(A=8,B=0));assert {'eave stone 1','old slate 1','salt block'}<=b and 'split larch 1' not in b,b
  assert 'split larch 1' in farm(base=dict(A=8,B=8))
  assert not h.logs,h.logs;print('arrival ok')
if __name__=='__main__':
 for n in sys.argv[1:]or('visitor','knock','north','arrival'):globals()[n]()
