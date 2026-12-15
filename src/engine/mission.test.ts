import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadContent } from "../../scripts/load-content.ts";
import { buildCatalog } from "../content/catalog.ts";
import type { Mission, Stage } from "../content/types.ts";
import { COSTS } from "./clock.ts";
import { leadFacts, linkedRecords } from "./board.ts";
import { reviewDraft } from "./draft.ts";
import {
  act,
  canFile,
  deskStages,
  fieldCheckCost,
  leadCountry,
  formHold,
  leadStatus,
  openRivals,
  formatted,
  nextWatchEvent,
  startMission,
  type Action,
  type Env,
  type MissionState,
} from "./mission.ts";

const attach = (document: string): Action => ({ type: "attach", document });
const catalog = buildCatalog(loadContent().raw);

function envFor(id: string): Env {
  const mission = catalog.missions.find((m) => m.id === id)!;
  return {
    mission,
    store: catalog.store,
    world: catalog.world,
    clearance: mission.clearance,
  };
}

/**
 * The engine is tested against a fixture that uses every mechanic in one
 * stage: a clock that continues after its deadline, two refutations, and
 * field checks. No case in the course has all of these at once (SDD 3.15).
 */
const fixture = parse(
  readFileSync(
    new URL("./fixtures/every-mechanic.yaml", import.meta.url),
    "utf8",
  ),
) as Mission;
const env: Env = { ...envFor("vanishing-azulejos"), mission: fixture };
const lisbon = env.mission.stages.lisbon as Stage;
const luanda = env.mission.stages.luanda as Stage;

function run(state: MissionState, ...actions: Action[]): MissionState {
  return actions.reduce((s, action) => act(env, s, action).state, state);
}

function begun(): MissionState {
  return run(startMission(env), { type: "begin" });
}

function afterReference(stage: Stage, from: MissionState): MissionState {
  return run(
    from,
    { type: "edit", editor: stage.referenceSolution as string },
    { type: "transmit" },
  );
}

const cite = (
  leadId: string,
  label: string,
  ...factKeys: string[]
): Action => ({
  type: "cite",
  leadId,
  label,
  factKeys,
});

const ROUTE_0417 = [
  "Shipment:LIS-0417.destination",
  "City:luanda.country",
  "Country:AO.borders",
];
const ROUTE_0522 = [
  "Shipment:LIS-0522.destination",
  "City:praia.country",
  "Country:CV.borders",
];

function lisbonSolved(): MissionState {
  return run(
    afterReference(lisbon, begun()),
    cite("LIS-0417", "cargo", "Shipment:LIS-0417.manifest"),
    cite("LIS-0417", "route", ...ROUTE_0417),
    { type: "name", leadId: "LIS-0417", binding: "country", value: "AO" },
  );
}

describe("transmissions and the clock", () => {
  it("charges one hour for an executed query and nothing for a rejected one", () => {
    const start = begun();
    const sent = afterReference(lisbon, start);
    expect(start.hoursLeft - sent.hoursLeft).toBe(COSTS.transmission);
    expect(sent.transmissions).toHaveLength(1);
    const bad = act(
      env,
      run(start, { type: "edit", editor: "query { city { nope } }" }),
      { type: "transmit" },
    );
    expect(bad.notice?.kind).toBe("rejected");
    expect(bad.state.hoursLeft).toBe(start.hoursLeft);
    expect(bad.state.transmissions).toHaveLength(0);
    expect(bad.state.rejected?.errors.length).toBeGreaterThan(0);
  });

  it("links every recorded fact back to its transmission and path", () => {
    const sent = afterReference(lisbon, begun());
    const entry = sent.ledger["Shipment:LIS-0417.manifest"];
    expect(entry?.fact.value).toEqual({
      kind: "scalar",
      value: "Blue ceramic squares (14 cm)",
    });
    expect(entry?.sources[0]?.transmission).toBe(1);
    expect(entry?.sources[0]?.path.at(-1)).toBe("manifest");
  });

  it("resolves an action that uses the last hour before the clock expires", () => {
    const state = { ...lisbonSolved(), hoursLeft: 4 };
    const out = act(env, state, { type: "proceed", leadId: "LIS-0417" });
    expect(out.state.stageId).toBe("luanda");
    expect(out.state.hoursLeft).toBe(0);
    expect(out.state.clock).toBe("continuing");
  });

  it("shows the shortfall when an action costs more than the time left", () => {
    const state = { ...lisbonSolved(), hoursLeft: 3 };
    const out = act(env, state, { type: "proceed", leadId: "LIS-0417" });
    expect(out.notice).toEqual({
      kind: "shortfall",
      action: "This journey",
      needed: 4,
      left: 3,
    });
    expect(out.state).toBe(state);
    const passed = act(env, state, { type: "let-deadline-pass" });
    expect(passed.state.clock).toBe("continuing");
  });
});

describe("citations and drafts", () => {
  it("attaches only retrieved facts in a grouped citation", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0417", "route", ...ROUTE_0417, "Shipment:LIS-0417.inspection"),
    );
    const draft = state.stages.lisbon!.drafts["LIS-0417"]!;
    expect(draft.citations[0]?.factKeys).toEqual(ROUTE_0417);
    const none = run(
      begun(),
      cite("LIS-0417", "cargo", "Shipment:LIS-0417.manifest"),
    );
    expect(none.stages.lisbon!.drafts["LIS-0417"]).toBeUndefined();
  });

  it("reviews a draft and rules out a lead without spending time", () => {
    const sent = afterReference(lisbon, begun());
    const cited = run(
      sent,
      cite("LIS-0486", "cargo", "Shipment:LIS-0486.manifest"),
    );
    const review = reviewDraft(
      lisbon,
      cited.stages.lisbon!.drafts["LIS-0486"]!,
      cited.ledger,
    );
    expect(review.claims.find((c) => c.id === "manifest")?.status).toBe(
      "refuted",
    );
    expect(review.canRuleOut).toBe(true);
    const out = act(env, cited, { type: "rule-out", leadId: "LIS-0486" });
    expect(out.state.hoursLeft).toBe(sent.hoursLeft);
    expect(out.state.stages.lisbon!.drafts["LIS-0486"]!.ruledOut).toBe(true);
    expect(out.notice).toMatchObject({ kind: "dispatch" });
    expect(out.state.stages.lisbon!.drafts["LIS-0486"]!.citations).toHaveLength(
      1,
    );
  });

  it("says when a claim's evidence is cited only in part", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0417", "destination", "Shipment:LIS-0417.destination"),
      { type: "name", leadId: "LIS-0417", binding: "country", value: "AO" },
    );
    const review = reviewDraft(
      lisbon,
      state.stages.lisbon!.drafts["LIS-0417"]!,
      state.ledger,
    );
    expect(review.claims.find((c) => c.id === "route")).toMatchObject({
      status: "open",
      counted: ["Shipment:LIS-0417.destination"],
      gap: "missing",
    });
    expect(review.claims.find((c) => c.id === "manifest")).toMatchObject({
      status: "open",
      counted: [],
      gap: "none",
    });
  });

  it("lists under a supported claim the cited facts that support it", () => {
    const draft = lisbonSolved().stages.lisbon!.drafts["LIS-0417"]!;
    const review = reviewDraft(lisbon, draft, lisbonSolved().ledger);
    expect(review.claims.find((c) => c.id === "route")).toMatchObject({
      status: "supported",
      counted: ROUTE_0417,
      gap: "none",
    });
    expect(review.claims.find((c) => c.id === "manifest")?.counted).toEqual([
      "Shipment:LIS-0417.manifest",
    ]);
  });

  it("tells cited facts that do not connect from a fact that is missing", () => {
    const review = (...keys: string[]) => {
      const state = run(
        afterReference(lisbon, begun()),
        cite("LIS-0417", "route", ...keys),
        { type: "name", leadId: "LIS-0417", binding: "country", value: "AO" },
      );
      return reviewDraft(
        lisbon,
        state.stages.lisbon!.drafts["LIS-0417"]!,
        state.ledger,
      ).claims.find((c) => c.id === "route");
    };
    // The shipment went to Luanda, and the country cited is Praia's.
    expect(review(ROUTE_0417[0]!, ROUTE_0522[1]!)).toMatchObject({
      status: "open",
      counted: [ROUTE_0417[0], ROUTE_0522[1]],
      gap: "disconnected",
    });
    expect(review(ROUTE_0417[0]!, ROUTE_0417[1]!)).toMatchObject({
      status: "open",
      gap: "missing",
    });
  });

  it("says when connected facts do not lead to the record chosen", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0417", "route", ...ROUTE_0417),
      { type: "name", leadId: "LIS-0417", binding: "country", value: "CV" },
    );
    const review = reviewDraft(
      lisbon,
      state.stages.lisbon!.drafts["LIS-0417"]!,
      state.ledger,
    );
    expect(review.claims.find((c) => c.id === "route")).toMatchObject({
      status: "open",
      counted: ROUTE_0417,
      gap: "mismatch",
    });
  });

  it("lists under a refuted claim the facts that contradict it", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0486", "cargo", "Shipment:LIS-0486.manifest"),
    );
    const review = reviewDraft(
      lisbon,
      state.stages.lisbon!.drafts["LIS-0486"]!,
      state.ledger,
    );
    expect(review.claims.find((c) => c.id === "manifest")).toMatchObject({
      status: "refuted",
      counted: ["Shipment:LIS-0486.manifest"],
    });
  });

  it("flags a citation that bears on no claim", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0417", "id", "Shipment:LIS-0417.id"),
    );
    const draft = state.stages.lisbon!.drafts["LIS-0417"]!;
    expect(reviewDraft(lisbon, draft, state.ledger).unrelated).toEqual([
      draft.citations[0]!.id,
    ]);
  });

  it("lets an absent border refute only when the whole list was retrieved", () => {
    const whole = run(
      afterReference(lisbon, begun()),
      cite("LIS-0522", "route", ...ROUTE_0522),
    );
    expect(
      reviewDraft(
        lisbon,
        whole.stages.lisbon!.drafts["LIS-0522"]!,
        whole.ledger,
      ).canRuleOut,
    ).toBe(true);
    const partial = structuredClone(whole);
    const borders = partial.ledger["Country:CV.borders"]!.fact.value;
    if (borders.kind === "list") borders.complete = false;
    expect(
      reviewDraft(
        lisbon,
        partial.stages.lisbon!.drafts["LIS-0522"]!,
        partial.ledger,
      ).canRuleOut,
    ).toBe(false);
  });

  it("keeps each lead's citations in its own draft", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0417", "cargo", "Shipment:LIS-0417.manifest"),
      cite("LIS-0522", "cargo", "Shipment:LIS-0522.manifest"),
      { type: "open-lead", leadId: "LIS-0417" },
    );
    const drafts = state.stages.lisbon!.drafts;
    expect(drafts["LIS-0417"]!.citations.map((c) => c.factKeys)).toEqual([
      ["Shipment:LIS-0417.manifest"],
    ]);
    expect(drafts["LIS-0522"]!.citations.map((c) => c.factKeys)).toEqual([
      ["Shipment:LIS-0522.manifest"],
    ]);
    expect(state.stages.lisbon!.activeLead).toBe("LIS-0417");
  });
});

