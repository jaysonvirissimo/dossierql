# Fun check, first campaign, run A again, after Milestone 19

| Item     | Value                                                                                                                                    |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Prompt   | The run A prompt, unchanged apart from the last section, which also asks how each stage was filed                                        |
| Build    | `9840aff` with Milestone 19 uncommitted, including the label that named the records it would fill; served by `vite preview` on port 4318 |
| Seed     | none; the player saw clearance 1 and 0 of 26 cases resolved                                                                              |
| Reviewer | A Codex session started in an empty directory outside this repository, operating the ChatGPT in-app browser through Computer Use         |

## Operator notes

- **A new port for a clean save.** The first attempt on port 4317 found
  the first run A's save still in the in-app browser, and stopped at
  preflight as told. Port 4318 served the same build with no saved
  progress.
- **Isolation, as the player reported it.** It typed every query key by
  key, read no source, storage or network traffic, and used its shell
  only to write this report. I could not read its transcript.

## Compared with the first run A

| Measure                                  | First run A                        | This run                                            |
| ---------------------------------------- | ---------------------------------- | --------------------------------------------------- |
| Stage scores                             | 4, 4, 4, 5, 4, 5, 4, 3, 5, 5, 5, 4 | 4, 4, 4, 5, 4, 3, 4, 4, 5, 5, 5, 4                  |
| Actions whose outcome was already known  | 18                                 | 15 filings and rule-outs, plus the P. Okello lookup |
| Boxes chosen by hand on a form           | every stage                        | none                                                |
| Transmissions                            | 13                                 | 12                                                  |
| Hours left at the end of each timed case | 17, 20, 17, 20                     | 17, 21, 17, 20                                      |

The first run counted the choice and the Send of each travel order
separately. Each is now one click, and no box was chosen by hand. The
player filed every stage from a button beside a record in Findings.

## What the run found about the change

1. **The label that named the records marked the answer.** In the
   Luanda stage of _The Vanishing Azulejos_, only the matching transfer
   order offered "Submit with LIS-0417 and NIGHTJAR". The other rows said
   "Fill in the form", and the player read the difference as "practically
   tells me which row the game wants". The label is withdrawn. Every lead
   now reads "Submit as the deduction", and the form says beneath its
   claims what the button does.
2. **The refutation hold came as a surprise.** In _The Guest Register_,
   "Travel to Tanzania (3 hours)" looked ready to send, and the order was
   held until two rivals were ruled out. This was the player's worst
   moment, and the stage fell from 5 to 3. Every lead now says beside its
   button, before the first click, that the other leads are ruled out
   first. The hold, which is the lesson, stays.
3. **An earlier sighting offered travel.** In the third stage of _Three
   Couriers_, the earlier Lilongwe sighting offered "Travel to Malawi".
   It is in the player's records, but it is not a lead. At a stage that
   lists its leads, only those leads now offer the button.
4. **The Lilongwe departure still passes the decision check.** Before
   pressing Travel, the player stated:
   - the lead it favoured;
   - what would change its mind about each rival;
   - why it sent one query rather than paying for a station check.

   As in the first run, the player asked for both clues in one query, so
   no rival stayed in contention.

The player still filed without ruling out the other leads wherever the
case allowed: "the travel button advanced the story without making me
clear the other leads first."

## Reviewer's report

The report follows as the player wrote it.

### 1. Preflight

**Passed.** Assignments showed Clearance 1 at the top right and 0 of 26 cases resolved. The Vanishing Azulejos was “Next in the story.” The Guest Register and Three Couriers were locked. The Borrowed Chronometer and The Quiet Consignee were named as the assessments required to unlock them and had no individual case cards on the initial desk. None of the five had a completed or in-progress marker. The new tab used the separate port the brief specified. I did not reset progress. I read Orientation, returned to Assignments, and opened the first case from there.

### 2. Per-case table

