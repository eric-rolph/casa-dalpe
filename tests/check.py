import sys,time,os
from playwright.sync_api import sync_playwright
def openpage(p,base=None,size=(1366,768),established=True,hands=True):
 b=p.chromium.launch(headless=True,channel='msedge',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling'])
 a=b.new_page(viewport=dict(width=size[0],height=size[1]),device_scale_factor=1)
 # Older activity replays start with the tools already unpacked. Preset
 # the title selection only. New arrival tests use clean browser storage.
 if established:
  a.add_init_script("if(!localStorage.getItem('casa-dalpe.visit'))localStorage.setItem('casa-dalpe.visit','casa-dalpe.1')")
 # Without its physics the page leaves barrow, tap, panel and axe to the older
 # scenes. The replays of those scenes are such a visitor.
 if not hands:a.route('**/physics.js',lambda r:r.fulfill(content_type='text/javascript',body=''))
 a.on('pageerror',lambda e:print('PAGE ERROR',e.stack,flush=True))
 a.on('console',lambda m:print('BROWSER',m.text[:1900],flush=True) if m.type not in ['debug'] else None)
 a.on('response',lambda m:print('HTTP',m.url,m.status) if m.status>=400 else None)
 a.goto(base or 'http://127.0.0.1:51632/camp.html',wait_until='domcontentloaded')
 print(a.evaluate("()=>{let gl=document.createElement('canvas').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"),flush=True)
 return b,a
if __name__=='__main__':
 with sync_playwright() as p:
  b,a=openpage(p)
  a.wait_for_function("document.title=='loaded'||window.app?.ready",timeout=90000)
  a.wait_for_timeout(500)
  a.screenshot(path='first.jpg',quality=94)
  print(a.evaluate('window.app?.telemetry'))
  b.close()
