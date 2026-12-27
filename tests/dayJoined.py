"""All parts of the new page together in a real browser, once with a mouse and
once with a thumb: a way through the day with a picture at every stop.
python tests/dayJoined.py <folder for pictures> [port]. Starts and stops its own server."""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PORT = sys.argv[2] if len(sys.argv) > 2 else '52797'
URL = f'http://127.0.0.1:{PORT}/'
tour, bench = [(root / 'tests/stub' / f).read_text(encoding='utf8').strip() for f in ('tour.js', 'bench.js')]
WALL = json.loads(subprocess.run(['node', '-e', "import('./src/foundState.js').then(({found})=>console.log(JSON.stringify({x:found.sole.box[2],z:-3})))"], cwd=root, capture_output=True, text=True, check=True).stdout)
# The time between two pictures, and what of it this page's own work takes.
FRAMES = """n=>new Promise(done=>{const g=app.game,{tick,render}=g,all=[];let b=0,t=0,r=0;g.tick=d=>{const a=performance.now();tick(d);t=performance.now()-a};g.render=()=>{const a=performance.now();render();r=performance.now()-a}
 const f=a=>{if(b)all.push([a-b,t,r]);b=a;if(all.length<n)return requestAnimationFrame(f);g.tick=tick;g.render=render;const of=i=>{const l=all.map(x=>x[i]).sort((x,y)=>x-y);return {median:+l[n>>1].toFixed(1),p95:+l[Math.floor(n*.95)].toFixed(1),worst:+l[n-1].toFixed(1)}},i=g.renderer.info
 done({frame:of(0),tick:of(1),render:of(2),over25:all.filter(x=>x[0]>25).length,calls:i.render.calls,triangles:i.render.triangles,programs:i.programs.length,textures:i.memory.textures})};requestAnimationFrame(f)})"""
# The same picture again and again with the card waited for, without the clock of the screen.
CARD = """n=>{const g=app.game,gl=g.renderer.getContext(),p=new Uint8Array(4),l=[];for(let i=0;i<n;i++){const a=performance.now();g.tick(1/60);g.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);l.push(performance.now()-a)}l.sort((x,y)=>x-y);return {median:+l[n>>1].toFixed(1),worst:+l[n-1].toFixed(1)}}"""
# How much of a picture is black, in shares of a hundred.
BLACK = """()=>{const {renderer:r,render}=app.game,g=r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,p=new Uint8Array(w*h*4);render();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);let n=0,s=0;for(let i=0;i<p.length;i+=4){const l=.22*p[i]+.68*p[i+1]+.1*p[i+2];s+=l;if(l<3)n++}return {black:+(400*n/p.length).toFixed(1),mean:+(4*s/p.length).toFixed(1),size:[w,h]}}"""
server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
report, wrong = {}, []

