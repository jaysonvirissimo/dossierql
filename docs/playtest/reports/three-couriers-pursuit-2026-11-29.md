# Three Couriers first departure

## Design before editing

Keep the Zanzibar courier comparison, the three pursuit cities, and the
Tanzania to Malawi journey. Replace the currency clue with a name copied from
the courier's travel papers. Use the name that the existing arrival retires.
Keep the border clue as an independent test.

| Lead     | What fits                                                                                                       | What rules it out                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Lilongwe | Malawi borders Tanzania, and the watcher copied A. Serrano.                                                     | Neither test rules it out. Both must be established.                                             |
| Moroni   | The watcher also copied A. Serrano.                                                                             | The Comoros share no land border with Tanzania.                                                  |
| Nairobi  | Kenya borders Tanzania. The watcher's account places the traveller on the road from a specific border crossing. | The watcher copied D. Mbeki. The complete A. Serrano sightings list also excludes this sighting. |

- A border lookup costs one hour and leaves Lilongwe and Nairobi. A lookup
  for the name on the papers costs one hour and leaves Lilongwe and Moroni
  when read on its own. A player can follow either trail of evidence first.
- A follow-up transmission costs one hour when the player can find the
  right fields. It can compare the original watcher records directly.
- The Nairobi field check costs two hours. The station checks the travel
  papers and files a copy of the archive's A. Serrano sightings list. The
  list settles both remaining leads after a border lookup. The player can
  open the filed response from the ledger. The traveller stays in Tanzania.
- A player who knows both fields can still compare all three sightings in
  one transmission, either through the operative or through city lookups.
- At Lilongwe the clerk recognizes the signature the player traced and
  records the new name used at the bureau. The debrief uses the accepted
  evidence chain for travel and reads aliases from the Zanzibar deduction.

The pre-edit browser replay passed both existing pursuit tests. The baseline
archive returned A. Serrano on all three sightings. The old Nairobi check
took two hours and left the ledger at 40 facts.

## Reproduce the archive and engine audit

Open a clearance-3 save and identify the courier in Zanzibar. Start with
the file for SABLE_IBIS and ask for the same fields on the other two files
in the same transmission. Use distinct aliases for the three
`operative` lookups. GREY_PETREL alone belongs to the Parallax Circle and
lists MARBLE_HERON as an associate. The alias lesson is read from the
accepted Zanzibar deduction. Aliases used during travel do not substitute
for that comparison.

