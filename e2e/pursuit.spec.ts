import { expect, test } from "@playwright/test";
import {
  clock,
  exhibit,
  choose,
  draft,
  expectClean,
  openCase,
  openTool,
  press,
  readDebrief,
  seedCompleted,
  send,
  submit,
  TO_CLEARANCE_3,
  watchPage,
  type PageWatch,
} from "./helpers.ts";

let watch: PageWatch;

test.beforeEach(async ({ page, baseURL }) => {
  watch = await watchPage(page, baseURL ?? "");
});

test.afterEach(() => {
  expectClean(watch);
});

const COURIERS = `query {
  petrel: operative(codename: "GREY_PETREL") { codename organization { name } knownAssociates { codename } }
  ibis: operative(codename: "SABLE_IBIS") { codename organization { name } knownAssociates { codename } }
  falcon: operative(codename: "TIN_FALCON") { codename organization { name } knownAssociates { codename } }
}`;

const PHIRI = `query {
  coverName(name: "T. Phiri") {
    name
    operative { codename coverNames { name } }
    sightings { id city { name country { name borders { name } languages { name } } } }
  }
}`;

const PAYEE = `query {
  company(name: "Kafue Ceramics Trust") {
    name registeredIn { name languages { name } } director { codename organization { name } }
  }
}`;

const TRAIL = `query {
  operative(codename: "GREY_PETREL") {
    codename
    sightings { id nameGiven { name } city { name country { name borders { name } } } }
  }
}`;

