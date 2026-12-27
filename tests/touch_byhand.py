"""One world, not two. Whatever can be worked by hand is offered to the hand
alone, E does nothing where there is nothing to do, and what stands on the
range is still standing there after every task that uses it.

    CASA_URL=http://127.0.0.1:51632 python tests/touch_byhand.py [part ...]
"""
import json,os,sys
from byhand import Day
FULL={h+k:8 for h in 'AB' for k in('roof','wall','beam','gutter','home')}
RANGE=['espresso cup','saucer','pot lid','stockpot','moka','moka top','trivet']
def day(**k):return dict(day=1,hour=1,visits=[1],build=FULL,**k)
def ask(h,n=3):
 """Press E a few times. Nothing may open and nobody may be carried off."""
 was=h.eye()
 for _ in range(n):h.page.keyboard.press('e');h.wait(.12)
 assert h.screen()=='walk',h.screen();now=h.eye();assert max(abs(a-b) for a,b in zip(now,was))<.03,(was,now)
def quiet(h):
 # The line about the keys goes by itself, perhaps between two looks at it.
 t=h.text();assert not t or 'Walk' in t,t
def centre(h):v=h.page.viewport_size;h.page.mouse.move(v['width']/2,v['height']/2);h.wait(.3)

def stoves():
 """The stove in the room is the one that answers."""
 with Day(shots='capture-byhand',state=day()) as h:
  for a,x,z in(('A',-5.0,1.75),('B',-16.7,-9.1)):
   other=['A','B'][a=='A'];keep=lambda k:h.js("app.hands.get('%s embers').keep()"%k);h.stand(x,z);at=h.middle(a+' embers');h.look_at(*at)
   h.page.mouse.move(640,700);h.wait(.3);quiet(h);ask(h)
   assert h.aim(a+' stove door');h.tap(1.4);assert h.thing(a+' stove door')['value']<-1.5,h.thing(a+' stove door')
   assert h.aim(a+' embers');mine,theirs=keep(a),keep(other);h.page.keyboard.press('e');h.wait(.7)
   assert keep(a)[3]>mine[3]+.04 and abs(keep(other)[3]-theirs[3])<.05,(mine,keep(a),theirs,keep(other));assert h.screen()=='walk';h.shot('stove '+a)
  assert not h.logs,h.logs;print('ok the stoves in the rooms')

def nothing():
 """Sky, grass and wall have no use for E, with or without a mug."""
 for home in(True,False):
  with Day(shots='capture-byhand',established=home,state=day() if home else dict(day=1,hour=1,farm=dict(clear=3,camp=3,cargo=3,heat=1,herbs=0,path=0,rounds=0,base=dict(A=0,B=0)))) as h:
   h.wait(9 if home else 1)
   for mug in(0,1) if home else(0,):
    if mug:h.stand(4.35,7.6,0,-.42);assert h.aim('green mug');h.tap();assert h.held=='green mug';h.js("app.hands.get('green mug').vessel.level=0;0")
    for x,z,at in((7,12,(8,14,-10)),(7,12,(8,.1,14.2)),(-1.2,5.6,(-2.9,2.2,3.0))):h.stand(x,z);h.look_at(*at);centre(h);ask(h,10)
    assert (h.held=='green mug')==bool(mug)
   h.page.keyboard.press('j');h.wait(.4);assert h.screen()=='journal';h.page.keyboard.press('Escape');h.wait(.4);assert h.screen()=='walk';assert not h.logs,h.logs
 print('ok E with nothing to do')

def wood():
 """Every round is a real one, and the rack counts what is laid on it."""
 with Day(shots='capture-byhand',state=day()) as h:
  h.split(1);h.lose();block=h.spot('kindling')
  for x,z in((2.75,24.35),(1.0,24.6)):h.stand(x,z);h.look_at(*block);centre(h);quiet(h);ask(h)
  h.split(2,3);h.lose();halves=['split half %d%s'%(n,k) for n in(1,2,3) for k in 'ab'];assert all(h.thing(k)['shown'] for k in halves);h.shot('halves')
  h.stack(*halves[:3]);h.wait(.5);assert h.js('app.state.wood')==3 and h.js('app.state.activity.kindling')==1,h.js('app.state.activity')
  assert not h.logs,h.logs;print('ok firewood')

