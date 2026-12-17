/** The shapes mission files are parsed into (SDD 5.4). */

export const CONCEPTS = [
  "nested-selections",
  "arguments",
  "aliases",
  "fragments",
  "variables",
  "introspection",
  "interfaces",
  "unions",
  "pagination",
  "directives",
  "mutations",
  "input-objects",
  "subscriptions",
] as const;
export type Concept = (typeof CONCEPTS)[number];

/** The casework mechanics of SDD 3.15, in the order the course meets them. */
export const MECHANICS = [
  "conclusion",
  "travel-order",
  "deduction",
  "clock",
  "ruling-out",
  "field-check",
  "citing",
  "warrant",
  "standing-watch",
] as const;
export type Mechanic = (typeof MECHANICS)[number];

export type Literal = string | number | boolean;

/**
 * One fact an evidence set needs. `entity` and record values are written
 * `Type:identifier`; an identifier beginning with `$` is a binding.
 */
export interface FactPattern {
  entity: string;
  field: string;
  equals?: Literal;
  includes?: string;
  /** Satisfied only by a complete list that lacks the record. */
  excludes?: string;
}

export interface EvidenceSet {
  facts: FactPattern[];
}

export interface Claim {
  id: string;
  prompt: string;
  evidenceSets: EvidenceSet[];
}

export interface Clue {
  text: string;
  /** Path of schema fields from a binding, mapped to what it must reach. */
  constraint: Record<string, Literal>;
}

/**
 * The facts that contradict one claim about a lead (SDD 3.5). `facts` is
 * one complete set. Each of the `alternatives` is another complete set that
 * contradicts the same claim through other records, so that a player whose
 * responses already settle the lead need not send a query only to rule it
 * out. Any one set is enough.
 */
export interface Refutation {
  claim: string;
  facts: FactPattern[];
  alternatives?: FactPattern[][];
}

export interface LeadOutcome {
  /** Country the lead points at, which prices a field check. */
  location?: string;
  refutation?: Refutation;
  ruledOut?: string;
  fieldCheck?: string;
  /** Witness advice keyed by the claim that still needs evidence. */
  whenMissing?: Record<string, string>;
  /** The archive response filed with the dispatch at the price of the check. */
  fieldCheckQuery?: string;
}

/**
 * A lead the stage keeps in contention, the true one among them, so that
 * the map and the case board can show every lead before the player has
 * retrieved a fact about any of them (SDD 3.5).
 */
export interface Lead {
  /** What the case board and the map call the lead, as the briefing does. */
  label: string;
  /** The city the lead points at, which puts it on the map. */
  city?: string;
}

export type ScaffoldLevel = "guided" | "partial" | "none";

export interface Hints {
  nudge: string;
  concept: string;
  schema: string;
  skeleton: string;
}

export interface Solution {
  type: "destination" | "deduction" | "warrant";
  [binding: string]: string;
}

export interface Stage {
  /** Country code of where the stage takes place. */
  location: string;
  /** City shown on the pursuit map and in the illustrated dispatch. */
  scene?: string;
  /** Hours left to reserve the first departure, and the delay if missed. */
  departure?: { cutoff: number; delay: number };
  /** The casework mechanic a player first meets in this stage (SDD 3.15). */
  introduces?: Mechanic;
  /** The GraphQL step a player first meets in this stage (SDD 3.7). */
  step?: string;
  /**
   * `terminal`: the stage's travel order is filed through the terminal, as
   * a mutation, and the findings panel shows no button for it (SDD 6). At
   * a stage whose solution is a warrant, the warrant is filed that way.
   */
  paperwork?: "terminal" | "confirmation";
  /** Require the player to rule out the other listed leads before filing. */
  requireRefutations?: true;
  /**
   * `cited`: the player cites each fact into the form by hand, for a puzzle
   * whose lesson is which record to trust. Otherwise the archive checks the
   * player's conclusion against every fact in the ledger (SDD 3.2).
   */
  evidence?: "cited";
  /** Central filing. Links are supporting fields which travel with a document. */
  exhibits?: { limit: number; links: string[]; guidance?: string };
  objective: string;
  briefing: string;
  clues: Clue[];
  scaffold: {
    level: ScaffoldLevel;
    starterQuery?: string;
    starterVariables?: string;
    /** Keep the editor as the player left it in the previous stage. */
    carryOver?: boolean;
  };
  hints: Hints;
  solution: Solution;
  /** What each solution binding is called on the draft form. */
  labels?: Record<string, string>;
  claims: Claim[];
  /**
   * Every lead in contention, keyed by the record id of the lead binding.
   * When present it lists the solution's lead and every lead outcome.
   */
  leads?: Record<string, Lead>;
  leadOutcomes?: Record<string, LeadOutcome>;
  /** Dispatch read when the stage is resolved. */
  resolved?: string;
  /** An empty list: the evidence is already in the ledger. */
  referenceSolution: ReferenceEntry | ReferenceEntry[];
  referenceVariables?: Record<string, unknown> | Record<string, unknown>[];
  next?: string;
}

