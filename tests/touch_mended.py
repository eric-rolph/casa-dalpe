"""Things that once went wrong and must not come back: what is left in a hand
overnight, a melted load, a rolled trunk, a fire lit on the first day.
Its two halves are called lived and first."""
import json,math,sys
from arrivalHands import Days,V
FULL={h+k:8 for h in 'AB' for k in ('roof','wall','beam','gutter','home')}
T=lambda i:"app.hands.get('%s')"%i
def same(a,b,d=.06):return math.dist(a,b)<d

def lived():
 with Days('capture-mended',established=True,state=dict(day=9,hour=1,build=FULL,visits=[9])) as h:
  js=h.js;W='app.hands.rooms.world'
  # Rain stops at a table top.
  h.stand(4.5,7.4,wait=1.2);roof=lambda x,z:js(W+'.exposed(new %s(%s,.05,%s))'%(V,x,z));assert not roof(4.5,6) and roof(3,8.5)
  # A match lit from a flame burns down like one that was struck.
  js("(t=>{app.hands.take(t);t.flame.set(true)})(%s)"%T('A matches'));h.wait(.4);assert 15<js(T('A matches')+'.burn')<17,js(T('A matches')+'.burn');h.lose()
  # What melts in a trug on the way leaves the rest where it is.
  js('app.hands.take(%s)'%T('willow trug'));h.wait(.3);n=js(T('willow trug')+'.riders.length');js('app.hands.remove(%s.riders[0].t.id)'%T('willow trug'));h.wait(.3);assert js(T('willow trug')+'.riders.length')==n-1 and not h.logs,(n,h.logs);h.lose()
  # The plate in your hand when you go to bed is back on the table with the next meal.
  cook='(()=>{const s=app.state;s.served=s.day;s.meals=(s.meals||0)+1;app.refresh()})()'
  js(cook);h.wait(.8);at=h.thing('meal')['at'];js('app.hands.take(%s)'%T('meal'));h.wait(.4);assert h.held=='meal'
  js('app.state.day++;app.refresh()');h.wait(.5);assert h.held is None and not js(T('meal')+'.held');js(cook);h.wait(.8);assert same(at,h.thing('meal')['at']),h.thing('meal')
  # A second dish on the same day is a full one.
  js('for(let i=0;i<9;i++)%s.act()'%T('meal'));assert not js(T('meal')+'.sign()');js(cook);h.wait(.5);assert js(T('meal')+'.sign()')
  # Put down while it pours, a pail stops pouring.
  h.stand(2,9,pitch=-.7);js("(t=>{t.vessel.level=.6;app.hands.take(t)})(%s)"%T('pail'));h.wait(.5);h.page.keyboard.down('e');h.wait(.3);assert js(T('pail')+'.pouring')
  h.page.keyboard.press('g');h.wait(.6);h.page.keyboard.up('e');h.wait(.2);assert not js(T('pail')+'.pouring') and h.held is None
  # The day's water does not call the pail back to the spring.
  at=h.thing('pail')['at']
  for d in ('s.day','-1'):js('(s=>{s.water=%s;app.refresh()})(app.state)'%d);h.wait(.3);assert same(at,h.thing('pail')['at'])
  # One finger drags, the other changes nothing.
  h.near('pail',1.3);p=h.point('pail');f=lambda n,x,y:"{pointerId:%d,pointerType:'touch',button:0,clientX:%f,clientY:%f,timeStamp:performance.now()}"%(n,p['u']+x,p['v']+y)
  js('app.hands.down(%s)'%f(11,0,0));js('app.hands.move(%s)'%f(11,20,-10));js('app.hands.move(%s)'%f(11,40,-30));h.wait(.2);assert js('app.hands.down(%s)'%f(12,-90,-60)) is False
  js('app.hands.up(%s)'%f(11,40,-30));h.wait(.8);assert js('app.hands.grip') is None and not js(T('pail')+'.held')
  # Handles let go by sleep, by a call from the journal, or by Escape.
  back=lambda:js("(r=>{const p=r.localToWorld(new %s(0,0,1.98));return [p.x,p.z]})(%s.root)"%(V,T('wheelbarrow')))
  at=h.thing('wheelbarrow')['at'];h.stand(*back(),wait=.3);js(T('wheelbarrow')+'.act()');h.wait(1);assert js('app.game.haul')<1;h.stand(6,1.8,wait=1.5);assert same(at,h.thing('wheelbarrow')['at'],.1) and js('app.game.haul')==1
  h.stand(*back(),wait=.3);js(T('wheelbarrow')+'.act()');h.wait(1);h.page.keyboard.press('Escape');h.wait(.8);assert js('app.game.haul')==1 and js("app.telemetry.mode??'walk'")=='walk',js('app.telemetry.mode')
  # A creel turned over is empty.
  js("(()=>{const H=app.hands,c=window.C=%s,m=H.rooms.homes.B.centre;app.walk.place(m.x,m.z,0,-.4);window.S=[0,1,2].map(()=>{const o=H.spawn(%s.root.clone(),{material:'wood',mass:.2,size:.1});o.root.position.copy(c.root.position).y+=.3;return o})})()"%(T('B creel 1'),T('split half 1a')));h.wait(1)
  js('S.forEach(o=>C.accept(o))');h.wait(1);assert js('S.every(o=>o.nest)');js('app.hands.take(C)');h.wait(.4);js('C.use()');h.wait(1.6);assert js('S.every(o=>!o.nest&&!o.aboard&&o.root.position.distanceTo(C.root.position)>.4)'),js('S.map(o=>o.root.position.distanceTo(C.root.position))');h.lose()
  # A top caught while it spins falls again when it is let go.
  h.stand(2.6,5.2,wait=.4);top=T('B spinning top');js('app.hands.take(%s)'%top);h.wait(.3);h.lose();h.wait(.8);js(top+'.act()');h.wait(.4);js('app.hands.take(%s)'%top);h.wait(.3);assert js(top+'.body.bodyType()')==0;y=h.thing('B spinning top')['at'][1];h.lose();h.wait(1);assert h.thing('B spinning top')['at'][1]<min(.2,y-.3)
  # A pressed flower falls out of the book, down to something.
  js("(g=>{g.found=false;delete app.state.things['A pressed gentian'];app.hands.sync();const m=app.hands.rooms.homes.A.centre;app.walk.place(m.x,m.z,0,-.4);app.hands.take(%s)})(%s)"%(T('A journal 3'),T('A pressed gentian')));h.wait(1)
  for _ in range(14):
   js('%s.use(app.hands.hover)'%T('A journal 3'));h.wait(.25)
   if js(T('A pressed gentian')+'.found'):break
  h.wait(1.6);assert h.thing('A pressed gentian')['at'][1]<h.thing('A journal 3')['at'][1]-.25,h.thing('A pressed gentian');h.lose()
  # Three pots planted, three pots again after the harvest.
  js("(()=>{%s.bare=true;delete app.state.patch})()"%T('seedling pot 2'));h.near('seedling pot 2',1.6);h.wait(.6);assert not js(T('seedling pot 2')+'.bare')
  # The loaf lies on the table once its board is ash.
  js("app.hands.vanish(app.hands.pegs.find(p=>p.on?.id==='loaf').seat.host)");h.stand(5,7.4,pitch=-.5,wait=1.5);l=h.thing('loaf');assert l.get('peg') is None and l['at'][1]<.95,l
  # A leaf turned back stays one leaf back.
  leaf=lambda:js("app.state.things['notebook leaf']?.[1]?.[0]")
  for w in ('','',' back'):js(T('notebook leaf'+w)+'.tap()');h.wait(2.2)
  n=leaf();h.reload();h.stand(5,7.4,pitch=-.5,wait=3);assert leaf()==n==1,(n,leaf())
  # With a mug in the hand no task is offered, and the key starts none.
  js("(t=>{t.vessel.level=0;app.hands.take(t)})(%s)"%T('green mug'));h.wait(.4)
  # Escape first stops the walk, then puts the mug down. The way is long enough to be still on it when the key comes.
  js("app.walk.route(app.game.spots.find(p=>p.id==='Bhome'),()=>{})");h.wait(.3)
  assert js('!!app.walk.data.route');h.page.keyboard.press('Escape');h.wait(.3);assert h.held=='green mug' and not js('!!app.walk.data.route')
  words=lambda:js("document.querySelector('#bottom').innerText.trim()")
  h.stand(-4.5,9.6,wait=.3);h.look_at(-4.5,.9,8.3);h.wait(.5);assert not words(),words();h.page.keyboard.press('e');h.wait(1.2);assert js('app.telemetry.screen')=='walk' and h.held=='green mug'
  # Put down, it is the bench's turn again. Its mark is what has to be pointed at.
  h.lose();h.wait(.6);at=js("(()=>{const o=app.game.spots.find(o=>o.id==='bench');return [o.u,o.v]})()");h.page.mouse.move(*at);h.wait(.5);assert js('app.telemetry.focus')=='bench' and words(),(at,words(),h.hover)
  h.page.keyboard.press('e');h.wait(1.2);assert js('app.telemetry.screen')=='bench';h.page.keyboard.press('Escape');h.wait(.6)
  # Wading through the brook is heard at every step. In winter it lies under snow.
  h.lose();js('app.state.day=17;app.refresh()');h.stand(-21.4,9.93,yaw=1.57);h.page.keyboard.down('w');h.wait(3);h.page.keyboard.up('w');assert js("app.telemetry.mix.counts['walk-water']||0")>0 and not js('app.telemetry.errors'),js('app.telemetry.mix.counts')
  h.lose();h.shot('yard');assert not h.logs,h.logs[:4];ms=h.frame_ms()
  print('ok',ms)

