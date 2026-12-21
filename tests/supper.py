"""Play the mountain kitchen via the journal, pointer and keys.

From work, run py -3.13 -u casa-dalpe/tests/supper.py r93 http://127.0.0.1:51632/?review
Append phone for a narrow viewport, quick to stop after the first discovery,
or gallery to cook more dishes. No state is injected.
"""
import sys
from pathlib import Path
from workshop import Visitor, sync_playwright


def play(v, options):
    a = v.a
    original = '0.1.10'
    variant = '0.1.2.10'
    infusion = '10.13'
    ingredient_filter = a.locator('select[aria-label="Filter by ingredient"]')

    def kitchen():
        return v.tele()['kitchen']

    def enter():
        v.go('cook', mode='pot')
        a.locator('.kDesk').wait_for()

    def button(cmd):
        return a.locator(f'[data-k="{cmd}"]:visible').first

    def click(*commands):
        for cmd in commands:
            button(cmd).click()

    def selected(key):
        return a.locator('.kTile.on').get_attribute('data-k') == 'select-' + key

    def center(locator):
        locator.scroll_into_view_if_needed()
        box = locator.bounding_box()
        return box['x'] + box['width']/2, box['y'] + box['height']/2

    def ready(i):
        a.wait_for_function('i => app.telemetry.work?.ready && app.telemetry.work.settled && app.telemetry.work.step === i', arg=i)
        if i == 1:
            a.wait_for_function('n => app.telemetry.frames >= n + 6', arg=v.tele()['frames'])
        v.wait(460 if i == 1 else 220)
        return v.tele()['work']

    def cook(label, key, discovery, mode='drag', process=False):
        before = kitchen()
        click('start')
        v.waitfor('work')
        for i, motion in enumerate(('drag', mode, 'drag'), 1):
            w = ready(i)
            assert w['mode'] == motion and w['total'] == 3, w
            v.report.append([label, w])
            if process:
                v.snap(f'{label}-{i}')
            v.use(w, slow=process)
        a.wait_for_function('app.telemetry.work?.plated')
        v.wait(460)
        v.snap(label + '-dish')
        assert discovery in a.locator('.dishTitle span').first.text_content(), label
        k = kitchen()
        expected = dict(before['packed'])
        expected[key] = expected.get(key, 0) + 1
        assert k['last'] == key and not k['basket'] and k['packed'] == expected, k
        assert not v.errors and not v.tele()['errors'], (v.errors, v.tele()['errors'])
        print(label, a.locator('.dishTitle h2').inner_text(), k, flush=True)

    v.start()
    enter()
    assert button('start').is_disabled()
    v.snap('01-larder')
    if 'phone' in options:
        click('add-1')
    else:
        start = center(button('add-1'))
        end = center(a.locator('.kBasket'))
        a.mouse.move(*start)
        a.mouse.down()
        try:
            a.mouse.move(*end, steps=18)
            assert a.locator('.kBasket.drop').is_visible()
            v.snap('02-drag')
        finally:
            a.mouse.up()
    assert kitchen()['basket'] == ['Potato'], kitchen()
    click('add-0', 'add-10', 'add-12', 'add-12')
    assert button('add-1').is_disabled() and kitchen()['basket'][-2:] == ['Apple', 'Apple']
    click('remove-3', 'remove-3')
    basket = ['Potato', 'Toma', 'Sage']
    assert kitchen()['basket'] == basket, kitchen()
    assert a.locator('.filled .produce').first.bounding_box()['width'] > 25
    v.snap('03-basket')

    # Leave after tipping the ingredients in. No consumption or discovery yet.
    before = kitchen()
    click('start')
    v.waitfor('work')
    w = ready(1)
    v.report.append(['cancel', w])
    v.use(w)
    ready(2)
    v.key('Escape')
    v.waitfor('walk')
    assert kitchen() == before, kitchen()
    enter()
    cook('04-skillet', original, 'New mountain recipe', process=True)
    assert kitchen()['pages'] == kitchen()['entries'] == 1
    click('star')
    assert button('star').get_attribute('aria-pressed') == 'true'
    assert kitchen()['stars'] == [original]
    click('book')
    v.waitfor('pot')
    assert selected(original)
    v.wait(260)
    v.snap('05-discovery')

    click('group-stars')
    assert a.locator('.kTile').count() == 1
    ingredient_filter.select_option(label='Rice')
    assert a.locator('.kTile').count() == 0
    ingredient_filter.select_option(label='Sage')
    assert selected(original)
    v.snap('06-filter')
    click('load')
    assert kitchen()['basket'] == ['Toma', 'Potato', 'Sage'], kitchen()
    v.wait(260)
    v.snap('07-memory')
    if 'quick' in options:
        return

    click('linens', 'cloth-1')
    assert kitchen()['linen'] == 1
    assert button('cloth-2').is_disabled()
    v.snap('07-linens')
    click('tab-mix', 'add-2')
    cook('08-onion', variant, 'New variation')
    click('pack')
    v.waitfor('walk')
    assert kitchen()['pages'] == 1 and kitchen()['entries'] == 2
    enter()
    click('tab-pack', 'select-' + variant)
    v.snap('09-packed')
    click('taste')
    v.waitfor('walk')
    assert kitchen()['packed'] == {original: 1}, kitchen()

    enter()
    click('tab-book', 'group-made')
    assert a.locator('.kTile').count() == 1
    if selected(variant):
        click('prev')
    assert selected(original)
    click('next')
    assert selected(variant)
    v.snap('10-versions')
    click('prev', 'load')
    cook('11-repeat', original, 'From your book')
    click('pack')
    v.waitfor('walk')
    assert kitchen()['packed'] == {original: 2} and kitchen()['entries'] == 2, kitchen()

    enter()
    click('tab-book', 'select-3.5.15')
    assert a.locator('.kTile.on.secretTile').is_visible()
    assert 'Porcini' in a.locator('.kWarn').inner_text()
    assert button('reveal-16').is_visible() and not button('load').is_visible()
    v.snap('12-missing')
    click('pin-16')
    assert kitchen()['pin'] == 16
    v.snap('13-clue')
    click('add-13', 'add-10')
    cook('14-infusion', infusion, 'New improvisation', 'scrub', True)
    click('eat')
    v.waitfor('walk')
    k = kitchen()
    assert k['pick'] == 1 and k['packed'] == {original: 2}, k
    assert k['entries'] == 3 and k['pages'] == 1
    a.reload()
    a.wait_for_function('window.app?.ready')
    v.wait(690)
    v.start()
    assert kitchen() == k, kitchen()
    enter()
    click('tab-book', 'group-made', 'select-' + infusion)
    v.snap('15-freestyle')
    click('tab-mix', 'classic')
    v.snap('16-classic')
    v.click('meal:0')
    v.operate('classic')
    assert v.tele()['meals']['Polenta & toma'] == 1
    if v.tele()['review']:
        v.key('Escape')

    # The meal bonus lasts until the next actual gather, even across a reload.
    v.go('pick2')
    v.operate('rosehips')
    assert v.tele()['pantry']['Rose hips'] == 2 and kitchen()['pick'] == 0
    if v.tele()['review']:
        v.key('Escape')
    enter()
    click('shelf-2', 'add-17', 'add-17')
    assert button('add-17').is_disabled()
    v.snap('17-gathered')
    click('clear', 'shelf-0', 'add-3', 'add-5', 'add-2')
    cook('18-risotto', '2.3.5', 'New mountain recipe', 'turn', True)
    click('pack')
    v.waitfor('walk')
    assert kitchen()['pages'] == 2 and kitchen()['entries'] == 4

    if 'gallery' in options:
        for name, key, motion in (
            ('pancake', '4.7.12', 'drag'), ('jam', '12.12.13', 'scrub'),
            ('gnocchi', '1.4.5.9', 'drag'), ('pasta', '5.10.14', 'drag'),
            ('tart', '5.7.9.12', 'scrub'), ('cake', '4.5.7.8.9', 'scrub'),
            ('soup', '2.6.11', 'turn'), ('polenta', '0.8.9', 'turn'),
        ):
            enter()
            click('tab-book', 'group-ready', 'select-' + key)
            if a.locator('[data-k^="reveal-"]').count():
                a.locator('[data-k^="reveal-"]').click()
            click('load')
            cook(name, key, 'New mountain recipe', motion)
            click('pack')
            v.waitfor('walk')
        assert kitchen()['pages'] == 10


if __name__ == '__main__':
    flags = set(sys.argv[3:])
    phone = 'phone' in flags
    folder = Path('rounds') / sys.argv[1] / 'judge_packet' / ('supper-phone' if phone else 'supper')
    with sync_playwright() as p:
        v = Visitor(p, folder, sys.argv[2], (390, 844) if phone else (1280, 720))
        try:
            play(v, flags)
            assert not v.errors and not v.tele()['errors'], (v.errors, v.tele()['errors'])
            print('Kitchen regression passed', flush=True)
        finally:
            v.end()
