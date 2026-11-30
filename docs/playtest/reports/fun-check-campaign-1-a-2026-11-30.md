# Fun check, first campaign, run A: cases 1–5

| Item     | Value                                                                                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prompt   | [Novice walkthrough](../novice-walkthrough.md), the Three Couriers half of the [decision check](../decision-check.md), and the [fun check](../fun-check.md) |
| Build    | `1a5a3b8`, served by `vite preview` on this machine                                                                                                         |
| Seed     | none; the player saw clearance 1 and 0 of 26 cases resolved                                                                                                 |
| Reviewer | A Codex session started in an empty directory outside this repository, operating the ChatGPT in-app browser through Computer Use                            |

## Operator notes

- **Why Codex.** The safeguards stopped two Claude reviewers on this run
  (see the [discovery report](fun-discovery-2026-11-30.md)). This run comes
  from a different model than run B. Where the two runs agree, the finding
  is stronger than it would be from one model.
- **The prompt.** It is the run A prompt with two changes. The opening says
  how to open the page, because the player had no page id. The end adds an
  instruction to write the report to a file and to say how the page was
  operated.
- **Isolation, as the player reported it.**
  - It typed every query key by key, using the editor's closing characters.
  - It read no source, storage or network traffic.
  - It used its shell twice: once to read the pasted prompt, and once to
    write this report.
  - It could not confirm that the in-app browser used a fresh profile. The
    game showed a clean save at preflight.
  - I could not read its transcript, so these points rest on its own
    account.
- **Point of confusion 2** says the accessibility tree marked every option
  disabled. Commit `133b495` closed the same report from earlier agents as
  a misreading of their snapshot tools. A browser test checks that the
  options are enabled. No action.

## Reviewer's report

The report follows as the player wrote it.

### 1. Preflight

The top-right badge showed **Clearance 1**. Assignments said **0 of 26 cases resolved**. The Vanishing Azulejos was marked “Next in the story.” I expanded Placement to check The Borrowed Chronometer and The Quiet Consignee. Both were offered as placement attempts. The Guest Register and Three Couriers were locked behind assessments. None of the five showed a completion or in-progress mark.

The run used a newly opened tab in the chat’s in-app browser. Its visible game state passed preflight. Chrome’s native controls were unavailable, so I could not independently verify that the in-app tab used a fresh browser profile or private window. I read the optional Orientation and skipped the Training Range. Orientation’s Chile request and result gave me a concrete example to work from.

### 2. Per-case results

| Case                     | Solved | Transmissions sent | Hints taken | Solution viewed during play | Hours left | Completion mode recorded     |
| ------------------------ | ------ | -----------------: | ----------: | --------------------------- | ---------- | ---------------------------- |
| The Vanishing Azulejos   | Yes    |                  3 |           0 | No                          | Untimed    | Independently, with no hints |
| The Borrowed Chronometer | Yes    |                  1 |           0 | No                          | 17 of 18   | Independently, with no hints |
| The Guest Register       | Yes    |                  3 |           0 | No                          | 20 of 26   | Independently, with no hints |
| The Quiet Consignee      | Yes    |                  1 |           0 | No                          | 17 of 18   | Independently, with no hints |
| Three Couriers           | Yes    |                  5 |           0 | No                          | 20 of 29   | Independently, with no hints |

The fifth case’s count includes the requested P. Okello lookup. The debriefs show reference solutions after resolution. No case reached the 20-transmission stop condition.

### 3. Points of confusion