test("the early pursuit identifies the courier, then catches up with him (SDD 3.4)", async ({
  page,
}) => {
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");

  // Stage 1 asks which courier is the quarry, so the Dossiers tab does not
  // say, before or after the three files come back.
  await openTool(page, "Dossiers");
  await expect(page.getByTestId("quarry")).toHaveCount(0);

  // Stage 1: three files under aliases identify the courier.
  await send(page, COURIERS);
  await expect(
    page.locator(".dossier h3", { hasText: "GREY_PETREL" }),
  ).toBeVisible();
  await expect(page.getByTestId("quarry")).toHaveCount(0);
  await choose(page, "Courier", "SABLE_IBIS");
  await submit(page, /^Rule out/);
  await choose(page, "Courier", "TIN_FALCON");
  await submit(page, /^Rule out/);
  await choose(page, "Courier", "GREY_PETREL");
  await submit(page, "Submit deduction");
  await expect(
    page.getByText(/three\s+sightings filed under GREY_PETREL/).first(),
  ).toBeVisible();

  // Once the deduction has identified the courier, his dossier comes first.
  await openTool(page, "Dossiers");
  await expect(page.getByTestId("quarry")).toContainText("GREY_PETREL");
  await expect(page.locator(".dossier").first()).toHaveAttribute(
    "data-testid",
    "quarry",
  );

  // Stage 2: the three sightings are on the board and the map before any
  // transmission at this stage.
  const starter = page.getByRole("textbox", { name: "GraphQL query" });
  await expect(starter).toContainText(
    "Ask for the facts you need to decide which sighting to follow.",
  );
  await expect(starter).not.toContainText(/\bborders\b|\bnameGiven\b/);
  await openTool(page, "Case");
  await expect(
    page.getByTestId("case-board").locator(".board__lead"),
  ).toHaveCount(3);
  await openTool(page, "Map");
  const leads = page.getByTestId("map-leads");
  await expect(leads.locator("li")).toHaveCount(3);
  await expect(leads.locator("li").nth(0)).toContainText(
    "The Lilongwe sighting, in Lilongwe, Malawi",
  );
  // In the narrow tools panel the map still frames every lead by name, in
  // type that can be read, and is tall enough to see the region.
  const map = page.locator(".tools__panel svg.map");
  await expect(map.locator("text")).toHaveCount(3);
  const layout = await map.evaluate((svg) => {
    const frame = svg.getBoundingClientRect();
    return {
      height: frame.height,
      labels: [...svg.querySelectorAll("text")].map((text) => {
        const box = text.getBoundingClientRect();
        return {
          name: text.textContent,
          inside:
            box.left >= frame.left &&
            box.right <= frame.right &&
            box.top >= frame.top &&
            box.bottom <= frame.bottom,
          height: box.height,
        };
      }),
    };
  });
  expect(layout.height).toBeGreaterThanOrEqual(240);
  for (const label of layout.labels) {
    expect(label.inside, `${label.name ?? ""} is inside the map`).toBe(true);
    expect(label.height, `${label.name ?? ""} can be read`).toBeGreaterThan(11);
  }

  await send(page, TRAIL);
  await choose(page, "Sighting", "SGT-053");
  await submit(page, /^Rule out/);
  await expect(draft(page)).toContainText("nobody crosses into them by land");
  // A lead can also be struck off from its card on the case board. The true
  // lead's card offers the button too, and the archive refuses it at no cost.
  await openTool(page, "Case");
  const board = page.getByTestId("case-board");
  await board
    .getByTestId("lead-SGT-052")
    .getByRole("button", { name: /^Rule out/ })
    .click();
  await expect(board.getByTestId("lead-SGT-052")).toContainText(
    "cannot be ruled out",
  );
  await board
    .getByTestId("lead-SGT-054")
    .getByRole("button", { name: /^Rule out/ })
    .click();
  await expect(board.getByTestId("lead-SGT-054")).toHaveAttribute(
    "data-status",
    "ruled-out",
  );
  await expect(draft(page)).toContainText("does not belong with the reports");
  // The map chooses a lead on the form, with the country it points to. A
  // struck lead offers no choice.
  await openTool(page, "Map");
  await expect(
    page.getByTestId("map-leads").locator("li").nth(1).getByRole("button"),
  ).toHaveCount(0);
  await page
    .getByTestId("map-leads")
    .locator("li")
    .first()
    .getByRole("button", { name: /^Choose .* on the form/ })
    .click();
  await expect(draft(page).getByLabel("Country of the sighting")).toHaveValue(
    "MW",
  );
  await expect(
    draft(page).getByRole("button", { name: /^Travel/ }),
  ).toContainText("hours");
  await submit(page, /^Travel/);

  // Lilongwe: the courier has gone on, under a new name, which the dossier
  // now holds once a response returns it.
  await expect(
    page.getByText(/signed the bureau's book as T\. Phiri/).first(),
  ).toBeVisible();
  await send(page, PHIRI);
  await openTool(page, "Dossiers");
  await expect(page.getByTestId("quarry")).toContainText("T. Phiri");
  await openTool(page, "Case");
  const next = page.getByTestId("case-board");
  await expect(next.locator(".board__lead")).toHaveCount(3);
  await expect(next.getByTestId("lead-SGT-055")).toHaveAttribute(
    "data-status",
    "open",
  );
  await press(
    page
      .locator(".results")
      .getByRole("button", { name: /Choose SGT-051 on the form/ })
      .first(),
  );
  await expect(draft(page).getByLabel("Country of the sighting")).toHaveValue(
    "ZM",
  );
  await submit(page, /^Travel/);

  // Lusaka: the player lands just after the courier has left, and the map
  // shows both journeys.
  await expect(
    page.getByText(/left an hour before your\s+plane came in/).first(),
  ).toBeVisible();
  await expect(page.getByText(/lodged three payments/).first()).toBeVisible();
  await openTool(page, "Map");
  await expect(page.getByTestId("route")).toContainText("Tanzania to Malawi");
  await expect(page.getByTestId("route")).toContainText("Malawi to Zambia");
});

const BORDERS_ONLY = `query {
  operative(codename: "GREY_PETREL") {
    sightings { id city { name country { name borders { name } } } }
  }
}`;

test("a field check on a wrong turn is drawn as a visit, and the player stays put (SDD 3.5)", async ({
  page,
}) => {
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");
  await send(page, COURIERS);
  await choose(page, "Courier", "SABLE_IBIS");
  await submit(page, /^Rule out/);
  await choose(page, "Courier", "TIN_FALCON");
  await submit(page, /^Rule out/);
  await choose(page, "Courier", "GREY_PETREL");
  await submit(page, "Submit deduction");

  // The borders alone leave Nairobi half proved: Kenya borders Tanzania,
  // and nothing yet says which name the watcher copied.
  // The case board offers a field check at the price it shows.
  await send(page, BORDERS_ONLY);
  await openTool(page, "Case");
  const nairobi = page.getByTestId("lead-SGT-054");
  await expect(nairobi.getByTestId("lead-prices")).toContainText(
    "for the round trip",
  );
  await nairobi.getByRole("button", { name: /Visit and return/ }).click();
  await expect(nairobi).toHaveAttribute("data-status", "field-checked");
  await expect(draft(page)).toContainText("files a copy");
  await draft(page)
    .getByRole("button", { name: "Read the filed archive response" })
    .click();
  await expect(page.getByText("Response 3 of 3 · Field check")).toBeVisible();
  await nairobi.getByRole("button", { name: /^Rule out/ }).click();
  await expect(nairobi).toHaveAttribute("data-status", "ruled-out");

  // The map draws the visit out and back, and the player is still in
  // Tanzania.
  await openTool(page, "Map");
  await expect(page.locator(".tools__panel")).toContainText(
    "You are in Tanzania.",
  );
  await expect(page.getByTestId("map-visit")).toHaveCount(1);
  await expect(page.getByTestId("route")).toContainText(
    "A field check from Tanzania to Nairobi, Kenya, and back",
  );
  await choose(page, "Sighting", "SGT-052");
  await choose(page, "Country of the sighting", "MW");
  await submit(page, /^Travel/);
  await expect(draft(page).getByTestId("returned")).toBeVisible();
  await send(
    page,
    '{operative(codename:"GREY_PETREL"){sightings{id nameGiven{name}}}}',
  );
  await submit(page, /^Travel/);
  await expect(
    page.getByText(/the night bus brought A\. Serrano/i).first(),
  ).toBeVisible();
  await send(page, PHIRI);
  await choose(page, "Sighting", "SGT-051");
  await choose(page, "Country of the sighting", "ZM");
  await submit(page, /^Travel/);
  await expect(draft(page).getByTestId("evidence-rule")).toContainText(
    "reads the languages",
  );
  await send(page, PAYEE);
  await choose(page, "Payee", "MZ-KAFUE");
  await exhibit(page, "Kafue Ceramics Trust", "company");
  await exhibit(page, "MARBLE_HERON", "operative", "operative · MARBLE_HERON");
  await submit(page, "Submit deduction");
  await readDebrief(page, "PAYMENT STOPPED");
  await expect(page.getByTestId("pursuit-recap")).toContainText(
    "Zanzibar City → Nairobi → Zanzibar City",
  );
  await expect(page.getByTestId("pursuit-recap")).toContainText(
    "early departure",
  );
  await expect(page.getByText(/You sent 5 transmissions/)).toBeVisible();
});

const LANGUAGES_ONLY = `query {
  coverName(name: "T. Phiri") {
    sightings { id city { name country { name languages { name } } } }
  }
}`;

test("the second departure requires proof after a local report (SDD 3.4)", async ({
  page,
}) => {
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");
  await send(page, COURIERS);
  await choose(page, "Courier", "GREY_PETREL");
  await submit(page, "Submit deduction");
  await send(page, TRAIL);
  await choose(page, "Sighting", "SGT-052");
  await choose(page, "Country of the sighting", "MW");
  await submit(page, /^Travel/);

  // The starter asks the question and does not list the fields to ask for.
  const editor = page.locator(".cm-content");
  await expect(editor).toContainText(
    "Ask for the facts you need to decide which sighting to follow.",
  );
  await expect(editor).not.toContainText("borders");
  await expect(editor).not.toContainText("languages");

  // The languages alone rule out Maputo and leave Dar es Salaam half
  // proved: English is one of Tanzania's languages, and nothing yet says
  // whether Tanzania borders Zimbabwe.
  await send(page, LANGUAGES_ONLY);
  await openTool(page, "Case");
  const dar = page.getByTestId("lead-SGT-057");
  await expect(dar.getByTestId("lead-prices")).toContainText(
    "for the round trip",
  );
  await dar.getByRole("button", { name: /Visit and return/ }).click();
  await expect(dar).toHaveAttribute("data-status", "field-checked");
  await expect(draft(page)).toContainText("files a copy");
  await draft(page)
    .getByRole("button", { name: "Read the filed archive response" })
    .click();
  await expect(page.getByText("Response 4 of 4 · Field check")).toBeVisible();
  await dar.getByRole("button", { name: /^Rule out/ }).click();
  await expect(dar).toHaveAttribute("data-status", "ruled-out");
  await expect(
    page.getByText(/Tanzania and Zimbabwe share no land\s+border/).first(),
  ).toBeVisible();

  await openTool(page, "Map");
  await expect(page.locator(".tools__panel")).toContainText(
    "You are in Malawi.",
  );
  await expect(page.getByTestId("route")).toContainText(
    "A field check from Malawi to Dar es Salaam, Tanzania, and back",
  );
  await choose(page, "Sighting", "SGT-051");
  await choose(page, "Country of the sighting", "ZM");
  await submit(page, /^Travel/);
  await expect(draft(page).getByTestId("returned")).toBeVisible();
  await send(page, '{country(name:"Zambia"){borders{name}}}');
  await submit(page, /^Travel/);
  await expect(
    page.getByText(/changed kwacha for kwacha/).first(),
  ).toBeVisible();
  expectClean(watch);
});

test("a settled lead is filed from its card in one action, and a wrong one comes back free (SDD 3.2)", async ({
  page,
}) => {
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");

  // Stage 1: the deduction is filed from the courier's record in Findings.
  // A known associate inside a courier's file is not a lead of its own.
  await send(page, COURIERS);
  await expect(
    page.getByRole("button", { name: /^Submit as the deduction: OPAL_WREN/ }),
  ).toHaveCount(0);
  await page
    .locator(".results")
    .getByRole("button", { name: "Submit as the deduction: GREY_PETREL" })
    .first()
    .click();
  await expect(
    page.getByText(/three\s+sightings filed under GREY_PETREL/).first(),
  ).toBeVisible();

  // Stage 2: every card offers the journey its responses lead to, with the
  // fare. The Moroni card is wrong, and the archive returns it at no cost.
  await send(page, TRAIL);
  await openTool(page, "Case");
  const board = page.getByTestId("case-board");
  await expect(
    board.getByTestId("lead-SGT-053").getByRole("button", {
      name: /^Travel to Comoros \(\d+ hours?\)/,
    }),
  ).toBeVisible();
  await board
    .getByTestId("lead-SGT-053")
    .getByRole("button", { name: /^Travel to Comoros/ })
    .click();
  await expect(page.getByText(/returned/i).first()).toBeVisible();
  await openTool(page, "Case");
  await page
    .getByTestId("case-board")
    .getByTestId("lead-SGT-052")
    .getByRole("button", {
      name: "Travel to Malawi (2 hours): The Lilongwe sighting",
    })
    .click();
  await expect(
    page.getByText(/signed the bureau's book as T\. Phiri/).first(),
  ).toBeVisible();

  // The form's own lead box no longer fills the other box.
  await send(page, PHIRI);
  await choose(page, "Sighting", "SGT-055");
  await expect(draft(page).getByLabel("Country of the sighting")).toHaveValue(
    "",
  );
});

test("the compact route keeps the player's work through a Maputo detour", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");
  const pursuit = page.getByRole("region", { name: "Pursuit" });
  await expect(pursuit).toContainText("27 hours");
  await send(page, COURIERS);
  await choose(page, "Courier", "GREY_PETREL");
  await submit(page);
  await expect(pursuit).toContainText("Early departure reserved");
  await send(page, TRAIL);
  await choose(page, "Sighting", "SGT-052");
  await choose(page, "Country of the sighting", "MW");
  await submit(page, /^Travel/);
  await expect(pursuit).toContainText("T. Phiri");
  await expect(pursuit.locator("img")).toBeVisible();
  await expect(pursuit.locator(".journey")).not.toBeVisible();
  await expect(pursuit.locator("svg")).not.toBeVisible();
  await press(pursuit.getByRole("button", { name: "Expand map" }));
  await expect(pursuit.locator("svg")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByTestId("pursuit-pin-SGT-055").locator("circle").click();
  const inspection = page.getByTestId("inspection");
  await expect(inspection).toContainText("Maputo");
  await expect(
    inspection.getByRole("button", { name: /Visit and return/ }),
  ).toBeDisabled();
  await press(pursuit.getByRole("button", { name: "Collapse map" }));
  await send(page, LANGUAGES_ONLY.replace("languages", "borders"));
  await press(page.getByRole("button", { name: "Expand editor" }));
  await expect(page.getByTestId("query-editor")).toContainText("borders");
  await press(page.getByRole("button", { name: "Shrink editor" }));
  await press(pursuit.getByRole("button", { name: /^Lusaka/ }));
  await expect(
    inspection.getByRole("button", { name: /Visit and return/ }),
  ).toBeEnabled();
  await press(pursuit.getByRole("button", { name: /^Maputo/ }));
  await press(
    inspection.getByRole("button", { name: "Visit and return (2 hours)" }),
  );
  await expect(pursuit).toContainText("Back in Lilongwe");
  await expect(clock(page)).toContainText("22 hours");
  await page.reload();
  await expect(pursuit).toContainText("Lilongwe → Maputo → Lilongwe");
  await expect(page.getByTestId("query-editor")).toContainText("borders");
  await choose(page, "Sighting", "SGT-051");
  await choose(page, "Country of the sighting", "ZM");
  await submit(page, /^Travel/);
  await expect(draft(page).getByTestId("returned")).toBeVisible();
  await expect(clock(page)).toContainText("22 hours");
  await send(page, '{country(name:"Zambia"){languages{name}}}');
  await submit(page, /^Travel/);
  await expect(pursuit).toContainText("Cairo Road");
  await expect(clock(page)).toContainText("19 hours");
});

test("three separate queries miss the early departure but leave the journey open", async ({
  page,
}) => {
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");
  for (const code of ["GREY_PETREL", "SABLE_IBIS", "TIN_FALCON"])
    await send(
      page,
      `{operative(codename:"${code}"){codename organization{name} knownAssociates{codename}}}`,
    );
  await choose(page, "Courier", "GREY_PETREL");
  await submit(page);
  await page.reload();
  const pursuit = page.getByRole("region", { name: "Pursuit" });
  await expect(pursuit).toContainText("Later departure");
  await send(page, TRAIL);
  await press(pursuit.getByRole("button", { name: "Lilongwe · 3 hours" }));
  await press(
    page
      .getByTestId("inspection")
      .getByRole("button", { name: /Travel to Malawi \(3 hours\)/ }),
  );
  await expect(pursuit).toContainText("T. Phiri");
  await expect(clock(page)).toContainText("22 hours");
  await expect(
    pursuit.getByRole("button", { name: "Lusaka · 2 hours" }),
  ).toBeVisible();
});

test("visits show local scenes, preserve proof and keep confirmed arrivals distinct", async ({
  page,
}) => {
  await seedCompleted(page, [...TO_CLEARANCE_3]);
  await openCase(page, "three-couriers");
  const pursuit = page.getByRole("region", { name: "Pursuit" });
  const visit = async (city: string) => {
    await press(pursuit.getByRole("button", { name: new RegExp("^" + city) }));
    await press(
      page
        .getByTestId("inspection")
        .getByRole("button", { name: /Visit and return/ }),
    );
    await expect(pursuit.getByRole("heading", { name: city })).toBeVisible();
    await expect
      .poll(() =>
        pursuit
          .locator("img")
          .evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  };
  await send(page, COURIERS);
  await choose(page, "Courier", "GREY_PETREL");
  await submit(page);
  await send(
    page,
    '{operative(codename:"GREY_PETREL"){sightings{id nameGiven{name}}}}',
  );
  await visit("Moroni");
  await expect(pursuit).toContainText("ferry");
  await visit("Lilongwe");
  await expect(pursuit).toContainText("Malawi shares");
  await expect(pursuit).not.toContainText("T. Phiri");
  await page.reload();
  await expect(pursuit).toContainText("Early departure reserved");
  await send(page, BORDERS_ONLY);
  await choose(page, "Sighting", "SGT-052");
  await choose(page, "Country of the sighting", "MW");
  await submit(page, /^Travel/);
  await expect(pursuit).toContainText("T. Phiri");
  await send(page, LANGUAGES_ONLY);
  await visit("Lusaka");
  await expect(pursuit).toContainText("Zambia shares");
  await expect(pursuit).not.toContainText("payment slips");
  await pursuit.getByRole("button", { name: "Skip journey" }).click();
  await expect(pursuit).toContainText("Back in Lilongwe");
});
