# Casa d’Alpe

[**Play in your browser**](https://casa-dalpe.ericrolph.workers.dev/) · First-person restoration in a fictional corner of Valle Maira, Piemonte.

![Golden-hour view from the beech path](docs/overlook.jpg)

Two stone houses need a roof. Your tent has a stove, dry bedding and a few candles. The calendar only moves when you decide to rest or change it. You can leave the rafters open through a whole winter and pick up in spring.

## First morning

Take a walk or open **J** and choose **Brew espresso**. Circle the handle, slide the grounds into the boiler, seat the upper chamber, warm the pot and tip the coffee into the cup. A gold ring marks where to start. A dashed line points to the resting place. For parts you can lift, drag in any direction. Release near the seat to fit a piece or away from it to put it down. Hold Space to guide a step. Escape puts your tools down and leaves finished work intact.

![Grinding coffee at the picnic table](docs/espresso-1.jpg)

| Control | Action |
| --- | --- |
| WASD or touch stick | Walk |
| Drag, arrow keys or swipe | Look |
| E or click | Use the nearest object |
| J | Open the journal, find a task or choose a destination |
| L | Open the trail map and mark a find or the carpenter’s bench |
| B | Swap between a setting batten and individual slates during roofing |
| T | Check the forecast, rest or change seasons |
| G | Hide or show the tool guides during work |
| C / Shift | Crouch / lengthen stride |
| Escape | Leave an activity or cancel a guided walk |
| H / M / F | Hide interface / mute / full screen |

Chrome or Edge with hardware acceleration and WebGL 2 is recommended. For a lighter render, press Escape while walking and open Settings. Saves live in browser storage for the current origin. The website and standalone file maintain separate saves. The settings screen also offers a confirmed local reset.

## On the mountain

Each house has eight stages each of stonework, timber framing, roofing, gutter carving and joinery. Fit the actual pieces into the cabin. Finishing the last repair removes its building equipment and opens the house for overnight stays. The garden and trail have 14 foraging sites that change through four seasons. The journal tracks 56 finds, 60 recipes, 12 meetings and 12 sketch prompts. These are variations within a smaller set of interactions.

When both houses are restored, choose **Walk to the overlook** after the last repair or from the projects page in your journal. You can turn back at any point.

Press **L** to take the long way home. Follow the seven numbered landmarks around the beech circuit. The arrow shows your position and heading. Mark a seasonal find and follow its bearing, then mark the bench to return. You can leave a journal walk at any time by moving in another direction.

![A field map of the two cabins and the beech loop](docs/map.jpg)

Lift any loose slate from the temporary trestle. Check its width and fit it into its own gap, then tap the high edge flush. Each of the 179 missing slates saves individually. You can leave a course half done through winter. Press **B** to move two or three neighbouring slates together. Lower the middle grip for an even landing, or lead with either leather cuff to roll the load onto the roof. The counter records each stone as it lands. You can switch tools partway through a course. Turn the batten to square it with the eaves when it comes in at an angle. On alternating courses, slip a copper keeper beneath the edge and tap it closed. Draw the graduated rule up the third and seventh courses to check the alignment. At the wall you might need to rake out a seam, pull a cracked wedge with pincers, mix lime or bed a flat stone.

In Casa del Faggio, roots have pushed in between the stones. Pull out the shoots, wind the old iron eyes out of the wall and scrape the moss from the seams before adding fresh mortar.

| Roots under the sill | Removing a shutter eye |
| --- | --- |
| ![A beech seedling in the seam](docs/roots.jpg) | ![Turning the rusty eye with a lever](docs/iron.jpg) |

At the first beam in Casa del Faggio, touch the timber to lift by hand or choose the winch and turn its drum. This sets the lifting method for the remaining beams in that house. Some tie beams need a screw prop while you cut the shoulder.

![Lifting a beam in Casa del Faggio](docs/winch.jpg)

Slide each carved length onto the open arms. Fit its iron stops from the outside and tap the pin home. At the corners, hold the cup to send water along the gutter. Inside, touch either folded wool sample to choose the bedcover. In Casa del Faggio, fasten the drying rack and wind wool around mountain thyme, meadow sage and fennel. Choose the order in which to hang the bunches. Leaving midway saves each hooked bunch and finished knot. The finished rack shows your arrangement when you visit the room again. If you stop during a water test, the trough and pin stay in place when you return. You can return to a completed room for practice.

![Loose slates on exposed rafters](docs/slate-1.jpg)

![Fitting three slates with the optional setting batten](docs/batten.jpg)

![Inspecting a newly fitted course of slate](docs/course.jpg)

![A trough under the eaves](docs/gutter.jpg)

| Checking the course | Foraging on the beech circuit |
| --- | --- |
| ![Drawing a rule across the slates](docs/rule.jpg) | ![Gathering rose hips](docs/rose-hips.jpg) |

![Turning grit through lime at the wall](docs/mortar-1.jpg)

![Moving a load of gravel](docs/barrow.jpg)

Neighbors give you the table when you cook, sketch or brew coffee and sit down again when you put your tools away. A load of gravel lets you repoint two sections together. Draw water at the spring to shorten mixing. Split a log to keep the stove warm into the next day, or angle the solar panel to charge the reading lamp for moonrise. A visitor might bring chestnuts for a cake or offer a hand with a beam. The last drawing saved at the picnic table hangs inside Casa del Faggio.

| Casa del Sole | Casa del Faggio |
| --- | --- |
| ![A new bed beside the hearth](docs/quilting.jpg) | ![Window box planted by hand](docs/window-box.jpg) |

![Choosing wool at the foot of the bed](docs/wool.jpg)

| The drying rack at Casa del Faggio | Testing the fall of the gutter |
| --- | --- |
| ![Thyme, sage and fennel over the pantry shelf](docs/thyme.jpg) | ![Water running down the carved larch](docs/pour.jpg) |

| Cutting the hollow | Both roofs complete |
| --- | --- |
| ![A close look at the knife and the larch](docs/blade.jpg) | ![After the final course](docs/homecoming.jpg) |

## Local build

Use Node.js 22 or newer with npm. From the repository root run

```sh
npm ci
npm run dev
```

Open [the local server](http://127.0.0.1:51632/). Rebuild after source edits. `npm run build` writes the static site to `dist/`. `npm run offline` also writes the self-contained `Casa-dAlpe.html`. The game needs no credentials or network connection after loading.

For hosting, publish the contents of `dist/` as a static site. The included Workers configuration points to the public game. For your own deployment, choose a unique name in `wrangler.jsonc` and authenticate Wrangler to your own account before using `npm run deploy`.

## Project files

- `src/world.js`, `landscape.js`, `houses.js` and `camp.js` build the scene and its seasonal changes.
- `src/rig.js` projects interactions into the 3D view. Restoration, kitchen, utility, firewood and notebook modules own the gestures and objects. The herb bundles in `src/loft.js` share geometry with their permanent counterparts.
- `src/main.js` coordinates walking, workshop sessions, the field journal and local saves. `src/life.js` holds the calendar and activity catalog.
- `src/sound.js` synthesizes the ambience and tool sounds with Web Audio.
- `public/assets` includes textures, typefaces, credits and license files. [Artwork notes](asset-notes.md) describe the mountain panorama and character portraits.

## Testing

With the local server running, use a separate shell with Python, Playwright, Microsoft Edge and FFmpeg installed. Run one recording at a time. The browser checks use fresh temporary sessions. Windows and Edge with hardware acceleration are the tested combination.

```sh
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
python tests/masonry.py local http://127.0.0.1:51632/
python tests/consequences.py local
python tests/batten.py local http://127.0.0.1:51632/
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
```

The inspection test compiles a second local bundle under the test directory to photograph an active tool from eight angles. Those camera positions are for model inspection. The original view remains in the normal playthrough. For timing, run the pacing test separately without recording. It measures browser frame intervals during entry, the first gutter job and four settled views.

The resume test interrupts a partly tied bundle, a tipped cup and a loaded batten. It verifies the same instruction and step number after a reload. The materials test tips the wheelbarrow and sets the starter course with the batten. The campaign follows both houses through all 80 stages and overnight stays. The batten test fits a group of slates, reloads, and switches back to hand placement on the same course. The consequences test checks a missed placement, reloads a partial roof, chooses the other quilt, and checks saved utilities through the winter. The tour records real pointer input and audio during a shorter visit, including cancellation and reloading. Screenshot and input evidence goes into `rounds/`. All test utilities run outside the game.

The bearing check samples all 44 rain gutter supports against the actual timber. The gutter test replays each lift and stop motion at 201 positions per stroke. The knife test casts rays against all seven faces of the channel at 101 positions on the stroke. The fungi test checks both ends of 240 stems against the stumps and mushroom caps at rest. The visitor check starts and cancels three activities on each caller’s day and verifies the table is clear before the visit resumes. The weather check revisits the gutter, coffee pot and spring gathering site in clear weather and rain. The cot check tests slat bearing, counts open edges and measures bedding clearance throughout the insertion stroke. The touch test uses an emulated landscape phone to drag a loaded batten and resume the same course. The lift check samples the beam, shoes, trusses and winch along the intended motion at 1% intervals. It also tries off-axis hand drags, checks both feet against the floorboards and measures the jack pad as it takes up the load. It checks mesh bounds in cabin space. The winch and contact tests add pointer input and interruptions. The trail tests walk the beech loop and both thresholds. For isolated sound checks, install NumPy alongside Playwright. Run `python tests/foley.py --channel msedge --out rounds/foley` or `python tests/audition.py rounds/audition`. The isolated audio tests use simulated gestures.

The slate test casts rays through the trestle pads to all 179 loose slates, checks both feet of the trestle and cancels each placement before seating. The cues test timestamps five placements and the corresponding audio scheduling calls. The masonry test plays the first three joints of Casa del Faggio and checks the saved progress after reloading.

## Reviewing builds

See the [playthrough and geometry results](docs/checks/README.md). Read the [four-critic review procedure](docs/critics.md) and the [latest reports](docs/reviews/README.md). Each critic records evidence, proposed corrections, retests and gaps against the same standalone file. After `npm run offline`, run `python tests/panel.py docs/reviews/r45 --candidate Casa-dAlpe.html` to check the reports against a matching build. Exit 1 means the panel still requests changes. Exit 2 means the reports or build identity are invalid.

This is a playable prototype. The mountain backdrop is painted, with drifting layers of mist. Neighbors are fictional. Foraged items and meals are part of the game world.
