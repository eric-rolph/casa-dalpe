"""The yard by hand: fit the washstand, draw water, wet the bed, sweep the leaves, and find it all again."""
import math
from reach import Hands
SHOTS='capture-yard'
def at(h,x,y,z,wait=.35):h.look_at(x,y,z,wait=wait);h.page.mouse.move(640,360);h.wait(.18)
def tap(h,wait=.45):h.page.mouse.down();h.page.mouse.up();h.wait(wait)
def until(h,test,most=6):
 # Seven lanes share this machine: wait for the thing, not for a number of milliseconds.
 for i in range(int(most/.15)):
  if test():return True
  h.wait(.15)
 return False
# The middle of some things carries the dot that opens an older activity: take those by the side.
def grab(h,id,dx=0,dy=0):h.face(id);h.click(id,dx,dy);assert until(h,lambda:h.held==id),(id,h.report())
def vessel(h,id):return h.js('app.hands.elements.report().vessels')[id]
def near(a,b,d=.3):return math.dist(a,b)<d
def stand():
 with Hands(shots=SHOTS,state=dict(day=0)) as h:
  # The basin drops into its hole, the tap onto its pipe, and the wheel lets the water in.
  h.stand(-11.45,10.65);grab(h,'wash basin',-40,14);at(h,-11.43,.88,9.3);tap(h,.8);assert until(h,lambda:h.thing('wash basin')['peg']=='basin seat'),h.thing('wash basin')
  grab(h,'swan-neck tap');at(h,-11.43,.95,9.06);tap(h,.9);assert until(h,lambda:h.js('app.state.basinFitted')),h.report()
  h.face('washstand wheel');h.drag('washstand wheel',[(-70,0),(-60,10)],wait=.3)
  v=h.thing('washstand wheel')['value'];assert v>.4,v;assert until(h,lambda:vessel(h,'wash basin')>.3,12),vessel(h,'wash basin');h.shot('washstand')
  # Rap on the butt, take the lid off.
  h.stand(-9.55,7.95);h.face('rain butt');h.use();grab(h,'rain butt lid',60,6);h.shot('butt');h.stand(-8.4,8.6,wait=.3);at(h,-8.9,.05,8.2);tap(h,.9);assert until(h,lambda:h.held is None)
  # An empty pail over the trough: the key dips it, a click stands it on the iron bars.
  h.stand(-10.5,6.35);grab(h,'pail');at(h,-10.2,.53,5.0,.6);assert h.hover=='trough water',h.hover;h.use(.05);assert until(h,lambda:vessel(h,'pail')>.6),vessel(h,'pail');h.shot('dipped');h.wait(.9)
  tap(h,.6);assert until(h,lambda:h.held is None and abs(h.thing('pail')['at'][1]-.712)<.02),h.thing('pail')
  # Can under the spring, then onto the soil: it darkens there and only there.
  h.stand(-10.6,6.3);h.look_at(-10,1.2,4.7);h.drag('spring wheel',[(-150,30)],dx=20,dy=8);h.wait(.5);h.shot('spring')
  h.js("app.hands.elements.add(app.hands.get('watering can'),.8)");h.stand(-10.4,7.4);grab(h,'watering can');before=h.saved().get('garden soil')
  h.stand(-7.3,11.2);at(h,-7.3,.4,9.8);h.page.keyboard.down('e');h.wait(2.2);h.shot('watering');h.page.keyboard.up('e');h.wait(.4)
  soil=h.saved().get('garden soil');assert soil and max(soil[1][1:])>.2,(before,soil);assert vessel(h,'watering can')<.8
  h.page.keyboard.press('g');h.wait(.5)
  # Leaves go where the broom goes, and stay there.
  h.stand(-9.0,11.1);grab(h,'birch broom');h.stand(-9.4,8.3);at(h,-9.4,0,7.3);old=h.js('JSON.stringify(app.state.things.litter||0)')
  h.page.keyboard.down('e');h.wait(1.9)
  h.shot('sweeping');h.page.keyboard.up('e');h.wait(1.6);assert h.js('JSON.stringify(app.state.things.litter||0)')!=old,'nothing swept'
  # Let go upright, a broom takes a while to fall over. Where it lies then is what counts.
  h.page.keyboard.press('g');h.wait(.6);assert until(h,lambda:not h.thing('birch broom')['awake'],12),h.thing('birch broom')
  now=h.thing('birch broom')['at'];keep=h.thing('wash basin')['peg'];h.reload();h.wait(1);assert h.thing('wash basin')['peg']==keep and near(h.thing('birch broom')['at'],now,.12),(now,h.thing('birch broom'))
  assert not h.logs,h.logs;print('water and garden',h.frame_ms())
if __name__=='__main__':stand()
