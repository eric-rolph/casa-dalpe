"""Fourteen places at four hours on the new page, and what they cost.
python tests/dayLand.py <folder for pictures> [port]. Starts and stops its own server."""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PORT = sys.argv[2] if len(sys.argv) > 2 else '52681'
URL = f'http://127.0.0.1:{PORT}/'
# Where one stands, at which height one looks for a floor, and what one looks at.
PLACES = {
 'car': [26, 50, 99, [20, 12.6, 34]], 'flat stone': [22, 41, 99, [-1.6, 1.2, -4.7]], 'second bend': [23, 15.5, 99, [-1.6, .4, -4.7]], 'corner stone': [-2.2, 2.4, 99, [.7, .9, -.6]],
 'passage foot': [-1.2, -9.4, 99, [-1, -.2, -2]], 'second stone': [18, -22, 99, [-1.4, -.4, -8.4]], 'hill room': [3.3, -.9, 0, [1.4, .9, -5.2]], 'small room': [-3.6, -6.2, -.75, [-6.6, .3, -3.2]],
 'valley room': [1.2, -8, 0, [2.6, 0, -6.4]], 'deep stable': [-.8, -5.9, 99, [.3, -1.5, -4.3]], 'other corner stone': [-.6, -1, 99, [-2.7, .4, -4.1]], 'steps': [-.7, -1.9, 99, [-.64, -1.9, -4.9]],
 'filled hole of Sole inside': [2.6, -4.2, 0, [2.25, 1.3, 0]], 'filled hole of Faggio inside': [-5.6, -4.4, -.75, [-3.25, 1.35, -4.62]]}
HOURS = {'1030': [1, 10.5, 'morning', 0], '1300': [1, 13, 'morning', .6], '1615': [1, 16.25, 'gold', 1.6], '1812': [1, 18.2, 'blue', 3.2]}
# From the two stones one looks through a longer lens: the middle of the picture.
MIDDLE = {'flat stone': {'x': 380, 'y': 230, 'width': 680, 'height': 440}, 'second stone': {'x': 380, 'y': 230, 'width': 680, 'height': 440}}
server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
report, wrong = {}, []
def need(ok, what):
    if not ok: wrong.append(what); print('WRONG', what)
# The clock is held at one hour. Everything else runs as it does for a player.
CLOCK = "([day,hour,light,at])=>{const j=app.game.journey,was=j.now;Object.defineProperty(j,'now',{configurable:true,value:{...was,day,hour,light,at}})}"
STAND = """([x,z,y,to])=>{const {walk}=app.game;walk.place(x,z,0,0,y);const d=walk.data,e=d.y+1.635,dx=to[0]-d.x,dz=to[2]-d.z;walk.place(x,z,Math.atan2(-dx,-dz),Math.atan2(to[1]-e,Math.hypot(dx,dz)),y);return [d.x,d.y,d.z]}"""
COST = "()=>{const r=app.game.renderer;r.info.autoReset=false;r.info.reset();r.shadowMap.needsUpdate=true;app.game.render();const all=[r.info.render.calls,r.info.render.triangles];r.info.reset();app.game.render();const one=[r.info.render.calls,r.info.render.triangles];r.info.autoReset=true;return {with_shadow:all,alone:one}}"
FRAMES = "n=>new Promise(r=>{const t=[];let b=performance.now();const f=()=>{const a=performance.now();t.push(a-b);b=a;if(t.length<n)requestAnimationFrame(f);else{t.sort((x,y)=>x-y);r({median:+t[n>>1].toFixed(1),p95:+t[Math.floor(n*.95)].toFixed(1)})}};requestAnimationFrame(f)})"
DEED = """()=>{const g=app.game,t=[];const go=d=>{const a=performance.now(),ok=g.store.deed(d);g.tick(.016);t.push(+(performance.now()-a).toFixed(1));return ok};const ok=[go({by:1,do:'close',slot:'S.valley.eye'})];for(let i=0;i<5;i++){ok.push(go({by:1,do:'open',slot:'S.valley.hay',size:[1,1.75],sill:.02,posts:true}));ok.push(go({by:1,do:'close',slot:'S.valley.hay'}))}ok.push(go({by:1,do:'open',slot:'S.valley.hay',size:[1,1.75],sill:.02,posts:true}));return {ok,ms:t}}"""
def visit(p, name, **kw):
    b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(**kw); page = c.new_page(); bad = []
    page.on('console', lambda m: bad.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)))
    page.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    t = time.time(); page.goto(URL + 'journey.html?review'); page.wait_for_function('window.app?.ready', timeout=90000)
    report[name] = {'console': bad, 'ready after': round(time.time() - t, 1)}; time.sleep(.6)
    return b, page, report[name], bad
