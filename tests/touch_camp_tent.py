"""The bell tent and what is in it, by hand."""
from touch_camp import run,ok,until,free,centre,lift,C
def at(h,x,y,z):h.look_at(x,y,z);centre(h,.3)

def tent(h):
 h.stand(6,4.9);at(h,5.5,1,3.36);v=h.thing('tent door left')['value'];h.click(wait=2.2);n=h.thing('tent door left')['value'];ok('door curtain comes loose from its tie',n>v+.4 and not h.thing('tent door left')['latched'],v,n)
 at(h,6.5,1,3.36);h.click(wait=2.4);ok('the other falls to beside it',h.thing('tent door right')['value']>.6,h.thing('tent door right')['value']);h.look_at(6,1.2,3.36);h.shot('door shut')
 at(h,5.6,1,3.36);h.click(wait=.5);until(h,"!(app.hands.get('tent door left').value>.05)");at(h,6.4,1,3.36);h.click(wait=.5);ok('both tied back',until(h,"app.hands.get('tent door left').value<.2&&app.hands.get('tent door right').value<.2"))
 h.stand(9.7,2.9);h.face('guy rope 1');h.js("window.STRUM=0;(function f(){STRUM=Math.max(STRUM,"+C+".tent.ropes.lines[1].amp);requestAnimationFrame(f)})()");h.click('guy rope 1',wait=.3);k=h.js('STRUM');ok('guy rope twangs',k>.2,k);h.shot('guy rope')
 h.face('rope toggle 1');h.drag('rope toggle 1',[(60,60)],wait=.7);k=[h.thing('rope toggle 1')['value'],h.js(C+'.tent.ropes.lines[1].slid')];ok('the toggle slackens it',k[0]>.1 and abs(k[0]-k[1])<.01,k)
 h.stand(6,4.3);at(h,6.15,.19,3.0);h.click(wait=2.2);ok('rug rolls back',h.thing('tent rug')['value']>1.2,h.thing('tent rug')['value']);h.shot('rug rolled');h.stand(6,2.6);h.face('tent rug');h.click('tent rug',wait=2.2)
 h.stand(6.1,1.5);at(h,5.14,.32,1.26);h.click(wait=1.6);ok('drawer slides open',h.thing('camp crate 1')['value']>.3,h.thing('camp crate 1')['value']);h.shot('drawer');h.face('camp crate 1');h.click('camp crate 1',wait=1.4)
 h.stand(6.25,1.0);at(h,7.1,.70,.68);h.click(wait=1.8);ok('coverlet folds back',h.thing('coverlet')['value']>.4,h.thing('coverlet')['value']);h.shot('bed');h.face('coverlet');h.click('coverlet',wait=1.5)
 lift(h,'pillow');h.shot('pillow');free(h);h.wait(.8)
 h.stand(6.9,2.2);at(h,6,1.2,1);print('pointer on',h.hover);h.watch(C+'.tent.kick');h.click(wait=.2);k=h.peak(.05);ok('a knock on the pole shivers the canvas',k>.05,k)
if __name__=='__main__':run([tent],'camp tent',dict(day=8,hour=1,loaves=1,weather='Amber light'))
