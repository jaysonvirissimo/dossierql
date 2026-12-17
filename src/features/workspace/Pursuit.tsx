import { useEffect, useRef, useState } from "react";
import { pursuitRoute } from "../../engine/debrief.ts";
import { Prose } from "../Prose.tsx";
import { useWorkspace } from "./context.ts";
import { hours } from "./describe.ts";
import { LeadBoard } from "./LeadBoard.tsx";
import { stageLeads } from "./leads.ts";
import MapPanel from "./MapPanel.tsx";
import { sceneImage } from "./scenes.ts";
import "./pursuit.css";

function Journey({
  from,
  to,
  visit,
}: {
  from: string;
  to: string;
  visit: boolean;
}) {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      className="journey"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setDone(true);
      }}
    >
      <span>
        {from} → {to}
        {visit && " → " + from}
      </span>
      <button
        className="button button--small"
        type="button"
        onClick={() => setDone(true)}
      >
        Skip journey
      </button>
    </div>
  );
}

export default function Pursuit() {
  const { env, state, stage, notice } = useWorkspace();
  const { mission, world } = env;
  const [selected, select] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const report = useRef<HTMLElement>(null);
  const leads = stageLeads(env, state, stage).filter((l) => l.city);
  const name = (id: string) =>
    world.cities.find((c) => c.id === id)?.name ?? id;
  const route = pursuitRoute(mission, state);
  const last = route.at(-1);
  const at = stage.scene!;
  const scene = last?.to ?? at;
  const opening = state.dispatches.find((d) => d.departure);
  const reservation = opening?.departure;
  const story = last?.dispatch ?? opening;
  const current = notice?.kind === "dispatch" ? notice.dispatch : null;
  const arrived = last && last.dispatch.n === current?.n;
  const clues = (
    <ul>
      {stage.clues.map((c) => (
        <li key={c.text}>{c.text}</li>
      ))}
    </ul>
  );
  const image = sceneImage(scene);
  const path = [
    name(mission.stages[mission.startingStage]!.scene!),
    ...route.flatMap((t) =>
      t.visit ? [name(t.to), name(t.from)] : [name(t.to)],
    ),
  ];
  useEffect(() => {
    if (arrived) report.current?.focus();
  }, [arrived, last?.dispatch.n]);
  return (
    <section
      className="pursuit paper paper--plain"
      aria-label="Pursuit"
      ref={report}
      tabIndex={-1}
    >
      <header className="pursuit__route">
        <span className="label">Route</span>
        <strong>{path.join(" → ")}</strong>
        {stage.departure && (
          <span className="pursuit__fare">
            {state.hoursLeft >= stage.departure.cutoff
              ? "Early departure available"
              : "Early departure closed"}{" "}
            · File with {hours(stage.departure.cutoff)} left or more to save{" "}
            {hours(stage.departure.delay)} on the first journey.
          </span>
        )}
        {reservation && !route.some((t) => !t.visit) && (
          <span className="pursuit__fare">
            {reservation.delay
              ? "Later departure · fares include " +
                hours(reservation.delay) +
                " of waiting"
              : "Early departure reserved"}
          </span>
        )}
      </header>
      <div className="pursuit__body">
        {image && (
          <div className="pursuit__print">
            <img
              data-city={scene}
              key={scene}
              src={image}
              alt=""
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
            {arrived && (
              <Journey
                key={last.dispatch.n}
                from={name(last.from)}
                to={name(last.to)}
                visit={last.visit}
              />
            )}
          </div>
        )}
        <div className="pursuit__report" aria-live="polite">
          <span className="label">
            {last?.visit ? "Field report" : last ? "Arrival" : "Registry"}
            {last && " · " + hours(last.dispatch.cost)}
          </span>
          <h2>{name(scene)}</h2>
          {story ? <Prose text={story.text} /> : clues}
          {story && (
            <details key={story.n}>
              <summary>Read the clues</summary>
              {clues}
            </details>
          )}
          {last?.visit && (
            <strong>
              Back in {name(at)}. Your travel order is still open.
            </strong>
          )}
        </div>
        {(leads.length > 0 || route.length > 0) && (
          <>
            <button
              type="button"
              className="button button--small pursuit__toggle"
              aria-expanded={expanded}
              aria-controls="pursuit-map"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Collapse" : "Expand"} map
            </button>
            <div id="pursuit-map" className={expanded ? "is-open" : ""}>
              <MapPanel onInspect={select} />
              <div className="pursuit__key">
                <span>Current city</span>
                <span>Lead</span>
                <span>Other records</span>
              </div>
            </div>
          </>
        )}
      </div>
      {leads.length > 0 && (
        <div className="pursuit__leads">
          <span className="label">Inspect a lead</span>
          {leads.map((l) => (
            <button
              key={l.id}
              type="button"
              className="button button--small"
              aria-pressed={l.id === selected}
              onClick={() => select(l.id === selected ? undefined : l.id)}
            >
              {l.city?.name} ·{" "}
              {l.status === "ruled-out" ? "Ruled out" : hours(l.hours)}
            </button>
          ))}
        </div>
      )}
      {selected && <LeadBoard selected={selected} />}
    </section>
  );
}
