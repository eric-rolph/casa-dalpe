# The contract

What the files in `src/` may count on from each other. The tables are data in `src/contract.js`; this page says what they mean, with one example each. One person, the integrator, changes both, and also `day/main.js` and `day/world.js`. Section 12 says who owns which file. Everybody else asks for the line they need. **Not yet** marks a promise that today's code cannot keep, with the smallest change that would.

- `node tests/contract.mjs` holds the code against it, in about half a minute and without a browser. It fails when a file uses a member of `game`, a scene name or an import that is not listed. Files in a folder count too and are entered with it, `works/bed`. `node tests/contract.mjs who crowded` prints who uses a member, a name or a file.
- `tests/stub/world.mjs` is the smallest world that keeps the contract: level grass, one box, a clock. A new part can be tried there before the real files exist.
- `node tests/day.mjs` runs the parts of the new entry, in the stub world and in their own.
- `tests/stub/whole.mjs` builds the running game in Node with nothing drawn, but with physics and the frame loop. Whatever has a number can be asked there.

All counts were made anew from the code.

## 1. Files

| Class | Files | |
|---|---|---|
| A | 74 | stay as they are |
| B | 88 | stay, but take their places from `places.js` |
| C | 12 | are written again under the same names |
| D | 24 | stay with the rooms they were made for. Nothing new imports them |
| N | 29 | new files, one of them not written yet. Enter the name before the first commit; `gives` says what each has to export, `lanes` whose it is |

`needs` lists what crosses the classes: 10 files of A take names from B, 5 from C or D (`craft fireRing new-texture leafFall ricette`), 51 files of B from C, 5 from D. Whoever writes `landscape.js` again exports its eighteen names, `life.js` ten, `world.js` four, `houses.js` one. Eight of the eighteen came with the snow that carries what lies on it: `lying` is how much has fallen, `turfAt` and `snowAt` how deep it is at a place, `BEARS` how far a thing sinks in, `lid` and `held` what bends the grass.

Of the files that came last, `cordwood` and `pour` know no place and are in A. `byHand downpour drifts haze hours thin vault` are in B: each has a yard, a roof, a wall or the way of the sun written into it, for the place they were made for.

```js
needed('landscape','path')   // ['brook','sward','touchAnimals', …] import path from it
```

With all of C and D replaced by the stub, which gives only these names, 74 files of A and 87 of 88 of B load. `together.js` does not: it is a page of its own and builds a world the moment it loads. 17 parts can also be built there. Seven more name the piece they miss: the spring (`touchBasics touchYard`), the cabins (`touchOpenings touchRooms`), the camp stove (`touchCamp`), the gravel of the brook (`touchWild`), the crates (`touchArrival`).

## 2. A part

Every lane hands over one function. This is `tests/stub/part.mjs`, and the test runs it.

```js
export function make(game,plan){
 const {scene,hands,shadow}=game,[x,z]=[1,1]
 const root=game.name('Loose plank',new T.Group()),board=new T.Mesh(…)
 Object.assign(board.userData,{solid:true,surface:'wood'})
 root.add(board);root.position.set(x,ground(x,z)+.015,z);scene.add(root)
 hands.loose('loose-plank',root,{material:'wood',mass:3.4,shape:R=>[R.ColliderDesc.cuboid(.6,.015,.1)]})
 return {
  tick(dt){},
  refresh(deed){if(deed.thing==='loose-plank')shadow.ask([x,z],1)},
  dispose(){hands.remove('loose-plank');scene.remove(root)}
 }
}
```

`make` has two arguments, so all that is shared hangs on `game`. This is new: `name find hands world walk sound store journey shadow lamps daylight`, in the table `shared`. Section 12 says which part puts which of them there. `plan` is only read. After a deed the house is another one, and `refresh(deed,plan)` brings the new plan.

