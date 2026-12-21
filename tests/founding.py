"""Play first arrival with a fresh browser and real journal, pointer and key input.

From work, run py -3.13 -u casa-dalpe/tests/founding.py r101 http://127.0.0.1:51632/?review
Options: quick through the first fire, reload for save checks, gallery for each
gesture, strict to disallow the accessible Space fallback, reorder to pave the
workshop path first, hearth to continue
through the first wall, beam and roof jobs to the indoor stove and spice shelf.
"""
from pathlib import Path
import sys
from workshop import Visitor, sync_playwright


def play(v, options):
    a = v.a
    fallbacks = []

    def farm():
        return v.tele()['farm']

    def value(task):
        f = farm()
        return f['base'][task[0]] if task.endswith('entry') else f['rounds' if task == 'fell' else task]

    def record(name):
        v.waitfor('walk')
        if v.tele()['review']:
            v.key('Escape')
        v.wait(250)
        v.snap(name)
        t = v.tele()
        assert not v.errors and not t['errors'], (v.errors, t['errors'])
        print(name, t['farm'], 'logs', t['logs'], 'recipe room', t['recipeRoom'], flush=True)

    def checkpoint():
        if 'reload' not in options:
            return
        before = farm(), v.tele()['logs'], v.tele()['repairs']
        a.reload()
        a.wait_for_function('app?.ready')
        v.start()
        v.waitfor('walk')
        assert (farm(), v.tele()['logs'], v.tele()['repairs']) == before, (before, farm(), v.tele()['logs'])

    def loose(w):
        # Pick up the last available piece. Reverse order also exercises
        # a different seating height for each of the three stones.
        choices = w.get('choices')
        if choices and 'reverse' in options:
            assert len(choices) == 3 - len(w['seated']), w
            return {**w, **choices[-1]}
        return w

    def interrupt(task, name):
        a.wait_for_function('app.telemetry.work?.ready && app.telemetry.work.settled')
        w = loose(v.tele()['work'])
        v.snap(name + '-step-1')
        a.evaluate('app.setClayMode(true)')
        v.wait(200)
        v.snap(name + '-clay')
        a.evaluate('app.setClayMode(false)')
        v.wait(210)
        before = farm(), v.tele()['logs'], v.tele()['activity']
        x, y = w['from']['x'], w['from']['y']
        a.mouse.move(x, y)
        a.mouse.down()
        a.mouse.move(x + 6, y - 60, steps=6)
        a.mouse.up()
        v.wait(105)
        assert v.tele()['work']['phase'] == 0 and v.tele()['work']['step'] == 1
        v.report.append([name + '-before-interruption', w])
        v.use(w)
        a.wait_for_function('app.telemetry.work?.step===2')
        assert v.tele()['work']['seated'] == [2]
        v.snap(name + '-partial')
        v.key('Escape')
        v.waitfor('walk')
        assert before == (farm(), v.tele()['logs'], v.tele()['activity'])
        checkpoint()
        v.go(task)
        a.wait_for_function('app.telemetry.work?.ready && app.telemetry.work.settled')
        after=v.tele()['work']
        assert after['seated'] == [2] and len(after['choices'])==2
        assert all(q['label']!=w['label'] for q in after['choices'])
        v.snap(name + '-resumed')

    def hands(name):
        previous = 0
        for _ in range(36):
            a.wait_for_function('n => !app.telemetry.work || (app.telemetry.work.ready && app.telemetry.work.settled && app.telemetry.work.step !== n)', arg=previous)
            w = v.tele()['work']
            if not w:
                return
            if 'copper keeper' in w['hint']:
                v.wait(600)
                w = v.tele()['work']
            if 'gallery' in options or not previous:
                if not previous:
                    v.wait(364)
                offset=int(name in ('clear-3','heat-1') and 'reverse' in options)
                v.snap(f'{name}-step-{w["step"]+offset}')
            if name in ('clear-3', 'heat-1') and w['step'] <= 3:
                w = loose(w)
            previous = w['step']
            v.report.append([name, w])
            v.use(w)
            v.wait(95)
            current = v.tele()['work']
            if current and current['ready'] and current['step'] == previous:
                assert 'strict' not in options, (name, w, current)
                fallbacks.append((name, previous, w['hint']))
                v.report.append([name + '-Space', current])
                print('Space fallback', fallbacks[-1], flush=True)
                a.keyboard.down('Space')
                try:
                    a.wait_for_function('n => !app.telemetry.work?.ready || app.telemetry.work.step !== n', arg=previous)
                finally:
                    a.keyboard.up('Space')
        raise AssertionError((name, v.tele()['work']))

    def tasks(task, count):
        for _ in range(count):
            target = value(task) + 1
            name = f'{task}-{target}'
            logs = v.tele()['logs']
            if task == 'path' and target == 1 and 'reorder' in options:
                v.key('j')
                a.locator('summary', has_text='Choose a stretch').first.click()
                v.click('pave:4')
                v.waitfor('work')
                assert farm()['order'][0] == 4
            else:
                v.go(task)
            assert v.tele()['work']['id'] == task, (name, v.tele()['work'])
            if 'reverse' in options and name in ('clear-3', 'heat-1'):
                interrupt(task, name)
            hands(name)
            record(name)
            assert value(task) == target, (name, farm())
            if task == 'heat':
                assert v.tele()['logs'] == logs - 1
            if task in ('heat', 'herbs'):
                capacity = {'heat-1': 0, 'heat-2': 10, 'herbs-1': 16, 'herbs-2': 18, 'heat-3': 36, 'herbs-3': 40}
                assert v.tele()['recipeRoom'] == capacity[name]

    v.start()
    record('arrival')
    initial = farm()
    assert initial and not any(initial[key] for key in ('clear', 'camp', 'cargo', 'heat', 'path', 'herbs', 'rounds'))
    assert initial['base'] == {'A': 0, 'B': 0}
    v.go('clear')
    a.wait_for_function('app.telemetry.work?.ready')
    v.key('Escape')
    record('cancelled')
    assert farm() == initial
    tasks('clear', 3)
    tasks('camp', 3)
    checkpoint()
    tasks('fell', 1)
    logs = v.tele()['logs']
    v.go('kindling', mode='split')
    v.snap('axe')
    for _ in range(3):
        a.wait_for_selector('#split-wood[data-ready="true"]')
        a.mouse.move(640, 257)
        a.mouse.down()
        a.mouse.move(640, 492, steps=16)
        a.mouse.up()
    record('split')
    assert v.tele()['logs'] == logs + 3 and farm()['rounds'] == 0
    tasks('heat', 1)
    if 'quick' not in options:
        tasks('cargo', 3)
        tasks('heat', 1)
        tasks('herbs', 2)
        tasks('path', 6)
        checkpoint()
        tasks('Aentry', 8)
        tasks('Bentry', 8)
        checkpoint()
        if 'hearth' in options:
            for task in ('Awall', 'Abeam', 'Aroof'):
                for stage in (1, 2):
                    v.go(task, 1)
                    name = f'{task}-{stage}'
                    hands(name)
                    record(name)
                    assert v.tele()['repairs'][task] == stage
            v.go('Bwall', 1)
            hands('Bwall-1')
            record('Bwall-1')
            assert v.tele()['repairs']['Bwall'] == 1
            tasks('heat', 1)
            tasks('herbs', 1)
            checkpoint()
            v.go('Afire', mode='pot')
            a.locator('.kDesk').wait_for()
            v.snap('indoor-kitchen')
            assert v.tele()['recipeRoom'] == 40 and not v.errors and not v.tele()['errors']
    print('PASS', len(v.report), 'gestures and retries, Space fallbacks', fallbacks, flush=True)


if __name__ == '__main__':
    with sync_playwright() as p:
        visitor = Visitor(p, Path('rounds') / sys.argv[1] / 'judge_packet' / 'founding', sys.argv[2], established=False)
        try:
            play(visitor, set(sys.argv[3:]))
        finally:
            visitor.end()
