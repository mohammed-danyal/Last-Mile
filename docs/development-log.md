# Last Mile development log

## Phase 1 · Foundation and baseline · December 30, 2026

**Scope.** Dan selected Last Mile and approved the PRD and implementation plan. The checkout started on master without commits. The project documents and research were already present. This milestone preserves them, keeps the two local raw feeds out of Git, and leaves the separate hackathon playbook alone.

**Engineering explanation for Dan.** The sample is a single ordered list with one start time and five durations. Adding each duration gives the next activity's start, so changing how the clock is displayed cannot change the schedule. The example ends with awards, making the required finish and venue close coincide. The React screen renders those rows. Vite produces static assets and TypeScript checks the fixture against the view's expected shape. The lockfile pins the installed dependency tree. No transit data or research result is embedded as a computed outcome.

### Exit checks

Windows PowerShell, Node 24.14.1, npm 11.11.0, Git 2.53.0.windows.3, installed Chrome 159.0.8154.113. Commands ran from the project root.

| Gate | Command | Observed result |
|---|---|---|
| Preserve research | `Get-FileHash 'research\snapshots\*.zip'` and `git ls-files --others --ignored --exclude-standard -- research/snapshots` | Both SHA-256 values match the [research register](../research/city-selection.md). Both archives are ignored. |
| Reproducible dependencies | `npm.cmd ci --no-audit --no-fund` then `npm.cmd ls --depth=0` | Exit 0. Installed 58 packages. All 10 direct dependencies resolved, including React 19.3.1, TypeScript 6.0.3 and Vite 8.4.6. |
| Sample run sheet | `npm.cmd test` within `npm.cmd run check` | Vitest passed 5/5 in one file. The fixture matches the five activity intervals, 120-minute booking and optional networking block. A second fixture crosses noon. |
| Production output | `npm.cmd run build` within the same check | TypeScript passed with no diagnostics. Vite transformed 18 modules. Output sizes were 462 bytes HTML, 2,082 CSS and 221,394 JS. |
| User entry points and credit | `npm.cmd run test:browser` within the same check | Playwright passed 2/2 in 11.2 s. It started `npm run dev` on 127.0.0.1:5173 at 1280×800 and `npm run preview` on 127.0.0.1:4173 at 375×812. Both tests visited / in headless Chrome, checked the date, rows, end times, keyboard clock toggle, source disclosure, width and reload. No page errors or external HTTP requests were observed. |
| Final combined run | `npm.cmd run check` followed by a listener check on ports 5173 and 4173 | Exit 0. Both servers released their ports without manual intervention. Node emitted a nonfatal NO_COLOR / FORCE_COLOR console warning. |

### Setup and recovery history

The initial dependency commands were

```powershell
npm.cmd install --save-exact --no-audit --no-fund --fetch-retries=1 react@19 react-dom@19
npm.cmd install --save-dev --save-exact --no-audit --no-fund --fetch-retries=1 vite@8 @vitejs/plugin-react@6 typescript@6 @types/react@19 @types/react-dom@19 vitest@4 @playwright/test@1 @types/node@24
```

Registry resolution initially failed with ENOTFOUND inside the sandbox. The approved network retry succeeded. Use npm ci going forward. The first sandboxed combined check passed both browser assertions but stalled on server teardown. A concurrent retry failed on the occupied Vite lock. After verifying the two original project processes and ports, Codex stopped just those servers. The first run exited 0. The final independent run outside the sandbox passed and released both ports automatically.

### AI assistance and boundaries

Codex assisted with earlier ideation, research, benchmark analysis and planning. In Phase 1 Codex wrote the setup, fixture, time display helpers, interface, automated tests and documentation, ran the checks and diagnosed the setup issues. Dan's review of the implementation is pending. No user interviews or organizer approvals are claimed.

The screen is a read-only schedule preview. The clock formatter handles same-day event display only. No importer, journey or transfer computation, automatic reordering, coverage result or live data integration has been implemented or verified. Browser checks used installed desktop Chrome with two viewport widths. Physical mobile devices, other browsers, screen readers, hosted deployment and the full product acceptance suite were outside this gate. No dependency vulnerability audit was run. No publication, push or submission occurred.
