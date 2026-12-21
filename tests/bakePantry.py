"""Run from the repository root if the produce list or meshes change."""
import base64, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    dest = Path(tmp) / 'produce.js'
    subprocess.run(['node','node_modules/esbuild/bin/esbuild','tests/pantryArt.js','--bundle','--outfile='+str(dest)], check=True)
    b = p.chromium.launch(channel='msedge')
    a = b.new_page()
    a.add_script_tag(path=dest)
    sheet = a.evaluate('window.atlas')
    assert sheet.startswith('data:image/webp;base64,')
    Path('public/assets/pantry.webp').write_bytes(base64.b64decode(sheet.split(',')[1]))
    b.close()
