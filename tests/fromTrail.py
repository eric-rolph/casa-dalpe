"""Start on the overgrown path and follow the journal to the last repair.

Use one browser profile throughout, including the interruptions and overnight
stays. No state is injected. The founding replay handles the first seven repairs.
"""
from pathlib import Path
import sys
from founding import play
from workshop import Visitor, sync_playwright


def finish(v):
    play(v, {'hearth', 'reload', 'reorder', 'reverse', 'strict'})
    v.key('Escape')
    v.waitfor('walk')
    t = v.tele()
    assert sum(t['repairs'].values()) == 7 and t['recipeRoom'] == 40
    assert t['farm']['base'] == {'A': 8, 'B': 8}
    assert t['farm']['order'][0] == 4

    def reload_save():
        before = v.tele()
        v.a.reload()
        v.a.wait_for_function('window.app?.ready')
        v.start()
        v.waitfor('walk')
        after = v.tele()
        for key in ('day', 'farm', 'repairs', 'recipeRoom', 'covers', 'runoff'):
            assert before.get(key) == after.get(key), (key, before.get(key), after.get(key))
        assert not v.errors and not after['errors'], (v.errors, after['errors'])

    # Use the work suggested to a new player. The established-camp test
    # deliberately follows a different route through the two houses.
    for total in range(7, 80):
        t = v.tele()
        task = t['proposal']
        expected = t['repairs']
        assert sum(expected.values()) == total and task in expected, (total, task, expected)
        assert expected[task] < 8
        expected[task] += 1
        v.go(task, 1)
        v.operate(task + '-' + str(expected[task]), total in (7, 39, 79))
        t = v.tele()
        assert t['repairs'] == expected, (task, expected, t['repairs'])
        if total == 79:
            assert not t['proposal']
            v.click('vista')
            v.a.wait_for_function('Math.abs(app.telemetry.player.z-18.48)<.01 && !app.telemetry.player.route')
            v.wait(850)
            v.snap('both-houses')
        else:
            v.key('Escape')
            v.waitfor('walk')
            if total in (19, 39, 59):
                v.snap('repairs-' + str(total + 1))
                reload_save()
    reload_save()
    for house in 'AB':
        before = v.tele()['day']
        v.key('j')
        v.click('journal:1')
        v.click('night:' + house)
        v.waitfor('walk')
        v.a.wait_for_function('id => app.telemetry.player.location === id', arg=house)
        assert v.tele()['day'] == before + 1
        v.snap('morning-' + house)
    reload_save()
    assert sum(v.tele()['repairs'].values()) == 80 and v.tele()['recipeRoom'] == 40
    print('PASS first arrival, 80 repairs, both nights, reload,', len(v.report), 'gestures and retries')


if __name__ == '__main__':
    with sync_playwright() as p:
        v = Visitor(p, Path('rounds') / sys.argv[1] / 'judge_packet' / 'trail',
                    sys.argv[2], established=False)
        try:
            finish(v)
        finally:
            v.end()
