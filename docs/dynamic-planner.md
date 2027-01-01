# Location and time planning · scope addendum

Dan requested a planner for a real event location and schedule. The [original Boston study](PRD.md) stays available as a reproducible example. A forecast here means scheduled feasibility at a chosen boarding station. The organizer supplies the time needed to get there. A venue name alone cannot identify a platform or predict the walk.

| Milestone | Acceptance |
| --- | --- |
| D1 · Data and routing | Support Ruggles and at least two more verified boarding stations by GTFS ID. Given the supported service date, release, boarding allowance, destination selection, deadline and transfer buffer, return scheduled legs or a clear unsupported result. Verify both new origins against raw trips, vary times, preserve the Ruggles 9 → 13 and +10 result of 12, and keep attribution and offline integrity checks. This is an engine milestone. The visible planner still opens the Ruggles example. |
| D2 · Custom event | Present a start-from-scratch path and an optional example. Collect venue, searchable supported station, date, start, duration, activities, destinations and travel assumptions. Keep agenda, comparison, map, list, details and export consistent with the same inputs. Explain missing and unsupported choices before calculation. |
| D3 · Calendar and coverage | Expand service dates and time windows only after service rules, exceptions, overnight boundaries and end-to-end behavior have been checked. Keep out-of-range requests explicit. |

The pilot remains bounded by the verified MBTA timetable. No arbitrary-address routing, live delay forecast or attendance prediction is implied.

## D3b · Choose a service day

Start at `/` and choose **Wednesday, January 13** or **Saturday, January 16, 2027**. Other dates are unavailable. **Edit event & location** changes the date of a saved plan. **Open example** and **Reset example** use Wednesday. All times use Boston local time.

Both days have the same supported station lists. Changing only the date preserves the event, booking, activity constraints, boarding station, destinations and time allowances. The app clears the release preview and overrun. Saving starts a fresh timetable check and recalculates the original and proposed orders. **Copy run sheet** uses the selected service date even when a deadline extends past midnight.

The [date registry](../src/domain/snapshot.json) pins each manifest and rides file separately. The app checks the requested date against both files. While a switch is pending, the old calculation, map and copy action are unavailable. On failure, reconnect and select **Retry schedule** or explicitly choose the other date. The production service worker installs both timetables together. Wait for **Available offline** under **Timetable sources and limitations** before disconnecting. Reload clears the current event.

### Compare the same trip on both dates

For a simple overnight test, start at 22:10 with two required activities of 10 and 40 minutes. Board at Ruggles, allow 30 minutes to reach the platform, add zero transfer minutes and select only Canton Junction. Set arrival by 00:24 the next day.

| Service date | Train | Departure | Arrival | Result |
| --- | --- | --- | --- | --- |
| January 13 | 6041 | 00:03 +1 | 00:25 +1 | Misses by one minute |
| January 16 | 6519 | 00:03 +1 | 00:24 +1 | Meets the deadline |

Both departures belong to the selected service day. The engine does not include the following day's regular schedule. The [browser tests](../tests/browser/dates.spec.ts) exercise the overnight case offline and compare an earlier recital with three destinations. [Unit checks](../tests/unit/serviceDates.test.ts) cover the supported station lists, mismatched dates, unsupported origin and Saturday train boundaries.

## D3a · Saturday data verification

January 16, 2027 has a separate [Saturday asset](../public/data/2027-01-16/manifest.json). Schedule data provided by MassDOT · [MBTA Winter 2027 D notice](../public/data/2027-01-16/NOTICE.txt).

The [pinned ZIP](../research/city-selection.md) covers December 21, 2026 through April 3, 2027. Both dates have zero matching calendar exceptions. The importer applies additions and removals after checking the service interval and weekday. Only the two audited dates are accepted. A second reader checks raw CSV rows independently of the importer and verifies the absence of exceptions on both dates.

| Service date | Active services | All trips | Five-route trips | Ride segments | Ruggles 21:20 | Ruggles 20:50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Wed Jan 13 | 20 | 16,681 | 1,083 | 1,868 | 9/16 | 13/16 |
| Sat Jan 16 | 15 | 12,260 | 784 | 1,393 | 8/16 | 9/16 |

Both releases allow ten minutes to board, no extra transfer time and a 22:15 arrival deadline. The [Saturday audit](../evidence/saturday-checks.csv) records 48 selected comparisons from 184 checks across all three boarding stations and four scenarios. Row references count the header as row 1.

