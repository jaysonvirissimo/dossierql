import { isObjectType } from "graphql";
import { schemaFor } from "../../graphql/schema.ts";
import { useMemo, useState } from "react";
import { selectedDocuments } from "../../engine/documents.ts";
import type { MissionState } from "../../engine/mission.ts";
import { parseRef } from "../../graphql/store.ts";
import { useWorkspace } from "./context.ts";
import { describeValue, labelOf, typeWords, words } from "./describe.ts";

// Neutral forms are shared by every record of a kind. Never read a hidden
// value (or its length) from the store. Unknown record types, including the
// sealed cabinet, acquire their layout as the player discovers fields.
const forms: Record<string, string> = {
  Shipment: "id manifest origin destination consignee",
  TransferOrder: "id consignee authorizedBy",
  IntakeRecord: "id consignee",
  UnloadingReceipt: "labelConsignee contents",
  Company: "name registeredIn director",
  Operative: "codename coverNames",
  Country: "name currency languages borders",
  Sighting: "note city nameGiven",
  Inspection: "finding",
  CoverName: "name operative",
  Officer: "name office",
  Pass: "number holder issuedBy signedBy",
  Telegram: "reference origin text",
  WatchEntry: "reference hour note officer",
  Endorsement: "remark officer",
  Voucher: "reference paidFrom remark countersignedBy",
  Find: "description city",
  HarbourEvent: "hour port note officer",
  Letter: "signature sender hand",
};

function collect(ledger: MissionState["ledger"], clearance: number) {
  const schema = schemaFor(clearance);
  const origins = new Map<string, string>();
  const records = new Map<string, Set<string>>();
  const layouts = new Map<string, Set<string>>();
  for (const { fact } of Object.values(ledger)) {
    const type = parseRef(fact.entity).type;
    const targets =
      fact.value.kind === "ref" && fact.value.ref
        ? [fact.value.ref]
        : fact.value.kind === "list"
          ? fact.value.refs
          : [];
    for (const target of targets)
      if (!origins.has(target)) origins.set(target, fact.key);
    let layout = layouts.get(type);
    if (!layout) {
      const record = schema.getType(type);
      const fields = isObjectType(record) ? record.getFields() : {};
      layout = new Set(
        forms[type]?.split(" ").filter((field) => Object.hasOwn(fields, field)),
      );
    }
    layout.add(fact.field);
    layouts.set(type, layout);
    records.set(fact.entity, layout);
  }
  return [...records].map(([ref, fields]) => {
    const type = typeWords(ref);
    const label = labelOf(ref, ledger);
    const title = label.startsWith(type + " ") ? label : type + " · " + label;
    const rows = [...fields].map((field) => {
      let entry = ledger[ref + "." + field];
      // A signed log can identify the signer only through this order's
      // retrieved link. Keep both source transmissions available.
      if (!entry && field === "authorizedBy" && type === "transfer order") {
        const log = ledger[ref + ".authorizationLog"];
        const link = log?.fact.value;
        const signature =
          link?.kind === "ref" && link.ref
            ? ledger[link.ref + ".signedBy"]
            : undefined;
        if (log && signature)
          entry = {
            fact: signature.fact,
            sources: [...log.sources, ...signature.sources],
          };
      }
      return {
        field,
        entry,
        value: entry ? describeValue(entry.fact, ledger) : "",
      };
    });
    const origin = ledger[origins.get(ref) ?? ""]?.fact;
    const context = origin
      ? labelOf(origin.entity, ledger) + " · " + words(origin.field)
      : "";
    const preview = rows.find(
      (r) =>
        r.entry &&
        ["note", "remark", "finding", "hour", "title", "signature"].includes(
          r.field,
        ),
    )?.value;
    const search = [title, context, ...rows.map((r) => r.value)]
      .join(" ")
      .toLowerCase();
    return { ref, title, rows, search, type, context, preview };
  });
}

export function Attach({
  document: ref,
  title,
}: {
  document: string;
  title?: string;
}) {
  const { stage, stageState, state, dispatch } = useWorkspace();
  if (!stage.exhibits || !ref) return null;
  const ids = selectedDocuments(stage, stageState);
  const attached = ids.includes(ref);
  const action = attached ? "Remove" : "Attach";
  return (
    <button
      type="button"
      className="button button--small button--quiet"
      aria-label={action + " " + (title ?? labelOf(ref, state.ledger))}
      disabled={
        state.clock === "ended" ||
        (!attached && ids.length >= stage.exhibits.limit)
      }
      onClick={() => dispatch({ type: "attach", document: ref })}
    >
      {action}
    </button>
  );
}

