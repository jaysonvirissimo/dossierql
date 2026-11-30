# Fun check

This prompt asks whether a first-time player wants to keep playing, and where
that wish drops. The [novice walkthrough](novice-walkthrough.md) asks what a
case taught. This addition asks the same player, in the same run, which
moments felt like a chase and which felt like paperwork.

Run it as an addition to the novice walkthrough. Paste the walkthrough prompt
with its bracketed values filled in. Then paste everything below the line
after it. When the run includes _Three Couriers_, paste the Three Couriers
half of the [decision check](decision-check.md) as well, before this one.

Run the first campaign in two runs. Give each run a fresh agent and a fresh
browser profile, so that one run's notes cannot reach the other.

| Run | [MISSION TITLES IN ORDER]                                                                                           | Seed      | [EXPECTED CLEARANCE] | [PRIOR PLAY]                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------- | --------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| A   | _The Vanishing Azulejos_, _The Borrowed Chronometer_, _The Guest Register_, _The Quiet Consignee_, _Three Couriers_ | none      | 1                    | None.                                                                                              |
| B   | _Bound Ledgers_, _The Paymaster_, _Lantern Export_, _The Forwarding Address_, _The Registrar's Return_              | see below | 3                    | You have played the first five cases of the campaign, and you remember what their debriefs taught. |

Seed run B with a completion of each of the five cases of run A, not with
one assessment. One passed assessment reaches clearance 3, but it leaves
_Three Couriers_ unplayed, and the game then treats _Bound Ledgers_ as a
placement. Use the README snippet with one `completed` event for each of
`vanishing-azulejos`, `borrowed-chronometer`, `guest-register`,
`quiet-consignee` and `three-couriers`.

Save the reports as `reports/fun-check-campaign-1-<run>-<date>.md`.

## Who plays

- **First choice:** give the page to the `dossierql-tester` agent, which
  can only operate a browser.
- **If the safeguards stop it,** a Codex session can play instead. They
  stopped it twice on run A.
  - Start Codex in a new, empty directory outside this repository, and
    give it a browser tool and nothing else.
  - Codex has no page id. Change the prompt's first paragraph so that it
    opens the URL in a fresh browser profile.
  - Add a last section asking it to:
    - write the report to `report.md`;
    - say how it operated the page, stage by stage.

    The [run A rerun](reports/fun-check-campaign-1-a-rerun-2026-11-30.md)
    used this version.

  - Record the model in the report.
- **Codex's in-app browser keeps the save for each address.** A replay at
  the same address finds the earlier run's progress, and preflight fails.
  Serve the same build on a new port, so that the save starts empty:
  `npx vite preview --port <new port> --strictPort`.

---

## Whether you want to keep playing

This person is playing for fun as well as to learn. They would close the tab
if the game stopped being worth their evening. Record how they feel as they
go, not afterward.

**At the end of each stage**, before you read the next stage, stop and write
down, in this person's words:

- how much they want to keep going, from 1 (would close the tab) to 5 (cannot
  wait to see the next stage), and why;
- each action they took whose outcome they already knew before taking it,
  such as a form they filled in or a query they sent only to confirm
  something they had already seen; and why they took it anyway;
- anything that surprised them;
- whether the hours left changed anything they did, and whether they weighed
  the hours against another thing they could have done; give the hours left;
- which GraphQL step in the stage, if any, mattered to the story, and which
  felt like a chore.

Do not go back and change an answer later.

**At each debrief**, write down what this person remembers about the case
without looking back at it, and whether they would open the next case right
away, later, or never, and why.

## Add to your report

Number these sections after the walkthrough's sections, and after the
decision check's sections when the run includes them.

- **Engagement table**: one row per stage, with the case, the stage, the
  score from 1 to 5, the hours left, the number of actions whose outcome was
  already known, and the surprise, if any.
- **Your notes at each stage end**: word for word, in order.
- **The best and the worst moment**: one of each, in this person's words, and
  what was on the screen.
- **Where this person would have stopped**: the stage and the moment, or say
  that they would have played on.
- **The clock**: whether the hours left ever made this person choose between
  two things they could have done.
