import { expect, test } from "@playwright/test";
import {
  exhibit,
  choose,
  draft,
  expectClean,
  openCase,
  openTool,
  seedCompleted,
  send,
  submit,
  watchPage,
  writeQuery,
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

const NIGHTJAR = `query {
  operative(codename: "NIGHTJAR") {
    coverNames { name }
    sightings {
      id
      nameGiven { name }
      city { name country { name languages { name } } }
    }
  }
}`;

const D_LUND = `query {
  coverName(name: "D. Lund") { name operative { codename } sightings { id } }
}`;

const DINNER = `query {
  city(name: "Zanzibar City") {
    sightings { id note nameGiven { name operative { codename } } }
  }
}`;

test("the leads are on the map before departure, and the debrief replays the deduction", async ({
  page,
}) => {
  await seedCompleted(page, ["vanishing-azulejos", "borrowed-chronometer"]);
  await openCase(page, "guest-register");

  // Before the first transmission, the board and the map list all three.
  const board = page.getByTestId("case-board");
  await expect(board.locator(".board__lead")).toHaveCount(3);
  await expect(page.getByTestId("lead-SGT-027")).toContainText(
    "Mombasa, Kenya · a journey of 3 hours",
  );
  await expect(page.getByTestId("lead-SGT-027")).toContainText(
    "Your responses hold no fact about this lead yet.",
  );
  await openTool(page, "Map");
  const leads = page.getByTestId("map-leads");
  await expect(leads.locator("li")).toHaveText([
    "The Mombasa sighting, in Mombasa, Kenya: 3 hours · In contention",
    "The Zanzibar City sighting, in Zanzibar City, Tanzania: 3 hours · In contention",
    "The Maputo sighting, in Maputo, Mozambique: 3 hours · In contention",
  ]);

  // An empty editor shows no mark, and a broken query still does.
  await writeQuery(page, "");
  await page.waitForTimeout(1000);
  await expect(page.locator(".cm-lintPoint, .cm-lintRange")).toHaveCount(0);
  await writeQuery(page, "query {");
  await expect(
    page.locator(".cm-lintPoint, .cm-lintRange").first(),
  ).toBeAttached();

  await send(page, NIGHTJAR);
  // The box offers each lead under the label the board gives it.
  await expect(
    draft(page)
      .getByRole("combobox", { name: "Sighting", exact: true })
      .locator('option[value="SGT-031"]'),
  ).toHaveText("The Zanzibar City sighting (SGT-031)");
  await expect(draft(page).getByTestId("destination-note")).toHaveText(
    "A travel order sends you to a country: the one you choose for “Country of the sighting”.",
  );
  await choose(page, "Sighting", "SGT-027");
  await submit(page, /^Rule out/);
  await expect(leads.locator("li").first()).toHaveClass(/journeys__struck/);
  await expect(leads.locator("li").first()).toContainText("Ruled out");
  await openTool(page, "Case");
  await expect(page.getByTestId("lead-SGT-027")).toHaveAttribute(
    "data-status",
    "ruled-out",
  );
  await expect(page.getByTestId("lead-SGT-027")).toContainText(
    "name given: H. Brandt",
  );

  // The player chooses the country on the form, and Maputo still holds
  // back the order.
  await choose(page, "Sighting", "SGT-031");
  const travel = draft(page).getByRole("button", { name: /^Travel/ });
  await expect(travel).toBeDisabled();
  await expect(draft(page).getByLabel("Country of the sighting")).toHaveValue(
    "",
  );
  await choose(page, "Country of the sighting", "TZ");
  await expect(travel).toBeDisabled();
  await expect(draft(page).getByTestId("form-hold")).toHaveText(
    "The Maputo sighting is still in contention. Rule it out on the case board before you send the travel order.",
  );
  await choose(page, "Sighting", "SGT-034");
  await submit(page, /^Rule out/);
  await choose(page, "Sighting", "SGT-031");
  await expect(draft(page).getByTestId("form-hold")).toHaveCount(0);
  await submit(page, /^Travel/);

  // In Zanzibar City, both cover names stay in contention.
  await expect(page.getByTestId("lead-dr-lund")).toContainText("Dr. Lund");
  await expect(page.getByTestId("lead-d-lund")).toContainText("D. Lund");
  await send(page, D_LUND);
  await expect(page.getByTestId("lead-d-lund")).toContainText(
    "operative: TIN_FALCON",
  );
  await choose(page, "Name in the register", "d-lund");
  await submit(page, /^Rule out/);
  await expect(page.getByTestId("lead-d-lund")).toHaveAttribute(
    "data-status",
    "ruled-out",
  );

  await send(page, DINNER);
  // A field that holds another record says what kind of record it is.
  await expect(
    page.getByRole("group", { name: "name given, a cover name" }).first(),
  ).toBeVisible();
  await choose(page, "Name in the register", "dr-lund");
  await choose(page, "Filed under", "MARBLE_HERON");
  await exhibit(page, "SGT-040", "sighting");
  await exhibit(page, "Dr. Lund", "cover name");
  await submit(page);
  await readDebrief(page);

  // The reference asks for two things at once, and the player never did.
  await expect(page.getByTestId("several-fields")).toContainText(
    "The reference solution asks for city and coverName in one transmission.",
  );
  const recap = page.getByTestId("deduction-recap");
  await expect(recap.getByRole("heading", { level: 2 })).toHaveText(
    "How you cracked it",
  );
  await expect(recap).toContainText("You ruled out The Mombasa sighting");
  await expect(recap).toContainText("You ruled out D. Lund");
  await expect(recap).toContainText(
    "The registry files this name under this operative.",
  );
  await expect(recap).toContainText("· transmission 3");
  await expect(recap.locator("pre").last()).toContainText(
    'city(name: "Zanzibar City")',
  );
});

test("the one-action order keeps the refutation lesson, and files once the rivals are out (SDD 3.2)", async ({
  page,
}) => {
  await seedCompleted(page, ["borrowed-chronometer"]);
  await openCase(page, "guest-register");
  await send(page, NIGHTJAR);
  await openTool(page, "Case");
  const board = page.getByTestId("case-board");
  // Before the first click, every lead says the rivals come first.
  await expect(board.getByTestId("lead-SGT-027")).toContainText(
    "First rule out the other leads on the case board.",
  );
  await board
    .getByTestId("lead-SGT-031")
    .getByRole("button", { name: /^Travel to Tanzania \(\d+ hours\)/ })
    .click();
  // The order is held at no cost, and the form opens with the reason.
  await expect(draft(page).getByTestId("form-hold")).toContainText(
    "still in contention",
  );
  await openTool(page, "Case");
  for (const lead of ["SGT-027", "SGT-034"]) {
    await board
      .getByTestId(`lead-${lead}`)
      .getByRole("button", { name: /^Rule out/ })
      .click();
  }
  await board
    .getByTestId("lead-SGT-031")
    .getByRole("button", { name: /^Travel to Tanzania/ })
    .click();
  await expect(page.getByTestId("lead-dr-lund")).toContainText("Dr. Lund");

  // At the central filing the button reads the same on every lead. It
  // fills the second box from the exhibits and leaves the sending to the
  // player, with focus on the form's button.
  await send(page, DINNER);
  await openTool(page, "Case");
  await exhibit(page, "SGT-040", "sighting");
  await exhibit(page, "Dr. Lund", "cover name");
  await page
    .getByTestId("lead-dr-lund")
    .getByRole("button", { name: /^Choose for the deduction/ })
    .click();
  const submitButton = draft(page).getByRole("button", {
    name: "Submit deduction",
    exact: true,
  });
  await expect(submitButton).toBeFocused();
  await submitButton.click();
  await readDebrief(page);
});
