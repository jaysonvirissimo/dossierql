# Three Couriers baseline and redesign handoff

Evaluated checkout `fd0d053` on November 29, 2026. The scope is the alias
lesson in Zanzibar and the first travel order from Tanzania. The game has
four stages and a 29-hour budget. This report includes the solution. Keep
it out of the material given to blind playtesters.

## Engine audit

I ran the real clearance-3 archive and the harness's evidence scorer. For
the travel and field-check results I also used the mission reducer after
replaying the opening deduction. The engine runs establish what a given
query or action makes possible. They do not measure whether a player would
choose it.

| Query or action                                  | Observed result                                                                                                                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One operative lookup with borders and currency   | One in-game hour. Supports both Lilongwe claims and supplies the authored refutation for each rival. The order reaches Lilongwe for two more hours.                                                                                   |
| Borders only                                     | One hour. Supports Lilongwe on the border and rules out Moroni. Nairobi still fits the border clue.                                                                                                                                   |
| Currency codes only                              | One hour. Shows Lilongwe's `MWK`, Moroni's `KMF`, and Nairobi's `KES`. The engine rules out Nairobi on currency. Moroni's authored refutation requires its border list. The Lilongwe travel order returns with its border claim open. |
| Three city lookups with aliases                  | One hour. Supports both Lilongwe claims and both authored refutations. Lilongwe's city listing also returns a second sighting, so this is a valid route with more to sort through.                                                    |
| Nairobi field check after the borders-only query | Two additional hours after selecting Nairobi. It returns the watcher and bureau dispatch, adds zero facts to the ledger, and leaves the player in Tanzania.                                                                           |

The shortest complete evidence route is a single nested lookup. The
starter points to both pieces of evidence before the player has to decide
what to ask. The field check can make sense as a hint if the player is
stuck. It currently offers a story dispatch for two hours while one
archive request can return the missing evidence directly. The earlier
[chase walkthrough](three-couriers-chase-2026-11-25.md) raised a similar
question on a different route. Its costs and cities are historical.

Currency lets a reader reject both rivals on the visible clue, but the
board only recognizes the authored currency rebuttal for Nairobi. Keep
that distinction when interpreting the harness. A correct destination,
complete evidence for its form, and complete refutations are three
different outcomes. The current travel form does not require formal
refutations. The harness scores those because the evaluation asks the
player to explain the rivals.

### Reproduce the result

Run this operation through the clearance-3 terminal at the first travel
decision. Remove the currency selection for the borders-only result, or
remove the borders selection for the currency-only result.

```graphql
query {
  operative(codename: "GREY_PETREL") {
    sightings {
      id
      city {
        name
        country {
          name
          borders {
            name
          }
          currency {
            code
          }
        }
      }
    }
  }
}
```

For the aliased route, repeat the selections beneath
`lilongwe: city(name: "Lilongwe")`, `moroni: city(name: "Moroni")`, and
`nairobi: city(name: "Nairobi")`. For the field check, run the borders-only
query, select the Nairobi sighting on the travel form, and request the
check. The local JSON inputs and outputs are in `.playtest/audit/` on this
checkout. The query and observations above are sufficient to replay the
audit on another machine.

## Model baseline

The pinned 4-bit checkpoint and runtime are installed locally. The run
label is `three-couriers-baseline-2026-11-29`. On this Mac, source
`.playtest/local/env.sh` from the repository root to use the same
installation. MLX requires Metal access outside the task sandbox.

| Component          | Revision                                    |
| ------------------ | ------------------------------------------- |
| Talkie checkpoint  | `6d1294a923a0aa3113fee2ecb752f10e4b15bfb3`  |
| Talkie MLX runtime | `4424b6fa492b39bb6d4737acaafec32ef484b5cf`  |
| Local dependencies | Python 3.14.10, MLX 0.32.5, tiktoken 0.14.0 |

