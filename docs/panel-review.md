# Casa d’Alpe playtest notebook

[Play on the mountain](https://casa-dalpe.ericrolph.workers.dev/) · [Share a table](https://casa-dalpe.ericrolph.workers.dev/together) · [Review procedure](critics.md)

**The target of four 10/10 reviews remains open.** Five builds received four independent AI reviews each. The reviewers judged different samples of browser play, stills, audio and input traces. Each rated the weakest section they could verify. Differences of a few tenths can reflect judgment or coverage. These scores measure the review panel’s assessment, without external studio certification.

| Build | Play | Environment | 3D assets | Materials | Lowest |
| --- | ---: | ---: | ---: | ---: | ---: |
| r126 | 7.2 | 6.6 | 5.6 | 5.8 | 5.6 |
| r127 | 7.4 | 6.4 | 5.9 | 6.3 | 5.9 |
| r128 | 7.8 | 6.7 | 6.5 | 6.4 | 6.4 |
| r129 | 7.4 | 6.6 | 5.8 | 6.6 | 5.8 |
| r130 | 7.2 | 7.1 | 6.8 | 6.4 | 6.4 |

The fourth build fell below the third when a reviewer spotted broken wrists during the toast and a solid window box. The fifth tied the third on the lowest score. A separate reviewer compared anonymous pairs of the same scenes and selected Linden (r130). The other set was r128.

## What changed during the reviews

- **r127** introduced free choice of stones, a woven basket, saw teeth and tent components that match their positions on the hillside. The shared table gained separate cup controls and brush marks that preserve the two painters’ colors.
- **r128** retained stone positions across cancellation and reload. The cot, lantern and eleven-stone hearth stay in place when the camera pulls back. Roof work gained clearer batten guidance.
- **r129** kept mortar visible after pointing. The stove, trivet and moka now remain together through brewing. A gloved hand lifts the pot, the saw has supports at each cut, and footsteps respond to snow depth.
- **r130** reshaped the sleeves around the wrists, built hollow window boxes with compressible soil, fitted wedges to the stone faces, aligned the hearth textures, varied snow depth and added a choice of workshop downspouts.

## How to try the new work

Start **First arrival** for brambles, sorting, raising the tent, sawing and the fire ring. Leave partway through the stone work and return to see what stays put.

In **Established camp**, visit the workbench and start the Casa del Sole roof. After the first course the setting batten carries up to three slates. Press **B** to switch methods. An explicit hand-placement preference takes priority.

At Casa del Faggio, try **Catch the first drip**. Slide the left spout into place to collect rain or the right one to irrigate the kitchen garden. Tip the cup to test the fall. The choice persists after reloading. A soaked bed can ripen slow crops in one night. Rain from Casa del Sole still goes to the barrel. The final workshop gutter offers another choice.

## What the tests covered

- The opening test used 24 gestures with cancellations, a wrong drag, reverse placement order and reloads. The first fire took one log. A second run from the ruins covered 205 gestures with no Space fallback, including all six paths, both foundations, partial repairs, the indoor stove and a final kitchen capacity of 40 recipes.
- The established-camp campaign completed 80 repair stages, slept in both buildings, checked utilities and verified the saved repairs after reload. It recorded 454 gestures across the run, including 108 for the first roof, down from 179 in r129. Counts describe one route with its chosen tools.
- Both workshop spouts were placed through browser input in fresh profiles. Each choice survived a reload. Separate tests checked rain before planting, capacity, one catch per day, old saves and crop maturity.
- One campaign attempt sampled the diverter while the camera was moving. The harness now waits for the settled pose before measuring the grip. The rerun used the same game file.
- All 18 Node checks passed. The scene survey found zero invalid vertex positions across 4,654,430 vertices in 984 meshes. This check cannot establish plausible contact between objects.
- Additional Edge tests covered both cabins in winter, picking on the beech trail, growing a crop and making soup, espresso and three sips, painting, the slate puzzle, toasting and emulated simultaneous touch. The shared table uses one screen.
- A physical phone, lower-end GPUs, long sessions and a single uninterrupted run from virgin land through every last repair remain unverified.

## Open work in priority order

### Materials and textures · 6.4/10

1. Reuse the garden bed earth on the planter at matching scale. Smooth the regular facets, scatter irregular clumps and give packed soil a darker compressed band. Carry the rose hip leaf veins and subtle edge yellowing into the planter foliage.
2. Add a narrow rubbed edge to the jack threads and bracket corners, softer oxidized faces, and grime near fasteners. Drive a darkened, reflective strip along the inside of the trough with the advancing water.
3. Vary the corner cuts and thickness of individual slates, with pale chipped edges and patchy lichen at sheltered overlaps. Keep those accents sparse at distance. Blend the bark seam and carry the rough bark onto the uncut sides of firewood.

**Retest**

- Compare the same framing before, halfway through and after packing the planter. The packed half should read as earth without a visible grid.
- Inspect the jack, then the spillway at three pour stages. Look for wear where metal touches wood and a wet trail that follows the water.
- Check the roof at working distance and from the overlook for irregular edges without sparkling at distance.

### 3D assets · 6.8/10

1. Attach the mallet and pour mug to posed hand grips. Drive the wrist through the strike and pour arcs with the fingers locked to each handle.
2. Taper the forearm and finger segments, articulate knuckles, and wrap the moka grip with opposing thumb pressure and varied fingertip contact.
3. Start with loose soil across the planter, lower its surface under the tamper and guide continuous trailing stems over the board lip.

**Retest**

- Capture the mallet at impact and the mug mid-pour from the action camera and in side-view clay.
- Compare handle contact during lift, tilt and return in desktop and portrait framing. Inspect the planter lip in profile.

### Environment and lighting · 7.1/10

1. Blend the berry patch into the snow with a feathered, terrain-conforming mask and individual hollows at stem bases. Replace the stippled track edges with filtered bands of compressed snow broken up by shallow irregular ridges.
2. Break the paver spacing and scale, partially bury selected corners and add small slate chips, grit and tufts at the margins. Keep the center clear for walking.
3. Vary tomato stem lean, leaf orientation and fruit height by planting slot. Keep stripped stems through the crate view, then show a cut or cleared bed when preparing to replant.

**Retest**

- Compare low and standing views of I Faggi and the winter bench in motion. Check that the berry soil edge fades naturally and track speckles do not shimmer.
- Review the yard from the board stack and the pass in autumn and winter, checking stone contact and route readability.
- Capture all three tomato picks, the crate reveal and the next planting from one camera to check plant continuity.

### Gameplay and sound · 7.2/10

1. Anchor the spout grab to its object through the camera move, or expose ready and the grab indicator only when the projection settles. Show an immediate retry cue on a miss.
2. Let practiced players seat a full slate course with a continuous guided sweep. Give the workshop its own furnishing choices such as arranging a tool bench in place of another identical bed sequence.
3. Offset guided paths around trunks and check clearance at eye height through each turn. Keep the destination visible on both approaches.

**Retest**

- Attempt both spouts during and after the transition with mouse and touch. Check a single advancement per valid drag, recovery after a miss and matching runoff on reload.
- Compare first and repeat roof courses with new players, recording deliberate inputs, hold discovery and repeated prompts. Confirm distinct workshop choices survive reload.
- Replay the two branch crossings at walking speed and inspect center visibility frame by frame.

## Frame pacing on the review machine

Edge on an RTX 5090, with capture disabled. The steady samples use a rolling window of 250 frames. The two transitions include menu and input time.

| Scene | Median frame | 95th percentile | Worst transition frame |
| --- | ---: | ---: | ---: |
| Overlook | 6.1 ms | 6.1 ms | — |
| Coffee | 6.1 ms | 6.1 ms | — |
| Loft | 6.1 ms | 6.2 ms | — |
| Gather | 6.1 ms | 6.1 ms | — |
| Walk entry | 6.1 ms | 6.2 ms | 96.9 ms |
| First gutter and approach | 6.1 ms | 6.2 ms | 103.0 ms |

The first walking view now renders behind the loading screen. The worst entry interval in r128 was 230 ms. Transition stalls remain visible on this machine.

## Build identity

The reviewed r130 standalone game has SHA-256 `9f09dada8914a53ed8022ea7e484fada4729ae878030e5139f3e38b9fac86f69`.
