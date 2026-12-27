# Three grey toys

One floor, a wall, grey shapes. A heap of stones, a broom, a door. They ask one
question: does the work of the hands feel right without any colour, story or
instruction to help it?

    node tests/toys/serve.mjs        then open http://127.0.0.1:52651/
    node tests/toys/check.mjs        the same toys played by script, with numbers
    node tests/toys/faults.mjs       what a tester found, one check for each
    node tests/toys/strip.mjs <dir>  short scenes as strips of pictures, painted
    python tests/toys/film.py <dir>  the same scenes in a real browser

`HOST=0.0.0.0` lets a phone in the same house in. The three words at the top are
places to stand, nothing more.

| | mouse | thumb |
|---|---|---|
| take, set down, push | press | tap |
| carry | move, or hold and draw | hold and draw, or tap the place |
| put back | click the ground | tap the ground |
| take another one instead | click it | tap it |
| a quarter round | one notch of the wheel | draw round on it, or a second finger |
| turn it over | right button, Space, F, or click it | tap it |
| look | draw beside things | the same |
| walk | W A S D, arrows, click the floor | tap the floor |

A press on nothing is answered too: a free hand pats what was pressed, or reaches that
way and comes back. Full hands heave what they hold a little that way.

The toys are `src/works/bed.js`, `sweep.js` and `hang.js`. Each is made with
`make(game, plan)` and has `tick(dt)`, `refresh()` and `dispose()`, and takes a ray
from the pointer: `pick`, `down`, `move`, `up`, `turn`, `leave`. The stones also have
`quarter(n)`, `flip()`, and `hot(ray)`, which tells the shape of the pointer. The body,
the arms and the pointer of the page live in `tests/toys/room.js` and `arms.js`.

A toy says what it wants from the body in `bow`, and the body does it in its own way:

- `at`, `k`: lean towards this place, this much
- `post`: stand here, `back`: this far behind it
- `stand`: go there, because the thing itself has moved
- `look`: look at this for its own sake, `null` when it is over
- `reach`, `near`: no farther from `at` than this, and no nearer. Together with `stand`
  the thing has to come along

Whoever has looked round comes back by himself, half a second after he has let go. The
stones lie in a small world of their own, `loose.js`. A game with physics of its own has
to do what it does there: what has come to rest is nailed down, so that a stack does not
creep apart, and what lies within .9 m of a stone that is taken is free again.

## Stones

A wall with a hole in it. What fell out lies in a heap before it, 21 stones of 4 to
26 kg on the page. The hole wants to be closed. When it is, one steps half a pace
back, the eyes go along the wall, and there is the next hole with its own heap. A
tap on that heap walks there.

One hole, as recorded with a player who sees which stone fits and puts a splinter under
every one that rocks, 76 s for 13 stones:

| s | the hands |
|---|---|
| 0.3 | reach for a stone of 11 kg. Fingertips lift an edge, then go under |
| 0.7 | the arms take the weight before anything moves |
| 1.0 | it comes up, sinks once, and goes over to the wall under the pointer |
| 2.2 | far edge down, then the near one, fingers out at the last centimetre |
| 2.4 | a palm on one corner, then on the other. Quiet: a thud |
| 3.1 to 18.1 | five more of 4 to 8 kg, one every three seconds |
| 20.3 | the seventh, 10 kg. It is shuffled a little, and rocks for a second and a half |
| 22.9 | a splinter from the box, pushed under until it bites. Quiet |
| 26.5 to 61.4 | five more, two of them with a splinter |
| 61.8 | the last and heaviest, 19 kg, comes up in half a second and rocks. It may |
| 76.1 | the hole is closed. A second later the eyes go along the wall |

What makes it feel as it does:

- **Contact decides.** The bed of a stone is where the two real surfaces meet. It
  rests on three of those points. A palm then leans on each corner in turn, and the
  way the worst corner goes down is the whole verdict: up to 4.2 mm is quiet. While it
  moves it is a plate on those points, and every point that closes is a clack in the
  same frame.
- **What rocks is seen to rock.** It tips by five degrees and more under the palm, stays
  down for half a second, and stays crooked. What lies quiet does not move.
- **The eye counts.** Somebody who takes any stone and does not turn it gets 39 of 76
  quiet at once. Somebody who sees what fits gets 67 of 74. Both close hole after hole,
  and it does not get worse with time.
- **Hardly any is refused.** A stone that would go over looks for a place nearby that
  holds it: a hand's breadth away, and further after it has fallen once. One in twenty
  comes back, never three in a row, and one in eight when somebody presses anywhere.
- **Trying is cheap.** One that rocks is turned with a single press, a notch for a
  quarter or the right button for the other side. The hands lift it, turn it and lay
  it back into the same place, 2.4 s, unless the pointer goes elsewhere meanwhile.
  Somebody who foresees nothing has 40 % quiet at once, 68 % after one turn, 79 %
  after three. With a thumb it is three taps: up, over, down.
- **No dead end.** Short stones stand flush with the front and rubble fills in behind
  them. A shallow dip in the crown counts as closed. A place where stones keep going
  over gets a wider bed of rubble. A stone that lies too far off is walked to.
- **A rocking stone may stay.** The next one on top presses it flat, with a soft thud.
  The hole counts as closed at once.