describe("field checks and travel", () => {
  it("spends the quoted cost on a field check and leaves the stage open", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0522", "cargo", "Shipment:LIS-0522.manifest"),
    );
    const quoted = fieldCheckCost(env, state, "LIS-0522");
    const out = act(env, state, { type: "field-check", leadId: "LIS-0522" });
    expect(state.hoursLeft - out.state.hoursLeft).toBe(quoted);
    expect(out.state.stageId).toBe("lisbon");
    expect(out.state.ledger).toEqual(state.ledger);
    expect(out.notice).toMatchObject({
      kind: "dispatch",
      dispatch: { kind: "field-check", leadId: "LIS-0522" },
    });
    const again = act(env, out.state, {
      type: "field-check",
      leadId: "LIS-0522",
    });
    expect(again.notice?.kind).toBe("refused");
  });

  it("refuses a field check on a lead with a cited contradiction", () => {
    const state = run(
      afterReference(lisbon, begun()),
      cite("LIS-0522", "cargo", "Shipment:LIS-0522.manifest"),
      cite("LIS-0522", "route", ...ROUTE_0522),
    );
    expect(
      act(env, state, { type: "field-check", leadId: "LIS-0522" }).notice?.kind,
    ).toBe("refused");
  });

  it("refuses travel until every claim is supported and the destination is right", () => {
    const sent = afterReference(lisbon, begun());
    const half = run(
      sent,
      cite("LIS-0417", "cargo", "Shipment:LIS-0417.manifest"),
      {
        type: "name",
        leadId: "LIS-0417",
        binding: "country",
        value: "AO",
      },
    );
    const refused = act(env, half, { type: "proceed", leadId: "LIS-0417" });
    expect(refused.notice?.kind).toBe("refused");
    expect(refused.state.hoursLeft).toBe(half.hoursLeft);
    const wrong = run(lisbonSolved(), {
      type: "name",
      leadId: "LIS-0417",
      binding: "country",
      value: "ZA",
    });
    expect(
      act(env, wrong, { type: "proceed", leadId: "LIS-0417" }).notice?.kind,
    ).toBe("refused");
  });

  it("accepts either evidence route for a claim", () => {
    const state = run(
      afterReference(lisbon, begun()),
      {
        type: "edit",
        editor: `{ shipment(id: "LIS-0417") { inspection { finding } } country(code: "NA") { borders { name } } }`,
      },
      { type: "transmit" },
      cite(
        "LIS-0417",
        "inspection",
        "Shipment:LIS-0417.inspection",
        "Inspection:INS-LIS-0417.finding",
      ),
      cite(
        "LIS-0417",
        "route",
        "Shipment:LIS-0417.destination",
        "City:luanda.country",
        "Country:NA.borders",
      ),
      { type: "name", leadId: "LIS-0417", binding: "country", value: "AO" },
    );
    const review = reviewDraft(
      lisbon,
      state.stages.lisbon!.drafts["LIS-0417"]!,
      state.ledger,
    );
    expect(review.canProceed).toBe(true);
  });
});

function luandaSolved(from: MissionState): MissionState {
  return run(
    afterReference(luanda, from),
    cite(
      "LUA-012",
      "label",
      "Shipment:LIS-0417.intake",
      "IntakeRecord:INT-LUA-0417.consignee",
      "Shipment:LIS-0417.transferOrders",
      "TransferOrder:LUA-012.consignee",
    ),
    cite("LUA-012", "signer", "TransferOrder:LUA-012.authorizedBy"),
    { type: "name", leadId: "LUA-012", binding: "shipment", value: "LIS-0417" },
    {
      type: "name",
      leadId: "LUA-012",
      binding: "operative",
      value: "NIGHTJAR",
    },
  );
}

describe("finishing a case with two stages and a clock", () => {
  it("completes on time, independently", () => {
    const arrived = act(env, lisbonSolved(), {
      type: "proceed",
      leadId: "LIS-0417",
    });
    expect(arrived.state.stageId).toBe("luanda");
    expect(arrived.state.stages.luanda!.editor).toContain("Luanda");
    const out = act(env, luandaSolved(arrived.state), {
      type: "proceed",
      leadId: "LUA-012",
    });
    expect(out.state.status).toBe("complete");
    expect(out.state.outcome).toEqual({ mode: "independent", late: false });
    expect(out.events).toEqual([
      {
        type: "completed",
        missionId: "vanishing-azulejos",
        mode: "independent",
        late: false,
      },
    ]);
  });

  it("rejects the wrong signer", () => {
    const arrived = act(env, lisbonSolved(), {
      type: "proceed",
      leadId: "LIS-0417",
    });
    const wrong = run(luandaSolved(arrived.state), {
      type: "name",
      leadId: "LUA-012",
      binding: "operative",
      value: "COPPER_KITE",
    });
    const out = act(env, wrong, { type: "proceed", leadId: "LUA-012" });
    expect(out.notice?.kind).toBe("refused");
    expect(out.state.status).toBe("investigating");
  });

  it("continues untimed after the deadline with evidence, drafts and free help", () => {
    const before = run(
      afterReference(lisbon, begun()),
      cite("LIS-0486", "cargo", "Shipment:LIS-0486.manifest"),
      { type: "rule-out", leadId: "LIS-0486" },
    );
    const late = run(before, { type: "let-deadline-pass" });
    expect(late.clock).toBe("continuing");
    expect(late.ledger).toEqual(before.ledger);
    expect(late.stages.lisbon!.drafts).toEqual(before.stages.lisbon!.drafts);
    expect(late.dispatches.at(-1)?.text).toBe("Buyer has collected the crate");
    const hinted = run(late, { type: "hint" }, { type: "reveal" });
    expect(hinted.hoursLeft).toBe(0);
    expect(hinted.stages.lisbon!.solutionRevealed).toBe(true);
    const arrived = run(
      hinted,
      cite("LIS-0417", "cargo", "Shipment:LIS-0417.manifest"),
      cite("LIS-0417", "route", ...ROUTE_0417),
      { type: "name", leadId: "LIS-0417", binding: "country", value: "AO" },
      { type: "proceed", leadId: "LIS-0417" },
    );
    const out = act(env, luandaSolved(arrived), {
      type: "proceed",
      leadId: "LUA-012",
    });
    expect(out.state.outcome).toEqual({
      mode: "solution-revealed",
      late: true,
    });
  });
});

