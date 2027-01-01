# Last Mile · Demo and rehearsal

## Prepare two local tabs

Follow the [build instructions](../README.md#run-the-planner). Open [the blank planner](http://127.0.0.1:4173/) in one tab and [the Wednesday showcase](http://127.0.0.1:4173/?demo) in another. The showcase is also available through **Open example**. Keep it on the original agenda with the 12-hour clock. This guide is a rehearsal script. No recording or hosted demo has been produced.

For the first tab, record the blank opening, then fill in this fictional event. You can cut the typing from the video. Stop just before **Plan event**.

| Field | Enter |
| --- | --- |
| Event, venue and date | Winter recital, Music hall, Saturday January 16, 2027 |
| Boarding and arrival | Ruggles, 10 minutes to board, arrive by 10:15 PM, 0 extra transfer minutes |
| Booking | Start at 8 PM. Add Doors for 10 minutes, required and fixed at 8 PM. Add Reception for 30 minutes, optional. Add Recital for 40 minutes, required. |
| Destinations | Stoughton, Needham Heights and Braintree only |

## Judge walkthrough · about 2½ minutes

### 0:00–0:25 · Start on the blank planner

“College/University division. Can you stay through the final performance and still catch your train? Last Mile lets organizers test an agenda before booking the evening. OpenAI Codex wrote much of the application, tests and documentation and helped extensively with research, design and verification.”

### 0:25–1:05 · Show the filled form and compare dates

“One campus recital, three destination stations. We allow ten minutes to reach Ruggles. On Saturday the recital ends at 9:20. None of these stations meets our 10:15 deadline.”

Select **Plan event → Compare agendas**. Point to **0/3 → 1/3**. Select **Needham Heights**.

“Moving the reception after the recital lets people leave at 8:50. Braintree now works. The next Needham Heights train arrives at 10:57. Stoughton has no service on the routes we checked.”

Use **Edit event & location**, change only the date to Wednesday January 13 and save. Show **0/3 → 3/3**, the 10:02 PM Needham arrival and **Copy run sheet**.

“Same venue, activities and audience. On Wednesday the revised order works for all three. I can copy the agenda without sharing the destination list.”

### 1:05–1:40 · Switch to the optional showcase

Select **Compare agendas**, point to both timelines and select **Stoughton**.

“Here’s a larger example. The opening and keynote are fixed. Move awards ahead of networking and nine reachable stations become thirteen. The room still closes at 9:20. People leaving after awards may miss networking.”

Select **+10**. “If we run ten minutes late, we reach the platform at 9:10. The Stoughton train left at 9:08. We drop to twelve, and keeping every activity at full length would exceed the booking.”

### 1:40–2:10 · Inspect the transfer

Restore **+0**. Pick **Braintree**. Open **Journey settings**, set **Extra transfer min** to **5** and save.

“At Downtown Crossing we have 480 seconds between trains. The published minimum is 204 seconds. Add five minutes and we need 504. We miss that connection by 24 seconds. The search finds another pair arriving at 9:56.”

### 2:10–2:30 · Show the evidence and limits

Show the [Wednesday review](../evidence/journey-cases.csv) and [Saturday comparisons](../evidence/saturday-checks.csv).

“A Python importer prepares frozen MassDOT schedules. A browser worker ranks valid agendas by reachable stations. We cover Ruggles, Back Bay and South Station on January 13 and 16, 2027. These simulations cannot predict live disruptions or measure attendance. Organizer and commuter trials are pending.”

Before recording, describe your own contributions and any prior work accurately. Physical phone and screen-reader checks are also pending.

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