| Case                     | Solved | Transmissions | Hints taken | Solution opened | Hours left | Recorded mode                |
| ------------------------ | ------ | ------------: | ----------: | --------------- | ---------: | ---------------------------- |
| The Vanishing Azulejos   | Yes    |             3 |           0 | No              |    Untimed | Independently, with no hints |
| The Borrowed Chronometer | Yes    |             1 |           0 | No              |         17 | Independently, with no hints |
| The Guest Register       | Yes    |             2 |           0 | No              |         21 | Independently, with no hints |
| The Quiet Consignee      | Yes    |             1 |           0 | No              |         17 | Independently, with no hints |
| Three Couriers           | Yes    |             5 |           0 | No              |         20 | Independently, with no hints |

I sent 12 transmissions. All returned usable results. I never reached the 20-transmission stop. I did not open a solution to get unstuck. The standard Azulejos debrief showed reference commentary automatically after completion, and the debriefs showed reference transmission counts. I spent no hours on hints or field checks.

### 3. Points of confusion

1. **Azulejos 1, briefing and Findings.** I expected to pick a shipment in the Deduction box because those were the instructions. Findings offered “Submit as the deduction” next to every crate, including the two ceramic ones. I read the manifests and used the slate row. The briefing could show the row button as an alternative and say that it sends the same deduction as the form.
2. **Azulejos 2, editor and Documentation.** I knew I needed the destination country but had to find out which records needed braces and what to ask for inside each. I checked City and Country, then used `destination { name country { name borders { name } } }`. The auto-closed braces made the cursor position hard to track when I resumed a partially typed line. Beside a nested field, show a short example of that particular field with its smallest useful selection.
3. **Azulejos 4, Documentation and Findings.** Intake, transfer order, and authorization log all sounded relevant. I checked their descriptions and matched the intake consignee to the consignee on the signed order. Only the matching row offered “Submit with LIS-0417 and NIGHTJAR.” The others said “Fill in the form,” which made the shortcut look like an answer marker. Use a consistent action label across rows or say explicitly what missing choice prevents a row from submitting.
4. **Chronometer 1, Findings.** The barometer for Côte d’Ivoire had a “Submit with” button, just as the correct shipment for Senegal did. I expected that label might mean the row was correct after seeing Luanda. The manifests made it clear I still had to decide. A short line above the results could say that a row button can fill the needed boxes and the archive still checks every claim.
5. **Guest Register 1, Findings, Travel order and case board.** “Travel to Tanzania (3 hours)” looked ready to send. It populated the form, spent no hours, and reported that Mombasa and Maputo were still in contention. I went to the Case tab, used the two free rule-outs, then pressed the same Findings button again. Put “Rule out the other two sightings first” beside the travel button before the first click and give a direct way to open the board.
6. **Guest Register 2, starter and case board.** The starter described checking one cover name at a time. The briefing also said the hotel report was a city sighting, so I queried the city and got the dinner note, its name, and the operative in one answer. The D. Lund card still said my responses held no fact about that lead, although its Rule out button accepted the dinner evidence. Show the contradictory city sighting on that card and mention the city route beside the starter.
7. **Quiet Consignee 1, Documents and briefing.** I had to distinguish the empty consignee on the shipping papers from the consignee on the intake record and the label on the dockside receipt. The field-check instructions made a returned form sound like the expected next step. I queried the shipment and its later records together and found the proof without a returned form. Add one sentence to the briefing explaining that a receipt can name a receiver when the original papers are blank.
8. **Three Couriers 1, briefing and Glossary.** “Alias” sounded like another word for the courier’s cover name. The Glossary example showed that it is a nickname for a result in the response. I used different nicknames for the three records. Put that example next to the starter instruction to ask for all three.
9. **Three Couriers 3, Findings.** A free “Travel to Malawi” button appeared on the bureau sighting from the city I was already in. I compared it with the case board and the note about the bureau, then used the onward lead. Label the current-city result “Earlier sighting here” and omit the travel action for that row.

### 4. Pattern-matching

I never felt I had to send a query I couldn’t explain. I did start leaning on a familiar shape in the long Luanda request, and I again repeated it across the three Lusaka payees. I understood which record each pair of braces opened, but I was looking for the matching closing braces one at a time. The editor cut off two long typing operations. In Luanda I misread an auto-inserted brace as one I had already stepped past and retyped the line in shorter pieces before sending. The game showed how to step across a closing brace, and the brace-counting still took concentration. I did not establish what the punctuation in types such as `[Country!]!` means. I used the adjacent plain-English descriptions.