describe("help", () => {
  it("charges more for each step of the ladder and records the mode", () => {
    let state = begun();
    const spent: number[] = [];
    for (let step = 0; step < 4; step++) {
      const next = run(state, { type: "hint" });
      spent.push(state.hoursLeft - next.hoursLeft);
      state = next;
    }
    expect(spent).toEqual([...COSTS.hints]);
    expect(run(state, { type: "hint" }).hoursLeft).toBe(state.hoursLeft);
    expect(state.hintsTaken).toBe(4);
  });

  it("charges for the solution while the clock runs and reports it viewed", () => {
    const start = begun();
    const out = act(env, start, { type: "reveal" });
    expect(start.hoursLeft - out.state.hoursLeft).toBe(COSTS.solutionReveal);
    expect(out.events).toEqual([
      { type: "solution-viewed", missionId: "vanishing-azulejos" },
    ]);
  });

  it("ends a later mission at the deadline and still shows the solution free", () => {
    const later = envFor("borrowed-chronometer");
    const started = act(later, startMission(later), { type: "begin" }).state;
    const ended = act(later, started, { type: "let-deadline-pass" }).state;
    expect(ended.clock).toBe("ended");
    expect(act(later, ended, { type: "transmit" }).notice?.kind).toBe(
      "refused",
    );
    const shown = act(later, ended, { type: "reveal" });
    expect(shown.state.stages.genoa!.solutionRevealed).toBe(true);
    expect(shown.state.hoursLeft).toBe(0);
  });

  it("carries the editor into the next stage where a mission asks for it", () => {
    const vars = envFor("forwarding-address");
    const trieste = vars.mission.stages.trieste!;
    let state = act(vars, startMission(vars), { type: "begin" }).state;
    expect(state.stages.trieste!.variables).toContain("Trieste");
    const steps: Action[] = [
      { type: "edit", editor: trieste.referenceSolution as string },
      { type: "transmit" },
      cite("TRS-0611", "consignee", "Shipment:TRS-0611.consignee"),
      cite(
        "TRS-0611",
        "route",
        "Shipment:TRS-0611.destination",
        "City:istanbul.country",
        "Country:TR.continent",
      ),
      { type: "name", leadId: "TRS-0611", binding: "country", value: "TR" },
      { type: "proceed", leadId: "TRS-0611" },
    ];
    for (const step of steps) state = act(vars, state, step).state;
    expect(state.stageId).toBe("istanbul");
    expect(state.stages.istanbul!.editor).toBe(trieste.referenceSolution);
    expect(state.stages.istanbul!.variables).toContain("Trieste");
  });
});

describe("a case with no clock, judged from the ledger", () => {
  const untimed = envFor("vanishing-azulejos");
  const stages = untimed.mission.stages;
  const go = (state: MissionState, ...actions: Action[]): MissionState =>
    actions.reduce((s, action) => act(untimed, s, action).state, state);
  const open = (): MissionState => go(startMission(untimed), { type: "begin" });
  const send = (state: MissionState, stageId: string): MissionState =>
    go(
      state,
      { type: "edit", editor: stages[stageId]!.referenceSolution as string },
      { type: "transmit" },
    );
  const choose = (leadId: string, binding: string, value: string): Action => ({
    type: "name",
    leadId,
    binding,
    value,
  });

  it("tells a missing fact apart from a contrary one on a returned form", () => {
    const lead = "LIS-0417";
    const ask = (fields: string): MissionState =>
      go(
        open(),
        {
          type: "edit",
          editor: `query { city(name: "Lisbon") { departingShipments { ${fields} } } }`,
        },
        { type: "transmit" },
        { type: "open-lead", leadId: lead },
      );
    const claimOf = (state: MissionState) => {
      const out = act(untimed, state, { type: "proceed", leadId: lead });
      expect(out.notice?.kind).toBe("returned");
      return out.notice?.kind === "returned"
        ? out.notice.returned.claims.find((c) => c.id === "not-ceramic")
        : undefined;
    };
    const missing = claimOf(ask("id"));
    expect(missing?.status).toBe("open");
    expect(missing?.conflicts).toBeUndefined();
    const contrary = claimOf(ask("id manifest"));
    expect(contrary?.status).toBe("open");
    expect(contrary?.conflicts).toEqual([`Shipment:${lead}.manifest`]);
  });

  it("keeps pins separate from limited exhibits and reviews only the chosen documents", () => {
    const sent = send(
      {
        ...open(),
        stageId: "luanda",
        stages: { luanda: open().stages.manifests! },
      },
      "luanda",
    );
    const intake = "IntakeRecord:INT-LUA-0417";
    const wrong = "TransferOrder:LUA-011";
    const right = "TransferOrder:LUA-012";
    const leadId = "LUA-012";
    const picked = go(
      sent,
      { type: "bookmark", document: right },
      attach(intake),
      { type: "open-lead", leadId },
      choose(leadId, "shipment", "LIS-0417"),
      choose(leadId, "operative", "NIGHTJAR"),
      attach(wrong),
    );
    expect(picked.documentPins).toEqual([right]);
    expect(act(untimed, picked, attach(right)).notice).toMatchObject({
      kind: "refused",
    });
    expect(
      act(untimed, picked, { type: "proceed", leadId }).notice,
    ).toMatchObject({ kind: "returned" });
    const other = "LUA-011";
    const rival = go(
      picked,
      { type: "open-lead", leadId: other },
      choose(other, "operative", "COPPER_KITE"),
      attach(intake),
      attach(wrong),
    );
    expect(
      act(untimed, rival, { type: "proceed", leadId: other }).notice,
    ).toMatchObject({
      kind: "returned",
      returned: {
        claims: expect.arrayContaining([
          expect.objectContaining({
            status: "refuted",
            facts: [intake + ".consignee", wrong + ".consignee"],
          }),
        ]),
      },
    });
    const revised = go(
      rival,
      { type: "open-lead", leadId },
      attach(wrong),
      attach(right),
    );
    expect(revised.stages.luanda!.attachments?.[other]).toEqual([
      intake,
      wrong,
    ]);
    expect(
      act(untimed, revised, { type: "proceed", leadId }).state.status,
    ).toBe("complete");
  });

  it.each([
    ["intake { consignee { name } }", "IntakeRecord:INT-LUA-0417"],
    [
      "unloadingReceipt { labelConsignee { name } }",
      "UnloadingReceipt:UNL-LUA-0417",
    ],
  ])("accepts %s with either signature source", (arrival, doc) => {
    const leadId = "LUA-012";
    for (const signature of [
      "authorizedBy { codename }",
      "authorizationLog { signedBy { codename } }",
    ]) {
      const sent = go(
        {
          ...open(),
          stageId: "luanda",
          stages: { luanda: open().stages.manifests! },
        },
        {
          type: "edit",
          editor: `{ city(name:"Luanda"){ arrivingShipments { id ${arrival} transferOrders { id consignee { name } ${signature} } } } }`,
        },
        { type: "transmit" },
        { type: "open-lead", leadId },
        choose(leadId, "shipment", "LIS-0417"),
        choose(leadId, "operative", "NIGHTJAR"),
        attach(doc),
        attach("TransferOrder:LUA-012"),
      );
      expect(act(untimed, sent, { type: "proceed", leadId }).state.status).toBe(
        "complete",
      );
    }
  });

  it("prices nothing and cannot expire", () => {
    const start = open();
    expect(start.clock).toBe("none");
    expect(start.budget).toBe(0);
    const sent = send(start, "manifests");
    expect(sent.transmissions[0]?.cost).toBe(0);
    const helped = go(sent, { type: "hint" }, { type: "reveal" });
    expect(helped.hoursLeft).toBe(0);
    expect(helped.clock).toBe("none");
    expect(helped.stages.manifests!.hintStep).toBe(1);
    expect(helped.stages.manifests!.solutionRevealed).toBe(true);
    const passed = act(untimed, helped, { type: "let-deadline-pass" });
    expect(passed.state).toBe(helped);
  });

  it("returns a correct guess that no response proves", () => {
    // The starter query turns up the three shipments, and not their papers.
    const guessed = go(
      open(),
      { type: "transmit" },
      { type: "open-lead", leadId: "LIS-0486" },
    );
    const out = act(untimed, guessed, { type: "proceed", leadId: "LIS-0486" });
    expect(out.state.stageId).toBe("manifests");
    expect(out.state.dispatches).toHaveLength(0);
    expect(out.notice).toMatchObject({
      kind: "returned",
      returned: {
        leadId: "LIS-0486",
        order: "deduction",
        claims: [{ id: "not-ceramic", status: "open", facts: [] }],
      },
    });
  });

  it("accepts a proved conclusion with no citation, and keeps its evidence", () => {
    const sent = go(send(open(), "manifests"), {
      type: "open-lead",
      leadId: "LIS-0486",
    });
    expect(sent.stages.manifests!.drafts["LIS-0486"]!.citations).toEqual([]);
    const out = act(untimed, sent, { type: "proceed", leadId: "LIS-0486" });
    expect(out.state.stageId).toBe("routes");
    expect(out.notice).toMatchObject({
      kind: "dispatch",
      dispatch: {
        kind: "accepted",
        cost: 0,
        evidence: [
          { claim: "not-ceramic", facts: ["Shipment:LIS-0486.manifest"] },
        ],
      },
    });
    expect(deskStages(untimed.mission, "travel-order")).toEqual([
      "manifests",
      "routes",
      "travel-order",
    ]);
    expect(deskStages(untimed.mission, "luanda")).toEqual(["luanda"]);
  });

  it("returns a wrong crate with how far the responses reach", () => {
    const state = go(
      send(open(), "manifests"),
      { type: "open-lead", leadId: "LIS-0486" },
      { type: "proceed", leadId: "LIS-0486" },
    );
    const routes = go(send(state, "routes"), {
      type: "open-lead",
      leadId: "LIS-0417",
    });
    const out = act(untimed, routes, { type: "proceed", leadId: "LIS-0417" });
    expect(out.state.stageId).toBe("routes");
    expect(out.notice).toMatchObject({
      kind: "returned",
      returned: {
        claims: [
          {
            id: "no-road",
            status: "open",
            reached: { city: "luanda", country: "AO" },
          },
        ],
      },
    });
  });

  it("completes the travel order from facts already in the ledger", () => {
    let state = go(
      send(open(), "manifests"),
      { type: "open-lead", leadId: "LIS-0486" },
      { type: "proceed", leadId: "LIS-0486" },
    );
    state = go(
      send(state, "routes"),
      { type: "open-lead", leadId: "LIS-0522" },
      { type: "proceed", leadId: "LIS-0522" },
    );
    expect(state.stageId).toBe("travel-order");
    const sentSoFar = state.transmissions.length;

    // The wrong country comes back, with the country the responses show.
    const wrong = act(
      untimed,
      go(
        state,
        { type: "open-lead", leadId: "LIS-0417" },
        choose("LIS-0417", "country", "CV"),
      ),
      { type: "proceed", leadId: "LIS-0417" },
    );
    expect(wrong.notice).toMatchObject({
      kind: "returned",
      returned: {
        claims: [
          { id: "manifest", status: "supported" },
          { id: "route", status: "open", shows: { country: "AO" } },
        ],
      },
    });

    const travelled = act(
      untimed,
      go(wrong.state, choose("LIS-0417", "country", "AO")),
      { type: "proceed", leadId: "LIS-0417" },
    );
    expect(travelled.state.stageId).toBe("luanda");
    expect(travelled.state.transmissions).toHaveLength(sentSoFar);
    expect(travelled.notice).toMatchObject({
      dispatch: { kind: "travel", cost: 0 },
    });
    state = go(
      send(travelled.state, "luanda"),
      { type: "open-lead", leadId: "LUA-012" },
      choose("LUA-012", "shipment", "LIS-0417"),
      choose("LUA-012", "operative", "NIGHTJAR"),
      attach("IntakeRecord:INT-LUA-0417"),
      attach("TransferOrder:LUA-012"),
    );
    const out = act(untimed, state, { type: "proceed", leadId: "LUA-012" });
    expect(out.state.outcome).toEqual({ mode: "independent", late: false });
  });

  it("keeps the other choices when the lead changes", () => {
    const desk: MissionState = {
      ...send(open(), "routes"),
      stageId: "travel-order",
      stages: { "travel-order": open().stages.manifests! },
    };
    const state = go(
      desk,
      { type: "open-lead", leadId: "LIS-0522" },
      choose("LIS-0522", "country", "AO"),
      { type: "open-lead", leadId: "LIS-0417" },
    );
    expect(state.stages["travel-order"]!.drafts["LIS-0417"]!.bindings).toEqual({
      country: "AO",
    });
  });

  it("ignores a citation by hand", () => {
    const sent = send(open(), "manifests");
    const after = go(
      sent,
      cite("LIS-0486", "manifest", "Shipment:LIS-0486.manifest"),
    );
    expect(after).toBe(sent);
  });
});

