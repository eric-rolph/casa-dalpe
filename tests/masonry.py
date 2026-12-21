"""Repair three joints in the beech house with the pointer, then reload."""
import sys
from pathlib import Path
from workshop import Visitor, sync_playwright
import av

out=Path('rounds')/sys.argv[1]/'judge_packet'
with sync_playwright() as p:
    v=Visitor(p,out/'masonry',sys.argv[2])
    try:
        av.start(v.a)
        try:
            v.start()
            v.go('Bwall',1)
            for i in range(3):
                if i:
                    v.click('again')
                v.operate('joint-'+str(i+1),True,True)
                assert v.tele()['repairs']['Bwall']==i+1
                v.wait(920)
            v.key('Escape')
            v.wait(1600)
        finally:
            av.stop(v.a,out/'masonry.webm')
        hints=[step['hint'] for _,step in v.report]
        assert all(any(part in hint for hint in hints) for part in ('seedling','shutter eye','moss'))
        v.a.reload()
        v.a.wait_for_function('app?.ready')
        assert v.tele()['repairs']['Bwall']==3
        assert not v.errors and not v.tele()['errors']
        print('PASS beech shoot, iron shutter eye, moss and reload')
    finally:
        v.end()
