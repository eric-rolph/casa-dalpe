"""One look at the toys in a real browser, desktop and phone, with real input.
python tests/toys/look.py <folder for pictures>. Starts its own server."""
import json, math, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).resolve().parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PORT = '52661'
URL = f'http://127.0.0.1:{PORT}/'
server = subprocess.Popen(['node', str(here / 'serve.mjs')], env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE)
report = {}
JS_AT = """([x,y,z])=>{const c=toys.R.camera,v=c.position.clone().set(x,y,z);c.updateMatrixWorld();v.project(c);const b=document.querySelector('canvas').getBoundingClientRect();return [(v.x+1)/2*b.width,(1-v.y)/2*b.height]}"""
# The lowest open place in the hole, and the stone of the heap that fits it best
# by its length: seen, with none on top of it.
JS_STONE = """()=>{const R=toys.R,B=R.toys.stones,ray=p=>{const c=R.camera,v=p.clone().project(c);return R.ray((v.x+1)/2,(1-v.y)/2)};const p=[.12,.16,.22,.3].map(w=>B.open(w)).find(p=>p),w=p.b-p.a;const s=B.stones.filter(o=>o.where==='heap'&&o.bay===B.bay&&!B.covered(o)&&B.pick(ray(o.mesh.position))?.stone===o&&o.s.size.x<w+.01);s.sort((a,b)=>b.s.size.x-a.s.size.x);const o=s[0];return {id:o.id,p:o.mesh.position.toArray(),to:[p.a+(w-o.s.size.x<.05?w/2:o.s.size.x/2+.002),p.y,.03],mass:o.s.mass}}"""
JS_CHIP = """()=>{const B=toys.R.toys.stones;const c=B.chips.filter(c=>c.where==='floor'&&c.bay===B.bay).sort((a,b)=>b.thick-a.thick)[0];return c.mesh.position.toArray()}"""
JS_LAID = """id=>{const o=toys.R.toys.stones.stones.find(o=>o.id===id);return {where:o.where,give:+(o.give*1000).toFixed(2),quiet:o.quiet,x:o.x,y:o.k?.h,z:o.z,w:o.s.size.x}}"""
FRAMES = """n=>new Promise(r=>{const t=[];let b=performance.now();const f=()=>{const a=performance.now();t.push(a-b);b=a;if(t.length<n)requestAnimationFrame(f);else{t.sort((x,y)=>x-y);const g=toys.renderer.info.render;r({median:+t[n>>1].toFixed(1),p95:+t[Math.floor(n*.95)].toFixed(1),worst:+t[n-1].toFixed(1),calls:g.calls,triangles:g.triangles})}};requestAnimationFrame(f)})"""
COST = """()=>{const {R,renderer}=toys,gl=renderer.getContext(),t=[],p=new Uint8Array(4);let j=0;for(let i=0;i<40;i++){const a=performance.now();R.tick(1/60);j+=performance.now()-a;renderer.render(R.scene,R.camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);t.push(performance.now()-a)}t.sort((x,y)=>x-y);return {js:+(j/40).toFixed(2),all:+t[20].toFixed(2)}}"""

def visit(p, name, **kw):
    b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(**kw); page = c.new_page(); bad = []
    page.on('console', lambda m: bad.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)))
    page.goto(URL); page.wait_for_function('window.toys', timeout=60000); time.sleep(2.5)
    r = report[name] = {'console': bad}
    return b, c, page, r

