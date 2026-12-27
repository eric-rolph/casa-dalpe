"""Inside both cabins, part four: the first year. Spice cupboard, shop, herbs, and things put into other things."""
from touch_rooms import Rooms
from reach import Hands
FARM=dict(clear=3,camp=3,cargo=3,heat=3,herbs=3,path=6,rounds=4,base=dict(A=8,B=8))
PAGE="(()=>{const c=document.createElement('canvas');c.width=300;c.height=160;const q=c.getContext('2d');q.fillStyle='#efe2c4';q.fillRect(0,0,300,160);q.lineWidth=3;q.strokeStyle='#4a3626';q.strokeRect(70,60,130,70);q.beginPath();q.moveTo(55,64);q.lineTo(135,20);q.lineTo(215,64);q.stroke();return c.toDataURL()})()"
class First(Rooms):
 def __init__(s,**k):
  st=dict(day=6,hour=k.pop('hour',1),farm=FARM);Hands.__init__(s,shots='capture-rooms',state=st,established=False,**k)
def main():
 with First() as h:
  # The painted cupboard: doors, a cork, a pinch over the pot.
  h.at('A',-1.6,-1.0,'A cupboard door right',wait=1.2);h.shot('cupboard')
  h.swing('A cupboard door left',-1.95);h.swing('A cupboard door right',1.95);assert h.val('A cupboard door left')<-1.5 and h.val('A cupboard door right')>1.5
  h.at('A',-1.7,-1.0,'A sage cork');h.shot('spices');h.grab('A sage cork');h.aside();h.grab('A sage jar');h.at('A',-2.65,-.75,'A soup pot')
  h.aside();h.swing('A cupboard door left',0)
  # A pinch of lavender seasons the open pot.
  h.at('A',-2.75,-.75,'A pot lid');h.grab('A pot lid');h.aside();h.at('A',1.0,-.58,'A lavender');h.grab('A lavender');h.shot('bunch');h.at('A',-2.75,-.75,'A soup pot');h.give('A lavender','A soup pot');assert h.get('A soup pot','t.scent')=='lavender',h.get('A soup pot','t.scent');h.shot('seasoned');h.aside()
  # The old bench: chisel, plane, mallet and the long bar of the vise.
  h.at('B',-2.6,-.7,'B bench mallet',wait=1);h.shot('shop');h.grab('B bench mallet');h.look_at(*h.thing('B old plane')['at']);h.use(wait=.6);h.shot('struck');h.aside()
  h.at('B',-2.75,-.62,'B leg vise');v=h.val('B leg vise');h.pull('B leg vise',(0,-70),(-60,-90),(-90,-20));assert abs(h.val('B leg vise')-v)>.15,(v,h.val('B leg vise'));h.shot('legvise')
  h.at('B',-2.6,-.7,'B chisel 2');h.grab('B chisel 2');h.shot('chisel');h.aside()
  # A sketch is pinned to the wall. It hangs crooked until a finger puts it right.
  h.js('app.game.hang(%s)'%PAGE);h.wait(.8);h.at('B',-1.3,-.5,'B pinned drawing');h.shot('crooked');assert h.thing('B pinned drawing')['shown'] and abs(h.val('B pinned drawing'))>.02
  h.poke('B pinned drawing',1.2);assert abs(h.val('B pinned drawing'))<.01,h.val('B pinned drawing');h.shot('straight')
  assert not h.logs,h.logs
  print('ok',h.frame_ms())
if __name__=='__main__':main()
