"""Interrupt a course between impacts. Only fully seated slate is permanent."""
from workshop import Visitor, sync_playwright, sys, Path
with sync_playwright() as p:
    v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'contact',sys.argv[2])
    a=v.a
    def load():
        v.start()
        v.go('bench',mode='bench')
        v.click('job:Aroof')
        v.wait(420)
    try:
        load()
        v.key('b')
        w=v.tele()['work']
        left=w['choices'][1]
        m=a.mouse
        x,y=(left['from'][k] for k in ['x','y'])
        m.move(x,y)
        m.down()
        m.move(x+66,y-30,steps=6)
        m.up()
        v.wait(320)
        v.snap('miss')
        assert not v.tele().get('slates')
        centres=a.locator('#worksite .gripMark,#worksite .contact').evaluate_all(
            'els=>els.map(o=>{const r=o.getBoundingClientRect();return Math.round(r.x+r.width*.5)})')
        assert len(set(centres))==3,centres
        v.use({**w,**left})
        # Let the leading stone settle and put the tool down before impact two.
        a.wait_for_function('app.telemetry.slates?.Aroof?.length>0')
        a.keyboard.press('Escape')
        v.waitfor('walk')
        assert v.tele()['slates']['Aroof']==[0],v.tele()['slates']
        v.snap('one-stone')
        a.reload()
        a.wait_for_function('app?.ready')
        load()
        t=v.tele()
        assert t['slates']['Aroof']==[0] and t['repairs']['Aroof']==0
        v.snap('one-after-reload')
        v.key('b')
        assert v.tele()['work']['total']==21
        v.operate('finish')
        assert v.tele()['repairs']['Aroof']==1
        assert not v.errors
        print('PASS three markers, missed lift, first contact, interrupted roll, reload and hand finish')
    finally:v.end()
