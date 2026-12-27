"""A tab left on the title must not overwrite a morning played in another."""
import sys
from playwright.sync_api import sync_playwright
from reach import FLAGS

with sync_playwright() as p:
 browser=p.chromium.launch(channel='msedge',headless=True,args=FLAGS)
 try:
  ctx=browser.new_context(viewport=dict(width=1024,height=640))
  ctx.add_init_script("""if(!localStorage.getItem('casa-dalpe.visit'))
    localStorage.setItem('casa-dalpe.visit','casa-dalpe.1')""")
  errors=[]
  def title():
   a=ctx.new_page()
   a.on('pageerror',lambda err:errors.append(str(err)))
   a.set_default_timeout(120000)
   a.goto(sys.argv[2])
   a.wait_for_function("window.app?.ready && app.telemetry.screen==='title'")
   return a
  older=title()
  assert older.evaluate('app.telemetry.day')==0
  older.evaluate("""window.sawMorning=false
   addEventListener('storage',e=>{
    if(e.key==='casa-dalpe.1' && JSON.parse(e.newValue)?.day===1)window.sawMorning=true
   })""")
  active=title()
  active.click('#walk')
  active.wait_for_function("app.telemetry.screen==='walk'")
  active.keyboard.press('t')
  active.locator('[data-do="day:1"]:visible').last.click()
  active.wait_for_function("app.telemetry.day===1 && app.telemetry.screen==='walk'")
  saved="JSON.parse(localStorage.getItem('casa-dalpe.1')).day"
  active.wait_for_function(saved+'===1')
  older.wait_for_function('window.sawMorning||window.app?.telemetry.day===1',polling=100)
  active.close()
  older.bring_to_front()
  # In headless Edge both pages can be visible. Pressing the old title's
  # Continue button must also refresh the save before entering the world.
  older.evaluate("if(window.app?.ready&&app.telemetry.day===0)document.querySelector('#walk').click()")
  older.wait_for_function('window.app?.ready && app.telemetry.day===1',polling=100)
  assert older.evaluate(saved)==1
  assert older.evaluate("app.telemetry.screen==='title' && document.querySelector('#walk').textContent==='Continue'")
  older.click('#walk')
  older.wait_for_function("app.telemetry.screen==='walk'")
  assert older.evaluate(saved)==older.evaluate('app.telemetry.day')==1
  assert not errors and not older.evaluate('app.telemetry.errors'),errors
  print('The newly saved morning survived both tabs.')
 finally:
  browser.close()