### 5. What the game taught me

- **The Vanishing Azulejos.** “A query is a list of what I want back. A name like `manifest` gives me one piece of text. A place is another record, so I put braces after it and say what I want from it. I can keep doing that to go from a shipment to its destination to the country to the countries next door. The game can use the same answer again on a later form.”
- **The Borrowed Chronometer.** “I can write that request from nothing if I know where to start. I can ask for the crate contents and for the currency several records down in the same request. One fact alone can fit the wrong crate.”
- **The Guest Register.** “The bit in parentheses tells the archive which city or person I mean. I can pick a city and look through the reports under it. I can follow a name on a report to the person it belongs to. A full list also lets me say a name or language is missing.”
- **The Quiet Consignee.** “I can pick one shipment by its exact ID and ask for several linked records side by side. The empty answer on the shipping papers can sit next to a real answer on the receipt. From there I can ask for the receiving company’s director.”
- **Three Couriers.** “If I want to ask for three different people or companies using the same field, I put a different name and a colon in front of each question. That name is where the answer comes back. A cover name is different. It’s something I can look up to get the sightings or the person behind it.”

### 6. What I remember

The border that Praia didn’t have, the spilled tea, the Near-Namanga-looking wrong lead, and the line about changing kwacha for kwacha stuck with me. The strongest payoff was seeing a story clue turn into a comparison I could check. I would open the next case right away to follow the handler thread. The immediate debrief recollections are recorded in section 13.

### 7. Caveats

This is a single first-time-player simulation. I used the new port’s initial visible state as the evidence of a clean start. The tool opened a new in-app tab and did not expose a private-window control. I did not inspect browser storage. The two triggered Guest Register rule-outs and its blocked initial click show how that route behaved, and I did not test other filing routes for the same answer. I did not test a wrong-city order, a deadline, a hint, or a field check. The P. Okello task tested whether I could write the lookup from scratch. I already knew the mapping from a result returned earlier in this run. Stage transitions are automatic. I recorded the stage notes after the acceptance or travel dispatch and before reading the next stage’s instructions, except for the separately preserved premature note after the blocked Guest Register click.

### 8. The choice of city

#### Before sending to Lilongwe

> I’m about to send the order to Lilongwe, Malawi. The Case clues say the courier crossed a land border out of Tanzania. The Case board says the Zanzibar clerk copied A. Serrano from the courier’s papers and each watcher copied the name they saw. The Travel order spells out both tests. In Findings, SGT-052 is filed under GREY_PETREL, says Lilongwe in Malawi, lists Tanzania among Malawi’s borders, gives A. Serrano, and says the traveler came over the border on the night bus. The newspaper and kwacha are color, not what chooses it. Moroni also says A. Serrano, but its Findings row says the person came off a ferry and Comoros has no land borders. I’d reconsider if the archive showed that the reported sighting was actually on the land route in a country bordering Tanzania. Nairobi has a real-looking road crossing at Namanga and its border list includes Tanzania, but the Findings row says D. Mbeki. I’d reconsider Nairobi if the watcher’s copied name were corrected to A. Serrano and I had a reason to doubt Lilongwe’s match. I looked at the Map tab and the Case board. The map confirmed all three trips cost two hours and did not break the tie. The board mattered because it told me which name to test and showed me the Nairobi field check. I thought about that check. The board says two hours for it and one for a query. The one query I sent already answered both questions, so I won’t pay extra to check Nairobi. At 27 hours left I’ll press Travel to Malawi on the Lilongwe Findings row. That advances the chase, and I already have the facts. The other travel buttons contradict at least one clue, and I’ll skip the free rule-outs unless the game makes me file them.

The order was accepted, cost two hours, and went directly to Lilongwe. Both wrong leads were still in contention when I filed. Lilongwe was the only visible lead that met both tests. The board changed what I queried. The map confirmed that the fares did not distinguish the leads.

#### Before sending to Lusaka

