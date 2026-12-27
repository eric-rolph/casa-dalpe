"""The woodpile, the carpenter's bench and the ladder, by hand."""
from touch_camp import run,ok,until,free,centre,lift,C
def at(h,x,y,z):h.look_at(x,y,z);centre(h,.3)

def wood(h):
 h.stand(1.7,4.55);n=h.js(C+'.work.rick.count()');at(h,1.44,.08,3.09);h.click(wait=2);ok('a low split comes out',(h.held or '').startswith('split'),h.held);left=h.js(C+'.work.rick.count()');ok('those above it tumble down',left<n-1,n,left);h.shot('tumbled')
 free(h);h.wait(.6)
 h.stand(3.6,1.35);h.face('larch round 3');lift(h,'larch round 3');h.shot('round');free(h);h.wait(.8)
def bench(h):
 h.stand(-4.2,9.3);h.look_at(-4.5,1.17,7.98);lift(h,'chisel wide');n=h.js(C+'.work.bench.scars.length');h.look_at(-4.5,1.17,7.98);centre(h);h.use(wait=1.1);ok('chisel pares the log',h.js(C+'.work.bench.scars.length')>n);h.shot('pared')
 at=h.js("app.hands.pegs.find(p=>p.id==='log notch 2').at.toArray()");h.look_at(*at);centre(h);h.click(wait=1);ok('it stands in the slit',h.thing('chisel wide')['peg']=='log notch 2',h.thing('chisel wide')['peg'])
 lift(h,'mallet')
 for _ in range(3):h.face('chisel wide');h.point('chisel wide');h.use(wait=.7)
 h.shot('mallet');free(h);h.wait(.5)
 h.stand(-3.7,9.35);h.face('bark strip 2');h.drag('bark strip 2',[(300,40),(620,80)],steps=30,wait=.8);ok('bark peels off',h.js("app.hands.things.some(t=>/^(bark|brief)/.test(t.id)&&t.brief&&t.shown)||app.hands.camp.work.bench.bark?.[1]?.gone"),h.held);h.shot('bark');free(h)
 h.stand(-1.2,6.4);h.face('scaffold ladder');h.point('scaffold ladder');h.use(wait=3.4);y=h.js('app.game.camera.position.y');ok('up on the scaffold',y>3,y);h.shot('from the scaffold');h.page.keyboard.down('w');h.wait(.4);h.page.keyboard.up('w');h.wait(1.2);y=h.js('app.game.camera.position.y');ok('and down again',y<2.2,y)

if __name__=='__main__':run([wood,bench],'camp wood',dict(day=8,hour=1,loaves=1,weather='Amber light'))