**Not yet:** `handiwork.js` hands each part a bag of 13 things (`kit`), and the parts return nothing. Wrap them: `(game,plan)=>{part({...kit,game});return {tick(){},refresh(){},dispose(){}}}`. They cannot be taken away again, because the handles, rules and flames they register have no way out. Another save therefore loads the page anew, as it does now.

**The works of the hands,** `works/bed sweep hang`, are not yet such parts. They are made with `(bag, where)`, and `bench` lists what the bag holds besides scene and camera: `eye yaw puff there loose`. In a part they come from `walk.data` (`eye`, `yaw`), `world.emit` (`puff`) and `hands` (`there`, `loose`). `tests/toys/room.js` fills one, and the test looks into it.

## 3. game, hands, world

- **`game`: 35 members** are read by kept files (A and B). The table gives form, maker and readers. Seven are left there by one part for another (`brook haul still startled heardAt lures lick`). Ask for them with `?.`, they are missing until that part has run.
- **`game.props`: 25 pieces.** `camp.js`, a file of class C, makes 18 of them (`campKit shop bellTent cart panel` and others), and 17 kept files read those. Each needs a new maker, or its readers wait.
- **`hands`: 61 members, `world`: 23, `walk`: 11.** Whoever changes `reach.js`, `elements.js` or `walk.js` keeps these.
- **`more`: what the new parts give beyond that.** New files may count on it, kept files do not know it. Sections 6, 9, 11 and 12 say what it does.
- **`world` means two things.** The function in `world.js` builds everything and returns `game`. In a part it is the object made by `elements.js`: wind, wet, fire, marks. New files write `game.world` for the second and never import the first.
- **Four names are asked for with `?.` and made by nobody:** `game.ground` (`campTent.js`: the flour lands at height 0), `game.birds.answer` and `hands.emit` (`roomDesk.js`: no bird answers the mouth organ), `hands.save` (`settled.js`: harmless). Smallest change: import `ground`, call `birds.sing`, drop the other two.

```js
guard(game).crowdd      // Error: game.crowdd is not in the contract
gameFaults(game)        // ['game.cask is missing', …], empty when all is well
```

## 4. Where the player is

`walk.data` is `{x,y,z,yaw,pitch,level,room}`. `y` is the height of the feet. `room` is `''` outside, otherwise the room as in the plan: `'S.hill'`. `level` is 0 below, 1 above, and 1 outside.

**Not yet:** today it is `{x,z,yaw,pitch,vx,vz,location,route}`, and a new object at every reading. Three old fields have to stay: `vx` and `vz`, because twelve kept files read the speed, and `route` for `espresso.js`. `location` becomes a second name for `room`; the five kept files that read it only ask whether it is empty. One object can be kept up to date instead of made anew, since no kept file stores it.

```js
const data={x:0,y:0,z:0,yaw:0,pitch:0,level:1,room:'',vx:0,vz:0,route:null,get location(){return this.room}}
```

`walk.sit(place)` takes `{x,y,z}`, as `place(name)` in `places.js` gives it, and where needed `yaw`, `eye` and `exit`. Today's calls with `{x,z,eye,yaw,exit:[x,z]}` still fit: without `y` the seat is above. `walk.lie(place)` is the same with the eye at 0.45. `walk.place(x,z,yaw,pitch,y)` puts down the feet: without `y` on the ground outside or the upper floor. `walk.aim(dx,dy)` says how far to turn, not where to. On the new page `walk.stop()` lets the body run out and does not halt it on the spot, `walk.against` is what it leans on, `walk.wish` where it wants to go, `walk.eye` how high the eye is, in the world.

**Not yet:** all of this in the old game, whose `walk.js` keeps the old object.

## 5. Height

| | |
|---|---|
| `ground(x,z)` | top of whatever one walks on outside. Always a number, and under a roof never a floor |
| `earth(x,z)` | the same slope with the cabins cut out, never above a floor. In a low corner it may lie above `ground`, where the floor rests on fill |
| `standing(x,y,z)` | `{y,id,surface}`: the highest surface not more than 0.42 m above `y`. If there is none, the lowest one at that place, which then lies above: inside a wall that is its head |

