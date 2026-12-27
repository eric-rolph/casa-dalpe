"""The title stands before the last things are made, answers meanwhile, and
whoever begins at once is let in as soon as everything is there."""
from PIL import Image,ImageChops
from reach import Hands
FULL={h+k:8 for h in 'AB' for k in ('roof','wall','beam','gutter','home')}
class Early(Hands):
 def begin(self):self.logs.clear()
 # Shown, and the game behind it not yet finished.
 def until(self,what,s=90):self.page.wait_for_function(what,timeout=s*1000,polling=40)
def apart(h,a,b):
 """The largest change of any spot of thirteen pixels over the near ruin, on a scale of 255. Over
 the whole picture the leaves of the beech move more than a shutter in the air would."""
 x,y=[Image.open(h.shots/(k+'.jpg')).convert('L').resize((96,54),Image.BOX).crop((47,23,70,40)) for k in(a,b)];return ImageChops.difference(x,y).getextrema()[1]
TITLE="!!window.app&&!document.querySelector('#title').hidden&&document.querySelector('#loading').style.opacity==='0'"
with Early(state=dict(day=1,hour=1,build=FULL,visits=[1]),shots='capture-opening') as h:
 js=h.js;SHUT="document.querySelector('#modal').hidden";WAY="document.querySelector('#loading').hidden"
 # Begin at the first moment. The way up is shown again until all is there.
 h.until(TITLE);early=js("(()=>{const e=!app.ready;document.querySelector('#walk').click();return e})()");assert early,'the title came only with the finished game'
 assert js('app.ready')or not js(WAY)and js("document.querySelector('#loading').style.opacity==='1'")
 h.until("app.ready&&document.querySelector('#title').hidden&&"+WAY);assert js('app.telemetry.screen')=='walk',js('app.telemetry.screen')
 h.until('app.hands.ready',30);assert js('app.hands.things.length')>700 and js('app.state.day')==1,js('app.hands.things.length')
 h.shot('in');assert not h.logs,h.logs[:4]
 # Without that click the title answers and waits, and nothing is written.
 h.page.reload();h.until(TITLE);assert not js('app.ready');was=js('JSON.stringify(localStorage)');h.shot('early')
 h.page.click('#guide');assert not js(SHUT);read=not js('app.ready');h.page.keyboard.press('Escape');assert js(SHUT) and not js("document.querySelector('#title').hidden")
 # A window that changes its size meanwhile does not go black.
 h.page.set_viewport_size(dict(width=1100,height=700));h.wait(.3);h.shot('resized');wide=not js('app.ready')
 h.until('app.ready');h.wait(1.5);assert not js("document.querySelector('#title').hidden") and js('JSON.stringify(localStorage)')==was
 h.shot('title');assert not h.logs,h.logs[:4]
# Before anything is built the first picture shows the ruins, and no door or lamp of a later day.
with Early(established=False,shots='capture-opening') as h:
 h.until(TITLE);assert not h.js('app.ready');h.wait(.6);h.shot('ruins early');h.until('app.ready');h.wait(1.5);h.shot('ruins');change=apart(h,'ruins early','ruins')
 assert change<30,change;assert not h.logs,h.logs[:4]
print('ok, still being made at: begin',early,'controls',read,'new size',wide,'change',change)
