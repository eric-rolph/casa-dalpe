"""Grass that bends and wears, the bulb line and its switch, stock on the wall."""
from reach import Hands
with Hands(shots='capture-meadow') as h:
 js=h.js
 h.stand(-6,12.2,1.4,-.5,1.2)
 r=js('app.hands.sward.report()');assert len(r['shown'])==4 and all(r['shown']),r
 # The broad leaves are modelled gentians, planted apart from the blades.
 n=js("(()=>{let n=0;app.game.scene.traverse(o=>{if(o.name==='Gentian Canopy'&&o.visible)n+=o.count});return n})()");assert n>10,n
 # Walking presses the blades and starts to wear a line, which is kept.
 h.page.keyboard.down('w');h.wait(1.1);h.page.keyboard.up('w');h.shot('trodden')
 worn=js('Object.keys(app.state.trod).length');assert worn>2,worn
 js('app.state.day+=2;app.refresh()');h.wait(.3);assert js('Object.keys(app.state.trod).length')<worn
 # The switch by the corner of the house puts the bulbs out and on again.
 h.stand(-8.9,2.7);h.look_at(-7.4,1.34,1.2);h.shot('switch')
 s=h.thing('bulb switch');assert s['shown'] and s['front'],s
 h.look_at(*s['at']);h.point('bulb switch');h.use();h.wait(.9);assert js('app.state.bulbs') is False
 h.click('bulb switch');assert js('app.state.bulbs') is True
 # Slabs and battens rest quietly against the wall until someone wants one.
 lean=[t for k,t in h.all().items() if k.startswith(('spare slab','batten'))]
 assert len(lean)==8 and not any(t['awake'] for t in lean),lean
 h.stand(-21.2,-7.6);h.look_at(-19.3,1,-7.6,wait=1.2);h.shot('gable')
 assert not h.logs,h.logs
 print('ok',h.frame_ms())
