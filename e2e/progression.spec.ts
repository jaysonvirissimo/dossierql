import { expect, test } from "@playwright/test";
import {
  exhibit,
  choose,
  clock,
  draft,
  expectClean,
  openCase,
  openTool,
  press,
  record,
  send,
  submit,
  watchPage,
  type PageWatch,
  readDebrief,
} from "./helpers.ts";

let watch: PageWatch;

test.beforeEach(async ({ page, baseURL }) => {
  watch = await watchPage(page, baseURL ?? "");
});

test.afterEach(() => {
  expectClean(watch);
});

const CONSIGNEE = `query {
  shipment(id: "VAL-0733") {
    shipper { name director { codename } }
    intake { consignee { name director { codename } } }
  }
}`;

test("a player who knows GraphQL is promoted by placement", async ({
  page,
}) => {
  await page.goto("./#/");
  await expect(page.locator(".shell-bar__rank")).toHaveText("Clearance 1");
  const locked = page.locator(".case", {
    has: page.locator(".case__title", { hasText: "Three Couriers" }),
  });
  await expect(locked).toContainText("Locked: needs clearance 3");
  await expect(locked).toContainText(
    "Pass the level 2 assessment, The Quiet Consignee, to open this case.",
  );

  // The level 2 assessment is open to anyone. It waits in the placement
  // group, and is marked as a placement.
  await press(page.locator(".placements summary"));
  const assessment = page.locator(".case", {
    has: page.locator(".case__title", { hasText: "The Quiet Consignee" }),
  });
  await expect(assessment).toContainText("Placement");
  await page.goto("./#/mission/quiet-consignee");
  await expect(
    page.getByText(/attempting this assessment as a placement/),
  ).toBeVisible();
  await expect(page.getByText(/archive as seen at clearance 2/)).toBeVisible();
  await press(page.getByRole("button", { name: "Open the terminal" }));

  // An assessment opens with a blank editor.
  await expect(page.getByRole("textbox", { name: "GraphQL query" })).toHaveText(
    "",
  );

  // The terminal runs against clearance 2: Company.director exists here.
  await send(page, CONSIGNEE);
  await expect(page.locator(".errors")).toHaveCount(0);
  // The form offers the companies the response turned up, by their names.
  await draft(page)
    .getByLabel("Receiving company")
    .selectOption({ label: "Meridian Freight" });
  await choose(page, "Director", "PEWTER_SWIFT");
  await exhibit(page, "Meridian Freight", "intake record");
  await exhibit(page, "Meridian Freight", "company");
  await submit(page);
  await readDebrief(page);

  await expect(page.getByTestId("stamp")).toHaveText("HELD");
  await expect(
    page.getByText(/Placement passed. You now hold clearance 3/),
  ).toBeVisible();
  // The new rank is stamped beside the outcome (SDD 3.8).
  await expect(page.getByTestId("rank-stamp")).toHaveText("Clerk");
  await expect(
    page.getByText(/clearance 3 and the title of Clerk/),
  ).toBeVisible();
  await expect(page.locator(".shell-bar__rank")).toHaveText("Clearance 3");

  // Placement grants the cards for the levels skipped, and opens their cases.
  await page.goto("./#/manual");
  const cards = page.locator(".cards");
  await expect(cards.locator(".card--sealed")).toHaveCount(11);
  await expect(cards.locator(".card:not(.card--sealed)")).toHaveCount(2);
  await page.goto("./#/");
  await expect(
    page.locator(".case", {
      has: page.locator(".case__title", { hasText: "Three Couriers" }),
    }),
  ).not.toContainText("Locked");
  // The desk points a promoted player at the new level.
  await expect(page.locator(".case--next")).toHaveCount(1);
  await expect(page.locator(".case--next")).toContainText("Three Couriers");
  await expect(
    page.locator(".case", {
      has: page.locator(".case__title", { hasText: "The Paymaster" }),
    }),
  ).toContainText("Locked: needs clearance 4");
});

test("a placement finished with the solution revealed does not promote", async ({
  page,
}) => {
  await openCase(page, "quiet-consignee");
  await openTool(page, "Hints");
  await press(page.getByRole("button", { name: /^View the solution/ }));
  await expect(page.getByTestId("reference-solution")).toBeVisible();
  await send(page, CONSIGNEE);
  await draft(page)
    .getByLabel("Receiving company")
    .selectOption({ label: "Meridian Freight" });
  // The list shows the company that is chosen.
  await expect(
    draft(page).getByLabel("Receiving company").locator("option:checked"),
  ).toHaveText("Meridian Freight");
  // A blank box holds the form back: the button is inactive and says why.
  await expect(
    draft(page).getByRole("button", { name: "Submit deduction", exact: true }),
  ).toBeDisabled();
  await expect(draft(page).getByTestId("form-hold")).toContainText(
    "Choose a record for “Director” before you send the deduction.",
  );
  await choose(page, "Director", "PEWTER_SWIFT");
  await exhibit(page, "Meridian Freight", "intake record");
  await exhibit(page, "Meridian Freight", "company");
  await submit(page);
  await readDebrief(page);

  await expect(page.getByText(/does not promote you/)).toBeVisible();
  await expect(page.locator(".shell-bar__rank")).toHaveText("Clearance 1");
});

