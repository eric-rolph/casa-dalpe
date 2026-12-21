"""Mouse-driven garden and supper checks. Use the menu for weather and sleep."""
from workshop import Visitor, Path, sync_playwright, sys


def exercise(v):
    def ready(previous=0):
        v.a.wait_for_function(
            'n=>app.telemetry.work?.ready&&app.telemetry.work.step!==n',
            arg=previous, timeout=7000)
        v.wait(385 if not previous else 145)
        return v.tele()['work']

    def gesture(name, w, choice=None):
        if choice is not None:
            w = {**w, **w['choices'][choice]}
        v.report.append([name, w])
        v.snap(name)
        v.use(w)

    def leave():
        if v.tele()['review']:
            v.key('Escape')
        v.waitfor('walk')

    def reload():
        v.a.reload()
        v.a.wait_for_function('window.app?.ready')
        v.wait(690)
        v.start()

    def plant(index, crop, tag):
        v.go('garden')
        fork = ready()
        gesture(tag+'-furrow', fork)
        w = ready(fork['step'])
        assert w['choices'][index]['label'].startswith(crop), w
        gesture(tag+'-plant-first', w, index)
        w = ready(w['step'])
        saved = v.tele()['garden']
        assert saved['fruit'] == index and saved['count'] == 1 and saved['sown'] is None, saved
        if index == 1:
            v.snap('carrot-before-interrupt')
            v.key('Escape')
            v.waitfor('walk')
            reload()
            assert v.tele()['garden'] == saved, v.tele()['garden']
            assert v.tele()['sky']['rain']
            v.go('garden')
            w = ready()
            assert len(w['choices']) == 3 and w['choices'][0]['label'].startswith(crop), w
        offset = len(v.report)
        v.operate(tag+'-remaining', True)
        steps = [w for _, w in v.report[offset:]]
        assert len(steps) == (2 if index == 1 else 3), steps
        assert all(w['mode'] == 'place' for w in steps[:2]), steps
        if index == 2:
            assert steps[-1]['mode'] == 'drag', steps
        t = v.tele()
        assert t['garden']['sown'] == t['day'] and not t['garden']['ripe'], t['garden']
        leave()
        v.go('garden', mode='growing')
        v.click('day:1')
        v.wait(1450)
        assert v.tele()['garden']['ripe']
        v.go('garden')
        v.operate(tag+'-harvest', True)
        assert v.tele()['pantry'][crop] == 1
        assert v.tele()['garden']['count'] == 0
        leave()
        print('PASS', crop, 'planted, watered and harvested', flush=True)

    def cook(tag, label, choice, crop):
        v.go('tripod')
        w = ready()
        assert w['choices'][choice]['label'] == label, w
        gesture(tag+'-ingredient', w, choice)
        ready(w['step'])
        v.operate(tag+'-cook', True)
        t = v.tele()
        assert t['supper'] == label and t['feast'] == t['day'], t.get('supper')
        assert t['pantry'][crop] == (1 if tag == 'rye' else 0), t['pantry']
        leave()
        print('PASS', label, t['pantry'], flush=True)

    v.start()
    v.key('t')
    v.a.locator('details > summary:visible').first.click()
    v.click('weather:Light rain')
    v.wait(1080)
    assert v.tele()['sky']['rain']
    plant(1, 'Golden carrots', 'carrot')
    cook('carrot', 'Carrots with mountain thyme', 0, 'Golden carrots')
    plant(2, 'Red chicory', 'chicory')
    # Select rye while chicory is available to check that the pantry survives.
    cook('rye', 'Rye and toma soup', 1, 'Red chicory')
    cook('chicory', 'Radicchio and beans', 0, 'Red chicory')
    reload()
    t = v.tele()
    assert t['supper'] == 'Radicchio and beans' and t['feast'] == 2
    assert t['activity']['tripod'] == 3 and t['activity']['garden'] == 4
    assert not v.errors and not t['errors'], (v.errors, t['errors'])
    v.snap('after-reload')
    print('PASS interruption, reload, rain, hand watering and all three suppers')


if __name__ == '__main__':
    out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'plots'
    with sync_playwright() as p:
        visitor = Visitor(p, out, sys.argv[2])
        try:
            exercise(visitor)
        finally:
            visitor.end()