def first():
 with Days('capture-mended',state=dict(day=1,hour=1)) as h:
  js=h.js
  # Bark stays on the trunk it was on, wherever the trunk was rolled.
  on=lambda:js("['larch bark 0','larch bark 1'].map(i=>%s.root.worldToLocal(%s.root.position.clone()).toArray())"%(T('windthrown larch'),"app.hands.get(i)"))
  h.stage(clear=1);h.stand(4.4,9.6,wait=1);js("(t=>{t.v=1.6;app.hands.physics.movers.add(t);t.moving=true})(%s)"%T('windthrown larch'));h.wait(3);a=on();h.reload();h.stage(clear=1);h.stand(4.4,9.6,wait=2)
  assert h.thing('windthrown larch')['value']>.3 and all(same(p,q,.02) for p,q in zip(a,on())),(a,on());h.shot('bark')
  # Finds wait under their stone. A stone moved by a hand's breadth stays there.
  h.stage(clear=2);h.stand(5.6,6.2,wait=2.5);h.reload();h.stage(clear=2);h.stand(5.6,6.2,wait=2.5);assert not h.shown('old '),h.shown('old ')
  i=sorted(h.shown('fallen stone'))[3];h.near(i,1.2);h.wait(1.5);x,y,z=h.thing(i)['at'];js('app.hands.take(%s)'%T(i));h.wait(.3)
  js("(t=>{app.hands.release(t);t.root.position.set(%f,%f,%f);t.body.setTranslation(t.root.position,true)})(%s)"%(x+.3,y+.05,z,T(i)));h.wait(2);p=h.thing(i)['at'];h.reload();h.stage(clear=2);h.near(i,1.2);h.wait(3);assert same(p,h.thing(i)['at'],.05),(p,h.thing(i)['at'])
  # A beam that was lifted comes to rest. Only its own thud counts: snails and
  # apples fall somewhere in the valley all the time.
  h.stage(clear=3,camp=6,cargo=4,heat=3);b=sorted(h.shown('beam'))[0];h.near(b,1.8);js("window.THUD=0;(H=>{const f=H.knock;H.knock=(...a)=>{if(a[0]==='wood'&&a[1]==='turf'&&a[3]===2.2)THUD++;return f(...a)}})(app.hands)");js(T(b)+'.tap()');h.wait(3.5);n=js('THUD');h.wait(1);assert abs(h.thing(b)['value'])<.003 and js('THUD')==n>0 and not js(T(b)+'.moving'),(h.thing(b),n,js('THUD'),js(T(b)+'.moving'))
  # The fire lit on the very first day opens again.
  h.stage(clear=3,camp=2,heat=1);js("(()=>{const k='casa-dalpe.arrival.1',o=JSON.parse(JSON.stringify(app.state));o.fire=o.day;o.things={};localStorage.setItem(k,JSON.stringify(o));Storage.prototype.setItem=()=>{}})()")
  h.page.reload();h.begin();h.wait(1);assert js('app.state.fire===app.state.day');h.near('camp fire',1.8);h.wait(.5);h.shot('fire');assert not h.logs,h.logs[:4]

for n in sys.argv[1:]or('lived','first'):globals()[n]()
