# Boston journey verification

**20 of 20 cases passed.** The [case sheet](journey-cases.csv) covers 16 station pairs and four single-release boundaries. Across those 36 observations the app reported 22 Fits, 2 Tight, 7 Misses deadline, 5 No eligible departure and 0 Unknown. The independent raw schedule check found zero false positives and zero false negatives. One difference in trip IDs was a valid tie.

**Reviewer and scope.** Codex-assisted automated comparison and source-row review, December 30, 2026, against application commit `0e59e0a`. No independent human sign-off, rider validation or live transit observation. Schedule data provided by MassDOT · MBTA Winter 2027 D · [Data notice](../public/data/NOTICE.txt). The results describe selected station arrivals for one illustrative event.

## Reading the evidence

- **Expected** comes from the original [station study](../research/pilot-comparison.csv) and [release boundary checks](../docs/implementation-plan.md#5-acceptance-and-evidence). A miss means no qualifying arrival by 22:15. A is release at 21:20 and B at 20:50 for cases 1–16. Boundary cases 17–20 each have a single release in A.
- **Observed** comes from the TypeScript [journey engine](../src/domain/journeys.ts) operating on the shipped rides. The [independent Python checker](../tools/gtfs/verify_journeys.py) reads the frozen ZIP without importing the preparation or routing logic. It enumerates eligible direct trips and every legal transfer pair. It compares the resulting states, selected legs, exact seconds, boarding margins, transfer slack and approximation flags. It checks missed departures against the latest earlier qualifying option.
- **Source rows** in the case sheet are boarding–alighting pairs in `stop_times.txt`, with the header counted as record 1. The [45-leg ledger](source-legs.csv) gives corresponding route, trip, calendar and platform records. It includes missed options, both sides of the tie, the revised +10 test and extra transfer checks. A plus sign joins trip IDs. The ≈ symbol marks a selected itinerary with a stop time coded as approximate. The ledger gives the timepoint flags for all legs, including missed ones.

## Reference calculation

Wednesday, January 13, 2027 falls within the feed range December 21, 2026 to April 3, 2027. All times are America/New_York. There were no calendar overrides that Wednesday. The checker found 20 active service IDs, 16,681 active trips and 1,083 trips across Orange, Red, CR-Franklin, CR-Needham and CR-Providence. Calendar records 83, 99 and 101 supply the commuter rail, Orange and Red services in the ledger.

Only regular pickup and drop-off at child platforms in increasing stop sequence count. Departures are restricted to 17:00–25:30 on the selected service day. Each station counts once. Ready time includes ten minutes from release. A departure exactly at ready time counts, as does arrival exactly at the cutoff. Tight means a further five minutes removes all qualifying options.

| Agenda | Release | Ready | Scheduled arrivals by 22:15 |
| --- | --- | --- | ---: |
| Original | 21:20 | 21:30 | 9/16 |
| Proposed | 20:50 | 21:00 | 13/16 |
| Proposed +10, additional check | 21:00 | 21:10 | 12/16 |

The proposal gains Stoughton, Needham Heights, West Roxbury and Braintree. At +10 it loses Stoughton. Neither agenda reaches Providence, Attleboro or Forge Park/495 by the cutoff. Their earliest remaining arrivals are 22:56, 22:30 and 23:17 respectively. A missing departure applies only to the modeled routes and window.

## Source-row checks

| Cases | Evidence and interpretation |
| --- | --- |
| 1, 17–18 · Stoughton | Train 6329 leaves NEC-2265-01 at 21:08 and reaches SB-0189-S at 21:39 (records 3230067 and 3230073). Release at 20:58 gives zero boarding margin. At 20:59 it is missed by one minute. |
| 2, 16, 19–20 · Needham | Train 6429 leaves NEC-2265-01 at 21:28 and reaches West Roxbury at 21:43, then Needham Heights at 22:02 (3229940, 3229945 and 3229949). Release at 21:18 works exactly. At 21:19 that train has gone. |
| 3 · Braintree | Orange 79951507 reaches 70021 at 21:12. Red 80151916 leaves 70077 at 21:20. Transfer record 1085 requires 204 s, leaving 480 − 204 = 276 s. Adding four minutes leaves 36 s. Five invalidates that pair. Trips 79951508 and 80151917 still work, arriving at 21:56 with 216 s spare. The baseline arrives at 22:17, two minutes late. |
| 6, 14 · Harvard and Central | Transfer record 1086 requires 145 s from 70021 to 70078. The proposed transfer from 21:12 to 21:19 leaves 275 s. The original transfer from 21:39 to 21:43 leaves 95 s. Both rules are type 2 without trip-specific exceptions. |
| 13 · Quincy Center tie | The study chose Orange 79951512 at 21:32. The app chose 79951513 at 21:38. Both connect to Red 80151919 at 21:51, arriving at 22:10. The later Orange trip gives eight minutes to board instead of two at Ruggles. Its 21:45 transfer arrival leaves 360 − 204 = 156 s. This matches the specified boarding-margin tie-break. No benchmark or algorithm change was required. |

## Reproduce

Use Python 3.12 and Node 24 at the repository root with the [pinned source archive](../research/city-selection.md) at `research/snapshots/mbta-winter-2027-d.zip`. The checker verifies the ZIP checksum before reading records. The raw ZIP is excluded from Git. A regular checkout can still run the application and its unit tests.

```sh
python -B -X utf8 tools/gtfs/verify_journeys.py
```

This regenerates both CSV files only after the checks pass. It uses the published timetable for the selected service day. It cannot establish actual arrival times, accessible transfer paths, attendance or the availability of routes outside the pilot.
