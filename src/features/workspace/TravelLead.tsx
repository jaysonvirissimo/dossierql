import { bindingTypes, leadBinding } from "../../content/types.ts";
import { fromLedger } from "../../engine/draft.ts";
import { deskRecords, leadStatus } from "../../engine/mission.ts";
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
