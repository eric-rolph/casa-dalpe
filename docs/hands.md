# Handling the world

Anything within an arm's length can be touched directly. `src/reach.js` holds the gestures and the memory, `src/bodies.js` the solid world, `src/elements.js` fire, water, wind and food, `src/knock.js` contact sounds, `src/feel.js` the cursor, the rim of light and the faint preview. `src/grasp.js` is the hand that does the holding (with `hand.js`, `clasp.js` and `carry.js`), `src/placing.js` finds where a thing will stand, `src/motes.js` draws smoke, sparks, drops and stains. Each part of the hillside registers its own things in a `src/touch*.js` file listed in `src/handiwork.js`.

The title stands before all of this is made. `handiwork.js` lists the parts in two rows and always runs them in the same order. Those in `front` change what the valley shows from afar and run at once. Those in `behind` are made piece by piece after the first picture may be drawn, and a part that takes long is a generator that says `yield` between its pieces. They are built as if no snow had fallen yet, and they stay out of the picture until `hands.making()` is done. `app.ready` is true only then.

## What the player does

| Gesture | Result |
| --- | --- |
| Click something loose | Pick it up. Click a spot to set it down there |
| Hold the click, then let go | Throw at what is under the pointer. A longer hold throws harder |
| Point at a bowl, pail or basket | What is in the hand goes inside. The contents come along when it is lifted |
| Drag something loose | Move it in the air at the same distance. The wheel turns it |
| Drag a door, lid, drawer, wheel or hanging thing | It follows the hand and keeps its momentum |
| Click a door, lid or drawer | Push it all the way |
| E | Use what is in the hand, or the thing under the pointer: pour, light, eat, ring, sit |
| G | Pick up or put down from the keyboard. Held down, it throws like the mouse. Escape puts down too |
| On a phone | Tap to pick up and to put down, drag to move. While something is held two buttons by the thumb throw (hold) and put down, and the use button shows the drawing of what it does |
| Right drag | Look around, even over something that can be moved |

No labels. The cursor shows an open hand, a flat push, a turn or a fingertip. A small drawing appears beside E when there is a second use.

## Registering things

A part is `export function name({game,state:s,save,sound,walk,toast,hands,world,adopt,carve,lift}){…}`. It runs once at startup, before the solid world is filed, so geometry can be lifted out of a batch without leaving a ghost behind.

- `lift([x0,y0,z0,x1,y1,z1],{name,pivot,only,skip,within,most})` takes every triangle wholly inside a box in world metres. It handles turned groups. `only`/`skip` are regular expressions on mesh names, `most` the largest batch to search (60000 triangles).
- `carve(meshes,box|boxes|islandTest,{pivot,name})` does the same in the local space of the meshes, which suits the cabins.
- `adopt(object,{pivot,name})` for something that already has its own mesh or group.

The lifted root sits upright with its origin at `pivot` (the hinge, or the middle of the base) or at its centre. `root.userData.present()` follows the draw range and visibility of the batch it came from. New objects built for this are plain groups: `new T.Group()` with the origin at the base.

| Call | For |
| --- | --- |
| `hands.loose(id,root,{material,mass,shape,hold,hang,…})` | Anything that can be carried. `shape` is `box`, `can`, `ball`, `tub` (hollow, with `wall`), a function, or a hull of the mesh. An open round bowl without a `shape` gets a hollow body by itself |
| `hands.hinge(id,root,{axis,min,max,latchAt,wind,…})` | Doors, lids, shutters. `axis` in the parent's space, radians |
| `hands.slide(id,root,{along,min,max,…})` | Drawers, bolts, curtains with `pose` |
| `hands.axis(id,{root,pose,drag,…})` | Any other single degree of freedom. Add `wheel:radius` for valves and cranks |
| `hands.swing(id,root,{hook,length,strike})` | Hung for good: pans on a rail, bells, signs |
| `hands.press(id,root,{act,rub})` | A touch with an outcome |
| `hands.peg(id,point,{yaw,takes,when,material})` | A hook. Loose things with `hang` (local point of their loop) stay on it and sway |
| `hands.spawn(root,options)` | Snowballs, pulled grass, crusts. Never saved, thirty at most |
| `hands.vanish(thing)` | Eaten or burnt. Returns after `returns` days |
| `hands.sit({x,z,eye,yaw,exit})` | Sit. Any step stands up again |
| `world.vessel(thing,{radius,floor,rim,level,liquid,centre,spout,taper})` | `taper` is the width at the floor as a part of `radius`. It fills under a spout, in a trough and in the rain, slops, pours, and waters or douses what is below |
| `world.flame(object,{at,size,light,range,glass,lit})` | A real small flame. Wind bends it, rain and gusts put it out |
| `world.food(thing,{bites,flesh})` | Bites cut into the mesh itself |
| `world.taps`, `world.pools`, `world.fires` | Running water, standing water, larger fires with `douse()` |
| `world.emit(kind,{at,n,dir,speed,spread,color,size})` | dust steam smoke spark drop crumb snow fluff leaf soil chip |
| `world.mark(kind,point,normal,radius)` | wet soot flour earth chalk |
| `world.wind(point,out)`, `world.exposed(point)`, `world.heat(point)`, `world.inside(point)` | Shared weather. Use these so sight and sound agree |
| `world.rules.push((dt,t,on)=>{})` | Per frame logic. Keep it cheap and skip it when the player is far away |

