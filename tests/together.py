"""Drive the table through visible controls and projected pointer input."""
from pathlib import Path
import sys,json
from check import sync_playwright, openpage

out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'together'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    b, a = openpage(p,sys.argv[2]+'?review',(1280,720),False)
    a.set_default_timeout(90000)
    def ready():
        a.wait_for_function('window.pairQA?.telemetry.ready')
    def pt(x,z,y=0):
        return a.evaluate('p=>pairQA.project(...p)',[x,z,y])
    events=[]
    def snap(name):
        a.wait_for_timeout(400)
        a.screenshot(path=str(out/(name+'.jpg')),quality=92)
        events.append([name,t()])
        print(name,flush=True)
    def press(cmd):
        a.locator('[data-action="'+cmd+'"]').click()
    def t():
        return a.evaluate('pairQA.telemetry')
    def drag(x,z,u,w,y=.022):
        a.mouse.move(*pt(x,z,y));a.mouse.down()
        a.mouse.move(*pt(u,w,y),steps=12);a.mouse.up()
    try:
        ready();snap('start')
        press('ritual');snap('coffee')
        drag(-.35,-.07,0,-.04,0);drag(.35,-.07,0,-.04,0)
        a.wait_for_timeout(320);snap('cheers')
        assert t()['status']=='Salute!',t()
        a.wait_for_timeout(1350)
        a.mouse.click(*pt(-.32,.205));a.wait_for_timeout(260);snap('taste')
        a.mouse.click(*pt(.35,-.07));a.wait_for_timeout(900)
        assert 'sip' in [q[0] for q in t()['audio']],t()
        press('stones');snap('stones')
        for i,n in enumerate([1,2,0,1,0,0,1,0,1,0,0,2,1,0,1]):
            for _ in range(n):
                a.mouse.click(*pt((i%5-2)*.148,(i//5-1)*.148))
        snap('solved')
        assert t()['solved'],t()
        press('stamp');snap('seal')
        press('stones');press('next');assert not t()['solved']
        press('paint')
        drag(-.51,-.195,-.15,.15);drag(.51,-.195,.04,.18);snap('duet')
        assert t()['strokes']==[0,1],t()
        press('undo0');assert t()['strokes']==[1]
        drag(-.51,-.065,.02,.18)
        press('frame');snap('join')
        drag(-.55,.04,-.42,.04);drag(.55,.01,.42,.01);snap('seated')
        assert t()['locks']==[1,1],t()
        press('hangA');snap('house')
        assert a.evaluate('JSON.parse(localStorage["casa-dalpe.together.v1"]).hung.trail').pop()==4
        a.reload();ready();assert t()['hung']=='A' and t()['strokes']==[1,0],t()
        for where in ['B','tent']:
            press('hang'+where);press('confirm');snap(where)
            press('return')
        press('edit');press('view');press('fresh')
        assert t()['hung']=='tent' and not t()['strokes']
        cdp=a.context.new_cdp_session(a)
        cdp.send('Emulation.setTouchEmulationEnabled', {'enabled':True,'maxTouchPoints':5})
        def touch(kind, coords):
            cdp.send('Input.dispatchTouchEvent', {'type':kind,'touchPoints':[
                dict(zip(['x','y'],pt(x,z,.022)),id=i+1,force=.69) for i,(x,z) in enumerate(coords)]})
        touch('touchStart',[(-.23,0),(.23,0)])
        for i in range(1,13):
            touch('touchMove',[(-.23+i*.028,i*.01),(.23-i*.028,-.011*i)])
        touch('touchEnd',[])
        assert t()['strokes']==[0,1],t()
        snap('touch')
        press('undo0');assert t()['strokes']==[1]
        press('paper')
        a.set_viewport_size({'width':390,'height':844})
        drag(.195,-.38,-.21,.14)
        snap('phone')
        press('ritual');snap('phone-coffee')
        before=t()['cups']
        touch('touchStart',[(-.35,-.07),(.35,-.07)])
        assert all(c['held'] for c in t()['cups']), t()
        touch('touchCancel',[])
        a.wait_for_timeout(630)
        assert t()['cups']==before,t()
        press('raise0');snap('ready')
        assert [c['raised'] for c in t()['cups']]==[True,False]
        press('raise0')
        a.wait_for_timeout(430)
        # The cups go home within a second of the toast, and a picture can take longer than that.
        a.evaluate('(()=>{window.both=false;(function look(){both||=pairQA.telemetry.cups.every(c=>c.raised);if(!both)requestAnimationFrame(look)})()})()')
        touch('touchStart',[(-.35,-.07),(.35,-.07)])
        for i in range(1,11):
            touch('touchMove',[(-.35+i*.025,-.07),(.35-i*.025,-.07)])
        touch('touchEnd',[])
        snap('phone-toast')
        assert a.evaluate('both') and t()['status']=='Salute!',t()
        press('stones');snap('phone-board')
        a.evaluate('pairQA.clay(true)');snap('clay')
        assert not t()['errors'] and a.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("casa-dalpe")).length')==1,t()
        if 'http' in sys.argv[2]:
            a.goto(sys.argv[2].split('together.html')[0]+'camp.html?review')
            a.wait_for_function('window.app?.ready')
            assert not a.evaluate('app.telemetry.errors')
        print('PASS table, independent brushes, simultaneous touch, persistence, games, toast')
    finally:
        (out/'input-log.json').write_text(json.dumps(events, indent=2))
        b.close()