describe("ruling out in The Guest Register", () => {
  const guest = envFor("guest-register");
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(guest, s, action).state, state);
  const begun = () => play(startMission(guest), { type: "begin" });

  it("rules out both wrong sightings from the reference query alone", () => {
    const sent = play(
      begun(),
      {
        type: "edit",
        editor: guest.mission.stages.luanda!.referenceSolution as string,
      },
      { type: "transmit" },
    );
    const out = play(
      sent,
      { type: "open-lead", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-027" },
      { type: "open-lead", leadId: "SGT-034" },
      { type: "rule-out", leadId: "SGT-034" },
    );
    const drafts = out.stages.luanda!.drafts;
    expect(drafts["SGT-027"]?.ruledOut).toBe(true);
    expect(drafts["SGT-034"]?.ruledOut).toBe(true);
    const struck = out.dispatches.filter((d) => d.kind === "ruled-out");
    expect(struck.every((d) => (d.evidence?.[0]?.facts.length ?? 0) > 0)).toBe(
      true,
    );
  });

  const send = (state: MissionState, editor: string) =>
    play(state, { type: "edit", editor }, { type: "transmit" });
  const inZanzibar = () =>
    play(
      send(begun(), guest.mission.stages.luanda!.referenceSolution as string),
      { type: "open-lead", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-027" },
      { type: "open-lead", leadId: "SGT-034" },
      { type: "rule-out", leadId: "SGT-034" },
      { type: "open-lead", leadId: "SGT-031" },
      { type: "name", leadId: "SGT-031", binding: "country", value: "TZ" },
      { type: "proceed", leadId: "SGT-031" },
    );

  it("leaves the form on the open lead when another is ruled out from the board", () => {
    const sent = play(
      send(begun(), guest.mission.stages.luanda!.referenceSolution as string),
      { type: "open-lead", leadId: "SGT-031" },
      { type: "rule-out", leadId: "SGT-027" },
    );
    expect(leadStatus(sent, "SGT-027")).toBe("ruled-out");
    expect(sent.stages.luanda!.activeLead).toBe("SGT-031");
  });

  it("puts every lead on the board, with each one's country and status", () => {
    const luanda = guest.mission.stages.luanda!;
    expect(Object.keys(luanda.leads ?? {})).toEqual([
      "SGT-027",
      "SGT-031",
      "SGT-034",
    ]);
    expect(leadCountry(guest, luanda, "SGT-031")).toBe("TZ");
    const sent = send(begun(), luanda.referenceSolution as string);
    const struck = play(
      sent,
      { type: "open-lead", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-027" },
    );
    expect(leadStatus(struck, "SGT-027")).toBe("ruled-out");
    expect(leadStatus(struck, "SGT-034")).toBe("open");
    // The board shows Mombasa's facts: the name given and the country.
    const facts = leadFacts(luanda, sent.ledger, "SGT-027");
    expect(facts).toContain("Sighting:SGT-027.nameGiven");
    expect(facts).toContain("City:mombasa.country");
    expect(facts).not.toContain("Sighting:SGT-034.nameGiven");
    expect(leadFacts(luanda, begun().ledger, "SGT-027")).toEqual([]);
  });

  it("keeps both Lunds in contention until a response separates them", () => {
    const there = inZanzibar();
    expect(there.stageId).toBe("zanzibar");
    const zanzibar = guest.mission.stages.zanzibar!;
    // D. Lund's file shows a cover name that no guest gave.
    const looked = send(
      there,
      'query { coverName(name: "D. Lund") { name operative { codename } sightings { id } } }',
    );
    expect(leadFacts(zanzibar, looked.ledger, "d-lund")).toContain(
      "CoverName:d-lund.operative",
    );
    const struck = play(
      looked,
      { type: "open-lead", leadId: "d-lund" },
      { type: "rule-out", leadId: "d-lund" },
    );
    expect(leadStatus(struck, "d-lund")).toBe("ruled-out");
    // The reference solution starts from the city and its sightings.
    const done = act(
      guest,
      play(
        send(struck, zanzibar.referenceSolution as string),
        { type: "open-lead", leadId: "dr-lund" },
        attach("Sighting:SGT-040"),
        attach("CoverName:dr-lund"),
        {
          type: "name",
          leadId: "dr-lund",
          binding: "operative",
          value: "MARBLE_HERON",
        },
      ),
      { type: "proceed", leadId: "dr-lund" },
    );
    expect(done.state.status).toBe("complete");
  });

  it("uses the retrieved country when changing travel leads and remembers explicit choices", () => {
    const fromLuanda = play(
      send(begun(), guest.mission.stages.luanda!.referenceSolution as string),
      { type: "choose-travel-lead", leadId: "SGT-031" },
    );
    expect(fromLuanda.stages.luanda?.drafts["SGT-031"]?.bindings.country).toBe(
      "TZ",
    );
    const changed = play(
      fromLuanda,
      { type: "name", leadId: "SGT-031", binding: "country", value: "KE" },
      { type: "choose-travel-lead", leadId: "SGT-034" },
    );
    expect(changed.stages.luanda?.drafts["SGT-034"]?.bindings.country).toBe(
      "MZ",
    );
    const restored = play(changed, {
      type: "choose-travel-lead",
      leadId: "SGT-031",
    });
    expect(restored.stages.luanda?.drafts["SGT-031"]?.bindings.country).toBe(
      "KE",
    );
  });

  it("holds the travel order while another lead is still in contention", () => {
    const sent = play(
      send(begun(), guest.mission.stages.luanda!.referenceSolution as string),
      { type: "open-lead", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-027" },
      { type: "open-lead", leadId: "SGT-031" },
      { type: "name", leadId: "SGT-031", binding: "country", value: "TZ" },
    );
    const luanda = guest.mission.stages.luanda!;
    expect(openRivals(luanda, sent, "SGT-031")).toEqual([
      "The Maputo sighting",
    ]);
    const held = act(guest, sent, { type: "proceed", leadId: "SGT-031" });
    expect(held.state.stageId).toBe("luanda");
    expect(held.state.hoursLeft).toBe(sent.hoursLeft);
    expect(held.notice).toMatchObject({
      kind: "refused",
      text: expect.stringContaining(
        "The Maputo sighting is still in contention",
      ) as string,
    });
    const struck = play(
      sent,
      { type: "open-lead", leadId: "SGT-034" },
      { type: "rule-out", leadId: "SGT-034" },
    );
    expect(openRivals(luanda, struck, "SGT-031")).toEqual([]);
    expect(
      act(guest, struck, { type: "proceed", leadId: "SGT-031" }).state.stageId,
    ).toBe("zanzibar");
  });

  it("rules out D. Lund from the dinner's own sighting, with no lookup of D. Lund", () => {
    const sent = send(
      inZanzibar(),
      'query { city(name: "Zanzibar City") { sightings { id note nameGiven { name operative { codename } } } } }',
    );
    expect(Object.keys(sent.ledger)).not.toContain(
      "CoverName:d-lund.sightings",
    );
    const struck = act(guest, sent, { type: "rule-out", leadId: "d-lund" });
    expect(leadStatus(struck.state, "d-lund")).toBe("ruled-out");
    expect(struck.notice?.kind).toBe("dispatch");
    const done = act(
      guest,
      play(
        struck.state,
        { type: "open-lead", leadId: "dr-lund" },
        attach("Sighting:SGT-040"),
        attach("CoverName:dr-lund"),
        {
          type: "name",
          leadId: "dr-lund",
          binding: "operative",
          value: "MARBLE_HERON",
        },
      ),
      { type: "proceed", leadId: "dr-lund" },
    );
    expect(done.state.status).toBe("complete");
  });

  it("accepts a proven deduction while an optional rival stays in contention", () => {
    const zanzibar = guest.mission.stages.zanzibar!;
    const named = play(
      send(inZanzibar(), zanzibar.referenceSolution as string),
      { type: "open-lead", leadId: "dr-lund" },
      attach("Sighting:SGT-040"),
      attach("CoverName:dr-lund"),
      {
        type: "name",
        leadId: "dr-lund",
        binding: "operative",
        value: "MARBLE_HERON",
      },
    );
    expect(leadStatus(named, "d-lund")).toBe("open");
    expect(formHold(zanzibar, named, "dr-lund", [])).toBeNull();
    expect(
      act(guest, named, { type: "proceed", leadId: "dr-lund" }).state.status,
    ).toBe("complete");
  });

  it("refuses to rule out a lead that no response contradicts", () => {
    const out = act(guest, begun(), { type: "rule-out", leadId: "SGT-027" });
    expect(out.notice).toMatchObject({
      kind: "refused",
      text: expect.stringContaining("do not yet contradict") as string,
    });
  });
});

describe("field check in The Quiet Consignee", () => {
  const callao = envFor("quiet-consignee");
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(callao, s, action).state, state);
  const send = (state: MissionState, editor: string) =>
    play(state, { type: "edit", editor }, { type: "transmit" });

  it("offers a check on the right company before the intake record is seen", () => {
    const looked = play(
      send(
        play(startMission(callao), { type: "begin" }),
        'query { company(name: "Meridian Freight") { name director { codename } } }',
      ),
      { type: "open-lead", leadId: "PE-MERIDIAN-FRT" },
      attach("Company:PE-MERIDIAN-FRT"),
      {
        type: "name",
        leadId: "PE-MERIDIAN-FRT",
        binding: "operative",
        value: "PEWTER_SWIFT",
      },
    );
    const returned = act(callao, looked, {
      type: "proceed",
      leadId: "PE-MERIDIAN-FRT",
    });
    expect(returned.notice).toMatchObject({
      kind: "returned",
      returned: { canFieldCheck: true },
    });
    expect(returned.state.hoursLeft).toBe(looked.hoursLeft);
    expect(fieldCheckCost(callao, looked, "PE-MERIDIAN-FRT")).toBe(2);

    const checked = act(callao, looked, {
      type: "field-check",
      leadId: "PE-MERIDIAN-FRT",
    });
    expect(checked.notice?.kind).toBe("dispatch");
    expect(checked.state.hoursLeft).toBe(looked.hoursLeft - 2);
    expect(checked.state.stageId).toBe("callao");
    expect(checked.state.status).not.toBe("complete");

    // The dispatch points to the intake record, which settles the claim.
    const found = send(
      checked.state,
      'query { shipment(id: "VAL-0733") { intake { consignee { name } } } }',
    );
    const done = act(callao, play(found, attach("IntakeRecord:INT-CAL-0733")), {
      type: "proceed",
      leadId: "PE-MERIDIAN-FRT",
    });
    expect(done.notice?.kind).toBe("dispatch");
  });
});

describe("formatted", () => {
  it("lays a request over several lines and keeps the word query if typed", () => {
    expect(formatted('query { country(name: "Chile") { name } }')).toBe(
      'query {\n  country(name: "Chile") {\n    name\n  }\n}',
    );
    expect(formatted('{ country(name: "Chile") { name } }')).toBe(
      '{\n  country(name: "Chile") {\n    name\n  }\n}',
    );
  });
});

describe("paperwork filed as a mutation in The Messengers' Fares", () => {
  const fares = envFor("messengers-fares");
  const stage = fares.mission.stages["sud-express"] as Stage;
  const [claims] = stage.referenceSolution as string[];
  const order = `mutation { fileTravelOrder(following: "JRN-0405", to: "Spain") { approved reasons hours to { name } } }`;
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(fares, s, action).state, state);
  const atStation = (): MissionState => {
    const begun = play(startMission(fares), { type: "begin" });
    const desk = begun.stages[begun.stageId]!;
    return {
      ...begun,
      stageId: "sud-express",
      stages: { "sud-express": { ...desk, editor: "", variables: "" } },
    };
  };
  const received = (state: MissionState) =>
    state.transmissions.at(-1)?.data as {
      fileTravelOrder: { approved: boolean; reasons: string[]; hours: number };
    };

  it("files a claim and keeps its receipt in the archive", () => {
    const state = play(
      atStation(),
      { type: "edit", editor: claims },
      { type: "transmit" },
    );
    expect(state.filed?.map((r) => r.id)).toEqual(["CLM-0001", "CLM-0002"]);
    expect(state.ledger["Voucher:VCH-0405.to"]?.fact.value).toEqual({
      kind: "ref",
      ref: "City:madrid",
    });
    const again = play(
      state,
      {
        type: "edit",
        editor: `{ claim(serial: "CLM-0001") { status journey { reference } } }`,
      },
      { type: "transmit" },
    );
    expect(again.transmissions.at(-1)?.data).toEqual({
      claim: { status: "ALREADY_PAID", journey: { reference: "JRN-0405" } },
    });
  });

  it("refuses a claim for anything but the fare", () => {
    const state = play(
      atStation(),
      {
        type: "edit",
        editor: `mutation { fileExpenseClaim(journey: "JRN-0405", amount: 412) { status remark voucher { reference } } }`,
      },
      { type: "transmit" },
    );
    expect(state.transmissions.at(-1)?.data).toEqual({
      fileExpenseClaim: {
        status: "REFUSED",
        remark: expect.stringContaining(
          "The fare for JRN-0405 is 412.5",
        ) as string,
        voucher: null,
      },
    });
  });

  it("returns a travel order without evidence, and charges only the transmission", () => {
    const start = atStation();
    const state = play(
      start,
      { type: "edit", editor: order },
      { type: "transmit" },
    );
    const receipt = received(state).fileTravelOrder;
    expect(receipt.approved).toBe(false);
    expect(receipt.reasons[0]).toMatch(/The archive has yet to establish/);
    expect(state.stageId).toBe("sud-express");
    expect(start.hoursLeft - state.hoursLeft).toBe(COSTS.transmission);
  });

  it("approves a supported travel order, and charges the journey as the travel control does", () => {
    let state = play(
      atStation(),
      { type: "edit", editor: claims },
      { type: "transmit" },
      { type: "open-lead", leadId: "JRN-0405" },
    );
    const before = state.hoursLeft;
    const control = act(
      fares,
      play(state, {
        type: "name",
        leadId: "JRN-0405",
        binding: "country",
        value: "ES",
      }),
      { type: "proceed", leadId: "JRN-0405" },
    );
    state = play(state, { type: "edit", editor: order }, { type: "transmit" });
    const receipt = received(state).fileTravelOrder;
    expect(receipt.approved).toBe(true);
    expect(receipt.reasons).toEqual([]);
    expect(state.stageId).toBe("madrid");
    expect(receipt.hours).toBe(before - control.state.hoursLeft);
    expect(before - state.hoursLeft).toBe(COSTS.transmission + receipt.hours);
    expect(state.dispatches.at(-1)?.kind).toBe("travel");
  });
});

describe("search warrants and warrants in The Handler's Road", () => {
  const road = envFor("handlers-road");
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(road, s, action).state, state);
  const at = (stageId: string): MissionState => {
    const begun = play(startMission(road), { type: "begin" });
    const desk = begun.stages[begun.stageId]!;
    return {
      ...begun,
      stageId,
      stages: { [stageId]: { ...desk, editor: "", variables: "" } },
    };
  };
  const send = (state: MissionState, editor: string, variables = "") =>
    play(state, { type: "edit", editor, variables }, { type: "transmit" });
  const last = (state: MissionState) => state.transmissions.at(-1)?.data;
  const SEARCH = `mutation S($premises: ID!, $urgency: Urgency = ROUTINE) {
    requestSearchWarrant(input: { premises: $premises, urgency: $urgency }) {
      serial granted remark findings { reference }
    }
  }`;
  const SIGHTINGS = `{ city(name: "Trieste") { sightings { operative { codename } } } operative(codename: "GILT_MAGPIE") { coverNames { name } } }`;
  const warrant = (codename: string) =>
    `mutation { requestWarrant(input: { subject: { operative: "${codename}" } }) { serial approved reasons hours } }`;

  it("files a search and puts what the police found in the ledger", () => {
    const state = send(
      at("lisbon"),
      `mutation { requestSearchWarrant(input: { premises: "PRM-1201" }) { granted findings { reference leftBy { name } currency { code } } } }`,
    );
    expect(state.filed?.map((r) => r.id)).toEqual(["SRW-0001"]);
    expect(state.ledger["Find:FND-1201.currency"]?.fact.value).toEqual({
      kind: "ref",
      ref: "Currency:MAD",
    });
  });

  it("refuses a search that does not quote the witness, and grants one that does", () => {
    const refused = send(
      at("tangier"),
      `mutation { requestSearchWarrant(input: { premises: "PRM-1211", statement: "He left." }) { granted findings { reference } } }`,
    );
    expect(last(refused)).toEqual({
      requestSearchWarrant: { granted: false, findings: [] },
    });
    const granted = send(
      at("tangier"),
      `mutation { requestSearchWarrant(input: {
        premises: "PRM-1211"
        statement: """
        Mr Corvo paid his bill and said, "Keep the change, I shan't need
        it where I'm going." Then he asked me the time of the evening boat.
        """
      }) { granted findings { reference } } }`,
    );
    expect(last(granted)).toEqual({
      requestSearchWarrant: {
        granted: true,
        findings: [{ reference: "FND-1211" }, { reference: "FND-1212" }],
      },
    });
  });

  it("searches watched premises only when the search is urgent", () => {
    const routine = send(at("valletta"), SEARCH, `{ "premises": "PRM-1223" }`);
    expect(last(routine)).toMatchObject({
      requestSearchWarrant: { granted: true, findings: [] },
    });
    const urgent = send(
      routine,
      SEARCH,
      `{ "premises": "PRM-1223", "urgency": "URGENT" }`,
    );
    expect(last(urgent)).toMatchObject({
      requestSearchWarrant: {
        serial: "SRW-0002",
        granted: true,
        findings: [{ reference: "FND-1223" }],
      },
    });
    const elsewhere = send(
      urgent,
      SEARCH,
      `{ "premises": "PRM-1221", "urgency": "URGENT" }`,
    );
    expect(last(elsewhere)).toMatchObject({
      requestSearchWarrant: { granted: false, findings: [] },
    });
  });

  it("approves a warrant the responses prove, and ends the case", () => {
    const start = send(at("trieste"), SIGHTINGS);
    const state = send(start, warrant("GILT_MAGPIE"));
    expect(last(state)).toEqual({
      requestWarrant: {
        serial: "WRT-0001",
        approved: true,
        reasons: [],
        hours: 0,
      },
    });
    expect(state.status).toBe("complete");
    expect(state.hoursLeft).toBe(start.hoursLeft - COSTS.transmission);
  });

  it("charges a rejected warrant, and says why", () => {
    const start = send(at("trieste"), SIGHTINGS);
    const state = send(start, warrant("BRASS_PIPIT"));
    const receipt = (
      last(state) as {
        requestWarrant: { approved: boolean; reasons: string[]; hours: number };
      }
    ).requestWarrant;
    expect(receipt.approved).toBe(false);
    expect(receipt.hours).toBe(COSTS.rejectedWarrant);
    expect(receipt.reasons.join(" ")).toContain("E. Corvo");
    expect(state.hoursLeft).toBe(
      start.hoursLeft - COSTS.transmission - COSTS.rejectedWarrant,
    );
    expect(state.status).toBe("investigating");
  });

  it("charges a warrant rejected from the form, and says what it cost", () => {
    const start = send(at("trieste"), SIGHTINGS);
    const rejected = act(road, start, {
      type: "proceed",
      leadId: "BRASS_PIPIT",
    });
    expect(rejected.state.hoursLeft).toBe(
      start.hoursLeft - COSTS.rejectedWarrant,
    );
    expect(rejected.notice?.kind).toBe("returned");
    if (rejected.notice?.kind === "returned") {
      expect(rejected.notice.returned.cost).toBe(COSTS.rejectedWarrant);
    }
  });

  it("closes the attempt when the deadline passes first", () => {
    const state = play(at("trieste"), { type: "let-deadline-pass" });
    expect(state.clock).toBe("ended");
    expect(road.mission.debrief.stampExpired).toBe("AT LARGE");
  });

  it("takes no warrant for a company at a stage that asks for an arrest, at no cost", () => {
    const start = at("trieste");
    const state = send(
      start,
      `mutation { requestWarrant(input: { subject: { company: "Adriatic Line" } }) { approved reasons hours } }`,
    );
    expect(last(state)).toMatchObject({
      requestWarrant: { approved: false, hours: 0 },
    });
    expect(state.hoursLeft).toBe(start.hoursLeft - COSTS.transmission);
  });

  it("returns a form that fills both boxes of WarrantSubject before transmission", () => {
    const start = at("trieste");
    const state = send(
      start,
      `mutation { requestWarrant(input: { subject: { operative: "GILT_MAGPIE", company: "Adriatic Line" } }) { approved } }`,
    );
    expect(state.rejected?.errors[0]?.message).toMatch(/exactly one field/);
    expect(state.hoursLeft).toBe(start.hoursLeft);
  });
});

