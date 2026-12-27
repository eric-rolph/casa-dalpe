"""First arrival draws a world, and nothing of the yard stands in the grass before it has been carried up."""
from reach import Hands
SHOWN="app.hands.report(true).things.filter(t=>app.hands.get(t.id)?.shown).map(t=>t.id)"
LATE={'wash basin','swan-neck tap','willow trug','pail','trough water','rain butt','cauldron','wheelbarrow','tartan rug','solar glass','roof slate 1.1'}
def farm(h,**f):
 h.js('f=>{Object.assign(app.state.farm,f);app.refresh();app.hands.sync()}'.replace('f=>','(f=>',1)+')('+__import__('json').dumps(f)+')');h.wait(.6)
def drawn(h):
 h.wait(.4);return h.js('app.game.scene.visible')and h.js('app.game.renderer.info.render.calls')
def arrive():
 with Hands(shots='capture-yard',established=False) as h:
  assert h.js('!!app.state.farm');n=drawn(h);assert n and n>60,('black screen',n)
  early=set(h.js(SHOWN));assert not early&LATE,early&LATE;assert {'splitting axe','fir round 1'}<=early,early
  assert not h.js("['Trough inside','Towel rail of the washstand','haze of ruts','Flat stone'].filter(n=>{let o=app.game.scene.getObjectByName(n);for(;o;o=o.parent)if(!o.visible)return false;return true})")
  h.stand(-11.4,11.4);h.look_at(-10.4,.6,9.2,wait=.8);h.shot('arrival-bare')
  farm(h,clear=3,camp=3,cargo=3,heat=3,path=5);late=set(h.js(SHOWN));assert LATE<=late,LATE-late;assert drawn(h)>60
  h.wait(.6);h.shot('arrival-supplied');assert h.js("app.game.scene.getObjectByName('Trough inside').visible")
  # The first thing one can do there: take the pail out of the trough.
  h.stand(-10.5,6.35);h.face('pail');h.click('pail');h.wait(.4);assert h.held=='pail',h.report();assert h.js('app.game.scene.visible')
  h.js('app.refresh()');h.wait(.3);assert drawn(h)>60,'the valley went with the pail'
  assert not h.logs,h.logs;print('first arrival',h.frame_ms())
if __name__=='__main__':arrive()
