"""The light trial in a real browser: a picture of every moment, the numbers
read back from it, the pictures each program looks at, and what it costs.
python tests/dark/look.py <folder for pictures> [moments ...]. It builds the
page, starts its own server and ends by itself."""
import base64, functools, http.server, json, subprocess, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).resolve().parent
root = here.parent.parent
PORT = 52726
FOLDER = root / 'dist-journey' / 'dark'
ARGS = ['--use-angle=d3d11', '--enable-gpu', '--enable-webgl-developer-extensions']

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()

class Server(http.server.ThreadingHTTPServer): request_queue_size = 64

def serve(port=PORT):
    s = Server(('127.0.0.1', port), functools.partial(Quiet, directory=str(FOLDER)))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

def build(): subprocess.run(['node', str(here / 'build.mjs')], check=True)

def open_page(p, query='', port=PORT):
    b = p.chromium.launch(headless=True, channel='msedge', args=ARGS); page = b.new_page(viewport={'width': 1280, 'height': 720}); page.logs = []
    page.on('console', lambda m: page.logs.append(m.text[:1500]) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: page.logs.append('ERROR ' + str(e)[:1500]))
    page.set_default_timeout(240000); page.goto(f'http://127.0.0.1:{port}/{query}'); page.wait_for_function('window.dark')
    for _ in range(3):
        if not (gone := page.evaluate('()=>dark.missing')): return b, page
        page.reload(); page.wait_for_function('window.dark')
    raise SystemExit(f'These pictures did not arrive: {gone}')

def save(out, name, uri): (out / f'{name}.jpg').write_bytes(base64.b64decode(uri.split(',')[1]))

def moment(page, out, name):
    r = page.evaluate('n=>dark.moment(n)', name); save(out, name, r['picture']); return r['numbers']

def walk(page, out, name):
    got = {}
    for t, n, uri in page.evaluate('n=>dark.walk(n)', name): uri and save(out, f'{name}-{t}', uri); got[t] = n
    return got

if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); want = sys.argv[2:]; report = {}
    build(); server = serve()
    with sync_playwright() as p:
        b, page = open_page(p)
        report['card'] = page.evaluate("()=>{const g=dark.gl,e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}")
        for n in page.evaluate('()=>dark.names'):
            if not want or n in want: report[n] = moment(page, out, n)
        for n in page.evaluate('()=>dark.walks'):
            if not want or n in want: report[n] = walk(page, out, n)
        report['units'] = page.evaluate('()=>dark.units()'); report['console'] = page.logs
        b.close()
    server.shutdown(); (out / 'numbers.json').write_text(json.dumps(report, indent=1)); print(json.dumps(report, indent=1))
