"""Play through physical recipe notes, conversation, gifts and a local cake."""
from workshop import Visitor, sync_playwright, Path, sys


def walk(v):
    a = v.a
    k = lambda: v.tele()['kitchen']
    def tap(action):
        a.locator('[data-k="'+action+'"]').first.click(timeout=5000)
    v.start()
    v.key('r')
    tap('select-4.7.12')
    assert not a.locator('[data-k="load"]').count()
    v.snap('a-riddle')
    tap('reveal-1')
    assert a.locator('[data-k="load"]').is_visible()
    tap('close')
    for n, page in enumerate([0,16,35]):
        v.go('note'+str(n),2,'pot')
        assert page in k()['clues'] and k()['pin']==page
        v.wait(250)
        v.snap('note-'+str(n))
        print('Read',n,k()['clues'],flush=True)
        tap('close')
    v.key('r')
    assert a.locator('.kTile.on').get_attribute('data-k') == 'select-2.5.72'
    tap('group-notes')
    assert a.locator('.kTile').count()==3
    assert 'gentian' in a.locator('.noteCount').inner_text()
    v.snap('b-scraps')
    tap('close')
    v.key('t')
    v.click('day:1')
    v.waitfor('walk')
    v.wait(700)
    v.go('guest',mode='guest')
    v.click('tip')
    assert 17 in k()['clues']
    v.snap('c-gift')
    tap('close')
    v.go('guest',mode='guest')
    v.click('accept')
    assert v.tele()['pantry']['Chestnuts']==1
    v.key('r')
    tap('load')
    assert 'Chestnuts' in k()['basket']
    tap('start')
    v.waitfor('work')
    v.key('Escape')
    assert v.tele()['pantry']['Chestnuts']==1
    v.key('r')
    tap('tab-mix')
    tap('start')
    v.waitfor('work')
    for n in range(1,4):
        a.wait_for_function('n=>app.telemetry.work?.ready&&app.telemetry.work.step===n',arg=n)
        v.wait(610)
        w=v.tele()['work']
        v.report.append(['teresa',w])
        v.use(w)
    a.wait_for_function('app.telemetry.work?.plated')
    v.wait(630)
    v.snap('d-chestnuts')
    assert v.tele()['pantry']['Chestnuts']==0 and k()['pages']==1
    tap('eat')
    assert k()['walk']==v.tele()['day']+2
    v.key('r')
    assert 'Teresa' in a.locator('.letter').text_content()
    v.snap('e-keepsake')
    tap('tab-pack')
    v.snap('e-comfort')
    tap('tab-mix')
    tap('add-0')
    tap('add-12')
    assert 'perfect pairing' in a.locator('.kHint').text_content()
    tap('start')
    v.waitfor('work')
    for n in range(1,4):
        a.wait_for_function('n=>app.telemetry.work?.ready&&app.telemetry.work.step===n&&app.telemetry.work.settled',arg=n)
        v.wait(350)
        w=v.tele()['work']
        v.report.append(['pairing',w])
        v.use(w)
    a.wait_for_function('app.telemetry.work?.plated')
    v.wait(500)
    v.snap('f-pairing')
    assert 'Lunch in the hay' in a.locator('.dishTitle').text_content()
    tap('eat')
    v.key('r')
    tap('tab-pack')
    active=a.locator('.kActive').text_content()
    tap('tab-book')
    tap('group-pairs')
    assert '1 of 12' in a.locator('.noteCount').text_content()
    v.snap('g-combinations')
    assert 'Keen eye' in active and 'Steady hands' in active, active
    assert not v.errors and not v.tele()['errors']
    print('PASS',k())


if __name__=='__main__':
    with sync_playwright() as p:
        v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'recipes',sys.argv[2])
        try:
            walk(v)
        finally:
            v.end()
