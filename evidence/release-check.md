# Last Mile · Local release check

**Ready for a local demonstration. Public release and submission are pending.** Codex reviewed the [P0 requirements](../docs/PRD.md#4-release-requirements) and [implementation gates](../docs/implementation-plan.md#5-acceptance-and-evidence) on December 30, 2026. Tested application revision [b9fa006](https://github.com/mohammed-danyal/Last-Mile/commit/b9fa00681cb33c1b8597c4b8db7ce3659c1f9a86). Pass applies to the stated local scope. Partial indicates evidence is missing for part of a gate.

## P0 traceability

| ID | Local result | Evidence and boundary |
| --- | --- | --- |
| R1 · Sample and reset | Pass | A fresh browser opens the dated Ruggles example without an account. [First load](../tests/browser/runSheet.spec.ts) and [reset](../tests/browser/decision.spec.ts) cover source credit, changed inputs and restoration. Public links still need signed-out checks. |
| R2 · Agenda editing | Pass | Final smoke saved two blocks and rejected a conflicting lock. The [browser benchmark](../tools/measure.mjs) edited eight. [Agenda tests](../tests/unit/agenda.test.ts) cover prerequisites, cycles, duration, duplicate IDs, required activities, locks and booking bounds. |
| R3 · Journey settings | Pass | [Destination and timing changes](../tests/browser/decision.spec.ts), final next-day deadline and Braintree buffer checks below. One processed service day. |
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

## Final production smoke

Rebuilt with `npm.cmd run build`. Playwright drove local Vite preview on loopback port 4173 in a fresh 1280 × 800 headless Chrome 159.0.8154.113 context. The walkthrough blocked third-party requests and checked source credit, offline readiness, the missed 9:28 PM Needham Heights train, 9/16 → 13/16, and Braintree with 0, 4, 5 and 0 extra minutes. The five-minute setting selected a 9:56 PM arrival. A ten-minute event overrun produced 8/16 → 12/16. Returning to zero, applying, checking the copy control, undoing and resetting all passed. No page exceptions, console errors, failed requests or alerts were observed in that run.

A separate unfiltered run moved awards, reduced the program to two blocks, rejected a 7:31 PM keynote lock and saved the 7:30 PM lock. The 1:30 AM +1 deadline, 30-minute walk allowance, 10-minute transfer buffer and reset worked. Chrome logged one HTTP 404 for its automatic `/favicon.ico` request. A repeat isolated that cosmetic issue. No application asset failed and no JavaScript exception occurred. The icon remains absent.

An in-memory check with transfer metadata removed and three selected destinations returned Stoughton Fits, Providence Misses deadline and Braintree Unknown. Coverage was 1/2 with one unknown. The frozen files were untouched.

The most recent full suite on this code passed 6 Python, 36 Vitest and 24 applicable Chrome checks. The two production-only cache checks skipped on dev and passed in preview. Phase 7d changes documentation only. See the [development log](../docs/development-log.md) for command history and limitations.
