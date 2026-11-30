# Fun check, first campaign, run B again, after Milestone 19

| Item     | Value                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Prompt   | The run B prompt of the [fun check](../fun-check.md), with the line on typing queries key by key        |
| Build    | `9840aff` with Milestone 19 uncommitted, served by `vite preview`, in a fresh, isolated browser context |
| Seed     | A completion of each of cases 1–5; the header showed clearance 3 and 5 of 26 cases resolved             |
| Reviewer | `dossierql-tester` agent, which can use only browser tools                                              |

## Operator notes

- **The seed fix worked.** _Bound Ledgers_ ran as an ordinary case, not a
  placement.
- **Transcript check.**
  - The reviewer typed every query key by key.
  - It used `fill` only on three dropdowns: one country, one shipment and
    one director.
  - It never navigated away from the preview.
  - It read no page source, storage or network traffic.
  - One attempt to save a snapshot to a file was refused, and nothing was
    written.
- **Point of confusion 2 is fixed in the same change.** On a form with more
  than one box, the button now says which records it would put in the
  others, for example "Submit with MARBLE_HERON". It says "Fill in the form"
  when a box is still open. No reviewer has seen this label yet.
- **Point of confusion 8** repeats the snapshot tool's misreading, closed in
  `133b495`. No action.

## Compared with the first run B

| Measure                                               | First run              | This run               |
| ----------------------------------------------------- | ---------------------- | ---------------------- |
| Stage scores                                          | 4, 4, 4, 3, 4, 3, 4, 4 | 4, 4, 4, 4, 4, 3, 4, 4 |
| Actions whose outcome was already known               | 13                     | 9                      |
| … a box that offered only the answer, or put it first | 4                      | 0                      |
| … submitting a settled deduction                      | 5                      | 5                      |
| … sending a settled travel order                      | 3                      | 3                      |
| … a value the briefing dictated, or a resend          | 1                      | 1                      |
| Hours left at the end of each case                    | 16, 17, 16, 18, 17     | 16, 18, 16, 18, 17     |

## What changed

- **The form no longer decides.** No box steered the reviewer to the
  answer.
- **Each filing is now one click.** "A one-click 'Travel to Turkey (3
  hours)' button on the result row" was one of the reviewer's surprises.
  The submits and travel orders are still counted as known, because the
  reviewer knew the outcome before pressing. What remains is that one
  click, which closes the stage.
- **Lantern Export rose from 3 to 4.** The low point moved to the
  dictated variable swap in _The Forwarding Address_. That is a lesson
  problem, not a filing problem.
- **No guessing.** The reviewer never filed a lead it had not already
  settled.

The first run's complaint about the form deciding for it does not recur.
The new complaint is the opposite one, that the reviewer did not know
what the one-click button would do. The change to the label answers it.

## Reviewer's report

The report follows as the reviewer wrote it.

### 1. Preflight

- The top right showed **Clearance 3**.
- Bound Ledgers was marked "Next in the story", not completed or in progress.
- The Paymaster and The Forwarding Address were locked. Lantern Export and The Registrar's Return were not listed as cards; each appeared only as the assessment named in a lock message.
- The five cases before these were "Completed independently". The Training Range showed 0 of 1 kata passed.
- I did not read the Orientation. This person had already played five cases and did not need it.

### 2. Per-case table

| Case                   | Solved | Transmissions    | Hints | Solution viewed | Hours left | Completion mode recorded                                        |
| ---------------------- | ------ | ---------------- | ----- | --------------- | ---------- | --------------------------------------------------------------- |
| Bound Ledgers          | Yes    | 1                | 0     | No              | 16 of 17   | "independently, with no hints" (clearance 4, Senior Clerk)      |
| The Paymaster          | Yes    | 2 (+1 trip, 4 h) | 0     | No              | 18 of 24   | "independently, with no hints"                                  |
| Lantern Export         | Yes    | 1                | 0     | No              | 16 of 17   | "independently, with no hints" (clearance 5, Assistant Analyst) |
| The Forwarding Address | Yes    | 2 (+1 trip, 3 h) | 0     | No              | 18 of 23   | "independently, with no hints"                                  |
| The Registrar's Return | Yes    | 2 (+1 trip, 3 h) | 0     | No              | 17 of 22   | "independently, with no hints" (clearance 6, Analyst)           |

Every query I sent was accepted. No request came back with an error.

### 3. Points of confusion

