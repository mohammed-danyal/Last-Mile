# Last Mile development log

## Phase 1 · Foundation and baseline · December 30, 2026

**Scope.** Dan selected Last Mile and approved the PRD and implementation plan. The checkout started on master without commits. The project documents and research were already present. This milestone preserves them, keeps the two local raw feeds out of Git, and leaves the separate hackathon playbook alone.

**Engineering explanation for Dan.** The sample is a single ordered list with one start time and five durations. Adding each duration gives the next activity's start, so changing how the clock is displayed cannot change the schedule. The example ends with awards, making the required finish and venue close coincide. The React screen renders those rows. Vite produces static assets and TypeScript checks the fixture against the view's expected shape. The lockfile pins the installed dependency tree. No transit data or research result is embedded as a computed outcome.

### Exit checks

Windows PowerShell, Node 24.14.1, npm 11.11.0, Git 2.53.0.windows.3, installed Chrome 159.0.8154.113. Commands ran from the project root.

| Gate | Command | Observed result |
|---|---|---|
| Preserve research | `Get-FileHash 'research\snapshots\*.zip'` and `git ls-files --others --ignored --exclude-standard -- research/snapshots` | Both SHA-256 values match the [research register](../research/city-selection.md). Both archives are ignored. |
| Reproducible dependencies | `npm.cmd ci --no-audit --no-fund` then `npm.cmd ls --depth=0` | Exit 0. Installed 58 packages. All 10 direct dependencies resolved, including React 19.3.1, TypeScript 6.0.3 and Vite 8.4.6. |
| Sample run sheet | `npm.cmd test` within `npm.cmd run check` | Vitest passed 5/5 in one file. The fixture matches the five activity intervals, 120-minute booking and optional networking block. A second fixture crosses noon. |
| Production output | `npm.cmd run build` within the same check | TypeScript passed with no diagnostics. Vite transformed 18 modules. Output sizes were 462 bytes HTML, 2,082 CSS and 221,394 JS. |
| User entry points and credit | `npm.cmd run test:browser` within the same check | Playwright passed 2/2 in 11.2 s. It started `npm run dev` on 127.0.0.1:5173 at 1280×800 and `npm run preview` on 127.0.0.1:4173 at 375×812. Both tests visited / in headless Chrome, checked the date, rows, end times, keyboard clock toggle, source disclosure, width and reload. No page errors or external HTTP requests were observed. |
| Final combined run | `npm.cmd run check` followed by a listener check on ports 5173 and 4173 | Exit 0. Both servers released their ports without manual intervention. Node emitted a nonfatal NO_COLOR / FORCE_COLOR console warning. |

### Setup and recovery history

The initial dependency commands were

```powershell
npm.cmd install --save-exact --no-audit --no-fund --fetch-retries=1 react@19 react-dom@19
npm.cmd install --save-dev --save-exact --no-audit --no-fund --fetch-retries=1 vite@8 @vitejs/plugin-react@6 typescript@6 @types/react@19 @types/react-dom@19 vitest@4 @playwright/test@1 @types/node@24
```

Registry resolution initially failed with ENOTFOUND inside the sandbox. The approved network retry succeeded. Use npm ci going forward. The first sandboxed combined check passed both browser assertions but stalled on server teardown. A concurrent retry failed on the occupied Vite lock. After verifying the two original project processes and ports, Codex stopped just those servers. The first run exited 0. The final independent run outside the sandbox passed and released both ports automatically.

### AI assistance and boundaries

Codex assisted with earlier ideation, research, benchmark analysis and planning. In Phase 1 Codex wrote the setup, fixture, time display helpers, interface, automated tests and documentation, ran the checks and diagnosed the setup issues. Dan's review of the implementation is pending. No user interviews or organizer approvals are claimed.

The screen is a read-only schedule preview. The clock formatter handles same-day event display only. No importer, journey or transfer computation, automatic reordering, coverage result or live data integration has been implemented or verified. Browser checks used installed desktop Chrome with two viewport widths. Physical mobile devices, other browsers, screen readers, hosted deployment and the full product acceptance suite were outside this gate. No dependency vulnerability audit was run. No publication, push or submission occurred.

