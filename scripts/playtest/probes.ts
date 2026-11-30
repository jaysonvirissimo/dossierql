import {
  getOperationAST,
  Kind,
  parse,
  type GraphQLObjectType,
  type SelectionSetNode,
} from "graphql";
import { z } from "zod";
import { buildCatalog } from "../../src/content/catalog.ts";
import {
  referenceOperations,
  type Kata,
  type Stage,
} from "../../src/content/types.ts";
import { emptyDraft, reviewDraft } from "../../src/engine/draft.ts";
import { attemptKata } from "../../src/engine/kata.ts";
import {
  act,
  leadCountry,
  startMission,
  type Env,
} from "../../src/engine/mission.ts";
import {
  transmit,
  type TransmissionResult,
} from "../../src/graphql/execute.ts";
import { mergeFact, type Fact } from "../../src/graphql/facts.ts";
import { schemaFor } from "../../src/graphql/schema.ts";
import type { Store } from "../../src/graphql/store.ts";
import { loadContent } from "../load-content.ts";

export const clearance = 3;
export const seeds = [17, 31, 53];
export const pairs = [
  [
    ["FI", "Finland", "Helsinki"],
    ["NO", "Norway", "Oslo"],
  ],
  [
    ["PT", "Portugal", "Lisbon"],
    ["ES", "Spain", "Madrid"],
  ],
  [
    ["AT", "Austria", "Vienna"],
    ["CZ", "Czechia", "Prague"],
  ],
] as const;
export type Pair = (typeof pairs)[number];
export const maxQueryAttempts = 4;

const citation = z.string().regex(/^\d+:[_a-zA-Z0-9.]+$/);
const decision = z.strictObject({
  lead: z.string(),
  support: z.array(citation),
  rivals: z.record(z.string(), z.array(citation)),
});
export const move = z.union([
  z.strictObject({ query: z.string().min(1) }),
  decision,
]);
export type Decision = z.infer<typeof decision>;

export function unwrap(text: string): string {
  const trimmed = text.trim();
  return (
    /^\x60\x60\x60(?:graphql|json)?\s*\n([\s\S]*?)\n\x60\x60\x60$/i.exec(
      trimmed,
    )?.[1] ?? trimmed
  );
}

function docs(fields: Record<string, string[]>): string {
  const schema = schemaFor(clearance);
  return Object.entries(fields)
    .flatMap(([type, names]) => {
      const object = schema.getType(type) as GraphQLObjectType | undefined;
      return names.map((name) => {
        const field = object?.getFields()[name];
        if (!field)
          throw new Error(
            `Missing clearance-${clearance} documentation for ${type}.${name}`,
          );
        const args = field.args.map(
          ({ name, type }) => `${name}: ${String(type)}`,
        );
        const signature = `${type}.${name}${args.length ? `(${args.join(", ")})` : ""}: ${String(field.type)}`;
        return field.description
          ? `${signature} — ${field.description}`
          : signature;
      });
    })
    .join("\n");
}

export function loadProbes() {
  const catalog = buildCatalog(loadContent().raw);
  const mission = catalog.missions.find(({ id }) => id === "three-couriers");
  const kata = catalog.katas.find(({ id }) => id === "aliases");
  const alias = catalog.glossary.find(({ id }) => id === "alias");
  const opening = mission?.stages.zanzibar;
  const trail = mission?.stages.trail;
  if (!mission || !opening || !trail || !kata || !alias) {
    throw new Error(
      "The playtest requires Three Couriers, its Zanzibar and trail stages, and the alias lesson.",
    );
  }

  const env: Env = {
    mission,
    clearance,
    store: catalog.store,
    world: catalog.world,
  };
  const aliasDocs = docs({ Query: ["country"], Country: ["capital"] });
  const lesson = [
    opening.briefing.replaceAll("[alias](glossary:alias)", "alias"),
    opening.scaffold.starterQuery ?? "",
    alias.definition,
  ]
    .filter(Boolean)
    .join("\n\n");
  const trailDocs = docs({
    Query: ["operative", "city", "country", "coverName"],
    Operative: ["sightings"],
    Sighting: ["id", "city", "nameGiven"],
    CoverName: ["name", "sightings"],
    City: ["name", "country"],
    Country: ["name", "borders"],
  });
  const leadLabels = Object.entries(trail.leads ?? {}).map(
    ([id, lead]) => `${id}: ${lead.label}`,
  );
  const departure = [
    `Objective: ${trail.objective}\n\n${trail.briefing.trim()}`,
    `Clues:\n${trail.clues.map(({ text }) => text.trim()).join("\n")}`,
    `Leads:\n${leadLabels.join("\n")}`,
    `Editor:\n${trail.scaffold.starterQuery ?? "(blank)"}`,
    `Archive documentation:\n${trailDocs}`,
  ].join("\n\n");

  return {
    env,
    opening,
    trail,
    kata,
    aliasDocs,
    lesson,
    departure,
    archive: { world: catalog.world, intel: catalog.intel },
  };
}

