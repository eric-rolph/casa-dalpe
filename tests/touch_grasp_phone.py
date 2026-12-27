"""The hand on a phone: tap to take, tap to put, a thumb's reach to use, throw and put down."""
from reach import Hands
with Hands(touch=True,size=(390,844),shots='capture-grasp') as h:
 tap=h.page.touchscreen.tap;js=h.js
 c=h.page.context.new_cdp_session(h.page);finger=lambda kind,*p:c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=p[0],y=p[1])] if p else []))
 mid=lambda q:js("(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width]})('%s')"%q)
 h.stand(4.35,7.6,0,-.42);h.wait(.6);t=h.thing('green mug');assert js("document.querySelector('#handkeys').hidden")
 tap(t['u'],t['v']);h.wait(1);assert h.held=='green mug',h.report();h.shot('phone-mug')
 far,down,use=mid('#handkeys button:nth-child(1)'),mid('#handkeys button:nth-child(2)'),mid('#touch button')
 for b in(far,down,use):assert b[2]>=48 and 0<b[0]<390 and 0<b[1]<844,b
 tap(200,420);h.wait(1.3);assert h.held is None and h.thing('green mug')['at'][1]>.92,h.thing('green mug')
 t=h.thing('green mug');tap(t['u'],t['v']);h.wait(1);assert h.held;tap(*down[:2]);h.wait(1.2);assert h.held is None
 h.look_at(*h.thing('table lantern')['at']);t=h.thing('table lantern');tap(t['u'],t['v']);h.wait(1);assert h.held=='table lantern';h.shot('phone-lantern')
 tap(*use[:2]);h.wait(.4);assert h.thing('table lantern')['lit'] is False and not js("!!document.querySelector('.sheet')")
 tap(*use[:2]);h.wait(.4);assert h.thing('table lantern')['lit'] is True
 h.stand(1.2,12.5,2.6,-.12);finger('touchStart',*far[:2]);h.wait(.9);h.shot('phone-throw');finger('touchEnd');h.wait(.4);assert h.held is None
 h.wait(1.2);d=js("(()=>{const p=app.hands.get('table lantern').root.position,w=app.walk.data;return Math.hypot(p.x-w.x,p.z-w.z)})()");assert d>2,d
 # A finger drags the thing itself.
 h.stand(4.35,7.6,0,-.42);h.wait(.3);t=h.thing('green mug');was=t['at'];finger('touchStart',t['u'],t['v'])
 for i in range(16):finger('touchMove',t['u']+i*5,t['v']-i*3);h.wait(.03)
 assert h.report()['grip']=='green mug',(t,h.thing('green mug'),h.report());h.shot('phone-drag');finger('touchEnd');h.wait(.8);now=h.thing('green mug')['at'];assert now[0]-was[0]>.08,(was,now)
 assert not h.logs,h.logs
 print('ok',h.frame_ms(80))
