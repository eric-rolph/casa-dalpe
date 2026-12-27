"""The camp range, its fire and its pots, by hand. Screenshots in capture-camp."""
from reach import Hands
from playwright.sync_api import Page
# Seven of these may be running at once, so be patient while the page loads.
_wait=Page.wait_for_function;Page.wait_for_function=lambda p,e,**k:_wait(p,e,**{**k,'timeout':150000})
_goto=Page.goto;Page.goto=lambda p,u,**k:_goto(p,u,**{**k,'timeout':120000})
BAD=[]
def ok(name,good,*more):
 print('ok ' if good else 'BAD',name,*more,flush=True)
 if not good:BAD.append(name)
def until(h,test,s=8):
 for _ in range(int(s/.1)):
  if h.js(test):return True
  h.wait(.1)
 return False
def free(h):h.js("app.hands.held&&app.hands.release(app.hands.held)");h.wait(.25)
def lift(h,id,want=None):
 want=want or id;h.face(id);h.wait(.3);h.point(id);on=h.hover;h.click(id);got=until(h,'app.hands.held?.id==='+repr(want),3)
 if not got:h.shot('missed')
 ok('lifted '+want,got,on,h.held);h.wait(.3)
C='app.hands.camp'
def centre(h,s=.35):v=h.page.viewport_size;h.page.mouse.move(v['width']/2,v['height']/2);h.wait(s)

def fire(h):
 h.stand(2.1,4.35);was=h.js(C+'.range.state.fuel');lift(h,'split 11');h.wait(.4);h.shot('split')
 h.stand(2.72,4.35);h.look_at(2.72,.6,3.36);centre(h);ok('the door takes a split',h.report()['hover'] in('range door','range mouth'),h.report()['hover'])
 h.use(wait=1.5);ok('split fed to the fire',h.held is None and h.js(C+'.range.state.fuel')>was+.3 and h.thing('split 11')['shown'] is False,h.js(C+'.range.state.fuel'))
 ok('door swung open',h.js(C+'.range.open()'));h.shot('range open')
 a=h.js(C+'.range.state.power');h.stand(2.2,3.95);h.face('range damper');h.wait(.4);h.click('range damper',wait=1.2);v=h.thing('range damper')['value'];ok('damper turns',v>.5,v)
 h.stand(2.72,4.35);h.face('range door');h.js(C+'.range.door.goal=0,'+C+'.range.door.moving=true,app.hands.physics.movers.add('+C+'.range.door)');h.wait(1.2)
def pots(h):
 h.stand(3.0,4.0);lift(h,'pot lid');h.wait(.3);h.shot('lid');ok('lid off',h.js(C+'.range.lidSeat.on')is None)
 h.look_at(3.022,1.05,2.915);centre(h);h.use(wait=.8);ok('lid back on',h.thing('pot lid')['peg']=='seat pot lid',h.thing('pot lid')['peg'])
 # Water in the boiler and a hot plate make coffee.
 h.js("(()=>{const r="+C+".range;r.moka.restore([0,'water',.8]);r.upper.vessel.level=.02;app.hands.elements.add(r.upper,0,'coffee');r.moka.warm=.9;r.state.fuel=1.2;r.damper.goal=0;r.damper.moving=true;app.hands.physics.movers.add(r.damper)})()")
 h.stand(2.5,4.0);h.look_at(2.6,1.05,3.1);ok('moka comes over',until(h,C+'.range.upper.vessel.level>.35',40),h.js(C+'.range.upper.vessel.level'));h.shot('moka')
 lift(h,'moka top','moka')
 h.face('espresso cup');h.point('espresso cup',dy=-6);h.page.keyboard.down('e');until(h,C+'.range.cup.vessel.level>.6',7);h.page.keyboard.up('e');h.wait(.5)
 full=h.js(C+'.range.cup.vessel.level');ok('cup poured full',full>.35,full);h.shot('poured')
 h.look_at(2.649,.93,3.092);centre(h);h.click(wait=1.1);free(h)
 lift(h,'espresso cup');h.wait(.4);h.shot('cup in hand');h.page.keyboard.press('e');h.wait(1.9);ok('a sip',h.js(C+'.range.cup.vessel.level')<full-.15,h.js(C+'.range.cup.vessel.level'))
 h.stand(4.1,7.55);h.look_at(4.62,.89,6.3);centre(h);h.click(wait=1);ok('cup stands on the table',h.held is None and .85<h.thing('espresso cup')['at'][1]<1.02,h.thing('espresso cup')['at']);h.look_at(4.62,.93,6.3);h.shot('cup on the table')
 ok('it left a ring',until(h,C+'.ground.wetRings.length>0',4))
def run(parts,name,state):
 import sys
 pick=sys.argv[1:]
 with Hands(shots='capture-camp',state=state) as h:
  for f in parts:
   if not pick or f.__name__ in pick:f(h)
  ok('nothing in the log',not h.logs,h.logs)
 assert not BAD,BAD
 print(name,'pass')

if __name__=='__main__':run([fire,pots],'camp range',dict(day=4,hour=1,loaves=1,weather='Amber light'))
