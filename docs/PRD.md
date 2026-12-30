# Last Mile | Product requirements

**Decision draft 1.0 · Dec 30, 2026 · Cosmo Hacks College+**  
[City research and source register](../research/city-selection.md) · [Implementation plan](implementation-plan.md) · [Verified trip examples](../research/schedule-evidence.csv)

## 1. The decision we help someone make

An organizer is about to publish a two-hour campus event. If awards follow networking, some commuters must choose between recognition and their ride. **Can the organizer keep every activity, keep the room booking, and let more people attend the entire required program?**

Last Mile lets a student club compare agendas against scheduled departures. It identifies which destination groups gain or lose a trip, explains the limiting departure, tests an overrun, and produces an agenda the organizer can use.

**Pilot.** One independent case study on Northeastern's Boston campus, one departure hub at Ruggles, one published Wednesday timetable and selected destination stations. English language, Boston local time, desktop-first responsive web app. No sign-in or live integration needed to try the example.

**Product hypothesis.** An organizer can identify an avoidable transport conflict and select a valid alternative within two minutes. The strongest evidence would be a club agreeing to change an upcoming agenda after reviewing the result. The project has not yet been tested with organizers.

## 2. Users and existing choices

| User | Task | What establishes trust |
|---|---|---|
| Primary · club organizer | Decide when required activities should end before publishing a flyer | An editable agenda, fixed constraints, and a concrete reason for each move |
| Commuter student | Check whether a group-level suggestion fits their journey | A leg-by-leg explanation with walk allowance, transfer time, deadline and data date |
| Adviser or venue coordinator | Check that the revised plan still fits the booking | Original and revised agendas side by side with changes and limitations |

