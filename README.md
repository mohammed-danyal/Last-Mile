# Last Mile

Last Mile examines how campus event schedules affect commuters. This **Phase 1** build displays the original Wednesday project showcase at Ruggles in Boston. It shows the five activities, the required finish and the room closing time. Switch between 12- and 24-hour times or expand the source note.

This is a **read-only sample agenda**. It contains no transit importer, route search, schedule comparison, or student data. The research results in this checkout are independent of the running app.

## Run locally

Use Node.js 24 with npm 11 (verified with 24.14.1 and 11.11.0). For Chrome tests, install stable Google Chrome. The app itself only requires a browser. The following commands use Windows PowerShell. On other systems substitute `npm` for `npm.cmd`.

```powershell
npm.cmd ci --no-audit --no-fund
npm.cmd run dev
```

Open [the run sheet](http://127.0.0.1:5173/). You should see January 13, 2027 and a 7:20 PM start. Press Tab and Enter to switch clocks. Both end times should read 21:20. Press Ctrl+C in the terminal to stop the server.

## Verify

Run `npm.cmd run check` with ports 5173 and 4173 free. It runs the following commands in sequence.

| Command | Purpose |
|---|---|
| `npm.cmd test` | Run the fixture and clock-format tests in Vitest. |
| `npm.cmd run build` | Type-check the project and create a static production bundle in dist/. |
| `npm.cmd run test:browser` | After building, run Playwright in headless local Chrome against both the dev server and production preview. The test runner manages both servers. |

To inspect the production output yourself after the build, run `npm.cmd run preview` and visit [the preview](http://127.0.0.1:4173/). No API keys, downloads of transit data or Python installation are needed for Phase 1.

## Project guide

- [Sample fixture](fixtures/showcase.ts) holds the approved event order. [Display helpers](src/domain/runSheet.ts) derive the row times from durations. [React view](src/ui/RunSheetView.tsx) renders them.
- [Product requirements](docs/PRD.md) and [implementation plan](docs/implementation-plan.md) describe the intended full pilot. [Development log](docs/development-log.md) records delivered scope, tests and AI assistance.
- [Boston research](research/city-selection.md) records the timetable sources, local archive checksums and study assumptions. Raw ZIPs are ignored by Git.

Schedule data for the research was provided by MassDOT, using the [MBTA Winter 2027 D feed](https://github.com/mbta/gtfs-documentation). The [developer agreement](https://github.com/mbta/gtfs-documentation/blob/master/developers-license-agreement.pdf) governs the feed. Last Mile is an independent student project. The event is hypothetical.
