"""Edge touch emulation. Exercise the journal, batten and a saved course."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path('rounds')/sys.argv[1]/'judge_packet'/'touch'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,channel='msedge',args=['--use-angle=d3d11','--enable-gpu'])
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    # A clean profile opens on the ruins. The roof belongs to the established camp.
    page.add_init_script("if(!localStorage.getItem('casa-dalpe.visit'))localStorage.setItem('casa-dalpe.visit','casa-dalpe.1')")
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    def tap(action):
        page.locator('[data-do="'+action+'"]:visible').last.tap(timeout=10000)
    def roof():
        page.wait_for_function('app?.ready')
        tap('walk')
        tap('journal')
        tap('journal:1')
        tap('go:Aroof')
        page.wait_for_function('app.telemetry.work?.ready',timeout=40000)
        page.wait_for_timeout(700)
    def tele():
        return page.evaluate('app.telemetry')
    def shot(name):
        page.screenshot(path=str(out/(name+'.jpg')),quality=94)
    try:
        page.goto(sys.argv[2])
        roof()
        page.locator('.switchTool').tap()
        page.wait_for_timeout(660)
        w=tele()['work']
        assert 'leather grip' in w['hint']
        a,b=w['from'],w['to']
        shot('before')
        cdp=page.context.new_cdp_session(page)
        def touch(kind,t):
            x=a['x']+(b['x']-a['x'])*t
            y=a['y']+(b['y']-a['y'])*t
            assert 0<=x<844 and 0<=y<390
            cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[] if kind=='End' else [{'x':x,'y':y,'id':1}]})
        touch('Start',0)
        for j in range(1,13):
            touch('Move',j/12)
        touch('End',1)
        page.wait_for_function('app.telemetry.slates?.Aroof?.length>=2',timeout=4500)
        page.wait_for_timeout(1000)
        t=tele()
        shot('seated')
        page.reload()
        roof()
        assert tele()['slates']==t['slates']
        page.locator('.switchTool').tap()
        page.wait_for_timeout(600)
        shot('resumed')
        assert tele()['slates']==t['slates']
        assert not errors and not tele()['errors']
        assert 'leather grip' not in tele()['work']['hint']
        print('PASS touch, journal, batten placement, reload, change to hand',t['slates'])
    except Exception:
        shot('interrupted')
        raise
    finally:
        (out/'result.json').write_text(json.dumps({'state':tele(),'errors':errors},indent=2))
        browser.close()