def go(p, name, **kw):
    thumb = kw.get('has_touch', False); r = report[name] = {}; bad = r['console'] = []; mine = r['wrong'] = []; n = [0]
    b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(**kw); page = c.new_page(); J = page.evaluate; cdp = c.new_cdp_session(page)
    page.on('console', lambda m: bad.append(m.text[:600]) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)[:600]))
    page.on('response', lambda q: bad.append(f'{q.status} {q.url}') if q.status >= 400 else None)
    def need(ok, what):
        if not ok: mine.append(what); wrong.append(name + ': ' + what); print('WRONG', name, what, flush=True)
    # A step that breaks is written down, and the next one is tried all the same.
    def step(f):
        try: f()
        except Exception as e: need(False, f'{f.__name__} stopped: {repr(e)[:400]}'); up()
    def shot(what):
        n[0] += 1; page.screenshot(path=str(out / f'{name}-{n[0]:02d}-{what}.png')); r.setdefault('pictures', {})[what] = {**J(BLACK), 'eye': J('()=>tour.eye()')}; print(name, what, flush=True)
    last = [0, 0]; held = [False]
    def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': q[0], 'y': q[1], 'id': 1} for q in pts]})
    def down(q):
        last[:] = q; held[0] = True
        if thumb: touch('touchStart', q)
        else: page.mouse.move(*q); page.mouse.down()
    def move(q):
        last[:] = q
        if thumb: touch('touchMove', q)
        else: page.mouse.move(*q)
    def up():
        if not held[0]: return
        held[0] = False
        if thumb: touch('touchEnd')
        else: page.mouse.up()
    def tap(q, wait=.9): down(q); time.sleep(.06); up(); time.sleep(wait)
    def pull(q, dx, dy, half=None):
        down(q); time.sleep(.1)
        for i in range(1, 25):
            move([q[0] + dx * i / 24, q[1] + dy * i / 24]); time.sleep(.03)
            if half and i == 14: shot(half)
        time.sleep(.8); up(); time.sleep(.6)
    def ahead(secs):
        if thumb:
            x, y = innerWidth / 2, innerHeight * .85; touch('touchStart', [x, y]); touch('touchMove', [x, y - 30]); touch('touchMove', [x, y - 56]); time.sleep(secs); touch('touchEnd')
        else: page.keyboard.down('KeyW'); time.sleep(secs); page.keyboard.up('KeyW')
        time.sleep(.6)
    def stand(what, wait=1.2): at = J('n=>tour.go(n)', what); time.sleep(wait); return at
    innerWidth, innerHeight = kw['viewport']['width'], kw['viewport']['height']
    t0 = time.time(); page.goto(URL + 'journey.html?review'); page.wait_for_function('window.app?.ready', timeout=90000); page.wait_for_function('!!app.game.hands.physics', timeout=60000); r['seconds to the first picture'] = round(time.time() - t0, 1)
    page.evaluate("()=>{window.tour=" + tour + "({game:app.game})}"); time.sleep(2)
    r['card'] = J("()=>{const g=app.game.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}"); r['light'] = J('()=>[app.game.journey.now.light,app.game.journey.now.hour]'); r['gaps'] = J('()=>tour.gaps()')
    frames = r['frames'] = {}; card = r['with the card waited for'] = {}

    def outside():
        shot('first view'); frames['first view'] = J(FRAMES, 180); card['first view'] = J(CARD, 40)
        r['flat stone'] = stand('first', .8); shot('flat stone'); stand('stone'); shot('from below')
        stand('passage'); shot('passage'); frames['passage'] = J(FRAMES, 180); card['passage'] = J(CARD, 40)
        J("n=>{window.walked=null;(" + FRAMES + ")(n).then(v=>walked=v)}", 200); ahead(3.2); page.wait_for_function('!!window.walked', timeout=20000); frames['down the passage on foot'] = J('()=>walked'); r['down the passage on foot'] = J('()=>[app.game.walk.data.x,app.game.walk.data.z]')
        need(r['down the passage on foot'][1] < -1.5, 'nobody comes down the passage'); shot('in the passage')

    def passage_door():
        d = 'F.pass.door'; stand(d); shot('passage door shut'); q = J('i=>tour.board(i)', d)
        # A thumb on bare boards looks round or walks. One tap sends the door all the
        # way, and 46 kg take their time. A second one past the middle would shut it.
        if thumb: touch('touchStart', q); time.sleep(.06); touch('touchEnd'); time.sleep(1.5); shot('passage door in the hand'); time.sleep(4.5)
        else: pull(q, 0, -230, 'passage door in the hand')
        r[d] = [J('i=>tour.angle(i)', d), *J('i=>tour.share(i)', d)]
        shot('passage door open'); need(r[d][0] > 60 and r[d][1] > .6 and abs(r[d][2] - r[d][0]) < 4, f'the passage door: {r[d]}')
        ahead(1.6); time.sleep(2.5); at = J('()=>{const {x,z,room}=app.game.walk.data;return [x,z,room]}'); r['through it'] = at; need(at[2] == 'F.up', f'nobody gets into the small cabin: {at}'); shot('inside faggio, from the door')

    # The fog is gone by noon, and there is a sun.
    def noon():
        stand('faggio', 4); shot('inside faggio in the fog'); r['noon'] = J("()=>tour.later(15)"); need(r['noon'][0] == 'morning' and r['noon'][1] > 12.5, f"no noon: {r['noon']}")
        stand('first', 1.5); shot('first view, clear'); frames['first view, clear'] = J(FRAMES, 180); card['first view, clear'] = J(CARD, 40); stand('stone'); shot('from below, clear'); stand('passage'); shot('passage, clear')

    def faggio():
        stand('faggio', 4); shot('inside faggio by day'); frames['inside faggio'] = J(FRAMES, 180); card['inside faggio'] = J(CARD, 40)
        stand('roof', 3); shot('under the roof'); r['slab'] = J("()=>tour.slab('F.slab.258')"); time.sleep(.5); tap(J("()=>tour.see('F.slab.258')")); held = J("()=>app.game.hands.held?.id"); need(held == 'F.slab.258', f'the slab of the roof is not taken, but {held}'); shot('roof slab in the hand')
        J('()=>tour.stand([-5.2,-3.6,-.75],[-5.9,-.75,-4.6])'); time.sleep(.5); q = [innerWidth / 2, innerHeight / 2]; tap(q); need(not J("()=>!!app.game.hands.held"), 'the roof slab is not laid down'); stand('roof', 3); shot('one slab less in the roof'); r['gaps, one slab less'] = J('()=>tour.gaps()')
        J("()=>app.game.hands.giveBack(app.game.hands.get('F.slab.258'))"); time.sleep(.4); r['gaps, slab back'] = J('()=>tour.gaps()'); need(r['gaps, slab back'] == r['gaps'], 'the roof is another one after the slab is back')

    def field_door():
        d = 'S.field.door'; stand(d)
        for k in range(3):
            if J('i=>tour.angle(i)', d) > 70: break
            q = J('i=>tour.board(i)', d); q = [min(max(q[0], 12), innerWidth - 12), q[1]]; pull(q, 70 if thumb else 230, 230)
        r[d] = [J('i=>tour.angle(i)', d), *J('i=>tour.share(i)', d)]; need(r[d][0] > 60, f'the field door: {r[d]}'); shot('field door open')

    def cup():
        J("(wall)=>{window.b=" + bench + "({game:app.game,wall})}", WALL); time.sleep(2.5); J('()=>b.face(b.mid(b.cup))'); time.sleep(.4); shot('cup, heap and plank'); tap(J("()=>b.at('try cup')")); need(J("()=>b.state('try cup').held"), 'the cup is not taken'); ahead(.7); shot('cup carried')
        stand('seat', .7); q = J('()=>{const e=tour.at.seat[1];return tour.on(app.game.camera.position.clone().set(...e))}'); down(q); time.sleep(.6); shot('cup held out over the bench'); up(); time.sleep(1.2); s = r['cup'] = J("()=>b.state('try cup')"); need(not s['held'] and s['state'] == 'lying' and abs(s['p'][1] - .36) < .03, f'the cup is not on the bench: {s}'); shot('cup on the bench')

    # A flick lasts milliseconds, and a script on a busy machine may be slower
    # than any hand. So the page writes down when its events came.
    def flick():
        if thumb: return
        # The cup stands on the bench, and one takes it from where one put it down.
        stand('seat', .7); tap(J("()=>b.at('try cup')")); need(J("()=>b.state('try cup').held"), 'the cup is not taken from the bench'); J("()=>{const e=app.game.camera.position;b.look(e.x,e.z,b.grass(5,1));window.seen=[];for(const k of ['pointerdown','pointermove','pointerup'])document.querySelector('#view').addEventListener(k,e=>seen.push([e.timeStamp,e.clientX,e.clientY]),true)}"); time.sleep(.5)
        q = J("()=>b.at('try cup')"); page.mouse.move(*q); page.mouse.down()
        for i in range(1, 5): page.mouse.move(q[0] - 17 * i, q[1] - 70 * i)
        page.mouse.up(); time.sleep(2.5); s = J("()=>b.state('try cup')"); l = J('()=>seen'); e = l[-1]; k = next(v for v in l if v[0] >= e[0] - 80); fast = ((k[1] - e[1]) ** 2 + (k[2] - e[2]) ** 2) ** .5 / innerHeight / .08
        r['flick'] = {'heights a second': round(fast, 2), 'held': s['held'], 'still': s['still'], 'metres': J('p=>app.game.camera.position.distanceTo({x:p[0],y:p[1],z:p[2]})', s['p'])}; need(fast < 1.3 or not s['held'] and r['flick']['metres'] > 2.2, f"the flick does not throw: {r['flick']}"); shot('after the flick')

    def slab():
        J('()=>b.face(b.heap.top.root.position)'); time.sleep(.4); tap(J('()=>b.on(b.heap.top.root.position)')); i = J('()=>app.game.hands.held?.id'); need(bool(i), 'no slab is taken from the heap'); shot('slab in the hand')
        J('()=>b.face(b.wall(.4))'); time.sleep(.4); q = J('()=>b.on(b.wall(.4))'); down(q)
        for k in range(10): move([q[0] + k, q[1]]); time.sleep(.05)
        time.sleep(.9); shot('slab held out at the wall'); up(); time.sleep(1.5); s = r['slab at the wall'] = J('i=>b.state(i)', i); need(s['state'] == 'leaning' and s['still'], f'the slab does not lean: {s}'); shot('slab leans')
        J("()=>{const p=b.hands.get('" + str(i) + "').root.position;tour.stand([p.x+1.3,p.z+.9],p.toArray())}"); time.sleep(.6); shot('slab leans, from the side'); frames['before the slab'] = J(FRAMES, 120)

    def evening():
        r['evening'] = J("()=>tour.later(275)"); stand('first'); shot('evening'); r['blue'] = J("()=>tour.later(60)"); at = J("()=>{tour.go('sole');return tour.lamp.place()}"); r['lantern'] = at
        stand('brow', 3); shot('blue hour from the brow'); frames['blue hour from the brow'] = J(FRAMES, 180); card['blue hour from the brow'] = J(CARD, 40); need(r['blue'][0] == 'blue', f"no blue hour: {r['blue']}")
        stand('lit', 2); shot('blue hour, the lit door'); r['night'] = J("()=>tour.later(140)"); need(r['night'][0] == 'night', f"no night: {r['night']}")
        stand('sole', .3); J('()=>tour.lamp.place()'); time.sleep(5); shot('inside sole with the lantern at night'); frames['inside sole at night'] = J(FRAMES, 180); card['inside sole at night'] = J(CARD, 40)
        stand('lit', 3); shot('night, the lit door')

    for f in (outside, passage_door, noon, faggio, field_door, cup, flick, slab, evening): step(f)
    need(J("document.body.innerText.trim()") == '', 'there are words on the screen'); need(not bad, f'the console says {bad[:4]}'); b.close()

with sync_playwright() as p:
    try:
        for _ in range(150):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        go(p, 'desk', viewport={'width': 1280, 'height': 720})
        go(p, 'thumb', viewport={'width': 390, 'height': 844}, device_scale_factor=3, has_touch=True, is_mobile=True)
    except Exception as e: wrong.append('stopped: ' + repr(e)[:800])
    finally: server.terminate()
report['wrong'] = wrong; (out / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf8', newline='\n')
print(json.dumps(report, indent=1)); print(f'{len(wrong)} wrong' if wrong else 'The parts fit in the browser'); sys.exit(bool(wrong))
