"""Short unrecorded frame samples on a fresh profile, using the game's rolling window."""
import json
import sys
from pathlib import Path
from workshop import Visitor, sync_playwright


def measure(v, label):
    # Telemetry keeps at most 250 frame intervals. Exclude setup and transition.
    first=v.tele()['frames']
    v.a.wait_for_function('n => app.telemetry.frames >= n+260',arg=first,timeout=45000)
    state=v.tele()
    assert not state['errors'] and not v.errors
    result={key:state[key] for key in ('frames','screen','medianFrameMs','p95FrameMs','drawCalls','triangles')}
    print(label,round(result['medianFrameMs'],2),round(result['p95FrameMs'],2),flush=True)
    return result


def start_trace(v):
    # Observe presentation opportunities without screencast or audio capture.
    v.a.evaluate("""() => {
        window.frameTrace = []
        window.stalls = []
        const ref = window.frameTrace
        const sample = t => {
            if (window.frameTrace!==ref) return
            if (ref.length && t-ref[ref.length-1] > 50) {
                const state = app.telemetry
                window.stalls.push({atMs:t-ref[0],ms:t-ref[ref.length-1],screen:state.screen,
                    target:state.player.route,task:state.work?.id||null,step:state.work?.step||0})
            }
            ref.push(t)
            requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
    }""")


def end_trace(v, name):
    times=v.a.evaluate("() => {const trace=window.frameTrace; delete window.frameTrace; return trace}")
    intervals=sorted(b-a for a,b in zip(times,times[1:]) if b>a)
    assert len(intervals)>10
    info={'frames':len(intervals),'medianFrameMs':intervals[len(intervals)//2],
          'p95FrameMs':intervals[int(.95*len(intervals))],'maxFrameMs':intervals[-1],
          'intervalsAbove50ms':sum(d>50 for d in intervals)}
    print(name,info,flush=True)
    info['stalls']=v.a.evaluate('window.stalls')
    return info


out=Path('rounds')/sys.argv[1]/'judge_packet'/'pacing'
with sync_playwright() as p:
    v=Visitor(p,out,sys.argv[2])
    try:
        start_trace(v)
        v.start()
        v.wait(1200)
        initial=end_trace(v,'walk entry')
        samples={'overlook':measure(v,'overlook')}
        samples['walk entry']=initial
        start_trace(v)
        v.go('Agutter',1)
        v.operate('first-gutter')
        samples['first gutter and approach']=end_trace(v,'first gutter and approach')
        if '--entry-only' in sys.argv:
            assert not v.errors and not v.tele()['errors']
        else:
            if v.tele()['review']:v.key('Escape')
            v.go('coffee')
            samples['coffee']=measure(v,'coffee')
            v.key('Escape')
            v.go('bench',mode='bench')
            v.click('job:Bbeam')
            v.a.wait_for_function('app.telemetry.work?.ready')
            samples['loft']=measure(v,'loft')
            v.key('Escape')
            v.go('pick2',2)
            samples['gather']=measure(v,'gather')
        (out/'rolling.json').write_text(json.dumps(samples,indent=2))
    finally:
        v.end()