```js
const {y,surface}=standing(p.x,p.y,p.z);root.position.y=y;knock('wood',heardAs[surface]||surface)
```

`ground` is asked 222 times in 52 files: A 4, B 163, C 30, D 25. All give two numbers and expect one, so none has to change while `ground` keeps its meaning. `woodland.js` imports `pastureAt` under the name `ground`. `standing` also says `soil` and `wall`, which `knock.js` would play as wood; `heardAs` turns them into turf and stone.

**Not yet:** `earth` and `standing` are in `site.js`, but no kept file asks them. `reach.js` lifts up whatever lies 2.4 m under `ground`, and puts back to its first place whatever leaves x -38..16, z -16..42. `bodies.js` files only x -34..14, z -14..38, and says so twice: in `survey` and, in squares of 3 m, in `EDGE`. Outside of them a cup hangs in the air where it was let go. Anything below y -14 is called back too, and the meadow goes down to -16. `EDGE` and `survey` take `limits` of `site.js`, and the tests of `reach.js` become one question, `lost(x,y,z)`: outside `limits`, or half a metre under `earth`. Do not ask `standing` for this. From a stable it finds the floor above, and a cup held at chest height down there would count as lost.

## 6. Free ground

`blocked(x,y,z,r)`, `y` at the feet. Today it is asked 35 times in 15 files: 26 times with `x,z,r`, **8 times with only `x,z`**, once with a spread pair. 23 of these are in 12 kept files. So the number of arguments decides: fewer than four is the old question. It means the upper level and warns once in a trial run. New files always give four.

```js
function blocked(...a){const {x,y,z,r,old}=asked(a); … }   // y is null for an old question
```

**Not yet:** a wall has no height. `solids` holds `[x1,z1,x2,z2,h,owner]`, and three kept files read these by number, so `low` and `high` go to the end: `block(x1,z1,x2,z2,h,owner,low,high)`. Functions in `game.obstacles` get `y` as a fourth argument, and also small radii: the walker asks with the width of a shin. The outer limits (x -30..10.42, z -9.36..35) are typed in `blocked` and again in the path finder of `walk.js`, whose map has one level.

On the new page `surfaces.js` knows walls, sills, lids, stairs and roofs from the plan, and `walk.ways` is one of its answers. What is made later and can be stood on or walked against is told once, and taken back by the function that comes back:

```js
const gone=walk.ways.add({box:[x1,z1,x2,z2],y:1.1,low:.3,id:'table',surface:'wood'})   // top, underside; with y null only the hollow is shut
walk.ways.look(at,face,2)                 // {x,z,y,h,surface,room,d}: the edge in front of these feet, or null
walk.ways.seek(from,to,CAT)               // a way for a body of another size
```

A leaf that turns is an obstacle and not a solid. `walk.blocked` answers with four numbers for a body that stands, and says no where there is no head room.

## 7. Names

The maker writes a name down, the reader asks for it. Nobody searches the scene.

```js
game.name('Old notebook',root)          // maker; gives root back
game.find('Old notebook')               // reader; null when there is none
```

**Not yet:** 80 searches in 46 files (27 kept) go through the scene, and 60 files (39 kept) compare or test names in some way. The table `names` has the 39 names that kept files want; 21 come from files of class C or D. One of them, `strap`, is the name of a material. `builtNames` has those put together while running, such as `'Baita '+id`, and `nameTests` the files that try whole patterns, which is how doors and shutters are cut out of the walls. Smallest change: `find` looks in its list first, and for names of the table also in the scene, with a warning. The makers then move one by one. `settled.js` asks for `AA/larch`, which nobody makes, and falls back to `A/larch`.

## 8. Solid and sound

```js
mesh.userData.solid=true          // holds things up and stops a throw
mesh.userData.surface='slate'     // a word that knock.js has a sound for
```

