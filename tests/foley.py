"""Offline audition of contact sounds. Requires npm install, numpy, playwright and Chromium.

Run python tests/foley.py --channel msedge --out ../foley
Omit --channel to use Playwright's installed Chromium. Give only blind/ to a
listener. The level, stereo movement and timing in the WAVs are unmodified.
"""
import argparse
import base64
import hashlib
import subprocess
import json
from pathlib import Path
import random
import wave

import numpy as np
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src' / 'sound.js'
RATE = 48000
# Use multiples of Chromium's 128-frame rendering quantum for all suspensions.
START, STEP, STEPS = 7680, 768, 60
END = START + STEP * STEPS
GESTURES = [
    ('roof', 'roof', 'Lay a slate · keep holding to pick up the next',
     'schist', 'slate'),
    ('roof', 'batten', 'Turn the batten parallel to the eaves',
     'wood', 'batten'),
    ('home', 'home', 'Pull the wool cover up to the pillow',
     'cloth', 'fibre'),
]

RENDER = r"""async ({source, gesture, rate, start, step, steps, seed, rig, restoration, wet}) => {
    const [kind, surface, hint, fx] = gesture;
    const ctx = new OfflineAudioContext(2, rate * 3.5, rate);
    window.AudioContext = function() { return ctx };
    Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
    const mod = await import(url);
    URL.revokeObjectURL(url);
    mod.audioStart(false);
    const count = prefix => Object.keys(window.CASA_ART).filter(k=>k.startsWith('./assets/'+prefix+'-')).length;
    const expected=[count('alpe'),count('valle')];
    const until=performance.now()+15000;
    while(true){
        const banks=[mod.soundReport(),mod.fieldReport()];
        const errors=banks.flatMap(b=>b.errors);
        if(errors.length)throw Error(errors.join(', '));
        if(banks.every((b,i)=>expected[i]>0 && b.loaded===expected[i]))break;
        if(performance.now()>until)throw Error('Missing audio banks '+JSON.stringify(banks));
        await new Promise(resolve=>setTimeout(resolve,10));
    }
    // Before the ambience clock starts, set the same weather flag as the game.
    if(wet)mod.ambient({rain:true},10,true,0);
    const contact = mod.friction(kind);
    const line = restoration.split('\n').find(line=>line.includes("'"+hint+"'"));
    if(!line || (kind!==surface && !line.includes("surface:'"+surface+"'")) ||
       (fx!=='schist' && !line.includes("fx:'"+fx+"'")))throw Error('Changed step '+hint);
    // Exercise the production motion/release code with fixed projected anchors.
    // The narrower of two slates is 393 mm wide in this fixture.
    const placement = restoration.split('\n').find(line=>line.includes("r.sound('schist',.73"));
    const begin = rig.indexOf('function set(p,delta)');
    const finish = rig.indexOf('step=null;gesture=null;layer',begin);
    if(begin<0||finish<0||!placement)throw Error('Missing rig or slate release');
    const set = rig.slice(begin,finish);
    const run = Function('touch','kind','s','sound',`
      const innerWidth=1000, from={x:250}, to={x:750}, gesture={pressure:.5};
      const clamp=n=>Math.min(1,Math.max(0,n)),progress={style:{}};
      let step=s,phase=0;
      ${set}
      if(s.fx)return;
      const row=[{},{}], current={i:1},tile={width:.393},screen={x:.26/1.68},r={sound};
      ${placement}
      }
      return set;
    `)(contact,kind,{hint,surface,mode:fx==='schist'?'place':fx==='wood'?'turn':'drag',fx:fx==='schist'?null:fx},mod.sound);
    const stops = Array.from({length:steps+1}, (_, i) => ctx.suspend((start + step*i)/rate));
    const result = ctx.startRendering();
    for (let i=0; i<=steps; i++) {
        await stops[i];
        const u=i/steps;
        run(u*u*(3-2*u));
        await ctx.resume();
    }
    const buffer = await result;
    const pcm = [0,1].map(c => {
        const raw = new Uint8Array(buffer.getChannelData(c).buffer);
        let s = '';
        for(let i=0;i<raw.length;i+=8192) s += String.fromCharCode(...raw.subarray(i,i+8192));
        return btoa(s);
    });
    const dragClip={slate:'rockdrag',batten:'slide2',fibre:'leather2'}[gesture[4]];
    if(!mod.soundReport().counts[dragClip])throw Error('Missing recorded friction '+dragClip);
    const events=mod.audioEvents().map(e=>e[0]);
    if(surface==='batten'){
        contact.slide(hint,.01);
        contact.stop();
        contact.slide('Lower both ends together or lead with either leather grip',.01,0,.5,surface);
        if(mod.audioEvents().slice(-2).some(e=>e[0]!=='batten'))throw Error('Batten routing');
    }
    return {pcm,events};
}"""


def source_bundle():
    """Build the production module in memory and inline the same MP3s as the game."""
    code = """
        import {buildSync} from 'esbuild';
        const result = buildSync({entryPoints:['src/sound.js'], bundle:true, format:'esm', write:false});
        process.stdout.write(result.outputFiles[0].text);
    """
    bundle = subprocess.check_output(['node', '--input-type=module', '-e', code],
                                     cwd=ROOT, encoding='utf-8')
    media = {'./assets/' + path.name: 'data:audio/mpeg;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
             for path in (ROOT / 'public' / 'assets').glob('*.mp3') if path.name.startswith(('alpe-', 'valle-'))}
    return 'window.CASA_ART=' + json.dumps(media) + ';\n' + bundle


