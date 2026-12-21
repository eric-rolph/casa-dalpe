# The kitchen garden playtest

A comparison of the public Before Snow prototype (r57) and the kitchen garden in development. The reviewers were independent AI critics. They reviewed captured output, so these scores say little about sustained play, hand fatigue or the sound mix.

## Matched visual review

The judge received two anonymous sets of the same ten views with color and untextured geometry passes, plus interactions at the roof, berry patch and garden. Elm was r57 and Willow was r63. The reviewer preferred Willow. This comparison ended at the harvest crate, before cooking.

| Category | Elm | Willow |
| --- | ---: | ---: |
| Kitchen garden | 6.5 | 8.8 |
| World art | 8.8 | 8.8 |
| Tactile feedback | 7.4 | 8.3 |
| Wider property gameplay | 7.3 | 7.6 |
| 3D assets and materials | 8.0 | 8.5 |
| Overall out of ten | 7.6 | 8.4 |

The judge singled out the damp soil, holes left after picking, feathery carrot tops and persistent harvest crate. The mountains, slate roof work and berry gathering looked equally strong in both sets. The judge asked for more irregular straw and flower placement, clearer cooking directions and a test that followed a mixed row to supper.

## Garden to supper

A separate critic reviewed five routes in r62 and r63 using sampled footage, stills and gesture logs. The critic gave this sequence 6.5/10 against a finished commercial game, scoring art and variety at 7, tactile response at 6 and other home activities in the sequence at 6.5. Each route reached the visitor, but the gestures for different crops and guests felt too similar.

| Observation | Work in the release candidate |
| --- | --- |
| Edible garnishes appeared or vanished between steps | Grating reveals shavings as the tool travels. A carved spoon carries the prepared garnish into the pot. |
| Snow stayed white after preparing the bed | The cleared patch exposes earth. The stream darkens the ground around each root. |
| Border flowers and loose straw looked arranged by a ruler | Stems vary in placement and tilt. Loose straw crosses at different angles. |
| The harvest prompt lost the next step | A filled crate stays on screen with a recipe and directions to the tripod. |
| The dinner guest felt static | The guest reaches in and nods. The visitor changes between suppers and recalls a detail of the dish. |

## Return visits

The same critic scored the sequence 7/10 after seeing the winter bed and the uninterrupted r67 beetroot supper. They saw seams on uncut chives, cheese on a flat plate and an untouched spoon. They asked to see the cream spiral only after the soup went into the bowl.

The r68 review reached 7.5/10 overall, with art 7.5, interaction feedback 7, variety 8 and dining 7.5. The grater now has open holes and raised lips. Whole chives separate one cut at a time. The garnish stays off the broth while the spoon stirs. After the handoff, a visitor dips the spoon, tastes the dish, nods and sets it back on the cloth. The guest can finish while the player stays at the table or the player can leave at any time.

| Picking a pepper | Grating toma |
| --- | --- |
| ![Hand motion turns the fruit](../pepper.jpg) | ![Perforated grater at the fire](../toma.jpg) |

In r69 and r70, the changes followed four more observations from that review. The guest's mitten obscured the spoon, so the wrist turns out and the memory appears after the taste. The first pepper was yellow a day early, so its skin now ripens from green. The hooked blade met a courgette below the stem, and the tool now follows the neck. The harvest banner now excludes the early crop after cooking, matching the visible crate.

## The last handoff

The sequence critic scored r70 at 8/10. A second visual reviewer put the property in the 8 to 9 range. Both spotted a duplicated serving. The teal bowl still sat by the fire when it reached the table. This was easy to miss when concentrating on the guest.

In r71, the teal crock, spoon, soup and garnish disappear from the stool as a set during the handoff. Walking away before serving returns the portion. The wrist turns out and the guest's lips narrow around the first spoonful. The leaves bend under a pull or a twist. The prompt for two remaining fruits describes rolling them off the vine, and the counter reflects that visit.

| First morning | Second morning |
| --- | --- |
| ![A hooked knife at the courgette stem](../courgette.jpg) | ![The cooked courgette no longer appears on the crate label](../second-harvest.jpg) |
| First taste | A memory of beetroot |
| ![Teresa brings her spoon to her lips](../spoonful.jpg) | ![The spoon is back on the table](../beet-soup.jpg) |

The remaining visual notes concerned trail sign lettering, the flat notebook pages, the stream from the tap and the shapes of the stones around the fire. Useful follow-ups include adding a closer reading position, individual leaf edges in the book, a broken stream where water strikes the jug and a wider range of stone silhouettes.

## What we checked

The candidate builds were exercised with browser input. The tests read telemetry to verify the results. They covered all four trays, mixing trays, watering part of a row and reloading, rolling the cloth, early picking, winter snowmelt, rain collection and the handoff at the picnic table. Two r67 tests timed out while multiple browsers were competing for the GPU. Both passed individually after the test driver waited for rendered frames before gripping an object and allowed extra time for the serving animation. A narrow layout was checked in a 390 × 844 browser viewport. There was no physical phone playtest.

- In the Sun lovers row, making courgette soup on the first day leaves the other two plants in place. Picking them on the following day does not credit a second courgette.
- Repairing a cabin gutter, switching to rain and reloading gives a single fill. Drawing a jug and reloading preserves the new level.
- The route and geometry check found no invalid positions among 815 meshes in the sampled scene.

To reproduce a route, run `npm run dev` and pass the local URL as the second argument to `python tests/terrace.py review <url> early`. Other cases include `0`, `1`, `2`, `3`, `mixed`, `winter`, `phone` and `barrel`. Run `python tests/cistern.py review <url>` for the roof and barrel. The browser tests use Python, Playwright and Edge.

## Limits

Scores refer to the builds and activities each critic saw. The homestead has a single three-plant bed. Some vegetables enter the pot whole. The meal handoff is the same for each visitor. Open questions include how well the gestures work on a phone, how easily a new player finds the garden and how the routine feels after several seasons.
