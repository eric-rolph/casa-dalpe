"""Follow the new garden-to-fire loop, including visitor availability at moonrise."""
from workshop import Visitor, sync_playwright, sys, Path
import av

out=Path('rounds')/sys.argv[1]/'judge_packet'
with sync_playwright() as p:
    v=Visitor(p,out/'orto',sys.argv[2])
    def leave():
        if v.tele()['review']:v.key('Escape')
    try:
        av.start(v.a)
        try:
            v.start()
            v.snap('start')
            v.go('garden')
            v.operate('plant',True,True)
            assert v.tele()['garden']['sown']==0
            leave()
            v.go('garden',mode='growing')
            v.snap('rest')
            v.click('day:1')
            v.wait(1690)
            v.go('garden')
            v.operate('gather',True,True)
            assert v.tele()['pantry']['Ribbed tomatoes']==1
            leave()
            v.key('t')
            v.click('hour:2')
            v.wait(1300)
            v.go('tripod')
            v.operate('supper',True,True)
            assert v.tele()['pantry']['Ribbed tomatoes']==0
            v.wait(1700)
            v.snap('two-bowls')
            leave()
            v.key('t')
            v.click('hour:3')
            v.wait(1360)
            v.snap('firelight')
            assert v.tele()['visitorAtTable'] is None
            assert 'visit' not in v.a.locator('#note').inner_text()
            v.key('j')
            assert not v.a.locator('[data-do="go:guest"]:visible').count()
            v.key('Escape')
        finally:
            av.stop(v.a,out/'orto.webm')
        v.a.reload()
        v.a.wait_for_function('app?.ready')
        assert v.tele()['supper']=='Tomato and bread soup' and v.tele()['feast']==1
        assert not v.errors and not v.tele()['errors']
        print('PASS crop to soup, sleep and reload')
    finally:
        v.end()
