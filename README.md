# Casa d’Alpe

Rebuild two old stone houses above an Italian valley, one stone, beam and slate at a time. Cook, garden and wander in between. It is a first-person game that runs in your browser.

**[Play Casa d’Alpe](https://casa-dalpe.ericrolph.workers.dev/)**

[![Two stone houses and a lit tent at dusk, seen from the beech path](docs/path.jpg)](https://casa-dalpe.ericrolph.workers.dev/)

The game is set in a fictional corner of Valle Maira, Piemonte. You arrive above two overgrown ruins, make camp and choose what to do next. Any job can wait, and nothing withers if you stay away. The calendar moves only when you choose.

## What you can do

| Restore the houses | Cook over the fire |
| --- | --- |
| ![Lowering three slates onto the roof with a wooden batten](docs/batten.jpg) | ![Apple, egg and honey in a skillet](docs/range.jpg) |
| **Set stones, raise beams and fit 179 loose slates.** Each house has 40 repairs, and a half-finished roof keeps its place through winter. | **Try ingredients together, or cook from the garden.** There are 40 mountain recipes to find, and every experiment is edible. |

| Grow and gather | Take your time |
| --- | --- |
| ![Pumpkin, fennel and leeks ready to pick](docs/terrace.jpg) | ![Micio the ginger cat on his blanket](docs/micio.jpg) |
| **Plant four trays of vegetables and forage along the beech trail.** The 14 foraging sites change with the seasons. | **Brew espresso, sketch, take photographs or sit with Micio.** Neighbors drop by with stories, recipes and sometimes a hand with a beam. |

| Take hold of things | Choose the season |
| --- | --- |
| ![Lantern, bread and sketchbook on the camp table](docs/table.jpg) | ![Snow on the roofs and paths at dusk](docs/snow.jpg) |
| **Click the lantern and it is in your hand.** Drag a door, a drawer, a lid or a tap and it follows. Things stay where you leave them. | **Set the season, the hour and the weather yourself.** The trees stay the same, and what grows between them changes. |

There is also **[Table for two](https://casa-dalpe.ericrolph.workers.dev/together)**, a small shared-screen prototype for two people at one device.

## Your first visit

**Begin** opens [the old houses](#the-old-houses). If you have played before, the same line says **Continue** and leads to your last stay. **Other stays** shows them all as pictures: the old houses, First arrival, Established camp and Table for two. Each keeps its own progress.

In **First arrival** you start on bare ground:

1. Follow the hand-painted trail sign, cut back the brambles and clear a level place to sleep.
2. Press **J** to open the journal and pick a job, or walk over to one. The large line at the top suggests a next step.
3. Finish the platform, raise the tent, unpack the tools and set out the workbench.
4. Saw and split fallen larch for the hearths, then start on either house.

The [player’s guide](docs/guide.md) goes through the activities in detail, from planting to roofing.

## The old houses

You step out of the car in October above two stone houses that are still standing. There is no list of jobs. Take something from the coat, carry the crate down the track, light the lantern and find a place to sleep.

| Do this | Press |
| --- | --- |
| Walk, look, take, move and use | As at the camp, see below |
| Open the notebook with its sketches and photographs | H |
| Photograph what you see | P |
| Sleep until morning, once you lie down | E |
| Play side by side on one screen | 2 |

The rack uphill of the big house holds larch, slate, lime, cloth and glass for the work on the houses. One turn of the key in the car takes you away, and you come back in the next season.

## Controls

| Do this | Press |
| --- | --- |
| Walk | WASD or touch stick |
| Look | Drag, arrow keys or swipe |
| Pick up, set down or push something | Click or tap |
| Move, open or turn something | Drag it |
| Throw what you hold | Hold the click, then let go |
| Turn what you hold | Mouse wheel |
| Pour, light, eat or sit | E |
| Start a marked job | E or click its mark |
| Open the journal | J |
| Open the recipe book | R |
| Look closer while gathering | Z |
| Sip your drink while walking | Q or tap the cup |
| See the garden, washstand and rain barrel from above | O |
| Open the trail map | L |
| Take out or put away the camera | V |
| Check the forecast, rest or change seasons | T |
| Switch between the batten and single slates while roofing | B |
| Pick up or put down without the mouse | G |
| Hide or show the tool guides during work | G |
| Crouch / lengthen stride | C / Shift |
| Hide interface / mute / full screen | H / M / F |
| Leave an activity, put down what you hold or stop a guided walk | Escape |

During a job, holding **Space** guides a hand movement for you.

## Browser and saves

- Use Chrome or Edge with hardware acceleration and WebGL 2. For a lighter picture, press **Escape** while walking and open **Settings**.
- **Your saves live in this browser.** The website and the standalone file keep separate saves. Clearing the site’s data removes them.
- **Settings** also has a reset, which asks you to confirm. It clears the photo album too.

## Run it yourself

You need Node.js 22 or newer with npm.

```sh
npm ci
npm run dev
```

Open [the local server](http://127.0.0.1:51632/), and rebuild after source edits. The game needs no credentials, and no network connection once it has loaded.

| To get | Run |
| --- | --- |
| The static site, in `dist/` | `npm run build` |
| The standalone game, `Casa-dAlpe.html` with `The-Old-Houses.html`, `The-Camp.html` and `Table-for-Two.html` beside it | `npm run offline` |
| The shared table, `Table-for-Two.html` | `npm run build` then `node offline.mjs --together` |

To host it, publish the contents of `dist/` as a static site. The included Workers configuration points to the public game. For your own copy, choose a unique name in `wrangler.jsonc` and sign Wrangler in to your own account before using `npm run deploy`.

## More to read

| About | Read |
| --- | --- |
| How to play, chapter by chapter | [Player’s guide](docs/guide.md) |
| How the hand, water and fire work | [Handling the world](docs/hands.md) |
| Source files, tests and build reviews | [Development notes](docs/development.md) |
| The film behind the camp and the opening | [Arrival notes](docs/arrival.md) and [viewing notebook](docs/film-study.md) |
| Plants, animals and their recordings | [Woodland notes](docs/woodland.md) |
| Cooking research | [Cooking study](docs/cooking-study.md) |
| Plans for two players | [Co-op and valley study](docs/together.md) |

## Credits and notes

This is a playable prototype. The mountain backdrop is painted, with drifting layers of mist. Neighbors are fictional. Foraged items and meals are part of the game world.

The sound mix combines recordings from several countries with synthesized sounds and short musical cues. The recordings keep their own licences: see the credits for [tools, kitchen, weather and animals](public/assets/alpe-recordings.txt) and for [valley wildlife](public/assets/valle-recordings.txt). The [artwork notes](asset-notes.md) cover the panorama and portraits.

The raised bed and the fire came from revisiting [the kitchen garden](https://www.youtube.com/watch?v=GhtmIof43ok&t=5530s), [a gathering at a tripod fire](https://www.youtube.com/watch?v=GhtmIof43ok&t=5620s) and [the outdoor kitchen](https://www.youtube.com/watch?v=GhtmIof43ok&t=6310s) in the reference film. The game uses its own planting choices and recipes. The source video and reference illustration are excluded from this repository.
