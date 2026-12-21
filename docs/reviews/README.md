# Casa d’Alpe · Four independent critiques

Four AI reviewers evaluated each build on a ten-point scale using captured gameplay, keyboard and pointer logs where available, and screenshots in normal lighting and neutral clay. The asset reviews also use mesh checks. Only the main overlook has a directly matched illustration. The other views use its art direction.

| Build | Gameplay | Environment | 3D assets | Textures | Hard flags |
| --- | ---: | ---: | ---: | ---: | ---: |
| [r31](r31/) | 7.1 | 6.5 | 7.8 | 6.7 | 0 |
| [r32](r32/) | 7.1 | 7.3 | 8.1 | 7.3 | 0 |
| [r33](r33/) | 8.4 | 8.1 | 8.2 | 7.5 | 0 |
| [r34](r34/) | 8.1 | 8.1 | 6.7 | 6.8 | 2 |
| [r35](r35/) | 8.1 | 7.3 | 6.2 | 6.6 | 2 |
| [r36](r36/) | 6.4 | 7.6 | 5.8 | 6.8 | 2 |
| [r37](r37/) | 7.4 | 7.1 | 7.6 | 6.8 | 1 |
| [r38](r38/) | 7.6 | 6.9 | 6.9 | 6.7 | 3 |
| [r39](r39/) | 8.3 | 7.4 | 6.8 | 6.6 | 4 |
| [r40](r40/) | 8.2 | 7.1 | 7.5 | 6.6 | 2 |
| [r41](r41/) | 8.1 | 7.7 | 7.4 | 6.6 | 2 |
| [r42](r42/) | 7.6 | 8.6 | 7.4 | 8.1 | 1 |
| [r43](r43/) | 8.3 | 7.8 | 7.3 | 7.4 | 1 |
| [r44](r44/) | 7.8 | 7.8 | 8.6 | 7.8 | 0 |
| [r45](r45/) | 8.4 | 7.8 | 6.9 | 6.9 | 0 |

The review remains open. A 10 requires demonstrated quality across all sections. No average can offset a missing check or structural issue. See the [review method](../critics.md) for the criteria and validation command.

## How the findings changed the game

See the [playthrough measurements and image comparisons](../checks/README.md) for frame timing, repair variety, slate contact and the blind image reviews.

- **r31** established a baseline. The reviewers wanted more navigable depth, more control over the work and more convincing surfaces at arm’s length.
- **r32** added a marked loop through the beech trees, the map and seasonal bearings, a distant hamlet and multiple ways to lower a batten of slates. The first trials exposed missed placements and a prescribed sequence at the drying rack.
- **r33** made the herb order a saved furnishing choice and gave slate, timber and wool their own contact sounds. A blind listener identified all nine shuffled synthetic motion samples in one trial. This measures whether the sounds are distinguishable. It does not measure device latency.
- **r34** added a persistent choice between a hand lift and a winch and improved the pantry, cup and interior views. Reviewers found a beam hovering above its sling and a plank blocking the mixing bowl. This build failed review.
- **r35** lowered the mixing station under the plank and moved the sling onto the beam. Inspection of the mesh coordinates revealed that two replacement beams crossed existing trusses. The drum and rope also ran into the mast. This build failed review.
- **r36** moved the retained frames between the new ties and fitted the shorter ties with sliding iron shoes. The winch has a bearing, two sheaves, twisted cord and a ratchet. Fresh lime now follows the trowel along the joint. The roof counter tracks seated stones across tool changes. The shadow map reaches beyond the bend at Le Rocce.
- **r37** moved the camera inside the loft so the work stays visible around the second lift. The jack head now closes the gap before lifting. The winch test covers every timber with both lifting choices. The asset reviewer found that dragging across a guide could still push the timber sideways.
- **r38** constrains hand lifts to the iron guides, brings the feet of the jack and winch onto the planks and adds copper keepers and a straightedge to the roof work. Path textures and close vegetation have a second layer of detail.
- **r39** seats the slats on the rails and closes the pillow and mattress seams. Baskets now take paired items by their measured size and mushroom stumps stay in place after picking.
- **r40** narrows the ticking and guides it vertically between the bedposts. The front scaffold braces have through pins. The foraging basket rests on the highest point sampled from the actual path mesh.
- **r41** gives the iron hooks a flat saddle under the gutter and supports shelf fungi with tapered stems. There are new rock surfaces at Le Rocce, a wider picking basket, a larger landing guide for touch and a walk back to the overlook after the final repair.
- **r42** lets the trough slide onto open saddles before you drive the stops into place. The movement now has its own clearance test. A cut in the bank levels the turn at Il Gomito. The Le Rocce boards carry lettering on the outer faces only. Later roof courses need fewer repeated alignment gestures.
- **r43** replaces the segmented drawknife with one continuous curved blade. Its edge follows the fall of all seven stave faces. The game now reserves two lights for the tools and prepares the wood and metal shaders during loading. Finishing the first course by hand introduces the setting batten.
- **r44** clears the visitor and cup from the shared table while you cook, brew coffee or draw. Their return is checked after each use. The gutter end grain shares a single center. You wake facing the blanket you chose.
- **r45** gives Casa del Faggio eight wall repairs with beech roots, rusted rings or moss at the joints. There is a temporary support for loose slates, continuous ferrules on the drawknife and a rain response on the work board and basket. Visitors keep their cups on the table as they breathe. Shorter branch tips carry small leaf sprays. The pathfinder now checks nearby obstacles within a grid and keeps separate clearances for each route.

## Review limitations

The first set of diagnostic rotations in r44 reset the scaffold visibility. The corrected test captures the regular work session first, then switches to clay. The inspection images use a separate camera bundle. All normal gameplay and timing tests run against the unmodified build.

A local server refused some texture requests during the first r37 grip-order run. The frozen standalone version passed both grip orders on replay. During r38 a pointer test clicked the copper keeper before the framing movement ended. The test now waits for that view to settle. The r39 test server bundled the same source from a CommonJS parent directory, which changed the JavaScript wrapper. Its standalone file was byte-identical to the repository build. The published site uses the repository’s own module configuration.

## Reading the evidence

The r31 files transcribe the initial critiques. Later rounds contain the individual reviewer submissions. Each report lists specific changes and ways to verify them. The filenames refer to local QA captures, which are excluded from the source repository. Older evidence gaps stay in the reports even when later tests cover the same request. Selected images are in the [game guide](../../README.md).

Review scores are subjective. Test runs use separate Edge profiles on one Windows computer. The responsive checks emulate different viewport sizes. One separate test uses emulated touch input to lay a row of slates, reload it and switch tools. Unassisted first-time players, a physical touch device and end-to-end input-to-sound latency remain untested.