## Phase 2 · Prepare the frozen Boston rail schedule and manifest

Dec 30 · Codex implemented the offline Python importer, source notice, tests and build manifest. Running Python 3.12 from the project root with `python -B tools/gtfs/prepare.py` produced 20 services, 16,681 active trips, 1,083 on five pilot routes and 881 eligible ride segments (21,570 gzip bytes). The pin restricts this importer to the inspected archive and service day. Station parents group destinations while child IDs retain the physical transfer constraints. No additional feed can silently replace the source.

The regression command for this and subsequent phases is `python -B -m unittest discover -s tests/python -v` followed by `npm.cmd run check` using the local Python 3.12 executable. Exit 0 for each. Python 6/6 including identical rebuild, exceptions, 24:xx, bad checksum and pickup rules. Vitest 5/5, tsc and Vite passed, Chrome 2/2. The UI still shows the Phase 1 sheet. Only the schedule subset is included. Raw ZIPs remain local.

## Phase 3 · Evaluate direct journeys and platform transfers

Dec 30 · Codex built a scoped timetable index using only the derived ride records. A binary search followed by a best-arrival lookup allows a later express to beat a local. The research CSV is a test oracle only. The Phase 2 regression commands both returned 0. Python 6/6, Vitest 29/29, tsc and Vite passed, Chrome 2/2. All 16 station pairs matched the independent study. Baseline 9/16, candidate 13/16, candidate at +5, +10 and +15 returned 13, 12 and 12. Verified inclusive 20:58 and 21:18 release boundaries.

Manual transfer cross-check against the recorded feed rows: 21:12 to 21:20 is 480 s. Subtract 204 s for 70021 to 70077, leaving 276 s. Extra 240 s fits while 300 s forces a later train. Tests also cover prohibited or absent rules, wrong branch, overtaking, weights and deadlines. Outcomes describe only scheduled station arrivals. The sample screen remains the prior baseline until the optimizer is connected.

## Phase 4 · Validate and compare legal agendas in a worker

Dec 30 · Codex implemented ordered constraint search and connected it to the sample view. Hand check: welcome and keynote are pinned, demos must follow the keynote and both remaining activities follow demos. Only two orders survive. Swapping awards and networking reverses one pair and moves required finish from 21:20 to 20:50, preserving the 120-minute booking and every activity. The worker ranks nominal coverage, +10 coverage and then fewer inversions. A three-item fixture independently checks six candidates and the smallest useful edit.

Both Phase 2 regression commands returned 0. Python 6/6, Vitest 33/33, type check and build passed, Chrome 2/2 including calculated 9/16 and 13/16 on both entry points. Locked awards and all-required cases retained the agenda. UI editing and interactive exploration are next. No real attendance is inferred.

## Phase 5 · Connect the editable run sheet to accessible station comparisons

Dec 30 · Codex implemented the editor, settings, side-by-side geographic views, keyboard controls, sortable station list, timelines, release preview and itinerary details. The two scales keep Boston labels readable alongside Providence. Browser tests scope repeated times to their semantic fields. The Phase 2 commands passed with LAST_MILE_REUSE_DEV=1 because a local Last Mile dev server already occupied 5173. Python 6/6, Vitest 33/33, type check, production build and installed Chrome 4/4 passed. Both 1280 px dev and 375 px preview completed the keyboard-only comparison through the Braintree transfer with external requests blocked. The separate preview and edited boarding allowance worked on both. No physical phone or assistive technology testing yet.

After Dan authorized the specific GitHub remote, checked the tracked history for sensitive material, excluded raw archives and reviewed data credit. Preserved the existing GitHub main at 25d8f0a and local c6038af, 07abbf6, 1dc0789 and 1b8513d through merge 2ad58fe93707079e6ac62f90f4df763a48a0ef9b. Pushed and verified that SHA on origin/main with git ls-remote. No deployment.

## Phase 6a · Compare overruns on both agendas

