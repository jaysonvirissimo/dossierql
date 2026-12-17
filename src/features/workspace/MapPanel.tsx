import { useEffect, useLayoutEffect, useRef, useState } from "react";
import map from "../../../data/map.json";
import { type Country } from "../../content/types.ts";
import { journeyCost, leadCountry, stageOf } from "../../engine/mission.ts";
import { parseRef } from "../../graphql/store.ts";
import { useWorkspace } from "./context.ts";
import {
  canChooseTravelLead,
  chooseTravelLead,
  FileLeadButton,
  TravelLeadButton,
} from "./TravelLead.tsx";
import { hours } from "./describe.ts";
import { STATUS_WORDS, stageLeads } from "./leads.ts";

interface Shape {
  code: string | null;
  d: string;
}

const shapes = (map as { countries: Shape[] }).countries;
const WIDTH = (map as { width: number }).width;
const HEIGHT = (map as { height: number }).height;

/** Sizes on screen, in pixels, whatever the width of the panel (SDD 8.2). */
const PX = {
  label: 13,
  halo: 3,
  leadPin: 5,
  leadRing: 2,
  here: 7,
  pin: 3.5,
  route: 2.5,
} as const;

/** A rough width for a name on the map, in pixels. No font is measured. */
function labelWidth(text: string): number {
  return text.length * PX.label * 0.6;
}

function project(lat: number, lon: number): { x: number; y: number } {
  return { x: ((lon + 180) / 360) * WIDTH, y: ((90 - lat) / 180) * HEIGHT };
}

/**
 * The journeys whose route has already been drawn in. Each route draws once,
 * the first time the map is shown after the journey (SDD 8.1).
 */
const drawn = new Set<string>();

interface Route {
  n: number;
  from: Country;
  to: Country;
  cost: number;
}

/** A field check: a visit to a lead's country and back to the same desk. */
interface Visit {
  n: number;
  from: Country;
  to: Country;
  /** Where the visit went: the lead's city, or else the country's capital. */
  at: { lat: number; lon: number; name: string };
  cost: number;
}

/**
 * Present-day geography in period dress. The map marks where the player
 * is, the leads the stage keeps in contention, and the countries their
 * queries have turned up. The same journeys are listed as text with what
 * each would cost, so the map can help decide where to go (SDD 8.2).
 */
