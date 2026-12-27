from check import *
import json,os,statistics,sys
from pathlib import Path
label=sys.argv[1] if len(sys.argv)>1 else 'test'
base=sys.argv[2] if len(sys.argv)>2 else os.environ.get('CASA_URL','http://127.0.0.1:51632').rstrip('/')+'/camp.html'
out=Path('rounds')/label/'judge_packet'
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
 b,a=openpage(p,base,size=(980,602))
 a.wait_for_function('app?.ready')
 a.wait_for_timeout(695);a.click('#walk')
 tele=lambda:a.evaluate('app.telemetry')
 def click(k):a.locator('[data-do="'+k+'"]:visible').last.click()
 def route():
  a.keyboard.press('j');click('journal:2');click('go:pick6')
 a.keyboard.down('w');a.wait_for_timeout(1280);a.keyboard.up('w');a.wait_for_timeout(400)
 walking=tele()
 route();a.wait_for_timeout(2240)
 guided=tele()
 a.keyboard.down('d');a.wait_for_timeout(250);a.keyboard.up('d');a.wait_for_timeout(560)
 stopped=tele();a.wait_for_timeout(1400);still=tele()
 assert guided['player']['route']=='pick6' and not stopped['player']['route'] and not still['player']['route']
 route();a.wait_for_function("app.telemetry.screen=='work'",timeout=34000)
 final=tele()
 footsteps=[e[1] for e in final['audio'] if e[0] in ['step','floor','leaves','snow']]
 median=statistics.median(j-i for i,j in zip(footsteps,footsteps[1:]))
 print(median, 'ms per step', len(footsteps),'steps')
 assert 350<median<640 and not final['errors']
 (out/'manual-movement.json').write_text(json.dumps(dict(walk=walking,route=guided,interrupted=stopped,waiting=still,resumed=final,medianStepMs=median),indent=2))
 b.close()
