"""Check the optional tool guides and a stored setting through the game UI."""
from workshop import Visitor,sync_playwright,sys,Path
with sync_playwright() as p:
 v=Visitor(p,Path('rounds')/sys.argv[1]/'judge_packet'/'guides',sys.argv[2] if len(sys.argv)>2 else None)
 a=v.a
 try:
  v.start()
  v.key('j')
  for cabin,date in [('A','1875'),('B','1859')]:
   assert date in a.locator(f'#modal [data-do="go:{cabin}entry"]').get_attribute('title')
  v.snap('dates')
  v.click('go:coffee');v.waitfor('work')
  v.wait(680);v.snap('marked')
  v.key('g');v.snap('unmarked')
  assert not a.locator('#worksite .contact').is_visible()
  v.use(v.tele()['work'])
  v.key('Escape')
  a.reload();a.wait_for_function('app?.ready');v.wait(690);v.start()
  v.key('Escape');v.click('settings')
  assert 'Off' in a.locator('[data-do="guidance"]').inner_text()
  v.snap('settings')
  v.click('guidance')
  assert 'On' in a.locator('[data-do="guidance"]').inner_text()
  assert not v.errors and not v.tele()['errors']
  print('PASS lintels, guides, input, save and settings')
 finally:v.end()