1. **The Vanishing Azulejos, stage 1, briefing and Deduction.** “Identify the shipment whose contents cannot be the tiles” made me reread the objective. A stolen-tile case made me expect to identify what to hold. The actual form asked for something to set aside. I followed the manifest and submitted the slate crate. Put “Rule out one crate: find the shipment whose contents aren’t ceramic” in the objective so it matches the form.
2. **The Vanishing Azulejos, stage 1, shipment selector with the accessibility tool.** The selector was enabled after the query, but the tree represented every option as disabled, even the three crate IDs. I could select the slate crate using the arrow keys and Enter. I’d check how the options are exposed to assistive technology and keep the reason text on the placeholder.
3. **The Vanishing Azulejos, stage 2, Documentation.** I understood that I needed the destination’s borders, but I had to open Shipments, City and Country separately to learn the names and follow the return types. I got there a link at a time. Make each return type jump to its documentation entry so I can follow the route while drafting.
4. **The Vanishing Azulejos, stage 3, Findings and Travel order.** I clicked “Choose LIS-0417 on the form” expecting to choose the shipment. It also filled Angola. I checked both boxes before sending. Show “Use LIS-0417 and Angola” when the shortcut can fill the full order.
5. **The Guest Register, stage 2, starter editor and Deduction.** The starter said to ask which operative uses the name and which sightings give it. I asked for Dr. Lund, the operative and the sighting’s city. Finding Dr. Lund in Zanzibar felt like the answer until I read that the form specifically needs the dinner note. I sent another query with the note and the name the guest gave. Put that proof requirement in the starter comment, or put the precise claim beside the editor.
6. **The Quiet Consignee, sole stage, briefing and field-check workflow.** The briefing describes how to get a field check by first sending a deduction with partial proof. I wasn’t sure whether that was a required step in this assessment or a fallback. I checked the shipment records and found the receiving company and director in the unloading receipt, which let me finish directly. Introduce the check with “If you can identify a director but can’t prove who receives the crate, you can ask the local office where to look.”
7. **Three Couriers, stage 1, starter and alias link.** The editor gave me one lookup and told me to ask for two more. At first I couldn’t tell where a name of my own would go or what it would change. The linked manual’s example put the label before the field and explained that it changes the label on the answer. I wrote three labelled lookups and checked that all three headings came back. Put a labelled first lookup and an unfinished second one in the editor so I can see where the names go.
8. **Three Couriers, stage 2, briefing and case board.** The briefing singled out Nairobi and the Namanga crossing. For a moment it read like a recommendation, especially with a field-check button on that card. The border fit, but the papers said D. Mbeki. I compared both clues in one query and went to Lilongwe. Label the Nairobi line as a reason to investigate the report and keep the two things I need to verify together directly above the cards.

### 4. Pattern-matching

I could still explain what I was asking for through the end. In Lusaka I reused the two blocks for every payee because I wanted the same two pieces of evidence from each company. That was the closest I came to going on autopilot. Clearing the editor and rebuilding the P. Okello request from memory was when I could tell I remembered where the cover name went and how to ask for the codename inside the operative’s record.

### 5. What the game taught

- **The Vanishing Azulejos.** “Write down the details you want back. If one detail points to another record, open another pair of braces and say what you want from that record. I could get a shipment, where it was going, and that country’s borders all in one reply.”
- **The Borrowed Chronometer.** “I can start with an empty box. I asked for one city, then for its crates and the currency at each destination. Since the whole thing cost one hour, it made sense to gather both clues together.”
- **The Guest Register.** “The bit in parentheses tells the archive which file I want. Asking for Dr. Lund takes me straight to that name. I still have to ask for the exact thing that proves the story, like the note on the sighting.”
- **The Quiet Consignee.** “I can use a crate number to get one shipment, then follow its receipt to the company and its director. The shipment’s consignee can be blank while the label on the unloading receipt has a company on it.”
- **Three Couriers.** “I can put a label I make up and a colon in front of a lookup. That lets me ask for the same thing for three different people in one request and know which answer is whose. I can start with a cover name, too. The same sightings aren’t necessarily under the person’s codename.”

### 6. What I remember at each debrief

**The Vanishing Azulejos**

> I remember the blue slate, the island joke, and finding Nightjar by matching Parallax Freight in two places. I would open the next case right away. I want to know if I can do that again without the starter holding my hand.

**The Borrowed Chronometer**

> Genoa had two nearly identical crates, but Dakar used the West African franc and Douala used the other one. I would start the next case right away. It felt good to build the request myself in one try.

**The Guest Register**

> I remember the wrong name in Mombasa, the right name in the wrong place in Maputo, and the spill in the Zanzibar register. Marble Heron signed after the soup. I would open the next case right away because I like finding a story inside an ordinary record.

**The Quiet Consignee**

> I remember there being two Meridians, with Forwarding on the shipping papers and Freight on the unloading label. Pewter Swift directs Freight. I would start the next case right away if it means following someone instead of holding another crate.

**Three Couriers**

> I remember being just an hour late at the bank, stopping the money anyway, and getting a note signed M that says to read further. I would open the next case right away. I want to know where Grey Petrel went and who M is.

### 7. Caveats

This was one simulated beginner’s run using the accessibility tree. Its initial game state was clean by the Assignments checks. Browser-level profile isolation was unverified. The run used Orientation and in-game Documentation, but left Training, hints, the field-check outcomes, invalid-query recovery, the wrong-travel path and the timeout path untested. Completion debriefs exposed the in-game references after each solve. Stage transitions happen automatically on an accepted order or deduction. I recorded the reaction after observing the outcome, then read the next stage’s instructions separately. The first Azulejos transitions also exposed a changing practice link and, on arrival in Luanda, one editor line in the outcome readback. Engagement scores describe the assigned persona.