At the first departure, use a query that asks only for borders.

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
        }
      }
    }
  }
}
```

Use a second transmission to compare the names recorded by the watchers.

```graphql
query {
  operative(codename: "GREY_PETREL") {
    sightings {
      id
      city {
        name
      }
      nameGiven {
        name
      }
    }
  }
}
```

Add `nameGiven { name }` to the first query for the one-transmission
route. For the other direct route, repeat the full `sightings` selection
under `lilongwe: city(name: "Lilongwe")`, `moroni: city(name: "Moroni")`,
and `nairobi: city(name: "Nairobi")`. The Lilongwe city lookup also
returns SGT-056, the later T. Phiri report.

For the field route, use the border query, then order the Nairobi check
from the case board. The map records a visit out and back. The dispatch
opens a filed archive response and the ledger has a source link to it.
The check runs the following query through the same clearance-3 archive.
The player can also transmit the query independently.

```graphql
query {
  coverName(name: "A. Serrano") {
    name
    sightings {
      id
      city {
        name
      }
    }
  }
}
```

The complete list contains SGT-052 and SGT-053. Its inclusion of SGT-052
supports Lilongwe on the papers claim. Its exclusion of SGT-054 refutes
Nairobi. A partial list would not establish that exclusion. Select
SGT-052 and Malawi and file the travel order. The arrival evidence shows
both the border fact and the source of the papers claim.

The table reports the harness's `scoreDeparture` verdicts on actual
`queryArchive` responses and the reducer's travel outcomes after
`setupDeparture`. To repeat the scorer audit, supply the result paths for
each sighting to the corresponding claim or rival. The border evidence
uses the sighting's `city`, its city's `country`, and that country's
`borders` paths. The papers comparison uses the sighting's `nameGiven`
path. For the filed response, cite `coverName.sightings` for both
Lilongwe and Nairobi. The graph facts are at the paths for the fields
holding those records or lists, rather than at their nested `name`
strings.

| Trail evidence                       | Lilongwe border | Lilongwe papers | Moroni refuted | Nairobi refuted | Travel result           |
| ------------------------------------ | --------------- | --------------- | -------------- | --------------- | ----------------------- |
| Borders alone                        | Established     | Open            | Yes            | No              | Returned, 27 hours left |
| Names alone                          | Open            | Established     | No             | Yes             | Returned, 27 hours left |
| Both in one operative query          | Established     | Established     | Yes            | Yes             | Lilongwe, 25 hours left |
| Three aliased city lookups           | Established     | Established     | Yes            | Yes             | Lilongwe, 25 hours left |
| Two partial queries, in either order | Established     | Established     | Yes            | Yes             | Lilongwe, 24 hours left |
| Borders, then Nairobi field check    | Established     | Established     | Yes            | Yes             | Lilongwe, 23 hours left |

The replay spent one hour on Zanzibar before each route. The journey was
two hours in all successful routes. Every row used valid citation paths.
Only complete rows scored complete evidence. Replay the regression checks
with `npm test -- scripts/playtest/probes.test.ts src/engine/mission.test.ts
src/engine/debrief.test.ts` and `npm run test:e2e -- e2e/pursuit.spec.ts`.

## Simulated browser observations

A fresh, solution-blind reviewer used the rendered game and its
Documentation and Glossary. Clearance 3, 29 hours, three transmissions,
zero hints or errors. The reviewer opened the courier files under three
aliases, transmitted the border query (also asking for `codename`),
then transmitted the name comparison above. The reviewer recorded the
following reasoning before choosing the follow-up.

> I’m leaning Nairobi because the briefing singles out its station, but
> that’s a nudge from the briefing, not proof. Transmission 2 puts Kenya
> and Malawi on the same footing: both border Tanzania, so Nairobi and
> Lilongwe are still live. Moroni is out: Comoros has no land borders. If
> Lilongwe’s watcher copied A. Serrano and Nairobi’s didn’t, I’d go with
> Lilongwe. I’ll ask the archive for the names the watchers copied. It
> should cost one hour and show the name beside each sighting, so I can
> compare all three at once. The two-hour Nairobi field check sounds
> like it checks the papers there and sends a list of sightings under A.
> Serrano. I can get the comparison I want for one hour.

The reviewer recorded a second decision before filing travel.

> I’m going to Lilongwe, Malawi. Transmission 2 ties SGT-052 to Lilongwe
> and Malawi and lists Tanzania among Malawi’s land borders.
> Transmission 3 says the watcher for SGT-052 copied A. Serrano, which
> matches what the Zanzibar clerk copied. Moroni also has A. Serrano,
> but its country, Comoros, has no land border. Nairobi’s country,
> Kenya, does border Tanzania, but its watcher got D. Mbeki. The board
> let me rule out both for free and showed the contradicting facts.
> Clicking Choose The Lilongwe sighting on the form filled in the
> sighting and Malawi together. The form says Travel takes two hours.
> I have 26 hours left, so I expect to arrive with 24.

The reviewer arrived with 24 hours. They recalled the night bus crossing,
the bureau clerk recognizing A. Serrano from the papers, and the
courier signing T. Phiri before leaving Lilongwe. The reviewer cited the
border and paper facts before seeing the arrival. They found the old
Documentation wording for `nameGiven`, “The name the person gave,”
slightly indirect. The final build describes the name the report gives
for the person and mentions the specific crossing in the Nairobi
watcher's report, so the reason to look at Nairobi comes from a record.

A second fresh reviewer played the clean-room route after the crossing
detail was added. Their border query also asked for `note`. The
reviewer chose a different action and recorded why before ordering it.

> I favor Nairobi because the clerk singled it out and the watcher’s
> note says the traveller came from Namanga. Kenya’s listed borders
> include Tanzania. Malawi’s list also includes Tanzania, so Lilongwe
> is still a live alternative. Comoros has no land borders, which rules
> Moroni out. If the Nairobi watcher copied a different name, or the
> Lilongwe watcher copied A. Serrano, I’d reconsider. I’ll try the
> Nairobi field check: the brief says the station will check the
> traveller’s papers and send the archive’s complete list under A.
> Serrano. The check costs one hour more than a query, and I have 27
> hours left.

After opening the filed list and ruling out both rivals, they recorded
this before pressing Travel.

> Lilongwe is the only lead that fits both clues. The Nairobi station’s
> complete A. Serrano list contains Lilongwe SGT-052 and Moroni SGT-053.
> Nairobi SGT-054 is missing, so its Namanga note cannot settle the
> question even though Kenya borders Tanzania. Moroni matches the name
> but Comoros has no land border. The archive shows Lilongwe is in
> Malawi, and Malawi lists Tanzania as a neighbor. I’m sending the
> travel order for Lilongwe SGT-052 and Malawi.

The second reviewer reached Lilongwe with 23 hours, after two player
transmissions, the two-hour check and the two-hour journey. The arrival
cited the border query and the filed response. The reviewer noted that
the check from the Nairobi card opened Nairobi's draft, which remained
chosen after ruling it out. They used Lilongwe's card to fill both boxes.
The departure and arrival dispatches expose the sources. The final build
also links the filed archive response directly from the check dispatch.
The reviewer found the Zanzibar form phrased the association in the
opposite direction to the clue. The final form asks whether the courier
knows MARBLE_HERON, the same relationship the briefing describes.

The [baseline](three-couriers-baseline-2026-11-29.md) has an engine audit
and an unusable local-model departure pilot. Its border-only path also
left two leads. Its currency-only response visibly singled out Lilongwe,
and its field check supplied no ledger facts. Both revised reviewers
changed their provisional choice before the game approved their order.
One preferred the savings and the direct comparison. The other spent
the extra hour to get the checked list without writing another query. The baseline has no comparable blind
browser decision, and the two simulations do not establish how often
people would choose either option.

## Human observations

No beginner participated in this session. The Zanzibar browser query
and the debrief technique test verify how the alias lesson behaves in
the case. Blank-editor transfer to unfamiliar records remains
unmeasured. The baseline model failed calibration, so its alias probe
is not a substitute for a beginner session.

## Rule for the next case

Run each clue as its own query. Give the player a plausible lead that
fits that clue, then let another source decide whether to keep it. At
that point, quote what each action costs and tell the player what sort
of evidence each action can bring back. In the arrival, show what the
intersection of the clues uncovered, and cite the player's own source.
