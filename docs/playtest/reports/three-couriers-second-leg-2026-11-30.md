# Three Couriers second departure

This report covers the leg from Lilongwe to Lusaka. It follows the
[first departure](three-couriers-pursuit-2026-11-29.md) and applies its
"Rule for the next case".

## Baseline

The engine audit replayed the case to Lilongwe through each stage's
reference solution, then tried each clue of the old leg as its own query.
The player arrives in Lilongwe with 25 of 29 hours.

| Trail evidence                   | Lusaka border | Lusaka currency | Maputo refuted | Travel result         |
| -------------------------------- | ------------- | --------------- | -------------- | --------------------- |
| Borders alone                    | Established   | Open            | No             | Returned, 24 hours    |
| Currency alone                   | Established   | Established     | Yes            | Lusaka, 22 hours left |
| Both in one query                | Established   | Established     | Yes            | Lusaka, 22 hours left |
| Two partial queries              | Established   | Established     | Yes            | Lusaka, 21 hours left |
| Borders, then Maputo field check | Established   | Open            | No             | Returned, 22 hours    |

- **The currency query alone completed the leg.** The code ZMW singles out
  Lusaka, as the README expected. The border claim was also already
  proved: the first departure's reference query returns Malawi's border
  list, and the claim accepts a border seen from Malawi's side. A player
  who asked for currencies and nothing else travelled.
- **The Maputo field check bought nothing.** It cost two hours, added no
  fact to the ledger (66 facts before and after), and left both leads
  where they were.
- **The starter listed the fields.** Its comment said the form "asks about
  the borders of that country and the code of its currency".

**No blind browser baseline was captured.** The reviewer agent was started
on the unchanged build with the novice walkthrough and the decision check,
and the model's safeguards stopped the run before it reported. The engine
audit above is the whole baseline. The baseline build can be rebuilt from
commit `69dba9d` for a reviewer to play.

## Design

The carried-over border list changed the plan. A second clue about
Malawi's borders would have been answered for free again, whatever the
other clue was. Both clues now rest on facts the player has not asked for
before this stage.

| Lead          | What fits                                       | What rules it out                            |
| ------------- | ----------------------------------------------- | -------------------------------------------- |
| Lusaka        | Zambia borders Zimbabwe, and English is listed. | Neither test rules it out.                   |
| Maputo        | Mozambique borders Zimbabwe.                    | English is not among Mozambique's languages. |
| Dar es Salaam | English is one of Tanzania's languages.         | Tanzania and Zimbabwe share no border.       |

- The bureau's clerk in Lilongwe supplies both clues: the courier asked
  for the coach that meets the road to Zimbabwe, and said English would do
  at the other end.
- SGT-057 is a new T. Phiri sighting in Dar es Salaam. All three cities
  are two hours from Malawi.
- Each rival has a field check that files an archive response. Maputo's
  station files the language lists of Mozambique and Zambia. The Dar es
  Salaam station files the list of countries that border Zimbabwe. Each
  filed list settles the rival and completes the case for Lusaka.
- The starter gives the question and no field list.
- The Lilongwe arrival no longer says "kwacha for another kwacha", and
  SGT-056's note no longer says it either. A request for currency names
  would otherwise identify Zambia without touching either clue. The
  Lusaka arrival now delivers that fact.
- Route, cast, stage count and the 29-hour budget are unchanged. No engine
  code changed.

## Engine audit of the revised leg

On arrival, before any query, every claim is open for all three leads.

| Trail evidence                      | Lusaka border | Lusaka language | Maputo refuted | Dar es Salaam refuted | Travel result         |
| ----------------------------------- | ------------- | --------------- | -------------- | --------------------- | --------------------- |
| Borders alone                       | Established   | Open            | No             | Yes                   | Returned, 24 hours    |
| Languages alone                     | Open          | Established     | Yes            | No                    | Returned, 24 hours    |
| Both in one query                   | Established   | Established     | Yes            | Yes                   | Lusaka, 22 hours left |
| Two partial queries                 | Established   | Established     | Yes            | Yes                   | Lusaka, 21 hours left |
| Borders, then Maputo field check    | Established   | Established     | Yes            | Yes                   | Lusaka, 20 hours left |
| Languages, then Dar es Salaam check | Established   | Established     | Yes            | Yes                   | Lusaka, 20 hours left |

- After the borders query the board offers a field check on Maputo only.
  After the languages query it offers one on Dar es Salaam only.
- Each check costs two hours and adds facts to the ledger (73 to 85, and
  81 to 85).
- The arrival's evidence chain cites the player's own responses, or the
  filed response when a check supplied the fact.

Repeat the checks with `npm test -- src/engine/mission.test.ts` and
`npm run test:e2e -- e2e/pursuit.spec.ts`. The third pursuit test plays the
languages query, the Dar es Salaam check and the arrival in the browser.

## Against the README's test

- **Either clue alone leaves a plausible rival:** met, in the audit table.
- **A fresh reviewer can explain their choice before pressing Travel:**
  not tested. No blind review ran on either build.

## Caveats

- No person and no blind agent has played the revised leg. The audit
  shows what the engine accepts. It does not show what a player notices.
- The Lusaka stage that follows also asks for `languages`. A reviewer may
  find that repetitive.
- The clock still leaves 20 hours or more on every route, so the
  one-hour difference between a query and a check carries little weight.
- The decision check now asks what would change the player's mind and why
  they chose their next action. No earlier run used those two questions.
