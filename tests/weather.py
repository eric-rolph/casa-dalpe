"""Match the camera, season and hour in clear weather and rain."""
from workshop import Visitor, Path, sync_playwright, sys

out=Path('rounds')/sys.argv[1]/'judge_packet'/'weather'
with sync_playwright() as p:
    v=Visitor(p,out,sys.argv[2])
    try:
        v.start()
        for dest,tab in [('Agutter',1),('coffee',0),('pick6',2)]:
            if dest=='pick6':
                for i in range(2):
                    v.key('t')
                    v.click('next')
                    v.wait(1080)
                assert v.tele()['sky']['index']==2
            baselines=[]
            for weather,label in [('Clear skies','dry'),('Light rain','rain')]:
                v.key('t')
                v.a.locator('details > summary:visible').first.click()
                v.click('weather:'+weather)
                v.wait(1080)
                v.go(dest,tab)
                v.a.wait_for_function('app.telemetry.work?.ready')
                v.wait(810)
                state=v.tele()
                assert state['sky']['sky']==weather
                assert not state['errors'] and not v.errors
                baselines.append((state['day'],state['hour'],state['work']['hint']))
                v.snap(dest+'-'+label)
                v.key('Escape')
                v.waitfor('walk')
            assert baselines[0]==baselines[1]
            print('PASS',dest,baselines[0],flush=True)
    finally:
        v.end()