1. **The editor did not take my typing.**
   - Where: The Paymaster, stage 1, terminal editor holding the long starter query with comments.
   - What happened: I clicked the editor, selected all and typed. Nothing changed in the editor, and the spaces I typed scrolled the page down. It happened twice. In editors holding short text, clicking worked.
   - What I did: I turned the Vim keybindings switch on and off, then pressed Tab to reach the editor.
   - What would have helped: clicking anywhere in the editor box should put the cursor in it, even when the starter text is long and scrolls. This may be partly how my tool clicks (see Caveats).
2. **I did not know what "Submit as the deduction: X" would do.**
   - Where: the button on each result row, in Bound Ledgers and in later cases.
   - What happened: on Bound Ledgers, one click submitted the deduction and closed the case, with no step to confirm. In Registrar's Return stage 2 the form had two boxes. I could not tell whether that button would also fill the director box, or would submit with it blank.
   - What I did: I filled both boxes by hand and used Submit deduction.
   - What would have helped: on forms with more than one box, a label such as "Choose X and submit now". Or make the button fill only the shipment box.
3. **"Not yet identified" in the evidence.**
   - Where: Bound Ledgers debrief, "How you cracked it".
   - What happened: one line read "inspection 2, not yet identified". It sounded as if something about the inspection was still unproven, yet the case had been accepted.
   - What I did: I ignored it.
   - What would have helped: wording such as "an inspection report (you did not ask for its id)".
4. **Which fact proves what a crate holds?**
   - Where: Registrar's Return, the evidence for both stages.
   - What happened: Bound Ledgers taught that the papers (`manifest`) cannot show what is inside, and that the customs finding can. In Registrar's Return the clue says "Customs describes glazed ceramic tiles". Yet the archive proved "The shipment holds the glazed blue tiles" from the `manifest`, not from the finding.
   - What I did: nothing. My query happened to ask for both fields.
   - What would have helped: use the inspection finding as the evidence here, or make the claim say "declared as".
5. **The point of variables never showed.**
   - Where: The Forwarding Address, stage 2.
   - What happened: after the trip, the query stayed in the editor. Changing "Trieste" to "Istanbul" in the JSON box took exactly the effort that changing it inside the query would have. The briefing says the operation "can be sent again… with a different value", but the case never shows why that beats editing the query.
   - What I did: followed the instruction.
   - What would have helped: one sentence in the debrief or concept card on why it matters. For example, the same saved operation is sent unchanged by a program and only the values differ, and text in JSON needs no escaping inside the query. Or a case where the city has to change in several places in the query.
6. **Is the operation name required?**
   - Where: The Forwarding Address, the starter query `query Departures($city: String!)`.
   - What happened: the starter comment explains the three parts of `$city` but says nothing about the word `Departures`. The glossary entry for "operation" says you _can_ name one. It does not say whether a query with variables must have a name.
   - What I did: I copied the name without knowing whether it was required.
   - What would have helped: one comment line in the starter, such as "Departures is a name you choose; [required/optional] when you declare variables."
7. **Who is COPPER_KITE?**
   - Where: Lantern Export debrief.
   - What happened: the outcome says COPPER_KITE sent word, and I did not recognise the name from these five cases.
   - What I did: nothing.
   - What would have helped: a few words saying who COPPER_KITE is.
8. **The form's dropdowns and their options read as "disabled".**
   - Where: the Deduction and Travel order forms in every case.
   - What happened: the accessibility tree lists every option as "disableable disabled", even the ones I could choose. Choosing them worked.
   - What I did: chose them anyway.
   - What would have helped: correct disabled state in the accessibility tree. A screen-reader user would think the choices were unavailable.

### 4. Pattern-matching

- Understanding never fully gave way.
- The closest moment was The Forwarding Address. I copied `query Departures($city: String!)` from the starter. I understood `$city` and why its type is `String!`, because the starter says the type is copied from the documentation. I did not understand the role of `Departures` and copied it as a shape.
- In The Registrar's Return I wrote the variable form from memory, again copying `Departures`.
- Aliases and fragments felt understood. I wrote nested fragments (`Firm` spreading `Person`) without a model to copy.

### 5. What the game taught (in this person's words)