export function aliasPrompt(docs: string, pair: Pair, lesson = ""): string {
  const names = pair.map(([, name]) => name);
  return [
    lesson ? `Lesson from the game:\n${lesson}` : "",
    `Archive documentation:\n${docs}`,
    `Your editor is blank. Find the capitals of ${names.join(" and ")} in one query. Put each capital under a different top-level response key. Write only the query.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function scoreAlias(
  store: Store,
  kata: Kata,
  pair: Pair,
  operation: string,
) {
  const expects = pair.map(([id, , capital]) => ({
    entity: `Country:${id}`,
    field: "capital",
    equals: capital,
  }));
  const attempt = attemptKata(store, { ...kata, expects }, operation, "");
  if (attempt.kind !== "sent")
    throw new Error("The alias probe supplied invalid variables.");
  const { sent } = attempt;
  if (attempt.verdict !== "passed") return { sent, verdict: attempt.verdict };
  const document = parse(operation);
  const root = getOperationAST(document);
  const fragments = new Map(
    document.definitions.flatMap((definition) =>
      definition.kind === Kind.FRAGMENT_DEFINITION
        ? [[definition.name.value, definition.selectionSet]]
        : [],
    ),
  );
  const pending = [root?.selectionSet];
  const seen = new Set<SelectionSetNode>();
  const aliases = new Set<string>();
  while (pending.length) {
    const set = pending.pop();
    if (!set || seen.has(set)) continue;
    seen.add(set);
    for (const selection of set.selections) {
      if (selection.kind === Kind.INLINE_FRAGMENT)
        pending.push(selection.selectionSet);
      if (selection.kind === Kind.FRAGMENT_SPREAD)
        pending.push(fragments.get(selection.name.value));
      if (
        selection.kind === Kind.FIELD &&
        selection.name.value === "country" &&
        selection.alias
      ) {
        aliases.add(selection.alias.value);
      }
    }
  }
  const responseKeys = expects.map(({ entity }) =>
    sent.facts.flatMap(({ fact, path }) =>
      fact.entity === entity &&
      fact.field === "capital" &&
      path.length === 2 &&
      typeof path[0] === "string" &&
      aliases.has(path[0])
        ? [path[0]]
        : [],
    ),
  );
  const [first = [], second = []] = responseKeys;
  const distinct = first.some((key) => second.some((other) => key !== other));
  return {
    sent,
    verdict: distinct && !sent.result.errors?.length ? "passed" : "structure",
  };
}

export function setupDeparture(env: Env, opening: Stage) {
  if (opening.solution.type !== "deduction" || !opening.solution.operative) {
    throw new Error("The departure probe requires an opening deduction.");
  }
  let state = act(env, startMission(env), { type: "begin" }).state;
  for (const { operation, variables, operationName } of referenceOperations(
    opening,
  )) {
    state = act(env, state, {
      type: "edit",
      editor: operation,
      variables: variables ? JSON.stringify(variables) : "",
      operationName: operationName ?? "",
    }).state;
    state = act(env, state, { type: "transmit" }).state;
  }
  if (opening.requireRefutations) {
    for (const leadId of Object.keys(opening.leads ?? {})) {
      if (leadId !== opening.solution.operative)
        state = act(env, state, { type: "rule-out", leadId }).state;
    }
  }
  state = act(env, state, {
    type: "proceed",
    leadId: opening.solution.operative,
  }).state;
  if (state.stageId !== "trail" || state.clock === "ended") {
    throw new Error(
      "The reference deduction could not establish the trail stage.",
    );
  }
  return state;
}

export function queryArchive(env: Env, operation: string): TransmissionResult {
  // At this clearance the archive has no state-changing operations. Use
  // unmerged occurrences so a citation can't borrow facts from other queries.
  return transmit(env.store, { operation, clearance: env.clearance });
}

export function scoreDeparture(
  env: Env,
  stage: Stage,
  responses: ReadonlyMap<number, TransmissionResult>,
  answer: Decision,
) {
  const invalidCitations = new Set<string>();
  const index = new Map<string, Fact>();
  for (const [number, response] of responses) {
    for (const { fact, path } of response.facts) {
      index.set(`${number}:${path.join(".")}`, fact);
    }
  }
  function ledger(citations: readonly string[]) {
    const facts = new Map<string, { fact: Fact }>();
    for (const citation of citations) {
      const found = index.get(citation);
      if (found)
        facts.set(found.key, {
          fact: mergeFact(facts.get(found.key)?.fact, found),
        });
      else invalidCitations.add(citation);
    }
    return Object.fromEntries(facts);
  }

  for (const label of Object.keys(answer.rivals)) {
    if (!Object.hasOwn(stage.leads ?? {}, label) || label === answer.lead) {
      invalidCitations.add(`rival:${label}`);
      ledger(answer.rivals[label] ?? []);
    }
  }
  const support = ledger(answer.support);
  const country = Object.hasOwn(stage.leads ?? {}, answer.lead)
    ? leadCountry(env, stage, answer.lead)
    : undefined;
  const chosen = emptyDraft(answer.lead);
  if (country) chosen.bindings.country = country;
  chosen.citations = [
    { id: "support", label: "support", factKeys: Object.keys(support) },
  ];
  const review = reviewDraft(stage, chosen, support);
  const refutations = Object.fromEntries(
    Object.keys(stage.leads ?? {})
      .filter((id) => id !== answer.lead)
      .map((id) => {
        const cited = ledger(answer.rivals[id] ?? []);
        const rival = emptyDraft(id);
        rival.citations = [
          { id: "rival", label: "rival", factKeys: Object.keys(cited) },
        ];
        const result = reviewDraft(stage, rival, cited);
        return [id, result.refuted];
      }),
  );
  const destinationCorrect =
    stage.solution.type === "destination" &&
    answer.lead === stage.solution.sighting;
  const evidenceComplete =
    Boolean(country) &&
    review.allSupported &&
    Object.values(refutations).every(Boolean) &&
    invalidCitations.size === 0;
  return {
    destinationCorrect,
    evidenceComplete,
    supportingClaims: Object.fromEntries(
      review.claims.map(({ id, status }) => [id, status]),
    ),
    refutations,
    invalidCitations: [...invalidCitations],
  };
}
