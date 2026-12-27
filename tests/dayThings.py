"""Pictures of what lies about on the first day, in a real browser.
python tests/dayThings.py <folder for pictures> <list of looks in tests/stub/looks.js, or all> [port]"""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
want = sys.argv[2].split(',') if len(sys.argv) > 2 else ['all']
PORT = sys.argv[3] if len(sys.argv) > 3 else '52811'
URL = f'http://127.0.0.1:{PORT}/'
looks = (root / 'tests/stub/looks.js').read_text(encoding='utf8').strip()
server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
bad, report = [], {}
try:
    with sync_playwright() as p:
        for _ in range(150):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
        c = b.new_context(viewport={'width': 1280, 'height': 720}); page = c.new_page(); page.set_default_timeout(150000)
        page.on('console', lambda m: bad.append(m.text[:900]) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)[:900]))
        t0 = time.time(); page.goto(URL + 'journey.html?review', wait_until='commit'); page.wait_for_function('window.app&&app.ready')
        report['seconds to the first picture'] = round(time.time() - t0, 1); print(report, flush=True)
        page.evaluate('window.looks=' + looks); page.wait_for_function('!!app.game.hands.physics')
        report['programs at the start'] = page.evaluate('app.game.renderer.info.programs.length')
        names = page.evaluate('looks.names()')
        for n in names:
            if want != ['all'] and n not in want: continue
            t = time.time()
            try: said = page.evaluate('n=>looks.go(n)', n)
            except Exception as e: said = 'stopped: ' + repr(e)[:500]
            shots = said.get('shots') if isinstance(said, dict) else None
            for s in shots or [n]:
                if shots: page.evaluate('s=>looks.stage(s)', s)
                page.screenshot(path=str(out / f'{s}.png'))
            report[n] = [said, page.evaluate('looks.still()')]; print(n, report[n], round(time.time() - t, 1), flush=True)
        if want == ['all'] or 'thumb' in want:
            # The page once more on a telephone, before the shut door: what a finger
            # does there, high and low, in the middle of the leaf and on its edge.
            c2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True); q = c2.new_page(); q.set_default_timeout(150000)
            q.on('pageerror', lambda e: bad.append('ERROR on the telephone ' + str(e)[:900]))
            q.goto(URL + 'journey.html?review', wait_until='commit'); q.wait_for_function('window.app&&app.ready'); q.evaluate('window.looks=' + looks); q.wait_for_function('!!app.game.hands.physics')
            cdp = c2.new_cdp_session(q); said = {}
            def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': 0} for x, y in pts]})
            def pull(a, d, n=14):
                touch('touchStart', a)
                for i in range(1, n + 1): touch('touchMove', (a[0] + d[0] * i / n, a[1] + d[1] * i / n)); time.sleep(.016)
                time.sleep(.25); touch('touchEnd'); time.sleep(.3)
            state = lambda: q.evaluate("()=>{const d=app.game.walk.data,h=app.game.hands;return {x:+d.x.toFixed(2),z:+d.z.toFixed(2),yaw:+d.yaw.toFixed(2),door:+h.get('hinge F.pass.door').value.toFixed(2),held:h.held?.id||null}}")
            before = lambda: q.evaluate("()=>looks.before()")
            for name, at, way in [('the middle of the leaf', 'middle', (-120, 10)), ('low, a pull', (200, 700), (0, -70)), ('the free edge', 'edge', (-130, 30))]:
                spots = before(); a = state(); p = spots[at] if isinstance(at, str) else at; pull(p, way); said[name] = [p, a, state()]
                q.screenshot(path=str(out / f"thumb {name.split(' ')[-1]}.png"))
            before(); p = q.evaluate('()=>looks.low()'); a = state(); touch('touchStart', p); time.sleep(.09); touch('touchEnd'); time.sleep(1); said['low, a press on the broom'] = [p, a, state()]
            q.screenshot(path=str(out / 'thumb broom.png')); report['thumb'] = said; print(json.dumps(said, indent=1), flush=True)
        report['programs at the end'] = page.evaluate('app.game.renderer.info.programs.length')
        report['console'] = bad; b.close()
except Exception as e: report['stopped'] = repr(e)[:900]
finally: server.terminate()
(out / 'looks.json').write_text(json.dumps(report, indent=1), encoding='utf8', newline='\n')
print(json.dumps({k: v for k, v in report.items() if k in ('console', 'stopped') or 'programs' in k}, indent=1)[:6000])