export default function MapPanel({
  onInspect,
}: {
  onInspect?: (id: string) => void;
}) {
  const workspace = useWorkspace();
  const { env, state, stage } = workspace;
  const byCode = new Map(env.world.countries.map((c) => [c.code, c]));
  const here = byCode.get(stage.location);
  // A country capital need not be the station the courier left.
  const stops = Object.keys(state.stages).flatMap((id) => {
    const city = env.mission.stages[id]?.scene;
    return city ? env.world.cities.filter((c) => c.id === city) : [];
  });
  const stopPoint = (country: Country) => {
    const city = stops.find((c) => c.country === country.code);
    return city
      ? project(city.lat, city.lon)
      : project(country.capitalLat, country.capitalLon);
  };
  const herePoint = here && stopPoint(here);
  const seen = new Set<string>();
  for (const { fact } of Object.values(state.ledger)) {
    const { type, id } = parseRef(fact.entity);
    if (type === "Country" && id !== stage.location) seen.add(id);
  }
  const journeys = [...seen]
    .map((code) => byCode.get(code))
    .filter((c) => c !== undefined)
    .map((country) => ({
      country,
      hours: journeyCost(env, state, country.code),
    }))
    .sort(
      (a, b) =>
        a.hours - b.hours || a.country.name.localeCompare(b.country.name),
    );
  const timed = state.clock === "active";
  const leads = stageLeads(env, state, stage).filter((l) => l.country);
  const leadLands = new Set(
    leads.filter((l) => l.status !== "ruled-out").map((l) => l.country?.code),
  );
  // With leads in contention the map closes in on the region they span, so
  // that each city can be read by its name. Otherwise it shows the world.
  const leadPoint = (lead: (typeof leads)[number]) =>
    lead.city
      ? project(lead.city.lat, lead.city.lon)
      : project(lead.country?.capitalLat ?? 0, lead.country?.capitalLon ?? 0);
  const box = (() => {
    const points = leads.map(leadPoint);
    if (herePoint) points.push(herePoint);
    if (stage.scene) {
      for (const city of stops) points.push(project(city.lat, city.lon));
      for (const d of state.dispatches) {
        if (d.kind !== "field-check" || !d.leadId) continue;
        const id = env.mission.stages[d.stageId]?.leads?.[d.leadId]?.city;
        const city = env.world.cities.find((c) => c.id === id);
        if (city) points.push(project(city.lat, city.lon));
      }
    }
    if ((!stage.scene && leads.length === 0) || points.length < 2) {
      return { x: 0, y: 60, w: WIDTH, h: HEIGHT - 110 };
    }
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const pad = 20;
    let w = Math.max(...xs) - Math.min(...xs) + pad * 2;
    let h = Math.max(...ys) - Math.min(...ys) + pad * 2;
    // Keep the frame half as wide again as it is tall, so that it has some
    // height in the narrow panel, and no smaller than a region of a few
    // countries.
    w = Math.max(w, h * 1.5, 160);
    h = w / 1.5;
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  })();
  // The map units in one pixel on screen. Pins and names are sized from it,
  // so that they read the same in the narrow panel as in a wide one. Until
  // the map is laid out, a panel about 400 pixels wide is assumed.
  const svg = useRef<SVGSVGElement>(null);
  const [shown, setShown] = useState({ w: 400, h: 267 });
  useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setShown({ w: width, h: height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // A map held to its greatest height shows the frame at the scale its
  // height allows, with more of the region to each side.
  const unit = Math.max(box.w / shown.w, box.h / shown.h);
  const leadCodes = new Set(leads.map((l) => l.country?.code));
  const others = journeys.filter((j) => !leadCodes.has(j.country.code));
  const journeyText = (country: string, h: number) =>
    state.clock === "none"
      ? country
      : h === 0
        ? `${country}: no journey needed`
        : `${country}: ${timed ? hours(h) : `${hours(h)} (untimed)`}`;
  // The case so far, journey by journey: each travel dispatch closed a stage
  // in one country and opened the next stage in another.
  const routes: Route[] = [];
  for (const d of state.dispatches) {
    if (d.kind !== "travel") continue;
    const left = stageOf(env.mission, d.stageId);
    const from = byCode.get(left.location);
    const to = left.next
      ? byCode.get(stageOf(env.mission, left.next).location)
      : undefined;
    if (from && to) routes.push({ n: d.n, from, to, cost: d.cost });
  }
  // A lead that the responses have turned up can be chosen on the form from
  // the map, by its pin or its line in the list. On a travel order the form
  // also takes the country the lead points to, once a response has returned
  // that country. The player still sends the form (SDD 8.2).
  // Each field check went out to the lead's country and came back, so it is
  // drawn as a visit and the player's pin stays where it was (SDD 3.5).
  const visits: Visit[] = [];
  for (const d of state.dispatches) {
    if (d.kind !== "field-check" || !d.leadId) continue;
    const at = stageOf(env.mission, d.stageId);
    const from = byCode.get(at.location);
    const code = leadCountry(env, at, d.leadId);
    const to = code ? byCode.get(code) : undefined;
    if (!from || !to || to.code === from.code) continue;
    const cityId = at.leads?.[d.leadId]?.city;
    const city = cityId
      ? env.world.cities.find((c) => c.id === cityId)
      : undefined;
    visits.push({
      n: d.n,
      from,
      to,
      at: city
        ? { lat: city.lat, lon: city.lon, name: city.name }
        : { lat: to.capitalLat, lon: to.capitalLon, name: to.name },
      cost: d.cost,
    });
  }
  const latest = [...routes, ...visits].sort((a, b) => a.n - b.n).at(-1);
  const latestKey = latest ? `${env.mission.id}:${String(latest.n)}` : null;
  const [fresh] = useState(() => latestKey !== null && !drawn.has(latestKey));
  useEffect(() => {
    if (latestKey) drawn.add(latestKey);
  }, [latestKey]);

  return (
    <div className={onInspect ? "pursuit__chart" : "tool"}>
      {!onInspect && (
        <p className="tool__lede">
          You are in {here?.name ?? stage.location}.
          {leads.length > 0 &&
            ` The cities your leads point to are marked with their names.`}{" "}
          Countries from your results are marked
          {state.clock === "none"
            ? "."
            : ", with the time a journey there would take."}
        </p>
      )}
      <svg
        ref={svg}
        className="map"
        viewBox={`${String(box.x)} ${String(box.y)} ${String(box.w)} ${String(box.h)}`}
        role="img"
        aria-label={`World map. Current location: ${here?.name ?? stage.location}. ${String(journeys.length)} other countries from your results are marked.`}
      >
        <rect x="0" y="0" width={WIDTH} height={HEIGHT} className="map__sea" />
        {shapes.map((shape, index) => (
          <path
            key={index}
            d={shape.d}
            fillRule="evenodd"
            className={
              shape.code === stage.location
                ? "map__land map__land--here"
                : shape.code && leadLands.has(shape.code)
                  ? "map__land map__land--lead"
                  : shape.code && seen.has(shape.code)
                    ? "map__land map__land--seen"
                    : "map__land"
            }
          />
        ))}
        {routes.map((route) => {
          const a = stopPoint(route.from);
          const b = stopPoint(route.to);
          return (
            <line
              key={route.n}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              pathLength={1}
              strokeWidth={PX.route * unit}
              className={
                fresh && route === latest
                  ? "map__route map__route--new"
                  : "map__route"
              }
            />
          );
        })}
        {visits.map((visit) => {
          const a = stopPoint(visit.from);
          const b = project(visit.at.lat, visit.at.lon);
          return (
            <line
              key={visit.n}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              pathLength={1}
              strokeWidth={PX.route * unit}
              data-testid={onInspect ? "pursuit-visit" : "map-visit"}
              className={
                fresh && visit === latest
                  ? "map__route map__route--visit map__route--new"
                  : "map__route map__route--visit"
              }
            />
          );
        })}
        {journeys.map(({ country }) => {
          if (stage.scene && leadCodes.has(country.code)) return null;
          const p = stopPoint(country);
          return (
            <circle
              key={country.code}
              cx={p.x}
              cy={p.y}
              r={PX.pin * unit}
              className="map__pin"
            />
          );
        })}
        {leads.map((lead) => {
          const p = leadPoint(lead);
          const struck = lead.status === "ruled-out";
          const name = lead.city?.name ?? lead.country?.name ?? "";
          const gap = (PX.leadPin + PX.leadRing + 3) * unit;
          // A name that would run past the right edge is set to the left of
          // its pin.
          const left =
            p.x + gap + labelWidth(name) * unit > box.x + box.w - 2 * unit ||
            (herePoint &&
              herePoint.x > p.x &&
              herePoint.x - p.x < gap + labelWidth(name) * unit &&
              Math.abs(p.y - herePoint.y) < (PX.label + PX.here) * unit);
          return (
            <g
              key={lead.id}
              className={
                struck
                  ? "map__lead map__lead--struck"
                  : onInspect || canChooseTravelLead(workspace, lead.id)
                    ? "map__lead map__lead--choosable"
                    : "map__lead"
              }
              data-testid={`${onInspect ? "pursuit" : "map"}-pin-${lead.id}`}
              {...(onInspect
                ? { onClick: () => onInspect(lead.id) }
                : canChooseTravelLead(workspace, lead.id)
                  ? { onClick: () => chooseTravelLead(workspace, lead.id) }
                  : {})}
            >
              <title>{lead.label}</title>
              <circle
                cx={p.x}
                cy={p.y}
                r={PX.leadPin * unit}
                className="map__pin--lead"
                strokeWidth={PX.leadRing * unit}
              />
              <text
                x={left ? p.x - gap : p.x + gap}
                y={p.y + PX.label * 0.35 * unit}
                textAnchor={left ? "end" : "start"}
                fontSize={PX.label * unit}
                strokeWidth={PX.halo * unit}
                className="map__lead-name"
              >
                {name}
              </text>
            </g>
          );
        })}
        {herePoint && (
          <circle
            cx={herePoint.x}
            cy={herePoint.y}
            r={PX.here * unit}
            strokeWidth={unit}
            className="map__pin map__pin--here"
          />
        )}
      </svg>
      {!onInspect && (
        <>
          {(routes.length > 0 || visits.length > 0) && (
            <>
              <h3>Your route so far</h3>
              <ol className="journeys" data-testid="route">
                {([...routes, ...visits] as (Route | Visit)[])
                  .sort((a, b) => a.n - b.n)
                  .map((trip) => (
                    <li key={trip.n}>
                      {"at" in trip
                        ? `A field check from ${trip.from.name} to ${trip.at.name}, ${trip.to.name}, and back`
                        : `${trip.from.name} to ${trip.to.name}`}
                      {trip.cost > 0 && `, ${hours(trip.cost)}`}
                    </li>
                  ))}
              </ol>
            </>
          )}
          {leads.length > 0 && (
            <>
              <h3>Leads in contention</h3>
              <ul className="journeys" data-testid="map-leads">
                {leads.map((lead) => (
                  <li
                    key={lead.id}
                    className={
                      lead.status === "ruled-out"
                        ? "journeys__struck"
                        : undefined
                    }
                  >
                    {lead.label}, in{" "}
                    {journeyText(
                      lead.city
                        ? `${lead.city.name}, ${lead.country?.name ?? ""}`
                        : (lead.country?.name ?? ""),
                      lead.hours,
                    )}{" "}
                    · {STATUS_WORDS[lead.status]}{" "}
                    <FileLeadButton leadId={lead.id} label={lead.label} />{" "}
                    <TravelLeadButton leadId={lead.id} label={lead.label} />
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3>
            {leads.length > 0 ? "Other journeys" : "Journeys"} from{" "}
            {here?.name ?? stage.location}
          </h3>
          {others.length === 0 ? (
            <p className="draft__none">
              {leads.length > 0
                ? "No country apart from those of your leads has appeared in your results yet."
                : "No other country has appeared in your results yet."}
            </p>
          ) : (
            <ul className="journeys">
              {others.map(({ country, hours: h }) => (
                <li key={country.code}>{journeyText(country.name, h)}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