def words():
 """No sentence while something is touched or held. What is left belongs to the mark beside the pointer."""
 sweep="""async([nx,ny])=>{const v=document.querySelector('#view'),out=[],raf=()=>new Promise(requestAnimationFrame);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=30+(innerWidth-60)*i/(nx-1),y=30+(innerHeight-60)*j/(ny-1);v.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse',pointerId:1,bubbles:true,isPrimary:true}))
  let n=0,last='';for(let k=0;k<14&&n<3;k++){await raf();const key=(app.hands.hover?.thing?.id||'')+'|'+document.querySelector('#bottom').innerText.trim();if(key===last)n++;else{n=0;last=key}}const [id,text]=last.split('|');if(text)out.push([id,text,Math.min(...app.game.spots.filter(s=>s.shown).map(s=>Math.hypot(s.u-x,s.v-y)))])}return out}"""
 with Day(shots='capture-byhand',state=day()) as h:
  h.wait(9);seen=0;places=((4.35,7.6,(4.6,.9,6.1)),(2.6,4.6,(2.7,.9,3.0)),(-.7,7.6,(-.79,.4,6.05)),(-8.6,10.9,(-9.4,.7,9.6)),(-10.4,6.4,(-10,1.0,4.7)),(-11.0,11.2,(-11.4,.7,9.5)),(-3.9,9.4,(-4.4,.9,8.0)),(8.15,6.5,(8.6,.9,4.0)),(-2.2,-.6,(-1.9,1.0,-1.9)),(-16.2,-8.6,(-17.9,.8,-10)))
  for x,z,at in places:
   h.stand(x,z);h.look_at(*at);r=h.page.evaluate(sweep,[11,7]);seen+=len(r)
   assert not [q for q in r if q[0]] and all(q[2]<75 for q in r),(x,z,r)
  assert seen;h.stand(4.35,7.6,0,-.42);assert h.aim('green mug');h.tap();assert h.held
  for x,z,at in places[:4]:h.stand(x,z);h.look_at(*at);r=h.page.evaluate(sweep,[7,5]);assert not r,r
  assert not h.logs,h.logs;print('ok the sentence at the bottom,',seen,'places had one')

def sill():
 """The box at the window is planted at the window, and only once."""
 for n in(5,6,7,8):
  with Day(shots='capture-byhand',state={**day(),'build':{**FULL,'Ahome':n,'Bhome':n}}) as h:
   h.wait(9)
   for a,x,z in(('A',-1.77,-.59),('B',-12.88,-7.56)):
    h.stand(x,z);h.js("(()=>{const w=app.walk;return 0})()");room=h.js("app.game.spots.find(o=>o.id==='%shome').room.toArray()"%a);h.look_at(*room);h.page.mouse.move(640,360);h.wait(.4)
    assert ('interior' in h.text())==(n<6),(n,a,h.text())
    if n in(6,7):
     p=h.spot(a+'home');h.stand(p[0]+.1,p[2]+1.5);h.look_at(*p);centre(h);assert ['Window boxes','The herb planter'][n-6] in h.text(),(n,a,h.text())
   assert not h.logs,h.logs
 print('ok window boxes')

def standing(times=int(os.environ.get('TIMES','3'))):
 """Seven things on the range, every task that lends it, from indoors and out."""
 with Day(shots='capture-byhand',state={**day(),'day':9,'visits':[9]}) as h:
  high=lambda:{k:round(h.thing(k)['at'][1],3) for k in RANGE};h.stand(2.6,4.6);h.wait(1.5);was=high();print(was,flush=True)
  def leave():
   h.wait(1.6);h.page.keyboard.press('Escape');h.wait(.7)
   if h.screen()!='walk':h.page.keyboard.press('Escape');h.wait(.5)
   now=high();assert all(abs(now[k]-was[k])<.01 for k in RANGE),(i,id,was,now)
  for i in range(times):
   for n,(x,z) in enumerate(((-5.0,1.75),(-16.2,-8.6),(2.6,5.2),(1.2,2.2))):
    # Coffee for a guest opens from wherever one stands. In a cabin the yard
    # is put away, and that is when the range used to give way.
    id=('coffee here','cook','melt','bread')[(i+n)%4] if n>1 else 'coffee here';h.stand(x,z,wait=.5)
    # Half of the time the pots have just been touched and are still awake.
    if (i+n)%2:h.js("(()=>{const P=app.hands.physics;for(const id of %s){const t=app.hands.get(id);if(t.body){t.body.wakeUp();P.awake.add(t)}}})()"%json.dumps(RANGE))
    if id=='coffee here':h.js("(()=>{const b=document.createElement('button');b.dataset.do='chat';document.body.append(b);b.click();b.remove()})()")
    else:h.page.keyboard.press('j');h.wait(.2);h.page.locator('[data-do="go:%s"]:visible'%id).first.click()
    h.page.wait_for_function("app.telemetry.screen!=='walk'",timeout=60000);leave()
  print(times,'rounds',high(),flush=True);h.reload();h.wait(1);now=high();assert all(abs(now[k]-was[k])<.01 for k in RANGE),(was,now);assert not h.logs,h.logs
 # What fell through the iron in an older save stands on it again. What was put beside it stays.
 down={'trivet':[2.6,.03,3.05,0,0,0,1],'moka':[2.7,.09,3.0,0,0,.7,.7],'espresso cup':[2.9,.09,3.0,0,0,.7,.7],'green mug':[2.0,.05,4.1,0,0,0,1]}
 with Day(shots='capture-byhand',state=day(things=down)) as h:
  h.stand(2.6,5.0);h.wait(1.5);now={k:h.thing(k)['at'] for k in down};assert all(now[k][1]>.85 for k in list(down)[:3]) and abs(now['green mug'][0]-2.0)<.05 and now['green mug'][1]<.2,now
 with Day(shots='capture-byhand',state=day(things={'trivet':[2.0,.03,4.0,0,0,0,1],'moka':[3.7,.03,3.9,0,0,0,1]})) as h:
  h.stand(2.8,5.6);h.wait(1.5);now={k:h.thing(k)['at'] for k in('trivet','moka')};assert now['trivet'][1]<.2 and now['moka'][1]<.2,now
 print('ok the pots stay on the range')