[Make the Train](https://makethetrain.com/how-it-works) already estimates whether a person can catch a train after an event. [Conveyal](https://docs.conveyal.com/analysis) already analyzes travel times and reachable opportunities. The case for Last Mile rests on **changing a shared agenda under constraints**, then showing exactly whose trip changes. An animated map alone would be a weak submission.

## 3. First-run experience

Open directly on an editable fixture called **Wednesday project showcase**. Label it “Example event · Published timetable · Illustrative rider groups.” Show the required finish, final venue finish and service date together. No marketing page.

| Activity | Original time | Revised time | Minutes | Constraint |
|---|---|---|---:|---|
| Welcome | 7:20–7:30 PM | 7:20–7:30 PM | 10 | Required, fixed first |
| Keynote | 7:30–7:55 PM | 7:30–7:55 PM | 25 | Required, fixed speaker start |
| Project demos | 7:55–8:40 PM | 7:55–8:40 PM | 45 | Required, after keynote |
| Networking | 8:40–9:10 PM | 8:50–9:20 PM | 30 | Optional, after demos |
| Awards | 9:10–9:20 PM | 8:40–8:50 PM | 10 | Required, after demos |

The room stays booked from **7:20 to 9:20 PM**. In the revised plan, required participation ends at **8:50 PM**. Optional networking still runs for 30 minutes. Communicate the trade-off explicitly. Commuters can attend the awards but might miss networking.

**Pilot benchmark.** An independent [16-station timetable comparison](../research/pilot-comparison.csv) found that 9 stations met the deadline under the original plan and 13 under the revised plan. The revised plan retained 13 at +5 minutes and 12 at +10 and +15. Recompute this from source data in the app. Do not hard-code the counts or convert them to student percentages.

With a ten-minute boarding allowance and a 10:15 PM destination cutoff, the change preserves the 9:08 PM train to Stoughton and the 9:28 PM train to Needham Heights. A ten-minute overrun removes the first benefit. This is a test of scheduled feasibility. There is no measured attendance gain.

## 4. Release requirements

**P0** means necessary to submit the intended demonstration. **P1** follows only after all P0 checks pass.

| ID | Priority | Capability | Acceptance test |
|---|---|---|---|
| R1 | P0 | Open the sample, inspect sources, reset changes | A signed-out visitor sees the date, hub, sample status and a working comparison. Reset restores every input. |
| R2 | P0 | Edit 2–8 agenda blocks | Edit name, duration, required flag, order, fixed start and prerequisites. Reject invalid durations, no required activity, cycles, time conflicts or a program outside the booking. Never change a locked block silently. |
| R3 | P0 | Set journey assumptions | Select a destination set, boarding allowance from 0–30 min, arrival deadline and optionally an extra transfer buffer from 0–10 min. Changing a field updates the comparison and explanations. |
| R4 | P0 | Explore time | Move a minute-resolution release slider or use the keyboard. Station marks and the equivalent list update together. Previewing a release does not alter the actual agenda. Provide “Return to agenda.” |
| R5 | P0 | Inspect an itinerary | For a selected station show origin, scheduled departure, route, change, transfer requirement, arrival, deadline and boarding margin. For a miss show the reason and next relevant departure if available. Unsupported destinations remain explicitly unknown. |
| R6 | P0 | Recommend a feasible agenda | Score every legal order in the supported scope. Show the winning order, its exact difference from baseline, groups gained and lost, and any remaining misses. Keep the baseline when no eligible improvement exists. Applying the plan is explicit and reversible. |
| R7 | P0 | Test overruns | Show baseline and proposed results at +0, +5, +10 and +15 minutes. Apply delay to release only. Call out the first lost group and any room conflict separately. |
| R8 | P0 | Share a decision | Copy a plain-text revised run sheet with times, required finish, assumptions, service date, source credit, coverage basis and warnings. Exclude individual destinations and counts. Provide selectable text if clipboard access fails. |
| R9 | P0 | Remain usable without visual cues or a tile service | Every destination and action has a keyboard-accessible text equivalent. The production demo can complete its core flow with all external APIs and tiles blocked. |
| R10 | P1 | Enter aggregated demand | Paste station and positive whole-number count pairs locally. Reject identifiers, unexpected fields and unsupported stops with a row-level error. Preview totals before enabling weighted mode. |
| R11 | P1 | Additional comparison | Show the latest feasible end per station and a second valid agenda with fewer moves. Offer a second validated day only if it has independent test evidence. |

### What the pilot covers

- **Origin** — Ruggles only. The walk and exit allowance ends at the boarding point. Default 10 minutes is an assumption. No door-to-door claim.
- **Routes** — Direct Orange Line and selected Needham, Providence/Stoughton and Franklin commuter rail trips. One Orange-to-Red interchange at Downtown Crossing. No other transfers or bus connections in v1. Display this boundary persistently.
- **Destination target** — Reproduce the 16 stations in the pilot comparison, including West Roxbury. Publish only stations whose relevant paths and times have been checked. A reduced release must recalculate and label its actual sample.
- **Time** — Jan 13, 2027 in America/New_York. Supported event window 5:00–11:00 PM, destination deadlines 6:00 PM–1:30 AM next day. Default 10:15 PM. Explicitly mark next-day arrivals. No artificial date picker for unprocessed days.
- **Demo groups** — One equal-weight example per enabled destination initially. Say “8 of 12 example destinations” only if the computation returns those values. No inferred populations, no extrapolation to all students. Actual participant counts require voluntary aggregate input and separate labeling.

### Explicit exclusions

Live delays, guaranteed boarding, prediction of student attendance, accessible-path certification, personal tracking, fare optimization, home-address geocoding, full-city navigation, account management, AI chat and automatic calendar publishing are outside this release. A missed journey in scope must never trigger a claim that the rider has no way home.

## 5. Decision rules

1. **Required finish** is the end of the last required block. All activities, including optional ones, remain in the proposed agenda. Version one keeps a fixed start, total length, activity durations and booking. Breaks are explicit blocks. Each order has consecutive blocks with no inserted gaps.
2. **Ready time** is required finish plus the selected overrun and boarding allowance. A departure exactly at ready time is feasible with zero margin. A negative margin misses that departure.
3. **Feasibility** requires an eligible departure at or after ready time, legal boarding and alighting, supported transfers meeting the published minimum plus any extra buffer, and a destination arrival at or before the deadline. Compare seconds before rounding. Waiting for a later express is allowed.
4. **Display states** are “Fits,” “Tight,” “Misses deadline,” “No eligible departure” and “Unknown.” Tight means the trip works now but a five-minute later release removes all qualifying options. Unknown means missing or unsupported data. A reachable station is counted once regardless of the number of paths.
5. **Coverage** equals the sum of feasible group weights divided by the sum of known group weights. Show counts with the denominator and unknown count. A supported route with no service is a known miss. If everything is unknown, disable optimization and explain the data gap. Use the same cohort and assumptions for both agendas.
6. **Ranking** first maximizes feasible weight at the planned finish, then at +10 minutes, then minimizes the number of reversed block pairs compared with the original. Resolve remaining ties by stable activity IDs. Suggest a change only if either coverage objective improves without reducing the first. List edits and affected destinations. Never invent a schedule that violates fixed starts.
7. **Honesty check** — With a common boarding allowance and deadline, earlier release can only expand the feasible set because a student can wait. Many orders therefore tie. Favor the smallest disruption. Never imply that a complicated solver was necessary. If every block is required, explain why a reordering alone cannot help.

## 6. Interaction and visual design

**Desktop.** The left third is a draggable and keyboard-editable run sheet. The rest is a geographic station view with a timeline below it. An itinerary drawer opens on selection. A single action compares schedules. Keep “required ends” and “room closes” visually distinct throughout. On small screens the order is summary, agenda, comparison, stations and details.

**Visual language.** Use the typography, alignment and restrained colors of a railway departure board. Dark ink on warm paper, teal for feasible trips, amber for fragile ones, and muted red for missed ones. Use icons, shape and explicit text with color. Display station points and actual corridor geometry. Avoid filled neighborhood polygons because the pilot does not model final walking routes. Provide visible focus, reduced motion and a readable sortable list.

**Failure behavior.** Preserve the last valid agenda on validation errors, clearly mark stale results, and suspend export until corrected. If the data version fails verification show a labeled fixture mode or a clear unavailable state. Never silently swap in synthetic schedules. Display timepoint estimates as approximate and independently label planned overruns.

## 7. Evidence and launch gates

| Question | Target before submission | Evidence to retain |
|---|---|---|
| Is a proposed trip correct? | Manually cross-check 20 cases, including misses and transfers. Zero unexplained false positives in the release sample. | Case sheet with expected vs observed, feed version, reviewer and correction |
| Does the optimizer preserve constraints? | All reference schedules valid, same total duration, no lost blocks. Verify the best result on small hand-enumerated agendas. | Test report and two edge cases |
| Can a new user make the decision? | Target five first-time testers, four completing the agenda comparison and identifying a lost route in two minutes without hints. | Timed observations and one design revision |
| Would anyone use it? | Seek two club organizers and at least three commuter perspectives. Ask for a past agenda and whether they would move a specific block. | Consented anonymized notes, baseline and revised decisions |
| Is it responsive? | Target p95 preview under 100 ms and eight-block search under 1 s on the stated test laptop after loading. | Device, browser, sample size, cold load and interaction timings |

These are targets. If participant access is limited, report the timetable case study and actual usability sample separately. Never turn scenario weights into survey results.

## 8. Privacy, attribution and release

Process edits locally in memory. Use no names, addresses, emails, device tracking or analytics. No destination data in shared URLs. For volunteer validation, collect only broad station preferences and timing needs, avoid recording small identifiable groups, and get consent before using a quote. Keep private data out of the public repo, screenshots and video.

Show “Schedule data provided by MassDOT · MBTA Winter 2027 D · Independent planning estimate.” Include the feed date, coverage limits, data terms and [official journey planner](https://www.mbta.com/trip-planner) in the source panel. Agency schedules, demo assumptions and original calculations must be distinguishable.

**Release decision.** Ship only after R1–R9 are demonstrated, the timetable sample is reviewed, and the judge can open all links signed out. The [official judging rubric](https://www.cosmohacks.com/judging.html) makes impact the first tie-breaker. Prioritize a documented scheduling decision over additional screens.