Fields every thing understands: `when(s)` (exists at this stage), `reach`, `cursor`, `sign` (name of the drawing beside E, or a function returning one or null), `act(hit,s)` (E with an empty hand), `use(hit,s)` (E while held), `accepts(held,hit)`→sign and `accept(held,hit)` (E or click with something in hand), `tap(hit,s)` (click; return false for the default), `tick(dt,t,s)`, `keep()`/`restore(value)` (extra saved state), `taken()`, `placed(on,surface)`, `thrown(strength)`, `knocked(speed,surface,other)`, `watered(amount,liquid,point)`, `dawn(days,s)`, `fresh()` (back after `vanish`), `work(task)` (return false to hide during a task that draws its own copy), `small:true` (forgiving aim for fixtures).

Axis fields: `mass`, `friction`, `bounce`, `spring` with `rest`, `stops` (resting values for clicks), `latched`, `latchAt`, `latchPull`, `wind` with `gust(breeze,t)`, `creak` (material, `creak`, `rope`, or null), `creakEvery`, `sounds:{start,stop,latch,unlatch,tap}` (a `sound()` name, a function or null), `changed(value,quiet,velocity)`, `stopped(edge,speed)`, `rested(value)`.

`knob` on an axis says where fingers go: `{at,axis,out,r,as}` in the space of the root, several of them, or `point=>knob`. `as` is `pinch` (a small knob), `bar` (a fist closes on it) or `sheet` (a board's or a cloth's edge between thumb and fingers, with `face` through it). `out` points at the hand, `front` keeps the arm on that side when `out` does not. `part` is the group it belongs to, `also` a second knob for the other hand, `within` how far in metres it may lie from the pressed point (.6 without it), `false` a flat palm. Without a knob the hand finds the nearest edge by itself. Cloth that is redrawn and not moved uses `tag()` and `rod()` from `pinch.js`. `rolls:true` lets the hand reach back on something that rolls away under it. `hands.limbs.probe()` gives the gap between each fingertip and the drawn surface in millimetres.

Materials: wood stone slate iron tin brass ceramic glass cloth paper wicker bread fruit bark wool snow wax bone. Ground answers as turf, gravel or snow. `userData.surface` on a mesh names what it sounds like to things landing on it. `userData.soft` keeps it out of the solid world, `userData.hard` puts it in.

## The hand

Nothing needs to be said about a thing for the hand to hold it. `clasp.js` looks at its shape, size and weight, picks a grip, closes each finger until it touches, and keeps the answer. Give fields only where the choice is wrong or a certain spot matters.

| Field | Meaning |
| --- | --- |
| `grip` | `handle` mug or jug, `bail` ring or arch from above, `knob` a lid, a loop or the hem of a cloth, taken by the fingertips from above, or by the whole hand when it is thicker than 4 cm, `palm` small and round, `pinch` coin or stem between the tips, `write` pencil or spoon, `open` lying in the hollow of the hand, `shaft` round a pole or a tool, `wrap` round a bottle, `edge` plate or book, `under` bowl or loaf from below, `two` both hands, `none` no hand at all. A large flat thing without a `grip` becomes a `tray`: a hand at each side edge, thumbs on top. A jar or crock too wide for one hand becomes `two` |
| `gripAt:[x,y,z]` | Where, in the thing's own space. For `handle`, `bail` and `shaft` the middle of the bar |
| `gripAxis:[x,y,z]` | Which way that bar runs. For a tool it points to the working end, and the thumb goes to that side. For `edge` it is the way the face of the dish looks |
| `gripPart` | A moving child, such as a bail that folds. The hand stays on it |
| `gripTurn`, `gripRest` | Quaternions. How the thing is turned in the hand, and how the hand sits on a swinging bail. `turned(axis,to,side,by)` from `clasp.js` makes one: it brings `axis` of the thing to `to` in the picture, and `side` as near to `by` as it will go. Set `ride=null` after changing it on a thing already held |
| `gripOut:[x,y,z]`, `gripSide:[x,y,z]` | The side the palm comes from, when only one will do. A pillow or a pair of gloves with `gripOut:[0,1,0]` is taken from above, so the fingers are seen. For `write` the side of a spoon that looks up |
| `second:{at,axis,out,kind,when}` | Where the other hand goes, and when, as on a broom or a saw |
| `hold:[x,y,z]` | Where the middle of it is carried, in metres from the eye: right, up, back. Good places are found without it |
| `hand:[x,y,z]` | The same for the place of the grip. Better for anything with a handle, because then the hand is in the picture however long the thing is |
| `face`, `tilt`, `pourTilt` | Radians. Which side is turned to the player, how it leans in the hand, how far it tips to pour |
| `foot` | How much of its width it stands on, 0 to 1. Measured from the shape when absent |
| `upright` | Quaternion for setting it down. Long thin things are laid flat without it |

