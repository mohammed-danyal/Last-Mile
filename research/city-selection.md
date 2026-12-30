# Last Mile | Pilot city decision

30 December 2026 · Research for Cosmo Hacks College+ · [Product requirements](../docs/PRD.md) · [Delivery plan](../docs/implementation-plan.md)

## Decision

**Choose Boston, Massachusetts. Model an evening program on Northeastern University's Boston campus using Ruggles as the departure hub.** The first release covers selected rail corridors. This is an independent planning exercise. No university partnership, student survey or actual event is implied.

The deciding evidence is a pair of train departures twenty minutes apart, plus a documented subway interchange in the same data file. A club can preserve two trips by changing the agenda while keeping the venue reservation intact. A judge can verify that claim against the underlying schedule. [Northeastern identifies Ruggles as a campus access point](https://cssh.northeastern.edu/policyschool/directions-to-campus/).

## How we chose

We compared three realistic US campus pilots with directly downloadable static General Transit Feed Specification (GTFS) schedules. We prioritized a valid service calendar, reproducible data access, meaningful evening choices, transfer detail, and the effort needed to test one campus. This is a shortlist, not a worldwide ranking. Proximity to the team was unknown. The choice would deserve a second look if the team has committed organizers and verifiable local timetables elsewhere.

| Pilot and source | What the download contained | Judgment |
|---|---|---|
| **Boston · Ruggles** | [MBTA feed](https://cdn.mbta.com/MBTA_GTFS.zip) with bus, rapid transit, light rail, commuter rail and ferry route records. 9,760 transfer rows, including platform-specific minimum times. [Archive index](https://cdn.mbta.com/archive/archived_feeds.txt) available. | **First choice.** Direct late-evening trains, frequent alternatives and a timed interchange can all be checked with one feed. The full file is big enough to justify a preprocessing step. |
| **Portland · Portland State** | [TriMet feed](https://developer.trimet.org/GTFS.shtml) with 3,457 transfer rows and multiple [campus-area MAX stops](https://www.pdx.edu/web-training/blog/getting-campus-transportation-and-psu). Longest published coverage among the downloads. | **Strong alternative.** Good for a citywide transit study. The four PSU stops sampled cover two route IDs in the evening. A broader demo would need a reviewed set of nearby stops and walk connections. Confirm the terms for distributing derived static data before release. |
| **Palo Alto · Stanford** | [Caltrain developer feed](https://www.caltrain.com/developer-resources) with two timed-transfer rows. [Stanford's campus shuttle](https://transportation.stanford.edu/getting-stanford/marguerite) is separate. | **Smallest backup.** The Gilroy example works, but its critical link is before 6 PM. A realistic campus-to-city journey needs a separate shuttle model or a stated access allowance. |

The counts below are first-hand measurements of the three ZIPs retrieved on Dec 30. Values refer to feed records, not people, frequencies or distinct physical stations.

| Feed | ZIP bytes | Declared service window | Route rows | Stop rows | Stop-time rows | Active trips on Wed Jan 13, 2027 |
|---|---:|---|---:|---:|---:|---:|
| MBTA | 25,129,746 | Dec 21, 2026 – Apr 3, 2027 | 398 | 10,320 | 3,251,303 | 16,681 |
| TriMet | 42,924,826 | Dec 13, 2026 – Jun 5, 2027 | 81 | 6,007 | 3,313,326 | 6,157 |
| Caltrain | 173,654 | Nov 13, 2026 – Jan 31, 2027 | 5 | 106 | 5,414 | 112 |

### Campus sample

For each agency we expanded Wednesday service, applied additions and removals in calendar_dates.txt, joined trips to stop times, filtered scheduled departure times from 19:00 inclusive to 23:00 exclusive in local time, kept regular pickup codes 0 or blank, then deduplicated trip IDs. Multiple boardings at one complex can belong to the same trip. Counts include both directions. We did not infer available seats or require a particular destination for this inventory.

| Stop selection | Qualifying stop-time rows | Distinct scheduled trips | Route IDs |
|---|---:|---:|---:|
| Ruggles, children of place-rugg | 273 | 254 | 17 |
| PSU MAX, 7606, 7618, 7774, 10293 | 74 | 45 | 2 |
| Palo Alto, 70171 and 70172 | 18 | 18 | 2 |

The station selections cover different modes. The Boston inventory includes bus trips that are outside the release. The table describes available inputs and does not measure the quality of the three cities' transit systems.

## Verified Boston example

Use **Wednesday, January 13, 2027**, Boston local time. The MBTA snapshot has 20 active service IDs on this day. A hypothetical campus meeting runs from 19:20 to 21:20. Assume ten minutes from release to being ready to board at Ruggles, including exiting and walking. Assume a destination-station cutoff of 22:15. Both assumptions are editable planning inputs, not measured student behavior.

| Scheduled trip | Ruggles departure | Arrival | Latest release with 10 min access | If required program ends at 20:50 |
|---|---|---|---|---|
| 6329 to Stoughton | 21:08 | 21:39 | 20:58 | 8 min to spare |
| 6429 to Needham Heights | 21:28 | 22:02 | 21:18 | 28 min to spare |

At a 21:20 release, the rider is ready at 21:30 and misses these trips by 22 and 2 minutes respectively. Moving a 30-minute optional mixer after the awards preserves both. A ten-minute overrun loses the Stoughton connection. Later services to these destinations exist elsewhere on the network. Do not claim these are the last trains in Boston or that a student is stranded.

**Transfer test.** Orange trip 79951507 leaves Ruggles 21:04 and reaches Downtown Crossing at 21:12. Platform 70021 to 70077 has transfer type 2 with minimum 204 seconds. The earliest valid boarding is 21:15:24. Red trip 80151916 departs 21:20 and reaches Braintree 21:47. That leaves 276 seconds beyond the required minimum. These subway calls have timepoint 0, so show them as approximate. These rows prove a feasible itinerary, not an on-time guarantee or a unique optimum. See [audit cases](schedule-evidence.csv).

### The case study across 16 stations

I queried the January 13 schedule for 16 handpicked destinations, weighting each station equally. Across the selected five route IDs, 1,083 trips were active for the day. The comparison used direct departures from Ruggles and Orange-to-Red transfers at Downtown Crossing, in stop sequence order with regular boarding and alighting, no extra transfer buffer, and a 22:15 arrival cutoff. For each destination I retained the earliest qualifying scheduled arrival. Use 204 seconds for the transfer from 70021 to 70077 and 145 seconds from 70021 to 70078. See [station results with trip IDs](pilot-comparison.csv). A plus sign joins two legs and “miss” denotes no qualifying journey in this bounded search.

| Program release | Ready at Ruggles | Destinations meeting cutoff | Scenario |
|---|---|---:|---|
| 21:20 | 21:30 | 9 of 16 | Original |
| 20:50 | 21:00 | 13 of 16 | Awards before networking |
| 20:55 | 21:05 | 13 of 16 | Revised, five minutes late |
| 21:00 | 21:10 | 12 of 16 | Revised, ten minutes late |
| 21:05 | 21:15 | 12 of 16 | Revised, fifteen minutes late |

The four gains are Stoughton, Needham Heights, West Roxbury and Braintree. Providence, Attleboro and Forge Park/495 remain outside the cutoff. The sample deliberately mixes near and far destinations. It is neither representative of Boston nor a proxy for a percentage of students. Verify the results independently before presenting them as product output.

**Backup test.** In the [weekday Caltrain table](https://www.caltrain.com/media/36422), trip 522 leaves Palo Alto at 17:59, reaches San Jose Diridon at 18:20 and connects to 822 at 18:23, reaching Gilroy at 19:11. Trip 148 leaves at 17:44 and arrives at 18:13 for more transfer time. The feed labels January 27 as the King holiday, while the [federal calendar](https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/) places it on January 18. Verify exceptions with the agency before using either date. Neither date is the test Wednesday.

## Reproducibility and reuse

The ZIPs change in place. The two compact local research references under snapshots/ are excluded from Git. Portland was inspected in temporary storage. Use the exact MBTA copy for the demo. For a clean checkout, support a supplied archive path, document how to find the [official historical feed](https://github.com/mbta/gtfs-documentation/blob/master/reference/gtfs-archive.md), and provide runnable small fixtures. Archived copies may have revised dates or corrections. Compare the version, checksum and golden trips before switching.

| Feed | Version | SHA-256 of download |
|---|---|---|
| [Boston](https://cdn.mbta.com/MBTA_GTFS.zip) | Winter 2027, 2026-12-28T20:58:54+00:00, version D | `a21264e080294e9515cc8ef5a1953a3534eec7c5cae65d8843ea6f27c379efde` |
| [Portland](https://developer.trimet.org/schedule/gtfs.zip) | 20261213-20261223-0900 | `f3f1969f57cd3e2afc3a8c869e7bf2df5250a1097960f5fc43371a82c06f0b44` |
| [Palo Alto](https://data.trilliumtransit.com/gtfs/caltrain-ca-us/caltrain-ca-us.zip) | UTC 13-Nov-2026 14:55 | `a045808f6fecfd7d8679ee73d03e8c98670145c7fa7eae84fc86d94f65c87eda` |

For release, review the [MBTA developer agreement linked by the agency](https://github.com/mbta/gtfs-documentation/blob/master/developers-license-agreement.pdf) alongside the [MassDOT terms](https://www.mass.gov/doc/developers-license-agreement-11132009/download). Credit MassDOT as data provider, identify the MBTA timetable version, label calculations as independent estimates, avoid agency branding and promises of accuracy. Keep the data license separate from the code license. Review any basemap license separately. The prototype can render the station geometry without third-party tiles. [TriMet terms](https://developer.trimet.org/terms_of_use.shtml) and [Caltrain terms](https://www.caltrain.com/developer-resources) differ.

## What remains unverified

Feed inspection establishes scheduled connections only. We have no observed walking times, operational reliability, student addresses, student demand, organizer endorsement or evidence of improved attendance. The two recovered journeys are schedule examples. Validation should establish whether a club would actually change its program.