> I’m about to send the order to Lusaka, Zambia. The Lilongwe dispatch said the courier changed money beside the bus station, signed T. Phiri and asked about coaches. The Case briefing says to use that name because the reports are not filed under GREY_PETREL. The Case clues and Travel order say the name must be T. Phiri, the country must border Zimbabwe, and English must be one of its languages. In Findings SGT-051 says T. Phiri, Lusaka, Zambia, Zimbabwe in the border list, and English in the language list. The note about coming in on the bus and asking about banks fits the story. Maputo gives the right name and Mozambique borders Zimbabwe, but the complete languages row omits English. I’d reconsider if the archive showed English among its languages and something made Lusaka doubtful. Dar es Salaam gives the right name, and English is in Tanzania’s list, but Zimbabwe is missing from its borders. I’d reconsider if the archive showed a Zimbabwe land border for the actual country in that sighting and something made Lusaka doubtful. Findings also offers a free trip to Lilongwe, which isn’t one of the three onward leads on the board. It’s the bureau we’re already at, its note says they changed money and signed the book there, and Malawi’s border list lacks Zimbabwe. I’d reconsider only if a new report showed they had gone back there, or the clue about the next country changed. The Case board set out the three onward leads and showed two-hour checks for Maputo and Dar es Salaam. I considered both. The one-hour query got both lists for every city, so I won’t pay two hours for either check. I also checked the map, which showed all three onward fares were two hours. That didn’t change the choice. At 24 hours left I’ll click Travel to Zambia in the Lusaka Findings row. That follows the lead with all three facts and costs the same as the other cities. The previous travel order worked without a round of free rule-outs, and I want to catch up.

The order was accepted and cost two hours. The board identified the three onward leads and the check options. The map confirmed their equal cost. Findings decided the city.

### 9. The lookup from a blank editor

In Lusaka I selected all the editor text, deleted it, and verified the editor was empty. I entered this from memory without reopening or consulting an earlier query.

```graphql
query {
  coverName(name: "P. Okello") {
    name
    operative {
      codename
    }
  }
}
```

That is the first version I typed and the only version I sent. It worked on the first transmission, cost one hour, and returned the cover name P. Okello under **SABLE_IBIS**. I had already seen that pairing in the Guest Register’s Zanzibar City result, where I asked for the names on all the city’s sightings.

### 10. The courier

“I got to Lusaka an hour after GREY_PETREL left the bank off Cairo Road. The cashier still had the slips. I found the tile payment among the three and got the bank to stop it. The debrief said GREY_PETREL wasn’t seen in Lusaka again and the money no longer traveled with them. It felt like a chase between cities, especially when I got to Lilongwe and found a different name to follow. At the end I had to settle for stopping the money. I still wanted to know who the handler was.”

### 11. The risk

“The button showed two hours for each of the wrong onward cities, the same as the right one. If the game let me take a wrong trip, that was two hours I could have spent following the real lead, and I might still have needed time to correct it. The payment clears when the clock runs out. I don’t know whether a wrong order would have been refused before charging me. I thought about sending the Nairobi station and then about the checks in Maputo and Dar es Salaam. Each was two hours, and a query was one. My queries gave me the lists and copied names I needed, so I didn’t order a check. The Namanga report being plausible made me want to figure out which watcher really saw the courier. Once the dispatch said the courier had left Lilongwe under a different name, I wanted to catch up.”

### 12. Engagement table

**15 known-outcome filings**, compared with the 18 reported for run A. I counted 12 successful stage-ending filings and three successful Guest Register rule-outs, all of which I expected to succeed from facts I had already read. The extra Okello transmission makes **16 known-outcome actions**. The first Guest Register travel click was blocked and its actual outcome surprised me. It is outside both totals. I made no manual form selections.

