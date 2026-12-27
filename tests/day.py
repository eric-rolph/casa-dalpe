"""One look at the new page in a real browser, desktop and phone, with real input.
python tests/day.py <folder for pictures> [port]. Starts and stops its own server."""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PORT = sys.argv[2] if len(sys.argv) > 2 else '52671'
URL = f'http://127.0.0.1:{PORT}/'
KEY = 'casa-dalpe.journey.1'
server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
report, wrong = {}, []
FRAMES = """n=>new Promise(r=>{const t=[];let b=performance.now();const f=()=>{const a=performance.now();t.push(a-b);b=a;if(t.length<n)requestAnimationFrame(f);else{t.sort((x,y)=>x-y);const g=app.game.renderer.info.render;r({median:+t[n>>1].toFixed(1),p95:+t[Math.floor(n*.95)].toFixed(1),worst:+t[n-1].toFixed(1),calls:g.calls,triangles:g.triangles})}};requestAnimationFrame(f)})"""
FEET = "()=>{const {x,y,z,yaw,pitch,room,level}=app.game.walk.data;return {x,y,z,yaw,pitch,room,level}}"
# How bright the middle and the edges of a picture are, and whether it is all one grey.
TONES = """()=>{const {renderer:r,render}=app.game,g=r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight;render();const at=(u,v)=>{const p=new Uint8Array(4);g.readPixels(u*w|0,v*h|0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);return p[1]};const s=new Set();for(let i=1;i<20;i++)for(let j=1;j<20;j++)s.add(at(i/20,j/20));return {tones:s.size,sky:at(.5,.97),foot:at(.5,.03),size:[w,h],css:[innerWidth,innerHeight]}}"""

def need(ok, what):
    if not ok: wrong.append(what); print('WRONG', what)

def visit(p, name, **kw):
    b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(**kw); page = c.new_page(); bad = []
    page.on('console', lambda m: bad.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)))
    page.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.goto(URL + 'journey.html?review'); page.wait_for_function('window.app?.ready', timeout=60000); time.sleep(1)
    report[name] = {'console': bad}
    return b, c, page, report[name], bad

