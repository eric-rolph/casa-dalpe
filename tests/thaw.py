"""Keep an unfinished harvest across a reload, spring thaw and an entire year.

With `hand` at the end the water comes from the real spring wheel."""
from workshop import Visitor, Path, sync_playwright, sys
from byhand import borrow, lend
HAND = sys.argv[-1] == 'hand'

with sync_playwright() as p:
    out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'thaw'
    v = Visitor(p, out, sys.argv[2], hands=HAND)

    def walk():
        if v.tele()['review']:
            v.key('Escape')
        v.waitfor('walk')

    def season():
        v.key('t')
        v.click('next')
        v.wait(1450)

    try:
        v.start()
        if HAND:
            borrow(v).spring()
            lend(v)
        else:
            v.go('pipe')
            v.operate('water')
            walk()
        assert not v.tele()['sky']['rain']
        v.go('garden')
        offset = len(v.report)
        v.operate('plant', True)
        assert len(v.report) - offset == 4 and v.tele()['garden']['sown'] == 0
        walk()
        v.go('garden', mode='growing')
        v.click('cover')
        v.operate('cloth', True)
        walk()
        assert v.tele()['garden']['covered']
        season()
        assert v.tele()['sky']['snow'] > .7 and v.tele()['garden']['ripe']
        v.go('garden')
        v.a.wait_for_function('app.telemetry.work?.ready')
        v.wait(450)
        w = v.tele()['work']
        v.snap('winter')
        assert 'cloth' in w['hint'] and w['total'] == 4
        v.report.append(['uncover', w])
        v.use(w)
        v.a.wait_for_function("app.telemetry.work?.step===2")
        v.wait(400)
        w = v.tele()['work']
        assert not v.tele()['garden']['covered'] and w['total'] == 4
        v.snap('winter-open')
        v.report.append(['winter', w])
        v.use(w)
        v.a.wait_for_function('app.telemetry.garden.picked===1 && app.telemetry.work?.ready')
        v.key('Escape')
        v.a.reload()
        v.a.wait_for_function('app?.ready')
        v.start()
        assert v.tele()['garden']['picked'] == 1
        for _ in range(5):
            season()
        assert v.tele()['day'] > 32 and v.tele()['sky']['index'] == 2
        assert v.tele()['garden']['picked'] == 1 and v.tele()['garden']['ripe']
        v.go('garden')
        offset = len(v.report)
        v.operate('thaw', True)
        assert len(v.report) - offset == 2
        assert v.tele()['pantry']['Ribbed tomatoes'] == 1
        assert not v.tele()['garden']['ripe']
        assert not v.tele()['errors'] and not v.errors
        print('PASS gravity water, winter harvest, reload and spring after a full year', v.tele()['day'])
    finally:
        v.end()
