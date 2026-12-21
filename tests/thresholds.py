"""Walk from I Faggi through both cabin doors and pan from the open path."""
import math
import sys
import time
from pathlib import Path

import av
from workshop import Visitor, sync_playwright


def route(v, dest):
    v.key('j')
    v.click('journal:2' if dest == 'pick2' else 'journal:1')
    v.click('go:' + dest)
    player = v.tele()['player']
    assert player['route'] == dest, (dest, player)
    print('Walking to', dest, flush=True)


def until(v, check):
    v.a.wait_for_function(f"""() => {{
        const p = app.telemetry.player;
        return !p.route || ({check});
    }}""", timeout=40000)
    return v.tele()['player']


def drag(v, dx, dy, seconds):
    mouse = v.a.mouse
    x, y = (250 if dx > 0 else 1030), 360
    mouse.move(x, y)
    mouse.down()
    try:
        start = time.monotonic()
        while True:
            f = min(1, (time.monotonic() - start) / seconds)
            mouse.move(x + f * dx, y + f * dy)
            if f == 1:
                break
            v.wait(12)
    finally:
        mouse.up()


def aim(v, yaw, pitch):
    p = v.tele()['player']
    dx = math.remainder(p['yaw'] - yaw, math.tau) / .0044
    dy = (p['pitch'] - pitch) / .0044
    if math.hypot(dx, dy) > 6:
        drag(v, dx, dy, max(.35, math.hypot(dx, dy) / 290))
    v.wait(210)


def visit(v, house, angle):
    route(v, house + 'home')
    p = until(v, "p.location === ''")
    assert not p['location'] and p['route'], p
    v.snap(house + '-approach')
    p = until(v, f"p.location === '{house}'")
    assert p['location'] == house, p
    v.snap(house + '-door')
    v.waitfor('work')
    v.key('Escape')
    v.waitfor('walk')
    v.key('h')
    aim(v, angle + 1.2, -.12)
    p = v.tele()['player']
    assert p['location'] == house and not p['route'], p
    v.snap(house + '-inside')
    print('Inside', house, p['x'], p['z'], flush=True)
    v.wait(800)
    v.key('h')


def sweep(v, name, hour):
    v.key('t')
    v.click('hour:' + str(hour))
    v.wait(1100)
    t = v.tele()
    assert t['hour'] == hour and t['sky']['night'] == int(hour == 3)
    p = t['player']
    assert not p['route'] and not p['location'] and t['screen'] == 'walk'
    for i in range(4):
        v.snap(f'{name}-{90*i:03}')
        drag(v, -math.pi / 2 / .0044, 0, 3.5)
        v.wait(90)
        q = v.tele()['player']
        assert abs(q['yaw'] - p['yaw'] - (i+1)*math.pi/2) < .02, q
        assert (p['x'], p['z']) == (q['x'], q['z'])
    v.snap(name + '-360')
    print(name, 'full rotation', flush=True)


def walk(v, season='autumn'):
    v.start()
    if season!='autumn':
        for i in range({'winter':1, 'spring':2, 'summer':3}[season]):
            v.key('t')
            v.click('next')
            v.wait(1350)
        v.key('t')
        v.click('hour:3' if season=='winter' else 'hour:1')
        v.wait(1350)
        v.key('t')
        v.a.locator('details > summary:visible').first.click()
        v.click('weather:Clear skies' if season in ('winter','summer') else 'weather:Light rain')
        v.wait(1350)
        t=v.tele()
        if season=='winter':
            assert t['sky']['index']==1 and t['sky']['night']==1
        elif season=='summer':
            assert t['sky']['index']==3 and t['sky']['sky']=='Clear skies'
        else:
            assert t['sky']['index']==2 and t['sky']['rain']
    route(v, 'pick2')
    v.waitfor('work')
    v.key('Escape')
    v.waitfor('walk')
    v.wait(300)
    p = v.tele()['player']
    assert not p['location'] and math.hypot(p['x']+2.05, p['z']-26.7) < 2, p
    v.snap('i-faggi')
    visit(v, 'A', .79)
    visit(v, 'B', -.22)
    if season!='autumn':
        assert not v.errors and not v.tele()['errors']
        return
    route(v, 'pick2')
    p = until(v, 'p.z >= 15')
    assert p['route'] == 'pick2' and not p['location'], p
    v.key('Escape')
    v.key('h')
    aim(v, .22, .105)
    sweep(v, 'daylight', 1)
    sweep(v, 'moonrise', 3)
    v.wait(550)
    assert not v.errors and not v.tele()['errors'], (v.errors, v.tele()['errors'])


if __name__ == '__main__':
    out = Path('rounds') / sys.argv[1] / 'judge_packet'
    season=sys.argv[3] if len(sys.argv)>3 else 'autumn'
    assert season in ('autumn','winter','spring','summer')
    folder='thresholds' if season=='autumn' else 'thresholds-'+season
    with sync_playwright() as pw:
        visitor = Visitor(pw, out / folder, sys.argv[2])
        try:
            av.start(visitor.a)
            try:
                walk(visitor,season)
            finally:
                av.stop(visitor.a, out / (folder+'.webm'))
        finally:
            visitor.end()
    print('PASS', flush=True)
