"""The walker of the new page in a real browser: keys on a desktop, one thumb on a phone.
python tests/dayWalk.py <folder for pictures> [port]. Starts and stops its own server."""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PORT = sys.argv[2] if len(sys.argv) > 2 else '52741'
URL = f'http://127.0.0.1:{PORT}/'
server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
report, wrong = {}, []
FEET = "()=>{const {x,y,z,yaw,pitch,room,level}=app.game.walk.data;return {x,y,z,yaw,pitch,room,level,eye:app.game.camera.position.y}}"
# Notes the height of the eye in every picture, and what the walker costs.
NOTE = """()=>{window.seen=[];window.cost=[];window.noting=true;const g=app.game;let b=0;const f=t=>{if(!window.noting)return;if(b)seen.push([(t-b)/1000,g.camera.position.y,g.camera.position.y-g.walk.data.y]);b=t;const a=performance.now(),w=g.walk;for(let i=0;i<4;i++)w.ways.brow(w.data.x,w.data.y,w.data.z,1,0,.9);cost.push(performance.now()-a);requestAnimationFrame(f)};requestAnimationFrame(f)}"""
READ = """()=>{window.noting=false;let pull=0,step=0,v=null;for(let i=1;i<seen.length;i++){const d=seen[i][1]-seen[i-1][1],dt=Math.min(.05,seen[i][0]);step=Math.max(step,Math.abs(d));const w=d/dt;if(v!==null)pull=Math.max(pull,Math.abs(w-v)*dt);v=w}const t=seen.map(s=>s[0]).sort((a,b)=>a-b);const over=seen.map(s=>s[2]);return {pictures:seen.length,'eye over the feet':[+Math.min(...over).toFixed(3),+Math.max(...over).toFixed(3)],'jump mm':+(1000*pull).toFixed(2),'step mm':+(1000*step).toFixed(1),'ms between pictures':[+(1000*t[t.length>>1]).toFixed(1),+(1000*t.at(-1)).toFixed(1)]}}"""

def need(ok, what):
    if not ok: wrong.append(what); print('WRONG', what)

def visit(p, name, **kw):
    b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(**kw); page = c.new_page(); bad = []
    page.on('console', lambda m: bad.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)))
    page.goto(URL + 'journey.html?review'); page.wait_for_function('window.app?.ready', timeout=60000); time.sleep(1)
    report[name] = {'console': bad}
    return b, page, report[name], bad

