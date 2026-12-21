"""Pick each Faggio gutter outlet by hand, pour, then check the saved route.

From work run py -3.13 -u casa-dalpe/tests/spillway.py r130 http://127.0.0.1:51632/?review
"""
from pathlib import Path
import sys

from workshop import Visitor, sync_playwright


def check_route(v, index, route):
    a = v.a
    # Select Established camp through the title menu in a clean Edge profile.
    a.click('#journey')
    with a.expect_navigation():
        v.click('swap')
    a.wait_for_function('window.app?.ready')
    v.start()
    assert not v.tele()['farm'] and v.tele()['repairs']['Bgutter'] == 0
    v.go('bench', mode='bench')
    v.click('job:Bgutter')
    v.waitfor('work')
    for step in range(1, 7):
        a.wait_for_function(
            'n => { const w = app.telemetry.work; return w?.ready && w.settled && w.step === n }',
            arg=step)
        w = v.tele()['work']
        assert w['id'] == 'Bgutter' and w['total'] == 6, w
        if step == 5:
            assert w['mode'] == 'place' and len(w['choices']) == 2, w
            v.snap('choice')
            w = {**w, **w['choices'][index]}
            assert w['to'], w
        elif step == 6:
            assert w['mode'] == 'hold', w
            v.snap('outlet')
        v.report.append([route, w])
        v.use(w, slow=step == 5)

    a.wait_for_function('!app.telemetry.work && app.telemetry.review')
    for stage in ('done', 'reloaded'):
        if stage == 'reloaded':
            a.reload()
            a.wait_for_function('window.app?.ready')
            v.start()
            v.waitfor('walk')
        v.snap(stage)
        t = v.tele()
        assert t['storage'] and t['repairs']['Bgutter'] == 1, (stage, t['repairs'])
        assert t.get('runoff') == route, (stage, route, t.get('runoff'))
        assert t['outlet'] == route.title() + ' spout', (stage, route, t['outlet'])
        assert not v.errors and not t['errors'], (v.errors, t['errors'])
    print('PASS', route, 'after flow test and reload', flush=True)


if __name__ == '__main__':
    out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'spillway'
    with sync_playwright() as pw:
        for index, route in enumerate(('barrel', 'garden')):
            visitor = Visitor(pw, out / route, sys.argv[2], established=False)
            try:
                check_route(visitor, index, route)
            finally:
                visitor.end()
