# Agent playtests

Automated tests show that a mission can be solved. These reviews show what
the game communicates on screen. Run both before a mission ships (SDD 10.1).

- [clean-room-solve.md](clean-room-solve.md): can the mission be solved from
  what the game shows, without a hint?
- [novice-walkthrough.md](novice-walkthrough.md): where does someone who
  knows JSON and has never written GraphQL get confused?
- [decision-check.md](decision-check.md): an addition to the novice
  walkthrough for _The Guest Register_ or _Three Couriers_. Can the player say why they chose
  the next city, and write a lookup for a new cover name from a blank
  editor?

The [local model harness](harness.md) compares text probes before and after
changes to the alias lesson or the first departure in _Three Couriers_.

## Next gameplay experiment

**Issue #4 changes, not yet seen by a fresh reader.** The walkthrough in
issue #4 led to six changes:

- the evidence rule, the claims and the attached exhibits beside the
  central form's button;
- Attach on linked records in Side by side;
- "Choose for the deduction" at central filings;
- "Contrary fact" on returned forms;
- clerk's notes for quoted fields and dotted paths;
- links, Back and search in the documentation.

Test them with the plan in the issue. Give a JavaScript beginner no
solution. Ask them to fix a dotted field and to find a linked field in the
documentation. Then ask, after a partial filing in Luanda or Genoa, what
they would do next. Success means they tell a missing field, a contrary
fact and an unattached document apart, and recover from the unattached
document without spending another story hour.

Then continue with the [detective filing handoff](reports/detective-filing-2026-12-12.md).
Milestone 20 changes the central filing in every course case. Run the
novice walkthrough in Lisbon, Luanda and Genoa with a fresh reader. Record
which evidence changed their mind before showing any solution. The
Milestone 19 notes below give the baseline for the other stages.

### Previous filing experiment

- **Start here.** The [fun discovery report](reports/fun-discovery-2026-11-30.md)
  audits the clock and the choices between leads in every case. It records
  two [fun checks](fun-check.md) of the first campaign, played by different
  models, and both runs again after the first change.
- **Done: one-action filing (SDD Milestone 19).**
  - What changed: a settled conclusion is filed with one button on the
    lead, and the form no longer steers the player toward a record.
  - Results in the reruns:
    - actions whose outcome was already known fell from 18 to 15 in cases
      1–5, and from 13 to 9 in cases 6–10;
    - no box was chosen by hand;
    - no reviewer guessed.
  - Fixed after the reruns, and not yet seen by a reviewer:
    - a label that marked the answer;
    - a refutation hold that came as a surprise;
    - a travel button on a sighting that is not a lead.
- **Check next.**
  - Run the [filing check](filing-check.md), which replays the Luanda
    stages of _The Vanishing Azulejos_ and _The Guest Register_. In the
    first, no row's button should read differently from the rest. In the
    second, the hold should no longer surprise the player.
  - By hand, open the first stage of _The Paymaster_. Click in the
    editor, which holds a long starter query, and type. Both runs of
    cases 6–10 found that the click did not put the cursor in the
    editor. Both reviewers blamed their click tool, but it happened in
    the same place twice.
- **Then.** Give the field check and the clock a real trade. No player came
  near a deadline. Neither player of cases 1–5 ordered a field check in
  _Three Couriers_, because one query was cheaper.
- **Still untested.**
  - No reviewer has asked for one clue at a time at the second _Three
    Couriers_ departure, which is the route where its rivals stay in
    contention.
  - No fun check has gone past clearance 5.

## Rules for a run

- **The agent operates the page and nothing else.** Give it a browser page
  and the prompt. It gets no access to this repository. A reviewer who knows
  the answer, or how the game is built, is not a fair test of what the game
  teaches.
- **The prompt is self-contained.** Paste it whole. Fill in the bracketed
  values and change nothing else.
- **Start from a verified save.** Use a fresh browser profile. For a mission
  above clearance 1, seed the save with only the completions that give the
  clearance the mission needs, then check the clearance shown in the header
  before handing the page over. The seed below promotes by placement and
  leaves every other case untouched.

  ```js
  // Clearance N+1: one passed assessment at level N.
  localStorage.setItem(
    "dossierql:save",
    JSON.stringify({
      format: 1,
      events: [
        {
          type: "completed",
          missionId: "<level N assessment id>",
          mode: "independent",
          late: false,
        },
      ],
      investigations: {},
    }),
  );
  ```

  Assessment ids by level: `borrowed-chronometer`, `quiet-consignee`,
  `bound-ledgers`, `lantern-export`, `registrars-return`, `exchange-book`,
  `station-file`, `door-watch`, `cipher-counter`, `envelope-book`,
  `chairs-account`, `couriers-guidebook`. The clearance 13 assessment,
  `last-sailing`, promotes no further.

- **Every finding is fixed or logged with a reason**, in the report, and the
  walkthrough is then run again.
- **Keep a caveats section.** An agent that solves a mission shows that the
  material on screen is sufficient. It does not show that a beginner will
  find it, or how long that takes (SDD section 9).

Sessions with people follow [beginner-sessions.md](beginner-sessions.md),
the observer's script for the first round of sessions with beginners.
Until beginners are available, both rounds are held as
[simulated-sessions.md](simulated-sessions.md), one agent run per persona.

To run a whole round and act on its findings, give an orchestrating agent
[orchestrator.md](orchestrator.md).

Reports go in `docs/playtest/reports/`, named `<kind>-<mission or level>-<date>.md`.