with sync_playwright() as p:
    try:
        for _ in range(150):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        b, page, r, bad = visit(p, 'keys', viewport={'width': 1280, 'height': 720})
        put = "([x,z,yaw,pitch,y])=>app.game.walk.place(x,z,yaw,pitch,y)"; shot = lambda n: page.screenshot(path=str(out / f'desk-{n}.png'))
        # Down the meadow, across the threshold, and through the low door below it.
        for n, to, secs, room in [('meadow', [20, 19, .75, -.15], 4, ''), ('passage', [-.8, 1, 0, -.1], 3, ''), ('door above', [-1.2, -1.55, -1.5708, 0], 1.4, 'S.hill'), ('door below', [-.95, -4.5, -1.5708, 0], 2.6, 'S.deep'), ('small cabin', [-1.6, -3.75, 1.5708, 0, -.78], 1.8, 'F.up'), ('its stable', [-1.2, -6, 1.5708, 0], 3.4, 'F.down')]:
            # Its door is shut when one comes. Here only the feet are tried, so it stands open.
            if n == 'small cabin': page.evaluate("()=>{const t=app.game.hands.get('hinge F.pass.door');t.latched=false;t.goal=t.max}"); time.sleep(1.5)
            page.evaluate(put, to); time.sleep(.2); a = page.evaluate(FEET); page.evaluate(NOTE); page.keyboard.down('KeyW')
            for i in range(4): time.sleep(secs / 4); shot(f'{n} {i + 1}')
            page.keyboard.up('KeyW'); time.sleep(.5); z = page.evaluate(FEET); r[n] = {**page.evaluate(READ), 'from': [round(a[k], 2) for k in 'xyz'], 'to': [round(z[k], 2) for k in 'xyz'], 'room': z['room']}
            need(z['room'] == room, f"{n}: one is in {z['room'] or 'the open'} and not in {room or 'the open'}"); need(r[n]['jump mm'] < 7, f"{n}: the eye jumps {r[n]['jump mm']} mm")
            need(abs(z['eye'] - z['y'] - 1.635) < .02 or room == '', f"{n}: nobody stands up again")
        # Running down the steep meadow, and from the round tub to the second stone: the eye comes along.
        for n, to, secs in [('runs below the houses', [18, -14, 0, -.1], 4), ('runs to the houses', [10, 12, 0, -.1], 4), ('runs down from the bend', [10, 30, 0, -.1], 4)]:
            page.evaluate(put, to); time.sleep(.2); a = page.evaluate(FEET); page.evaluate(NOTE); page.keyboard.down('ShiftLeft'); page.keyboard.down('KeyW')
            for i in range(2): time.sleep(secs / 2); shot(f'{n} {i + 1}')
            page.keyboard.up('KeyW'); page.keyboard.up('ShiftLeft'); time.sleep(1); z = page.evaluate(FEET); r[n] = {**page.evaluate(READ), 'metres': round(((z['x'] - a['x']) ** 2 + (z['z'] - a['z']) ** 2) ** .5, 1), 'fall': round(a['y'] - z['y'], 1)}
            low, high = r[n]['eye over the feet']; need(low > 1.45 and high < 1.85, f'{n}: the eye is {low} to {high} m over the feet'); need(r[n]['metres'] > 7, f"{n}: only {r[n]['metres']} m"); need(r[n]['jump mm'] < 7, f"{n}: the eye jumps {r[n]['jump mm']} mm")
        # A doorway is closed while one stands in it. One is beside the wall and walks away.
        page.evaluate(put, [4.23, -3.65, 1.5708, 0, .02]); time.sleep(.3); a = page.evaluate(FEET); need(page.evaluate("()=>app.game.store.deed({by:1,do:'close',slot:'S.field.door'})") is True, 'the doorway cannot be closed'); time.sleep(1.5); z = page.evaluate(FEET); shot('closed over one')
        far = 0
        for i in range(8):
            page.evaluate("([x,z,yaw,y])=>app.game.walk.place(x,z,yaw,0,y)", [z['x'], z['z'], i * .7854, z['y']]); page.keyboard.down('KeyW'); time.sleep(.9); page.keyboard.up('KeyW'); q = page.evaluate(FEET); far = max(far, ((q['x'] - z['x']) ** 2 + (q['z'] - z['z']) ** 2) ** .5)
        r['closed over one'] = {'from': [round(a[k], 2) for k in 'xyz'], 'to': [round(z[k], 2) for k in 'xyz'], 'gets away': round(far, 2)}
        need(abs(z['y'] - a['y']) < .7 and far > .9, f"closed over one: {r['closed over one']}")
        need(page.evaluate("document.body.innerText.trim()") == '', 'there are words on the screen'); need(not bad, f'the console says {bad[:4]}'); b.close()
        # ── One thumb ──
        b, page, r, bad = visit(p, 'thumb', viewport={'width': 390, 'height': 844}, device_scale_factor=3, has_touch=True, is_mobile=True)
        cdp = page.context.new_cdp_session(page); shot = lambda n: page.screenshot(path=str(out / f'thumb-{n}.png'))
        def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': q[0], 'y': q[1], 'id': q[2]} for q in pts]})
        page.evaluate(put, [20, 19, .75, -.5]); time.sleep(.2); a = page.evaluate(FEET); page.evaluate(NOTE)
        touch('touchStart', [200, 720, 1]); touch('touchMove', [200, 690, 1]); touch('touchMove', [202, 664, 1]); time.sleep(2); shot('1-walks'); z = page.evaluate(FEET); r['two seconds'] = ((z['x'] - a['x']) ** 2 + (z['z'] - a['z']) ** 2) ** .5
        need(r['two seconds'] > 2, 'the thumb does not walk'); need(z['pitch'] > a['pitch'] + .05, 'one goes on looking at the ground')
        touch('touchMove', [280, 680, 1]); time.sleep(.8); shot('2-turns'); y = page.evaluate(FEET); r['turned'] = y['yaw'] - z['yaw']; need(r['turned'] < -.3, 'the thumb does not turn')
        # A second finger above draws the picture along meanwhile.
        touch('touchMove', [200, 668, 1]); time.sleep(.3); was = page.evaluate(FEET); touch('touchStart', [200, 668, 1], [120, 300, 2])
        for i in range(1, 11): touch('touchMove', [200, 668, 1], [120 + 10 * i, 300, 2]); time.sleep(.02)
        time.sleep(.2); now = page.evaluate(FEET); r['second finger'] = [now['yaw'] - was['yaw'], now['x'] - was['x'], now['z'] - was['z']]; shot('3-two fingers')
        need(abs(r['second finger'][0]) > .2, 'a second finger does not look while the thumb walks')
        touch('touchEnd'); time.sleep(.6); s = page.evaluate(FEET); time.sleep(.4); t = page.evaluate(FEET); need(abs(s['x'] - t['x']) + abs(s['z'] - t['z']) < .002, 'it goes on without a thumb'); r['eye'] = page.evaluate(READ); shot('4-stands')
        # Half a turn at the edge of the ring takes two seconds, also near the edge of the screen.
        spin = "()=>new Promise(done=>{const d=app.game.walk.data,a=d.yaw;let b=0,s=0;const f=t=>{if(b)s+=Math.min(.05,(t-b)/1000);b=t;if(Math.abs(d.yaw-a)>=Math.PI||s>9)done(s);else requestAnimationFrame(f)};requestAnimationFrame(f)})"
        for x, to in [(200, 252), (330, 382), (60, 8)]:
            touch('touchStart', [x, 720, 5]); touch('touchMove', [to, 720, 5]); secs = page.evaluate(spin); touch('touchEnd'); r[f'half a turn from {x}'] = round(secs, 2); time.sleep(.5); need(secs < 2.8, f'half a turn with the thumb from {x} takes {secs:.1f} s')
        t = page.evaluate(FEET)
        # The other way round: a finger that looks first, and then the thumb.
        touch('touchStart', [120, 300, 3]); touch('touchStart', [120, 300, 3], [200, 720, 4]); touch('touchMove', [120, 300, 3], [200, 660, 4]); time.sleep(1); u = page.evaluate(FEET); touch('touchEnd'); need(abs(u['x'] - t['x']) + abs(u['z'] - t['z']) > .8, 'the thumb does not walk while a finger looks')
        need(page.evaluate("()=>[scrollX,scrollY,visualViewport.scale]") == [0, 0, 1], 'the page moves under the thumb'); need(not bad, f'the console says {bad[:4]}'); b.close()
    except Exception as e:
        wrong.append('stopped: ' + str(e)[:400])
    finally:
        server.terminate()
(out / 'report.json').write_text(json.dumps({'wrong': wrong, **report}, indent=1), encoding='utf8')
print(json.dumps(report, indent=1)); print(f'{len(wrong)} wrong' if wrong else 'The walker holds in the browser'); sys.exit(bool(wrong))