| Case            | Stage               | Keep going | Hours left | Known-outcome actions | Surprise                                                                      |
| --------------- | ------------------- | ---------: | ---------: | --------------------: | ----------------------------------------------------------------------------- |
| Azulejos        | 1. Slate crate      |          4 |    Untimed |                     1 | A result row filed the deduction                                              |
| Azulejos        | 2. Border           |          4 |    Untimed |                     1 | A shipment record led all the way to a country’s neighbors                    |
| Azulejos        | 3. Angola order     |          4 |    Untimed |                     1 | Prior queries were enough for travel                                          |
| Azulejos        | 4. Luanda transfer  |          5 |    Untimed |                     1 | Only the matching order offered a direct Submit                               |
| Chronometer     | 1. Genoa deduction  |          4 |         17 |                     1 | The barometer also offered a direct Submit                                    |
| Guest Register  | 1. Hotel sighting   |          3 |         22 |                     3 | The first Travel click was blocked by rule-outs                               |
| Guest Register  | 2. Dinner guest     |          4 |         21 |                     2 | The city query bypassed separate Lund lookups                                 |
| Quiet Consignee | 1. Plates           |          4 |         17 |                     1 | Two later records named the receiver missing from the shipping papers         |
| Three Couriers  | 1. Courier identity |          5 |         28 |                     1 | Each decoy matched exactly one clue                                           |
| Three Couriers  | 2. Lilongwe         |          5 |         25 |                     1 | Both plausible alternatives failed a different test, and the courier had gone |
| Three Couriers  | 3. Lusaka           |          5 |         22 |                     1 | The old Lilongwe sighting still offered free travel                           |
| Three Couriers  | 4. Bank payment     |          4 |         20 |                     2 | MARBLE_HERON was the director and the courier had already left                |

### 13. My notes at each stage end

> Azulejos 1 — 4/5. I want to see what separates the two ceramic shipments. I filed the slate crate after reading its manifest and expected it to pass. I did that so customs would cross it off. I expected a choice in the form and was surprised the Results row could file it immediately. No clock. Asking for manifests made the discovery; filing it was quick.

> Azulejos 2 — 4/5. Now I know it is the Angola shipment, and I want to see what customs can do. I filed Praia knowing Cabo Verde had no borders, because the stage wanted me to rule it out. I was surprised the archive gave me a whole country’s neighbors off a crate record. No clock. Opening the destination, country and borders in the same request made the clue work. Typing all the braces on one line was the fiddly part.

> Azulejos 3 — 4/5. I want the payoff. I clicked Travel to Angola knowing which crate and country were right, to put the earlier work to use. I was pleasantly surprised that the briefing said I could reuse the earlier answers. No clock. There was no new GraphQL step. Re-entering the two facts would have felt like work, but the result button did it.

> Azulejos 4 — 5/5. The Parallax Freight name matched LUA-012, and the signer was NIGHTJAR. I filed that triple expecting it to pass because I could trace each bit to the same crate. The one result with a Submit button next to other results with Fill in the form surprised me. That practically tells me which row the game wants. No clock. Getting the intake label and the two signatures made the story. Looking up field names in five foldouts and checking the braces was the work.

> Azulejos debrief — Blue tiles, a slate decoy, an island with no land border, and NIGHTJAR’s name on the order with the same company as the label. I’d open the next one right away. I want to know whether I can do it without instructions.

> Chronometer 1 — 4/5. I’d keep going because I wrote a request from scratch and it worked. I submitted GEN-0211 with Senegal expecting it to pass. It was the only real chronometer with the right currency and I wanted to pass the assessment. I was surprised the barometer row also said Submit with Côte d’Ivoire. The button doesn’t mean the whole answer is right. I had 17 hours left. I put the currency and the manifests in one request to spend one hour rather than two. Following the nested path made the buyer’s cable useful. Looking up another name field was a small chore.

> Chronometer debrief — Two real chronometers, two names for the CFA franc, and one match in Dakar. I’d open the next case right away. The clues really did narrow the answer and the clock didn’t feel punishing.

I initially wrote the following after the first Tanzania click. The click did not advance the stage, and the 22 hours in the note was my expected balance at that point. I left the note as written and recorded the actual stage end separately.

> Guest Register 1 — 4/5. I wanted to see who NIGHTJAR was meeting. I filed Zanzibar City knowing Calloway was on the list and Tanzania had Swahili. I went straight there because ruling out the other two would only make the board repeat what I knew. I was surprised the same cover name showed up in two hotels. I had 22 hours left. I saw the three-hour fare, but every option cost the same, and the free rule-outs didn’t compete for hours. Asking for the complete cover-name list and the languages mattered. The long string of braces took attention.

