"""Check the optional tool guides and a stored setting through the game UI."""
from workshop import Visitor,sync_playwright,sys,Path
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'guides',sys.argv[2] if len(sys.argv)>2 else None)
 a=v.a
 try:
  v.start()
  v.key('j')
  text=a.locator('#modal').inner_text()
  assert '1875' in text and '1859' in text
  v.snap('dates')
  v.click('go:coffee');v.waitfor('work')
  v.wait(680);v.snap('marked')
  v.key('g');v.snap('unmarked')
  assert not a.locator('#worksite .contact').is_visible()
  v.use(v.tele()['work'])
  v.key('Escape')
  a.reload();a.wait_for_function('app?.ready');v.wait(690);v.start()
  v.key('Escape');v.click('settings')
  assert 'Hidden' in a.locator('[data-do="guidance"]').inner_text()
  v.snap('settings')
  v.click('guidance')
  assert 'Shown' in a.locator('[data-do="guidance"]').inner_text()
  assert not v.errors and not v.tele()['errors']
  print('PASS lintels, guides, input, save and settings')
 finally:v.end()