Dec 30 · Confirmed GitHub main at b00d2f893652c1b15d236ce8c06a0df18140f8d9. Codex reconstructed the overrun controls and browser regression using existing dependencies. Each column shifts both releases by the same amount and compares each agenda with its own on-time station set. The room warning assumes all activities retain their full duration. The booking and train times stay fixed.

Ran `python -B -m unittest discover -s tests/python -v` with Python 3.12 and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0. Python 6/6, Vitest 33/33, TypeScript and Vite passed, Chrome 6/6 on the 1280 px development and 375 px production preview entry points. At +0 and +5 the original and proposed results were 9/16 and 13/16. At +10 and +15 they were 8/16 and 12/16. At +10 the original loses Quincy Center and the proposal loses Stoughton by two minutes. The initial browser expectation assumed a later arrival. Checking the rides confirmed no eligible later Stoughton departure in scope, so the assertion now checks that exact state. The 9:20 PM booking was unchanged.

These are illustrative timetable scenarios. The first loss is the first tested interval. No live conditions, actual attendance, physical devices or user interviews were verified. Scope ends at the overrun checkpoint.

## Phase 6b · Apply, undo, reset and copy a run sheet

Dec 30 · Confirmed origin/main at 0573c00809e5a48504d4e623d49fdf606a5d197e. Codex implemented the controls, plain-text formatter and regression tests. Apply saves one previous agenda in memory. Undo restores that custom agenda. A new manual agenda edit clears undo history. Reset restores the fixture, station selections, clock, assumptions, view, sorting and simulation. Copy uses planned times and labels a simulated overrun separately. The formatter accepts timing assumptions, omits the station cohort and counts, and includes the service date, credit, scope and warnings. Activity titles are included, so use public titles.

Ran `python -B -m unittest discover -s tests/python -v` with Python 3.12 and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0 after correcting the worker test's TypeScript overload. Python 6/6, Vitest 36/36, type check, production build and Chrome 12/12 passed. The 1280 px development and 375 px preview workflows exercised apply, undo, reset, invalid drafts, preview isolation, reversed worker replies and the Phase 6a simulation. Applying the example moved awards to 8:40 PM, with required finish at 8:50 PM and venue close at 9:20 PM. Undo returned the 9/16 to 13/16 comparison.

Browser tests simulated clipboard success and permission denial to avoid writing to a personal clipboard. Checked copied contents and selectable fallback text. OS clipboard integration, physical mobile devices and user testing remain unverified. No deployment.

## Phase 6c · Verify the timetable and recover offline

Dec 30 · Confirmed origin/main at 4696160f501f3956a184e8104f5ef81dd3e3b787. Codex implemented pinned SHA-256 checks for both schedule files in the production build and the browser, plus retry, timeout and worker failure handling. Unverified data never enters routing. Retry preserves in-memory edits. The production service worker caches only local app assets, the bundled schedule and its notice. Each build fingerprints the worker and assets. Updates wait for old tabs to close. Schedule data provided by MassDOT · MBTA Winter 2027 D · Independent planning estimate for January 13, 2027.

Ran `python -B -m unittest discover -s tests/python -v` with Python 3.12 and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0. Python 6/6, Vitest 36/36, TypeScript and Vite passed. Chrome passed 18 tests in 46.1 s. Two production-only service worker cases were skipped on the development server and passed in production preview. The first run exposed missed worker failure events and an ambiguous cache reload signal. Switched to explicit event listeners and a dedicated repair request, then reran the full suite.

Verified missing manifest, wrong date, damaged rides, retry with an edit, failed worker and removal of stale results at 1280 px dev and 375 px preview. In production Chrome repaired a corrupt cache, reloaded offline and completed comparison, Braintree detail, +10 simulation, apply and undo with zero third-party requests. A loopback update test rejected damaged replacement assets, retained the original 881 rides and then retired the old cache on a successful upgrade while preserving an unrelated cache.

Offline availability needs a successful first installation, retained browser storage and HTTPS or localhost. Reload restores the example. Edits remain in memory only. Other browsers, physical devices and hosted conditions were not tested. No deployment.

## Phase 7a · Reproduce the judge walkthrough from GitHub

