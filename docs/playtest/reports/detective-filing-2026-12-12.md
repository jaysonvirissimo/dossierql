# Detective filing handoff · 12 December 2026

Implementation checkpoint `03b9b14` lives on `codex/detective-gameplay`.
Read [SDD 3.2](../../../SOFTWARE_DESIGN_DOCUMENT.md#32-evidence) for the
rules. The 26 course missions each have one stage marked `exhibits`.
The Receipt remains a separate coda. The campaign order and clearance
requirements are unchanged.

## Where to resume

1. Run `npm run dev` and open a fresh browser profile. Keep the existing
   player save intact. Use the [novice prompt](../novice-walkthrough.md)
   for The Vanishing Azulejos and The Borrowed Chronometer. Keep the
   reviewer away from the implementation and the checks below.
2. Watch whether the reader distinguishes pinning from attaching, finds
   the tray after switching leads and understands a returned filing.
   Ask which document changed their mind, why the next best theory fails
   and which query retrieved the deciding fact. Record the first attempt,
   retries, hints and any use of blind combinations.
3. Repeat the [filing check](../filing-check.md) for The Guest Register.
   Compare intermediate filing friction with the [previous observations](fun-discovery-2026-11-30.md).
   Follow with a long watch book and a terminal warrant. Pay attention to
   searching many near-identical entries and selecting the right event.
4. Save observations in a dated report. No fresh beginner results are
   claimed here. Automated solvability cannot tell us if the puzzles are fun.

## Engineering notes and spoilers

- The original Lisbon and Genoa playthrough exposed a gap between finding
  a plausible answer and demonstrating why it holds. Ordinary deductions
  still check everything retrieved. Central filings now require the player
  to choose the documents that establish the connection.
- In Luanda, compare the consignee on the arrival record with the one on
  the order. Try both the intake and unloading receipt, and both the direct
  signature and authorization log. A different consignee is a contradiction.
  Missing evidence leaves the claim open. In Genoa the currency distinguishes
  two plausible crates.
- The two long watch books use three individual entries. In the final case
  use the Praia event and its letter together. A booking alone is insufficient.
- `src/features/workspace/CaseFile.tsx` builds the display from returned facts.
  `src/engine/documents.ts` filters evidence. `src/engine/mission.ts` owns
  selections and filing. `src/content/validate.ts` checks route sizes and
  replays reference filings. Mission fingerprints restart affected open
  investigations. Earned progress remains in the event log.
- Run `npm run check` and `npm run test:e2e` before pushing gameplay changes.
  The key regression tests are in `src/engine/mission.test.ts`,
  `src/content/content.test.ts`, `e2e/progression.spec.ts` and
  `e2e/subscriptions.spec.ts`.

## Verification at the implementation checkpoint

- `npm run check` passed with 418 tests in 24 files, 27 validated missions,
  a production build and passing bundle and origin checks. Vite printed a
  chunk size advisory. The repository's compressed bundle budgets passed.
- `npm run test:e2e -- --workers=4` passed all 49 Chromium tests.
- Run these commands sequentially. When the suites overlapped, two content
  validation tests exceeded five seconds. The isolated run passed with
  the original timeout and assertions.