Both count for everything below the object they are set on. **Not yet:** `solid` is set nowhere, `surface` in eleven files. Regular expressions over mesh names in `bodies.js` decide instead. On the empty site, with 2369 meshes:

| Solid? | Meshes | How the surface of the 689 solid ones is known | Meshes |
|---|---|---|---|
| things with a body of their own | 1080 | by name | 213 |
| solid, because nothing speaks against it | 667 | metal look is iron, drawn on both sides is cloth | 199 |
| not solid by name | 240 | not at all, so wood | 213 |
| not solid by material | 201 | `userData.surface` | 64 |
| `soft`, `hard`, one exception by name | 181 | | |

So a renamed mesh can become passable. `solidOf(mesh)` and `surfaceOf(mesh)` read the new fields first and then follow the old rule; they agree with `bodies.js` on all 644 meshes it files. Smallest change: `bodies.js` uses these two, and warns in a trial run when `by` is not `'said'`.

## 9. Things

A thing is `held`, `leaning`, `lying` or `fixed`. Letting go gives leaning or lying. Fixing needs a second thing, `place.fix(thing,by)`, with `by` wedge, peg, stone or lime. `mass` is always written, in kilograms; all 603 loose things do so already. Without it `loose` guesses from the size and stops at 60.

```js
const slab=hands.lend(piece); … ;hands.giveBack(slab,place);hands.refile(mesh)
store.thing('loose-plank')      // {kind,at:[x,y,z],turn:[x,y,z,w],state,held}, held is the number of a player
store.put('loose-plank',{kind:'plank',at,turn,state:'lying'})   // when something has changed, never in every frame
store.drop('loose-plank')       // burned, eaten, built in
```

All of it runs on the new page, and `docs/hands.md` lists every call. `hands.put(thing,{x,y,z},yaw)` sets down by script, `hands.away(id)` says whether a piece has left its mesh, `hands.stack` makes a heap. A thing that a part made is lying in the grass where it stopped: `day/falling.js` holds cans and balls there, for without that a cup ran 12 to 21 m down the meadow.

**Not yet:** in the old game `lend giveBack refile fix`, and letting go still throws in two places, after a long press (`toss`) and after a drag, which keeps up to 7 m/s. Its `reach.js` still keeps a bare list in `state.things`, seven numbers and one extra, and somebody has to translate between that and the store. Smallest change: inside `store(t)` and `sync` of `reach.js`, nowhere else. (`hands.store` writes one thing down; `game.store` is the new one.) `elements.js` has another `lend(on)`, for the work lights, so the new one is always written `hands.lend`.

Without `refile` a changed mesh stays as it was: a box made half as high went on holding a cup at its old top after `hands.sync()`. This was enough in the stub world, for a plain mesh, and the cup then sank to the new top by itself:

```js
function refile(mesh){             // in bodies.js
 const src=sources.find(s=>s.mesh===mesh);if(!src)return survey()
 for(const cell of cells.values())if(cell.parts.delete(src))cell.sign='?'
 src.filed=false;src.next=0;src.box.setFromObject(mesh);stale()
}
```

## 10. Deeds

```js
store.deed({by:1,do:'upper',face:'S.valley',kind:'boards'})   // true, or the reason of may. Adds n and day
may(plan,deed,month)      // true, or a reason in words, for tests and never for the screen
apply(found,deeds)        // a plan. Deeds for different places give the same one in any order
```

Every deed has `by`, also with one player. Lime outside needs warm nights, and only the caller knows the month: `store.deed(deed,{month:journey.now.month})`. Without it nobody asks. `do` is one of `deedKinds`, and `thing` an id without spaces. A save holds deeds, never a plan. No number of the site stands outside `site.js`, `places.js` and the plan. Work moves the day on, `journey.worked(minutes)`, as far as evening; from there it goes on by itself. It stands while a `journey.wait(name,()=>done)` is not done. The names are fixed in `journey.js`, such as `gold.cup` or `snow.stove`, and nothing waits for any other. `journey.now` is `{day,month,hour}`: read it, do not keep it. `sun(month,hour)` gives `{dir,height}`. **Not yet:** in the old game, all of it. There are `state.day`, four values of `state.hour`, and `climate(state)`, which kept files go on using.