Dec 30 · Codex verified origin/main at 05f3e5f7fb53b49f59ed607ecf14e33f6c472c8e, cloned that SHA into a fresh temporary directory with `git clone --single-branch --branch main https://github.com/mohammed-danyal/Last-Mile.git`, and rewrote the README against the running app. No application or dependency changes. Node 24.14.1 and npm 11.11.0 on Windows. The clone contained the credited MassDOT subset and no raw ZIP.

- `npm.cmd ci --no-audit --no-fund` installed 58 packages. `npm.cmd run build` passed type checking, Vite and offline asset generation.
- `python -B -m unittest discover -s tests/python -v` passed five tests. The frozen archive rebuild skipped as expected without the local ZIP.
- `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check` passed 36 unit tests, the build and 18 Chrome tests in 44.6 seconds of browser testing. Two production-only tests skipped on dev and passed in preview. An existing Last Mile server occupied 5173, so the suite reused it. Playwright launched the fresh clone's production preview via `npm run preview` on 4173. Git status in the clone remained clean.
- A separate 1280 px Chrome walkthrough started both servers from the fresh clone via Vite's API, using preview 4173 and alternate dev port 5174. Both showed 9/16 → 13/16, four gains and no losses. At +10 both showed 8/16 → 12/16 and Ruggles ready at 9:10 PM, two minutes after train 6329. Returning to +0 showed Braintree's 204 s minimum and 276 s spare. Apply retained 9:20 PM venue close with 8:50 PM required finish. Undo restored the reference comparison. Reset was exercised.

This checks a local illustrative timetable decision. No deployment, independent user validation, attendance outcome, physical mobile testing or cross-browser claim.

## Phase 7b · Cross-check 20 journey cases against the frozen feed

Dec 30 · Confirmed GitHub main at 0e59e0a8d9c2ecd4beedddc1a444924bd104acfe. Codex wrote an independent CSV enumerator and reviewed the [20-case sheet and source rows](../evidence/journey-review.md). It reads the checksum-pinned ZIP directly, computes eligible paths without the application importer and compares them to the TypeScript engine. No application code or original research changed.

Ran `python -B -X utf8 tools/gtfs/verify_journeys.py`, `python -B -m unittest discover -s tests/python -v` and `npm.cmd test`. All returned 0. The sheet passed 20/20 cases, covering 36 observations and referencing a ledger of 45 distinct legs including extra checks. All source record pairs resolved. No false positives, false negatives or unknowns. The engine matched 9/16, 13/16 and 12/16 at +10. The Quincy Center trip ID difference is an equal-arrival tie. The later Orange train preserves six more minutes at Ruggles and still clears the connection by 156 seconds. All six Python and 36 unit tests passed.

Review was Codex-assisted. Approximate calls remain labeled. This gate checks published timetable decisions only. No independent human review, trip observation or fresh UI test is claimed.

## Phase 7c · Browser performance and keyboard access

Dec 30 · Verified origin/main at 61fc2897d298eab8d933d9b6b61db6e40cb18497. Codex probed the built entry point and fixed keyboard focus lost after modal or temporary controls disappeared. The delay comparison overflowed narrow screens with enlarged text. It now switches to labeled rows, and small dialogs give time inputs a full row. Added regression tests and a reproducible [measurement report](../evidence/browser-review.md).

`npm.cmd run build` and `node tools/measure.mjs` passed. On the i5-1035G1 Windows laptop in local Chrome 159, p95 after loading was 30.0 ms for 60 map previews, 29.9 ms for 60 list previews and 121.1 ms for 30 eight-block searches. The 4× page CPU simulation returned 93.5, 80.9 and 284.7 ms respectively. Four slowed previews exceeded 100 ms. The slowest of ten fresh-context loads took 2,724.3 ms.

Ran `python -B -m unittest discover -s tests/python -v` and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0. Python 6/6, Vitest 36/36, type check and production build passed. Chrome passed 24 tests in 57.8 s. The two production-only cache checks skipped on dev and passed in preview. Exercised focus return, keyboard navigation with the map hidden, reduced motion, rapid input, out-of-order replies and 100%/200% text at 320, 375 and 1024 px. Desktop emulation provides no physical-device, screen-reader or conformance certification.

