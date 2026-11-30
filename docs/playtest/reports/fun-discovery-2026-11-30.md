# Fun discovery: where the game stops being a chase

This report asks where DossierQL stops being fun, so that the next gameplay
change goes where it matters. It has three parts:

1. an engine audit of every case, with no players;
2. blind fun checks of the first campaign, using the
   [fun check](../fun-check.md) prompt;
3. a synthesis, with the next changes ranked.

Both runs of the fun check finished. Run A was played by Codex after the
safeguards stopped two Claude reviewers (see part 2).

## 1. Engine audit

The audit script reads the catalog through `buildCatalog` and `loadContent`.
It prices each budget with `computeBudget` and each journey with
`travelHours`. Every number below comes from running it on `c460516`.

### The clock leaves at least 16 hours on every route

A case's budget is made of four parts (SDD 3.3):

- every journey, counted once;
- every hour spent keeping watch;
- the reference solution's transmissions, multiplied by a factor of 2 to 4;
- the whole hint ladder, which is 1 + 2 + 4 + 8 = 15 hours.

A player who follows the reference solution and takes no hints therefore
finishes with the transmission margin plus all 15 hint hours still on the
clock. A field check to a nearby country costs 2 hours, the first travel
band.

| Case                     | Clearance | Budget | Hours left on the reference route | Field checks those hours would buy |
| ------------------------ | --------: | -----: | --------------------------------: | ---------------------------------: |
| The Borrowed Chronometer |         1 |     18 |                                17 |                                  8 |
| The Guest Register       |         2 |     26 |                                21 |                                 10 |
| The Quiet Consignee      |         2 |     18 |                                17 |                                  8 |
| Three Couriers           |         3 |     29 |                                21 |                                 10 |
| Bound Ledgers            |         3 |     17 |                                16 |                                  8 |
| The Paymaster            |         4 |     24 |                                18 |                                  9 |
| Lantern Export           |         4 |     17 |                                16 |                                  8 |
| The Forwarding Address   |         5 |     23 |                                18 |                                  9 |
| The Registrar's Return   |         5 |     22 |                                17 |                                  8 |

