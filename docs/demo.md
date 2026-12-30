# Last Mile · Demo and rehearsal

## Judge walkthrough · 2 minutes 30 seconds

Use the [local production build](../README.md#run-the-demo). Reset the example, leave the clock in 12-hour mode and select **List → Needham Heights**. Keep the [journey review](../evidence/journey-review.md) and repository open in separate tabs. Start the recording with the first spoken line below. This is a script, not a completed recording.

### 0:00–0:20 · Show the missed departure

“College/University division. Imagine you’re presenting at a campus showcase. Awards end at 9:20. You need ten minutes to reach the platform at Ruggles. Your train to Needham Heights left two minutes ago. Could the organizer change the schedule so you can stay for awards?”

### 0:20–0:40 · Show the assumptions and select Compare agendas

“Last Mile checks a published Boston timetable for Wednesday, January 13, 2027. The deadline is 10:15 PM at the destination station. Nine of sixteen example destinations work. Each gets one vote. These are illustrative journeys, with no student attendance data.”

### 0:40–1:05 · Show both timelines and the gained stations

“The opening and keynote are fixed. Demos come next. That leaves two legal orders. Put ten minutes of awards at 8:40, then keep all thirty minutes of networking. Required activities end at 8:50. The same two-hour booking ends at 9:20. Four more destinations work, bringing us to thirteen. The trade-off is that early departures can miss networking.”

Point out Stoughton, Needham Heights, Braintree and West Roxbury. Providence, Attleboro and Forge Park/495 still miss the deadline.

### 1:05–1:25 · Select Stoughton and simulate +10

“Now let the program run ten minutes late. We reach the platform at 9:10. The Stoughton train left at 9:08. The proposed total falls to twelve. There’s also a room conflict if every activity keeps its full length.”

Return to **+0** before the transfer example.

### 1:25–2:00 · Select Braintree and change the transfer allowance

“The Orange Line arrives at Downtown Crossing around 9:12. The Red Line leaves at 9:20. That gives 480 seconds. The published platform minimum is 204 seconds, leaving 276. What if someone needs five extra minutes?”

Open **Journey settings**, set **Extra transfer min** to **5** and save.

“Now we need 504 seconds. That first connection falls short by 24 seconds. The app keeps searching. Another pair arrives at 9:56, still before our deadline.”

### 2:00–2:30 · Show the evidence, code and AI disclosure

“A Python importer prepares the MassDOT timetable. A browser worker ranks legal orders by coverage, then resilience to a ten-minute overrun, then the fewest swaps. Twenty schedule checks passed against the source records. This pilot covers one day and selected routes. Organizer testing is still pending. OpenAI Codex wrote much of the application and tests and assisted extensively with research, design, debugging, verification and documentation.”

Show the repository and the [review sheet](../evidence/journey-cases.csv). Show a hosted link only after it exists and works signed out. Adapt the disclosure to identify actual team contributions before recording.

## Dan’s five-minute teach-back

Use the app and explain each decision in your own words. These are rehearsal tasks for Dan. No personal rehearsal is claimed.

| Minute | Do and explain |
| --- | --- |
| 1 | Reset. Point to the date, ten-minute boarding assumption and 10:15 PM cutoff. Calculate 9:20 + 10 = 9:30 and explain the missed 9:28 train. Explain why a station count cannot establish attendance. |
| 2 | Compare agendas. Draw the two legal orders from the [fixture](../fixtures/showcase.ts). Add 10 + 25 + 45 + 10 + 30 = 120 minutes. Explain how moving awards protects required participation. Apply and undo. |
| 3 | Select Stoughton. Move the preview to 8:58 PM and then 8:59. Explain zero margin and a one-minute miss. Return to agenda. Simulate +10 and separate the lost train from the room conflict. Restore +0. |
| 4 | Select Braintree. Explain the [platform rows](../evidence/journey-review.md#source-row-checks) and compute 480 − 204 = 276 seconds. Try four extra minutes, leaving 36 seconds. Five minutes falls short by 24. Identify the later 9:30 Red departure and 9:56 arrival. |
| 5 | Follow [importer](../tools/gtfs/prepare.py) → [journey search](../src/domain/journeys.ts) → [agenda ranking](../src/domain/agenda.ts). Explain why waiting for a later train can help, why eight unrestricted blocks give 40,320 orders, and why all-required blocks cannot finish earlier by reordering. Describe what Codex authored, what you verified yourself and what remains untested. |

## Before publication or submission

- [ ] **Human review.** Independently trace the timetable cases, rehearse the demonstration, and check keyboard use with a screen reader and on a physical phone. Record limitations and corrections.
- [ ] **Real participants.** With permission and consent, use the [volunteer script](implementation-plan.md#5-acceptance-and-evidence) with five first-time testers, including two organizers and three commuters. Target four unassisted comparisons identifying a lost journey within two minutes. Ask for a past agenda and a concrete scheduling decision. Retain anonymized observations, make one evidence-based revision and retest. Report the actual sample even if it falls short.
- [ ] **Record.** Make a 2–3 minute video with the division spoken first. Include the actual team’s contributions, prior work and extensive AI assistance. Review the audio, readability, duration and absence of private information.
- [ ] **Host after authorization.** Publish the tested production build at an HTTPS origin root, including the worker, data and credit files. Make the video accessible to judges. No deployment or video upload has occurred here.
- [ ] **Check signed out.** In a fresh browser verify the public repository and history, app, evidence, source links and video without credentials. Reproduce 9 → 13 → 12. A local preview or authenticated Git push cannot establish public access.
- [ ] **Submit after authorization.** Recheck [Devpost](https://cosmohacks.devpost.com/), [rules](https://cosmohacks.devpost.com/rules) and [judging](https://www.cosmohacks.com/judging.html). Confirm registration, same-division team and current deadline. The supplied brief lists January 18, 2027 at 4 PM CST. Include problem, solution, tools, members, credits, AI disclosure, prior work and verified links. Submit only eligible workshop paperwork and retain the actual submission receipt.