The standard harness completed one matched alias pair, Finland and
Norway at seed 17. The no-lesson control and the taught condition both
scored **0/1 on the first attempt and 0/1 after retry**. The control
started with a blank answer. The taught condition started with a single
period. Both retries echoed part of the executor error or instructions
instead of supplying a query. I stopped the larger sweep after the
matched pair to check whether the model could handle simpler tasks. The
standard run has a partial trace and no comparable summary.

Each calibration prompt ran in a fresh context with seed 17, temperature
0.2, top-p 0.9, and a 96-token limit. The departure pilot used the harness's
departure prompt and scoring, with one seed and a 192-token limit. Its
results do not pair with the full comparison.

| Calibration                                                   | Expected                                | Observed                                           |
| ------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------- |
| Read the keeper's name from a short JSON object               | Mira                                    | Aron                                               |
| Match a receipt code against three plain-text leads           | B, whose code is L7                     | An explanation about leading a suit in a card game |
| Copy a literal one-line JSON action                           | `{"query":"abc"}`                       | Empty response                                     |
| Adapt a complete, two-lookup example to two different records | A lookup for East and a lookup for West | Empty response                                     |

These failures are enough to reject this Talkie setup as a beginner
proxy for this run. The alias scores cannot tell us whether the lesson
transfers. Until a model can read a simple response and issue a basic
tool action, its scores should not be used to tune the case.

The departure pilot returned three replies that the harness could not
read as actions. One was prose and two were empty. The fourth reply did
not arrive before the three-minute adapter timeout. No query reached the
archive, and the runner produced no scored departure. The engine audit
above supplies the usable baseline for the departure.

Raw model inputs and outputs are in the local `trace.jsonl` files:

- `.playtest/runs/three-couriers-baseline-2026-11-29/`
- `.playtest/runs/three-couriers-calibration-pilot-2026-11-29/`

The game content and code were held fixed. `npm run check` passed all
402 tests and validated all 27 missions.

## Next session

1. **Prototype one change to the departure.** Start from
   [the trail stage](../../../content/missions/05-three-couriers.yaml).
   Keep the route, stage count, budget, and evidence requirements. Make the
   starter describe the investigative question without listing the two
   fields to fetch. Keep the existing hint ladder available. Before editing
   the clue or dispatch, run the query you expect it to prompt and read SDD
   sections 5.6 and 5.7.
2. **Treat alternatives as evidence, not new stages.** Check the operative
   route and the aliased city route after the change. If a player tries to
   strike Moroni on its currency, record the observed mismatch and decide
   whether to accept that deduction or clarify what the form asks for.
   Leave the clock and field-check prices alone until a player has a reason
   to weigh both actions before seeing the answer. Keep aliases useful in
   the Zanzibar comparison. The travel stage already has a short nested
   route, so requiring aliases there would add a rule to an existing
   deduction.
3. **Verify before shipping.** Run the
   [clean-room solve](../clean-room-solve.md) and
   [novice walkthrough](../novice-walkthrough.md) on the current and
   revised browser builds. Preserve the raw queries and decisions before
   the archive confirms them. Use the [harness instructions](../harness.md)
   for a full scored baseline if a local model first passes calibration.
   Follow the repo's merge gate and browser test requirements.
4. **Validate the learning claim with people.** Adapt the
   [beginner session protocol](../beginner-sessions.md) for this case. Before
   filing travel, capture the player's destination, the fact that would
   change their mind, and why each rival lost. After the case, offer the same
   blank-editor alias task used by the harness on unfamiliar records.
   Compare first attempts, hints, and wrong turns between fresh players
   assigned to the two builds. Keep time observations qualitative in a
   small round.

**Prompt for the next implementation session**

> Read this baseline report and inspect the current first departure in
> Three Couriers. Make one reversible scaffold revision that gives the
> player room to choose what to ask before dispatching a query. Preserve
> the route, cast, mechanics, budget, and both valid query routes. Compare
> the current and candidate builds with blind browser walkthroughs.
> If a local model passes calibration, run the same harness fixtures on
> both builds and inspect raw failures. Report whether the player can
> support their travel choice and refute both alternatives before the
> game confirms the order.