## 11. Shaders, lamps, shadows

39 files (29 kept) change materials in 57 places, and **no new one is added**: `most` holds the two numbers. An effect is a piece of GLSL for a named hook (`hooks`), and `game.dress` makes the one patch:

```js
game.dress(material,{color:'diffuseColor.rgb*=mix(1.,.7,dust);'})
```

**Not yet:** `dress` takes one argument, adds rain and frost, and passes over transparent, glowing and metal materials. It already wraps an older patch and extends its key, so a second argument is the smallest change. Six patched files have no `customProgramCacheKey` (`contacts crema herbRail houses restoration solarGlass`). three then compares only the text of the patch, not the values it takes from outside.

19 files (11 kept) set the redraw flag of the shadows in 39 places. New files say `shadow.ask([x,z],r)`. Its first version may simply call `hands.shadow()`, as 26 files do. Later each lamp can redraw alone: `light.shadow.autoUpdate=false` once, then `light.shadow.needsUpdate=true` together with the flag of the renderer. `lamps.claim(owner,weight)` hands out four lamps, and nobody makes one; today there are 12 point lights. `daylight.mix(opening,k)` takes 0 to 1.

What lets light in is told to `daylight` by whoever draws it, and only when it changes:

```js
daylight.roof('faggio',0,slabs,poles)            // what covers one side of a roof, as outlines [u,v] in metres
daylight.fill('F.pass.door',cracks,{behind,deep})  // the holes in a shut leaf, how far in it hangs, how deep one looks through
daylight.fill('S.hill.hay',null)                 // nothing in the way
```

A bare spot of a few square centimetres is enough for a ray. A slab that a hand has taken opens one, `day/houses.js` sees to that. `daylight.eye` has four numbers: `[0]` is how wide the eye has opened (0.6 in the sun, 28 at most), `[1]` how far the head is in a room, `[2]` what of that the light out of doors gets, `[3]` the row of the room the head is in. A shader of its own that shows something out of doors ends with `dayOut(colour)`, all others with `dayShow(colour)`. `daylight.rooms()` what each room gets, `daylight.find(point)` the room of a place. The background has the hue of the light of the sky at that hour, and whoever draws fog or far things takes it from there. In an open doorway the light of the sky fades over the thickness of the wall. Fog is laid only over that part of a look which goes through open air. How thick it is in one direction and what shade it has may be somebody else's: `shade` in `day/sky.js` takes the GLSL for it, so that the sky and all that fades agree. `daylight.warm(draw)` draws all there is once, hidden things and shadows too, before the page shows its first picture. Whoever makes a material or a shape later pays for it in the middle of the game. The page asks `game.open(laid)` before every picture until it says yes: while `laid` is false the parts only go on with their slices, then the card translates all materials beside the page, then everything is drawn once. The light of the lantern with the shadow ends after 16 metres, where its shadow does. The renderer gives plain numbers, and `day/world.js` draws them once more with the tone curve, the blur of the distance and the grain.

## 12. Putting it together

The new entry is a page beside the old game, which keeps the names `main.js` and `world.js` for now. `src/day/main.js` is the page: the canvas, the clock and the pointer. `src/day/world.js` makes the empty scene and what all parts share, and calls a short list:

```js
export const makers={light,land,walk,hands,things,coffee,night} // each is a make(game,plan)
const parts=assemble(game,store.plan)                  // {tick,refresh,dispose} for all of them
store.hear(parts.refresh)                              // refresh(deed,plan) once after every deed
```

The order counts, because a part finds on `game` what the parts before it have put there. Every file and every shared member has one owner. The table `lanes` in `contract.js` says the same, and `tests/day.mjs` holds the parts to it.

