# Round 50 test results

The [recorded playthrough summary](playthrough.json) lists the build digests, input counts, overnight saves, which caller occupied the work surface and the emulated phone result. Three callers each stepped away during coffee, cooking and drawing. Each returned when the work ended.

[Browser frame times](frame-times.json) cover four settled views and the first walk and gutter transitions. The r45 [repeated start measurements](starts.json) compare the startup behavior in r44 and r45 on fresh profiles. The r45 [campaign comparison](comparison.json) counts second-house jobs that share a complete sequence of instructions and gesture types with a job in the same trade in the first house. The [slate trace](cues.json) compares the landing input to the scheduled audio event and the first observation on a browser animation frame. Event timestamps round to the nearest millisecond.

The [garden and supper records](harvest.json) show the crop and pantry after each activity. In the thaw run, one tomato was picked in winter. After reloading, the remaining two stayed on the plants through a full year.

The first two transitions include every recorded interval above 50 ms. Headless browser frame intervals cannot establish physical input latency.

| Check | Measurement |
| --- | --- |
| [Tent doorway](doorway.json) | Bounds on the gap between both timber legs and the triangles of the gathered curtains, canopy and side panels, plus clearance for the ridge block |
| [Pointing trowel](pointer.json) | Jamb and shutter clearance of all vertices through both strokes at the narrow second joint |
| [Spoon](ladle.json) | 501 poses each for stirring, lifting and tipping, including a bound for sideways movement |
| [House meshes](geometry-audit.json) | Nonfinite values, degenerate triangles and eave clearance |
| [Slate trestle](slate-audit.json) | Nine probes per pad, center of each foot, 179 interrupted lifts in hand mode |
| [Bed](cot-audit.json) | Cloth edges, support and end clearance over the insertion stroke |
| [Lifts](lift-audit.json) | The timber frame and its supports through 101 positions per track |
| [Hooks](bearing.json) | Three ray tests per seat across 44 fore and rear brackets |
| [Gutter fitting](gutter.json) | Clearances while sliding the trough and driving the stops |
| [Drawknife](knife.json) | Matched contacts on all seven facets of each carved length |
| [Shelf fungi](fans.json) | Both endpoints of each stem in the generated models at rest |

