"""Check the same leaves on foot, under the brush and across reloads.

py -3.13 -u casa-dalpe/tests/solarGlass.py r88 http://127.0.0.1:51632/?review
"""
from pathlib import Path
import sys

from workshop import Visitor, sync_playwright


def play(v):
    a = v.a

    def leaves():
        glass = v.tele()['solar']
        ids = set(glass['ids'])
        assert len(ids) == glass['count'] == glass['visible'], glass
        return ids

    def reload(expected):
        a.reload()
        a.wait_for_function('window.app?.ready')
        assert leaves() == expected
        v.start()
        v.waitfor('walk')

    def visit(expected, steps, mode):
        v.go('solar')
        a.wait_for_function('app.telemetry.work?.ready')
        v.wait(500)
        w = v.tele()['work']
        assert w['total'] == steps and w['mode'] == mode, w
        assert leaves() == expected, (expected, leaves())
        return w

    def walk_view(name):
        v.key('Escape')
        v.waitfor('walk')
        v.key('h')
        v.wait(480)
        v.snap(name)
        v.key('h')

    def progress(expected):
        width = a.locator('#worksite .track b').evaluate('bar => parseFloat(bar.style.width)')
        phase = v.tele()['work']['phase']
        assert abs(width-expected) < 1 and abs(phase*100-expected) < 1, (width, phase)

    def advance(cmd):
        v.key('t')
        v.click(cmd)
        v.wait(1350)
        v.waitfor('walk')

    first = leaves()
    assert first and v.tele()['day'] == 0 and v.tele()['hour'] == 2
    v.start()
    visit(first, 3, 'drag')
    v.snap('initial-brush')
    walk_view('initial-trail')
    assert leaves() == first

    w = visit(first, 3, 'drag')
    start, end = w['from'], w['to']
    a.mouse.move(start['x'], start['y'])
    a.mouse.down()
    a.mouse.move(*(start[k] + .4 * (end[k] - start[k]) for k in ('x', 'y')), steps=18)
    assert not a.locator('#worksite .contact').is_visible()
    a.mouse.up()
    v.wait(620)
    progress(40)
    v.snap('partial-brush')
    walk_view('partial-trail')
    remaining = leaves()
    assert set() < remaining < first, (remaining, first)
    assert v.tele()['solar']['ground'] == len(first - remaining)

    reload(remaining)
    w = visit(remaining, 3, 'drag')
    assert w['from']['x'] > start['x'] + (end['x'] - start['x']) * .29
    progress(40)
    v.snap('partial-resumed')
    start, end = w['from'], w['to']
    a.mouse.move(start['x'], start['y'])
    a.mouse.down()
    a.mouse.move(*[(start[k] + end[k])/2 for k in ('x','y')], steps=15)
    progress(70)
    v.snap('resumed-halfway')
    a.mouse.move(end['x'], end['y'], steps=14)
    a.mouse.up()
    progress(100)
    v.snap('resumed-complete')
    a.wait_for_function("app.telemetry.work?.mode === 'turn'")
    walk_view('swept-trail')
    assert not leaves() and not v.tele()['solar']['charged']

    reload(set())
    visit(set(), 2, 'turn')
    v.operate('alignment', snap=True)
    assert not leaves() and v.tele()['solar']['charged']
    if v.tele()['review']:
        v.key('Escape')

    advance('hour:3')
    fallen = leaves()
    assert fallen and fallen.isdisjoint(first) and v.tele()['lamp'] > .75
    assert v.tele()['solar']['charged']
    v.snap('moonrise')
    advance('hour:2')
    assert leaves() == fallen
    advance('hour:3')
    assert leaves() == fallen
    visit(fallen, 1, 'drag')
    v.operate('moonrise-sweep', snap=True)
    assert not leaves() and v.tele()['solar']['charged'] and v.tele()['lamp'] > .75
    if v.tele()['review']:
        v.key('Escape')

    advance('day:1')
    overnight = leaves()
    assert overnight and overnight.isdisjoint(first | fallen)
    assert v.tele()['day'] == 1 and not v.tele()['solar']['charged']
    # Stop on the approach, before the tool can be picked up.
    v.key('j')
    v.click('go:solar')
    a.wait_for_function("""() => {
        const p = app.telemetry.player
        return p.route === 'solar' && Math.hypot(p.x-8.15, p.z-6.49) < .20
    }""")
    v.wait(235)
    v.key('Escape')
    assert not v.tele()['work'] and not v.tele()['player']['route']
    v.key('h')
    v.wait(300)
    v.snap('next-morning-trail')
    v.key('h')
    assert leaves() == overnight
    visit(overnight, 3, 'drag')
    v.snap('next-morning')
    assert not v.errors and not v.tele()['errors'], (v.errors, v.tele()['errors'])
    print('PASS partial sweep, persistence, alignment, moonrise, rewind, overnight',
          [len(ids) for ids in (first, remaining, fallen, overnight)], flush=True)


if __name__ == '__main__':
    with sync_playwright() as p:
        v = Visitor(p, Path('rounds') / sys.argv[1] / 'judge_packet' / 'solar', sys.argv[2])
        try:
            play(v)
        finally:
            v.end()