- **It shows how.** Whoever holds a stone and does nothing sees it tipped up, with its
  underside to him, three times at most and never again once he has turned one over
  himself. Tipped up it is held like a picture by its frame, fingers behind and thumbs
  in front; one hand after the other takes that hold. After the first that rocks a hand fetches a splinter by itself, holds it at
  the open joint and brings it back, twice at most. Any press takes over. The whole box
  is one thing to press, and a splinter finds its place 9 cm to either side.
- **No two holes alike.** A wedge, stairs, low and wide, leaning, a shaft, two gaps. The
  next one is never like one of the three before it.
- **Weight.** From the grip until it is 3 cm up: 200 ms at 4 kg, 367 ms at 11 kg. The
  heavier one hangs 11 cm lower, flat and close to the body, follows more slowly, and
  the head goes down with it.
- **A picture that rests.** While the pointer rests the gaze holds the place under it.
  While it moves, or while one walks, the gaze goes back to straight ahead. Over a
  whole hole the picture wanders 21 by 19 pixels of 1280 by 720, at most 1.4 in one
  frame, and it is never turned by more than one degree.

## Broom

- Leaves feel the air first: they start up to 15 cm before the bristles. Then they
  ride, and now and then one slips under, more often with a quick stroke.
- The broom goes after the hand and never loses a stroke: it flies to where the hand
  began, lands, and follows to the end, also when the hand is long gone. Eight of
  eight quick ones.
- Along a wall it is drawn to the wall, and what lies there is combed out.
- A stroke may begin beside the boards: the broom goes to the nearest place on them. Far
  up beside them one looks round, and the view comes back.
- When the hand rests, one looks up and steps back until the leaves that are left are
  in front again. The broom comes along, never farther off than two arms reach.
- The sill stops the bristles. They bend and spring, and what lies close to it flies
  over: 29 of 30.
- A draught, heard before it comes, takes with it what is close to the door. The last
  handful, up to 25 leaves, goes with it from everywhere, 2 to 4 s after the last stroke.
- Then the boards are bare, and one steps to the door and looks out at the heap. The
  next press, wherever it is, brings one back into the room.
- The boards remember. The stripe is paler than what lies beside it (0.18 to 0.27).

A player who only sweeps what he sees has half of the 300 leaves out after 23 s and all
of them after less than two minutes.

## Door

46 kg, 0.95 by 1.76 m. It leans beside its frame.

| s | the hands |
|---|---|
| 0 | both under its upper ledge, the body close to it |
| 0.2 to 4.6 | it walks from corner to corner, half a second a step, a knock each. When the hand rests, the door rests |
| 4.6 | a clink against the pin, and the door stands still although the hand goes on |
| 4.9 | off the floor, slower and slower, at most 8.8 cm. Straight up from the clink is enough, the pins draw it over |
| 5.9 | the lower pin, which is longer, finds its eye. 0.07 s later the upper one |
| 6.0 | it sits, and swings to 38 degrees by itself |

- A hand's breadth of the picture is lift enough. Whoever stops just below the pins is
  carried over them.
- Lifted less than that and let go, it does not look like a door that hangs: it springs
  14 cm back from the post and leans there.
- The pins and both posts are in the picture from the first moment, also upright.
- Let go in the air it falls 7 cm in 0.13 s, and that is louder than any step.
- Who takes his time over the lift begins to tremble, but still comes over the pins.
- A short touch is a small push, 38 to 22 degrees. A longer one swings on alone for
  several seconds. The finger pushes with at most 22 N.
- With a little more the latch rides up, it shuts, and 0.13 s later the latch falls. A
  door that comes too slowly springs back from the catch.
- A hand at the edge lifts the latch and opens it.
- Drawn upwards by its edge it opens until it is wide, and then comes off its pins. Let
  down above them it hangs again.

## Sound

Every sound is made at the moment it is needed, from tones and short breaths of
noise. Pitch goes with the size of the stone, loudness and brightness with the speed
of the knock, and every value is thrown a little: eight equal knocks have their middle
anywhere from 590 to 820 Hz. A clack has its middle near 1000 Hz at 3 kg and 600 at 34 kg,
a thud near 140 Hz and lower. The thud begins with a short closed knock near 600 Hz, so
that it is there on a telephone too.

## What is not known

The numbers come from Node. The toys are played by script at 60 pictures a second,
through the same pointer code as on the page, and drawn by a small painter for the
strips. The page's own program also runs there, with stand-ins for the document, the
graphics card and the sound (`tests/toys/page.mjs`). `look.py` opens the page in a
real browser and tries each toy once, wide and upright. None of that replaces a person. Not covered are a real thumb, a real ear, a real phone, and whether somebody alone with
the stones goes on for ten minutes.

A script that looks for a stone of the right width and thickness, without knowing what
lies underneath, did hardly better at once than one that takes any in some runs (56
against 52 %) and clearly better in others (68 against 40 %). How fast a person
learns to see what fits is open.

In 3137 frames of laying stones a wrist is bent past 77 degrees 194 times, never past 105.
In one look out of twenty a finger or the palm is more than 15 mm inside a stone for a
moment, at most 45 mm, mostly while hands go into the heap or come out from under a stone.
At the far side of the wall the arms are drawn up to a hand longer than arms are.
In 4 of 40 heaps one stone trembled at the start.

`node tests/toys/hands.mjs <folder> [second]` draws the strip round one moment, and
`node tests/toys/hear.mjs <folder>` writes the sounds as files.
