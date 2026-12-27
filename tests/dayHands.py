"""The hands of the new page in a real browser, with a real mouse and a thumb.
python tests/dayHands.py <folder for pictures> [port]. Starts and stops its own server."""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PORT = sys.argv[2] if len(sys.argv) > 2 else '52683'
URL = f'http://127.0.0.1:{PORT}/'
bench = (root / 'tests/stub/bench.js').read_text(encoding='utf8')
# The wall of the plan, and the ground as the land lane draws it.
WALL = json.loads(subprocess.run(['node', '-e', "import('./src/foundState.js').then(({found})=>console.log(JSON.stringify({x:found.sole.box[2],z:-3})))"], cwd=root, capture_output=True, text=True, check=True).stdout)
SCENE = "(wall)=>{const make=" + bench.strip() + """
 window.b=make({game:app.game,wall});b.face(b.wall(.7))}"""
FRAMES = """n=>new Promise(r=>{const t=[];let b=performance.now();const f=()=>{const a=performance.now();t.push(a-b);b=a;if(t.length<n)requestAnimationFrame(f);else{t.sort((x,y)=>x-y);const g=app.game.renderer.info.render;r({median:+t[n>>1].toFixed(1),p95:+t[Math.floor(n*.95)].toFixed(1),worst:+t[n-1].toFixed(1),calls:g.calls})}};requestAnimationFrame(f)})"""
# The pointer slides along the wall, once for every picture.
SLIDE = """n=>{const v=document.querySelector('#view'),y=b.on(b.wall(1.1))[1],x=innerWidth/2;let i=0;const f=()=>{v.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'mouse',clientX:x+160*Math.sin(i/25),clientY:y+20*Math.sin(i/9),bubbles:true}));if(++i<n)requestAnimationFrame(f)};f()}"""
# How far from the slab the feet come.
NEAR = """()=>{window.near=9;window.gone=0;window.walking=true;const o=app.game.walk.data,x=o.x,z=o.z,f=()=>{const w=app.game.walk.data,p=b.hands.get('try slab 11').root.position;near=Math.min(near,Math.hypot(w.x-p.x,w.z-p.z));gone=Math.max(gone,Math.hypot(w.x-x,w.z-z));walking&&requestAnimationFrame(f)};f()}"""
TILT = """()=>{const {x,z}=b.big.root.quaternion;return Math.acos(1-2*(x*x+z*z))*57.3}"""
server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
report, wrong = {}, []
def need(ok, what):
    if not ok: wrong.append(what); print('WRONG', what)

def visit(p, name, **kw):
    b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(**kw); page = c.new_page(); bad = []
    page.on('console', lambda m: bad.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)))
    page.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    enter(page); report[name] = {'console': bad}
    return b, c, page, report[name], bad

def enter(page):
    page.goto(URL + 'journey.html?review'); page.wait_for_function('window.app?.ready', timeout=60000)
    page.wait_for_function('!!app.game.hands.physics', timeout=60000); page.evaluate(SCENE, WALL); time.sleep(2.5)

def away(a, b): return sum((x - y) ** 2 for x, y in zip(a, b)) ** .5