- **Bound Ledgers:** "Put a name and a colon in front of a field, and you can ask for the same field three times in one request with different arguments. I got all three ports for one hour. It also reminded me that what the papers say is not what customs found."
- **The Paymaster:** "A fragment is a named bundle of fields for one type of record. I write it once after the query, as `fragment Name on Type { ... }`, and drop it in wherever that type appears with `...Name`. It can't call itself, so to go deeper I open each level myself, such as associates of associates. One fragment can use another."
- **Lantern Export:** "If two places in a query hold the same kind of record, here a shipment's origin and destination cities, one fragment covers both."
- **The Forwarding Address:** "A variable is a `$name` declared at the top with its type, used where the value goes, and filled in from a JSON box. To ask about another city I change the JSON, not the query. I'm not sure why that's better than just changing the word."
- **The Registrar's Return:** "The same as the previous case. The debrief told me that asking for the director up front would have meant changing only the variable. That made the idea click a little more: write the query once, then only change values."

### 6. What I remember

- **Stood out:**
  - The decoy in The Paymaster. BRASS_PIPIT is in Liechtenstein, which also uses Swiss francs, but is an associate only at second hand, and the clue says "at first hand". He then turns up again as Limmat's auditor.
  - The notes signed "M": "Two for you. I keep the third", "Nearly home", then "Keep the tiles. I have the receipt."
  - The tiles going home to Lisbon, and the registrar counting them twice.
  - The original Lisbon tile shipment showing up in Lantern Export's list.
- **Would play on:** yes. "Last file: The Receipt" is waiting, and I would open it right away.

### 7. Caveats

- Every case was solved on the first try, so this run shows nothing about error messages, hints or recovering from mistakes.
- Hints were never opened, so their costs and wording were not tested.
- Some of what this person knew (for example, that Istanbul straddles two continents, and where Liechtenstein is) is school geography. Domain knowledge about GraphQL may still have leaked into how fluent my queries were. I wrote multi-field queries quickly, and a real newcomer may have needed more than one try.
- The editor focus problem (point 1) may come from how the automation clicks the centre of a tall, scrolling element. A human clicking a visible line may not see it.
- I did not try the katas, the Orientation, the Map, the Dossiers or the Evidence tab.

### 8. Engagement table

| Case                   | Stage              | Score | Hours left            | Already-known actions                 | Surprise                                                                                              |
| ---------------------- | ------------------ | ----- | --------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Bound Ledgers          | 1                  | 4     | 16                    | 1 (submit)                            | The result-row button submitted at once; Maputo's consignee was also Parallax, so both clues mattered |
| The Paymaster          | 1 (find paymaster) | 4     | 19 (after a 4 h trip) | 1 (travel)                            | A second stage appeared; travel cost 4 hours                                                          |
| The Paymaster          | 2 (company)        | 4     | 18                    | 1 (submit)                            | BRASS_PIPIT reappears as the auditor                                                                  |
| Lantern Export         | 1                  | 4     | 16                    | 1 (submit)                            | The original Lisbon tile crate is in Lantern's list                                                   |
| The Forwarding Address | 1 (Trieste)        | 4     | 19                    | 1 (travel)                            | A one-click "Travel to Turkey (3 hours)" button on the result row                                     |
| The Forwarding Address | 2 (Istanbul)       | 3     | 18                    | 2 (resend with the new value; submit) | Lantern Export's lamp-wick crate showing up again                                                     |
| The Registrar's Return | 1 (Porto)          | 4     | 18                    | 1 (travel)                            | Two shipments with the same tiles; only the currency told them apart                                  |
| The Registrar's Return | 2 (Southampton)    | 4     | 17                    | 1 (submit)                            | GILT_MAGPIE, a name from the case list, directs the buyer                                             |

### 9. My notes at each stage end (verbatim, in order)

**Bound Ledgers, stage 1:** "4. I wrote the whole thing from a blank editor and it came back clean, three ports side by side, and the answer jumped out. Satisfying, but over in one transmission, so I barely felt the 17 hours. Already-known action: clicking submit on DAR-0158; I was sure. Surprise: the button on the result row submitted straight away, no confirm. Also Maputo's consignee was a Parallax man too, so I really did need the handwritten-ledgers finding. Hours: 16 left; didn't weigh anything. Mattered: the inspection finding. Chore: typing the same consignee-director-organization block three times. I can see why fragments come next."

**The Paymaster, stage 1:** "4. The fragment clicked: write the fields once and use three dots wherever an operative opens. I actually checked 'at first hand' and caught BRASS_PIPIT, who is in Liechtenstein with francs too but is only an associate of an associate. That felt like detective work. Already-known: the travel order; I was confident. Surprise: the case kept going after the trip, and the trip cost 4 hours. Also the editor wouldn't take my typing at first, which was annoying. Hours: 19; no trade-off. Mattered: the second level of associates, because that's where the decoy was. Chore: getting the cursor into the editor."

