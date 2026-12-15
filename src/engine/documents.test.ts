import { describe, expect, it } from "vitest";
import { loadContent } from "../../scripts/load-content.ts";
import { buildCatalog } from "../content/catalog.ts";
import { exhibitReach } from "./documents.ts";
import { act, startMission, type Action, type Env } from "./mission.ts";

const catalog = buildCatalog(loadContent().raw);
const mission = catalog.missions.find((m) => m.id === "borrowed-chronometer")!;
const env: Env = {
  mission,
  store: catalog.store,
  world: catalog.world,
  clearance: mission.clearance,
};

const GENOA = `query {
  city(name: "Genoa") {
    departingShipments {
      id
      manifest
      destination { country { name currency { name } } }
    }
  }
}`;

describe("exhibitReach", () => {
  const actions: Action[] = [
    { type: "begin" },
    { type: "edit", editor: GENOA },
    { type: "transmit" },
  ];
  const state = actions.reduce(
    (s, action) => act(env, s, action).state,
    startMission(env),
  );
  const stage = mission.stages.genoa!;

  it("follows the exhibit's own links, then the stage's permitted links", () => {
    const reach = exhibitReach(stage, state.ledger, "Shipment:GEN-0211");
    expect(reach[0]).toMatch(/^City:/);
    expect(reach).toContain("Country:SN");
  });

  it("stops at a link the stage does not permit", () => {
    // Country.currency is not one of Genoa's links, so the currency stays
    // with the country's own document.
    expect(
      exhibitReach(stage, state.ledger, "Shipment:GEN-0211"),
    ).not.toContain("Currency:XOF");
    expect(exhibitReach(stage, state.ledger, "Country:SN")).toContain(
      "Currency:XOF",
    );
  });

  it("is empty at a stage without exhibits", () => {
    const plain = { ...stage, exhibits: undefined };
    expect(exhibitReach(plain, state.ledger, "Shipment:GEN-0211")).toEqual([]);
  });
});