export interface Mission {
  id: string;
  title: string;
  campaign: string;
  /** Where the mission sits in its campaign. */
  order: number;
  clearance: number;
  kind: "teaching" | "assessment" | "coda";
  teaches: Concept | null;
  practises: Concept[];
  requires: Concept[];
  summary: string;
  motif?: string;
  /**
   * The codename of the operative a pursuit follows (SDD 3.4). Once a stage
   * has identified the quarry, the dossier shows the quarry first.
   */
  quarry?: string;
  /** A mission with no clock is untimed (SDD 3.3). */
  clock?: {
    countdown: string;
    expired: string;
    onExpiry: "continue" | "end";
  };
  startingStage: string;
  debrief: {
    techniqueStage?: string;
    onTime: string;
    afterDeadline?: string;
    stampOnTime: string;
    stampLate?: string;
    /** The stamp on an attempt that the deadline closed, such as AT LARGE. */
    stampExpired?: string;
    /** What the reference solution shows about the concept. */
    comparison: string;
    geography: string;
  };
  stages: Record<string, Stage>;
}

/**
 * What the assignments desk shows of a mission. The stages and the debrief
 * load with the case (SDD 4.3).
 */
export type MissionSummary = Omit<
  Mission,
  "stages" | "debrief" | "startingStage"
>;

/**
 * One exercise on the training range. It has no clock and no draft: it is
 * passed by a transmission whose response holds the expected facts.
 */
export interface Drill {
  id: string;
  title: string;
  task: string;
  starter: string;
  expects: FactPattern[];
  reference: string;
  /** Shown after a transmission that does not pass. */
  nudge: string;
  /**
   * Shown instead of the nudge when a response that does not pass already
   * holds these facts: the player is part of the way there, and the note
   * says what the response lacks (SDD 3.14). `example` is a request that
   * gets this note, which validation transmits.
   */
  partial?: { when: FactPattern[]; example: string; nudge: string }[];
  /** Shown on passing. */
  payoff: string;
}

/**
 * A kata on the training range (SDD 3.11). It is passed by one transmission
 * that returns the expected facts and has the structure of its technique.
 */
export interface Kata {
  id: string;
  title: string;
  concept: "aliases" | "fragments" | "variables";
  /** The clearance of the concept, and of the schema the kata uses. */
  clearance: number;
  task: string;
  starter: string;
  /** What the variables panel holds at the start, as JSON. */
  variables?: string;
  expects: FactPattern[];
  /** For a fragments kata: the field the shared fragment must ask for. */
  field?: string;
  reference: string;
  referenceVariables?: string;
  /** Shown when the response lacks the expected facts. */
  nudge: string;
  /** Shown when the facts are there and the technique is not. */
  structureNudge: string;
  /** Shown on passing. */
  payoff: string;
  /**
   * What the debrief of a case at this kata's level says when the
   * transmissions that supplied the accepted evidence lack the technique (SDD
   * 3.10): `unused` after a case, `placement` after a placement pass.
   */
  debrief: { unused: string; placement: string };
}

export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
  /** Clearance at which mission text may first use the term. */
  clearance: number;
  /** Other spellings that count as this term in mission text. */
  matches?: string[];
}

export interface ConceptCard {
  id: Concept;
  title: string;
  clearance: number;
  summary: string;
  example: string;
  payoff: string;
}

export interface City {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
}

export interface Country {
  code: string;
  name: string;
  capital: string;
  capitalLat: number;
  capitalLon: number;
  continent: string;
  borders: string[];
  languages: string[];
  currency: { code: string; name: string } | null;
}

export interface World {
  snapshot: { source: string; version: string; supplements?: string[] };
  continents: string[];
  countries: Country[];
  cities: City[];
}

/**
 * One entry of a reference solution (SDD 5.4): an operation's text; an
 * operation with the name to transmit, where its document holds several,
 * and its variables; or a wait for the next event of an open watch.
 */
export type ReferenceEntry =
  | string
  | {
      operation: string;
      operationName?: string;
      variables?: Record<string, unknown>;
    }
  | { keepWatch: number };