> Guest Register 1, actual stage end — 3/5. The first Travel click had only filled the form and told me both rule-outs were required. I went to the board, ruled out Mombasa because Brandt wasn’t in the file, ruled out Maputo because the language list lacked Swahili, and pressed the same travel button again. I already knew both rule-outs and expected the second travel click to go through. I did all three to get to the next stage. The mandatory paperwork after an apparently direct travel button was the surprise. I had 22 hours left. The free rule-outs changed the sequence, not my spending. The query’s two comparisons mattered. Registering the already settled comparisons felt like a chore.

> Guest Register 2 — 4/5. I wanted to see what the conversation in the register led to. I ruled out D. Lund and submitted Dr. Lund with MARBLE_HERON. I already knew both answers from the dinner note and its attached name, and I filed them to finish. I was surprised I could start with the city sightings instead of checking both versions of Lund. I had 21 hours left. I chose one city request over separate lookups, partly for the hour and partly because I wanted to see the actual dinner note. Matching that note to the registry was the good part. Clicking to rule out D. Lund was paperwork.

> Guest Register debrief — A wrong surname in Mombasa, the right surname in the wrong language in Maputo, and a tea-stained register whose dinner guest turned out to be MARBLE_HERON. I would open the next case right away, despite the extra rule-outs. I want to see what this group is doing.

> Quiet Consignee 1 — 4/5. I wanted to see where Meridian Freight led. I submitted Meridian Freight and PEWTER_SWIFT knowing the label and director lined up, because that was the assessment. I was surprised that the blank on the shipping papers really did come back empty while two later records named the receiver. I had 17 hours left. I asked for several records at once to save hours. I didn’t spend hours on a field check because the label and director were already in my answer. The query that followed the label to the director was the story. Reading through all the different kinds of consignee was the chore.

> Quiet Consignee debrief — Forwarding sent the plates. Freight received them. The blank on the original papers sent me looking for the label, and PEWTER_SWIFT was under the company. I’d open the next one right away. The paperwork finally told a little story.

> Three Couriers 1 — 5/5. I wanted to find out where GREY_PETREL went. I submitted that name expecting it to pass because only that file had both the Circle and MARBLE_HERON. I did it to start following the courier. I was surprised the two other files each matched exactly one clue. I had 28 hours left. I used three nicknames in one request instead of three hourly requests. Choosing the response names made the three dossiers easy to compare. Typing the same fields three times was the chore.

> Three Couriers 2 — 5/5. I want to catch up because the courier got out ahead of me and changed names. I filed Lilongwe knowing the papers and the border both matched, to follow them. I was surprised that the matching name in Moroni and the convincing border story in Nairobi were both traps, and that arriving did not end the chase. I had 25 hours left. I spent one on a query instead of two on the check and then spent two on travel. Asking for both the copied name and the borders decided the route. The travel button advanced the story without making me clear the other leads first.

> Three Couriers 3 — 5/5. I want to find out what the courier did at the banks. I sent the Lusaka order expecting it to pass because its report checked every box. I did it to catch up. I was surprised the free Lilongwe result was the very sighting I’d just come from and the game still offered Travel on it. I had 22 hours left. I chose one hour for a query over two hours for either station check, then spent two traveling. Starting from the name the courier actually used, instead of the codename, was the part of the query that mattered. Writing out the border and language branches again took some patience.

> Three Couriers 4 — 4/5. I’d keep playing to find out who the handler is. I sent the P. Okello lookup expecting SABLE_IBIS because I had seen that pairing in the Zanzibar results earlier. I sent it anyway to see whether I could write the lookup myself from a blank editor. I filed Kafue Ceramics Trust expecting acceptance because only its country and director satisfied both clues. I did that to stop the payment. I was surprised by MARBLE_HERON showing up again as its director, and a little disappointed that GREY_PETREL was already gone. I had 20 hours left. I used one payment query instead of three, although I had enough hours for either. Following each payee to a country and a director enabled the bank decision. The extra Okello lookup was good practice but didn’t help stop the payment. Typing the three company branches was the chore.

> Three Couriers debrief — I remember the matching name on the ferry that couldn’t have crossed a land border, the Nairobi report with a different name, and GREY_PETREL leaving just before both arrivals. The kwacha-for-kwacha line made me laugh. The bank stopped the payment, and I still don’t know who the handler is. I’d open the next case right away to see if that thread goes anywhere.