with sync_playwright() as p:
    try:
        for _ in range(150):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        # ── Mouse and keys ──
        b, c, page, r, bad = visit(p, 'desktop', viewport={'width': 1280, 'height': 720})
        shot = lambda n: page.screenshot(path=str(out / f'desk-{n}.png'))
        r['gpu'] = page.evaluate("()=>{const g=app.game.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}")
        shot('1-start'); a = page.evaluate(FEET); r['start'] = a; r['frames'] = page.evaluate(FRAMES, 120); r['tones'] = page.evaluate(TONES)
        need(r['tones']['tones'] > 8, 'the picture is almost one grey')
        m = page.mouse; m.move(700, 360); m.down(); m.move(400, 300, steps=12); m.up(); time.sleep(.3)
        z = page.evaluate(FEET); r['after a pull to the left'] = z; shot('2-turned')
        need(z['yaw'] - a['yaw'] > 1 and z['pitch'] - a['pitch'] > .2 and z['x'] == a['x'], 'a pull of the mouse does not turn the head as in the old game')
        m.move(200, 200, steps=4); time.sleep(.1); need(page.evaluate(FEET) == z, 'the head turns without a button')
        page.keyboard.down('ArrowRight'); time.sleep(.5); page.keyboard.up('ArrowRight'); need(page.evaluate(FEET)['yaw'] < z['yaw'] - .3, 'the arrow keys do not turn the head')
        need(page.evaluate("document.body.innerText.trim()") == '', 'there are words on the screen')
        put = "([x,z,yaw,pitch,y])=>app.game.walk.place(x,z,yaw,pitch,y)"
        for n, to in {'3-passage from above': [-1.6, 6, .1, -.18], '4-from the meadow': [13, -6, 1.45, -.02], '5-from below': [-6, -21, 3.35, .12]}.items():
            page.evaluate(put, to); time.sleep(.25); shot(n)
        # The day as far as the night. On the first day the light goes on by itself
        # from the gold hour: four minutes of gold, then a hundred seconds for each step.
        page.evaluate("()=>{const p=[22,41];app.game.walk.place(...p,.52,-.27)}")
        for n, s in {'6-evening': 275, '7-blue hour': 100, '8-night': 100}.items():
            page.evaluate("s=>{for(const k of ['gold','evening','blue'])app.game.journey.wait(k,()=>true);app.game.journey.worked(30);for(let i=0;i<s*20;i++)app.game.tick(.05)}", s); time.sleep(.3); shot(n); r[n] = page.evaluate("()=>{const n=app.game.journey.now;return [n.light,n.hour]}")
        need([r[n][0] for n in ('6-evening', '7-blue hour', '8-night')] == ['evening', 'blue', 'night'], 'the light does not go through the day')
        page.set_viewport_size({'width': 700, 'height': 900}); time.sleep(.4); t = page.evaluate(TONES); need(t['size'] == [700, 900], f"the canvas does not follow the window: {t['size']}")
        need(page.evaluate("()=>{const r=document.querySelector('#view').getBoundingClientRect();return [r.width,r.height]}") == [700, 900], 'the canvas does not fill the window')
        # What is kept when the page is left, and what is found when one comes back.
        page.evaluate(put, [13, -6, 1.2, -.1]); time.sleep(.2); was = page.evaluate(FEET)
        page.reload(); page.wait_for_function('window.app?.ready', timeout=60000); time.sleep(.3); now = page.evaluate(FEET)
        need(all(abs(now[k] - was[k]) < .002 for k in ('x', 'y', 'z', 'yaw', 'pitch')), f'another place after coming back: {was} {now}')
        r['kept'] = page.evaluate("()=>Object.keys(localStorage)"); need(set(r['kept']) <= {KEY, 'casa-dalpe.last'} and KEY in r['kept'], f"other keys are written: {r['kept']}")
        r['light after coming back'] = page.evaluate("()=>app.game.journey.now.light"); need(r['light after coming back'] == 'night', 'another light after coming back')
        page.evaluate("()=>app.game.dispose()"); left = page.evaluate("()=>{const {scene,renderer}=app.game;return [scene.children.length,renderer.info.memory.geometries]}"); r['left after dispose'] = left
        need(not bad, f'the console says {bad[:4]}'); b.close()
        # The front page leads here first.
        need('id="walk" href="./journey.html"' in urllib.request.urlopen(URL).read().decode('utf8'), 'the front page does not begin here')
        # ── A thumb ──
        b, c, page, r, bad = visit(p, 'phone', viewport={'width': 390, 'height': 844}, device_scale_factor=3, has_touch=True, is_mobile=True)
        cdp = c.new_cdp_session(page); shot = lambda n: page.screenshot(path=str(out / f'thumb-{n}.png'))
        def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': q[0], 'y': q[1], 'id': i} for i, q in enumerate(pts)]})
        shot('1-start'); a = page.evaluate(FEET); r['tones'] = page.evaluate(TONES); r['frames'] = page.evaluate(FRAMES, 120)
        touch('touchStart', [300, 500])
        for i in range(1, 16): touch('touchMove', [300 - 12 * i, 500 + 4 * i]); time.sleep(.016)
        touch('touchEnd'); time.sleep(.3); z = page.evaluate(FEET); r['after a stroke to the left'] = [z['yaw'] - a['yaw'], z['pitch'] - a['pitch']]; shot('2-turned')
        need(z['yaw'] - a['yaw'] < -.5 and z['pitch'] > a['pitch'], 'a stroke of the thumb does not draw the picture along')
        need(page.evaluate("()=>[scrollX,scrollY,visualViewport.scale]") == [0, 0, 1], 'the page moves under the thumb')
        need(not bad, f'the console says {bad[:4]}'); b.close()
    except Exception as e:
        wrong.append('STOPPED: ' + repr(e)[:600])
    finally:
        server.terminate()
report['wrong'] = wrong
(out / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf8')
print(json.dumps(report, indent=1)); print('FAILED' if wrong else 'PASSED'); sys.exit(1 if wrong else 0)