These tests cover sampled states on the specified paths. A hand can approach an object from other angles. The [four review reports](../reviews/r50/) describe the remaining issues. See [testing](../development.md#testing) for reproduction commands.

## What changed on the first route

Each run starts in a fresh Edge profile at 1280 × 720 on the same Windows PC with an RTX 5090. We measured browser frame intervals with recording turned off. We opened the journal, selected the first gutter, walked to the cabin and made the first four gestures. Each of the last three columns counts runs with at least one interval over 50 ms during that part of the route.

| Build | Runs | Median of route maxima | Worst interval | Journal | Guided walk | Tool |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| r44 | 5 | 418.0 ms | 436.3 ms | 5 | 5 | 5 |
| r45 | 10 | 90.9 ms | 103.0 ms | 10 | 0 | 10 |

To reproduce a short run, use `python tests/pacing.py run01 http://127.0.0.1:51632/ --entry-only` and a new output name for each profile. Leave off `--entry-only` to measure coffee, the loft and the foraging site too. This measures one browser on one PC.

## What the blind reviews found

A separate AI reviewer compared 27 anonymized image pairs from r33 and r44. The reviewer chose r44 for its clear view of the mixing bowl and the alignment of the winch and load. A fresh reviewer compared 36 image pairs from r44 and r45. They preferred r45 for the visible slate supports, turned drawknife handles and variety of wall work. They found the two environments equally convincing and called out the uniform shoots and bead-like moss. The comparisons cover stills only.

The blind picks break a tie at the same lowest section rating of 3 out of 5. The ten-point reviewers rate each build independently. The asset and texture scores fell from r44 to r45. The marks for visitor anatomy and close-up mortar capture different problems from the slate support and brass collars addressed in this build. All scores and action items stay in the record.

A blind review of r45 and r48 favored the new garden, hearth and interior details in r48. The reviewer also found that a basket shelf obscured a winch. The shelf now appears only when the last beam is seated. The r49 asset review exposed an intersection at the tent entrance, so that candidate was set aside.

A fresh reviewer compared 72 pairs of r48 and r50 stills. The sides were randomly assigned, with Larch for r48 and Birch for r50. The reviewer preferred Birch. The crank, sling and tools were easier to follow during the ridge beam lift. Fruit shapes and interior lighting were more distinct. Wide trail views, stonework and the opening scene were close. The new tent pole overlaps the lantern from one angle, and moonlit berries look too bright.

## Repeated input tests

The first r50 keyboard walk overshot a trail waypoint. A separate forecast check timed out waiting for the season control to appear. Both ran alongside other recordings. The same tests passed in sequence with fewer concurrent recordings and no game or test changes. Those runs do not establish the cause of either initial failure. The playthrough data above uses the successful runs.

## Visual checks

The two loose-slate views show the same work from the normal camera and a separate inspection camera. Camera inspection keeps the support visible while allowing a lower viewing angle.

The tent poles stand apart from the gathered fabric on both sides of the doorway.

| From the stove | From the panels |
| --- | --- |
| ![From the stove](camp.jpg) | ![From the panels](guy.jpg) |

The same patch along the beech path changes with the season.

| Spring | Summer |
| --- | --- |
| ![Spring](thresholds-spring-i-faggi.jpg) | ![Summer](thresholds-summer-i-faggi.jpg) |

The basket shelf stays out of the winch area until the last sling is down. The mesh check also verifies the shelf is present at full completion.

| Ridge beam | Last lift complete |
| --- | --- |
| ![Ridge beam](campaign-Bbeam8-1.jpg) | ![Last lift complete](campaign-Bbeam8-done.jpg) |

The tuck pointer keeps the loaded blade clear of the shutter, then turns edge on to smooth the seam.

| Bedding | Finishing |
| --- | --- |
| ![Bedding](masonry-joint-2-3.jpg) | ![Finishing](masonry-joint-2-4.jpg) |

The same crop stays in the bed under the cover, through snow and after a reload.

| Winter cover | Next spring |
| --- | --- |
| ![Winter cover](thaw-winter.jpg) | ![Next spring](thaw-thaw-1.jpg) |

One ladle path is shared between the renderer and the clearance test. Compare the cooking view and a second camera near the rim.

| Stirring | Side inspection |
| --- | --- |
| ![Stirring](orto-supper-2.jpg) | ![Side inspection](inspection-clean-tripod-normal-090.jpg) |

Summer daylight in the two houses.

| Sole in summer | Faggio in summer |
| --- | --- |
| ![Sole in summer](thresholds-summer-A-inside.jpg) | ![Faggio in summer](thresholds-summer-B-inside.jpg) |

| At the roof | At pad height |
| --- | --- |
| ![At the roof](slate-1.jpg) | ![At pad height](inspection-clean-Aroof-normal-225.jpg) |

The wall view shows a schist wedge and the fresh lime below the joint. Teresa holds a mug at the picnic table.

| Mixing and pointing | Teresa at the worktable |
| --- | --- |
| ![Mixing and pointing](campaign-Awall2-3.jpg) | ![Teresa at the worktable](gift.jpg) |

The camera follows the same path through each door in winter moonlight. Look for the desk in the first room and the tool board in the second.

| Casa del Sole | Casa del Faggio |
| --- | --- |
| ![Casa del Sole](thresholds-winter-A-inside.jpg) | ![Casa del Faggio](thresholds-winter-B-inside.jpg) |

The player also approaches both thresholds during spring rain.

| Casa del Sole | Casa del Faggio |
| --- | --- |
| ![Casa del Sole](thresholds-spring-A-door.jpg) | ![Casa del Faggio](thresholds-spring-B-door.jpg) |

Look for a different sheen on the exposed wooden tray. Water still needs to collect more convincingly on the surrounding table.

| Coffee in clear weather | Coffee in light rain |
| --- | --- |
| ![Coffee in clear weather](weather-coffee-dry.jpg) | ![Coffee in light rain](weather-coffee-rain.jpg) |

The basket weaves are photographed from the same gathering spot.

| Gathering in clear weather | Gathering in light rain |
| --- | --- |
| ![Gathering in clear weather](weather-pick6-dry.jpg) | ![Gathering in light rain](weather-pick6-rain.jpg) |