## Phase 7d · Local release review and demo handoff

Dec 30 · Verified origin/main at b9fa00681cb33c1b8597c4b8db7ce3659c1f9a86. Codex reviewed R1–R9 and the approved gates in the [local release matrix](../evidence/release-check.md), wrote a [305-word recording script and five-minute rehearsal](demo.md) and linked the reproducible evidence in the README. Checked 53 local links and section references across those three files. Codex authored much of the sprint implementation, tests and documentation. Dan's personal rehearsal and independent review remain pending.

`npm.cmd run build` passed. A focused Playwright walkthrough of the new production output on 127.0.0.1:4173 in Chrome 159 passed with third-party requests blocked. Verified 9/16 → 13/16, +10 at 8/16 → 12/16, 204 s minimum with 480 s available, 36 s spare at +4 and a different 9:56 PM arrival at +5. Apply kept the 9:20 PM booking and moved required finish to 8:50 PM. Undo and reset passed. The filtered walkthrough had no errors. A separate unfiltered boundary check saved two blocks and handled the next-day cutoff. A repeat isolated one cosmetic 404 for /favicon.ico. No JavaScript errors or failed application assets. A mixed synthetic fixture returned 1/2 and one unknown.

No critical local blocker was found. This checkpoint changes documentation only, so the full Phase 7c regression results still describe the tested app. No real participants, recorded video, hosting, signed-out public acceptance or submission are claimed. See the handoff for pending actions.

## D1 · Scheduled routing by boarding station and time

Dec 30 · Verified origin/main at 54fda32fdac5958e1075c2281e32c34d01dccb71. Codex documented the [revised scope and checked examples](dynamic-planner.md), generalized the importer, timetable index and agenda worker, and added independent source checks. The service day stays January 13, 2027. Parent station IDs select child boarding platforms. Back Bay and Ruggles allow the verified Downtown Crossing change. South Station uses direct trips only. Unsupported inputs fail explicitly. No location picker is exposed yet. D2 covers custom-event entry and all associated display and export changes.

Ran `python -B tools/gtfs/prepare.py` against the original pinned ZIP. The version 2 schedule contains 1,868 segments, 523,265 bytes raw and 33,823 gzip bytes. Updated both checked fingerprints and retained MassDOT credit. `python -B -X utf8 tools/gtfs/verify_origins.py` passed all 180 station checks across six scenarios per new origin. The documented Node query returned 11/14 at South Station at 20:50 and 10/14 at 20:51. `python -B -X utf8 tools/gtfs/verify_journeys.py` passed 20/20 Ruggles cases with unchanged evidence and 9/16 → 13/16, 12/16 at +10.