Doors, wheels, strings and animals are touched as well: `turning` things get a flat palm that moves to the near edge when they swing past, anything with `wheel`, `spins` or `cursor:'turn'` a grip that slides round the rim, `press` a fingertip, `rub` a stroking hand. Set `grip` to `rim`, `tap`, `stroke` or `none` to change that.

- `hands.taste(thing,{time,at,tilt,done})` brings a held thing to the mouth. `time` is in seconds and `done` runs when the part `at` of it has passed. `world.food` already uses it.
- When the shape of a thing changes, set `thing.clasp=thing.shaped=null` and the hand looks again. Set `thing.footing=null` too when its base changed.
- Two shafts that are pushed, not carried, are given as `bars:[{at,axis},{at,axis}]`, right one first, while `hands.pushed` is that thing.
- Turf holds what is laid on it, so only a `ball` rolls away. Where a place is too low, too narrow or too full, the nearest free one within half a metre is taken and `hands.preview` shows it. When there is none, the thing touches there, knocks, and comes back to the hand.
- `alive:true` marks a person or an animal. Its colliders should cover all of its body, because nothing is picked up through it, put down on it or put down behind it.
- `hands.preview` is the place where the held thing would land now, or null. `hands.limbs.report()` tells a test which grip was taken and how many fingers touch.
- The hand is hidden during activities, photographs and the title.

## On the new page

`src/day/reach.js` does there what `src/reach.js` does here. The gestures and the memory are in `src/day/holding.js`, a `reach.js` with one more option, `site`: how far the ground goes, what lies below what, and the store. The solid world is `src/day/falling.js`, a `bodies.js` that knows the edges of the place. The files of the old game stay as they are. Everything above still holds, except for this.

| Gesture | Result |
| --- | --- |
| Press on a place or tap it with something in the hand | It is put there |
| Hold the press on a wall | It is held against the wall, exactly where it will stand. Let go, and it leans there. What is too squat to lean stands at the foot of the wall, and a broom that would slip on a bank is laid along it |
| A second finger, while the first holds something out or drags it | Turns it, as the wheel does. At all other times `hands.down` answers false for that finger, and it may look about |
| Something above 35 kg | One press lays a hand on it. Dragged, the end under the pointer comes up and the thing slides, tips and turns over, but some of it always stays on the ground. Let go, it falls |
| Swipe beside the thing | Turns the head, as with an empty hand |
| Flick | Throws: more than 1.2 heights of the screen a second in the last 80 ms, not above 3 kg, not above 45 cm (`flicks` in `src/day/holding.js`) |
| G, right button | Lays it at the feet, however long it is held |

- `hands.take(thing)` is false above 35 kg (`heavy` in `src/day/holding.js`), and so is `heap.take()` then null. `thing.two=true` says that somebody has the other end, and then it is carried like the rest.
- Weight is seen: the arms sink 2 mm for each kilogram, 5 cm at most, and a heavy thing takes longer to lay down.
- Before anybody lets go of a thing at a wall it is tried in a small world of its own (`tries` in `src/day/falling.js`): it has to stay there awake, touched from the left and from the right. That takes 3 ms of a frame at most while the pointer rests. While it moves, one guess is shown.
- Legs step over what is lower than 12 cm and push what is higher, level and with 160 N. They never press anything down, and what leans on a wall they leave alone.
- A name that the store would not keep (`named` in `src/store.js`: letters, digits, space, `.`, `-`, `_`, 40 at most) is refused when the thing is made.
- `hands.shadow(thing)` or `hands.shadow([x,z],r)` asks the sun for a new picture around that. Without a place everything is drawn again.
- What runs in every frame leaves next to nothing behind, and `tests/dayTouch.mjs` has a limit for it. A ray whose answer nobody keeps gets an `into` to be answered in.
- A thing is lost half a metre below the lowest surface at its place (`lost` in `site.js`), or beyond the edge. Then it lies on the lowest floor there.
- What trembles on one spot for 2.5 s is at rest. The store hears of a place only when a thing rests.
- `game.store` keeps every thing with its state. A leaning thing that falls over is `lying` from then on.

