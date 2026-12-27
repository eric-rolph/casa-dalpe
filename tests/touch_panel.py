"""Take the solar crank to both stops. Check its pointer, pin and saved pitch."""
import math
from byhand import Day,V

full={h+k:8 for h in 'AB' for k in ('roof','wall','beam','gutter','home')}
with Day(shots='capture-panel',state=dict(day=9,hour=1,visits=[9],build=full)) as h:
 def pitch():return h.js('app.game.props.panel.rotation.x')
 def needle():return h.js("app.game.props.panel.getObjectByName('Pointer').rotation.z")
 def pin_contact():
  separation=h.js("(()=>{const t=app.hands.get('panel pin');return t.root.getWorldPosition(new %s).distanceTo(t.body.translation())})()"%V)
  assert separation<.001,separation
 def stroke(direction,n=76):
  # Look toward the face of the crank and turn around its spindle.
  h.stand(10.35,5.1);h.look_at(9.72,.97,4)
  assert h.aim('panel crank',step=10,n=18),h.report()
  u,v=h.js("(()=>{const p=app.game.props.crank.getWorldPosition(new %s).project(app.game.camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]})()"%V)
  m=h.page.mouse;r=max(40,math.hypot(m.x-u,m.y-v));a=math.atan2(m.y-v,m.x-u)
  m.down()
  for i in range(1,n+1):
   angle=a+direction*i*.25
   m.move(u+r*math.cos(angle),v+r*math.sin(angle));h.wait(.012)
  m.up();t=pitch();h.wait(.8)
  assert abs(pitch()-t)<.005,(pitch(),t)
  return pitch()
 assert abs(stroke(1)+.3)<.01,pitch()
 assert needle()>0
 h.shot('upper stop')
 assert abs(stroke(-1)+1.12)<.01,pitch()
 assert needle()<0
 h.shot('lower stop')
 h.sun()
 aligned=pitch()
 assert abs(needle())<.26 and h.js('app.telemetry.solar.charged')
 pin_contact()
 h.shot('in the green')
 assert abs(stroke(-1,12)-aligned)<.001,pitch()
 h.reload()
 assert abs(pitch()-aligned)<.001,(pitch(),aligned)
 assert h.js("app.hands.get('panel pin').keep()[0] && app.telemetry.solar.charged")
 h.reach('panel pin');assert h.js('app.hands.claims()')=='unlock'
 h.page.keyboard.press('e');h.wait(.4)
 assert not h.js("app.hands.get('panel pin').keep()[0]")
 pin_contact()
 h.reach('panel crank');assert h.js('app.hands.claims()')=='turn'
 h.page.keyboard.press('e');h.wait(1.4)
 assert .05<abs(pitch()-aligned)<.09,(pitch(),aligned)
 h.shot('one tap')
 assert not h.logs,h.logs[:4]
 print('Both stops, green band, pin, reload and single turn passed',aligned)
