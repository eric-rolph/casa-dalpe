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
| T | Check the forecast, rest or change seasons |
| G | Hide or show the tool guides during work |
| C / Shift | Crouch / lengthen stride |
| Escape | Leave an activity or cancel a guided walk |
| H / M / F | Hide interface / mute / full screen |

Chrome or Edge with hardware acceleration and WebGL 2 is recommended. For a lighter render, press Escape while walking and open Settings. Saves live in browser storage for the current origin. The website and standalone file maintain separate saves. The settings screen also offers a confirmed local reset.

## On the mountain

Each house has eight stages each of stonework, timber framing, roofing, gutter carving and joinery. Fit the actual pieces into the cabin. Finishing the last repair removes its building equipment and opens the house for overnight stays. The garden and trail have 14 foraging sites that change through four seasons. The journal tracks 56 finds, 60 recipes, 12 meetings and 12 sketch prompts. These are variations within a smaller set of interactions.

Lift any loose slate on the battens. Check its width and fit it into its own gap, then tap the high edge flush. Each of the 179 missing slates saves individually. You can leave a course half done through winter. From the first course, you can enable **Setting batten** in Settings to move two or three neighbouring slates at once. Turn the batten to square it with the eaves when it comes in at an angle. At the wall you might need to rake out a seam, pull a cracked wedge with pincers, mix lime or bed a flat stone.

Some tie beams need a screw prop while you cut the shoulder. At the corners, hold the cup to send water along the gutter. Inside, touch either folded wool sample to choose the bedcover. In Casa del Faggio, fasten the drying rack and wind wool around mountain thyme, meadow sage and fennel. Leaving midway saves each hooked bunch and finished knot. If you stop during a water test, the trough and pin stay in place when you return. You can return to a completed room for practice.

![Loose slates on exposed rafters](docs/slate-1.jpg)

![Fitting three slates with the optional setting batten](docs/batten.jpg)

![Inspecting a newly fitted course of slate](docs/course.jpg)

![A trough under the eaves](docs/gutter.jpg)

![Turning grit through lime at the wall](docs/mortar-1.jpg)

![Moving a load of gravel](docs/barrow.jpg)

A load of gravel lets you repoint two sections together. Draw water at the spring to shorten mixing. Split a log to keep the stove warm into the next day, or angle the solar panel to charge the reading lamp for moonrise. A visitor might bring chestnuts for a cake or offer a hand with a beam. The last drawing saved at the picnic table hangs inside Casa del Faggio.

| Casa del Sole | Casa del Faggio |
| --- | --- |
| ![A new bed beside the hearth](docs/quilting.jpg) | ![Window box planted by hand](docs/window-box.jpg) |

![Choosing wool at the foot of the bed](docs/wool.jpg)

| The drying rack at Casa del Faggio | Testing the fall of the gutter |
| --- | --- |
| ![Thyme, sage and fennel over the pantry shelf](docs/thyme.jpg) | ![Water running down the carved larch](docs/pour.jpg) |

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
python tests/campaign3d.py local
python tests/consequences.py local
python tests/batten.py local http://127.0.0.1:51632/
python tests/tour.py local
python tests/screens.py local
python tests/guides.py local
python tests/resume.py local
python tests/materials.py local
python tests/manual.py
```

The resume test interrupts a partly tied bundle, a tipped cup and a loaded batten. It verifies the same instruction and step number after a reload. The materials test tips the wheelbarrow and sets the starter course with the batten. The campaign follows both houses through all 80 stages and overnight stays. The batten test fits a group of slates, reloads, and switches back to hand placement on the same course. The consequences test checks a missed placement, reloads a partial roof, chooses the other quilt, and checks saved utilities through the winter. The tour records real pointer input and audio during a shorter visit, including cancellation and reloading. Screenshot and input evidence goes into `rounds/`. All test utilities run outside the game.

This is a playable prototype. The mountain backdrop is painted, with drifting layers of mist. Neighbors are fictional. Foraged items and meals are part of the game world.
