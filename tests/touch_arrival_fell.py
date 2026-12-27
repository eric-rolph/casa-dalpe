"""First days, part four: where the larch was sawn. The leftover rounds stand,
topple and trundle down to the camp, the chips are gathered by the handful, and
the sheet over the crates can be seen from up the trail."""
import math
from arrivalHands import Days
with Days('capture-arrival') as h:
 js=h.js;at=lambda i:h.thing(i)['at'];sheet=lambda:js("(t=>[t.root.visible,!!t.rough])(app.hands.get('storm sheet'))")
 # The lowest the cloth hangs above the middle of both crates.
 covers=lambda:js("(t=>{const p=t.root.children[0].geometry.attributes.position,m=[9,9];for(let i=0;i<p.count;i++)[[.761,9],[1.679,8.77]].forEach(([x,z],k)=>{if(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.16)m[k]=Math.min(m[k],p.getY(i))});return Math.max(...m)>8?0:Math.min(...m)})(app.hands.get('storm sheet'))")
 # Shake the brambles long enough and somebody in there objects.
 h.wait(1)
 heard=lambda n:any(e[0]==n for e in js('app.telemetry.audio'))
 for _ in range(12):
  h.near('bramble 2',1.4);h.pull(130,30,12);h.drop(.4)
  if heard('wren'):break
 assert heard('wren'),js('app.telemetry.audio')[-12:]
 h.stage(clear=3,camp=3);assert not h.shown('felled round','larch chips')
 h.work('fell','felling');assert h.shown('felled round','larch chips')=={'felled round 0','felled round 1','larch chips'},js('app.state.farm')
 h.stand(2.4,17.6,wait=.3);h.look_at(1.1,.4,8.9);assert sheet()[0] and covers()>.5,(sheet(),covers());h.shot('from the trail')
 # One round stands. A push tips it over, a push downhill sends it off.
 h.stand(1.1,18,wait=.2);assert h.aim(at('felled round 1'))=='felled round 1';h.shot('rounds');h.use();h.wait(1.4)
 lies=lambda i:abs(js("(q=>1-2*(q.x*q.x+q.z*q.z))(app.hands.get('%s').root.quaternion)"%i));assert lies('felled round 1')<.5,lies('felled round 1')
 h.lift('felled round 0');h.stand(1.2,17.2,wait=.2);h.aim((1,4.1,15.6));h.click(wait=.5);a=at('felled round 0');h.wait(4.5);b=at('felled round 0');h.look_at(*b);h.shot('down the hill')
 assert h.held is None and math.hypot(a[0]-b[0],a[2]-b[2])>2 and b[1]<a[1]-1,(a,b)
 assert heard('trundle'),js('app.telemetry.audio')[-12:]
 h.wait(2);b=at('felled round 0');assert b[1]>-.2,b
 # A handful of chips, let run through the fingers, and one for the fire.
 # Two lengths of the larch still lie there, the chips are behind them.
 h.stand(3.3,19.4,wait=.2);assert h.aim((2.4,4.5,19.45))=='larch chips';h.use();h.wait(.3);assert h.held.startswith('brief');h.shot('handful');h.use();h.wait(.3);assert h.held is None
 h.use();h.wait(.3);assert h.held.startswith('brief')
 # The bundle is split. What was left uphill goes with it, what rolled off stays.
 h.lose();h.stage(clear=3,camp=3,rounds=0);assert h.shown('felled round','larch chips')=={'felled round 0'},h.shown('felled')
 h.stage(clear=3,camp=3,cargo=2,heat=1);assert not h.logs,h.logs
 print('ok',h.frame_ms())
