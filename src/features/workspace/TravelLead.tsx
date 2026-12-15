import {
  bindingTypes,
  leadBinding,
  solutionBindings,
} from "../../content/types.ts";
import { travelHours } from "../../engine/clock.ts";
import { fromLedger } from "../../engine/draft.ts";
import {
  canFile,
  deskRecords,
  leadStatus,
  openRivals,
  settle,
} from "../../engine/mission.ts";
import { hours } from "./describe.ts";
import { refOf } from "../../graphql/store.ts";
import { useWorkspace, type WorkspaceValue } from "./context.ts";

export function canChooseTravelLead(
  { env, state, stage }: WorkspaceValue,
  leadId: string,
): boolean {
  if (
    state.status !== "investigating" ||
    state.clock === "ended" ||
    stage.solution.type !== "destination" ||
    stage.paperwork === "terminal" ||
    !fromLedger(stage) ||
    leadStatus(state, leadId) === "ruled-out"
  )
    return false;
  const type = bindingTypes(stage)[leadBinding(stage)] ?? "";
  return deskRecords(env.mission, state).has(refOf(type, leadId));
}

export function chooseTravelLead(
  { dispatch, flushEditor }: WorkspaceValue,
  leadId: string,
) {
  flushEditor();
  dispatch({ type: "choose-travel-lead", leadId });
  requestAnimationFrame(() => {
    const form = document.querySelector<HTMLElement>("section.draft");
    form?.querySelector<HTMLElement>("select:not([disabled])")?.focus();
  });
}

/**
 * What the one-action button on a lead says, or null where the lead has no
 * such button (SDD 3.2). A travel order gives the country and the fare only
 * once the player's responses lead to one country.
 */
export function fileLabel(
  { env, state, stage }: WorkspaceValue,
  leadId: string,
): string | null {
  if (!canFile(env, state, leadId)) return null;
  const types = bindingTypes(stage);
  // The same words on every lead, right or wrong, so that the button marks
  // no record as the answer (SDD 3.2). At a central filing it only fills the
  // form, because the player checks the exhibits before sending it.
  if (stage.solution.type !== "destination")
    return stage.exhibits
      ? "Choose for the deduction"
      : "Submit as the deduction";
  const box = solutionBindings(stage).find(
    ([name]) => types[name] === "Country",
  )?.[0];
  const code = box
    ? settle(env, state, leadId).stages[state.stageId]?.drafts[leadId]
        ?.bindings[box]
    : undefined;
  const country = env.world.countries.find((c) => c.code === code);
  if (!country) return "Travel";
  const fare =
    country.code === stage.location
      ? 0
      : travelHours(env.world, stage.location, country.code);
  const price =
    state.clock === "active" ? ` (${fare > 0 ? hours(fare) : "free"})` : "";
  return `Travel to ${country.name}${price}`;
}

/**
 * Moves focus to the first box on the form that is still blank, or to the
 * form's submit button when every box has a record (SDD 3.2).
 */
export function focusNextChoice() {
  const form = document.querySelector<HTMLElement>("section.draft");
  if (!form) return;
  const blank = [...form.querySelectorAll<HTMLSelectElement>("select")].find(
    (select) => !select.disabled && select.value === "",
  );
  (
    blank ?? form.querySelector<HTMLElement>(".draft__actions .button--primary")
  )?.focus();
}

export function FileLeadButton({
  leadId,
  label,
}: {
  leadId: string;
  label: string;
}) {
  const workspace = useWorkspace();
  const text = fileLabel(workspace, leadId);
  if (!text) return null;
  const travel = workspace.stage.solution.type === "destination";
  const button = (
    <button
      type="button"
      className="button button--small"
      data-sound={travel ? "travel" : "primary"}
      aria-label={`${text}: ${label}`}
      onClick={() => {
        workspace.flushEditor();
        const choosing = workspace.stage.exhibits !== undefined && !travel;
        const outcome = workspace.dispatch({
          type: choosing ? "choose" : "file",
          leadId,
        });
        const moved =
          outcome.state.stageId !== workspace.state.stageId ||
          outcome.state.status === "complete";
        requestAnimationFrame(() => {
          if (moved)
            document.querySelector<HTMLElement>(".casebar__objective")?.focus();
          else if (outcome.notice)
            document.querySelector<HTMLElement>(".draft__notice")?.focus();
          else focusNextChoice();
        });
      }}
    >
      {text}
    </button>
  );
  // At a stage that teaches refutation, the order waits for the rivals, and
  // the button says so on every lead before it is pressed (SDD 3.5).
  const waiting =
    workspace.stage.requireRefutations === true &&
    openRivals(workspace.stage, workspace.state, leadId).length > 0;
  return waiting ? (
    <>
      {button}{" "}
      <span className="note">
        First rule out the other leads on the case board.
      </span>
    </>
  ) : (
    button
  );
}

export function TravelLeadButton({
  leadId,
  label,
}: {
  leadId: string;
  label: string;
}) {
  const workspace = useWorkspace();
  if (!canChooseTravelLead(workspace, leadId)) return null;
  return (
    <button
      type="button"
      className="button button--quiet button--small"
      aria-label={`Choose ${label} on the form`}
      onClick={() => chooseTravelLead(workspace, leadId)}
    >
      Choose on the form
    </button>
  );
}
