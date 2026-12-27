"""What the page does in its first moments, with real keys and a real mouse: the
longest frames, and which functions they were spent in."""
import json, time
from pathlib import Path
WATCH = """(()=>{const all=window.__frames=[],long=window.__long=[],raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);all.push([+a.toFixed(1),+(performance.now()-a).toFixed(1)])});
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())long.push([+e.startTime.toFixed(1),+e.duration.toFixed(1)])}).observe({entryTypes:['longtask']})}catch{}})()"""

# Where the time of one stretch went: every function with all it calls.
def spent(profile, a, b, origin):
    nodes = {n['id']: n for n in profile['nodes']}; up = {}
    for n in profile['nodes']:
        for c in n.get('children', []): up[c] = n['id']
    t = profile['startTime']; sums = {}
    for i, d in zip(profile['samples'], profile['timeDeltas']):
        t += d; at = (t - profile['startTime']) / 1000 + origin
        if at < a or at > b: continue
        seen = set()
        while i in nodes:
            f = nodes[i]['callFrame']; k = f"{f['functionName'] or '-'}:{f['lineNumber'] + 1}"
            if k not in seen: seen.add(k); sums[k] = sums.get(k, 0) + d / 1000
            if i not in up: break
            i = up[i]
    return [f'{k} {v:.0f}' for k, v in sorted(sums.items(), key=lambda q: -q[1]) if v > 2 and not k.startswith(('(root)', '(idle)'))][:26]

def moments(browser, port, size):
    c = browser.new_context(**size); page = c.new_page(); page.set_default_timeout(120000); J = page.evaluate; cdp = c.new_cdp_session(page); thumb = size.get('has_touch', False)
    page.add_init_script(WATCH); out = {}; bad = out['console'] = []
    page.on('console', lambda m: bad.append(m.text[:1500]) if m.type in ('error', 'warning') else None); page.on('pageerror', lambda e: (bad.append('ERROR ' + str(e)[:900]), len(bad) < 4 and print('ERROR', str(e)[:300], flush=True)))
    def part(name, act):
        cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500}); a = J('performance.now()'); cdp.send('Profiler.start'); b = J('performance.now()'); act()
        end = J('performance.now()'); p = cdp.send('Profiler.stop')['profile']; frames = [f for f in J('window.__frames') if f[0] >= a]; long = [f for f in J('window.__long') if f[0] >= a - 5]
        frames.sort(key=lambda f: -f[1]); worst = max([*frames[:1], *long], key=lambda f: f[1], default=[0, 0])
        out[name] = {'frames': len(frames), 'worst': [f[1] for f in frames[:6]], 'long tasks': sorted([f[1] for f in long], reverse=True)[:5], 'in the worst': spent(p, worst[0], worst[0] + worst[1], (a + b) / 2)}
        print(name, out[name]['frames'], out[name]['worst'], out[name]['long tasks'], out[name]['in the worst'][:9], flush=True)
    def load(reload=False):
        t = time.time(); page.reload() if reload else page.goto(f'http://127.0.0.1:{port}/journey.html?review'); page.wait_for_function('window.app?.ready', timeout=60000); out['ready after' + (' a reload' if reload else '')] = round(time.time() - t, 2)
    cdp.send('Profiler.enable')
    load(); part('the two seconds after', lambda: time.sleep(2))
    def walk(s=1.6):
        if thumb:
            w, h = size['viewport']['width'] / 2, size['viewport']['height'] * .85
            for k, y in (('touchStart', h), ('touchMove', h - 30), ('touchMove', h - 56)): cdp.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': w, 'y': y, 'id': 1}]})
            time.sleep(s); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else: page.keyboard.down('KeyW'); time.sleep(s); page.keyboard.up('KeyW')
    part('first steps', walk)
    J('()=>{window.tour=' + (Path(__file__).parent / 'tour.js').read_text(encoding='utf8').strip() + '({game:app.game})}')
    part('to the yard', lambda: (J("()=>tour.go('passage')"), time.sleep(1.5))); part('steps in the yard', walk)
    def door():
        J("()=>tour.go('F.pass.door')"); time.sleep(.6); x, y = J("()=>tour.board('F.pass.door')")
        if thumb:
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]}); time.sleep(.1)
            for i in range(1, 25): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y - 230 * i / 24, 'id': 1}]}); time.sleep(.03)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            page.mouse.move(x, y); page.mouse.down(); time.sleep(.1)
            for i in range(1, 25): page.mouse.move(x, y - 230 * i / 24); time.sleep(.03)
            page.mouse.up()
    part('first door', door); part('through it', walk); part('the sun comes out', lambda: J('()=>tour.later(15)')); part('noon in the room', lambda: time.sleep(1.5))
    part('a lamp', lambda: (J("()=>{tour.lamp.place()}"), time.sleep(1.2)))
    load(True); part('two seconds after a reload', lambda: time.sleep(2)); part('steps after a reload', walk)
    out['steady'] = J("""()=>new Promise(r=>{const t=[];let b=performance.now(),n=0;const g=app.game.renderer.getContext(),p=new Uint8Array(4);const f=()=>{const a=performance.now();app.game.render();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);t.push(performance.now()-a);if(++n<40)requestAnimationFrame(f);else{t.sort((x,y)=>x-y);r({median:+t[20].toFixed(1),p90:+t[36].toFixed(1)})}};requestAnimationFrame(f)})""")
    c.close(); return out
