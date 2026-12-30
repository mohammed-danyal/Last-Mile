# Last Mile | Implementation plan

**Dec 30, 2026 – Jan 18, 2027 · College+ · Boston pilot**  
[Product requirements](PRD.md) · [City decision](../research/city-selection.md) · [Station benchmark](../research/pilot-comparison.csv) · [Journey fixtures](../research/schedule-evidence.csv)

Research and design are complete. No application scaffold or production engine has been created. The dates below are proposed milestones for one primary developer, with optional help on testing and design. Start with a verified before/after calculation. The map comes after that calculation is trustworthy.

## 1. Architecture decisions

| Decision | Rationale | Revisit when |
|---|---|---|
| Static web app, React, TypeScript and Vite | Public link, no account, no API credentials, deterministic judging. One deployment. | Organizers need persistent shared events. |
| Offline Python 3.12 schedule preparation using standard ZIP, CSV and date libraries | Stream millions of rows once and retain auditable platform-level records. The browser receives a compact subset. | More dates or cities make rebuilds slow. Then benchmark DuckDB or Polars. |
| Direct trips plus one explicit transfer pair at one interchange | This models the pilot's exact choices and supports a tractable independent check. | Expansion to arbitrary origins or multiple transfers justifies RAPTOR or OpenTripPlanner. |
| Agenda search in a browser worker, limited to eight blocks | At most 40,320 orders before constraints. Fixed starts and prerequisites prune most candidates. No server or solver dependency. | Multiple venues, movable start times or many parallel sessions justify CP-SAT. |
| Geographic SVG using projected GTFS coordinates, local route geometry and an accessible list | Fast interaction without external map keys or tiles. Use an overview plus an inset for central stations. | Pan/zoom, more stops or street navigation justify MapLibre and a separately licensed basemap. |
| Unit tests with Vitest and Python unittest, workflow tests with Playwright | Validate calculations separately from UI and exercise the exact recorded user journey. | Retain the same behavioral tests if libraries change. |

The map shows verified stations and corridor lines. Avoid a colored citywide travel-time surface. The pilot knows a station arrival, not how far a person can travel after leaving it. A small number of well-supported paths is more useful than a visually impressive but unverified polygon.

### Proposed repository layout

| Location | Contents |
|---|---|
| docs/ and research/ | Existing decisions, evidence, source register and locally ignored schedules |
| tools/gtfs/ | Feed validation, service expansion, route reduction, build manifest |
| fixtures/ | Minimal synthetic schedules, cross-check expectations and invalid-input cases |
| public/data/ | Versioned, attributed pilot schedule bundle, geographic geometry and manifest |
| src/domain/ | Time conversions, journeys, coverage and agenda rules with no UI dependencies |
| src/worker/ | Index preparation and bounded schedule search |
| src/ui/ | Agenda editor, station view, itinerary details, scenario comparison and export |
| tests/ and evidence/ | Workflow tests, benchmark notes, anonymized usability findings and demo script |

## 2. Research inputs and reproducible data build