`python -B -m unittest discover -s tests/python -v` and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check` exited 0. Python 6/6, Vitest 40/40, TypeScript and production build passed. Chrome passed 24 tests in 59.0 s. Two production-only cache checks skipped on dev and passed on preview. Browser coverage remains the Ruggles example. The new origins were tested through the query and agenda APIs. Scheduled forecasts cannot establish observed travel or attendance.

## D2a · Edit event details and select a boarding station

Dec 30 · Starting from local D1 commit 667a27f, Codex connected Ruggles, Back Bay and South Station to the existing event editor, map, list, itinerary, comparison and copied agenda. The venue is an optional public label. A station change preserves compatible custom destinations and warns about exclusions. An empty intersection blocks saving until the user chooses another station or accepts all supported destinations. The South Station model uses direct rail only. Reset restores the example.

Ran `python -B -m unittest discover -s tests/python -v` and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0. Python 6/6, Vitest 40/40, TypeScript and production build passed. Chrome passed 28 workflows in 46.2 s. Two production-only checks skipped on dev and passed on preview. The first run used an ambiguous label shared by a map button and a checkbox. Scoped the test to the checkbox and reran the suite.

The [location tests](../tests/browser/location.spec.ts) exercised 1280 px development and 375 px production entry points. Back Bay gave 9/16 → 13/16 and 12/16 at 20:56. South Station gave 7/14 → 11/14 and 10/14 at 20:51. Changing its deadline to 21:38 produced 0/14 → 8/14. Braintree arrival changed from 21:37 via Downtown Crossing to 21:27 direct. Verified the fallback export with clipboard access disabled, partial and empty destination overlap, undo after changing station, and reset. These are desktop Chrome checks. No physical phone or live prediction was tested. Blank-event setup and date selection remain pending. Local checkpoint only.

## D2b · Blank custom event through export

Jan 1, 2027 · Codex authored the form, integration, tests and documentation. The main route now starts without a plan. Only `/?demo` loads the showcase inputs. Existing browser scenarios and the timing harness now open that URL explicitly. The organizer supplies all event details, activities, constraints, boarding station, destinations and applicable timing allowances. The booking end follows from the durations. The blank form shares the activity and destination controls with the editors. A missing plan never reaches the solver, and an empty destination list cannot silently mean all stations.

The [custom browser checks](../tests/browser/custom.spec.ts) exercised blank inputs, selection clearing on station change, add, move, remove, fixed starts, prerequisites, a whitespace-only name, missing allowances and destinations, and a rejected 01:31 cutoff. Harbor Sessions at Pier Hall used South Station, 8 minutes to board and a 22:00 deadline. Of two valid orders, moving Live set ahead of Gallery walk improved 1/2 to 2/2 via train 6329 while keeping the 21:05 booking end. Print workshop at Studio Eight used Back Bay, 0 minutes to board, 2 extra transfer minutes and a 00:45 next-day deadline. Braintree via Downtown Crossing stayed 1/1. Checked both manual exports with clipboard access disabled, including organizer times and absence of showcase details. The first focused run used an exact label that included the select options. Targeting the named combobox fixed the test.

Ran `python -B -m unittest discover -s tests/python -v` with Python 3.12 and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0. Python 6/6 including the frozen rebuild, Vitest 40/40, TypeScript and production build passed. Chrome passed 32 workflows in 1.0 minute. The two production-only cache checks skipped on dev and passed on preview. The Ruggles example retained 9/16 → 13/16 and 8/16 → 12/16 at +10.

Desktop Chrome at 1280 px (dev) and 375 px (preview) only. No physical phone, screen reader or participant trial. Custom scenarios used the published MassDOT / MBTA Winter 2027 D timetable for January 13 in Boston. No other dates or live service were tested. Edits remain in memory. Local milestone only.

## D3a · Second pinned service day

Jan 1, 2027 · Codex parameterized the importer and independent raw reader, added the [Saturday asset](../public/data/2027-01-16/manifest.json) and checked service gaps and overnight rows. The local archive matched SHA-256 `a21264e080294e9515cc8ef5a1953a3534eec7c5cae65d8843ea6f27c379efde`. Schedule data provided by MassDOT · MBTA Winter 2027 D. [Source rows and reproduction](dynamic-planner.md#d3a--saturday-data-verification).

- `python -B -X utf8 tools/gtfs/prepare.py --date 2027-01-16` produced 1,393 rides, 27,447 gzip bytes. Saturday rides SHA-256 `c178cb35cd40395cb23bcaaf9ed39ba26c27f60e27066b26a1a7eb3b2730a5d7`, manifest `449a871020f0505283848a3b68dae2794389185cb055e7cca8f43516dfa8146d`.
- `python -B -X utf8 tools/gtfs/verify_origins.py --date 2027-01-16` passed 184/184 station comparisons against raw CSV. Ruggles 8/16 → 9/16, Back Bay 9/16 → 9/16, South Station 6/14 → 6/14 at 21:20 → 20:50. Verified the 22:23 Needham departure boundary and the 24:00 Orange trip. No unknown stations.
- `python -B -X utf8 tools/gtfs/verify_journeys.py` passed all 20 Wednesday cases with 45 distinct legs and 9/16 → 13/16, 12/16 at +10. `python -B -X utf8 tools/gtfs/verify_origins.py` passed all 180 Wednesday station checks. Existing evidence was unchanged.
- `python -B -X utf8 -m unittest discover -s tests/python -v` passed 7/7 including both byte-for-byte rebuilds. `npm.cmd test` passed 40/40. `npm.cmd run build` passed and both output pairs matched their source hashes. January 13 rides remained `902c1b9e5365cc922e66b0a02854bcee7ae47606400c2e1857215d6276b9e8c5`.

Data and engine checks only. No browser workflow was changed or rerun. Saturday selection, browser verification and offline loading remain pending. No live travel or attendance validation. Local commit only.

## D3b · Choose Wednesday or Saturday in the planner

Jan 1, 2027 · Codex implemented and tested explicit date selection for new and edited events. The example still opens and resets on January 13. A [single registry](../src/domain/snapshot.json) pins each date’s files for the loader and production cache. Only verified data for the selected request reaches the worker or map. Both dates share an identical station directory, so the organizer can change the date during recovery without losing the rest of the plan. The date, station coverage, booking and travel settings remain consistent across edits, comparison, undo and copy.

The [two-date scenarios](../tests/browser/dates.spec.ts) exercised the actual form. The recital at Ruggles used Stoughton, Braintree and Needham Heights with ten minutes to board and a 22:15 cutoff. Saturday went from 0/3 to 1/3 and Wednesday from 0/3 to 3/3. The original showcase retained 9/16 → 13/16 and 12/16 at +10. Switching back during a held request cleared the old score and copy action. Missing Saturday manifest and substituted Wednesday files blocked results. Retrying with correct assets restored 8/16 → 9/16 for the example agenda adapted to Saturday.

In production, both schedules worked offline after loading the blank page once. Saturday train 6519 reached Canton Junction at 00:24 +1, exactly on the deadline. Wednesday train 6041 arrived at 00:25 +1 and missed it. The copied date stayed on the originating service day. A broken cache upgrade for either day left the previous cache usable.

The first full run lost its runner session. Repeated `python -B -m unittest discover -s tests/python -v` and `$env:LAST_MILE_REUSE_DEV='1'; npm.cmd run check`. Both exited 0. Python 7/7 including byte-identical rebuilds, Vitest 43/43, TypeScript and production build passed. Chrome passed 39 workflows in 1.3 minutes. Three production-only checks skipped on dev and passed on preview. Desktop Chrome at 1280 px and 375 px only. No physical phone, screen reader or live service testing. Schedule data provided by MassDOT · MBTA Winter 2027 D. Only the two verified Boston dates and three boarding stations are available. Local milestone only.

## D4 · Clean dynamic planner checkout and handoff

Jan 1, 2027 · Codex verified the exact application revision `ff0abc3af3d1ebdb39112fe8abdb5582b94991c6`. After sandbox DNS and Git shell restrictions, the read-only remote query and isolated clone ran with approved Windows access. `git ls-remote --symref https://github.com/mohammed-danyal/Last-Mile.git HEAD refs/heads/main` returned HEAD → refs/heads/main and the same SHA for both. Ran `git clone --no-local --single-branch --branch main --quiet . $folder` from the matching local repository into a unique Windows Temp directory. This used local Git objects, without a remote download or the working tree’s untracked files. `git rev-parse HEAD` matched. `git status --porcelain` was empty before and after testing. No snapshot ZIP was tracked.

With Node 24.14.1 and npm 11.11.0 in that clone, `npm.cmd ci --offline --no-audit --no-fund` installed 58 packages from cache. `npm.cmd run build` passed TypeScript, Vite and the integrity build. The focused browser command was

```powershell
$env:LAST_MILE_REUSE_DEV='1'
npm.cmd run test:browser -- --project=preview-phone-width --grep "blank event through|a custom agenda keeps|stress both agendas|the run sheet works|change venue and boarding"
```

All five passed in 19.4 s against local production preview, desktop Chrome 159.0.8154.113 at 375 × 812. [Observed results](../evidence/release-check.md) cover blank setup, two dates, three origins, timing edits, comparison, selectable export, reset and the original benchmark. The temporary clone was removed after verification. D3b already exercised offline and damaged assets. D4 did not repeat that suite or benchmark performance. No physical device, screen reader, human usability or live travel checks. Codex updated the [rehearsal script](demo.md), README and evidence only. No recording, push, hosting or submission.
