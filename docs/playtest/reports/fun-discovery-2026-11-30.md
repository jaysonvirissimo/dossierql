# Fun discovery: where the game stops being a chase

This report asks where DossierQL stops being fun, so that the next gameplay
change goes where it matters. It has three parts:

1. an engine audit of every case, with no players;
2. blind fun checks of the first campaign, using the
   [fun check](../fun-check.md) prompt;
3. a synthesis, with the next changes ranked.

Part 1 is complete. Parts 2 and 3 wait for the reviewer runs (see
"Status of the runs").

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

Not yet run. See "Status of the runs".

## 3. Synthesis

Waits for part 2. The audit alone points to two candidates, which the
runs should confirm or overturn:

- **The clock.** The deadline cannot bind a player who takes no hints. The
  number to examine is the hint ladder's 15 hours inside every budget.
- **The later campaigns.** From clearance 6 on, choices between leads and
  field checks disappear. If players' wish to keep going falls there, the
  rule from _Three Couriers_ belongs in those cases.

## Status of the runs

The runs need a browser-only reviewer that cannot read this repository. The
only browser-only agent defined before this session, `osp-site-tester`, is
bound to another site. This change adds `.claude/agents/dossierql-tester.md`
for the local preview. Claude Code loads agent definitions when a session
starts, so the runs go to the next session. The setup is in the
[fun check](../fun-check.md) table: run A covers cases 1–5 from a fresh
save, and includes the overdue blind review of the second _Three Couriers_
leg; run B covers cases 6–10 from a `quiet-consignee` seed.

## Caveats

- The audit counts hours and refutations. It does not show whether a
  player feels the clock or enjoys a choice.
- The reviewers in part 2 will be simulated. They already know GraphQL,
  and no beginner has played the game yet.
  [Beginner sessions](../beginner-sessions.md) remain the stronger test.
