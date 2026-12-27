"""Keyboard only, losing focus, stroking, and the empty meadow of a first arrival."""
from pathlib import Path
from reach import Hands
SHAPES=(Path(__file__).parent/'shapes.js').read_text(encoding='utf8')
with Hands(shots='capture-grasp') as h:
 js=h.js;js(SHAPES);h.page.wait_for_function('!!app.hands.limbs')
 def key(k,s=.05,rest=.2):h.page.keyboard.down(k);h.wait(s);h.page.keyboard.up(k);h.wait(rest)
 # The mouse is never touched: turn the head to the mug, pick it up, put it back.
 h.stand(4.35,7.6,.2,-.3)
 # A slow frame turns the head too far, so the way back is measured in angles, also when the mug is behind.
 for _ in range(150):
  t=h.thing('green mug');dx,dy=t['u']-640,t['v']-360
  if t['front'] and abs(dx)<16 and abs(dy)<16:break
  side,up=js("(([x,y,z])=>{const d=app.walk.data,e=app.game.camera.position,a=Math.atan2(d.x-x,d.z-z)-d.yaw;return [Math.atan2(Math.sin(a),Math.cos(a)),Math.atan2(y-e.y,Math.hypot(x-d.x,z-d.z))-d.pitch]})(%s)"%t['at'])
  key(('ArrowLeft' if side>0 else 'ArrowRight') if abs(side)>=abs(up) else ('ArrowUp' if up>0 else 'ArrowDown'),max(.01,max(abs(side),abs(up))/2.2))
 key('g',rest=.9);assert h.held=='green mug',(dx,dy,h.report())
 # Leaving the window with the arm drawn back throws nothing.
 h.page.keyboard.down('g');h.wait(.8);js("dispatchEvent(new Event('blur'));0");h.wait(.2);h.page.keyboard.up('g');h.wait(.4);assert h.held=='green mug'
 # A press stays short even when the game stops for a moment inside it.
 h.stand(4.35,7.6,.2,-.42);h.wait(.4);js("addEventListener('keydown',()=>setTimeout(()=>{const t=performance.now();while(performance.now()-t<600);},0),{once:true});0")
 # The key goes up by the clock on the wall: the game's own time stands still meanwhile.
 h.page.keyboard.down('g');h.page.wait_for_timeout(50);h.page.keyboard.up('g');h.wait(1.8);at=h.thing('green mug')['at'];assert h.held is None and at[1]>.85,at
 # A palm follows the pointer over anything with rub.
 js("(()=>{const H=app.hands,l=serve('loaf'),r=l.root.clone();H.remove(l.id);window.strokes=0;r.quaternion.set(0,0,0,1);r.scale.set(1.5,1.9,1.5);r.position.set(4.6,.884,6.05);r.visible=true;app.game.scene.add(r);r.updateMatrixWorld(true);H.press('sleeper',r,{rub:()=>strokes++});return 0})()")
 h.stand(4.6,7.2,0,-.45);t=h.thing('sleeper');u,v=t['u']+40,t['v']-14;h.page.mouse.move(u,v);h.wait(.3);h.page.mouse.down();h.wait(.1)
 for i in range(12):h.page.mouse.move(u-5*i,v);h.wait(.04)
 r=js("app.hands.limbs.report()");assert js("strokes")>5 and r['right']['key'].startswith('touch'),r;h.shot('stroke');h.page.mouse.up();h.wait(.6)
 assert not h.logs,h.logs
with Hands(established=False,shots='capture-grasp') as h:
 js=h.js;js(SHAPES);h.page.wait_for_function('!!app.hands.limbs');h.wait(1)
 # The spring is not there yet. The rest of the valley is.
 assert js("app.game.scene.visible&&app.game.renderer.info.render.calls>40"),js("app.game.renderer.info.render.calls")
 shown={k for k,t in h.all().items() if t['shown']};assert not shown&{'crate lantern','table lantern','tent lantern','green mug','pail','espresso cup'},shown
 js("(()=>{app.hands.take(serve('bottle'));return 0})()");h.wait(1);r=js("app.hands.limbs.report()");assert r['kind']=='wrap' and r['right'],r;h.shot('arrival')
 assert not h.logs,h.logs
print('ok')
