"""The picnic table and everything on it, by hand."""
from touch_camp import run,ok,until,free,centre,lift,C

def table(h):
 h.stand(4.1,7.5);h.face('barometer');a=h.js(C+'.table.shown');h.point('barometer');h.watch(C+'.table.shown-(%r)'%a);h.click(wait=.25);far=h.peak(.03)
 ok('barometer needle answers a tap',far>.03,round(a,2),round(far,2));h.wait(2.6);ok('and settles on the coming weather',abs(h.js(C+'.table.shown')-h.js(C+'.table.reading()'))<.05);h.shot('barometer')
 h.stand(5.15,7.55);h.look_at(5.14,.93,6.13);h.click('notebook leaf',wait=.45);h.shot('page in the air');until(h,C+'.book.spread==1',5);ok('page turned',h.js(C+'.book.spread')==1);h.wait(.4)
 h.drag('notebook leaf',[(-110,-80),(-300,-20)],dx=95,steps=26,wait=1.6);ok('page drawn over by hand',h.js(C+'.book.spread')==2,h.js(C+'.book.spread'));h.shot('studies')
 lift(h,'pencil');b=h.js(C+'.book.ink');h.face('notebook leaf');h.use(wait=1.1);now=h.js(C+'.book.ink');h.shot('pencil');ok('pencil adds to the drawing',sum(now)>sum(b),b,now)
 h.look_at(5.0,.92,6.13);centre(h);h.click(wait=.9);print('pencil',h.thing('pencil')['peg'],h.held);free(h)
 h.stand(5.7,7.55);lift(h,'bread knife');h.face('loaf');h.point('loaf');h.use(wait=1.8);w=h.js(C+'.table.whole');ok('a slice off the loaf',w<.95 and h.js(C+'.table.breads.length')==1,w);h.shot('sliced')
 h.look_at(6.0,.89,6.3);centre(h);h.click(wait=.8);free(h)
 h.look_at(5.59,1.0,5.55);h.stand(5.55,7.4);h.face('lamp shade');v=h.thing('lamp arm')['value'];h.drag('lamp shade',[(-60,60)],wait=.8);h.face('lamp switch');h.click('lamp switch',wait=.7);ok('reading lamp switches on',h.js(C+'.table.lamp.lit()'));h.shot('lamp')
 h.stand(5.0,7.75);h.look_at(4.7,.48,6.95);h.click('picnic bench 2',wait=1.6);ok('seated at the table',h.js('!!app.walk.seat'));h.shot('seated');h.page.keyboard.down('w');h.wait(.4);h.page.keyboard.up('w')

if __name__=='__main__':run([table],'camp table',dict(day=4,hour=1,loaves=1,weather='Amber light'))