**The Paymaster, stage 2:** "4. A fragment inside a fragment worked the first time and I felt clever. Already-known: the submit. Surprise: BRASS_PIPIT again, as Limmat's auditor, so the story hangs together. Hours: 18; no weighing. Mattered: the auditor field. Chore: nothing."

**Lantern Export, stage 1:** "4. Origin and destination are both cities, so one fragment for both was obvious, and the languages list made the answer easy to read. Already-known: submitting ALX-0301. Surprise: the Lisbon tile crate from my very first case is in Lantern's list. Hours: 16; no weighing. Mattered: languages on both ends. Chore: none."

**The Forwarding Address, stage 1:** "4. The comments in the starter explained the three parts of a variable clearly. Already-known: the travel. Surprise: a one-click travel button right on the result row. Hours: 19; no weighing. Mattered: continent, because Uetliberg's crate also went to Istanbul and only the consignee told them apart. Chore: declaring $city felt like ceremony when I'd just typed Trieste anyway."

**The Forwarding Address, stage 2:** "3. I changed one word in a JSON box and sent it. It felt like a click, not a puzzle. The query was still sitting in the editor, so I couldn't feel what the variable saved me. Already-known: resending (I knew it would work) and the submit. Surprise: Lantern's lamp wick crate again. Hours: 18; no weighing. Chore: the variable step itself."

**The Registrar's Return, stage 1:** "4. Writing the variable version from scratch proved to me that I'd learned it. Two crates had the same tiles, so the pound decided it. Already-known: the travel. Surprise: the decoy tile crate going to Rotterdam. Hours: 18; no weighing. Mattered: currency. Chore: none."

**The Registrar's Return, stage 2:** "4. I had to add the director and change the city, and it worked first time. Already-known: the submit. Surprise: GILT_MAGPIE is behind the buyer, a name I'd seen in the locked case descriptions. Hours: 17. Mattered: consignee, then director. Chore: retyping the whole query to add one field."

**Debriefs:**

- Bound Ledgers: "Dar es Salaam, handwritten account books, Msasani Stationers, SABLE_IBIS. Open next right away."
- The Paymaster: "OPAL_WREN in Zurich; Limmat Holdings frozen; a note from M: two for you, I keep the third. Right away."
- Lantern Export: "Alexandria to Beirut, lamp glass, the letter book under the straw. Right away."
- The Forwarding Address: "Trieste, Istanbul, Porto, machine parts, 'Nearly home. M.' Right away."
- The Registrar's Return: "Porto, Southampton, Reykjavik; the tiles go home; GILT_MAGPIE wasn't at the quay; 'I have the receipt.' I'd open The Receipt right away."

### 10. The best and the worst moment

- **Best:** "Seeing BRASS_PIPIT in Vaduz with Swiss francs and realising he was a trap, because he's only my target's associate's associate."
  - On screen: The Paymaster findings, with three levels of operatives and the currency rows.
- **Worst:** "Typing a whole query and watching the page scroll instead, because the editor never got my keystrokes." The runner-up: Forwarding Address stage 2, where the lesson was changing one word in a JSON box.
  - On screen: the Glossary tab and the form after the page had scrolled down, and the editor still holding the starter query.

### 11. Where this person would have stopped

Nowhere. They would have played on. Interest dipped only at Forwarding Address stage 2, to a 3.

### 12. The clock

The hours never made this person choose. Every case finished with 16 to 18 hours left. Trips (3 to 4 hours) were taken without thinking twice, and no hint was ever weighed against a transmission.

### 13. How I operated the page

- **Typing:** I typed every query and every variables JSON key by key, with type_text into the focused editor. I selected all with Meta+A before replacing text. I never set the editor's value directly.
- **Focusing the editor:** where clicking did not focus the editor (The Paymaster stage 1, and as a precaution in The Forwarding Address stage 1), I toggled the Vim keybindings switch on and off and pressed Tab to reach the editor.
- **Forms:** I used fill() only on the dropdowns of the Travel order and Deduction forms (Paymaster country; Registrar's Return shipment and director).
- **What I looked at:** only the rendered page, through accessibility-tree snapshots and screenshots. The snapshots also show link URLs, all within the game's `#/` routes. I did not read page source, scripts, network traffic, storage or cookies.
- **One stray action:** I once tried to save a snapshot to a scratchpad file. It was refused, and nothing was written.
