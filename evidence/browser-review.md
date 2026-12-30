# Browser checks · December 30, 2026

Both [performance targets](../docs/PRD.md#7-evidence-and-launch-gates) passed in a local production build. These measurements and the interaction checks were carried out by Codex using Playwright. They provide engineering evidence for the Boston example. There was no human usability study.

## Timings

Windows 11, Intel Core i5-1035G1, 8 logical processors, 20 GiB RAM. Headless desktop Chrome 159.0.8154.113 at 1280 × 800. Vite served the built app over loopback. [All samples in milliseconds](browser-timings.json) · [Measurement script](../tools/measure.mjs)

| Interaction | Samples | Median ms | p95 ms | Max ms |
| --- | ---: | ---: | ---: | ---: |
| Fresh browser context to calculated comparison | 10 | 480.1 | 2,724.3 | 2,724.3 |
| Map preview | 60 | 28.7 | 30.0 | 30.3 |
| List preview | 60 | 28.8 | 29.9 | 30.6 |
| Eight-block save and search | 30 | 77.6 | 121.1 | 138.0 |
| Map preview · 4× CPU slowdown | 60 | 46.9 | 93.5 | 114.0 |
| List preview · 4× CPU slowdown | 60 | 28.4 | 80.9 | 139.4 |
| Eight-block save and search · 4× CPU slowdown | 30 | 183.2 | 284.7 | 303.7 |

The preview target is p95 below 100 ms after loading. The eight-block search target is below one second. All measured searches met it. Under simulated slowdown two map previews and two list previews exceeded 100 ms. The first cold navigation took 2.72 seconds. The other nine took 474–533 ms. Ten fresh contexts in one browser process offer only a small local sample. Network latency on a hosted site is unknown.

Run `npm.cmd run build` then `node tools/measure.mjs` with port 4173 free and stable Chrome installed. Each batch uses the real page and all 16 destinations. Chrome's CPU throttle applies to the page target. No equivalent slowdown of the separate worker or physical phone is assumed.

- Cold load measures navigation start to the initial 9/16 → 13/16 result, including the first timetable load. Fresh contexts start without an installed service worker.
- Preview measures the slider input event to the updated release label and preview heading. Each batch sends 60 consecutive one-minute right-arrow changes from the proposed finish. Map runs first. List runs repeat the same times and may reuse cached queries.
- Search measures form submission through a new agenda title, 40,320 valid orders and 16 map markers. The script unlocks both starts, removes the prerequisites and adds three five-minute optional activities. Every measured save changes the opening title and triggers the worker. Times include messaging and rendering.
- The page clock stops on the second animation frame after the matching DOM update. This allows a paint opportunity. It cannot measure physical display latency. The reported median and p95 use nearest ranks and retain all samples.

## Keyboard and layout

Initial checks found that canceling a dialog, saving settings, applying or undoing a proposal and returning from a preview left focus on the document body. Native dialogs now close while still mounted. Apply and undo return to the run-sheet heading. Leaving preview returns to the slider.

At 200% root text size the delay comparison produced a 465 px document at 320 px and a 468 px document at 375 px. The controls now stack with explicit labels when space is limited. The document fit both widths after the change. Smaller forms use a single column to give time fields more space.

The [browser regression checks](../tests/browser/access.spec.ts) exercise Tab, Shift+Tab, Enter, Escape and arrow keys with reduced motion requested. With the map hidden they inspect all 16 list entries, reach Braintree's transfer details and apply and undo the proposal. They check visible focus outlines at navigation targets and focus return after actions. Rapid key repeats cross the Stoughton boarding boundary in both directions. The [late worker reply test](../tests/browser/decision.spec.ts) also checks that a superseded edit cannot replace the current result.

The layout checks cover 320, 375 and 1024 CSS pixels at 100% and 200% root text size, including both dialogs. These are simulated widths in desktop Chrome. Text enlargement differs from full-page zoom. No physical phone, assistive technology, cross-browser or formal accessibility conformance testing was performed.