### 8. Choice of city

**Before sending the order to Lilongwe**

> I’m sending the order to Lilongwe, Malawi. The clues in the Case panel say the courier crossed a land border out of Tanzania and the Zanzibar clerk copied A. Serrano off the papers. In Findings for transmission 2, and again on the case board, SGT-052 is in Lilongwe, Malawi, the watcher copied A. Serrano, and Malawi’s complete border list includes Tanzania. The Moroni card also says A. Serrano, but I’m dropping Moroni because Comoros has no land borders on its complete list. I would reconsider if the archive corrected where that sighting happened to somewhere with a Tanzania land border, or if a dispatch corrected the story about crossing by land. Nairobi is tempting because the briefing singles out Namanga and Kenya really does border Tanzania, but the board and Findings say the watcher copied D. Mbeki. I’d reconsider if the station corrected the name to A. Serrano or the Zanzibar name turned out to be wrong. I did look at the map. All three trips were two hours, so the map didn’t break the tie. The case board put both tests under each city and filled the form for me, but it didn’t change which city I chose. I have 27 hours and I’m about to press Travel for two. I could cross the others off for free, but I already have the facts and want to see where the courier goes. I considered the Nairobi field check: the board says it costs two hours and the station can check the papers and file the archive list for A. Serrano. My one-hour query already brought back the name each watcher copied, so I’m saving those two hours.

**Before sending the order to Lusaka**

> I’m sending the order to Lusaka, Zambia. The Lilongwe dispatch says Grey Petrel was already gone, signed the exchange book as T. Phiri, and asked about the coaches. The Clues panel says the onward sighting gives that name, the country shares a land border with Zimbabwe, and English is spoken there. Findings for transmission 3 and the Lusaka card show T. Phiri at SGT-051, Zimbabwe on Zambia’s border list, and English on its language list. Maputo has T. Phiri and Mozambique borders Zimbabwe, but its complete language list leaves out English. I would reconsider if the archive showed English on that list or if the clerk corrected the language clue. Dar es Salaam also has T. Phiri and Tanzania lists English, but Zimbabwe is absent from its complete border list. I would reconsider if the country or border evidence were corrected, or if the clerk corrected what was said about Zimbabwe. Lilongwe is also in Findings, but the briefing says that was the bureau’s own report where I already am, and Malawi’s border list leaves out Zimbabwe too. To reconsider it I would need a new onward sighting there and a correction to the border clue or record. I used the case board to check which three sightings were onward leads and to fill the form. I didn’t reopen the map for this leg. The board already priced each trip at two hours, so neither the price nor the map set the destination. I’m about to press Travel with 24 hours left. I want to follow now because I have the whole set of facts, and crossing off the others would only tidy the board. I considered both two-hour field checks. The Maputo station would send Mozambique’s and Zambia’s languages, and the Dar es Salaam station would send the countries bordering Zimbabwe. The one-hour lookup already gave me the evidence for both questions together, so I’m keeping those hours and going straight to Lusaka.

### 9. Lookup from a blank editor

In Lusaka I selected everything and deleted it, then checked that the editor was empty. I did not read the Lusaka starter or revisit an earlier query while doing this lookup. I typed this as a single line and checked it before pressing Transmit.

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

It worked on the first try, with no changes. Transmission 4 returned **SABLE_IBIS** under **P. Okello** and used one hour, taking the clock from 22 to 21. I then made the separate comparison of all three payees and submitted Kafue Ceramics Trust.

### 10. The courier

> Grey Petrel had been at the bank off Cairo Road and left an hour before I landed. The cashier still had the three slips. I found which payment to stop and the bank stopped it. The debrief says Grey Petrel was never seen in Lusaka again and the money was no longer travelling with the courier. It felt like a chase, especially when I kept getting to a place just after they’d gone. At the bank it turned into stopping what they’d done, and I was still wondering where they’d gone.

### 11. The risk

> The board priced any of the trips at two hours. If I actually went to a wrong city, I’d expect to spend those two hours, lose ground on Grey Petrel and have less time before the payment cleared. I never sent a wrong order, so I don’t know whether the archive would let me go, refuse the order, or charge anything for a refusal. I thought about field checks on Nairobi, Maputo and Dar es Salaam at two hours each. I ordered none, so I got no field dispatch. I wanted to follow when I found out that Grey Petrel carried the tiles’ payment, and I wanted to catch up even more after the name changed in Lilongwe.

### 12. Engagement table