1. Use the local file `research/snapshots/mbta-winter-2027-d.zip`. Verify the complete SHA-256 against [the research register](../research/city-selection.md). Record source URL, download date, service date, agency timezone, feed version and checksum. Keep raw archives out of public Git. Pin a separate version for the derived data schema.
2. In a clean checkout, start from a documented prepared subset with attribution or a local supplied ZIP. Include the small test fixtures independently. Obtain a fresh feed only through an explicit refresh step. Never silently replace the demo schedule. Check the [MBTA archive](https://github.com/mbta/gtfs-documentation/blob/master/reference/gtfs-archive.md) if the live URL has rolled over.
3. Read feed_info, agency, calendar, calendar_dates, routes, trips, stop_times, transfers, stops and shapes. Handle quoted CSV, UTF-8 BOMs and string IDs. Reject missing required tables and invalid coordinates. Follow the [GTFS specification](https://gtfs.org/documentation/schedule/reference/) and [MBTA extensions](https://github.com/mbta/gtfs-documentation/blob/master/reference/gtfs.md).
4. Select Wednesday 20270113 within the declared range, then apply service-date additions and removals. Check 20 active service IDs and 16,681 trip rows across the snapshot. Retain the 1,083 trips on Orange, Red, CR-Franklin, CR-Needham and CR-Providence before reducing the time window. Never use the computer's calendar date implicitly.
5. Keep station-to-platform relationships. The origin parent is `place-rugg`. Use child stops for boarding. Keep only permitted pickup and drop-off calls, with regular service codes 0 or blank. Preserve arrival separately from departure, sort calls by numeric stop_sequence and mark timepoint 0 as approximate. Do not count multiple platform rows as separate riders.
6. Work in integer seconds from the start of the **Boston service day**. Support times above 24 hours. The 01:30 cutoff means 25:30 for the selected service day. v1 evaluates that day's trips only. Exclude the next service day's early trips explicitly and disclose this scope for after-midnight queries.
7. Store only usable ride segments and the two relevant directed transfer edges at Downtown Crossing. Resolve explicit trip restrictions before general rules. From 70021 to 70077 require 204 seconds and to 70078 require 145. Do not add the published subcomponents twice. Reject prohibited transfers. Missing required metadata produces an unknown result, never an instant connection.
8. Generate the local station locations, simplified line geometry, schedule, and a build manifest with source attribution, record counts, parameters and content fingerprint. Target under 1 MB compressed for the pilot data. Load the local bundle once. A missing or mismatched bundle disables live calculations and identifies the problem.

### Data contract

| Record | Essential fields |
|---|---|
| FeedManifest | schemaVersion, version, sourceUrl, sourceHash, date, timezone, routes, coverage, dataCredit, buildCounts |
| Station | parentId, name, lat, lon, childIds, supported |
| Ride | tripId, routeId, headsign, fromPlatform, toPlatform, departSec, arriveSec, approximate |
| Transfer | fromPlatform, toPlatform, minSec, restriction, scopedTripIds |
| Activity | stableId, title, durationMin, required, fixedStart or null, predecessorIds |
| Scenario | booking, activities, stationWeights, accessMin, cutoffSec, extraTransferMin, overrunMin |
| Result | stationId, state, selectedLegs, boardingMarginSec, transferSlackSec, reason, nextOption, firstLostAt |
| Proposal | orderedIds, changedPairs, requiredFinish, scoreAtZero, scoreAtTen, stationsGained, stationsLost, explanation |

## 3. Computation and interaction

### A. Search scheduled journeys

For every eligible Ruggles boarding, enumerate downstream direct destinations in stop order. For northbound Orange rides reaching Downtown Crossing, find legal Red departures after arrival plus the applicable transfer minimum and user margin. Check the destination branch, boarding rules and all downstream calls. Never join rows by station name alone.

Use sorted departure arrays and binary search. Among qualifying journeys choose earliest arrival, then fewer transfers, then larger boarding margin and stable trip ID. Preserve the actual trip and platform chain. Keep the earliest arrival beyond the deadline and most recently missed option as explanation candidates. Only call an option the “last” within the disclosed service and modeled routes.

The build may retain candidates and calculate feasibility on demand. Cache results by feed version, service day, ready time, deadline, transfer margin and destination. Do not cache by agenda title. Station selections and weights affect aggregation only. An extra transfer margin must invalidate any cached route that depends on it.

### B. Evaluate agendas

Validate input, topologically check prerequisites, then enumerate valid orders by choosing a remaining block whose predecessors are already placed. Reject impossible fixed-start positions early. Preserve original duration, title, membership, booking and all constraints. Enforce at least one required block.

Calculate required finish and look up coverage for that minute and ten minutes later. Many orders share the same required finish. Cache those scores. Rank by nominal coverage, then +10 coverage, then fewest order inversions. Prefer the existing agenda on equal benefit. Explain the first useful change using actual departure margins. No improvement, invalid input and a genuinely impossible order need separate messages.

The room booking remains fixed. Simulating an overrun is a stress test, not permission to extend the booking. Show potential room overrun unless optional time is explicitly reduced in a new edit. Never quietly shorten an activity.

### C. Render the decision

Open on the baseline. The primary action “Compare agendas” displays two timelines on a common scale, a paired destination list, and changed station marks. Keep both required finish and venue close visible. Selecting a station reveals the missed departure, next option if any, actual waiting time and transfer margin. Selecting a delay updates both scenarios. Users can apply, undo, reset and copy a run sheet.

Use a single source of state for controls. A time preview is separate from a saved schedule. Assign a sequence number to each worker request so a slower previous response cannot replace a newer edit. Announce committed result changes to assistive technology. A list and keyboard controls remain fully functional when map rendering fails.

## 4. Delivery schedule

Dates are working targets. Start collecting volunteer feedback in the first phase. No one has been contacted as part of planning.

| Date | Milestone and tasks | Exit test |
|---|---|---|
| Dec 30–31 | Confirm scope and reuse terms, collect a past agenda, ask organizers which activities can move. After build kickoff, scaffold the repository, lock dependencies and prepare test fixtures. | One reproducible setup, source credits and a declared demo case. |
| Jan 1–2 | Write importer, service calendar, platform relationships, time parser and build manifest. | Counts match the frozen snapshot. Fixture for holiday exceptions and 24:xx clocks passes. |
| Jan 3–4 | Implement direct rides, interchange checks, cutoff logic, results and explanations. | Reproduce the 16-station benchmark and verify at least one transfer by hand. Resolve every discrepancy before styling. |
| Jan 5–6 | Implement agenda validation, order search and comparison. Add a plain working screen from schedule to result. | Original 9/16, revised 13/16, +10 revised 12/16, same 120-minute booking. Locked awards and all-required cases behave correctly. |
| Jan 7–9 | Build run sheet, timeline, station visualization, leg detail and responsive list. | Complete sample without sign-in, keyboard-only and with third-party network requests blocked. |
| Jan 10–11 | Add disruption controls, undo, reset and copy. Test inactive dates, service gaps and end-of-day. | P0 complete, no stale UI results. Deploy a preview after authorization for hosting. |
| Jan 12–13 | Check the 20-case sheet, observe initial users, record timings and gather one concrete organizer decision. | Preserve actual counts, defects and changes. Label missing user validation honestly. |
| Jan 14–15 | Fix findings, retest narrow screens and slow devices, review licensing, freeze data and features. | All P0 gates passed, reproducible build from clean checkout and readable README. |
| Jan 16–17 | Record 2–3 minute video, explain AI use, verify repo, links and Devpost checklist, aim to submit Jan 17. | Signed-out reviewer can reproduce the main decision and identify the data source. |
| Jan 18 | Buffer for fixes and remaining eligible workshop paperwork. | Registration, submission and verified forms complete before 4 PM CST. |

**If time slips:** Drop weighted input, second-day support, animated transitions and visual polish in that order. Retain the optimizer, station comparison, one real transfer, truthful scope, a leg-level explanation and the unassisted demo. If a data defect forces fewer destinations, rerun and relabel all counts. Reconsider Palo Alto only if the MBTA pilot cannot pass a hard data or release requirement.

## 5. Acceptance and evidence

Use the [station comparison](../research/pilot-comparison.csv) as an independent research baseline, never as a runtime lookup. For the frozen fixture, access is ten minutes, extra transfer time zero, deadline 22:15 and each of the 16 stations has equal weight. Tests must calculate their results from rides.

| Check | Expected behavior |
|---|---|
| A · Before and after | Gain Stoughton, Needham Heights, West Roxbury and Braintree. Providence, Attleboro and Forge Park/495 remain misses. Original 9 and revised 13 of 16. |
| B · Release boundary | Release 20:58 makes 21:08 with zero margin. At 20:59 that Stoughton option is gone. Needham Heights changes at 21:18 versus 21:19. |
| C · Stress | At +5, +10 and +15 the revised counts are 13, 12 and 12. The +10 result loses Stoughton. |
| D · Transfer | 79951507 arrives 21:12. With 204 seconds, 80151916 at 21:20 works. Extra four minutes still work. Extra five invalidates this pair. Search other paths before declaring a miss. |
| E · Service rules | Test synthetic cases for removal and addition, >24-hour times, no boarding, wrong branch, a prohibited transfer, a faster later train, and a station with more than one platform. |
| F · Agenda invariants | Test cycles, locks, two separate fixed activities, impossible bookings, ties, all-required agendas, no required block, changes in optional order and duplicate IDs. Compare small cases against independently enumerated orders. |
| G · Coverage integrity | If all weights are unknown show no percentage. Check zero or invalid counts, equal weights, removed stops, changed deadline, one destination with multiple feasible journeys, and unknown split from known misses. |
| H · UI reliability | Check desktop, 375 px mobile, keyboard, enlarged text, reduced motion, list-only mode, offline asset fallback, reset, clipboard denial and rapid edits. Confirm no raw rider information reaches logs or export. |

Create a manual review sheet with one row per 16 sample stations plus the four release boundaries from B. Record baseline, proposed and expected arrival, checked source rows, actual result, reference version, reviewer and pass/fail. Inspect the direct schedule and the interchange separately. Compare a second trip planner only with the same date, cutoff and route restrictions. Investigate differences rather than silently changing expected results.

**Volunteer script.** Ask how they currently choose an end time. Give the original agenda and destination list. Ask them to preserve the booking, improve access and explain who still misses a connection. Then add ten minutes to the program. Time the exercise from first interaction. Ask which change they would actually adopt and what makes it unrealistic. Retain anonymized observations and revise the design once. No implied university endorsement.

## 6. Submission strategy

| Demo time | Action |
|---|---|
| 0–15 s | Say “College/University division.” Show the 9:20 finish, ten-minute walk and 9:28 train. |
| 15–40 s | Reveal the current station results and one missed journey. Name the published feed and illustrative groups. |
| 40–75 s | Reorder networking and awards. Keep the room booking and show the four changes if the benchmark passes. |
| 75–105 s | Add ten minutes. Inspect Stoughton and show the timing constraint of the Braintree transfer. |
| 105–130 s | Explain platform-level connections, order search and one tested edge case. |
| 130–150 s | Report genuine testing evidence and limitations, disclose AI assistance and show the repo and live link. |

Check [Devpost](https://cosmohacks.devpost.com/), [official rules](https://cosmohacks.devpost.com/rules), [rubric](https://www.cosmohacks.com/judging.html) and [builder guide](https://www.cosmohacks.com/builder-guide.html) before submission. Maintain real public commit history during the event, disclose prior work and AI assistance including research and planning, list the same-division team, credit data and libraries, and verify the demo without sign-in. Keep any eligible workshop forms and takeaways separate from project evidence. The official deadline is Jan 18, 2027, 4 PM CST, equivalent to Jan 19 at 3:30 AM IST.