The later campaigns show the same pattern. Their reference routes leave
between 17 hours (_The Station File_ and several other assessments) and 29
hours (_The Handler's Road_, budget 45). _The Vanishing Azulejos_, _The
Receipt_ and every training drill have no clock. Every timed case ends
when its deadline passes (`onExpiry: end`).

On the reference route, at least 15 of those hours are the hint ladder. A
player who takes no hints never comes close to the deadline. This explains
why every review so far reported 19 or more hours left. The figure for
_Three Couriers_ is 21 hours at the end of the case. That agrees with the
22 hours on arrival in Lusaka recorded in the
[second-leg report](three-couriers-second-leg-2026-11-30.md), because the
Lusaka stage spends one more transmission.

### Real choices between leads stop after clearance 5

For each stage, the audit counted:

- the leads that a refutation can rule out (the rivals);
- the claims those refutations contradict;
- the field checks on offer.

When the refutations contradict two or more different claims, the
validator's rule applies: each clue alone leaves a rival. This rule is how
both _Three Couriers_ legs were redesigned.

| Shape of the stage                   | Stages | Where                                                                                                                                             |
| ------------------------------------ | -----: | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Each clue alone leaves a rival       |     13 | Every stage from the Luanda stage of _The Guest Register_ to _The Registrar's Return_, except the two listed under "One rival" for clearances 2–5 |
| Two rivals, both refuted on one clue |      2 | _The Listening Post_, the vessel and charter stages                                                                                               |
| One rival                            |     36 | _The Guest Register_ (Zanzibar), _The Quiet Consignee_, and 34 of the 43 stages from clearance 6 on                                               |
| No rivals                            |     13 | _The Vanishing Azulejos_, _The Borrowed Chronometer_, _The Receipt_, and the open stages of _The Handler's Road_ and others                       |

Field checks follow the same line. Every stage that offers one lies
between _The Quiet Consignee_ (clearance 2) and _The Registrar's Return_
(clearance 5). No case from clearance 6 on offers a field check.

This is a proxy. It reads the shape of the authored refutations and does
not play the stage. A stage with one rival can still be a good puzzle when
its lesson is a GraphQL technique rather than a choice of route. But
"which lead do I believe, and is it worth two hours to check?" is the
choice that the reviewers of _Three Couriers_ enjoyed. As a game mechanic,
it exists only in clearances 2 to 5.

### The 25 November recommendations

The [fun report of 25 November](fun-and-carmen-sandiego-2026-11-25.md)
made eight recommendations. Commit `2c57c5a` shipped most of them.

| Recommendation                           | Status                                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| Stop the dossier naming the quarry early | Shipped: the quarry stays unnamed while a stage asks which operative it is                   |
| Cut the rule-out errands                 | Shipped: Rule out on every case-board card, and refutations accept alternative sets of facts |
| Use one label for a find everywhere      | Shipped: a find is known by the opening of its description                                   |
| Put the next choice above old paperwork  | Shipped: the arriving dispatch opens, and older ones collapse                                |
| Give the warrant its own moment          | Shipped: a case ends on its closing scene and stamp before the debrief                       |
| Make the map part of the decision        | Partial: pins choose a lead, and a field check is drawn as a visit; no almanac               |
| Prototype a playable wrong turn          | Partial: the field check as a priced visit, in _Three Couriers_ only                         |
| Make the clock force a choice            | Open: the clock audit above shows why                                                        |

## 2. Fun checks of the first campaign

| Run | Cases | Player                                       | Result                                                                                         |
| --- | ----- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| A   | 1–5   | Codex, in an empty directory, in-app browser | [Report](fun-check-campaign-1-a-2026-11-30.md). Every case solved, 13 transmissions, no hints. |
| B   | 6–10  | Claude, browser tools only                   | [Report](fun-check-campaign-1-b-2026-11-30.md). Every case solved, 10 transmissions, no hints. |

The safeguards stopped two Claude reviewers on run A, so a Codex session
played it from outside the repository. The two runs therefore come from
different models. Where they agree, the finding does not depend on one
model's habits.

Run B has a flaw in its setup. Its seed reached clearance 3 without
completing _Three Couriers_, so the game treated _Bound Ledgers_ as a
placement, and aliases were never taught in that save. The fun check
table now has a note on this (see "Fixes to the method").

### Engagement is highest on the trail

| Run | Stage scores, in order of play     |  5s |  3s |
| --- | ---------------------------------- | --: | --: |
| A   | 4, 4, 4, 5, 4, 5, 4, 3, 5, 5, 5, 4 |   5 |   1 |
| B   | 4, 4, 4, 3, 4, 3, 4, 4             |   0 |   2 |

Both players would have played on. Both wanted the next case for the
people in it: run A "to know where Grey Petrel went and who M is", run B
"mostly for M and GILT_MAGPIE".

- **Every 5 went to a twist or to the chase.** In run A, these were:
  - the replacement label in Luanda;
  - the right name appearing twice in _The Guest Register_;
  - the first three stages of _Three Couriers_: "I arrived an hour late,
    with the slips still on the counter."
- **Every 3 went to a stage that stayed inside the archive**:
  - _The Quiet Consignee_ in run A: "I am ready for something to happen
    outside the archive";
  - _Lantern Export_ in run B: "no tension … mostly reading six rows";
  - the dictated variable swap in _The Forwarding Address_, also run B.
- **Run B's 4s came from decoys.** BRASS_PIPIT banks in francs at second
  hand, Maputo's books were blank, and two identical crates were told
  apart by their currency.

Run A's player came closest to stopping after _The Quiet Consignee_: "I
wanted another person to follow instead of another set of boxes to fill.
Three Couriers gave me that."

### The paperwork is the form, not the query

Both players listed the actions whose outcome they already knew. Almost
every one came after the response that settled the stage.

| Cause                                                    | Run A | Run B |
| -------------------------------------------------------- | ----: | ----: |
| Submitting a deduction the response had already settled  |     8 |     5 |
| Choosing and sending a travel order already settled      |     8 |     3 |
| A form box that offered only the answer, or put it first |     — |     4 |
| Ruling out a lead that the response had already refuted  |     2 |     — |
| Typing a value the briefing dictated                     |     — |     1 |
| **Total**                                                |    18 |    13 |

Run A counted each choice and each Send on a travel order separately,
which explains its 8. Neither player called a query a chore, except for:

- the variable swap the briefing dictated, in run B;
- resending most of a request in _The Guest Register_ to reach the dinner
  note, in run A;
- writing the same two blocks three times in Lusaka, in run A.

The two players objected to the form in different words:

- Run A objected to restating the conclusion: "The three boxes felt like
  copying the answer back." "The form repeated the conclusion." It
  welcomed the shortcut that filled Angola as well, and asked only that
  the button say so.
- Run B objected to the form deciding for it. Commit `2c57c5a` lists first
  the records that the ledger links to the chosen lead. For a city lead,
  that leaves only its own country in the box
  (`src/features/workspace/DraftPanel.tsx`). "The form filling in the
  country for me … turned the second half of each deduction into a
  formality."

They agree that once the response has settled a stage, filing it adds
nothing.

### The clock shaped the queries but never threatened

| Case                     | Audit, reference route | Run A | Run B |
| ------------------------ | ---------------------: | ----: | ----: |
| The Borrowed Chronometer |                     17 |    17 |       |
| The Guest Register       |                     21 |    20 |       |
| The Quiet Consignee      |                     17 |    17 |       |
| Three Couriers           |                     21 |    20 |       |
| Bound Ledgers            |                     16 |       |    16 |
| The Paymaster            |                     18 |       |    17 |
| Lantern Export           |                     16 |       |    16 |
| The Forwarding Address   |                     18 |       |    18 |
| The Registrar's Return   |                     17 |       |    17 |

Each one-hour gap is a transmission beyond the reference route:

- the dinner note in _The Guest Register_;
- the P. Okello lookup that the decision check asked for;
- the lost edit in _The Paymaster_.

The two players disagree about whether the clock mattered:

- **Run B:** "The clock was decoration in these five cases."
- **Run A:** the prices changed how it wrote queries. "In Genoa I read up
  on the currency field for free so I could get it in the same answer as
  the manifest. In Three Couriers I chose to use a one-hour request for
  each set of travel clues instead of paying two hours for a station."
  But "I never got near a deadline."

The clock therefore teaches what SDD 3.3 wants: combine requests, and read
the documentation, which is free. What it never does is threaten.

### The field check lost to a query every time

Run A's player read all three field-check offers in _Three Couriers_:
Nairobi, Maputo and Dar es Salaam. It priced each one against a
transmission, and ordered none, because "the one-hour lookup already gave
me the evidence for both questions together".

Run B never mentioned a check. Neither player made a wrong turn. In the
[29 November report](three-couriers-pursuit-2026-11-29.md), one of two
reviewers did order the Nairobi check. For a player who can write the
combined query, the check is the more expensive way to get the same
evidence.

### Second-leg verdict: the test passes, but the choice was not contested

The README's test asks whether the player, before pressing Travel from
Lilongwe, says three things. Run A's player said all three:

- **Which lead they favour.** "I'm sending the order to Lusaka, Zambia."
  The player cited T. Phiri at SGT-051, Zimbabwe on Zambia's border list,
  and English on its language list.
- **What would change their mind**, for each rival:
  - Maputo: "I would reconsider if the archive showed English on that
    list."
  - Dar es Salaam: "if the country or border evidence were corrected."
- **Why they chose their next action.** "The one-hour lookup already gave
  me the evidence for both questions together, so I'm keeping those hours
  and going straight to Lusaka."

The rule that each clue alone leaves a rival never came into play. The
player asked for both clues in one transmission, which is the reference
route, so no rival stayed in contention at any point. The redesign gives
a player who asks for one clue a real choice. This run shows a player who
did not need one. The rule would bite for a player who fetches one clue
at a time, and no reviewer has played that route since the redesign.

## 3. Synthesis

Ranked by the evidence above. Each change keeps the lesson it touches.

1. **Stop making the player restate a settled conclusion.**
   - _Evidence:_ in both runs, by two different models, nearly every
     action whose outcome was already known was a form or a travel order
     filed after the decisive response: all 18 in run A and 12 of 13 in
     run B.
   - _Keep:_
     - the player still states the conclusion;
     - the archive still checks it against the evidence (SDD 3.2);
     - records linked to the lead still come first in long lists.
   - _Try:_ when the response already settles every box, let one action on
     the lead card file the order. That is the shortcut run A welcomed.
     Keep the boxes as a real choice where they are still open. Where
     they are, show every retrieved record and do not fill them in, as
     run B asked.
   - _Test:_ rerun both fun checks. The count of already-known filing
     actions should fall, with no new confusion about what was filed or
     why.
2. **Give the field check and the clock a real trade.**
   - _Evidence:_ the audit shows at least 16 hours left on every route,
     15 of them from the hint ladder. In both runs no player came near a
     deadline. Run A priced three field checks and declined all three,
     because one query brought the same evidence for less.
   - _Keep:_ what the clock already teaches. Run A combined requests to
     save hours. SDD 3.3 says playtesting tunes costs, never one
     mission's budget.
   - _Try:_ a check that brings evidence the player cannot get from a
     query at their clearance, so that the trade is real. Look at how
     `computeBudget` (`src/engine/clock.ts`) counts the hint ladder.
   - _Test:_ a reviewer orders a check, or declines one for a reason
     other than "a query is cheaper". A reviewer records one choice that
     the hours decided.
3. **Bring the trail to the stretches that stay in the archive.**
   - _Evidence:_
     - The 5s went to arrivals and twists, and the 3s to stages that
       stayed in the archive.
     - Run A's player nearly stopped where there was "another set of boxes
       to fill" instead of "another person to follow".
     - The audit shows no field checks, and almost no stages with two
       rivals, from clearance 6 on.
   - _Not yet tested with players:_ no fun check has reached clearance 6
     or later. Run one on a clearance 6–8 path before redesigning any
     case.

### Other findings from the runs, for the usual review

These came from the walkthrough part of each prompt. Each run's report
gives them with what would have helped.

- **Run A:**
  - The first objective in _The Vanishing Azulejos_ reads as "identify",
    but the form asks the player to set a crate aside.
  - Documentation return types do not link to their entries.
  - "Choose LIS-0417 on the form" fills the country too, without saying
    so.
  - The Zanzibar starter does not say that the dinner note is the proof.
  - _The Quiet Consignee_ briefing reads as if the field check were a
    required step.
  - The alias starter could show where the label goes.
  - The Nairobi line can read as a recommendation.
- **Run B:**
  - The glossary link opens the whole manual.
  - The debrief evidence reads "inspection 2, not yet identified".
  - The customs clue in _The Registrar's Return_ was accepted with the
    manifest.
  - Nothing says why to use a variable rather than edit the query.
  - COPPER_KITE is unexplained in a save that skipped _Three Couriers_.
  - The editor ignored an edit (unconfirmed).

### Fixes to the method

- **Seed every earlier completion** when a run's persona has played earlier
  cases. One passed assessment reaches the right clearance, but it turns
  the next case into a placement.
- **When the safeguards stop a Claude reviewer**, a Codex session started
  in an empty directory outside the repository can play the same prompt.
  Add two lines to the end of the prompt: one asking it to write the
  report to a file, and one asking how it operated the page. Record the
  model in the report.

## 4. After the first change

Milestone 19 put the first ranked change into the SDD and the game. A
conclusion that the responses settle is filed with one button on the lead,
and the form no longer steers the player toward a record. Run B was
[played again](fun-check-campaign-1-b-rerun-2026-11-30.md) on the new build,
with the corrected seed:

- The actions whose outcome was already known fell from 13 to 9. Every box
  that offered only the answer is gone. What remains is the one click that
  files a settled stage.
- Lantern Export rose from 3 to 4. The one remaining 3 is the dictated
  variable swap in _The Forwarding Address_.
- The reviewer did not guess by filing each lead in turn.
- The reviewer could not tell what "Submit as the deduction" would do on a
  form with two boxes. The button now names the records it would put in the
  other boxes.
- Both runs of run B hit the same editor problem in the first stage of _The
  Paymaster_, where the starter query is long. The editor ignored a click
  and the typing that followed. Both reviewers suspected their click tool,
  but two runs in the same place make it worth checking by hand.

Run A was [played again](fun-check-campaign-1-a-rerun-2026-11-30.md) on the
same build, by Codex:

- The player chose no box on a form by hand. It filed all 12 stages from
  a button beside a record in Findings.
- The actions whose outcome was already known fell from 18 to 15 filings
  and rule-outs. Each travel order is now one click, where it was two.
- It found three faults in the change, and all three are fixed:
  - The label that named the records it would fill appeared only on rows
    whose boxes the responses settled, so it marked the answer. Every lead
    now reads "Submit as the deduction", and the form explains the button.
  - The refutation hold in _The Guest Register_ surprised the player, and
    the stage fell from 5 to 3. Every lead now says, before it is
    pressed, that the other leads are ruled out first.
  - An earlier sighting that is not a lead offered travel. Only the leads
    a stage lists offer the button now.
- The Lilongwe departure still passes the decision check.

No reviewer has yet seen the three fixes.

## Caveats

- The audit counts hours and refutations. It does not show whether a
  player feels the clock or enjoys a choice.
- Part 2 rests on two simulated players, one Claude and one Codex. Both
  know GraphQL. Run B's save skipped the aliases lesson and entered queries
  with `fill`. Run A's isolation rests on its own account. No beginner has
  played the game yet.
  [Beginner sessions](../beginner-sessions.md) remain the stronger test.