describe("standing watches in The River Quay", () => {
  const quay = envFor("river-quay");
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(quay, s, action).state, state);
  const WATCH = `subscription { harbourWatch(port: "Lisbon") { note letter { paper carriedBy { name } } } }`;
  const begun = () => play(startMission(quay), { type: "begin" });
  const open = () =>
    play(begun(), { type: "edit", editor: WATCH }, { type: "transmit" });

  it("opens a watch for one hour and delivers nothing until hours pass", () => {
    const state = open();
    const start = begun();
    expect(start.hoursLeft - state.hoursLeft).toBe(COSTS.transmission);
    expect(state.watches).toHaveLength(1);
    expect(state.transmissions).toHaveLength(1);
    expect(state.transmissions[0]?.watch).toEqual({ n: 1 });
    expect(nextWatchEvent(state)).toEqual({ hours: 1, watch: 1 });
  });

  it("keeps watch at the hours to the next event, and delivers it for nothing", () => {
    const opened = open();
    const kept = play(opened, { type: "keep-watch" });
    expect(opened.hoursLeft - kept.hoursLeft).toBe(1);
    expect(kept.transmissions).toHaveLength(2);
    const event = kept.transmissions[1]!;
    expect(event.cost).toBe(0);
    expect(event.watch).toEqual({ n: 1, event: "HEV-1311" });
    expect(kept.ledger["Letter:LTR-1311.carriedBy"]?.sources).toEqual([
      expect.objectContaining({ transmission: 2 }),
    ]);
    const again = play(kept, { type: "keep-watch" });
    expect(kept.hoursLeft - again.hoursLeft).toBe(2);
    expect(again.transmissions.at(-1)?.watch?.event).toBe("HEV-1312");
  });

  it("delivers an event whose hour another action passes", () => {
    const state = play(open(), { type: "hint" });
    expect(state.transmissions.at(-1)?.watch?.event).toBe("HEV-1311");
  });

  it("refuses to keep watch with nothing coming, at no cost", () => {
    const done = play(open(), { type: "keep-watch" }, { type: "keep-watch" });
    const outcome = act(quay, done, { type: "keep-watch" });
    expect(outcome.notice?.kind).toBe("refused");
    expect(outcome.state.hoursLeft).toBe(done.hoursLeft);
  });

  it("loses the events that come while a watch is closed", () => {
    const closed = play(open(), { type: "close-watch", watch: 1 });
    expect(nextWatchEvent(closed)).toBeNull();
    const later = play(closed, { type: "hint" }, { type: "hint" });
    expect(later.transmissions).toHaveLength(1);
    // Opened again, the watch counts from the first posting, so the events
    // whose hours have passed do not come.
    const reopened = play(later, { type: "transmit" });
    expect(reopened.watches).toHaveLength(2);
    expect(nextWatchEvent(reopened)).toBeNull();
    expect(reopened.transmissions).toHaveLength(2);
  });

  it("transmits the operation chosen, where the editor holds several", () => {
    const two = `query A { cities { name } } query B { countries { name } }`;
    const none = act(quay, play(begun(), { type: "edit", editor: two }), {
      type: "transmit",
    });
    expect(none.notice?.kind).toBe("rejected");
    const chosen = play(
      begun(),
      { type: "edit", editor: two, operationName: "B" },
      { type: "transmit" },
    );
    expect(chosen.transmissions[0]?.operationName).toBe("B");
    expect(Object.keys(chosen.transmissions[0]?.data ?? {})).toEqual([
      "countries",
    ]);
  });
});

