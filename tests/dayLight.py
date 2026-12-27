"""The light of the new page in a real browser: small pictures of many places in
a few minutes, how bright they are, and what the page does in its first moments.
python tests/dayLight.py <folder> [list.json] [minutes to stay open]. Builds the
page, starts its own server and ends by itself. While it stays open it draws
every list that is put into <folder>/ask/, on a page built anew. A size with
@join behind it is drawn on the page in dist-journey/join/, where a trial of all
lanes together may lie."""
import base64, functools, http.server, json, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).resolve().parent; root = here.parent; sys.path.insert(0, str(here / 'stub'))
from lightStart import moments
out = Path(sys.argv[1]).resolve(); ask = out / 'ask'; ask.mkdir(parents=True, exist_ok=True)
LIST = Path(sys.argv[2]) if len(sys.argv) > 2 else here / 'stub' / 'lightLooks.json'
STAY = float(sys.argv[3]) if len(sys.argv) > 3 else 0
JOIN = root / 'dist-journey' / 'join'; start = time.time()
tools = (here / 'stub' / 'lightTools.js').read_text(encoding='utf8').strip(); tour = (here / 'stub' / 'tour.js').read_text(encoding='utf8').strip()
SIZES = {'desk': dict(viewport={'width': 1280, 'height': 720}), 'small': dict(viewport={'width': 640, 'height': 360}), 'phone': dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
# Every call of a frame is timed from the first one on: hitches at the start
# are what this page is judged by.
TIMES = """(()=>{const all=window.__frames=[],raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);all.push([+a.toFixed(0),+(performance.now()-a).toFixed(1)])})})()"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    # What was not built lies in public/.
    def translate_path(self, path):
        got = super().translate_path(path); return got if Path(got).exists() else got.replace(str(Path('dist-journey') / 'light'), 'public', 1) if self.directory.startswith(str(root)) else got
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
class Server(http.server.ThreadingHTTPServer): request_queue_size = 64

def build(joined=False):
    at = JOIN if joined else root; subprocess.run(['node', '--max-old-space-size=2048', str(at / 'tests' / 'stub' / 'lightBuild.mjs')], check=True, cwd=at)
def site(at):
    s = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=str(at / 'dist-journey' / 'light'))); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
def builds(want):
    kinds = ' '.join([*want, want.get('start', '')]).split()
    for j in (False, True):
        if any(('@join' in k) == j for k in kinds if k != 'start'): build(j)

def draw(browser, want, port, folder):
    folder.mkdir(parents=True, exist_ok=True); report = {}
    for size, looks in want.items():
        # {"start": "desk"} times the first moments of the page instead.
        if size == 'start':
            for k in looks.split():
                print('== first moments', k, flush=True)
                try: report['start ' + k] = moments(browser, port['@join' in k], SIZES[k.split('@')[0]])
                except Exception as e: report['start ' + k] = {'broken': str(e)[:900]}; print('STOPPED', str(e)[:300], flush=True)
            continue
        c = browser.new_context(**SIZES[size.split('@')[0]]); page = c.new_page(); page.set_default_timeout(90000); bad = []
        page.on('console', lambda m: bad.append(m.text[:3000]) if m.type in ('error', 'warning') else None); page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)[:1500]))
        page.add_init_script(TIMES); t0 = time.time(); r = report[size] = {'console': bad, 'looks': {}}
        try:
            page.goto(f'http://127.0.0.1:{port['@join' in size]}/journey.html?review'); page.wait_for_function('window.app?.ready'); r['seconds'] = round(time.time() - t0, 1)
            page.evaluate('()=>{window.tour=' + tour + '({game:app.game});window.look=' + tools + '({game:app.game,tour})}')
            r['card'] = page.evaluate('()=>look.card()')
            for name, how in looks.items():
                try:
                    a = time.time(); got = page.evaluate('([n,h])=>look.take(n,h)', [name, how])
                    for k, uri in got.pop('pictures').items(): (folder / f'{size}-{name}{k}.jpg').write_bytes(base64.b64decode(uri.split(',')[1]))
                    got['seconds'] = round(time.time() - a, 1); r['looks'][name] = got; print(size, name, json.dumps(got), flush=True) if name != next(iter(looks)) else print(size, r['seconds'], 's to the first picture', name, json.dumps(got), bad[:3], flush=True)
                except Exception as e: r['looks'][name] = {'broken': str(e)[:900]}; print(size, name, 'BROKEN', str(e)[:900], flush=True)
        except Exception as e: r['stopped'] = str(e)[:900]; print(size, 'STOPPED', str(e)[:900], bad[:3], flush=True)
        c.close()
    (folder / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf8', newline='\n'); return report

if __name__ == '__main__':
    first = json.loads(LIST.read_text(encoding='utf8')); builds(first); servers = [site(root), site(JOIN)]; port = [s.server_address[1] for s in servers]
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
        (out / 'open').write_text(str(port)); draw(b, first, port, out)
        while time.time() - start < STAY * 60:
            for f in sorted(ask.glob('*.json')):
                try:
                    want = json.loads(f.read_text(encoding='utf8')); f.rename(f.with_suffix('.taken')); builds(want); draw(b, want, port, out / f.stem); (out / f.stem / 'done').write_text('')
                except Exception as e: print('ASK', f.name, repr(e)[:600], flush=True); f.exists() and f.rename(f.with_suffix('.broken'))
            time.sleep(.4)
        b.close()
    (out / 'open').unlink(missing_ok=True); [s.shutdown() for s in servers]; print(f'{time.time() - start:.0f} s')