def rms(x):
    return np.sqrt(np.mean(x**2))


def db(level):
    return round(float(20 * np.log10(max(level, 1e-12))), 2)


def measure(x, end=END):
    # Use 5 ms stereo RMS windows and an absolute -55 dBFS threshold. Keep
    # impact and drag apart so the brighter hit cannot mask a dull texture.
    levels = np.sqrt(np.mean(x.reshape(-1, RATE // 200, 2)**2, axis=(1, 2)))
    active = np.flatnonzero(levels >= 10**(-55/20))
    if not active.size or not np.isfinite(x).all():
        raise ValueError('Silent or invalid signal')
    drag = x[START+4800:end-4800]
    power = (abs(np.fft.rfft(drag * np.hanning(len(drag))[:, None], axis=0))**2).sum(axis=1)
    hz = np.fft.rfftfreq(len(drag), 1/RATE)
    # The hand travels from left to right over the drag.
    third = (end - START) // 3
    def balance(part):
        return round(db(rms(part[:, 1])) - db(rms(part[:, 0])), 2)
    return dict(start_balance_db=balance(x[START:START+third]),
                end_balance_db=balance(x[end-third:end]),
                onset_ms=int(active[0])*5 - START*1000//RATE,
                duration_ms=int(active[-1]+1-active[0])*5,
                release_ms=int(active[-1]+1)*5 - end*1000//RATE,
                final_100ms_peak_dbfs=db(abs(x[-4800:]).max()),
                peak_dbfs=db(abs(x).max()), drag_rms_dbfs=db(rms(drag)),
                hit_rms_dbfs=db(rms(x[end:end+4800])),
                drag_centroid_hz=round(float(power @ hz / power.sum())),
                drag_above_2khz_pct=round(float(100*power[hz>2000].sum()/power.sum()), 2))


def check_levels(material, m):
    # Timber starts softly and crosses -55 dBFS near the first support knock.
    onset_limit = 120 if material == 'batten' else 60
    assert 0 <= m['onset_ms'] < onset_limit and 10 <= m['release_ms'] < 850, (material, m)
    assert m['peak_dbfs'] < -2 and min(m['drag_rms_dbfs'], m['hit_rms_dbfs']) > -42, (material, m)
    assert m['final_100ms_peak_dbfs'] < -100, (material, m)
    assert m['start_balance_db'] < -.75 and m['end_balance_db'] > .75, (material, m)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=SOURCE.parents[2] / 'foley')
    parser.add_argument('--seed', type=int, default=3362)
    parser.add_argument('--channel')
    args = parser.parse_args()
    blind = args.out / 'blind'
    blind.mkdir(exist_ok=True, parents=True)
    gestures = GESTURES.copy()
    random.Random(args.seed).shuffle(gestures)
    source = source_bundle()
    rig = SOURCE.with_name('rig.js').read_text(encoding='utf-8')
    restoration = SOURCE.with_name('restoration.js').read_text(encoding='utf-8')
    print('sound.js SHA-256', hashlib.sha256(SOURCE.read_bytes()).hexdigest())
    print('Motion', START/RATE,'s to', END/RATE,'s. Render ends at 3.5 s.')
    key, report = {}, {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel=args.channel)
        for name, gesture in zip('ABCW', gestures + [GESTURES[2]]):
            page = browser.new_page()
            result = page.evaluate(RENDER, dict(source=source, gesture=gesture, rate=RATE,
                                   rig=rig, restoration=restoration, wet=name=='W',
                                   start=START, step=STEP, steps=STEPS, seed=args.seed))
            page.close()
            material = gesture[-1]
            assert result['events'] == [material, gesture[3]], result['events']
            if name=='W':
                material='damp_fibre'
            x = np.column_stack([np.frombuffer(base64.b64decode(s), '<f4') for s in result['pcm']])
            m = report[material] = measure(x)
            print(material, m)
            check_levels(material, m)
            if name!='W':
                key[name] = gesture[2]
            path = args.out/'damp.wav' if name=='W' else blind/(name+'.wav')
            with wave.open(str(path), 'wb') as f:
                f.setparams((2, 2, RATE, 0, 'NONE', ''))
                f.writeframes(np.rint(x * 32767).astype('<i2').tobytes())
        browser.close()
    for label, data in [('key', key), ('measurements', report)]:
        (args.out / (label + '.json')).write_text(json.dumps(data, indent=2)+'\n', encoding='utf-8')
    centroid = lambda m: report[m]['drag_centroid_hz']
    # Recorded timber knocks concentrate below 500 Hz. Leather folds and
    # slate scrapes have overlapping top ends, both distinctly above wood.
    assert centroid('batten') < 500
    assert min(centroid('slate'), centroid('fibre')) > 3 * centroid('batten')
    assert report['batten']['drag_above_2khz_pct'] < 4
    assert min(report[m]['drag_above_2khz_pct'] for m in ('slate', 'fibre')) > 8
    assert centroid('damp_fibre') < .9*centroid('fibre')
    print('PASS', blind)


if __name__ == '__main__':
    main()
