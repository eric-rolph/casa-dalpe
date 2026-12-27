"""Choose a Faggio lift by pointer, seat a beam, reload and seat the next."""
import math
import sys
from pathlib import Path

from workshop import Visitor, sync_playwright


def check_bounds(v, w):
    size = v.a.viewport_size
    for target in [w, *(w.get('choices') or [])]:
        for point in (target['from'], target.get('to')):
            if point is None:
                continue
            x, y = point['raw']
            assert 0 <= x < size['width'] and 0 <= y < size['height'], (w, point)
            assert -1 <= point['z'] <= 1, (w, point)
            radius = 53 if w['mode'] == 'turn' else 0
            assert radius <= point['x'] < size['width'] - radius, (w, point)
            assert radius <= point['y'] < size['height'] - radius, (w, point)


def lift(v, w, name):
    """Pause halfway through the physical lift for a progress check and image."""
    m = v.a.mouse
    x, y = w['from']['x'], w['from']['y']

    def move(u):
        if w['mode'] == 'turn':
            a = math.tau * w['turns'] * u
            m.move(x + 53 * math.cos(a), y + 53 * math.sin(a))
        else:
            m.move(x + u * (w['to']['x'] - x), y + u * (w['to']['y'] - y))

    move(0)
    m.down()
    try:
        for i in range(1, 25):
            move(i / 24)
            if i == 12:
                phase = v.tele()['work']['phase']
                assert .45 < phase < .55, (name, phase)
                v.snap(name + '-moving')
    finally:
        m.up()


def section(v, route, completed):
    name = route + (f'-{completed+1}' if completed > 1 else '-resumed' if completed else '-first')
    v.start()
    assert v.tele()['repairs']['Bbeam'] == completed
    v.go('bench', mode='bench')
    v.click('job:Bbeam')
    v.waitfor('work')
    total = v.tele()['work']['total']
    for step in range(1, total + 1):
        # The view eases back after the mallet and the chisel. Read the grips at rest.
        v.a.wait_for_function(
            'n => { const w = app.telemetry.work; return w?.ready && w.settled && w.step === n }', arg=step)
        if step == 1:
            v.wait(480)
        w = v.tele()['work']
        assert w['id'] == 'Bbeam' and w['step'] == step, w
        check_bounds(v, w)
        if not completed and step == 1:
            choices = {c['label']: c for c in w['choices']}
            assert w['mode'] == 'tap' and len(choices) == 2, w
            label = 'Use a hand winch' if route == 'crank' else 'Lift the timber by hand'
            v.snap(name + '-choice')
            w = {**w, **choices[label]}
        v.report.append([name, w])
        if step == (1 if completed else 2):
            expected = ('turn', 'Wind the drum') if route == 'crank' else ('place', 'Lift the timber')
            assert w['mode'] == expected[0] and w['hint'].startswith(expected[1]), w
            assert not w.get('choices') and w['phase'] == 0, w
            v.snap(name)
            lift(v, w, name)
        else:
            v.use(w)
    v.a.wait_for_function('!app.telemetry.work && app.telemetry.review')
    v.snap(name + '-done')
    t = v.tele()
    assert t['storage'] and t['repairs']['Bbeam'] == completed + 1, t
    assert not v.errors and not t['errors'], (v.errors, t['errors'])
    print('PASS', name, total, 'gestures', flush=True)


if __name__ == '__main__':
    out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'winch'
    with sync_playwright() as pw:
        for route in ('hand', 'crank'):
            v = Visitor(pw, out / route, sys.argv[2])
            try:
                section(v, route, 0)
                v.a.reload()
                v.a.wait_for_function('app?.ready')
                section(v, route, 1)
                if '--all' in sys.argv:
                    for completed in range(2,8):
                        v.a.reload()
                        v.a.wait_for_function('app?.ready')
                        section(v, route, completed)
            finally:
                v.end()