with sync_playwright() as p:
    try:
        for _ in range(100):
            try: urllib.request.urlopen(URL, timeout=1); break
            except Exception: time.sleep(.2)
        # ── Mouse ──
        b, c, page, r = visit(p, 'desktop', viewport={'width': 1280, 'height': 720})
        m = page.mouse; at = lambda *v: page.evaluate(JS_AT, list(v)); shot = lambda n: page.screenshot(path=str(out / f'web-{n}.png'))
        r['gpu'] = page.evaluate("()=>{const g=toys.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}")
        shot('stones0'); r['stones'] = page.evaluate(FRAMES, 120)
        s = page.evaluate(JS_STONE); x, y = at(*s['p']); m.move(x, y, steps=8); m.down(); time.sleep(.06); m.up(); time.sleep(.45); shot('stones1')
        turn = "()=>toys.R.toys.stones.held?.turn"; t0 = page.evaluate(turn); m.wheel(0, 100); time.sleep(.4); r['one notch turns it by'] = (page.evaluate(turn) or 0) - (t0 or 0); m.wheel(0, -100); time.sleep(.4)
        page.keyboard.press('f'); time.sleep(.5); shot('stones1f'); m.click(x, y, button='right'); time.sleep(.5)
        x, y = at(*s['to']); m.move(x, y, steps=14); time.sleep(.2); shot('stones2'); r['cursor'] = page.evaluate("()=>document.querySelector('canvas').style.cursor"); m.down(); time.sleep(.06); m.up()
        for i in range(4): time.sleep(.16); shot(f'stones3{i}')
        time.sleep(1.6); shot('stones4')
        r['laid'] = l = page.evaluate(JS_LAID, s['id'])
        if l['where'] == 'wall' and not l['quiet']:
            x, y = at(*page.evaluate(JS_CHIP)); m.move(x, y, steps=8); m.down(); time.sleep(.06); m.up(); time.sleep(.7); shot('stones5')
            x, y = at(l['x'] - l['w'] * .36, l['y'], l['z'] + .15); m.move(x, y, steps=10); time.sleep(.6); shot('stones6'); m.down(); time.sleep(.06); m.up(); time.sleep(1.4); shot('stones7'); r['with a chip'] = page.evaluate(JS_LAID, s['id'])
        r['cost stones'] = page.evaluate(COST)
        page.click('[data-to=broom]'); time.sleep(.5); x, y = at(-40, 0, .9); m.move(x, y); m.down(); time.sleep(.3)
        for i in range(16):
            x, y = at(-40, 0, .9 - 1.0 * i / 15); m.move(x, y); time.sleep(.03)
        shot('broom1'); m.up(); time.sleep(.5); shot('broom2'); r['leaves out'] = page.evaluate("()=>toys.R.toys.broom.out"); r['leaves there'] = page.evaluate("()=>toys.R.toys.broom.leaves.filter(l=>l.x===l.x).length"); r['broom'] = page.evaluate(FRAMES, 120); r['cost broom'] = page.evaluate(COST)
        page.click('[data-to=door]'); time.sleep(.5); shot('door0')
        e = page.evaluate("()=>toys.R.toys.door.s.e"); x, y = at(-60 + e + .6, 1.0, -.5); m.move(x, y); m.down(); time.sleep(1.0); shot('door1')
        for i in range(110):
            e, yy = page.evaluate("()=>[toys.R.toys.door.s.e,toys.R.toys.door.s.y]")
            if e < .04: break
            x -= 7; m.move(x, y); time.sleep(.03)
        shot('door2')
        for i in range(38): y -= 4; m.move(x, y); time.sleep(.03)
        time.sleep(1.2); shot('door3'); m.up(); time.sleep(.8); shot('door4')
        r['door'] = page.evaluate("()=>{const s=toys.R.toys.door.s;return {state:s.state,e:s.e,a:s.a}}"); r['frames door'] = page.evaluate(FRAMES, 120)
        b.close()
        # ── A thumb ──
        b, c, page, r = visit(p, 'phone', viewport={'width': 390, 'height': 844}, device_scale_factor=3, has_touch=True, is_mobile=True)
        cdp = c.new_cdp_session(page); at = lambda *v: page.evaluate(JS_AT, list(v)); shot = lambda n: page.screenshot(path=str(out / f'thumb-{n}.png'))
        def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': q[0], 'y': q[1], 'id': i} for i, q in enumerate(pts)]})
        def tap(q): touch('touchStart', q); time.sleep(.06); touch('touchEnd')
        shot('stones0'); r['stones'] = page.evaluate(FRAMES, 120); r['cost stones'] = page.evaluate(COST)
        s = page.evaluate(JS_STONE); tap(at(*s['p'])); time.sleep(.6); shot('stones1')
        page.wait_for_function("()=>toys.R.toys.stones.phase==='carry'"); time.sleep(.9); held = page.evaluate("()=>{const h=toys.R.toys.stones.held;return h?{p:h.mesh.position.toArray(),turn:h.turn}:null}"); r['held'] = bool(held)
        if held:
            q = at(*held['p']); touch('touchStart', [q[0] + 40, q[1]])
            for i in range(1, 16): g = i / 15 * math.pi / 2; touch('touchMove', [q[0] + 40 * math.cos(g), q[1] + 40 * math.sin(g)]); time.sleep(.02)
            touch('touchEnd'); time.sleep(.2); r['thumb round, quarter clockwise turns the stone by'] = page.evaluate("()=>toys.R.toys.stones.held?.turn") - held['turn']; shot('stones2')
            t0 = page.evaluate("()=>toys.R.toys.stones.held?.turn"); touch('touchStart', [120, 600]); touch('touchStart', [120, 600], [220, 600])
            for i in range(1, 12): g = i / 11 * .8; touch('touchMove', [120, 600], [120 + 100 * math.cos(g), 600 + 100 * math.sin(g)]); time.sleep(.02)
            touch('touchEnd'); r['second finger, .8 clockwise turns it by'] = (page.evaluate("()=>toys.R.toys.stones.held?.turn") or 0) - (t0 or 0)
        tap(at(*s['to'])); time.sleep(2.4); shot('stones3')
        r['laid'] = page.evaluate(JS_LAID, s['id'])
        tap([page.viewport_size['width'] / 2, 30]); time.sleep(.5); q = at(-40, 0, .8); touch('touchStart', q); time.sleep(.3)
        for i in range(16): touch('touchMove', at(-40, 0, .8 - 1.0 * i / 15)); time.sleep(.02)
        shot('broom1'); touch('touchEnd'); time.sleep(.4); r['place'] = page.evaluate("()=>toys.R.toy.name"); r['broom'] = page.evaluate(FRAMES, 120)
        page.tap('[data-to=door]'); time.sleep(.6); shot('door0'); b.close()
    finally:
        server.terminate()
(out / 'web.json').write_text(json.dumps(report, indent=1)); print(json.dumps(report, indent=1))
