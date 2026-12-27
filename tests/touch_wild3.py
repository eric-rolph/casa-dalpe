"""Frost and snow, the first evening, and a hill that lies still when nobody touches it."""
import math
from trail import Trail
with Trail(shots='capture-wild',state=dict(day=9,hour=1,handy=1,weather='Fresh snow')) as h:
 T=h.T
 # Snow: a ball is packed and thrown, an icicle snaps, a bough lets go of its load.
 h.until("app.hands.wild.world.sky().snow>.38",6)
 h.take('icicle 3',.9,-.04);h.use();assert T('icicle 3','t.sup')==1;h.shot('icicle');h.drop()
 h.goto([-3,1.7,15.4],1.1);a=h.js('app.game.camera.position.toArray()')
 for dx,dz in ((0,0),(.4,.2),(-.4,.3),(.2,-.5)):
  h.aim(-3+dx,h.js('app.hands.wild.found.p.y'),15.4+dz)
  if h.under()=='snow':break
 h.click();assert h.held and T(h.held,'t.material')=='snow',h.report();h.shot('snowball');h.look_at(a[0],a[1]+.1,a[2]-3,.3);h.throw(640,330,.6,1);h.shot('splat');assert not h.held
 h.go('bough 2',1.25);h.click(wait=.25);h.shot('bough');h.go('cairn 1.4',1.15,check=False);h.shot('cairn in snow')
 # Every loose thing on the hill is somewhere sensible.
 low=h.js("app.hands.things.filter(t=>t.kind==='loose'&&t.shown&&!t.held&&t.root.position.y<-3).map(t=>t.id)");assert not low,low
 assert not h.logs,h.logs
# What lies still stays still: nothing creeps, topples or keeps the sun's shadows busy while somebody walks round the hill.
with Trail(shots='capture-wild',state=dict(day=0,hour=1,handy=1,weather='Clear skies')) as h:
 at=lambda:h.js("Object.fromEntries(app.hands.things.filter(t=>t.kind==='loose'&&t.shown).map(t=>[t.id,t.root.position.toArray()]))")
 # Cones lie at a new angle in every game. One may roll once onto its flatter side,
 # by less than its own length, and lies still on the second round.
 for far in (.06,.03):
  a=at()
  for p in ((-10,28.7),(-25.9,13.2),(1.4,-8),(1.2,21.5)):h.stand(*p,wait=1.6)
  b=at();moved={k:round(math.dist(a[k],b[k]),3) for k in a if k in b and math.dist(a[k],b[k])>(far if k.startswith('cone ') else .03)};assert not moved,(far,moved)
 h.until('app.hands.physics.awake.size===0',6)
with Trail(established=False,shots='capture-wild') as h:
 # The first evening, before anything is built.
 assert h.frame_ms(20)['calls']>80
 assert h.js('app.game.scene.visible')
 h.go('cairn 1.9',1.0);h.click();assert h.held=='cairn 1.9',h.report();h.shot('first evening');h.click(wait=1);assert not h.held
 assert not h.logs,h.logs
print('ok')
