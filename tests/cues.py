"""Compare the landing input, first observed seat and Web Audio cue scheduling.
All three use performance.now(). This does not measure speaker latency.
"""
from pathlib import Path
import json
import sys
from workshop import Visitor, sync_playwright

folder=Path('rounds')/sys.argv[1]/'judge_packet'/'cues'
with sync_playwright() as p:
    v=Visitor(p,folder,sys.argv[2])
    try:
        v.start()
        v.go('Aroof',1)
        a=v.a
        a.wait_for_function('app.telemetry.work?.ready')
        a.evaluate("""() => {
            const log = window.releaseLog={inputs:[],drops:[],frames:[],laid:0}
            let start
            for(const type of ['pointermove','pointerup']){
                addEventListener(type,()=>{start=performance.now()},true)
                addEventListener(type,()=>{
                    if(type==='pointerup')log.drops.push(start)
                    const laid=app.telemetry.slates?.Aroof?.length||0
                    if(laid>log.laid && (log.laid=laid))
                        log.inputs.push({type,start,after:performance.now()})
                })
            }
            function watch(){
                const state=app.telemetry
                const seats=state.slates?.Aroof?.length||0
                if(seats>(log.frames.at(-1)?.seats||0)){
                    log.frames.push({seenAt:performance.now(), seats,
                        cue:state.audio.filter(a=>a[0]==='schist').at(-1)})
                }
                if(log.frames.length<5)requestAnimationFrame(watch)
            }
            requestAnimationFrame(watch)
        }""")
        # Some steps set a batten and lay no stone. A row of three lands at once.
        step=0
        while a.evaluate('releaseLog.frames.length')<5:
            step+=1
            assert step<12,'five landings take fewer than twelve steps'
            a.wait_for_function('n=>app.telemetry.work?.ready && app.telemetry.work.step===n',arg=step)
            v.wait(395)
            v.use(v.tele()['work'],True)
            a.wait_for_function('n=>app.telemetry.work?.step!==n',arg=step)
            v.wait(120)
        trace=a.evaluate('releaseLog')
        rows=[]
        assert len(trace['frames'])==5<=len(trace['inputs']),trace
        for action,row in zip(trace['inputs'],trace['frames']):
            release=next(d for d in trace['drops'] if d>=action['start']-1)
            kind,at,state=row['cue']
            assert kind=='schist' and state=='running' and action['start']-1<=at<=action['after']+1,trace
            rows.append(dict(input=action,releaseAtMs=release,scheduledAtMs=at,observedAtMs=row['seenAt'],
                seats=row['seats'],event=kind,inputToScheduleMs=at-action['start']))
        assert not v.errors and not v.tele()['errors']
        (folder/'trace.json').write_text(json.dumps(rows,indent=2))
        print('PASS',len(rows),'drops, longest time from landing input to scheduled cue in ms',
              max(s['inputToScheduleMs'] for s in rows))
    finally:
        v.end()
