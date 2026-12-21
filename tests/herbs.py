"""Hang fennel first, interrupt winding, reload and check all three hooks."""
from workshop import Visitor, sync_playwright, sys, Path, json

def run(p, index):
    out = Path('rounds')/sys.argv[1]/'judge_packet'/'herbs'/str(index)
    v=Visitor(p, out, sys.argv[2])
    a=v.a
    def reload():
        a.reload()
        a.wait_for_function('app?.ready')
        v.wait(610)
        v.start()
    def step(prev=0):
        a.wait_for_function('i=>app.telemetry.work?.ready&&app.telemetry.work.step!==i',arg=prev,timeout=8000)
        v.wait(255)
        return v.tele()['work']
    def perform(w, alternative=None):
        action=w if alternative is None else {**w,**w['choices'][alternative]}
        v.report.append(['drying',action])
        v.use(action)
    try:
        v.start()
        v.go('bench', mode='bench')
        v.click('job:Bhome')
        for i in range(3):
            if i:v.click('again')
            v.operate('joinery'+str(i))
        # Measure frame intervals in the page. The measuring callback doesn't touch game state.
        a.evaluate("""()=>{const frames=window.performanceFrames=[]
        function tick(t){frames.push(t); if(frames.length<3000)requestAnimationFrame(tick)}
        requestAnimationFrame(tick)}""")
        v.click('again')
        w=step()
        while w['step']<3:
            perform(w)
            w=step(w['step'])
        assert len(w['choices'])==3,w
        v.snap('choose')
        perform(w,-1)
        w=step(w['step'])
        assert 'wild fennel' in w['hint'] and v.tele()['herbs']==[2],w
        frames=a.evaluate('window.performanceFrames')
        dt=sorted(b-a for a,b in zip(frames,frames[1:]))
        (out/'frames.json').write_text(json.dumps(frames))
        print('Cold rack',index,len(dt),'frames, p95',round(dt[int(len(dt)*.95)],2),'max',round(max(dt),2),flush=True)
        v.snap('fennel')
        v.key('Escape')
        reload()
        v.go('bench',mode='bench')
        v.click('job:Bhome')
        w=step()
        assert 'wild fennel' in w['hint'] and v.tele()['herbs']==[2]
        v.snap('after-reload')
        perform(w)
        w=step(w['step'])
        assert len(w['choices'])==2
        perform(w,-1)
        w=step(w['step'])
        assert 'meadow sage' in w['hint']
        a.keyboard.down('Space')
        try:
            w=step(w['step'])
        finally:a.keyboard.up('Space')
        assert len(w['choices'])==1
        perform(w)
        w=step(w['step'])
        assert 'mountain thyme' in w['hint']
        perform(w)
        v.waitfor('walk')
        assert v.tele()['herbs']==[2,1,0] and v.tele()['repairs']['Bhome']==4
        v.snap('on-the-wall')
        reload()
        assert v.tele()['herbs']==[2,1,0] and v.tele()['repairs']['Bhome']==4
        assert not v.errors and not v.tele()['errors']
        print('PASS fennel, sage, thyme, Space input and two reloads', flush=True)
    finally:v.end()

with sync_playwright() as p:
    for index in range(int(sys.argv[3]) if len(sys.argv)>3 else 1):
        run(p,index)