| Part | It starts in | The other files of its owner | Puts on `game` | What runs now |
|---|---|---|---|---|
| light | `daylight.js` | `lamps` | `shadow lamps daylight dress` | sun, sky and moon by the clock, light through every opening and gap, four lamps, an eye that opens. `dress` is not written yet |
| land | `day/landscape.js` | `day/skins day/air day/meadow day/trees day/valley day/place-sound day/houses day/mason day/stone day/wood day/found slabs timber` | | meadow, wood, valley, the two cabins with walls, floors, doors and 561 slabs |
| walk | `day/walk.js` | `surfaces` | `walk blocked` | walking, stepping up, doors as obstacles, a thumb on the phone |
| hands | `day/handiwork.js` | `day/reach day/holding day/bodies day/falling day/placing day/drifts day/orto`, `works/bed sweep hang` | `hands world` | taking, carrying, laying down, leaning, lending slabs, heaps, doors. Nothing lies about yet |
| things | `day/things.js` | `day/litter day/oldWare` | | the lantern, the broom, what lies about on the first day, dust and leaves, where one can sit and lie |
| coffee | `day/coffee.js` | `day/coffeeWare day/coffeeAir day/coffeeSound day/crate day/patina` | | a crate stands at the start, and there is coffee on any level place |
| night | `night.js` | `store journey` | | the light goes on, and place, light, deeds and things are kept |
| the integrator | `day/main.js`, `day/world.js` | `contract site foundState plans places` | `scene camera renderer store journey sound name find solids obstacles block` | |

Each part has a test of its owner too: `tests/dayLight dayLand dayWalk dayHands dayNight`. They hold what the placeholder does now, and change with it. `tests/day.mjs` belongs to the integrator and asks only what is true of every part. A file that is not in the table is entered in it first, by the integrator. Later parts are added to `makers` the same way.

**The folder `src/day/`** holds the files whose name the old game still has. On the new page such a file stands in for the one in `src/`: `reach.js` asks for `./landscape.js` and gets `day/landscape.js`. This also holds for kept files. What has to be different in `bodies.js` goes into `day/bodies.js`, and the old game never hears of it. For the hands that became much: `day/holding.js`, `day/falling.js`, `day/placing.js` and `day/drifts.js` are copies of `reach bodies placing drifts` with their own changes. A fault found in one of the old files has to be mended in both. Only the stand-in itself still reaches the file whose place it takes, by `../bodies.js`. A file of class C or D that has no stand-in stops the build, with the name of the file to write. `standIn.mjs` holds this rule for the build and for the tests.

`elements.js`, which makes the whole of `game.world`, asks `orto.js` for the place of a fire, and brings three files of the old game along with it. A `day/orto.js` that gives `hearth` is enough.

**The pointer.** `day/main.js` hands each event to `hands.down move up wheel` (the table `pointer`) first, whichever finger it is. Where `down` does not answer true, `walk.down` is asked, which takes a thumb low on the screen, and then the pull turns the head. A press that the hand took and that turns out to be a pull (`move` answers `'look'`) is offered in the same order. Keys go into `walk.keys`.

**Taking something back.** `game.name(id,null)` strikes a name off. Whatever a part has named, it gives back in its `dispose`.

```
node build.mjs                    builds both. The new page goes to dist-journey/, never to dist/, which is uploaded
node build.mjs --journey          puts it into dist/ as well
node serve.mjs                    /journey.html, and /journey.html?review for app.game
node tests/day.mjs                the list in the stub world and in its own, in two seconds
node tests/day.mjs walk           one part alone in the stub world
node tests/dayJoined.mjs          all parts together: gaps and light, hinges and feet, slabs and grass
python tests/day.py <folder>      the page in a browser, desktop and phone, with pictures
```

**Not yet:** of the 35 members of `game`, the new page has ten: `scene camera renderer block blocked solids obstacles dress resize render`. `gameFaults(game)` names the others. The first kept parts will want `state` and `weather`.