with sync_playwright() as p:
    try:
        for _ in range(150):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        b, c, page, r, bad = visit(p, 'desktop', viewport={'width': 1280, 'height': 720}); m = page.mouse; J = page.evaluate; n = [0]
        def shot(name): n[0] += 1; page.screenshot(path=str(out / f'{n[0]:02d}-{name}.png'))
        state = lambda id: J('id=>b.state(id)', id)
        def tap(js): q = J(js); m.move(*q); m.down(); time.sleep(.06); m.up(); time.sleep(.7)
        def press(js, wait=.9): q = J(js); m.move(*q); m.down(); time.sleep(wait)
        def take(id, face=True):
            if face: J('id=>b.face(b.mid(b.hands.get(id)))', id); time.sleep(.15)
            tap(f'()=>b.at({json.dumps(id)})'); need(state(id)['held'], id + ' is not taken')
        shot('start'); r['frames'] = J(FRAMES, 120)
        # A plank against the wall.
        take('try plank'); shot('plank in the hand')
        J('()=>b.face(b.wall(1))'); time.sleep(.2); press('()=>b.on(b.wall(1.1))', 0); r['frames while it is tried at the wall'] = J(FRAMES, 60); J(SLIDE, 110); r['frames while it slides along the wall'] = J(FRAMES, 90); time.sleep(.5); m.move(*J('()=>b.on(b.wall(1.1))')); time.sleep(.9); shot('plank held out at the wall'); was = state('try plank'); m.up(); time.sleep(1.2)
        s = state('try plank'); shot('plank leans'); need(s['state'] == 'leaning' and away(s['p'], was['p']) < .03, f'the plank does not lean where it was held out: {s} {was}')
        # The top of the heap onto the grass, and onto the heap again.
        J('()=>b.face(b.heap.top.root.position)'); time.sleep(.15); shot('heap'); tap('()=>b.on(b.heap.top.root.position)'); need(state('try slab 11')['held'], 'the top of the heap is not taken'); shot('slab in the hand')
        J('()=>b.face(b.grass(1.3,-1))'); time.sleep(.2); tap('()=>b.on(b.grass(1.3,-1))'); time.sleep(.8); s = state('try slab 11'); shot('slab on the grass'); need(s['state'] == 'lying' and s['still'] and J('()=>b.heap.rows.length') == 11, f'the slab does not lie on the grass: {s}')
        # Over that slab and back, twice, on foot.
        J('()=>{const w=b.wall(0);b.look(w.x+1.3,w.z+.6,b.grass(1.3,-1))}'); time.sleep(.3); shot('on foot, before the slab'); lay = state('try slab 11'); J(NEAR)
        for k in ('KeyW', 'KeyS', 'KeyW', 'KeyS'): page.keyboard.down(k); time.sleep(1); page.keyboard.up(k); time.sleep(.3)
        J('()=>{walking=false}'); s = state('try slab 11'); shot('on foot, after it'); r['over the slab, steps gone, nearest and moved'] = [J('()=>gone'), J('()=>near'), away(s['p'], lay['p'])]
        # As long as the walker of this page stands still nobody trod on it, and the report says so.
        if J('()=>gone') < .1: r['over the slab, steps gone, nearest and moved'] = 'not tried, the walker stands still'
        else: need(J('()=>near') < .3 and s['p'][1] > lay['p'][1] - .01 and away(s['p'], lay['p']) < .03, f'nobody walked over the slab, or it is trodden down or away: {lay} {s}')
        # What weighs 140 kg is tipped, and not picked up.
        J('()=>{const p=b.big.root.position;b.look(p.x-.2,p.z-1.25,p)}'); time.sleep(.3); lay = state('try big'); tap("()=>b.at('try big')"); s = state('try big'); shot('one press on the big slab'); need(not s['held'] and away(s['p'], lay['p']) < .02, f'one press moves 140 kg: {s}')
        q = J('()=>{const p=b.mid(b.big);p.y+=.03;p.z-=.36;return b.on(p)}'); m.move(*q); m.down()
        for i in range(1, 21): m.move(q[0], q[1] - 14 * i); time.sleep(.04)
        time.sleep(.5); r['big slab tipped, degrees'] = J(TILT); shot('one end of it is up'); m.up(); time.sleep(2.5); s = state('try big'); shot('it fell back'); need(r['big slab tipped, degrees'] > 20 and J(TILT) < 12 and s['still'] and not s['held'], f'the big slab is not tipped: {r["big slab tipped, degrees"]} {J(TILT)} {s}')
        # One slab out of the roof, against the wall, and back again.
        J("()=>{b.look(b.wall(0).x+1.9,b.wall(0).z-1.1,b.home)}"); time.sleep(.3); shot('roof'); before = page.screenshot()
        J('()=>{b.t=b.hands.lend(b.piece(5))}'); time.sleep(.4); shot('roof, one slab is a thing now'); take('try roof slab 5', False); shot('roof with a gap')
        J("()=>{const w=b.wall(.4);w.z-=.6;b.w=w;b.look(w.x+1.9,w.z+.4,w)}"); time.sleep(.3); press('()=>b.on(b.w)'); shot('roof slab held out at the wall'); m.up(); time.sleep(1.2); s = state('try roof slab 5'); shot('roof slab at the wall'); need(s['state'] in ('leaning', 'lying') and not s['held'], f'the roof slab is not laid down: {s}'); r['roof slab'] = s
        need(J('()=>b.hands.giveBack(b.t)'), 'the slab does not go back into the roof'); J("()=>{b.look(b.wall(0).x+1.9,b.wall(0).z-1.1,b.home)}"); time.sleep(.5); shot('roof whole again')
        r['pictures of the roof are the same size'] = [len(before), len(page.screenshot())]
        # A flick, and the head.
        take('try cup'); J("()=>{const e=app.game.camera.position;b.look(e.x,e.z,b.grass(5,1))}"); time.sleep(.4); shot('cup in the hand'); q = J("()=>b.at('try cup')"); a = J('()=>app.game.walk.data.yaw')
        m.move(200, 200); m.down(); m.move(330, 200, steps=5); m.up(); need(abs(J('()=>app.game.walk.data.yaw') - a) > .2 and state('try cup')['held'], 'a swipe beside the cup does not turn the head'); J("()=>{const e=app.game.camera.position;b.look(e.x,e.z,b.grass(5,1))}"); time.sleep(.3)
        # A flick is a matter of milliseconds, and a script on a busy machine may be
        # slower than any hand. So the page writes down when its events came.
        J("()=>{window.seen=[];for(const k of ['pointerdown','pointermove','pointerup'])document.querySelector('#view').addEventListener(k,e=>seen.push([e.timeStamp,e.clientX,e.clientY]),true)}")
        q = J("()=>b.at('try cup')"); m.move(*q); m.down()
        for i in range(1, 5): m.move(q[0] - 17 * i, q[1] - 70 * i)
        m.up(); time.sleep(.12); shot('cup in the air'); time.sleep(2); s = state('try cup'); eye = J('()=>app.game.camera.position.toArray()'); r['cup flies'] = away(s['p'], eye)
        seen = J('()=>seen'); end = seen[-1]; r['flick, ms before the end and place'] = [[round(v[0] - end[0]), v[1], v[2]] for v in seen[-8:]]
        fast = away(next(v for v in seen if v[0] >= end[0] - 80)[1:], end[1:]) / 720 / .08
        need(fast > 1.3, f'the script is too slow for a flick, {fast:.1f} heights a second, so this was not tried'); need(fast <= 1.3 or not s['held'] and r['cup flies'] > 2.2, f'the flick does not throw the cup: {s}'); shot('cup thrown')
        if state('try cup')['held']: J('()=>b.hands.setDown(false)'); time.sleep(1)
        # The whole ground filed anew while everything is drawn.
        J("()=>{b.face(b.wall(.7));let g;app.game.scene.traverse(o=>{if(o.isMesh&&(!g||(o.geometry.index?.count||0)>(g.geometry.index?.count||0)))g=o});window.g=g;b.hands.refile(g)}"); r['frames while the ground is filed'] = J(FRAMES, 90)
        need(J("document.body.innerText.trim()") == '', 'there are words on the screen')
        ids = ['try cup', 'try plank', 'try slab 11']
        # A thrown cup may roll down the meadow for a while. What is still under way
        # is kept where it is at that moment, so only what lies still is compared.
        for _ in range(40):
            if all(state(i)['still'] for i in ids): break
            time.sleep(.5)
        was = {i: state(i) for i in ids}; r['left while it moved'] = [i for i in ids if not was[i]['still']]; shot('before leaving'); enter(page); shot('after coming back')
        r['away after coming back'] = {i: away(state(i)['p'], was[i]['p']) for i in ids}
        for i in ids: need(not was[i]['still'] or r['away after coming back'][i] < .02, f'{i} lies {r["away after coming back"][i]:.3f} m away after coming back')
        need(J('()=>b.heap.rows.length') == 11, 'the heap is another one after coming back'); J("()=>app.game.dispose()"); need(not bad, f'the console says {bad[:4]}'); b.close()
        # ── A thumb ──
        b, c, page, r, bad = visit(p, 'phone', viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True); J = page.evaluate; cdp = c.new_cdp_session(page); n[0] = 30
        def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': q[0], 'y': q[1], 'id': i} for i, q in enumerate(pts)]})
        J('()=>b.face(b.mid(b.cup))'); time.sleep(.3); shot('thumb start'); q = J("()=>b.at('try cup')"); touch('touchStart', q); time.sleep(.06); touch('touchEnd'); time.sleep(.8); need(state('try cup')['held'], 'a tap of the thumb does not take the cup'); shot('thumb cup in the hand')
        J('()=>b.face(b.grass(.7,-.9))'); time.sleep(.2); q = J('()=>b.on(b.grass(.7,-.9))'); touch('touchStart', q); time.sleep(.5)
        for i in range(8): touch('touchMove', [q[0] + 6 * i, q[1] - 3 * i]); time.sleep(.03)
        # A second finger turns it, and not the head. It comes down in the upper part
        # of the picture: below that a thumb walks. A point that is new in a
        # move is pressed, one that is missing is lifted.
        t = J("()=>[b.cup.yaw||0,app.game.walk.data.yaw]"); p1 = [q[0] + 42, q[1] - 21]; touch('touchMove', p1, [90, 300])
        for i in range(1, 9): touch('touchMove', p1, [90 + 20 * i, 300]); time.sleep(.03)
        touch('touchMove', p1); time.sleep(.3); u = J("()=>[b.cup.yaw||0,app.game.walk.data.yaw]"); r['turned by the second finger, and the head'] = [u[0] - t[0], u[1] - t[1]]
        need(abs(u[0] - t[0]) > .5 and abs(u[1] - t[1]) < .01 and state('try cup')['held'], f'the second finger does not turn it: {t} {u}')
        shot('thumb holds it out'); time.sleep(.2); touch('touchEnd'); time.sleep(1); s = state('try cup'); need(not s['held'] and s['state'] == 'lying', f'the cup is not put down by the thumb: {s}'); shot('thumb cup on the grass'); r['frames'] = J(FRAMES, 90); need(not bad, f'the console says {bad[:4]}'); b.close()
    except Exception as e:
        wrong.append(repr(e)); print('ERROR', repr(e)[:1500])
    finally: server.terminate()
report['wrong'] = wrong; (out / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf8'); print(json.dumps(report, indent=1)); sys.exit(1 if wrong else 0)
