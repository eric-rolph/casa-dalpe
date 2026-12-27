"""The scenes of films.js in a real browser, 1280x720 and 390x844 with a thumb.
python tests/toys/film.py <folder> [film ...]. Every picture as it was drawn,
one folder for each film. Starts its own server."""
import base64, os, re, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).resolve().parent
out = Path(sys.argv[1]); names = sys.argv[2:] or re.findall(r'^ (\w+)\(P,snap,all\)', (here / 'films.js').read_text(encoding='utf8'), re.M)
PORT = '52662'; URL = f'http://127.0.0.1:{PORT}/'
server = subprocess.Popen(['node', str(here / 'serve.mjs')], env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE)
wrong = 0
try:
    for _ in range(100):
        try: urllib.request.urlopen(URL, timeout=1); break
        except Exception: time.sleep(.2)
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, channel='msedge', args=['--use-angle=d3d11', '--enable-gpu'])
        for kind, kw in (('wide', {'viewport': {'width': 1280, 'height': 720}}), ('phone', {'viewport': {'width': 390, 'height': 844}, 'device_scale_factor': 2, 'has_touch': True, 'is_mobile': True})):
            c = b.new_context(**kw)
            for name in names:
                page = c.new_page(); bad = []
                page.on('console', lambda m: bad.append(m.text) if m.type in ('error', 'warning') else None); page.on('pageerror', lambda e: bad.append('ERROR ' + str(e)))
                t = time.time(); page.goto(URL + 'film?' + name)
                try:
                    page.wait_for_function('window.film', timeout=240000); n = page.evaluate('film.length'); w = page.evaluate('window.wrong')
                except Exception as e: n, w = 0, str(e)[:200]
                d = out / f'{name}-{kind}'; d.mkdir(parents=True, exist_ok=True)
                for f in d.glob('*.jpg'): f.unlink()
                for i in range(n): (d / f'{i:03}.jpg').write_bytes(base64.b64decode(page.evaluate('i=>film[i]', i).split(',')[1]))
                wrong += bool(w or not n); print(name, kind, n, f'{time.time() - t:.0f} s', w or '', *bad[:3], flush=True); page.close()
            c.close()
        b.close()
finally: server.terminate()
sys.exit(1 if wrong else 0)