describe("the records a form lists first (SDD 8.2)", () => {
  const couriers = envFor("three-couriers");
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(couriers, s, action).state, state);

  it("links a sighting to its city and that city's country, and not to the other sightings' countries", () => {
    const stage1 = couriers.mission.stages.zanzibar!;
    const trail = couriers.mission.stages.trail!;
    const there = play(
      startMission(couriers),
      { type: "begin" },
      { type: "edit", editor: stage1.referenceSolution as string },
      { type: "transmit" },
      ...Object.keys(stage1.leadOutcomes ?? {}).flatMap((leadId): Action[] => [
        { type: "open-lead", leadId },
        { type: "rule-out", leadId },
      ]),
      { type: "open-lead", leadId: "GREY_PETREL" },
      { type: "proceed", leadId: "GREY_PETREL" },
      { type: "edit", editor: trail.referenceSolution as string },
      { type: "transmit" },
    );
    expect(there.stageId).toBe("trail");
    const linked = linkedRecords(there.ledger, "Sighting:SGT-052");
    expect(linked).toContain("City:lilongwe");
    expect(linked).toContain("Country:MW");
    expect(linked).not.toContain("Country:KE");
    expect(linked).not.toContain("Country:KM");
  });
});

describe("a field check on the Nairobi sighting in Three Couriers", () => {
  const couriers = envFor("three-couriers");
  const play = (state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(couriers, s, action).state, state);
  const onTrail = () => {
    const stage1 = couriers.mission.stages.zanzibar!;
    return play(
      startMission(couriers),
      { type: "begin" },
      { type: "edit", editor: stage1.referenceSolution as string },
      { type: "transmit" },
      ...Object.keys(stage1.leadOutcomes ?? {}).flatMap((leadId): Action[] => [
        { type: "open-lead", leadId },
        { type: "rule-out", leadId },
      ]),
      { type: "open-lead", leadId: "GREY_PETREL" },
      { type: "proceed", leadId: "GREY_PETREL" },
    );
  };
  const BORDERS_ONLY = `query { operative(codename: "GREY_PETREL") { sightings { id city { name country { name borders { name } } } } } }`;

  it("files sourced evidence after a border lookup, without moving the player", () => {
    const trail = couriers.mission.stages.trail!;
    const sent = play(
      onTrail(),
      { type: "edit", editor: BORDERS_ONLY },
      { type: "transmit" },
      { type: "open-lead", leadId: "SGT-054" },
      { type: "name", leadId: "SGT-054", binding: "country", value: "KE" },
    );
    const draft = sent.stages.trail!.drafts["SGT-054"]!;
    expect(reviewDraft(trail, draft, sent.ledger).canFieldCheck).toBe(true);
    const checked = act(couriers, sent, {
      type: "field-check",
      leadId: "SGT-054",
    });
    expect(checked.notice?.kind).toBe("dispatch");
    expect(checked.state.stageId).toBe("trail");
    expect(checked.state.hoursLeft).toBe(
      sent.hoursLeft - fieldCheckCost(couriers, sent, "SGT-054"),
    );
    expect(checked.state.dispatches.at(-1)?.text).toContain("files a copy");
    const record = checked.state.transmissions.at(-1)!;
    expect(record.fieldCheck).toBe(true);
    expect(record.cost).toBe(0);
    expect(
      checked.state.ledger["CoverName:a-serrano.sightings"]?.sources,
    ).toEqual([{ transmission: record.n, path: ["coverName", "sightings"] }]);
    expect(reviewDraft(trail, draft, checked.state.ledger).canRuleOut).toBe(
      true,
    );
    const arrived = play(
      checked.state,
      { type: "rule-out", leadId: "SGT-054" },
      { type: "name", leadId: "SGT-052", binding: "country", value: "MW" },
      { type: "proceed", leadId: "SGT-052" },
    );
    expect(arrived.stageId).toBe("lilongwe");
    expect(arrived.dispatches.at(-1)?.evidence).toContainEqual({
      claim: "papers",
      facts: ["CoverName:a-serrano.sightings"],
    });
  });
  it("lets either station settle the second departure from Lilongwe", () => {
    const trail = couriers.mission.stages.trail!;
    const stage = couriers.mission.stages.lilongwe!;
    const inLilongwe = play(
      onTrail(),
      { type: "edit", editor: trail.referenceSolution as string },
      { type: "transmit" },
      { type: "open-lead", leadId: "SGT-052" },
      { type: "name", leadId: "SGT-052", binding: "country", value: "MW" },
      { type: "proceed", leadId: "SGT-052" },
    );
    expect(inLilongwe.stageId).toBe("lilongwe");
    const about = (inner: string) =>
      `query { coverName(name: "T. Phiri") { sightings { id city { name country { name ${inner} } } } } }`;
    const routes = [
      {
        clue: "borders { name }",
        doubted: ["SGT-055", "MZ"],
        settled: "SGT-057",
        source: "Country:MZ.languages",
      },
      {
        clue: "languages { name }",
        doubted: ["SGT-057", "TZ"],
        settled: "SGT-055",
        source: "Country:ZW.borders",
      },
    ] as const;
    for (const { clue, doubted, settled, source } of routes) {
      const [leadId, country] = doubted;
      const sent = play(
        inLilongwe,
        { type: "edit", editor: about(clue) },
        { type: "transmit" },
        { type: "open-lead", leadId },
        { type: "name", leadId, binding: "country", value: country },
      );
      // One clue alone leaves the true lead and one rival standing.
      const review = (id: string, state: MissionState) =>
        reviewDraft(
          stage,
          play(state, { type: "open-lead", leadId: id }).stages.lilongwe!
            .drafts[id]!,
          state.ledger,
        );
      expect(review(settled, sent).canRuleOut).toBe(true);
      expect(review(leadId, sent).canRuleOut).toBe(false);
      expect(review(leadId, sent).canFieldCheck).toBe(true);
      const held = act(couriers, sent, { type: "proceed", leadId: "SGT-051" });
      expect(held.state.stageId).toBe("lilongwe");

      const checked = act(couriers, sent, { type: "field-check", leadId });
      expect(checked.notice?.kind).toBe("dispatch");
      expect(checked.state.stageId).toBe("lilongwe");
      expect(checked.state.hoursLeft).toBe(
        sent.hoursLeft - fieldCheckCost(couriers, sent, leadId),
      );
      expect(checked.state.dispatches.at(-1)?.text).toContain("files a copy");
      expect(checked.state.ledger[source]?.sources).toHaveLength(1);
      expect(review(leadId, checked.state).canRuleOut).toBe(true);
      const arrived = play(
        checked.state,
        { type: "rule-out", leadId },
        { type: "open-lead", leadId: "SGT-051" },
        { type: "name", leadId: "SGT-051", binding: "country", value: "ZM" },
        { type: "proceed", leadId: "SGT-051" },
      );
      expect(arrived.stageId).toBe("lusaka");
    }
  });
});

