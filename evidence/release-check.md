# Last Mile · Local release check

**Ready for a local demonstration. Public hosting and submission are pending.** The [walkthrough](../docs/demo.md) starts at the blank form and uses the optional Wednesday showcase in a second tab.

## D4 · Clean checkout on January 1, 2027

GitHub HEAD and main both resolved to [ff0abc3](https://github.com/mohammed-danyal/Last-Mile/commit/ff0abc3af3d1ebdb39112fe8abdb5582b94991c6). A separate clone from local Git objects matched that SHA and had a clean status before and after testing. A locked offline install and production build succeeded without the raw ZIP. **Five of five targeted Playwright workflows passed in 19.4 seconds** in desktop Chrome 159.0.8154.113 at 375 × 812. See the [development log](../docs/development-log.md) for commands.

| Browser path | Observed result |
| --- | --- |
| [Blank event and copy](../tests/browser/custom.spec.ts) | January 13, South Station, 8 minutes to board, 10 PM cutoff. Moving Gallery walk improved 1/2 to 2/2. The copied proposal preserved the 9:05 PM close and omitted destination choices. |
| [Change the date](../tests/browser/dates.spec.ts) | The same Ruggles recital gave 0/3 → 1/3 on Saturday January 16 and 0/3 → 3/3 on Wednesday January 13. Fixed start, selected destinations and undo survived the switch. |
| [Change station and timing](../tests/browser/location.spec.ts) | Back Bay gave 9/16 → 13/16. South Station gave 7/14 → 11/14, then 0/14 → 8/14 with a 9:38 PM cutoff. Export and reset passed. |
| [Showcase first load](../tests/browser/runSheet.spec.ts) and [delay simulation](../tests/browser/overrun.spec.ts) | `/?demo` opened Wednesday at Ruggles. Coverage was 9/16 → 13/16 on time and 8/16 → 12/16 at +10, with a separate room conflict. |

These are scheduled station counts for constructed examples. No live disruption forecasting, measured attendance or real user trials. The copy tests inspected selectable output with clipboard access disabled. D3b covered offline recovery and corrupt files separately. OpenAI Codex authored much of the code, tests and documentation and performed this automated verification. No independent human review, physical phone or screen-reader session is claimed.

## P0 traceability

The original review covered the [P0 requirements](../docs/PRD.md#4-release-requirements) and [implementation gates](../docs/implementation-plan.md#5-acceptance-and-evidence) at [b9fa006](https://github.com/mohammed-danyal/Last-Mile/commit/b9fa00681cb33c1b8597c4b8db7ce3659c1f9a86) on December 30, 2026. The [dynamic planner addendum](../docs/dynamic-planner.md) extends that scope. Performance figures below belong to the earlier revision.

| ID | Local result | Evidence and boundary |
| --- | --- | --- |
| R1 · Sample and reset | Pass | The default is blank. **Open example** loads the dated Ruggles showcase without an account. [First load](../tests/browser/runSheet.spec.ts) and [reset](../tests/browser/decision.spec.ts) cover source credit, changed inputs and restoration. Public links still need signed-out checks. |
| R2 · Agenda editing | Pass | Final smoke saved two blocks and rejected a conflicting lock. The [browser benchmark](../tools/measure.mjs) edited eight. [Agenda tests](../tests/unit/agenda.test.ts) cover prerequisites, cycles, duration, duplicate IDs, required activities, locks and booking bounds. |
| R3 · Journey settings | Pass | [Destination and timing changes](../tests/browser/decision.spec.ts), [two frozen service dates](../tests/browser/dates.spec.ts), next-day deadline and Braintree buffer checks. |
| R4 · Preview | Pass | [Rapid keyboard changes](../tests/browser/access.spec.ts) cross a departure boundary in both directions. Map, list and itinerary agree. Return restores the agenda release. |
| R5 · Journey inspection | Pass | [20-case review](journey-review.md) checks direct rides, transfer rules, approximate calls and two types of miss. [Synthetic cases](../tests/unit/journeys.test.ts) distinguish unknown metadata from no service. |
| R6 · Recommendation | Pass | [Order checks](../tests/unit/agenda.test.ts) verify two and six legal orders, locks, ties and all-required cases. [Apply and undo](../tests/browser/decision.spec.ts) preserve custom inputs. |
| R7 · Overruns | Pass | [Four delays](../tests/browser/overrun.spec.ts) show 9, 9, 8, 8 original and 13, 13, 12, 12 proposed out of 16. The room warning is separate from station losses. |
| R8 · Copy | Pass | [Export contract](../tests/unit/export.test.ts) and [browser checks](../tests/browser/decision.spec.ts) cover credit, warnings, privacy, stale drafts and a selectable fallback. Permission outcomes were simulated. The host clipboard was untouched. |
| R9 · Keyboard and local assets | Pass | [Map-hidden keyboard path](../tests/browser/access.spec.ts), [offline reload and recovery](../tests/browser/integrity.spec.ts) and the third-party-blocked smoke below. Screen-reader behavior remains unverified. |

## Exit gates

| Gate | Status | Record |
| --- | --- | --- |
| Setup, frozen source, build and credits | Pass | [Clean clone and locked install](../docs/development-log.md), [manifest](../public/data/manifest.json), [notice](../public/data/NOTICE.txt) and [rebuild checks](../tests/python/test_prepare.py). The archive stays local. |
| A–D · Coverage, boundaries, stress and transfer | Pass locally | [20 rows](journey-cases.csv), [45 source legs](source-legs.csv) and [overrun checks](../tests/browser/overrun.spec.ts). Zero unexplained false positives. Quincy Center had a documented equal-arrival tie. |
| E–G · Service, invariants and coverage | Pass locally | [Importer](../tests/python/test_prepare.py), [journeys](../tests/unit/journeys.test.ts), [orders](../tests/unit/agenda.test.ts) and mixed fixture below. Weighted entry and a second day are outside P0. |
| H · Browser reliability and speed | Pass locally | [Recorded measurements](browser-review.md). Map/list preview p95 of 30.0/29.9 ms and eight-block p95 of 121.1 ms. Simulated widths and CPU slowdown in desktop Chrome. |
| Manual review and device confidence | Partial | Codex checked the timetable and arithmetic against raw records. No separate human reviewer, physical phone, other browser or screen-reader session is recorded. |
| User decision and impact | Pending | No first-time testers, organizer commitments, past event agenda or commuter interviews recorded. No attendance claims. |
| Judge recording and publication | Pending | [Demo script and handoff](../docs/demo.md) prepared. Recording, public hosting, signed-out review, registration checks, eligible forms and submission remain open. |

## Earlier production smoke · Phase 7d

Rebuilt with `npm.cmd run build`. Playwright drove local Vite preview on loopback port 4173 in a fresh 1280 × 800 headless Chrome 159.0.8154.113 context. The walkthrough blocked third-party requests and checked source credit, offline readiness, the missed 9:28 PM Needham Heights train, 9/16 → 13/16, and Braintree with 0, 4, 5 and 0 extra minutes. The five-minute setting selected a 9:56 PM arrival. A ten-minute event overrun produced 8/16 → 12/16. Returning to zero, applying, checking the copy control, undoing and resetting all passed. No page exceptions, console errors, failed requests or alerts were observed in that run.

A separate unfiltered run moved awards, reduced the program to two blocks, rejected a 7:31 PM keynote lock and saved the 7:30 PM lock. The 1:30 AM +1 deadline, 30-minute walk allowance, 10-minute transfer buffer and reset worked. Chrome logged one HTTP 404 for its automatic `/favicon.ico` request. A repeat isolated that cosmetic issue. No application asset failed and no JavaScript exception occurred. The icon remains absent.

An in-memory check with transfer metadata removed and three selected destinations returned Stoughton Fits, Providence Misses deadline and Braintree Unknown. Coverage was 1/2 with one unknown. The frozen files were untouched.

The 7d suite passed 6 Python, 36 Vitest and 24 applicable Chrome checks. The subsequent D3b suite passed 7 Python, 43 Vitest and 39 applicable Chrome checks, with three production-only checks skipped on dev and passed in preview. See the [development log](../docs/development-log.md) for command history and limitations.