- Wednesday train 6429 leaves Ruggles at 21:28 and reaches Needham Heights at 22:02. Saturday's next train after 21:00 is 6815 at 22:23, arriving at 22:57. See Saturday calendar row 59, trips row 102643 and stop_times rows 3239340 and 3239349, platforms NEC-2265-01 and NB-0137-S. With a 22:57 deadline, release at 22:13 is tight. At 22:14 no eligible departure remains.
- Stoughton has no Saturday calls on the modeled routes. Forge Park/495 has a modeled evening path only from South Station. These known gaps appear in the Saturday manifest under `noScheduledPath`. The engine keeps the stations in the denominator and reports **No eligible departure**. An unexpected gap or missing platform fails verification. Unmodeled connections remain outside the search.
- Saturday Orange trip 79921966 runs from Ruggles at 24:00 to Oak Grove around 24:25, physically on Sunday. See calendar row 107, trips row 114230 and stop_times rows 30105 and 30119. The asset preserves 86,400 and 87,900 seconds on Saturday's service clock. It contains 172 ride segments departing at or after 24:00. Sunday service is excluded.

With the pinned ZIP and Python 3.12, run `python -B -X utf8 tools/gtfs/prepare.py --date 2027-01-16` and `python -B -X utf8 tools/gtfs/verify_origins.py --date 2027-01-16` from the repository root. The audit requires Node 24. Omitting the date keeps both commands on the Wednesday reference. The [Python tests](../tests/python/test_prepare.py) rebuild both assets in temporary storage and compare their bytes against the checked-in files.

## D2b · Start with a blank event

Open `/` and select a date to load its timetable. No origin, activities, timing assumptions or destinations are selected, and no comparison runs until you submit valid inputs. **Open example** leads to `/?demo`. **New event** starts over. Copy before leaving the plan because edits live only in the tab.

1. Enter the public event and venue names. Select one of the three boarding stations. The venue label goes on the run sheet. The station determines available trips. Switching stations during setup clears destination selections and the transfer field.
2. Set the booking start and add 2–8 named activities. Their whole-minute durations determine the end. Keep the entire booking between 17:00 and 23:00. Mark at least one activity required. Use fixed starts, **Must follow**, the arrow buttons and **Remove** to establish a valid original order. Removing a step also removes references to it.
3. Enter 0–30 minutes to reach the platform and an arrival deadline from 18:00 through 01:30 the next day. At Ruggles or Back Bay, explicitly allow 0–10 extra minutes for transfers. Choose at least one supported destination. Each counts once.
4. Choose **Plan event**. The original order and proposed order use the same station, destinations, booking and travel assumptions. **Compare agendas** shows the proposal and its copy action. If the order already wins, you can copy it immediately. Editing after creation uses the existing dialogs.

### Reproduce a custom comparison

The [browser test](../tests/browser/custom.spec.ts) creates **Harbor Sessions** at **Pier Hall** on January 13, boarding at South Station. Set 8 minutes to board, arrival by 22:00 and select Stoughton and Braintree. Start at 20:00.

| Activity | Minutes | Constraint |
| --- | ---: | --- |
| Sound check | 10 | Required, fixed at 20:00 |
| Gallery walk | 15 | Optional |
| Live set | 40 | Required, after Sound check |

The original release at 21:05 puts riders at the platform at 21:13. Only Braintree fits. Moving Live set ahead of Gallery walk gives a 20:50 release and a 20:58 platform arrival, two minutes before train 6329 to Stoughton. Both stations fit and the venue still closes at 21:05. The copied proposal contains public agenda and boarding details. It omits the selected audience list and counts. This is a constructed test, with no measured attendance.

## D2a · Adapt the existing plan

Choose **Edit event & location** to name the event, add an optional venue and select a boarding station. The venue appears on the copied agenda. The boarding station drives the calculation, while the organizer supplies the time to reach it. **Journey settings** controls the walk allowance, deadline and destinations. The extra transfer field applies only at Ruggles and Back Bay. Switching to South Station clears it.

With all stations selected, a location change uses the new station’s supported set. For a custom subset, the dialog lists unavailable selections and retains the rest. If none are supported, saving requires an explicit choice to use all supported destinations or a different origin. Recheck the denominator before comparing locations. Applying or undoing the recommended order retains the chosen event details. **Reset example** restores the original Ruggles case.

The [browser checks](../tests/browser/location.spec.ts) exercise the existing interface. Starting with a blank agenda and changing the service date remain outside D2a.

## D1 · Verified routing contract

