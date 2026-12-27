"""Use a staged save with both shells restored to exercise the last two fittings.
Play through the real recipe collection controls and verify both save slots.
"""
import sys
from pathlib import Path
from workshop import Visitor, sync_playwright
from supper import play

def inspect(v):
    a = v.a
    def reload():
        a.reload()
        a.wait_for_function('window.app?.ready')
        v.wait(440)
    def switch():
        # The front page names the camp in the address. Without a name the last
        # one opens, and that is what is changed here.
        a.evaluate("localStorage.setItem('casa-dalpe.visit',app.telemetry.farm?'casa-dalpe.1':'casa-dalpe.arrival.1')")
        reload()
    v.snap('start')
    switch()
    assert not v.tele()['farm']
    v.snap('existing')
    v.start()
    a.evaluate("localStorage.setItem('casa-dalpe.1.page0', 'my drawing')")
    reload()
    switch()
    save = a.evaluate("localStorage.getItem('casa-dalpe.1')")
    assert v.tele()['farm']['clear'] == 0
    v.start()
    v.key('j')
    v.snap('plan')
    v.click('journal:1')
    v.snap('building')
    v.key('Escape')
    v.key('r')
    v.snap('provisions')
    v.key('Escape')
    reload()  # The active game saves on pagehide. Seed while at the title.
    late = dict(farm=dict(clear=3, camp=3, cargo=3, heat=2, path=6, herbs=2,
                    drying=0, rounds=0, base=dict(A=8, B=8)),
                build={h + k: 2 for h in 'AB' for k in ('wall','beam','roof','gutter','home')},
                day=3,wood=1,started=True)
    a.evaluate("o=>localStorage.setItem('casa-dalpe.arrival.1',JSON.stringify(o))", late)
    reload()
    v.snap('in-progress')
    v.start()
    for name,room in [('heat',36), ('herbs',40)]:
        v.go(name)
        v.operate(name,True)
        assert v.tele()['recipeRoom'] == room
    assert v.tele()['logs'] == 0
    v.go('Bfire')
    v.operate('drawbore', True)
    assert v.tele()['pins'] == 1
    v.go('Bgutter', 1)
    v.operate('gutter')
    if v.tele()['review']:
        v.key('Escape')
    assert v.tele()['pins'] == 0 and v.tele()['repairs']['Bgutter'] == 4
    v.go('Afire',mode='pot')
    v.snap('spot')
    v.key('Escape')
    reload()
    assert v.tele()['recipeRoom'] == 40
    assert save == a.evaluate("localStorage.getItem('casa-dalpe.1')")
    assert a.evaluate("localStorage.getItem('casa-dalpe.1.page0')") == 'my drawing'
    play(v, {'quick'})
    assert not v.errors and not v.tele()['errors']
    print('PASS indoor stove and save isolation')

if __name__=='__main__':
    with sync_playwright() as p:
        v = Visitor(p,Path('rounds') / sys.argv[1] / 'judge_packet' / 'inside',sys.argv[2],established=False)
        try:
            inspect(v)
        finally:
            v.end()
