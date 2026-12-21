# Casa d’Alpe

[**Play in your browser**](https://casa-dalpe.ericrolph.workers.dev/) · First-person restoration in a fictional corner of Valle Maira, Piemonte.

![Golden-hour view from the beech path](docs/overlook.jpg)

Two stone houses need a roof. Your tent has a stove, dry bedding and a few candles. The calendar only moves when you decide to rest or change it. You can leave the rafters open through a whole winter and pick up in spring.

## First morning

Take a walk or open **J** and choose **Brew espresso**. Circle the handle, slide the grounds into the boiler, fit the lid, warm the pot and tip the coffee into the cup. A gold ring marks where to start. A dashed line shows the direction of a drag. Hold Space to guide a step. Escape puts your tools down and leaves finished work intact.

![Grinding coffee at the picnic table](docs/espresso-1.jpg)

| Control | Action |
| --- | --- |
| WASD or touch stick | Walk |
| Drag, arrow keys or swipe | Look |
| E or click | Use the nearest object |
| J | Open the journal, find a task or choose a destination |
| T | Check the forecast, rest or change seasons |
| C / Shift | Crouch / lengthen stride |
| Escape | Leave an activity or cancel a guided walk |
| H / M / F | Hide interface / mute / full screen |

Chrome or Edge with hardware acceleration and WebGL 2 is recommended. For a lighter render, press Escape while walking and open Settings. Saves live in browser storage for the current origin. The website and standalone file maintain separate saves. The settings screen also offers a confirmed local reset.

## On the mountain

Each house has eight stages each of stonework, timber framing, roofing, gutter carving and joinery. Fit the actual pieces into the cabin. Finishing the last repair removes its building equipment and opens the house for overnight stays. The garden and trail have 14 foraging sites that change through four seasons. The journal tracks 56 finds, 60 recipes, 12 meetings and 12 sketch prompts. These are variations within a smaller set of interactions.

![Slate laid on exposed rafters](docs/slate-1.jpg)

Try carrying gravel before repointing a wall, chopping logs before laying a fire, or turning the solar panel before moonrise. A visitor might bring chestnuts for a cake or offer a hand with a beam. The last drawing saved at the picnic table hangs inside Casa del Faggio.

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
- `src/rig.js` projects interactions into the 3D view. Restoration, kitchen, utility, firewood and notebook modules own the gestures and objects.
- `src/main.js` coordinates walking, workshop sessions, the field journal and local saves. `src/life.js` holds the calendar and activity catalog.
- `src/sound.js` synthesizes the ambience and tool sounds with Web Audio.
- `public/assets` includes textures, typefaces, credits and license files. [Artwork notes](asset-notes.md) describe the mountain panorama and character portraits.

## Testing

With the local server running, use a separate shell with Python, Playwright, Microsoft Edge and FFmpeg installed. The browser checks use fresh temporary sessions. Windows and Edge with hardware acceleration are the tested combination.

```sh
python tests/campaign3d.py local
python tests/tour.py local
python tests/screens.py local
python tests/manual.py
```

The campaign follows both houses through all 80 stages. The tour records real pointer input and audio during a shorter visit, including cancellation and reloading. Screenshot and input evidence goes into `rounds/`. All test utilities run outside the game.

This is a playable prototype. The mountain backdrop is painted, with drifting layers of mist. Neighbors are fictional. Foraged items and meals are part of the game world.

