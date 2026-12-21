"""Check the actual seated guest and the shared work surface."""
from workshop import Visitor, Path, sync_playwright, sys

out=Path('rounds')/sys.argv[1]/'judge_packet'/'visits'
with sync_playwright() as p:
    v=Visitor(p,out,sys.argv[2])
    def seat(index):
        v.a.wait_for_function("n=>app.telemetry.visitorAtTable===n",arg=index,timeout=4500)
        assert not v.errors and not v.tele()['errors']
    def work(index,label):
        v.waitfor('work')
        v.wait(590)
        seat(None)
        v.snap(str(index)+'-'+label)
        v.key('Escape')
        v.waitfor('walk')
        seat(index)
    try:
        v.start()
        for i in range(3):
            v.key('t')
            v.click('day:1' if i==0 else 'day:2')
            v.wait(1080)
            seat(i)
            v.snap(str(i)+'-welcome')
            v.go('guest',mode='guest')
            v.click('chat')
            work(i,'coffee')
            if i==0:
                v.go('guest',mode='guest')
                v.click('accept')
            v.key('j')
            v.click('journal:2')
            v.click('pot')
            v.click('meal:13' if i==0 else 'meal:0')
            work(i,'cooking')
            v.key('j')
            v.click('journal:3')
            v.click('draw:0')
            work(i,'drawing')
            v.snap(str(i)+'-returned')
            print('PASS guest',i,'returned after coffee, cooking and sketching',flush=True)
    finally:
        v.end()
