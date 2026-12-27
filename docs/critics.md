# Casa d’Alpe review rounds

The target is **four independent 10/10 reviews of the same build**. Keep reviewing until every critic reaches that bar with no open issues. If a run ends early, report the latest scores, the weakest area and the outstanding tests. A missing review stays pending.

## Freeze the evidence

From the project root, build once with `npm run offline`. Keep an untouched copy of the standalone file and its matching sources for each round. Use a fresh directory each time. The following PowerShell commands exercise the frozen file directly. See the [test prerequisites](development.md#testing).

```powershell
$round = 'r01'
$folder = "rounds/$round"
New-Item -ItemType Directory -Path "$folder/judge_packet"
$build = "$folder/Casa-dAlpe.html"
Copy-Item Casa-dAlpe.html $build
$url = ([uri](Resolve-Path $build).Path).AbsoluteUri
py -3.13 tests/panel.py --digest --candidate $build
node tests/pointer.mjs > "$folder/judge_packet/pointer.json"
node tests/ladle.mjs > "$folder/judge_packet/ladle.json"
node tests/doorway.mjs > "$folder/judge_packet/doorway.json"
node tests/geometry.mjs > "$folder/judge_packet/geometry.json"
node tests/lift.mjs > "$folder/judge_packet/lift-audit.json"
node tests/slate.mjs > "$folder/judge_packet/slate-audit.json"
node tests/cot.mjs > "$folder/judge_packet/cot-audit.json"
node tests/bearing.mjs > "$folder/judge_packet/bearing.json"
node tests/knife.mjs > "$folder/judge_packet/knife.json"
node tests/gutter.mjs > "$folder/judge_packet/gutter.json"
node tests/fans.mjs > "$folder/judge_packet/fans.json"
py -3.13 tests/visits.py $round $url
py -3.13 tests/cues.py $round $url
py -3.13 tests/orto.py $round $url
py -3.13 tests/plots.py $round $url
py -3.13 tests/thaw.py $round $url
py -3.13 tests/photo.py $round $url
py -3.13 tests/masonry.py $round $url
py -3.13 tests/weather.py $round $url
py -3.13 tests/pacing.py $round $url
py -3.13 tests/touch.py $round $url
py -3.13 tests/screens.py $round $url
py -3.13 tests/tour.py $round $url
py -3.13 tests/consequences.py $round $url
py -3.13 tests/resume.py $round $url
py -3.13 tests/batten.py $round $url
py -3.13 tests/materials.py $round $url
py -3.13 tests/guides.py $round $url
py -3.13 tests/orders.py $round $url
py -3.13 tests/contact.py $round $url
py -3.13 tests/winch.py $round $url --all
py -3.13 tests/herbs.py $round $url 3
py -3.13 tests/explore.py $round $url
py -3.13 tests/thresholds.py $round $url
py -3.13 tests/thresholds.py $round $url winter
py -3.13 tests/thresholds.py $round $url spring
py -3.13 tests/thresholds.py $round $url summer
py -3.13 tests/campaign3d.py $round "${url}?review"
py -3.13 tests/fromTrail.py $round "${url}?review"
```

For supplementary camera angles, run `py -3.13 tests/inspect_work.py $round http://127.0.0.1:51632/` against a matching local server. The test builds a separate instrumented copy with a rotating camera and captures eight views in color and eight in clay for each of four objects. Use the normal camera for judging player visibility. Run frame pacing on its own with recording off.

Record each exit status and any console errors. The geometry test covers the houses in the source snapshot. Inspect the rest of the scene separately. Add matched reference and in-game views, camera poses, fields of view, close crops, neutral clay views, frame times, audio and input logs to `judge_packet/`. List all sections and target devices. Use identical views and play routes across rounds.

## Four AAA critiques

Give each fresh reviewer only the brief, candidate identity, evidence and rubric. Withhold previous scores, build discussions and the other critiques until all four submit. Each reviewer examines every relevant section and scores the weakest one. Use 0 for missing or broken work, 5 for a working prototype, 8 for a convincing match with specific polish gaps and 10 for exceptional, consistently demonstrated quality.

| Critic | What a 10 requires |
| --- | --- |
| Gameplay | Play both houses through completion. Test missed drops, cancellation, reload, saved decisions, control alternatives and HUD legibility. Verify clear consequences, sustained variety, timely audio feedback and stable frame pacing on target hardware. |
| Environment | Walk from the trail to each doorway. Check landmark readability, scale, ground contact, sightlines, shadows, atmospheric depth and continuity across seasons and night. Inspect moving views for popping and skyline seams. |
| 3D assets | Rotate around the tools, roof, joints and furnishings. Compare clay and textured silhouettes. Inspect handle clearance, slate seating and the cup in motion. Require credible thickness, bevels, normals and contact throughout each gesture. |
| Textures | Check stone, slate, timber, wool and enamel at handling distance and across the valley. Look for consistent scale, grain direction, edge wear, roughness under changing light, UV seams, repeated patches and shimmer in motion. |

## Submit and retest

Each reviewer submits one UTF-8 JSON object directly under the round directory. Use `gameplay.json`, `environment.json`, `assets.json` and `textures.json`. Include exactly these fields.

| Field | Required content |
| --- | --- |
| `round_id`, `critic` | Directory name and filename stem respectively |
| `candidate_sha256` | Full digest printed by the command above |
| `reviewer` | Distinct reviewer ID |
| `score` | JSON number from 0 through 10, including fractions |
| `evidence` | At least one observation with file, section and frame or timestamp where applicable |
| `fixes` | Prioritized changes required for any score under 10, flag or missing check |
| `verify` | At least one repeatable test with an observable pass condition |
| `hard_flags` | Crashes, console errors, broken progression, nonfinite physics, structural defects or failed mesh checks |
| `missing_checks` | All unobserved tests or evidence gaps |

The last five fields are arrays of nonblank single-line strings. Use `[]` when no issues remain. Check the reports against actual logs before accepting them. The validator checks structure and build identity. Reviewers and the coordinator are responsible for the evidence and independence.

```powershell
py -3.13 tests/panel.py $folder --candidate $build
```

Exit 2 means incomplete or invalid reports. Exit 1 means revise. Exit 0 requires unanimous tens and empty lists of flags, missing checks and fixes. The panel uses the lowest submitted score and never averages away a defect.

Keep the best snapshot isolated. Resolve hard failures first, then the weakest critic’s findings. Replay each verification step and the full regression suite on a fresh candidate. Collect four fresh reports. Promote only after all invariants pass and the minimum improves, or an independent blind comparison breaks a tie. Preserve the previous best on failure or regression.
