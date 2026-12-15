import { leadBinding, type Stage } from "../content/types.ts";
import type { Fact } from "../graphql/facts.ts";
import { parseRef } from "../graphql/store.ts";
import { fillSet } from "./match.ts";
import { reviewDraft, type Draft } from "./draft.ts";
import type { MissionState, StageState } from "./mission.ts";

type Ledger = MissionState["ledger"];

export function selectedDocuments(
  stage: Stage,
  desk: StageState,
  lead = desk.activeLead,
) {
  const key = stage.paperwork === "terminal" ? "@terminal" : (lead ?? "");
  return desk.attachments?.[key] ?? [];
}

export function supportingLink(stage: Stage, fact: Fact) {
  return (
    stage.exhibits?.links.includes(
      parseRef(fact.entity).type + "." + fact.field,
    ) === true
  );
}

/** Only the selected records and their authored connecting edges travel with a filing.
 * The matcher still has to establish each relationship, including list membership. */
export function exhibitLedger(
  stage: Stage,
  ledger: Ledger,
  documents: readonly string[],
): Ledger {
  if (!stage.exhibits) return ledger;
  return walk(stage, ledger, documents).result;
}

/**
 * The records an exhibit leads to, in the order they are reached: the
 * records its own fields point to, and those the stage's permitted links
 * lead on to from them (SDD 3.2). The archive also reads links that point
 * back at these records; this list follows only the forward ones, which is
 * what the player sees on the document. Only the links travel with the exhibit. The other
 * fields of those records count only when they are attached themselves.
 */
export function exhibitReach(
  stage: Stage,
  ledger: Ledger,
  document: string,
): string[] {
  if (!stage.exhibits) return [];
  const reached = [document];
  for (let i = 0; i < reached.length; i++) {
    const from = reached[i];
    for (const { fact } of Object.values(ledger)) {
      if (fact.entity !== from) continue;
      if (from !== document && !supportingLink(stage, fact)) continue;
      const targets =
        fact.value.kind === "list"
          ? fact.value.refs
          : fact.value.kind === "ref" && fact.value.ref
            ? [fact.value.ref]
            : [];
      for (const target of targets)
        if (!reached.includes(target)) reached.push(target);
    }
  }
  return reached.slice(1);
}

function walk(stage: Stage, ledger: Ledger, documents: readonly string[]) {
  const selected = new Set(documents);
  const result: Ledger = {};
  const edges = [];
  for (const entry of Object.values(ledger)) {
    const { fact } = entry;
    if (selected.has(fact.entity)) result[fact.key] = entry;
    if (supportingLink(stage, fact)) edges.push(entry);
  }
  const reached = new Set(selected);
  for (const {
    fact: { value },
  } of Object.values(result)) {
    if (value.kind === "ref" && value.ref) reached.add(value.ref);
    if (value.kind === "list")
      for (const target of value.refs) reached.add(target);
  }
  let size;
  do {
    size = reached.size;
    for (const entry of edges) {
      const { entity, value, key } = entry.fact;
      const targets =
        value.kind === "list"
          ? value.refs
          : value.kind === "ref" && value.ref
            ? [value.ref]
            : [];
      if (!reached.has(entity) && !targets.some((t) => reached.has(t)))
        continue;
      result[key] = entry;
      reached.add(entity);
      for (const target of targets) reached.add(target);
    }
  } while (size !== reached.size);
  return { result, reached };
}

export function filingReview(
  stage: Stage,
  draft: Draft,
  ledger: Ledger,
  documents: readonly string[],
) {
  const submitted = exhibitLedger(stage, ledger, documents);
  const review = reviewDraft(stage, draft, submitted);
  if (!stage.exhibits) return review;
  // A shared reference in a proof requires two documents to agree. Test
  // that relationship with the actual values, retaining every other link.
  // Only two positive, different references can establish a contradiction.
  const facts = Object.values(submitted).map((entry) => entry.fact);
  const fixed = { ...draft.bindings, [leadBinding(stage)]: draft.leadId };
  for (const claim of review.claims) {
    if (claim.status !== "open" || claim.unnamed.length) continue;
    const sets =
      stage.claims.find((c) => c.id === claim.id)?.evidenceSets ?? [];
    for (const set of sets) {
      const comparison = set.facts.find(
        (p) =>
          typeof p.equals === "string" &&
          /^[A-Za-z]+:[^$]/.test(p.equals) &&
          set.facts.some((q) => q !== p && p.equals === q.equals),
      );
      if (!comparison) continue;
      const matches = fillSet(
        set.facts.map((p) =>
          p.equals === comparison.equals
            ? { entity: p.entity, field: p.field }
            : p,
        ),
        facts,
        fixed,
      );
      if (!matches) continue;
      const pair = matches.facts.filter(
        (_, i) => set.facts[i]?.equals === comparison.equals,
      );
      const refs = new Set(
        pair.flatMap((f) =>
          f.value.kind === "ref" && f.value.ref ? [f.value.ref] : [],
        ),
      );
      if (refs.size < 2) continue;
      claim.status = "refuted";
      claim.counted = pair.map((f) => f.key);
      review.refuted = true;
      review.canFieldCheck = false;
      break;
    }
  }
  return review;
}
