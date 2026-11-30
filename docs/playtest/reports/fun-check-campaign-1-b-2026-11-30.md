# Fun check, first campaign, run B: cases 6–10

| Item     | Value                                                                                       |
| -------- | ------------------------------------------------------------------------------------------- |
| Prompt   | [Novice walkthrough](../novice-walkthrough.md) followed by the [fun check](../fun-check.md) |
| Build    | `1a5a3b8`, served by `vite preview`, in a fresh, isolated browser context                   |
| Seed     | `quiet-consignee`; the header showed clearance 3 at handover                                |
| Reviewer | `dossierql-tester` agent, which can use only browser tools                                  |

## Operator notes

- **The seed did not match the persona.** One passed assessment at clearance
  2 gives clearance 3. It does not complete _Three Couriers_, the case that
  teaches aliases. The game therefore treated _Bound Ledgers_ as a
  placement, and the reviewer used aliases that this save never taught. A
  rerun should seed every completion from _The Vanishing Azulejos_ to
  _Three Couriers_.
- **Transcript check.**
  - The reviewer used only snapshot, screenshot, click, fill, type, key,
    wait and navigate calls. No navigation gave a URL.
  - It read no page source, storage or network traffic.
  - It entered most queries and choices with `fill`, which sets a box's
    whole value at once. It did not type them key by key, so the editor's
    habit of closing brackets as you type went untested (see the
    reviewer's caveats).
- **Editor focus.** Point of confusion 1 is unconfirmed. The reviewer
  suspects its own click tool.

## Reviewer's report

The report follows as the reviewer wrote it.

I played all five cases and solved each one independently. That took 10
transmissions in total, with no hints and no solutions viewed. One of those
10 was wasted: my edit to the editor did not take, so the Paymaster's starter
query went out instead. Two things matter more than the playthrough. First,
the save state does not match the persona's history: Three Couriers was never
completed, so Bound Ledgers opened as a placement. Second, every case ended in
one or two transmissions with 16 or more hours to spare, so the clock never
made me choose between anything.

### 1. Preflight

- **Clearance:** 3 at the top right. Passed.
- **Case status:** None of the five cases was marked completed or in
  progress. Passed.
  - Paymaster, Forwarding Address, Sealed Cabinet and later were locked.
  - Bound Ledgers, Lantern Export and The Registrar's Return were offered
    only under "Skip ahead" as placements.
- **Save state does not match the persona.** The desk said "1 of 26 cases
  resolved". Only The Quiet Consignee was marked "Completed independently".
  Three Couriers (the aliases teaching case) was "Next in the story", not
  done. The persona is meant to have played five cases.
  - Result: Bound Ledgers ran as a placement ("Completing it without
    viewing its solution promotes you past this level"). Its debrief said
    "Placement passed… with the concept cards for the levels you skipped."
  - I played on as instructed. I answered as someone who knows aliases, but
    in this save the game never taught them.

### 2. Per-case table

| Case                      | Solved | Transmissions                 | Hints | Solution viewed | Hours left | Completion mode recorded                                                            |
| ------------------------- | ------ | ----------------------------- | ----- | --------------- | ---------- | ----------------------------------------------------------------------------------- |
| Bound Ledgers (placement) | Yes    | 1                             | 0     | No              | 16 of 17   | "independently, with no hints"; desk: "Completed independently"; "Placement passed" |
| The Paymaster             | Yes    | 3 (1 wasted, see confusion 1) | 0     | No              | 17 of 24   | "independently, with no hints" / "Completed independently"                          |
| Lantern Export            | Yes    | 1                             | 0     | No              | 16 of 17   | "independently, with no hints"; "Assessment passed"                                 |
| The Forwarding Address    | Yes    | 2                             | 0     | No              | 18 of 23   | "independently, with no hints"                                                      |
| The Registrar's Return    | Yes    | 2                             | 0     | No              | 17 of 22   | "independently, with no hints"; "Assessment passed", clearance 6                    |

### 3. Points of confusion

1. **Editor would not take my edit when it already held text.**
   - Where: Paymaster, stage 1, terminal editor.
   - What happened: I clicked into the editor, pressed Cmd+A and typed my
     fragment query. The editor still showed the starter template, so the
     starter was sent and cost 1 hour. Later Cmd+A, Backspace and typing
     also did nothing. Focus stayed on the page container, not the editor.
     On a blank editor (Bound Ledgers) typing worked.
   - What I did: set the editor's text directly through the page instead of
     by clicking and typing. That is not something a real player can do, so
     this may be a problem with my browser tool rather than the game.
   - What would have helped: check that a click on the visible editor
     focuses it when the starter is long and the editor scrolls. The likely
     cause is the click landing below the visible area.
2. **A starter clue seemed to contradict the briefing.**
   - Where: Paymaster, stage 1, clues and briefing.
   - What happened: the clue says the paymaster is an associate "at first
     hand", but the briefing and starter comments tell me to go to the
     associates' associates. I wondered why I needed the second level at
     all.
   - What I did: asked for both levels. BRASS_PIPIT in Vaduz, a second-hand
     associate who also uses Swiss francs, showed why. It worked out.
   - What would have helped: nothing essential. A line such as "Another
     associate further out may also bank in francs" would remove the moment
     of doubt.
3. **The fragment link landed on the whole manual.**
   - Where: Paymaster briefing, the "fragment" link.
   - What happened: I expected a short definition. I got the whole
     Tradecraft manual, with the entry focused but the full glossary around
     it: subscriptions, mutations, directives, `__schema` and others not yet
     earned. It was intimidating, and it gave away later concepts.
   - What would have helped: open the single entry alone, or hide entries
     above the player's clearance.
4. **The form gave away the answer.**
   - Where: Paymaster stage 1, Forwarding Address stage 1, Registrar's Return
     stages 1 and 2; second box on the form.
   - What happened: once I chose the shipment or operative, the country box
     offered only one option, and twice it filled itself in. In Registrar's
     Return the director box moved GILT_MAGPIE to the top.
   - What I did: accepted it. It removed the second half of each deduction.
   - What would have helped: keep every retrieved country or operative in
     the list ("Show all retrieved countries" exists but is not the
     default), and do not reorder by the answer.
5. **Unexplained evidence label.**
   - Where: Bound Ledgers debrief, "How you cracked it".
   - What happened: it read "inspection 2, not yet identified". I had asked
     for `finding`, not `id`, but "not yet identified" sounds as if
     something is missing or wrong.
   - What would have helped: "inspection (no id requested)" or similar.
6. **"Customs describes" but the archive used the manifest.**
   - Where: Registrar's Return, stage 1.
   - What happened: the clue says "Customs describes glazed ceramic
     tiles…", so I asked for `inspection { finding }`. The accepted evidence
     was "manifest: Glazed tiles, blue (14 cm)". Bound Ledgers had taught me
     that papers (manifest) and customs (inspection) are different sources,
     so this felt inconsistent.
7. **No reason given for a variable over editing the text.**
   - Where: Forwarding Address, stage 2, and its debrief.
   - What happened: the briefing told me to change "Trieste" to "Istanbul"
     in the variables panel. Editing the word in the query would have taken
     the same effort, and the game never says why the variable is better.
   - Then Registrar's Return made me change the query anyway, to add
     `director`. The debrief said that is "just as good", which weakened the
     "leave the query alone" lesson further.
   - What would have helped: a stage where the query is long or fixed
     (written by the clerk, say), so that only the variables are mine to
     change.
8. **COPPER_KITE named with no introduction.**
   - Where: Lantern Export debrief ("COPPER_KITE sends word…").
   - What happened: I had never met this name in this save. It may come
     from Three Couriers, which this save skipped.
9. **The game never sent me to the Documentation for a new field.**
   - Where: Paymaster stage 2 (`auditor`) and Lantern Export (`languages`).
   - What happened: I found field names from the "Your query did not ask
     for these fields" list and from the starter comments, not from the
     Documentation. That list is very useful. It is a better way to
     discover fields than the Documentation tab.

### 4. Pattern-matching

- I never fully lost understanding. The closest point was Forwarding
  Address and Registrar's Return. I copied the
  `query Departures($city: String!)` header from the starter because I was
  told the type is copied from the argument in the documentation. I could
  not say what "Departures" does. The operation name is never used or
  explained beyond "you can give an operation a name".
- In Registrar's Return I wrote the same header from memory as a shape.
- Fragments I understood. Writing `fragment Person on Operative` spread
  inside `fragment Books on Company` felt like real understanding, not
  copying.

### 5. What the game taught (in the persona's words)

- **Bound Ledgers:** "Putting a made-up name and a colon in front of
  `city(...)` lets me ask for the same thing three times in one request, and
  the answers come back labelled with my names. One hour, three ports." (In
  this save I only had the concept card. No case had taught it.)
- **The Paymaster:** "A fragment is a named bundle of fields for one type of
  record. I write it once at the bottom and drop `...Name` wherever that type
  appears. It cannot loop by itself, so I still have to open each level of
  associates. A fragment can use another fragment."
- **Lantern Export:** "Same idea. A shipment's origin and destination are
  both cities, so one city fragment covers both."
- **The Forwarding Address:** "A variable is a `$name` declared at the top
  with its type, used where the value goes. The value lives in a JSON box
  underneath. Change the box, resend, and you get a new city." I cannot say
  why it beats editing the query.
- **The Registrar's Return:** "Same as Forwarding Address. Ask for
  everything you might need the first time, so only the variable changes
  later."

### 6. What I remember

- Moments that stood out:
  - BRASS_PIPIT in Liechtenstein, a second-hand decoy who also banks in
    francs.
  - BRASS_PIPIT turning up again as auditor of Limmat Holdings.
  - The tile crate LIS-0417 from case one showing up in Lantern Export's
    list.
  - The M notes: "Two for you. I keep the third." / "Nearly home. M." /
    "Keep the tiles. I have the receipt. M."
  - The travel dispatch prose: the Bosphorus at first light, Southampton in
    drizzle.
- Would I play another case? Yes. I would open "The Receipt" right away,
  mostly for M and GILT_MAGPIE. I worry a little that it is getting too
  easy.

### 7. Caveats

- The save state did not match "played the first five cases". Three
  Couriers was never completed, and Bound Ledgers ran as a placement.
- I set the editor's text directly after the click-and-type failure
  (confusion 1). A real player would have typed, with auto-closing
  brackets. So this run does not test whether auto-close trips up typing
  in multi-line edits.
- I read the field names that the results listed as "not asked for", which
  a player can see. I did not use Hints, so the hint costs are untested.
- I do know GraphQL. I tried to stay in character, but fast success may
  overstate how easy this is for a true newcomer, especially aliases, which
  this save never taught.
- I did not open the Map, Dossiers, Evidence tabs or the training katas.

### 8. Engagement table

| Case                   | Stage              | Score | Hours left         | Already-known actions                    | Surprise                                                     |
| ---------------------- | ------------------ | ----- | ------------------ | ---------------------------------------- | ------------------------------------------------------------ |
| Bound Ledgers          | 1 (only)           | 4     | 16/17              | 1 (submitted the deduction)              | Maputo's director was in the Circle but its books were blank |
| The Paymaster          | 1 (find paymaster) | 4     | 18/24 after travel | 2 (country box, travel order)            | Liechtenstein uses the franc too; "at first hand" mattered   |
| The Paymaster          | 2 (Zurich company) | 4     | 17/24              | 1 (deduction)                            | BRASS_PIPIT back as auditor                                  |
| Lantern Export         | 1 (only)           | 3     | 16/17              | 1 (deduction)                            | The tile crate LIS-0417 in the list                          |
| The Forwarding Address | 1 (Trieste)        | 4     | 19/23 after travel | 2 (country auto-filled, travel)          | Turkey counted as Asia                                       |
| The Forwarding Address | 2 (Istanbul)       | 3     | 18/23              | 2 (typing "Istanbul" as told, deduction) | Decoy IST-0725 to Alexandria (Africa)                        |
| The Registrar's Return | 1 (Porto)          | 4     | 18/22 after travel | 2 (country auto-filled, travel)          | Two identical blue-tile crates, told apart only by currency  |
| The Registrar's Return | 2 (Southampton)    | 4     | 17/22              | 2 (director pre-sorted, deduction)       | GILT_MAGPIE, the name on the locked cases, is the buyer      |

### 9. Notes at each stage end, as written at the time

**Bound Ledgers, stage 1**

- "4. One request and done. Satisfying that the alias trick let me ask three
  ports at once, but it was over almost before it began."
- "Known before doing: submitting the deduction. DAR-0158 was obvious from
  the response. I submitted because it's the only way to close."
- "Surprise: Maputo's director was Parallax too, but its books were blank.
  The director clue alone would have fooled me."
- "Hours: 16 of 17. Didn't matter. Nothing to weigh."
- "Mattered: the aliases putting three ports side by side. Chore: none."
- At the debrief: "Three ports, one query. Dar es Salaam, a stationer
  directed by SABLE_IBIS. Would open the next case right away."

**The Paymaster, stage 1**

- "4. The fragment clicked. I wrote the fields once and they came back at
  every level. Spotting BRASS_PIPIT in Liechtenstein, also on francs but
  second-hand, felt like real detective work. Lost an hour when my edit
  didn't take and the starter went instead. Annoying."
- "Known before doing: the country box offered only Switzerland once I
  picked OPAL_WREN. Filled it in because it was required. The travel order
  too."
- "Surprise: Liechtenstein uses the Swiss franc. 'At first hand' finally
  made sense."
- "Hours: 18 of 24 after the 4-hour flight. There was no alternative to
  weigh."
- "Mattered: opening the second level of associates, which showed the
  decoy. Chore: none."

**The Paymaster, stage 2**

- "4. One query, and a fragment inside a fragment. Felt clever."
- "Known before doing: the deduction."
- "Surprise: BRASS_PIPIT again, auditing Limmat. IRON_FINCH from the Baltic
  Exchange Bureau is the outsider."
- "Hours: 17 of 24. Irrelevant."
- "Mattered: asking director and auditor with the same fragment. Chore:
  none."
- At the debrief: "OPAL_WREN in Zurich, Limmat Holdings, BRASS_PIPIT
  auditing, and M's note 'Two for you. I keep the third.' Opening the next
  case right away. M hooked me."

**Lantern Export, stage 1**

- "3. Solved in one query, which felt good, but there was no tension. The
  fragment saved me writing origin and destination twice, the first time a
  fragment felt practical rather than ceremonial. Mostly reading six rows."
- "Known before doing: the deduction."
- "Surprise: the tile crate from case one is in this company's list.
  Tunisia speaks Arabic, but the crate came from Turkey."
- "Hours: 16 of 17. Irrelevant."
- "Mattered: languages on both ends. Chore: scanning six rows."
- At the debrief: "Alexandria to Beirut, lamp glass hiding the letter book.
  Who is COPPER_KITE? Would open the next case right away."

**The Forwarding Address, stage 1**

- "4. The starter's comments explained the variable well. Felt like a
  proper new tool."
- "Known before doing: the country filled itself in as Turkey. The travel
  order."
- "Surprise: the archive puts Turkey in Asia."
- "Hours: 19 of 23. Didn't weigh anything."
- "Mattered: the continent. Chore: the variable felt pointless with just
  one city so far."

**The Forwarding Address, stage 2**

- "3. Changing one word in the box was neat, but the briefing told me
  exactly what to type, so it was following instructions."
- "Known before doing: typing Istanbul (told to), and the deduction."
- "Surprise: Limmat also had a crate to Alexandria, which the archive puts
  in Africa."
- "Hours: 18 of 23."
- "Mattered: the decoys. Chore: the variable swap itself. Why not just edit
  the query?"
- At the debrief: "Trieste, Istanbul, Porto. 'Nearly home. M.' Opening the
  next case right away."

**The Registrar's Return, stage 1**

- "4. Wrote the variable query from scratch and it worked first time. Proud
  of that."
- "Known before doing: the country auto-filled as United Kingdom. The
  travel order."
- "Surprise: two identical blue-tile crates; only the currency split them."
- "Hours: 18 of 22."
- "Mattered: currency. Chore: none."

**The Registrar's Return, stage 2**

- "4. I had to add director to the query anyway, so 'only change the
  variable' didn't quite hold. GILT_MAGPIE as the buyer was a real jolt.
  That name is all over the locked cases."
- "Known before doing: GILT_MAGPIE was sorted to the top of the box. The
  deduction."
- "Surprise: GILT_MAGPIE. Hekla Stone Yard was also going to Reykjavik,
  with slate."
- "Hours: 17 of 22."
- "Mattered: the director. Chore: none."
- At the debrief: "Tiles go home to Lisbon. GILT_MAGPIE wasn't at the quay.
  'Keep the tiles. I have the receipt. M.' Opening The Receipt right away."

### 10. Best and worst moment

- **Best:** "Seeing BRASS_PIPIT in Vaduz with Swiss francs and realising 'at
  first hand' was a trap I'd just avoided, then seeing the same name as
  Limmat's auditor." On screen: the Paymaster transmission 2 results, with
  the nested known-associates list showing Zurich/Switzerland/Swiss franc
  and Vaduz/Liechtenstein/Swiss franc.
- **Worst:** "Losing an hour because the editor ignored what I typed and
  sent the starter query." On screen: Paymaster results showing only
  codenames for OPAL_WREN, IRON_FINCH and MARBLE_HERON, with the clock at 23
  of 24.
- **Runner-up worst:** the form filling in the country for me, which turned
  the second half of each deduction into a formality.

### 11. Where I would have stopped

I would have played on. The lowest scores were 3, at Lantern Export and
Forwarding Address stage 2. Both were "too easy, I'm only following
instructions", not frustration. If two or three more cases ended in one
transmission with an auto-filled form, that boredom is where I would drift
off.

### 12. The clock

The hours left never made me choose between two things. Every case ended
with 16 to 18 hours unused. Travel costs (3 to 4 hours) were shown but there
was never an alternative to weigh, and I never considered a hint, because
nothing was hard enough. The clock was decoration in these five cases.
