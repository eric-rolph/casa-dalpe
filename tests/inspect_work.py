"""Local inspection of playable tool geometry from alternate cameras."""
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit
from workshop import Visitor, sync_playwright

out=Path('rounds')/sys.argv[1]/'judge_packet'/'inspection-clean'
url=sys.argv[2]
assert urlsplit(url).hostname in ('127.0.0.1','localhost')
source=Path(__file__).resolve().parents[1]
test=out.parent.parent/'camera.js'
subprocess.run(['node',source/'tests/inspect.mjs',test,*sys.argv[3:]],check=True)
with sync_playwright() as p:
    v=Visitor(p,out,url+'?review',size=(960,600))
    a=v.a
    try:
        a.route(url+'game.js',lambda r:r.fulfill(path=test,content_type='application/javascript'))
        a.reload()
        a.wait_for_function('app?.ready')
        v.wait(690)
        v.start()
        for dest,tab,radius,high in [('Agutter',1,.6,.36),('Aroof',1,.77,.49),('coffee',0,.55,.34),('tripod',0,.92,.42)]:
            v.go(dest,tab)
            a.wait_for_function('app.telemetry.work?.ready')
            v.wait(660)
            if dest=='tripod':
                v.use(v.tele()['work'])
                a.wait_for_function("app.telemetry.work?.mode==='turn'")
                v.wait(480)
            layer=a.locator('#worksite')
            layer.evaluate("(el)=>el.style.visibility='hidden'")
            for mode in ['normal','clay']:
                if mode=='clay':a.evaluate('app.setClayMode(true)')
                for angle in range(0,360,45):
                    a.evaluate('args=>{window.inspection=args}',dict(degrees=angle,radius=radius,high=high))
                    v.wait(155)
                    v.snap(f'{dest}-{mode}-{angle:03}')
            a.evaluate("()=>{delete window.inspection;app.setClayMode(false)}")
            v.key('Escape')
            print('PASS',dest,flush=True)
        assert not v.errors
    finally:
        v.end()
