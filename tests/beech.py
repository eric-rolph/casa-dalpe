"""Use the journal, field lens and a berry sweep with no staged game state."""
import sys
from pathlib import Path
from workshop import Visitor, sync_playwright

def trail(v):
    v.start()
    v.go('pick2', 2)
    a=v.a
    a.wait_for_function("app.telemetry.work?.ready && app.telemetry.work.settled")
    v.wait(520)
    v.snap("first")
    w=v.tele()['work']
    assert w['mode']=='sweep' and w['picked']==0
    def startpoint():
        p=v.tele()['work']['from']
        return p['x'],p['y']
    x,y=startpoint()
    mouse=a.mouse
    mouse.move(x,y)
    mouse.down(button='right')
    a.locator('#worksite.examining').wait_for()
    mouse.move(x+72,y-58,steps=10)
    mouse.wheel(0,-198)
    v.wait(430)
    v.snap('hip')
    mouse.up(button='right')
    v.wait(520)
    assert v.tele()['work']['picked']==0
    assert abs(startpoint()[0]-x)<1 and abs(startpoint()[1]-y)<1
    a.set_viewport_size({'width':390,'height':844})
    v.wait(550)
    a.locator('button.loupe').click()
    v.wait(430)
    v.snap('narrow')
    v.key('Escape')
    v.wait(550)
    assert not a.locator('#worksite.examining').count()
    assert v.tele()['work']['picked']==0
    v.operate('hips')
    v.wait(430)
    t=v.tele()
    v.snap('harvested')
    assert t['pantry']['Rose hips']==1 and t['activity']['gather']==1
    assert t['fauna']['calls']['loaded']==13 and not t['fauna']['calls']['errors']
    assert not v.errors and not t['errors']
    print('PASS real trail, inspect, drag, zoom, narrow sweep, 13 field recordings')

if __name__=='__main__':
    with sync_playwright() as p:
        v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'beech',sys.argv[2])
        try:
            trail(v)
        finally:
            v.end()
