"""Brew on the range, walk with the cup, and drink through three real input paths.

python tests/espressoWalk.py local http://127.0.0.1:51632/ full
python tests/espressoWalk.py local http://127.0.0.1:51632/ quick --film
python tests/espressoWalk.py local http://127.0.0.1:51632/ phone

The phone case switches to emulated touch for the cup and Sip button. The full case
includes a pause, a photo, reloads, and a clay pass when using ?review.
"""
import argparse
from math import hypot
from pathlib import Path

import av
from workshop import Visitor, sync_playwright


def play(v, case, film):
    a = v.a
    full = case == 'full'
    button = a.locator('[data-do="sip"]:visible').last

    def cup():
        return v.tele()['espresso']

    def watch():
        # A sip lasts two seconds. A picture alone can take one on a busy PC, so
        # the page itself keeps the pose of every frame.
        a.evaluate("""() => {
            window.POSES = []
            if (window.WATCHING) return
            window.WATCHING = true
            const note = document.querySelector('#note')
            const look = () => {
                requestAnimationFrame(look)
                if (POSES.length < 900) POSES.push({...app.telemetry.espresso, note: note.checkVisibility({visibilityProperty: true})})
            }
            look()
        }""")

    def wait(phase, t=0):
        """The first pose in this phase that is at least t old, since watch()."""
        return a.wait_for_function("""([phase, t]) =>
            window.POSES?.find(c => c.phase === phase && c.t >= t)""", arg=[phase, t], timeout=30000).json_value()

    def check(n):
        a.wait_for_function('phase => app.telemetry.espresso?.phase === phase', arg='carry' if n else 'stowed', timeout=30000)
        state = cup()
        assert state['sips'] == n and state['visible'] == bool(n), state
        button.wait_for(state='visible' if n else 'hidden', timeout=3000)

    def reload(n, record=False):
        a.reload()
        a.wait_for_function('app.ready')
        assert not cup()['visible']
        if record:
            av.start(a)
        v.start()
        v.waitfor('walk')
        check(n)
        v.snap('resume-' + str(n))

    def sip_events():
        return [event for event in v.tele()['audio'] if event[0] == 'sip']

    if film:
        av.start(a)
    v.start()
    v.waitfor('walk')
    assert not button.is_visible()
    v.go('coffee')
    # The moka changes cameras several times between the table and range.
    # Wait for each to settle before sampling the next projected handle.
    v.operate('brew', snap=True, slow=True)
    v.waitfor('walk')
    check(3)
    if case == 'phone':
        cdp = a.context.new_cdp_session(a)
        cdp.send('Emulation.setTouchEmulationEnabled', {'enabled':True,'maxTouchPoints':5})
        def tap(x,y):
            cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
            v.wait(53)
            cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        v.wait(190)
    v.snap('holding')

    # Turn away from the stove, then walk across the open side of camp.
    # Use the same drag sensitivity as a desktop player, including on phone.
    w, h = a.viewport_size['width'], a.viewport_size['height']
    player = v.tele()['player']
    x, y = w * .48, h * .47
    a.mouse.move(x, y)
    a.mouse.down()
    a.mouse.move(x + (player['yaw'] - .93) / .0044,
                 y + (player['pitch'] + .11) / .0044, steps=25 if film else 10)
    a.mouse.up()
    v.wait(460)
    v.snap('review')
    if full and a.evaluate('typeof app.setClayMode === "function"'):
        audit = a.evaluate('app.espressoAudit()')
        assert audit['meshes'] >= 8 and audit['bad'] == 0, audit
        v.report.append(['mesh audit',audit])
        a.evaluate('app.setClayMode(true)')
        try:
            v.wait(310)
            v.snap('review-clay')
        finally:
            a.evaluate('app.setClayMode(false)')
        v.wait(310)
    if film:
        v.wait(950)

    for i, method in enumerate(('key', 'cup', 'button'), start=1):
        before = cup()
        assert before['sips'] == 4 - i and before['phase'] == 'carry', before
        v.report.append([method, before])
        events = sip_events()
        watch()
        if method == 'key':
            a.keyboard.down('a')
            v.wait(195)
            v.snap('walking')
            start = v.tele()['player']
            a.keyboard.press('q')
        elif method == 'cup':
            x, y = before['x'], before['y']
            assert 0 < x < w and 0 < y < h, before
            if case == 'phone':
                tap(x, y)
            else:
                a.mouse.click(x, y)
        elif case == 'phone':
            box = button.bounding_box()
            tap(box['x']+box['width']/2, box['y']+box['height']/2)
        else:
            button.click()
        wait('drink')
        if method == 'key':
            # A second press while raising the cup must not queue another sip.
            a.keyboard.press('q')
            a.keyboard.press('q')
        pose = wait('drink', .42)
        if i == 1:
            assert not pose['note'], pose
        v.report.append(['raising', pose])
        if full and i == 2:
            v.key('j')
            v.waitfor('journal')
            a.wait_for_function('!app.telemetry.espresso.visible')
            paused = cup()
            v.key('q')
            v.wait(540)
            v.snap('journal')
            assert not button.is_visible() and cup()['t'] == paused['t'], cup()
            assert cup()['sips'] == paused['sips'], cup()
            v.key('Escape')
            v.waitfor('walk')
        else:
            v.snap(f'sip-{i}-raising')
        pose = wait('drink', .94)
        v.snap(f'sip-{i}-mouth')
        assert abs(pose['forearm']-.261) < .001 and abs(pose['upper']-.296) < .001, pose
        assert hypot(pose['wrist'][0]-before['wrist'][0], pose['wrist'][2]-before['wrist'][2]) > .085
        v.report.append(['mouth',pose])
        if method == 'key':
            a.keyboard.up('a')
            end = v.tele()['player']
            distance = hypot(end['x'] - start['x'], end['z'] - start['z'])
            assert distance > .45, (distance, start, end)
            v.report.append(['walk', {'metres': distance, 'from': start, 'to': end}])
        pose = wait('drink', 1.65)
        assert pose['sips'] == 3 - i, pose
        v.snap(f'sip-{i}-lowering')
        if i == 3:
            pose = wait('empty')
            assert pose['visible'] and pose['sips'] == 0, pose
            v.snap('empty')
            a.keyboard.press('q')
        check(3 - i)
        v.snap(f'after-{i}')
        added = [event for event in sip_events() if event not in events]
        assert len(added) == 1, added
        if full and i == 1:
            v.key('v')
            a.wait_for_selector('#viewfinder:visible')
            a.wait_for_function('!app.telemetry.espresso.visible')
            v.key('q')
            v.key('Space')
            a.wait_for_selector('#viewfinder .roll img:visible')
            v.snap('camera')
            assert not button.is_visible() and cup()['sips'] == 2
            v.key('Escape')
            check(2)
            if film:
                av.stop(a, v.out / 'before-reload.webm')
            reload(2, record=film)
        if i < 3:
            v.wait(1400 if film else 340)

    a.keyboard.press('q')
    v.wait(810)
    check(0)
    assert len([event for event in sip_events() if event not in events]) == 1
    if film:
        v.wait(900)
        av.stop(a, v.out / (case + '.webm'))
    if full:
        reload(0)
    t = v.tele()
    assert t['activity']['coffee'] == 1 and t['screen'] == 'walk', t['activity']
    assert not t['errors'] and not v.errors, (t['errors'], v.errors)
    print('PASS', case, 'three sips, walk, empty, stowed', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build')
    parser.add_argument('url')
    parser.add_argument('case', choices=('quick', 'full', 'phone'), nargs='?', default='quick')
    parser.add_argument('--film', action='store_true')
    args = parser.parse_args()
    out = Path('rounds') / args.build / 'judge_packet' / 'espresso' / args.case
    with sync_playwright() as p:
        size = (390, 844) if args.case == 'phone' else (1280, 720)
        v = Visitor(p, out, args.url, size=size)
        try:
            play(v, args.case, args.film)
        finally:
            v.end()