def others():
 """The cat, the spring, the range and the barrow give what their scenes gave."""
 with Day(shots='capture-byhand',state=day()) as h:
  h.pet();h.shot('micio');h.spring();h.stoke();h.gravel();h.shot('gravel');assert not h.logs,h.logs;print('ok cat, spring, range and barrow')

def called():
 """Whoever still has the barrow by its handles and picks something in the
 journal lets go and walks there, and the next walk is planned round it."""
 with Day(shots='capture-byhand',state=day()) as h:
  h.gravel();assert h.js('app.game.haul')<1
  for id,thing in(('pipe','spring wheel'),('fire','range mouth'),('pipe','spring wheel')):
   h.page.keyboard.press('j');h.wait(.4);h.page.locator('[data-do="go:%s"]:visible'%id).last.click();h.wait(.3)
   assert h.js('app.walk.data.route'),(id,h.eye(),h.text(),h.js("document.querySelector('#note').innerText"),h.middle('wheelbarrow'),h.report());h.arrive(thing);assert h.js('app.game.haul')==1,id
  # Left with its tray at the edge of the way, it is walked round and does not end the walk.
  h.js("app.hands.get('wheelbarrow').restore([1.54,4.68,-1.03])");h.stand(1.97,4.21);h.page.keyboard.press('j');h.wait(.4);h.page.locator('[data-do="go:pipe"]:visible').last.click();h.arrive('spring wheel')
  # Where the old cart stood there is nothing any more, so one can leave from there too.
  # The barrow itself is out of the way.
  h.js("app.hands.get('wheelbarrow').restore([-4,9.5,0])");h.stand(-.8,6.05);h.page.keyboard.press('j');h.wait(.4);h.page.locator('[data-do="go:pipe"]:visible').last.click();h.wait(.3);assert h.js('app.walk.data.route');h.arrive('spring wheel')
  at=h.middle('wheelbarrow');assert at[1]<1.2,at;h.shot('called');assert not h.logs,h.logs;print('ok called away from the barrow')

def snowed():
 """Whoever wakes up under a white canvas is led to what sheds it, and need not search."""
 with Day(shots='capture-byhand',state=dict(day(),day=7,hour=0,visits=[1,7])) as h:
  # A number of its own each time. The valley is only drawn anew when something has changed.
  for n,(x,z) in enumerate(((6,1.8),(7,8)),1):
   h.js('app.state.cleared=-%d;app.refresh()'%n);h.stand(x,z);assert h.until('app.telemetry.canvasCovered')
   h.page.keyboard.press('j');h.wait(.4);h.page.locator('[data-do="go:snow"]:visible').last.click();h.wait(.3);assert h.until('!app.walk.data.route',30);h.wait(.6);h.snow(far=None);h.shot('snow off %d'%x)
  h.reload();h.wait(1);assert h.js('app.state.cleared===app.state.day&&!app.telemetry.canvasCovered');assert not h.logs,h.logs;print('ok snow on the tent')

PARTS=[stoves,nothing,wood,words,sill,standing,others,called,snowed]
if __name__=='__main__':
 for f in PARTS:
  if len(sys.argv)<2 or f.__name__ in sys.argv[1:]:f()
