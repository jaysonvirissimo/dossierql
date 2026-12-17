import { bindingTypes, leadBinding } from "../../content/types.ts";
import type { Dispatch, Returned } from "../../engine/mission.ts";
import { refOf } from "../../graphql/store.ts";
import { useWorkspace } from "./context.ts";
import { reviewExhibits } from "./CaseFile.tsx";
import { focusEditor } from "./Editor.tsx";
import { describeFact, hours, labelOf, words } from "./describe.ts";

/** One fact, with a button that opens the response it first came back in. */
export function FactLine({ factKey }: { factKey: string }) {
  const { state, view } = useWorkspace();
  const entry = state.ledger[factKey];
  if (!entry) return null;
  const source = entry.sources[0];
  const fieldCheck =
    source && state.transmissions[source.transmission - 1]?.fieldCheck;
  return (
    <li>
      {describeFact(entry.fact, state.ledger)}
      {source && (
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => view(source.transmission)}
        >
          {fieldCheck
            ? `Source: field check (response ${source.transmission})`
            : `Source: transmission ${source.transmission}`}
        </button>
      )}
    </li>
  );
}

/**
 * The facts a form rested on, claim by claim, each linked to the response
 * that first returned it (SDD 3.2).
 */
export function EvidenceChain({ dispatch }: { dispatch: Dispatch }) {
  const { env, view } = useWorkspace();
  const claims = env.mission.stages[dispatch.stageId]?.claims ?? [];
  const evidence = (dispatch.evidence ?? []).filter((e) => e.facts.length > 0);
  if (dispatch.fieldCheckResponse !== undefined) {
    const response = dispatch.fieldCheckResponse;
    return (
      <button
        type="button"
        className="button button--quiet button--small"
        onClick={() => view(response)}
      >
        Read the filed archive response
      </button>
    );
  }
  if (evidence.length === 0) return null;
  return (
    <div className="evidence-chain" data-testid="evidence-chain">
      <p className="label">
        {dispatch.kind === "ruled-out"
          ? "The facts in your responses that contradict a claim"
          : "The evidence the archive found in your responses"}
      </p>
      <ul className="evidence-chain__claims">
        {evidence.map(({ claim, facts }) => (
          <li key={claim}>
            <p className="evidence-chain__prompt">
              {claims.find((c) => c.id === claim)?.prompt ?? claim}
            </p>
            <ul className="evidence-chain__facts">
              {facts.map((key) => (
                <FactLine key={key} factKey={key} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CHIP = {
  supported: { chip: "chip--ok", text: "Established" },
  open: { chip: "chip--open", text: "Not yet established" },
  refuted: { chip: "chip--bad", text: "Contradicted" },
} as const;

/** An open claim whose record has a retrieved value that does not fit it. */
const CONTRARY = { chip: "chip--bad", text: "Contrary fact" } as const;

/**
 * A form the archive returned. It says which claims the player's responses
 * prove, and for the rest, how far the responses reach from the records on
 * the form. Where a retrieved value does not fit a claim, it cites that
 * fact. It never says which field is missing (SDD 3.2).
 */
export function ReturnedForm({
  returned,
  fieldCheck,
  transmission,
}: {
  returned: Returned;
  /** The price shown on the field check button, such as " (2 hours)". */
  fieldCheck: string;
  /** The price of one transmission, shown the same way, such as " (1 hour)". */
  transmission: string;
}) {
  const { stage, state, dispatch } = useWorkspace();
  const types = bindingTypes(stage);
  const label = (name: string, id: string) =>
    labelOf(refOf(types[name] ?? "", id), state.ledger);
  const box = (name: string) => stage.labels?.[name] ?? words(name);
  const leadName = label(leadBinding(stage), returned.leadId);
  const draft = state.stages[state.stageId]?.drafts[returned.leadId];
  return (
    <div className="note note--warn returned" data-testid="returned">
      <p>
        The {returned.order} comes back to you.{" "}
        {stage.exhibits
          ? "Your exhibits do not establish every claim."
          : "The archive checked it against every response you have received, and some of its claims are not yet proved for " +
            leadName +
            "."}
        {returned.cost !== undefined &&
          returned.cost > 0 &&
          ` The magistrate rejected the warrant, and the rejection took ${hours(returned.cost)}.`}
      </p>
      <ul className="claims">
        {returned.claims.map((claim) => {
          const reached = Object.entries(claim.reached).map(([n, id]) =>
            label(n, id),
          );
          const conflicts = claim.conflicts ?? [];
          const chip =
            claim.status === "open" && conflicts.length > 0
              ? CONTRARY
              : CHIP[claim.status];
          return (
            <li key={claim.id} className="claim" data-status={claim.status}>
              <span className={`chip ${chip.chip}`}>{chip.text}</span>
              <span className="claim__prompt">{claim.prompt}</span>
              {claim.status === "open" && conflicts.length > 0 && (
                <div className="claim__facts" data-testid="contrary-facts">
                  <p>
                    {stage.exhibits
                      ? "Your exhibits give"
                      : "Your responses give"}{" "}
                    a different value from the one this claim needs:
                  </p>
                  <ul>
                    {conflicts.map((key) => (
                      <FactLine key={key} factKey={key} />
                    ))}
                  </ul>
                  <p>
                    Asking the archive again will not change a value it has
                    already returned. Look again at the record you chose on the
                    form.
                  </p>
                </div>
              )}
              {claim.status === "open" && conflicts.length === 0 && (
                <span className="claim__hint">
                  {stage.exhibits
                    ? "The documents you attached do not prove this claim."
                    : reached.length > 0
                      ? `Your responses connect ${leadName} to ${reached.join(" and ")}. They hold no fact that completes this claim.`
                      : `Your responses hold no fact that proves this claim about ${leadName}. A field that your query did not ask for cannot count as evidence. Under your last response, Findings lists the fields it left out.`}
                </span>
              )}
              {stage.exhibits && Object.keys(claim.shows).length > 0 && (
                <span className="claim__hint">
                  {Object.keys(claim.shows)
                    .map(
                      (n) =>
                        "Your exhibits point to a different record for “" +
                        box(n) +
                        "”.",
                    )
                    .join(" ")}
                </span>
              )}
              {!stage.exhibits && Object.keys(claim.shows).length > 0 && (
                <span className="claim__hint">
                  {Object.entries(claim.shows)
                    .map(
                      ([n, id]) =>
                        `Your responses show ${label(n, id)} for “${box(n)}”, and the form gives ${label(n, draft?.bindings[n] ?? "")}.`,
                    )
                    .join(" ")}{" "}
                  <button
                    type="button"
                    className="button button--small"
                    onClick={() => {
                      for (const [binding, value] of Object.entries(
                        claim.shows,
                      )) {
                        dispatch({
                          type: "name",
                          leadId: returned.leadId,
                          binding,
                          value,
                        });
                      }
                    }}
                  >
                    Choose{" "}
                    {Object.entries(claim.shows)
                      .map(([n, id]) => label(n, id))
                      .join(" and ")}
                  </button>
                </span>
              )}
              {claim.status === "refuted" && claim.facts.length > 0 && (
                <div className="claim__facts">
                  <p>These facts in your responses contradict the claim:</p>
                  <ul>
                    {claim.facts.map((key) => (
                      <FactLine key={key} factKey={key} />
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {stage.exhibits ? (
        <div className="returned__exhibits">
          <p>
            {stage.exhibits.guidance ?? (
              <>
                The archive read only the documents you attached. A fact you
                have already retrieved still leaves a claim open when the
                document that holds it is not one of your exhibits.
              </>
            )}{" "}
            You can change your exhibits or a choice on the form, or transmit
            another query. Then submit the {returned.order} again.
          </p>
          <button
            type="button"
            className="button button--small"
            onClick={reviewExhibits}
          >
            Review exhibits
          </button>
        </div>
      ) : (
        <p>
          You can change a choice on the form, or transmit another query. Then
          submit the {returned.order} again.
        </p>
      )}
      {returned.canFieldCheck && (
        <div className="returned__choices" data-testid="field-check-choice">
          <div className="returned__choice">
            <p>
              {stage.scene && stage.solution.type === "destination" ? (
                <>
                  You can investigate {leadName} in person. The price includes
                  your return trip.
                </>
              ) : (
                <>
                  A field check sends someone to look into {leadName} on the
                  spot.{" "}
                  {stage.leadOutcomes?.[returned.leadId]?.fieldCheckQuery
                    ? "The station files an archive response with the dispatch. You can use the response as evidence."
                    : "Their dispatch tells you which record holds the missing fact. You then ask the archive for that record."}{" "}
                </>
              )}{" "}
              Your choices on the form stay as they are.
            </p>
            <button
              type="button"
              className="button button--small"
              data-sound="field-check"
              onClick={() =>
                dispatch({ type: "field-check", leadId: returned.leadId })
              }
            >
              {stage.scene && stage.solution.type === "destination"
                ? "Visit and return"
                : "Order a field check"}
              {fieldCheck}
            </button>
          </div>
          <div className="returned__choice">
            <p>
              Or you can ask the archive yourself. If you can work out which
              record holds the missing fact, one transmission brings it back.
            </p>
            <button
              type="button"
              className="button button--small"
              onClick={() => focusEditor()}
            >
              Write another query{transmission}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