export interface ReferenceOperation {
  operation: string;
  variables: Record<string, unknown> | undefined;
  operationName?: string;
}

export type ReferenceStep =
  | ({ kind: "operation" } & ReferenceOperation)
  | { kind: "keep-watch"; hours: number };

/**
 * A stage's reference solution, step by step. `referenceVariables`, when it
 * is a list, gives the variables of each operation in turn; a wait is not
 * counted among them.
 */
export function referenceSteps(stage: Stage): ReferenceStep[] {
  const entries = Array.isArray(stage.referenceSolution)
    ? stage.referenceSolution
    : [stage.referenceSolution];
  const variables = stage.referenceVariables;
  let index = 0;
  return entries.map((entry): ReferenceStep => {
    if (typeof entry === "object" && "keepWatch" in entry) {
      return { kind: "keep-watch", hours: entry.keepWatch };
    }
    const at = index++;
    const shared = Array.isArray(variables) ? variables[at] : variables;
    if (typeof entry === "string") {
      return { kind: "operation", operation: entry, variables: shared };
    }
    return {
      kind: "operation",
      operation: entry.operation,
      variables: entry.variables ?? shared,
      ...(entry.operationName !== undefined
        ? { operationName: entry.operationName }
        : {}),
    };
  });
}

/** The operations of a stage's reference solution, without its waits. */
export function referenceOperations(stage: Stage): ReferenceOperation[] {
  return referenceSteps(stage).flatMap((step) =>
    step.kind === "operation"
      ? [
          {
            operation: step.operation,
            variables: step.variables,
            ...(step.operationName !== undefined
              ? { operationName: step.operationName }
              : {}),
          },
        ]
      : [],
  );
}

/** The hours a stage's reference solution spends keeping watch. */
export function referenceWatching(stage: Stage): number {
  return referenceSteps(stage).reduce(
    (sum, step) => sum + (step.kind === "keep-watch" ? step.hours : 0),
    0,
  );
}

/** The solution's bindings, in authored order, without its `type`. */
export function solutionBindings(stage: Stage): [string, string][] {
  return Object.entries(stage.solution).filter(([key]) => key !== "type");
}

export function leadBinding(stage: Stage): string {
  const first = solutionBindings(stage)[0];
  if (!first) throw new Error("A stage's solution names at least one record.");
  return first[0];
}

function patternsOf(stage: Stage): FactPattern[] {
  return [
    ...stage.claims.flatMap((c) => c.evidenceSets.flatMap((s) => s.facts)),
    ...Object.values(stage.leadOutcomes ?? {}).flatMap((o) =>
      refutationSets(o).flat(),
    ),
  ];
}

/** The record type each binding stands for, read from the fact patterns. */
export function bindingTypes(stage: Stage): Record<string, string> {
  const types: Record<string, string> = {};
  const note = (value: unknown) => {
    if (typeof value !== "string") return;
    const match = /^([A-Za-z]+):\$(\w+)$/.exec(value);
    if (match?.[1] && match[2]) types[match[2]] = match[1];
  };
  for (const pattern of patternsOf(stage)) {
    note(pattern.entity);
    note(pattern.equals);
    note(pattern.includes);
    note(pattern.excludes);
  }
  return types;
}

export interface Campaign {
  id: string;
  title: string;
  summary: string;
}

/**
 * A mission's quarry as a record, `Type:identifier`. A quarry written as a
 * codename alone is an operative; from clearance 13 it may be written as
 * `Officer:identifier` (SDD 3.4).
 */
export function quarryRef(mission: Mission): string | undefined {
  const quarry = mission.quarry;
  if (quarry === undefined) return undefined;
  return quarry.includes(":") ? quarry : `Operative:${quarry}`;
}

/**
 * Whether the Dossiers tab may show which operative is the quarry at a
 * stage. It may not while the stage's own deduction asks the player to
 * identify the quarry, as the first stage of *Three Couriers* does, because
 * the label would give the answer away (SDD 3.4).
 */
export function quarryShown(mission: Mission, stageId: string): boolean {
  const quarry = quarryRef(mission);
  if (quarry === undefined) return false;
  const stage = mission.stages[stageId];
  if (!stage || stage.solution.type !== "deduction") return true;
  const id = quarry.slice(quarry.indexOf(":") + 1);
  return !solutionBindings(stage).some(([, value]) => value === id);
}

/** Every complete set of facts that refutes a lead, the first one first. */
export function refutationSets(outcome?: LeadOutcome): FactPattern[][] {
  const refutation = outcome?.refutation;
  if (!refutation) return [];
  return [refutation.facts, ...(refutation.alternatives ?? [])];
}
