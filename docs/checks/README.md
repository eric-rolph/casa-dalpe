# Round 45 test results

The [recorded playthrough summary](playthrough.json) lists the build digests, input counts, overnight saves, which caller occupied the work surface and the emulated phone result. Three callers each stepped away during coffee, cooking and drawing. Each returned when the work ended.

[Browser frame times](frame-times.json) cover four settled views and the first walk and gutter transitions. The [repeated start measurements](starts.json) compare the previous and current approaches on fresh profiles. The [campaign comparison](comparison.json) counts second-house jobs that share a complete sequence of instructions and gesture types with a job in the same trade in the first house. The [slate trace](cues.json) compares the landing input to the scheduled audio event and the first observation on a browser animation frame. Event timestamps round to the nearest millisecond.

The first two transitions include every recorded interval above 50 ms. Headless browser frame intervals cannot establish physical input latency.

| Check | Measurement |
| --- | --- |
| [House meshes](geometry-audit.json) | Nonfinite values, degenerate triangles and eave clearance |
| [Slate trestle](slate-audit.json) | Nine probes per pad, center of each foot, 179 interrupted lifts in hand mode |
| [Bed](cot-audit.json) | Cloth edges, support and end clearance over the insertion stroke |
| [Lifts](lift-audit.json) | The timber frame and its supports through 101 positions per track |
| [Hooks](bearing.json) | Three ray tests per seat across 44 fore and rear brackets |
| [Gutter fitting](gutter.json) | Clearances while sliding the trough and driving the stops |
| [Drawknife](knife.json) | Matched contacts on all seven facets of each carved length |
| [Shelf fungi](fans.json) | Both endpoints of each stem in the generated models at rest |

These tests cover sampled states on the specified paths. A hand can approach an object from other angles. The [four review reports](../reviews/r45/) describe the remaining issues. See [testing](../../README.md#testing) for reproduction commands.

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

## Visual checks

The two loose-slate views show the same work from the normal camera and a separate inspection camera. Camera inspection keeps the support visible while allowing a lower viewing angle.

| At the roof | At pad height |
| --- | --- |
| ![At the roof](slate-1.jpg) | ![At pad height](inspection-clean-Aroof-normal-225.jpg) |

The first shot shows where the lime is still too uniform. The second shows the angular shoulder, cuff and coat hem called out in the asset review.

| Mixing and pointing | Teresa at the worktable |
| --- | --- |
| ![Mixing and pointing](campaign-Awall2-3.jpg) | ![Teresa at the worktable](gift.jpg) |

The camera follows the same path through each door in winter moonlight. The rooms remain hard to distinguish without labels.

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
