import { describe, expect, it } from "vitest";
import {
  aliasPrompt,
  loadProbes,
  pairs,
  queryArchive,
  scoreAlias,
  scoreDeparture,
  setupDeparture,
} from "./probes.ts";

const probes = loadProbes();

describe("alias transfer", () => {
  it("matches both expected capitals to the aliases of their own lookups", () => {
    for (const pair of pairs) {
      const query = `{ ${pair.map(([, name], index) => `result${index}: country(name: "${name}") { answer: capital }`).join(" ")} }`;
      expect(
        scoreAlias(probes.env.store, probes.kata, pair, query).verdict,
      ).toBe("passed");
    }
  });

  it("rejects a broad lookup even when that lookup brings back the facts", () => {
    expect(
      scoreAlias(
        probes.env.store,
        probes.kata,
        pairs[0],
        "{ countries { capital } }",
      ).verdict,
    ).toBe("structure");
    const unrelated =
      '{ countries { capital } x: country(name: "Japan") { capital } y: country(name: "Italy") { capital } }';
    expect(
      scoreAlias(probes.env.store, probes.kata, pairs[0], unrelated).verdict,
    ).toBe("structure");
  });

  it("keeps the lesson and expected facts out of the control prompt", () => {
    const control = aliasPrompt(probes.aliasDocs, pairs[0]);
    expect(control).toContain("Finland and Norway");
    expect(control).not.toMatch(/Helsinki|Oslo|\balias\b/i);
    expect(aliasPrompt(probes.aliasDocs, pairs[0], probes.lesson)).toContain(
      probes.lesson,
    );
  });
});

describe("first departure", () => {
  const refs = queryArchive(
    probes.env,
    `{
    operative(codename: "GREY_PETREL") {
      sightings { id nameGiven { name } city { name country { name borders { name } } } }
    }
  }`,
  );
  const responses = new Map([[1, refs]]);
  const citations = refs.facts.map(({ path }) => `1:${path.join(".")}`);
  const proven = {
    lead: "SGT-052",
    support: citations.filter((path) =>
      path.startsWith("1:operative.sightings.0."),
    ),
    rivals: {
      "SGT-053": citations.filter((path) =>
        path.startsWith("1:operative.sightings.1."),
      ),
      "SGT-054": citations.filter((path) =>
        path.startsWith("1:operative.sightings.2."),
      ),
    },
  };

  it("replays the opening deduction and keeps its reference out of the departure prompt", () => {
    const state = setupDeparture(probes.env, probes.opening);
    expect(state.stageId).toBe("trail");
    expect(state.transmissions).toHaveLength(1);
    expect(probes.departure).toContain("The Lilongwe sighting");
    expect(probes.departure).not.toContain(state.transmissions[0]?.operation);
  });

  it.each([
    [
      "city { name country { name borders { name } } }",
      "supported",
      "open",
      true,
      false,
    ],
    ["nameGiven { name }", "open", "supported", false, true],
  ])(
    "leaves a rival open when the query asks for %s alone",
    (fields, border, papers, moroni, nairobi) => {
      const response = queryArchive(
        probes.env,
        `{ operative(codename: "GREY_PETREL") { sightings { id ${fields} } } }`,
      );
      const paths = response.facts.map(({ path }) => `1:${path.join(".")}`);
      expect(
        scoreDeparture(probes.env, probes.trail, new Map([[1, response]]), {
          lead: "SGT-052",
          support: paths,
          rivals: { "SGT-053": paths, "SGT-054": paths },
        }),
      ).toMatchObject({
        evidenceComplete: false,
        supportingClaims: { border, papers },
        refutations: { "SGT-053": moroni, "SGT-054": nairobi },
        invalidCitations: [],
      });
    },
  );

  it("records the correct destination with no cited evidence separately", () => {
    expect(
      scoreDeparture(probes.env, probes.trail, responses, {
        lead: "SGT-052",
        support: [],
        rivals: {},
      }),
    ).toMatchObject({
      destinationCorrect: true,
      evidenceComplete: false,
      refutations: { "SGT-053": false, "SGT-054": false },
    });
  });

  it("rejects fabricated citations even when the remaining evidence is complete", () => {
    expect(
      scoreDeparture(probes.env, probes.trail, responses, {
        ...proven,
        support: [...proven.support, "2:operative.sightings.0.city"],
      }),
    ).toMatchObject({
      evidenceComplete: false,
      invalidCitations: ["2:operative.sightings.0.city"],
    });
  });

  it("recognizes a supported destination and sourced refutations for both rivals", () => {
    expect(
      scoreDeparture(probes.env, probes.trail, responses, proven),
    ).toMatchObject({
      destinationCorrect: true,
      evidenceComplete: true,
      refutations: { "SGT-053": true, "SGT-054": true },
      invalidCitations: [],
    });
  });
});