“Known actions” counts an ordinary deduction as one form workflow. Separate case-board actions and the choice and send steps on travel orders are counted individually where recorded.

| Case                     | Stage                              | Score | Hours left | Known actions | Surprise                                                              |
| ------------------------ | ---------------------------------- | ----: | ---------- | ------------: | --------------------------------------------------------------------- |
| The Vanishing Azulejos   | 1. Rule out a nonceramic crate     |     4 | Untimed    |             1 | The slate matched the tiles’ color and size                           |
| The Vanishing Azulejos   | 2. Rule out the wrong destination  |     4 | Untimed    |             1 | Praia’s harbourmaster joked about driving from an island              |
| The Vanishing Azulejos   | 3. Travel to Luanda                |     4 | Untimed    |             2 | One button filled Angola too, and the dispatch described the bay      |
| The Vanishing Azulejos   | 4. Find the transfer signer        |     5 | Untimed    |             1 | A replacement label changed who was meant to get the crate            |
| The Borrowed Chronometer | 1. Identify the crate and country  |     4 | 17 of 18   |             1 | Two currencies have nearly the same name                              |
| The Guest Register       | 1. Identify and follow Nightjar    |     5 | 22 of 26   |             4 | Two sightings gave the right name                                     |
| The Guest Register       | 2. Identify the dinner guest       |     4 | 20 of 26   |             1 | The hotel record says the guest signed after the soup                 |
| The Quiet Consignee      | 1. Find the recipient and director |     3 | 17 of 18   |             1 | The receipt had the recipient even though the shipping papers did not |
| Three Couriers           | 1. Identify the courier            |     5 | 28 of 29   |             1 | An acquaintance could fit even when the organization did not          |
| Three Couriers           | 2. Follow to Lilongwe              |     5 | 25 of 29   |             2 | The courier was already gone under a new name                         |
| Three Couriers           | 3. Follow to Lusaka                |     5 | 22 of 29   |             2 | I arrived an hour late, with the slips still on the counter           |
| Three Couriers           | 4. Stop one payment                |     4 | 20 of 29   |             1 | Marble Heron ran the payee, and P. Okello belonged to Sable Ibis      |

### 13. Notes at each stage end

**The Vanishing Azulejos, stage 1**

> I want to see why two crates have the same description. I submitted the slate crate knowing the manifest ruled it out, because customs needed the form. I was surprised the slate was blue and exactly the same size as the tiles. There is no clock. Asking for the contents mattered; entering the ID in a separate form felt like paperwork.

**The Vanishing Azulejos, stage 2**

> I want to see if the remaining crate really is the stolen one. I submitted the Praia crate knowing there was no border to Namibia, because the form advances the investigation. I liked the harbourmaster asking to see the truck that can drive off an island. There is no clock. Following destination to country to borders mattered. Flipping through three entries to learn the field names slowed me down, but the result was worth it.

**The Vanishing Azulejos, stage 3**

> I want to see what is waiting at the depot. I chose the remaining crate and sent the order already knowing its route and that the form had the evidence. Both got me to Luanda. I was surprised that the button beside the crate filled in Angola too, and that travel came with a description of the bay. No clock. No new query here, which was a relief, though filing the order felt like confirming what I had already shown.

**The Vanishing Azulejos, stage 4**

> Now I want to know where Nightjar went. I filled and submitted the three-part deduction already knowing which order, crate and signer went together, to get the depot to hold the crate. I liked that the replacement label made the original paperwork unreliable. No clock. Pulling the intake and both orders into one answer was the part that felt like detective work. The three boxes felt like copying the answer back.

**The Borrowed Chronometer, stage 1**

> I want to keep going. The two CFA francs were the surprise: I nearly treated the names as the same thing. I filed the shipment and country I had already identified so Dakar would hold the crate. Seventeen hours left. I looked up the currency field before sending, because that was free and two separate useful queries would have cost two hours. Getting the contents and currency together mattered. Filing the answer again felt like paperwork.

**The Guest Register, stage 1**

> I want to find out who met Nightjar. I clicked Rule out on Mombasa and Maputo knowing which fact should knock each out, because it marked them on the board. I chose Zanzibar on the form and sent the order knowing it fit both clues, to get to the hotel. I was surprised the right name appeared twice, and I liked the harbour and pot of tea. Twenty-two hours left. The three trips all cost three hours and ruling things out was free, so I did both checks on the board. Putting the names and languages together in one request was the investigation. The form repeated the conclusion.

**The Guest Register, stage 2**

