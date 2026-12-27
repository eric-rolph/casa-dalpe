"""Read the animated grip poses during real pointer input and after leaving work."""
import math
from workshop import Visitor, sys, sync_playwright, json

class HandVisitor(Visitor):
 def use(self,work,slow=False):
  self.a.evaluate("""() => {
    const run=window.gripSample={poses:[]}
    function read() {
      const w=app.telemetry.work
      if(w?.grips?.length) run.poses.push([w.step,w.phase,w.grips.map(g=>({...g})),performance.now()/1000])
      run.frame=requestAnimationFrame(read)
    }
    read()
  }""")
  try:
   super().use(work,True)
   if work['mode']=='tap': self.wait(385)
   if work['id']=='Bbeam' and work['step']==3:
    self.a.wait_for_function("app.telemetry.work?.step===4")
   if work["id"]=="Bbeam" and work["step"]==7:
    self.a.wait_for_function("!app.telemetry.work")
  finally:
   poses=self.a.evaluate("()=>{cancelAnimationFrame(gripSample.frame);return gripSample.poses}")
   self.motion.extend([work['id'],*p] for p in poses if p[0]==work['step'])

def check(v):
 if '--film' in sys.argv:
  import av
  av.start(v.a)
 v.start()
 v.motion=[]
 for key in ['Bgutter','Abeam','Bbeam','Awall']:
  if v.tele()['screen']!='bench': v.go('bench',mode='bench')
  v.click('job:'+key)
  v.operate(key,True,slow=True)
  assert v.tele()['work'] is None
  v.key('Escape')
 if '--film' in sys.argv: av.stop(v.a, v.out/'hands.webm')
 (v.out/'wrist-track.json').write_text(json.dumps(v.motion,indent=1))
 # A tool appears during the incoming camera move, before its step
 # counter advances. Verify seam continuity on these frames as well.
 # Measure travel only during each of the eighteen actual tool strokes.
 strokes={('Bgutter',1):'Drawknife',('Bgutter',2):'Trough',('Bgutter',4):'Mallet',('Bgutter',6):'Enamel mug grip',
          ('Abeam',1):'Haul strap',('Abeam',2):'Chisel',('Abeam',3):'Brace',('Abeam',4):'Mallet',('Bbeam',2):'Winch',('Bbeam',3):'Jack',('Bbeam',4):'Chisel',('Bbeam',5):'Brace',('Bbeam',6):'Mallet',('Bbeam',7):'Prop',
          ('Awall',1):'Lime mixer',('Awall',2):'Scraper',('Awall',3):'Trowel',('Awall',4):'Trowel'}
 # An attached hand can still teleport through the frame during a
 # handoff. Include the incoming chisel while step 3 is winding down
 # and the prop's departure after the drag has finished.
 for step,name in ((3,'Chisel'),(7,'Prop')):
  track=[([g[k] for k in 'xyz'],now) for job,n,_,grips,now in v.motion if job=='Bbeam' and n==step
         for g in grips if g['name']==name]
  assert len(track)>=3,(name,len(track))
  travel=math.dist(track[0][0],track[-1][0])
  # The prop falls away at up to 4.5 m/s. A picture that came late on a busy
  # PC shows it further on, and that is no jump.
  jump=max(math.dist(a,b)-5.5*max(0,min(.1,t-s)-.03) for (a,s),(b,t) in zip(track,track[1:]))
  assert travel>(.58 if name=='Chisel' else 2),(name,travel)
  assert jump<.34,(name,jump)
  print(name,'handoff samples',len(track),'max step m',round(jump,4))
 tracks={}
 for job,step,phase,grips,_ in v.motion:
  for g in grips:
   assert g['active'] and 0<=g['gap']<.001, g
   assert all(math.isfinite(g[k]) for k in ('x','y','z')),g
   if strokes.get((job,step))==g['name']:
    tracks.setdefault((g['name'],g['side'],job,step),[]).append(g)
 assert {(k[2],k[3]) for k in tracks}==strokes.keys(),tracks.keys()
 for hand in ['Mallet','Chisel','Trowel','Drawknife','Enamel mug grip']:
  assert any(k[0]==hand for k in tracks),tracks.keys()
 assert {k[1] for k in tracks if k[0]=='Drawknife'}=={-1,1}
 for name,rows in tracks.items():
  travel=max(math.dist([rows[0][d] for d in 'xyz'],[row[d] for d in 'xyz']) for row in rows)
  print(name,len(rows),'samples, max wrist seam offset mm',round(max(row['gap'] for row in rows)*1000,5),'range m',round(travel,4))
  assert len(rows)>=3 and travel>.003
 assert not v.errors, v.errors
 print('PASS',len(v.motion),'frames with one or more active grips')

if __name__=='__main__':
 with sync_playwright() as p:
  v=HandVisitor(p,'rounds/'+sys.argv[1]+'/judge_packet/hands',sys.argv[2])
  try: check(v)
  finally:v.end()