export function CaseFile() {
  const { stage, stageState, state, dispatch, view, env } = useWorkspace();
  const [search, setSearch] = useState("");
  const docs = useMemo(
    () => collect(state.ledger, env.clearance),
    [state.ledger, env.clearance],
  );
  const ids = selectedDocuments(stage, stageState);
  const pins = state.documentPins ?? [];
  const groups = new Map<string, typeof docs>();
  for (const doc of docs) {
    if (!doc.search.includes(search.trim().toLowerCase())) continue;
    const group = pins.includes(doc.ref) ? "Pinned" : doc.type;
    const list = groups.get(group) ?? [];
    list.push(doc);
    groups.set(group, list);
  }
  const render = (doc: (typeof docs)[number]) => {
    const pinned = pins.includes(doc.ref);
    return (
      <article key={doc.ref} className="folder__document" data-kind={doc.type}>
        <details>
          <summary>
            {doc.title}
            {doc.context && <small>{doc.context}</small>}
            {doc.preview && <small>{doc.preview}</small>}
          </summary>
          <dl>
            {doc.rows.map(({ field, entry, value }) => (
              <div key={field}>
                <dt>{words(field)}</dt>
                <dd>
                  {entry ? (
                    <>
                      {value}{" "}
                      {entry.sources
                        .map(({ transmission: n }) => n)
                        .filter((n, i, a) => a.indexOf(n) === i)
                        .map((n) => (
                          <button
                            key={n}
                            className="folder__source"
                            type="button"
                            onClick={() => view(n)}
                          >
                            Transmission {n}
                          </button>
                        ))}
                    </>
                  ) : (
                    <span className="folder__redaction">
                      <span className="visually-hidden">Not yet retrieved</span>
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </details>
        <div className="folder__actions">
          <button
            type="button"
            className="button button--quiet button--small"
            aria-label={(pinned ? "Unpin " : "Pin ") + doc.title}
            disabled={state.clock === "ended"}
            onClick={() => dispatch({ type: "bookmark", document: doc.ref })}
          >
            {pinned ? "Unpin" : "Pin"}
          </button>
          <Attach document={doc.ref} title={doc.title} />
        </div>
      </article>
    );
  };
  return (
    <aside
      className="folder paper"
      aria-label="Case file"
      id="case-file"
      tabIndex={-1}
    >
      <header className="panel-head">
        <h2>Case file</h2>
        <span className="label" aria-live="polite">
          {docs.length} documents
        </span>
      </header>
      {stage.exhibits && (
        <div className="folder__tray">
          <strong className="label" role="status">
            Exhibits · {ids.length} of {stage.exhibits.limit}
          </strong>
          {stage.paperwork !== "terminal" && stageState.activeLead && (
            <p>For {labelOf(stageState.activeLead, state.ledger)}</p>
          )}
          {ids.length === 0 && (
            <p>
              Attach documents to support your conclusion. A pin keeps a
              document handy without attaching it.
            </p>
          )}
          {ids.map((ref) => (
            <div key={ref}>
              {docs.find((d) => d.ref === ref)?.title} <Attach document={ref} />
            </div>
          ))}
        </div>
      )}
      {docs.length === 0 ? (
        <p className="folder__empty">
          Transmit a query to start your file. Each response fills in the
          records you asked for.
        </p>
      ) : (
        <>
          <input
            type="search"
            aria-label="Search case file"
            placeholder="Search documents…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="folder__shelf">
            {groups.size === 0 && <p>No documents match your search.</p>}
            {[...groups]
              .sort(([a], [b]) =>
                a === "Pinned" ? -1 : b === "Pinned" ? 1 : a.localeCompare(b),
              )
              .map(([type, items]) => (
                <details
                  className="folder__group"
                  key={type}
                  open={
                    type === "Pinned" || !!search.trim() || docs.length <= 12
                  }
                >
                  <summary>
                    {type} · {items.length}
                  </summary>
                  {items.map(render)}
                </details>
              ))}
          </div>
        </>
      )}
      <a
        className="folder__back"
        href="#terminal-title"
        onClick={(event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>(".terminal .cm-content")?.focus();
        }}
      >
        Return to editor
      </a>
    </aside>
  );
}
