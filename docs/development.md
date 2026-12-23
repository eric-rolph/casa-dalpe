# Development notes

How the source is organised, how to test it and how builds are reviewed. The [main page](../README.md#run-it-yourself) covers building and hosting.

## Project files

- `src/world.js`, `landscape.js`, `houses.js` and `camp.js` build the scene and its seasonal changes.
- `src/rig.js` projects interactions into the 3D view. Restoration, kitchen, utility, firewood and notebook modules own the gestures and objects. The herb bundles in `src/loft.js` share geometry with their permanent counterparts.
- `src/main.js` coordinates walking, workshop sessions, the field journal and local saves. `src/life.js` holds the calendar and activity catalog.
- `src/woodland.js` builds 14 seasonal sites from `flora.js`, `herbs.js`, `fruiting.js` and `fungi.js`. `src/handLens.js` handles inspection. `src/doorway.js` defines the fabric and supports at the tent entrance.
- `src/orto.js` owns the planted bed and cooking fire. `src/seedling.js` defines the varieties and their growth. `src/botanicals.js` builds the crops. `src/parterre.js` and `src/tilth.js` make the planting bed. `src/rainbutt.js`, `src/barrel.js` and `src/irrigation.js` handle the water supply. `src/finishing.js`, `src/garnish.js` and `src/supperGuest.js` take each dish from the work board to the table. `src/ladle.js` models stirring, lifting and serving. `src/new-texture.js` shades the garden and hearth. `src/patina.js` supplies cookware finishes. `src/photo.js` manages the local camera roll.
- `src/roe.js`, `songbirds.js` and `insects.js` animate wildlife. `src/fieldAudio.js` mixes the local recordings into the Web Audio soundscape and tool sounds from `src/sound.js`.
- `src/foley.js` plays recorded contacts and environmental loops. `src/soundMap.js` lists the start time and length in seconds for each cue in the nine MP3 files. Web Audio decodes them after the first user action. If a file is missing, the corresponding synthesized sounds remain available.
- `public/assets` includes textures, typefaces, credits and license files. [Artwork notes](../asset-notes.md) describe the mountain panorama and character portraits.

## Testing

See the [materials and motion review](craft-review.md) for the workbench walkthrough, panel scores and outstanding defects. The handwork replay checks the two lifting grips, sleeve attachment and the transfer from the screw prop to the chisel. Add `--film` to capture the replay with sound using FFmpeg. The spillway replay follows both spout choices through a reload.

After following the setup below, run a single scene with one of these commands. The terrace test takes a tray number from 0 to 3 or one of `mixed`, `early`, `phone`, `winter`, `barrel` and `rain`. The field scenarios include `bread`, `mark`, `share`, `preserve`, `salvage`, `reuse`, `model`, `phone`, `tarpA`, `tarpB`, `rain`, `melt` and `gardenwater`. The hands scenarios include `glass`, `stone`, `fruit`, `wild`, `roots` and `exit`.

```sh
node tests/arrivalState.mjs
node tests/flora.mjs
node tests/fans.mjs
node tests/wildlife.mjs
node tests/soundMap.mjs
python tests/soundscape.py local http://127.0.0.1:51632/
python tests/beech.py local http://127.0.0.1:51632/
python tests/founding.py local http://127.0.0.1:51632/ hearth reload reorder strict
python tests/inside.py local http://127.0.0.1:51632/
python tests/terrace.py local http://127.0.0.1:51632/ early
python tests/gardenLife.py local http://127.0.0.1:51632/ gardenlife
python tests/gardenLife.py local http://127.0.0.1:51632/ picnic
python tests/gardenLife.py local http://127.0.0.1:51632/ beds
python tests/gardenLife.py local http://127.0.0.1:51632/ survey
python tests/espressoWalk.py local http://127.0.0.1:51632/?review full
python tests/espressoWalk.py local http://127.0.0.1:51632/ phone
node tests/leafFall.mjs
python tests/solarGlass.py local http://127.0.0.1:51632/
python tests/cistern.py local http://127.0.0.1:51632/
python tests/field.py local http://127.0.0.1:51632/ preserve
python tests/hands.py local http://127.0.0.1:51632/ wild
python tests/pinch.py local http://127.0.0.1:51632/
```

With the local server running, use a separate shell with Python, Pillow, Playwright, Microsoft Edge and FFmpeg installed. Run one recording at a time. The browser checks use fresh temporary sessions. Windows and Edge with hardware acceleration are the tested combination.

```sh
node tests/pointer.mjs
node tests/ladle.mjs
node tests/doorway.mjs
node tests/geometry.mjs
node tests/lift.mjs
node tests/slate.mjs
node tests/cot.mjs
node tests/bearing.mjs
node tests/gutter.mjs
node tests/knife.mjs
node tests/fans.mjs
python tests/campaign3d.py local
python tests/cues.py local http://127.0.0.1:51632/
python tests/orto.py local http://127.0.0.1:51632/
python tests/plots.py local http://127.0.0.1:51632/
python tests/thaw.py local http://127.0.0.1:51632/
python tests/photo.py local http://127.0.0.1:51632/
python tests/masonry.py local http://127.0.0.1:51632/
python tests/consequences.py local
python tests/batten.py local http://127.0.0.1:51632/
python tests/handwork.py local "http://127.0.0.1:51632/?review"
python tests/spillway.py local "http://127.0.0.1:51632/?review"
python tests/tour.py local
python tests/screens.py local
python tests/guides.py local
python tests/resume.py local
python tests/materials.py local
python tests/manual.py
python tests/orders.py local http://127.0.0.1:51632/
python tests/winch.py local http://127.0.0.1:51632/ --all
python tests/contact.py local http://127.0.0.1:51632/
python tests/herbs.py local http://127.0.0.1:51632/ 3
python tests/explore.py local http://127.0.0.1:51632/
python tests/touch.py local http://127.0.0.1:51632/
python tests/visits.py local http://127.0.0.1:51632/
python tests/weather.py local http://127.0.0.1:51632/
python tests/pacing.py local http://127.0.0.1:51632/
python tests/inspect_work.py local http://127.0.0.1:51632/
python tests/thresholds.py local http://127.0.0.1:51632/
python tests/thresholds.py local http://127.0.0.1:51632/ winter
python tests/thresholds.py local http://127.0.0.1:51632/ spring
python tests/thresholds.py local http://127.0.0.1:51632/ summer
```

The inspection test compiles a second local bundle under the test directory to photograph an active tool from eight angles. Those camera positions are for model inspection. The original view remains in the normal playthrough. For timing, run the pacing test separately without recording. It measures browser frame intervals during entry, the first gutter job and four settled views.

The resume test interrupts a partly tied bundle, a tipped cup and a loaded batten. It verifies the same instruction and step number after a reload. The materials test tips the wheelbarrow and sets the starter course with the batten. The campaign follows both houses through all 80 stages and overnight stays. The batten test fits a group of slates, reloads, and switches back to hand placement on the same course. The consequences test checks a missed placement, reloads a partial roof, chooses the other quilt, and checks saved utilities through the winter. The tour records real pointer input and audio during a shorter visit, including cancellation and reloading. Screenshot and input evidence goes into `rounds/`. All test utilities run outside the game.

The bearing check samples all 44 rain gutter supports against the actual timber. The gutter test replays each lift and stop motion at 201 positions per stroke. The knife test casts rays against all seven faces of the channel at 101 positions on the stroke. The fungi test checks both ends of 240 stems against the stumps and mushroom caps at rest. The visitor check starts and cancels three activities on each caller’s day and verifies the table is clear before the visit resumes. The weather check revisits the gutter, coffee pot and spring gathering site in clear weather and rain. The cot check tests slat bearing, counts open edges and measures bedding clearance throughout the insertion stroke. The touch test uses an emulated landscape phone to drag a loaded batten and resume the same course. The lift check samples the beam, shoes, trusses and winch along the intended motion at 1% intervals. It also tries off-axis hand drags, checks both feet against the floorboards and measures the jack pad as it takes up the load. It checks mesh bounds in cabin space. The winch and contact tests add pointer input and interruptions. The trail tests walk the beech loop and both thresholds. For isolated sound checks, install NumPy alongside Playwright. Run `python tests/foley.py --channel msedge --out rounds/foley` or `python tests/audition.py rounds/audition`. The isolated audio tests use simulated gestures.

The slate test casts rays through the trestle pads to all 179 loose slates, checks both feet of the trestle and cancels each placement before seating. The cues test timestamps five placements and the corresponding audio scheduling calls. The masonry test plays the first three joints of Casa del Faggio and checks the saved progress after reloading.

The pointer test checks all vertices of the narrow trowel against the jamb and shutter planes during laying and smoothing. The ladle test samples the spoon against the pot, lip, legs, bail and bowl, including the range of free movement during the lift. The original garden checks cover three crops and four soups. The terrace scenarios exercise the four seedling trays, mixed planting, partial watering, staggered picking, recipe preparation and sharing. The camera check reads the saved JPEGs, compares two light conditions, tests zoom and removal, and checks a narrow portrait viewport.

## Reviewing builds

Read the [terrace review](reviews/terrace.md), the [kitchen garden review](reviews/kitchen-garden.md) and the [previous comparison](reviews/before-snow.md). See the [playthrough and geometry results](checks/README.md). Read the [four-critic review procedure](critics.md) and the [archived reports from earlier builds](reviews/README.md). Each critic records evidence, proposed corrections, retests and gaps against the same standalone file. For the archived r50 build only, run `python tests/panel.py docs/reviews/r50 --candidate Casa-dAlpe.html` to check the reports against a matching build. Exit 1 means the panel still requests changes. Exit 2 means the reports or build identity are invalid.