Use [boardingStations and destinations](../src/domain/journeys.ts) to populate the next interface. Pass the selected parent ID and date to the search. The [agenda worker](../src/worker/plan.ts) uses the same origin ID and rejects a mismatched display name. The legacy two-argument search retains the Ruggles reference. An explicit unsupported origin, date, destination or time raises a range error. A supported station can still have no eligible departure.

| Boarding station | ID | Modeled service | 21:20 release | 20:50 release |
| --- | --- | --- | ---: | ---: |
| Ruggles | `place-rugg` | Direct rail or Orange to Red | 9/16 | 13/16 |
| Back Bay | `place-bbsta` | Direct rail or Orange to Red | 9/16 | 13/16 |
| South Station | `place-sstat` | Direct Red and selected commuter rail | 7/14 | 11/14 |

All rows use January 13, 2027 in Boston, ten minutes to board, no extra transfer allowance and a 22:15 station deadline. Each row uses its own supported stations. Back Bay replaces itself with Ruggles in the original destination list. South Station covers the original list plus Ruggles except Oak Grove, Malden Center and North Station. These totals cannot rank venues for a fixed audience. Compare the same selected destinations when evaluating locations.

For example, train 6329 departs South Station at 21:00, Back Bay at 21:05 and Ruggles at 21:08. With a ten-minute walk, the last release to catch **this train** is 20:50, 20:55 or 20:58 respectively. It reaches Stoughton at 21:39. A 21:38 deadline rejects the trip from every origin.

At 20:50 release, Back Bay to Braintree uses Orange 79951506 from 70015 and Red 80151915 from 70077, arriving around 21:37. At Downtown Crossing the four-minute gap leaves 36 seconds after the published 204-second minimum. South Station uses direct Red 80151914 from 70079, arriving around 21:27. South Station trains are excluded from the Downtown Crossing transfer index.

### Reproduce from the command line

With Node 24 at the repository root, run `node --input-type=module` with the following JavaScript on standard input, or paste it in a Node 24 REPL using dynamic imports.

```js
const { readFileSync } = await import('node:fs')
const { search, defaults } = await import('./src/domain/journeys.ts')
const data = JSON.parse(readFileSync('public/data/rides.json', 'utf8'))
const context = { originId: 'place-sstat', serviceDate: '2027-01-13' }
const query = search(data, { ...defaults, access: 10, cutoff: 22*60+15 }, context)
for (const minute of [20*60+50, 20*60+51]) {
  const report = query(minute)
  console.log(report.origin.name, report.basis, minute, report.fits, report.known)
}
```

Expected scheduled coverage is 11/14 then 10/14. Times use integer Boston minutes since midnight. A release is the time someone can leave the event. Access time is added once. The current booking window is 17:00–23:00 with up to 15 minutes of simulated overrun. Deadlines run from 18:00 to 25:30. Later service days are excluded.

### Source checks

Schedule data provided by MassDOT · MBTA Winter 2027 D · [Notice](../public/data/NOTICE.txt). Codex-assisted verification used the [original archive hash](../research/city-selection.md) and an independent CSV enumerator. The original [20-case audit](../evidence/journey-review.md) still passes. The [additional audit](../tools/gtfs/verify_origins.py) checked 180 station results, six scenarios across 16 Back Bay and 14 South Station destinations. It compared states, selected trips, platforms, departure and arrival seconds, approximation flags, margins and totals. [Selected raw row references](../evidence/origin-checks.csv) cover Stoughton and Braintree. No human travel observation is claimed.

| Release | Walk min | Deadline | Extra transfer min | Back Bay | South Station |
| --- | ---: | --- | ---: | ---: | ---: |
| 20:50 | 10 | 22:15 | 0 | 13/16 | 11/14 |
| 21:20 | 10 | 22:15 | 0 | 9/16 | 7/14 |
| 20:51 | 10 | 22:15 | 0 | 13/16 | 10/14 |
| 20:50 | 10 | 21:39 | 0 | 11/16 | 9/14 |
| 20:50 | 10 | 21:38 | 0 | 10/16 | 8/14 |
| 20:50 | 12 | 22:15 | 2 | 13/16 | 10/14 |

Run `npm.cmd test` for the packaged cases. Repeating the raw checks requires Python 3.12 and the pinned ZIP at `research/snapshots/mbta-winter-2027-d.zip`. Run `python -B -X utf8 tools/gtfs/verify_origins.py` and `python -B -X utf8 tools/gtfs/verify_journeys.py`. Both write only audit CSVs. The [version 2 manifest](../public/data/manifest.json) covers 1,868 ride segments with a 33,823-byte gzip payload. The build and browser pin both schedule files independently.
