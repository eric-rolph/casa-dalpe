# Round 44 test results

The [recorded playthrough summary](playthrough.json) lists the build digests, input counts, overnight saves, which caller occupied the work surface and the emulated phone result. Three callers each stepped away during coffee, cooking and drawing. Each returned when the work ended.

[Browser frame times](frame-times.json) cover four settled views and the first walk and gutter transitions. The first two transitions include every recorded interval above 50 ms. Headless browser frame intervals cannot establish physical input latency.

| Check | Measurement |
| --- | --- |
| [House meshes](geometry-audit.json) | Nonfinite values, degenerate triangles and eave clearance |
| [Bed](cot-audit.json) | Cloth edges, support and end clearance over the insertion stroke |
| [Lifts](lift-audit.json) | The timber frame and its supports through 101 positions per track |
| [Hooks](bearing.json) | Three ray tests per seat across 44 fore and rear brackets |
| [Gutter fitting](gutter.json) | Clearances while sliding the trough and driving the stops |
| [Drawknife](knife.json) | Matched contacts on all seven facets of each carved length |
| [Shelf fungi](fans.json) | Both endpoints of each stem in the generated models at rest |

These tests cover sampled states on the specified paths. A hand can approach an object from other angles. The [four review reports](../reviews/r44/) describe the remaining issues. See [testing](../../README.md#testing) for reproduction commands.