with sync_playwright() as p:
    try:
        for _ in range(200):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        b, page, r, bad = visit(p, 'desktop', viewport={'width': 1440, 'height': 900})
        r['cost'] = {}
        for h, clock in HOURS.items():
            page.evaluate(CLOCK, clock)
            for n, (x, z, y, to) in PLACES.items():
                page.evaluate(STAND, [x, z, y, to]); time.sleep(2.2 if 'room' in n else .5); page.screenshot(path=str(out / f'{n}-{h}.png'), **({'clip': MIDDLE[n]} if n in MIDDLE else {}))
                if h == '1300': r['cost'][n] = page.evaluate(COST)
        r['frames'] = page.evaluate(FRAMES, 120)
        worst = max(c['alone'][0] for c in r['cost'].values()), max(c['alone'][1] for c in r['cost'].values()); r['worst view'] = worst
        need(worst[0] <= 450 and worst[1] <= 2500000, f'too much for one view: {worst}')
        # Under the open door, and a wall opened while one looks on.
        page.evaluate(CLOCK, HOURS['1300']); page.evaluate(STAND, [2.4, -6, 0, [2.25, .9, -9]]); time.sleep(2.2); page.screenshot(path=str(out / 'wall-before.png'))
        r['opening'] = page.evaluate(DEED); time.sleep(2.5); page.screenshot(path=str(out / 'wall-after.png'))
        page.evaluate(CLOCK, HOURS['1812']); page.evaluate(STAND, [22, 41, 99, [90, 0, -200]]); page.evaluate("()=>{const {walk}=app.game,o=app.game.find('Window across the valley').position,d=walk.data;walk.place(d.x,d.z,Math.atan2(d.x-o.x,d.z-o.z),Math.atan2(o.y-d.y-1.635,Math.hypot(o.x-d.x,o.z-d.z)),99)}"); time.sleep(.6); page.screenshot(path=str(out / 'lit-window.png')); need(page.evaluate("()=>app.game.find('Window across the valley').visible"), 'no light across the valley')
        need(all(v is True for v in r['opening']['ok']), 'a deed is refused'); t = sorted(r['opening']['ms']); need(t[len(t) // 2] < 16, f'an opening takes {t}')
        # With real lamps on the page: the joints of the two filled holes in the
        # blue hour, seen from the corner stones, a lantern in the room behind.
        r['doors in the hands'] = page.evaluate("()=>{const {hands}=app.game;return hands.hinge?['F.pass.door','S.field.door','S.in.door'].filter(id=>hands.get('hinge '+id)).length:'no hands yet'}")
        need(r['doors in the hands'] in (3, 'no hands yet'), 'a door is not in the hands')
        r['lamps'] = page.evaluate("()=>!!(window.lantern=app.game.lamps?.claim?.('test',1))")
        if r['lamps']:
            for n, lamp, (x, z), to in (('sole', [2.0, .35, -3], [-2.2, 2.4], [2.25, 1.3, 0]), ('faggio', [-5.2, .9, -4.7], [-.6, -1], [-2.7, 1.42, -4.62])):
                page.evaluate("p=>{lantern.at.set(...p)}", lamp)
                page.evaluate(STAND, [x, z, 99, to]); time.sleep(2.5); page.screenshot(path=str(out / f'joints {n}.png'), clip={'x': 480, 'y': 210, 'width': 480, 'height': 480}); page.screenshot(path=str(out / f'joints {n} wide.png'))
        need(not bad, f'the console says {bad[:4]}'); b.close()
        b, page, r, bad = visit(p, 'phone', viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        for h in ('1030', '1300'):
            page.evaluate(CLOCK, HOURS[h])
            for n in ('flat stone', 'corner stone', 'small room'): x, z, y, to = PLACES[n]; page.evaluate(STAND, [x, z, y, to]); time.sleep(1); page.screenshot(path=str(out / f'phone {n}-{h}.png'))
        r['cost'] = page.evaluate(COST); c = r['cost']['alone']; need(c[0] <= 200 and c[1] <= 600000, f'too much for a phone: {c}'); r['frames'] = page.evaluate(FRAMES, 90); need(not bad, f'the console says {bad[:4]}'); b.close()
    except Exception as e:
        wrong.append('STOPPED: ' + repr(e)[:600])
    finally:
        server.terminate()
report['wrong'] = wrong
(out / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf8')
print(json.dumps(report, indent=1)); print('FAILED' if wrong else 'PASSED'); sys.exit(1 if wrong else 0)