test("a later case ends at its deadline and can be restarted", async ({
  page,
}) => {
  await openCase(page, "borrowed-chronometer");
  await openTool(page, "Case");
  await press(page.getByRole("button", { name: "Let the deadline pass…" }));
  await press(
    page.getByRole("button", { name: "Let the deadline pass", exact: true }),
  );
  await expect(page.getByRole("alert")).toContainText("this attempt is closed");
  await expect(page.getByTestId("transmit")).toBeDisabled();
  await openTool(page, "Hints");
  await expect(
    page.getByRole("button", { name: "View the solution (free)" }),
  ).toBeVisible();
  await press(
    page
      .getByRole("alert")
      .getByRole("button", { name: "Restart the investigation" }),
  );
  await expect(
    page.getByRole("button", { name: "Open the terminal" }),
  ).toBeVisible();
});

// The query leaves out who directs each consignee, so one lead is left
// half proved and can take a field check.
const LEDGERS = `query {
  mombasa: city(name: "Mombasa") { ...crates }
  dar: city(name: "Dar es Salaam") { ...crates }
  maputo: city(name: "Maputo") { ...crates }
}
fragment crates on City {
  arrivingShipments {
    id
    manifest
    inspection { finding }
    consignee { name }
  }
}`;

test("a case with a clock: rule out a lead, check another, and run out of time", async ({
  page,
}) => {
  await openCase(page, "bound-ledgers");
  await expect(clock(page)).toContainText("17 of 17 hours left");
  await send(page, LEDGERS);
  await expect(clock(page)).toContainText("16 of 17 hours left");

  // Rule out one wrong lead, free. The form shows the facts that rule it out.
  await choose(page, "Shipment", "MPM-0144");
  await submit(page, /^Rule out this shipment/);
  await expect(draft(page)).toContainText("the inspector has borrowed one");
  await expect(draft(page)).toContainText("no time spent");
  await expect(draft(page).getByTestId("evidence-chain")).toContainText(
    "contradict",
  );
  await expect(clock(page)).toContainText("16 of 17 hours left");
  await expect(
    draft(page).getByLabel("Shipment").locator("option", {
      hasText: "MPM-0144 (ruled out)",
    }),
  ).toHaveCount(1);

  // A different lead with one claim proved and one not: the form comes back
  // with a field check, and coming back costs nothing.
  await choose(page, "Shipment", "MBA-0102");
  await exhibit(page, "handwritten", "inspection");
  await submit(page);
  await expect(page.getByTestId("returned")).toContainText("Established");
  await expect(clock(page)).toContainText("16 of 17 hours left");
  const check = draft(page).getByRole("button", {
    name: /Order a field check/,
  });
  await expect(check).toContainText("2 hours");
  // Beside the check, another query, at the price of one transmission. It
  // only puts the cursor in the editor, and costs nothing until sent.
  const another = page
    .getByTestId("field-check-choice")
    .getByRole("button", { name: /Write another query/ });
  await expect(another).toContainText("1 hour");
  await press(another);
  await expect(
    page.getByRole("textbox", { name: "GraphQL query" }),
  ).toBeFocused();
  await expect(clock(page)).toContainText("16 of 17 hours left");
  await press(check);
  await expect(draft(page)).toContainText(
    "asks who directs the company collecting them",
  );
  await expect(clock(page)).toContainText("14 of 17 hours left");
  await expect(page.getByRole("heading", { name: "Deduction" })).toBeVisible();

  // A reload keeps the clock and the history of both leads.
  await page.reload();
  await expect(clock(page)).toContainText("14 of 17 hours left");
  await openTool(page, "Case");
  await expect(page.locator(".dispatches")).toContainText(
    "ruled out · MPM-0144",
  );
  await expect(page.locator(".dispatches")).toContainText(
    "field check · MBA-0102",
  );

  // The deadline ends the attempt.
  await press(page.getByRole("button", { name: "Let the deadline pass…" }));
  await press(
    page.getByRole("button", { name: "Let the deadline pass", exact: true }),
  );
  await expect(page.getByRole("alert")).toContainText("this attempt is closed");
  await expect(page.getByTestId("transmit")).toBeDisabled();
});

