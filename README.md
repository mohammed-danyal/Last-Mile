# Last Mile

**Can commuters stay for awards and still catch their train?** Last Mile helps a campus organizer reorder an event around scheduled departures from Ruggles, Back Bay or South Station in Boston. It preserves the room booking, activity lengths, fixed starts and prerequisites.

Start with a blank event or open the optional Wednesday showcase. In the showcase, moving awards ahead of optional networking ends the required program at **8:50 PM**. The room still closes at **9:20 PM**. Someone leaving after awards may miss networking.

## Run the planner

Use Git, Node.js 24 and npm 11. Tested on Windows with Node 24.14.1 and npm 11.11.0. In PowerShell, use `npm.cmd` as shown. On macOS or Linux, use `npm`.

```powershell
git clone --single-branch --branch main https://github.com/mohammed-danyal/Last-Mile.git
cd Last-Mile
npm.cmd ci --no-audit --no-fund
npm.cmd run build
npm.cmd run preview
```

Open [the local production preview](http://127.0.0.1:4173/). No account, API key, Python installation or raw feed download is needed. Stop the server with Ctrl+C.

## Plan your event

The planner opens blank. Choose **Wednesday, January 13** or **Saturday, January 16, 2027** in Boston. These are the only two verified service dates. Enter a public event name and venue, then choose where people board. The venue is a label. Include the walk to the platform in **Minutes to board**.

1. Enter a booking start. Add 2–8 activities in order, with names and durations. Mark at least one required. Use **Fixed start** or **Must follow** for constraints. The durations set the booking end.
2. Enter your travel allowances and arrival deadline. Select the destination stations that matter to your audience.
3. Choose **Plan event**, then **Compare agendas**. Inspect the train times before you **Copy run sheet**. Use **Edit agenda**, **Edit event & location** or **Journey settings** to revise the plan.

Use **Edit event & location** to compare the same booking on the other date. Changing the date preserves the activities, constraints, destinations and travel settings. A covered destination can have no eligible departure, as happens with Stoughton on Saturday. Switching the boarding station can change the supported destinations. See the [station and date guide](docs/dynamic-planner.md).

## Reproduce the decision

1. Choose **Open example** or [open the local showcase](http://127.0.0.1:4173/?demo). **Wednesday project showcase** uses 10 minutes to board, a 10:15 PM destination deadline and zero extra transfer time.
2. Select **Compare agendas**. The proposal moves awards to 8:40 PM and networking to 8:50 PM. Stoughton, Needham Heights, West Roxbury and Braintree gain qualifying trips. Providence, Attleboro and Forge Park/495 still miss the deadline.
3. Choose **+10** under **What if we run late?** The proposed group reaches Ruggles at 9:10 PM, two minutes after the 9:08 PM Stoughton train. Keeping all activities at full length would also exceed the booking by ten minutes.
4. Return to **+0**. Select Braintree on the map or list to inspect the transfer. Try **Apply proposed agenda**, **Undo applied agenda** or **Reset example**.

| Delay to required finish | Original | Proposed |
| --- | ---: | ---: |
| On time | 9/16 | 13/16 |
| +5 min | 9/16 | 13/16 |
| +10 min | 8/16 | 12/16 |
| +15 min | 8/16 | 12/16 |

Each selected destination counts once. Unknowns are excluded. These are scheduled station arrivals for an illustrative event. No attendance change or organizer adoption has been measured.

## How it works

The [journey search](src/domain/journeys.ts) checks eligible platform departures and transfer minimums to the second. The [agenda optimizer](src/domain/agenda.ts) evaluates legal orders of 2–8 blocks in a browser worker. It favors on-time coverage, then coverage at +10 minutes, then fewer reversed activity pairs. The [independent comparison](research/pilot-comparison.csv) supplies test expectations only.

**Scope.** Both frozen timetables use Boston local time. Events run between 5 PM and 11 PM. Arrival deadlines range from 6 PM to 1:30 AM the next day. Only the selected service day's trips count, including its after-midnight trips marked +1. Ruggles and Back Bay include direct Orange Line and selected Needham, Franklin and Providence/Stoughton rail trips, plus one Orange-to-Red transfer at Downtown Crossing. South Station uses direct Red Line and selected commuter rail trips only. Times may be approximate. Other connections, final walks, accessibility and live disruptions are outside the model. [Check your trip with MBTA](https://www.mbta.com/trip-planner).

**Offline and privacy.** Load the production build online first using localhost, loopback or HTTPS. Wait for “Available offline” under **Timetable sources and limitations**. Both dates are cached together. Offline reload requires service worker support and retained browser storage. If a file fails verification, reconnect and choose **Retry schedule**. Edits stay in memory. Copy before reloading or choosing **New event**. Reload returns to the blank form at `/` or the original Wednesday example at `/?demo`. Copy includes the event, venue, boarding station, activities, times and assumptions, so use public names. Destination selections and counts stay out of the export.

## Verify and develop

- Run `npm.cmd run check` with stable Google Chrome installed and ports 5173 and 4173 free. This runs Vitest, type checks, builds and tests the app in Playwright. It starts both local servers. The offline checks run only against production.
- For development, run `npm.cmd run dev` and open [the development server](http://127.0.0.1:5173/). The offline cache is production-only.
- Optional with Python 3.12, run `python -B -m unittest discover -s tests/python -v`. The full rebuild test skips without the original pinned ZIP. The [source register](research/city-selection.md) documents the snapshot and checksums.

Browser checks use desktop Chrome at 1280 px and 375 px widths. Physical phones, other browsers, screen readers and real user trials remain unverified. This guide describes a local build.

## Credits and project record

Schedule data provided by MassDOT · MBTA Winter 2027 D · Independent planning estimate. The [Python importer](tools/gtfs/prepare.py) produced the [Wednesday](public/data/manifest.json) and [Saturday](public/data/2027-01-16/manifest.json) subsets. See the [data notice](public/data/NOTICE.txt) and [developer agreement](https://www.mass.gov/doc/developers-license-agreement-11132009/download).

Built with React, TypeScript and Vite. OpenAI Codex authored much of the application, test suite and documentation, and assisted extensively with ideation, transit research, planning, debugging and verification. The app calculates results locally using timetable data and explicit rules.

## Review the evidence

- [Clean-checkout results and acceptance matrix](evidence/release-check.md) and [judge walkthrough](docs/demo.md) include a recital you can reproduce on both dates, the optional showcase and the remaining human and publication checks.
- [20-case timetable review](evidence/journey-review.md) links the source rows and independent verification command. Rebuilding that evidence requires the pinned ZIP.
- [Performance and keyboard checks](evidence/browser-review.md) include raw timings and the test environment. After building, stop preview and run `node tools/measure.mjs` with port 4173 free and stable Chrome installed.

[Product requirements](docs/PRD.md) · [Implementation plan](docs/implementation-plan.md) · [Development log](docs/development-log.md)
