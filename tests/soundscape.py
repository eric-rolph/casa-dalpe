"""Listen at the game's master output. Replay material changes and three axe strikes.

python tests/soundscape.py local http://127.0.0.1:51632/ [--record]
python tests/soundscape.py local "http://127.0.0.1:51632/?review" hand

With `hand` the load of gravel is wheeled and three rounds are split by hand.
"""
import base64
import sys
from pathlib import Path
from workshop import Visitor, sync_playwright
from byhand import borrow, lend

HAND = sys.argv[-1] == 'hand'

# Observe the level after the compressor, room return and master mute.
METER = """() => {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function(...args) {
    const node = connect.apply(this, args);
    if (args[0] === this.context.destination) {
      AudioNode.prototype.connect = connect;
      const meter = this.context.createAnalyser();
      this.connect(meter);
      const data = new Float32Array(meter.fftSize);
      window.outputPeak = () => {
        meter.getFloatTimeDomainData(data);
        return Math.max(...data.map(Math.abs));
      };
    }
    return node;
  };
}"""


def test(v):
    a = v.a
    a.evaluate(METER)
    v.start()
    v.waitfor('walk')
    a.wait_for_function('app.telemetry.mix?.expected > 0 && app.telemetry.mix.loaded === app.telemetry.mix.expected && app.telemetry.fauna.calls.loaded===13')
    a.wait_for_function('outputPeak()>.0005')
    v.key('m')
    v.wait(415)
    assert a.evaluate('outputPeak()') < .00001
    v.key('m')
    a.wait_for_function('outputPeak()>.0005')
    if HAND:
        for thing, work in (('barrow', 'gravel'), ('kindling', 'split')):
            v.go(thing, mode='walk')
            day = borrow(v)
            assert day.until('!app.walk.data.route', 60), day.eye()
            if work == 'gravel':
                day.gravel()
            else:
                day.split(1, 2, 3)
                day.lose()
            lend(v)
    else:
        v.go('barrow')
        v.operate('gravel', slow=True)
        if v.tele()['review']:
            v.key('Escape')
        v.waitfor('walk')
        v.go('kindling', mode='split')
        for _ in range(3):
            a.wait_for_selector('#split-wood[data-ready="true"]')
            a.mouse.move(640, 257)
            a.mouse.down()
            a.mouse.move(640, 492, steps=16)
            a.mouse.up()
            v.wait(750)
        v.waitfor('walk')
    v.wait(1500)
    t = v.tele()
    mix = t['mix']
    c = mix['counts']
    print(c)
    # A round may ask for a second blow. The long scrape of the hoe belongs to
    # the old scene: by hand the load falls out of the tray at once.
    strikes = {k: n for k, n in c.items() if k in ('split', 'split2', 'axe') or k.startswith('extra_axe_')}
    assert len(strikes) >= 3, strikes
    if not HAND:
        assert sum(strikes.values()) == 3, strikes
    assert (HAND or c.get('gravel')) and any(k.startswith('grit') for k in c)
    assert sum(k.startswith('walk-') for k in c) >= 2
    assert mix['running'] <= len(mix['beds']) + 1, mix
    assert not (t['errors'] or v.errors or mix['errors'] or t['fauna']['calls']['errors'])
    print('PASS decoded banks, master mute, footsteps, gravel, axe and release', 'by hand' if HAND else '')


if __name__ == '__main__':
    with sync_playwright() as p:
        out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'soundscape'
        visitor = Visitor(p, out, sys.argv[2], hands=HAND)
        try:
            if '--record' in sys.argv:
                import av
                with (out / 'tools.webm').open('wb') as stream:
                    visitor.a.expose_function('__journeyOpus', lambda b: stream.write(base64.b64decode(b)))
                    visitor.a.evaluate(av._INSTALL)
                    test(visitor)
                    visitor.a.evaluate(av._FINISH)
            else:
                test(visitor)
        finally:
            visitor.end()
