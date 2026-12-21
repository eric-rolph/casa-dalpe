"""Nine shuffled motion tests for the slate, setting batten and wool cover."""
import sys
import foley as f
from pathlib import Path
import json, random, hashlib, base64, wave
import numpy as np
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path("rounds/audition")
root.mkdir(exist_ok=True,parents=True)
src=f.SOURCE.read_text('utf8')
rig=f.SOURCE.with_name("rig.js").read_text(encoding="utf-8")
rest=f.SOURCE.with_name("restoration.js").read_text(encoding="utf-8")
out=root/"nine"
out.mkdir(exist_ok=True)
trials=[(j,g) for j in range(3) for g in f.GESTURES]
random.Random(72011).shuffle(trials)
motions=['u*u*(3-2*u)','(1-Math.cos(u*Math.PI))*.5','u-Math.sin(4*Math.PI*u)*.69/(4*Math.PI)']
results={}
digests=set()
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,channel='msedge')
    for n,(j,g) in enumerate(trials,1):
        seed=[8092,7032,8110][j]
        steps=[60,48,72][j]
        js=f.RENDER.replace('run(u*u*(3-2*u));',f'run({motions[j]});')
        page=b.new_page()
        result=page.evaluate(js,dict(source=src, gesture=g, rate=f.RATE, rig=rig,restoration=rest,wet=False,start=f.START,step=f.STEP,steps=steps,seed=seed))
        page.close()
        assert result['events']==[g[-1],g[3]]
        x=np.column_stack([np.frombuffer(base64.b64decode(s),'<f4') for s in result['pcm']])
        f.END=f.START+steps*f.STEP
        m=f.measure(x)
        assert m["final_100ms_peak_dbfs"]<-100 and m["peak_dbfs"]<-1 and m["drag_rms_dbfs"]>-40
        data=np.rint(x*32767).astype('<i2').tobytes()
        digest=hashlib.sha256(data).hexdigest()
        assert digest not in digests
        digests.add(digest)
        with wave.open(str(out/f"{n}.wav"),"wb") as h:
            h.setparams((2,2,f.RATE,0,'NONE',''))
            h.writeframes(data)
        results[n]=dict(material=g[-1],step=g[2],seed=seed,motion=motions[j],movement_ms=steps*16,sha256_pcm=digest,levels=m)
    b.close()
(root/'nine.json').write_text(json.dumps(results,indent=2))
print(len(digests),'distinct WAVs')
print(min(r['levels']['drag_rms_dbfs'] for r in results.values()),max(r['levels']['drag_rms_dbfs'] for r in results.values()))