describe("filing a lead in one action (SDD 3.2)", () => {
  const couriers = envFor("three-couriers");
  const guest = envFor("guest-register");
  const playIn = (e: Env, state: MissionState, ...actions: Action[]) =>
    actions.reduce((s, action) => act(e, s, action).state, state);
  const sendIn = (e: Env, state: MissionState, query: string) =>
    playIn(e, state, { type: "edit", editor: query }, { type: "transmit" });
  const onTrail = () => {
    const zanzibar = couriers.mission.stages.zanzibar!;
    return playIn(
      couriers,
      sendIn(
        couriers,
        playIn(couriers, startMission(couriers), { type: "begin" }),
        zanzibar.referenceSolution as string,
      ),
      { type: "file", leadId: "GREY_PETREL" },
    );
  };
  const inLuanda = () =>
    sendIn(
      guest,
      playIn(guest, startMission(guest), { type: "begin" }),
      guest.mission.stages.luanda!.referenceSolution as string,
    );

  it("files a deduction whose responses settle it, and opens the trail", () => {
    expect(onTrail().stageId).toBe("trail");
  });

  it("travels from the case board once the responses settle the order", () => {
    const sent = sendIn(
      couriers,
      onTrail(),
      couriers.mission.stages.trail!.referenceSolution as string,
    );
    const filed = act(couriers, sent, { type: "file", leadId: "SGT-052" });
    expect(filed.state.stageId).toBe("lilongwe");
    expect(filed.state.hoursLeft).toBe(sent.hoursLeft - 2);
  });

  it("returns a wrong lead at no cost, with the country its city leads to", () => {
    const sent = sendIn(
      couriers,
      onTrail(),
      couriers.mission.stages.trail!.referenceSolution as string,
    );
    const filed = act(couriers, sent, { type: "file", leadId: "SGT-053" });
    expect(filed.state.stageId).toBe("trail");
    expect(filed.state.hoursLeft).toBe(sent.hoursLeft);
    expect(filed.notice?.kind).toBe("returned");
    expect(filed.state.stages.trail?.drafts["SGT-053"]?.bindings.country).toBe(
      "KM",
    );
  });

  it("keeps the refutation lesson: rivals still in contention hold the order", () => {
    const sent = inLuanda();
    const held = act(guest, sent, { type: "file", leadId: "SGT-031" });
    expect(held.state.stageId).toBe("luanda");
    expect(held.state.hoursLeft).toBe(sent.hoursLeft);
    // The form opens on the lead and gives the reason once, under its button.
    expect(held.notice).toBeUndefined();
    expect(held.state.stages.luanda?.activeLead).toBe("SGT-031");
    expect(
      formHold(guest.mission.stages.luanda!, held.state, "SGT-031", []),
    ).toContain("still in contention");
    const struck = playIn(
      guest,
      sent,
      { type: "rule-out", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-034" },
    );
    expect(
      act(guest, struck, { type: "file", leadId: "SGT-031" }).state.stageId,
    ).toBe("zanzibar");
  });

  it("fills a second box that the responses show, and files the deduction", () => {
    const inZanzibar = playIn(
      guest,
      inLuanda(),
      { type: "rule-out", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-034" },
      { type: "file", leadId: "SGT-031" },
    );
    expect(inZanzibar.stageId).toBe("zanzibar");
    const sent = sendIn(
      guest,
      inZanzibar,
      guest.mission.stages.zanzibar!.referenceSolution as string,
    );
    expect(
      act(guest, sent, { type: "file", leadId: "dr-lund" }).state.status,
    ).toBe("investigating");
    const filed = act(
      guest,
      playIn(
        guest,
        sent,
        attach("Sighting:SGT-040"),
        attach("CoverName:dr-lund"),
      ),
      { type: "file", leadId: "dr-lund" },
    );
    expect(filed.state.status).toBe("complete");
  });

  it("opens the form at no cost when a box is still the player's choice", () => {
    const sent = sendIn(
      couriers,
      onTrail(),
      `query { operative(codename: "GREY_PETREL") { sightings { id } } }`,
    );
    const filed = act(couriers, sent, { type: "file", leadId: "SGT-052" });
    expect(filed.state.stageId).toBe("trail");
    expect(filed.state.hoursLeft).toBe(sent.hoursLeft);
    expect(filed.state.stages.trail?.activeLead).toBe("SGT-052");
    expect(filed.notice).toBeUndefined();
  });

  it("only fills the form from a lead at a central filing", () => {
    const inZanzibar = playIn(
      guest,
      inLuanda(),
      { type: "rule-out", leadId: "SGT-027" },
      { type: "rule-out", leadId: "SGT-034" },
      { type: "file", leadId: "SGT-031" },
    );
    const sent = playIn(
      guest,
      sendIn(
        guest,
        inZanzibar,
        guest.mission.stages.zanzibar!.referenceSolution as string,
      ),
      attach("Sighting:SGT-040"),
      attach("CoverName:dr-lund"),
    );
    const chosen = act(guest, sent, { type: "choose", leadId: "dr-lund" });
    expect(chosen.notice).toBeUndefined();
    expect(chosen.state.status).toBe("investigating");
    expect(chosen.state.hoursLeft).toBe(sent.hoursLeft);
    expect(chosen.state.stages.zanzibar?.activeLead).toBe("dr-lund");
    expect(
      Object.keys(
        chosen.state.stages.zanzibar?.drafts["dr-lund"]?.bindings ?? {},
      ),
    ).not.toHaveLength(0);
    expect(
      act(guest, chosen.state, { type: "proceed", leadId: "dr-lund" }).state
        .status,
    ).toBe("complete");
  });

  it("files only the leads a stage lists, not an earlier sighting in the same records", () => {
    const sent = sendIn(
      couriers,
      onTrail(),
      couriers.mission.stages.trail!.referenceSolution as string,
    );
    const inLilongwe = sendIn(
      couriers,
      act(couriers, sent, { type: "file", leadId: "SGT-052" }).state,
      couriers.mission.stages.lilongwe!.referenceSolution as string,
    );
    expect(inLilongwe.stageId).toBe("lilongwe");
    expect(canFile(couriers, inLilongwe, "SGT-051")).toBe(true);
    expect(canFile(couriers, inLilongwe, "SGT-056")).toBe(false);
  });

  it("leaves warrants, terminal paperwork and confirmations to their own forms", () => {
    for (const [id, stageId] of [
      ["handlers-road", "trieste"],
      ["messengers-fares", "sud-express"],
      ["sealed-cabinet", "cabinet"],
    ] as const) {
      const e = envFor(id);
      const state = {
        ...playIn(e, startMission(e), { type: "begin" }),
        stageId,
      };
      expect(canFile(e, state, "any")).toBe(false);
      expect(act(e, state, { type: "file", leadId: "any" }).state).toBe(state);
    }
  });
});