| Call | For |
| --- | --- |
| `hands.put(thing,{x,y,z},yaw)` | Set down by script as a hand does it: on what lies below that height, along its slope, on top of a closed heap or beside a post. It waits until the ground there is filed. Never write a position by hand for a slope: a cup set upright on 26 degrees goes over |
| `hands.fix(thing,by)`, `hands.fix(thing,null)` | Held by a second thing, whose name is `by`, and free again |
| `hands.lend({id,mesh,from,count,mass,…})` | One piece out of a mesh as a thing: true outline, closed body, weight. `from` and `count` as in a draw range, or `i` for one of an instanced mesh. `deep` gives a back to a single face. The rest is what `hands.loose` takes. Null where nothing is drawn. It stays where it is until somebody takes it, or `thing.loosen()` |
| `hands.giveBack(thing)` | Home, to the last digit. With `{p,q}` to another place in the same mesh, with a heap onto that. False if it cannot |
| `hands.likeness(piece)` | What a piece is like, without lending it: `geometry verts p q mass` |
| `hands.stack(id,{at,turn,rows,likes,name,material})` | A heap: one mesh, one body, and only the top is a thing. A row is `[n,x,y,z,qx,qy,qz,qw]`, `likes(n)` the likeness of piece n. After a reload the store knows the rows better than the call. A fitting piece laid flat on top belongs to it again |
| `hands.refile(mesh)` | After every change of geometry, move or removal. `hands.sync()` finds it too when `needsUpdate` was set, but looks at everything |

- Whoever draws a mesh with pieces to lend calls `lend` again for each piece for which `hands.away(id)` is true, after a reload and after every new drawing. The piece then keeps lying where it was left, and its place in the mesh is empty. `store.thing(id)` is not enough: a slab in a heap has no line of its own. For such a one `lend` empties the place and gives null. It does not matter whether the heap or the mesh is made first.
- The names of the pieces of a heap are `name` and the number, so a roof has to lend its slabs under the same ones.
- `hands.remove(id)` and `hands.giveBack(thing)` also work for the top of a heap, and the next one is on top then.
- A piece can only go to another place in the mesh if it shares no corners with its neighbours.

## The north side

`src/northside.js` stands along the track behind Casa Sole. `trodden(x,z)` in `landscape.js` is `path()` with that track. `path()` itself also decides where trees and plants grew, so leave it as it is. `world.open` lists the round places `[x,z,radius]` where no rough herbs grow. `world.perch` tells the cat where the bench is free, and `game.lick` tells the deer where the salt is at dusk.

## Bodies at rest

- Put things to sleep with `hands.physics.doze([...])`, never with `body.sleep()`. A stone told to sleep while the one beside it is awake goes on falling through the pile, and is then thrown out of it. `doze` waits until nothing awake touches the group.
- A ray meets a body a step or two after it was switched on. Anything that feels for its resting place at the start has to wait for the boards under it.
- Two things given the same spot burst apart when the player comes near. After adding objects, walk the whole farm without touching anything and compare every position with where it started.
- `hit.mesh` is the mesh under the pointer. It is looked up on demand, so ask only when the surface name is not enough.

## What a thing remembers

- A resting body stores itself, so an entry in `s.things` does not prove that anybody moved it. Compare the place with `home`, or store a flag through `keep`.
- `returns` is read while the thing is being registered. Give it in the options, not on the object afterwards.
- `tick` runs only while a thing is shown. What it leaves on the ground, on a nail or in the air when it goes is cleared in `world.rules`.
- The same object `t` is shared by every system that touches it. Search `src` for a field name before using it for something new.
- `restore(undefined)` is a normal call. It means that nothing was saved yet.

## Rules that keep it honest

- Nothing opens a panel or prints a sentence. The object itself answers.
- No timers, failure or upkeep. Anything lost or eaten comes back.
- Two systems meet whenever they can. A flame lights, water douses, wind moves, weight falls.
- The number of point lights never changes. `world.flame` lends out two existing lights to the nearest flames.
- `game.renderer.shadowMap` is redrawn through `hands.shadow()`.
- A held thing is seen from half a metre. Give it the edges, thickness and surface for that.
- Lift geometry only at startup. Never change the number or order of `rand()`/`noise()` calls in the world builders.
