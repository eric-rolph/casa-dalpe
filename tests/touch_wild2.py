"""The same hill in summer, in rain and among the fallen leaves."""
import math
from trail import Trail
with Trail(shots='capture-wild',state=dict(day=25,hour=1,handy=1,weather='Clear skies')) as h:
 T=h.T
 # Five flowers make a posy, and a butterfly finds it if the hand is still.
 h.gather(h.stems('o.slot>5',-6,10,12,40),'flower',5);assert h.js('app.hands.held.posy.length')==5
 h.until("app.game.insects.report().some(b=>b.held)",25,'butterfly');h.shot('posy');h.drop()
 # A dandelion clock.
 h.take('dandelion 1',.8);h.use();h.wait(.3);h.shot('dandelion');h.use();assert T('dandelion 1','t.left')<30;h.drop()
 # Rain: snails are out, the web is hung with drops until it is touched, and torn for the day after that.
 h.weather(1,'Light rain');assert h.thing('snail 1')['shown'];h.take('snail 1',.8);h.shot('snail');h.click(wait=.8)
 h.go('web 2',.95);h.shot('web');assert T('web 2','t.root.children[1].visible');h.click(wait=.5);assert not T('web 2','t.root.children[1].visible')
 for _ in range(5):h.click(wait=.2)
 h.until("app.hands.get('web 2').root.children[0].visible===false",3)
 # Autumn leaves by the armful.
 h.weather(2,'Clear skies')
 p=h.js("(()=>{const w=app.hands.wild,g=w.pasture.children.find(m=>m.name==='Beech leaf windrows').geometry.attributes.position,out=[];for(let x=-28;x<8;x+=.3)for(let z=5;z<33;z+=.3){if(w.pathAt(x,z)>1.6||app.game.blocked(x,z,.3))continue;const n=w.litterAt(x,z,.17);if(n<7)continue;let y=0;w.around(w.litter,x,z,.17,o=>{y=g.getY(o.i+6)});out.push([x,y,z,n])}return out.sort((a,b)=>b[3]-a[3]).slice(0,12)})()")
 h.gather(p,'leaves');assert h.held;h.shot('leaves');h.look_at(*[a+b for a,b in zip(h.js('app.game.camera.position.toArray()'),(1,.1,1))]);h.throw(640,300,.6,.35);h.shot('leaves thrown');assert not h.held
 assert not h.logs,h.logs
print('ok')
