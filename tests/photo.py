"""Photograph the same cabins in two lights, then manage the local album via the UI."""
import base64
from io import BytesIO
from PIL import Image, ImageStat
from workshop import Visitor, sync_playwright, sys, Path

out = Path('rounds') / sys.argv[1] / 'judge_packet' / 'photo'


def print_stats(image):
    src = image.get_attribute('src')
    assert src.startswith('data:image/jpeg;base64,')
    with Image.open(BytesIO(base64.b64decode(src.split(',', 1)[1]))) as jpeg:
        gray = jpeg.convert('L')
        stats = ImageStat.Stat(gray)
        assert min(gray.size) > 200 and stats.stddev[0] > 4, (gray.size, stats.stddev)
        return gray.size, round(stats.mean[0], 2)


with sync_playwright() as p:
    v = Visitor(p, out, sys.argv[2], size=(1600, 1000))
    a = v.a
    finder = a.locator('#viewfinder')
    roll = a.locator('#prints [data-frame]')
    photos = a.locator('#prints figure img')

    def button(name):
        a.click('[data-photo="' + name + '"]')

    def album_button(name):
        a.click('#prints [data-act="' + name + '"]')

    def count(n):
        a.wait_for_function("n => parseInt(document.querySelector('.roll b').textContent) === n", arg=n, timeout=5000)
        v.wait(375)

    try:
        v.start()
        v.key('v')
        assert finder.is_visible() and a.is_hidden('#hud')
        v.key('Equal')
        assert a.is_visible('[data-lens="1"][aria-pressed=true]')
        v.key('Minus')
        assert a.is_visible('[data-lens="0"][aria-pressed=true]')
        button('grid')
        assert a.is_visible('.finder-frame.thirds')
        a.mouse.move(2, 2)
        v.wait(380)
        v.snap('viewfinder')
        v.key('Space')
        count(1)
        v.key('v')
        assert finder.is_hidden() and a.is_visible('#hud')
        v.key('t')
        v.click('hour:3')
        v.wait(1440)
        assert v.tele()['hour'] == 3
        v.key('v')
        v.key('Enter')
        count(2)
        v.key('Escape')
        assert finder.is_hidden() and v.tele()['screen'] == 'walk'
        assert not v.errors and not v.tele()['errors']

        a.reload()
        a.wait_for_function('app?.ready')
        a.set_viewport_size({'width': 1280, 'height': 700})
        v.start()
        v.key('j')
        v.click('album')
        assert roll.count() == 2
        album_button('compare')
        assert photos.count() == 2
        assert 'Golden hour' in a.locator('figcaption').first.inner_text()
        assert 'Moonrise' in a.locator('figcaption').last.inner_text()
        day, night = [print_stats(photos.nth(i)) for i in (0, 1)]
        # Encoding may downsample foliage in the brighter frame to fit the per-print budget.
        assert abs(day[0][0] / day[0][1] - night[0][0] / night[0][1]) < .01
        assert day[1] > night[1] + 5, (day, night)
        a.mouse.move(1, 1)
        v.wait(350)
        v.snap('pair')
        with a.expect_download(timeout=6000) as download:
            a.click('#prints a[download]')
        assert download.value.suggested_filename.endswith('.jpg')
        assert download.value.path().stat().st_size > 4000
        album_button('remove')
        album_button('keep')
        assert roll.count() == 2
        album_button('remove')
        album_button('delete')
        assert roll.count() == 1 and print_stats(photos.first) == day
        v.key('Escape')
        v.key('t')
        v.click('hour:2')
        v.wait(1440)

        a.set_viewport_size({'width': 390, 'height': 844})
        v.key('j')
        v.click('journal:3')
        v.click('camera')
        finder.wait_for()
        a.mouse.move(2, 2)
        v.wait(510)
        v.snap('portrait')
        button('trip')
        count(2)
        button('album')
        portrait = print_stats(photos.first)
        assert portrait[0][1] > portrait[0][0]
        assert a.locator('.sheet').evaluate('s => s.scrollWidth <= s.clientWidth + 1')
        a.mouse.move(1, 1)
        v.wait(360)
        v.snap('phone-album')
        v.key('Escape')
        v.key('p')
        v.click('settings')
        v.click('reset')
        v.click('erase')
        v.start()
        v.key('j')
        v.click('album')
        assert roll.count() == 0 and a.is_visible('#prints .note')
        assert not v.errors and not v.tele()['errors'], (v.errors, v.tele()['errors'])
        print('PASS camera controls, reload, album comparison, JPEG, removal, reset and phone', day, night, portrait)
    finally:
        v.end()