test("aliases bring three files back in one transmission", async ({ page }) => {
  // Reach clearance 3 the quick way, then open the aliases case.
  await openCase(page, "bound-ledgers");
  await page.goto("./#/mission/three-couriers");
  await expect(page.getByText(/needs clearance 3/)).toBeVisible();

  await openCase(page, "quiet-consignee");
  await send(page, CONSIGNEE);
  await draft(page)
    .getByLabel("Receiving company")
    .selectOption({ label: "Meridian Freight" });
  await choose(page, "Director", "PEWTER_SWIFT");
  await exhibit(page, "Meridian Freight", "intake record");
  await exhibit(page, "Meridian Freight", "company");
  await submit(page);
  await expect(page.locator(".shell-bar__rank")).toHaveText("Clearance 3");

  await openCase(page, "three-couriers");
  // Asking the same field twice is returned by the clerk with a note.
  await send(
    page,
    `query {
  operative(codename: "SABLE_IBIS") { codename }
  operative(codename: "GREY_PETREL") { codename }
}`,
  );
  await expect(page.getByText(/an alias in front of each one/)).toBeVisible();
  await expect(page.getByText("No time was spent.")).toBeVisible();

  await send(
    page,
    `query {
  petrel: operative(codename: "GREY_PETREL") {
    codename organization { name } handler { codename }
    lastKnownLocation { name country { name borders { name } } }
  }
  ibis: operative(codename: "SABLE_IBIS") { codename organization { name } }
}`,
  );
  // A classified entry comes back empty beside the rest of the data.
  await expect(
    page.getByText("Operative.handler is classified above your clearance."),
  ).toBeVisible();
  await expect(
    page.getByText(/Everything else in the response is good/),
  ).toBeVisible();
  await expect(
    record(page, "GREY_PETREL").or(page.locator(".findings__root").first()),
  ).toBeVisible();
  await press(page.getByRole("tab", { name: "Raw response" }));
  await expect(page.getByTestId("raw-response")).toContainText(
    '"handler": null',
  );
  await expect(page.getByTestId("raw-response")).toContainText('"petrel"');

  // The two files side by side: a column for each, a row for each field.
  await press(page.getByRole("tab", { name: "Side by side" }));
  const table = page.getByRole("table", { name: "Records returned" });
  await expect(table.getByRole("columnheader")).toHaveCount(2);
  await expect(table.getByRole("columnheader").first()).toContainText(
    "GREY_PETREL",
  );
  // The query did not ask for SABLE_IBIS's last known location.
  const location = table.getByRole("row", {
    name: /^last known location /,
  });
  await expect(location.locator("td").nth(1)).toHaveClass(
    /side-by-side__cell--absent/,
  );
  await expect(location.locator("td").nth(1)).toHaveText(
    "Not asked for in this record",
  );
  // A cell is read, not cited: the archive checks the form itself.
  await expect(table.getByRole("button", { name: /^Cite/ })).toHaveCount(0);
  await choose(page, "Courier", "GREY_PETREL");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a pinned document fills in across queries and stays attached on reload", async ({
  page,
}) => {
  await openCase(page, "borrowed-chronometer");
  await send(page, '{ city(name:"Genoa"){departingShipments{id}} }');
  const file = page.locator(".folder");
  const doc = file
    .locator('.folder__document[data-kind="shipment"]')
    .filter({ has: page.locator("summary", { hasText: "GEN-0211" }) });
  await press(doc.locator("summary"));
  await expect(
    doc
      .locator("div")
      .filter({ has: page.locator("dt", { hasText: "manifest" }) })
      .locator(".folder__redaction"),
  ).toBeVisible();
  await press(doc.getByRole("button", { name: /^Pin / }));
  await expect(file.locator(".folder__tray")).toContainText("0 of 2");
  await send(
    page,
    '{ city(name:"Genoa"){departingShipments{id manifest destination{country{name currency{name}}}}} }',
  );
  await choose(page, "Shipment", "GEN-0211");
  await choose(page, "Receiving country", "SN");
  await exhibit(page, "GEN-0211", "shipment");
  await page.reload();
  await expect(file.locator(".folder__tray")).toContainText("1 of 2");
  await expect(doc.getByRole("button", { name: /^Unpin / })).toBeVisible();
  await press(doc.locator("summary"));
  await expect(doc).toContainText("Marine chronometer");
  // Beside the button, the form says what the archive will read: the
  // exhibit, and the links that travel with it.
  const rule = draft(page).getByTestId("evidence-rule");
  await expect(rule).toContainText("Exhibits · 1 of 2");
  await expect(rule).toContainText("GEN-0211");
  await expect(rule).toContainText(/also reads the links? from this document/);
  await submit(page);
  const returned = draft(page).getByTestId("returned");
  await expect(returned).toContainText(
    "Your exhibits do not establish every claim",
  );
  await expect(returned).toContainText(
    "The archive read only the documents you attached.",
  );
  await press(returned.getByRole("button", { name: "Review exhibits" }));
  await expect(page.locator("#exhibit-tray")).toBeFocused();
  // The linked country is attached from its row in the comparison.
  await press(page.getByRole("tab", { name: "Side by side" }));
  await press(
    page
      .getByRole("table", { name: "departing shipments" })
      .getByRole("button", { name: "Attach Senegal" }),
  );
  await expect(rule).toContainText("Exhibits · 2 of 2");
  await submit(page);
  await expect(
    page.getByText("RECOVERED", { exact: true }).first(),
  ).toBeVisible();
});
