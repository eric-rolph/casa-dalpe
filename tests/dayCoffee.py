"""The coffee of the new page in a real browser: a finger makes it from the crate
to the last sip, with pictures from the eye and from close by.
python tests/dayCoffee.py <folder> [play.json] [minutes to stay open]. A play is
{"desk" or "phone": [[name, script], ...]}; a script gets game, c (see
stub/coffeeTools.js) and pics, an object for its pictures. While it stays open
it plays every list that is put into <folder>/ask/, on a page built anew."""
import base64, functools, http.server, json, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).resolve().parent; root = here.parent
out = Path(sys.argv[1]).resolve(); ask = out / 'ask'; ask.mkdir(parents=True, exist_ok=True)
PLAY = Path(sys.argv[2]) if len(sys.argv) > 2 else out / 'play.json'
if len(sys.argv) < 3: subprocess.run([sys.executable, str(here / 'stub' / 'coffeePlay.py'), str(PLAY)], check=True)
STAY = float(sys.argv[3]) if len(sys.argv) > 3 else 0
SITE = root / 'dist-journey' / 'coffee'; start = time.time()
SIZES = {'desk': dict(viewport={'width': 1280, 'height': 720}), 'phone': dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
class Server(http.server.ThreadingHTTPServer): request_queue_size = 64

def build(): subprocess.run(['node', '--max-old-space-size=2048', str(here / 'stub' / 'coffeeBuild.mjs')], check=True, cwd=root)

def play(browser, want, port, folder):
    folder.mkdir(parents=True, exist_ok=True); report = {}; tools = (here / 'stub' / 'coffeeTools.js').read_text(encoding='utf8').strip()
    for size, steps in want.items():
        c = browser.new_context(**SIZES[size]); page = c.new_page(); page.set_default_timeout(120000); bad = []
        page.on('console', lambda m: bad.append(m.text[:3000]) if m.type in ('error', 'warning') else None); page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)[:1500]))
        # Whatever goes to the loudspeaker can be written down as well.
        page.add_init_script('{const to=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...r){if(d instanceof AudioDestinationNode)window.speaker=this;return to.call(this,d,...r)}}')
        t0 = time.time(); r = report[size] = {'console': bad, 'steps': {}}
        try:
            page.goto(f'http://127.0.0.1:{port}/journey.html?review'); page.wait_for_function('window.app?.ready&&app.game.hands.physics'); r['seconds'] = round(time.time() - t0, 1)
            page.evaluate('()=>{window.c=' + tools + '({game:app.game})}'); r['card'] = page.evaluate('()=>c.card()')
            for name, script in steps:
                try:
                    a = time.time(); got = page.evaluate('async s=>{const pics={};const said=await (new Function("game","c","pics","return (async()=>{"+s+"})()"))(app.game,c,pics);return {pics,said:said??null}}', script)
                    for k, uri in got['pics'].items(): (folder / f"{size}-{name}{k}.{'wav' if uri.startswith('data:audio') else 'jpg'}").write_bytes(base64.b64decode(uri.split(',')[1]))
                    r['steps'][name] = got['said']; print(size, name, json.dumps(got['said']), f'{time.time() - a:.1f} s', flush=True)
                except Exception as e: r['steps'][name] = {'broken': str(e)[:900]}; print(size, name, 'BROKEN', str(e)[:900], flush=True)
        except Exception as e: r['stopped'] = str(e)[:900]; print(size, 'STOPPED', str(e)[:900], bad[:3], flush=True)
        print(size, 'console', bad[:6], flush=True); c.close()
    (folder / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf8', newline='\n'); return report

if __name__ == '__main__':
    build(); server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE))); threading.Thread(target=server.serve_forever, daemon=True).start(); port = server.server_address[1]
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'])
        (out / 'open').write_text(str(port)); play(b, json.loads(PLAY.read_text(encoding='utf8')), port, out)
        while time.time() - start < STAY * 60:
            for f in sorted(ask.glob('*.json')):
                try:
                    want = json.loads(f.read_text(encoding='utf8')); f.rename(f.with_suffix('.taken')); build(); play(b, want, port, out / f.stem); (out / f.stem / 'done').write_text('')
                except Exception as e: print('ASK', f.name, repr(e)[:600], flush=True); f.exists() and f.rename(f.with_suffix('.broken'))
            time.sleep(.4)
        b.close()
    (out / 'open').unlink(missing_ok=True); server.shutdown(); print(f'{time.time() - start:.0f} s')