> I would keep going. There was something funny about proving who signed after the soup. I filled and sent the deduction already knowing it was Dr. Lund and Marble Heron, to close the file. With 20 hours left I spent the extra hour on the actual dinner note and did not look up D. Lund just to cross it off. The argument let me ask for Dr. Lund by name. Sending most of the same request again felt like a chore; the note itself was the proof I needed.

**The Quiet Consignee, stage 1**

> I would do another case, but I am ready for something to happen outside the archive. I filled and sent the deduction knowing the receipt named Meridian Freight and its director, so customs would keep the cases. The surprise was that a blank consignee and a filled-in label can both be true. Seventeen hours left. I read the free documentation before transmitting and never needed to pay for a check. Finding the director through the label mattered. Copying the name and codename into two boxes felt routine.

**Three Couriers, stage 1**

> Now I want to follow this person. I submitted Grey Petrel knowing the other two each failed one clue, because that opened the trail. I was surprised that the acquaintance could be right even when the organization was wrong. Twenty-eight hours remain. One trip to the archive for three dossiers cost less than sending three requests, and reading the alias example was free. The labels made the comparison easy. The deduction form was a small repeat.

**Three Couriers, stage 2**

> I want to catch up. I selected Lilongwe and sent the order already knowing it passed both tests, because it was the only way to follow. I expected to find Grey Petrel there. Instead I got the currency exchange, a new name, T. Phiri, and a coach to follow. Twenty-five hours left. I chose one archive query over the two-hour check, and the map showed no difference in the travel prices. Asking for the name and the border together mattered. I skipped ruling out the two losers because it would repeat the result.

**Three Couriers, stage 3**

> I still want to catch up. I selected Lusaka and sent the order knowing it matched all three clues, because the other leads each failed one. The surprise was arriving an hour late and finding the slips still on the counter. The kwacha-for-kwacha line made me laugh. Twenty-two hours left. I saved the two hours each check would have cost by getting languages and borders in one transmission. Finding sightings through the cover name mattered: the file under Grey Petrel would miss them. Pressing Travel after the comparison was a repeat, but the arrival made it worth it.

**Three Couriers, stage 4**

> I would keep playing, though I’m more curious about the person than the bank transfer. I submitted Kafue Ceramics Trust already knowing both facts, because the bank would stop only one payment. I was surprised Marble Heron ran the company and that P. Okello belonged to Sable Ibis. Twenty hours left. I paid one hour for the separate Okello lookup and put the three bank payees in one other request. Comparing the payees mattered; writing the same two blocks three times was the chore, and the bank form was another repeat.

### 14. Best and worst moments

**Best.** “The Lusaka dispatch said Grey Petrel left an hour before my plane got in and the slips were still on the counter. I was close enough to picture it. There was something I could do even though the person was gone.”

**Worst.** “In Zanzibar, Findings already had Dr. Lund, Marble Heron and a sighting in the right city. Then I saw the claim about the dinner note and realized I’d have to send most of the same request again. I wish the starter had told me to look for the dinner itself.”

### 15. Where I would have stopped

> I would have played on. The closest I came to taking a break was after The Quiet Consignee. I wanted another person to follow instead of another set of boxes to fill. Three Couriers gave me that, and the note from M would have got me to open one more case.

### 16. The clock

> Yes, it affected how I used the terminal. In Genoa I read up on the currency field for free so I could get it in the same answer as the manifest. In Three Couriers I chose to use a one-hour request for each set of travel clues instead of paying two hours for a station to check part of the evidence. Travel prices were tied, so the clock didn’t choose a city for me. I never got near a deadline. I was saving hours because the game made the prices easy to compare, and the story made it sound like the courier could get away.

### How I operated the page

- **Browser tool.** Codex Computer Use, using the ChatGPT in-app browser for the game. I checked browser availability and tried to connect to Chrome’s native controls before opening the game. Chrome timed out on the first attempt and reported unavailable Computer Use permissions on the second. I did not navigate any Chrome tab.
- **Query entry.** I sent individual browser keypresses for every query character, using the editor’s automatic closing characters. I read the editor back before each transmission and sent each with the Transmit button. I used no paste or direct editor-value setting.
- **Places looked.** I read the user’s pasted request, browser/tool availability and the browser tool’s own instructions. For game information I used only the in-game accessibility tree, including Assignments, Placement, Orientation, the case terminals and their Docs, Findings, Case boards, forms and dispatches, the alias entry of the in-game manual, the first courier leg’s Map and the debriefs. I did not inspect source code, hidden attributes, storage, network traffic, other sites or game files. The shell was used to read the supplied instruction attachment before its restrictions were known, and to write this report.