### 14. The best and the worst moment

- **Best, the Lilongwe decision and arrival.** “Findings showed the right name on the wrong ferry and the right border with the wrong name. I could point to both parts of the answer before pressing Travel. Then the Lilongwe dispatch told me the courier had changed names and already left. That was when I really wanted to follow.”
- **Worst, the first Tanzania click.** “I pressed Travel to Tanzania in Findings after noticing the one name and city that fit. The clock stayed at 25 and the form said I couldn’t go until I filed two separate rule-outs. I’d already settled both. It felt like the game made me do the same bit twice.”

### 15. Where I would have stopped

“I would have played on. The closest I came to losing interest was the Guest Register’s blocked travel click. I could see the two free rule-outs and the promised hotel register was enough to carry me through.”

### 16. The clock

Yes. The price changed what I chose in both Three Couriers travel stages. I sent one one-hour query per stage instead of paying two hours for a station check, because the query could answer both tests for every lead. I also bundled related facts or aliased record lookups into one transmission in the timed cases. The equal fares did not decide either courier destination. Travel drew down the budget, and the 20 hours remaining at the bank kept the deadline well out of reach.

### 17. How I operated the page

I used Codex Computer Use (`cua_repl`) with the ChatGPT in-app browser on `http://localhost:4318/`. I used the page’s accessibility tree to read visible content and locate controls. I clicked into the query editor, selected all when replacing a request, and sent individual keystrokes using the browser’s sequential keypress operation. I checked the visible editor before each Transmit click. I never pasted a query or set the editor value directly. I held stage notes and decision notes in memory until writing this file.

| Case and stage    | Buttons used and where                                                                                                                                                                                                                | Form box selected by hand |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Azulejos 1        | “Submit as the deduction: LIS-0486” beside the slate crate in Results → Findings                                                                                                                                                      | No                        |
| Azulejos 2        | “Submit as the deduction: LIS-0522” beside the Praia crate in Results → Findings                                                                                                                                                      | No                        |
| Azulejos 3        | “Travel to Angola: LIS-0417” beside the Luanda crate in Results → Findings                                                                                                                                                            | No                        |
| Azulejos 4        | “Submit with LIS-0417 and NIGHTJAR: LUA-012” beside the matching transfer order in Results → Findings                                                                                                                                 | No                        |
| Chronometer 1     | “Submit with Senegal: GEN-0211” beside the Dakar shipment in Results → Findings                                                                                                                                                       | No                        |
| Guest Register 1  | “Travel to Tanzania (3 hours): SGT-031” in Results → Findings, which first filled the form and blocked departure. “Rule out (free)” on the Mombasa and Maputo case-board cards. The same Findings travel button then filed the order. | No                        |
| Guest Register 2  | “Rule out (free)” on the D. Lund case-board card, then “Submit with MARBLE_HERON: Dr. Lund” beside the dinner report’s cover name in Results → Findings                                                                               | No                        |
| Quiet Consignee 1 | “Submit with PEWTER_SWIFT: Meridian Freight” beside the label consignee on the unloading receipt in Results → Findings                                                                                                                | No                        |
| Three Couriers 1  | “Submit as the deduction: GREY_PETREL” beside the operative’s result in Results → Findings                                                                                                                                            | No                        |
| Three Couriers 2  | “Travel to Malawi (2 hours): SGT-052” beside the Lilongwe sighting in Results → Findings                                                                                                                                              | No                        |
| Three Couriers 3  | “Travel to Zambia (2 hours): SGT-051” beside the Lusaka sighting in Results → Findings                                                                                                                                                | No                        |
| Three Couriers 4  | “Submit as the deduction: Kafue Ceramics Trust” beside the payee in Results → Findings                                                                                                                                                | No                        |

Outside the rendered game, I used the supplied brief from this conversation and the browser tool’s interface and instructions. I did not open any other page or site for the retry, read any files, or inspect page source, hidden DOM attributes, browser storage, or network traffic. The only shell operation for the retry created this new report directory, wrote this Markdown file, and checked that the write produced a nonempty file.
