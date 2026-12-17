import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useGame } from "../../app/GameProvider.tsx";
import { archiveStore, archiveWorld } from "../../content/archive.ts";
import type { Mission } from "../../content/types.ts";
import {
  availability,
  clearanceInForce,
  isPlacement,
} from "../../engine/clearance.ts";
import { COSTS } from "../../engine/clock.ts";
import {
  act,
  deskStages,
  nextWatchEvent,
  openWatches,
  operationNames,
  stageOf,
  startMission,
  type Action,
  type Env,
  type Notice,
  type Outcome,
} from "../../engine/mission.ts";
import { schemaFor } from "../../graphql/schema.ts";
import { href } from "../../routes/parseRoute.ts";
import { Prose } from "../Prose.tsx";
import { CaseFile } from "./CaseFile.tsx";
import { ClockFigure } from "./ClockFigure.tsx";
import { Clues } from "./Clues.tsx";
import { WorkspaceContext, type WorkspaceValue } from "./context.ts";
import { hours } from "./describe.ts";
import { DraftPanel, TerminalPaperwork } from "./DraftPanel.tsx";
import { Editor } from "./Editor.tsx";
import { Results } from "./Results.tsx";
import { Tools } from "./Tools.tsx";
import { VimSwitch } from "./VimSwitch.tsx";
import { preloadScenes, sceneImage } from "./scenes.ts";
import "./workspace.css";
import { Strike } from "../../sound/Strike.tsx";
const Pursuit = lazy(() => import("./Pursuit.tsx"));
const EDIT_DELAY_MS = 400;

const KIND_LABEL = {
  teaching: "teaching case",
  assessment: "assessment",
  coda: "coda",
} as const;

function clockLine(
  clock: NonNullable<Mission["clock"]>,
  hoursLeft: number,
): string {
  return clock.countdown.replace("{remaining}", hours(hoursLeft));
}

export default function Workspace({ mission }: { mission: Mission }) {
  const game = useGame();
  const { standing, course, commit } = game;
  const clearance = clearanceInForce(mission, standing);
  const env = useMemo<Env>(
    () => ({ mission, store: archiveStore, world: archiveWorld, clearance }),
    [mission, clearance],
  );
  const saved = game.save.investigations[mission.id]?.state;
  const fresh = useMemo(() => startMission(env), [env]);
  const state = saved ?? fresh;
  const stage = stageOf(mission, state.stageId);
  const stageState = state.stages[state.stageId]!;

  const [notice, setNotice] = useState<Notice | null>(null);
  const [viewing, setViewing] = useState(() =>
    // A new location opens on a clean results panel; earlier responses are
    // kept. Stages in one country share the panel.
    deskStages(mission, state.stageId).includes(
      state.transmissions.at(-1)?.stageId ?? "",
    )
      ? state.transmissions.length
      : 0,
  );
  const [largeEditor, setLargeEditor] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The editor's text as typed, before the save catches up, for the list of
  // operations beside the Transmit button.
  const [typed, setTyped] = useState(stageState.editor);
  useEffect(() => {
    setTyped(stageState.editor);
  }, [state.stageId, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // The state the next action applies to. Kept in a ref so that two actions
  // in one tick, such as a flushed edit and a transmission, do not race.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  const dispatch = useCallback(
    (action: Action): Outcome => {
      const before = latest.current.stageId;
      const sentBefore = latest.current.transmissions.length;
      const outcome = act(env, latest.current, action);
      if (
        outcome.state.stageId !== before &&
        !deskStages(mission, outcome.state.stageId).includes(before)
      ) {
        setViewing(0);
      }
      latest.current = outcome.state;
      commit(mission.id, outcome.state, outcome.events);
      if (action.type !== "edit") {
        setNotice(outcome.notice ?? null);
        // A transmission, or an event a watch delivered, opens on screen.
        if (
          action.type === "transmit" ||
          outcome.state.transmissions.length > sentBefore
        ) {
          // The player's own response opens first, and an event a watch
          // delivered with it is a Later away. Where only events arrived,
          // the first of them opens.
          const added = outcome.state.transmissions.slice(sentBefore);
          const own = added.find((t) => t.watch?.event === undefined);
          setViewing(
            own?.n ?? added[0]?.n ?? outcome.state.transmissions.length,
          );
        }
      }
      return outcome;
    },
    [env, commit, mission],
  );

  // Typing is held briefly so each keystroke does not rewrite the save.
  const draftText = useRef<{ editor?: string; variables?: string }>({});
  const timer = useRef<number | undefined>(undefined);
  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const edit = draftText.current;
    if (edit.editor !== undefined || edit.variables !== undefined) {
      draftText.current = {};
      dispatch({ type: "edit", ...edit });
    }
  }, [dispatch]);
  const edit = useCallback(
    (change: { editor?: string; variables?: string }) => {
      draftText.current = { ...draftText.current, ...change };
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, EDIT_DELAY_MS);
    },
    [flush],
  );
  useEffect(() => flush, [flush]);

  const transmit = useCallback(() => {
    flush();
    dispatch({ type: "transmit" });
  }, [flush, dispatch]);

  const restart = useCallback(() => {
    window.clearTimeout(timer.current);
    draftText.current = {};
    const again = startMission(env);
    latest.current = again;
    commit(mission.id, again);
    setNotice(null);
    setViewing(0);
    setAttempt((n) => n + 1);
  }, [env, commit, mission.id]);

  // A case closed in this visit ends on its final dispatch, the arrest or the
  // stopped payment, before the debrief compares queries (SDD 8.1). A case
  // that was already closed when the page opened goes straight to the
  // debrief, so the scene plays once.
  const closedOnOpen = useRef(state.status === "complete");
  useEffect(() => {
    if (state.status === "complete" && closedOnOpen.current) {
      window.location.hash = href({ name: "debrief", missionId: mission.id });
    }
  }, [state.status, mission.id]);

  const value: WorkspaceValue = {
    env,
    state,
    stage,
    stageState,
    dispatch,
    notice,
    clearNotice: () => setNotice(null),
    flushEditor: flush,
    viewing,
    view: setViewing,
    restart,
  };

  if (availability(mission, course.missions, standing) === "locked") {
    return (
      <main className="page">
        <article className="paper sheet">
          <h1>{mission.title}</h1>
          <p>
            This case needs clearance {mission.clearance}. You hold clearance{" "}
            {standing.clearance}. Pass the assessment that ends level{" "}
            {mission.clearance - 1} to open it.
          </p>
          <a className="button" href={href({ name: "home" })}>
            Back to assignments
          </a>
        </article>
      </main>
    );
  }

  if (state.status === "complete") {
    const scene = state.dispatches.findLast((d) => d.kind === "resolved");
    const late = state.outcome?.late ?? false;
    return (
      <main className="page">
        <article
          className="paper sheet closing"
          aria-labelledby="closing-title"
        >
          <div
            className={`motif motif--${mission.motif ?? "plain"}`}
            aria-hidden="true"
          />
          <div className="sheet__body">
            <p className="label">
              {mission.title} ·{" "}
              {archiveWorld.countries.find((c) => c.code === stage.location)
                ?.name ?? stage.location}
            </p>
            <div className="debrief__head">
              <h1 id="closing-title">
                {mission.kind === "coda" ? "File closed" : "Case closed"}
              </h1>
              <p className="stamp stamp--land" data-testid="closing-stamp">
                {late
                  ? (mission.debrief.stampLate ?? mission.debrief.stampOnTime)
                  : mission.debrief.stampOnTime}
                <Strike cue="stamp" />
              </p>
            </div>
            {scene && <Prose text={scene.text} className="closing__scene" />}
            <a
              className="button button--primary"
              href={href({ name: "debrief", missionId: mission.id })}
            >
              Read the debrief
            </a>
          </div>
        </article>
      </main>
    );
  }

  if (stage.scene) preloadScenes();
  if (state.status === "briefing") {
    const placement = isPlacement(mission, course.missions, standing);
    return (
      <main className="page">
        <article
          className="paper sheet briefing"
          aria-labelledby="briefing-title"
        >
          {stage.scene ? (
            <img
              className="briefing__scene"
              src={sceneImage(stage.scene)}
              alt=""
              onError={(e) => {
                e.currentTarget.hidden = true;
              }}
            />
          ) : (
            <div
              className={`motif motif--${mission.motif ?? "plain"}`}
              aria-hidden="true"
            />
          )}
          <div className="sheet__body">
            <p className="label">
              Classified briefing · clearance {mission.clearance} ·{" "}
              {KIND_LABEL[mission.kind]}
            </p>
            <h1 id="briefing-title">{mission.title}</h1>
            <Prose text={stage.briefing} className="briefing__text" />
            <h2>Objective</h2>
            <p>{stage.objective}</p>
            <h2>Initial intelligence</h2>
            <Clues stage={stage} />
            {mission.clock && (
              <>
                <h2>The clock</h2>
                {stage.departure && (
                  <p>
                    Identify the courier with at least{" "}
                    {hours(stage.departure.cutoff)} left and the clerk will
                    reserve the early departure. If you miss it, the next
                    departure adds {hours(stage.departure.delay)} to your first
                    journey.
                  </p>
                )}
                <p>
                  {clockLine(mission.clock, state.budget)}. Each transmission
                  costs {hours(COSTS.transmission)}, however much it asks for.
                  Travel and hints cost more, and every cost is shown before you
                  commit. Reading, drafting and thinking are free, and nothing
                  is timed against a real clock.
                </p>
                {mission.clock.onExpiry === "continue" ? (
                  <p>
                    If the deadline passes on this case you may carry on
                    untimed, with everything you have gathered.
                  </p>
                ) : (
                  <p>
                    If the deadline passes, the attempt ends. You can then
                    restart the case from the beginning.
                  </p>
                )}
              </>
            )}
            {mission.id === course.missions[0]?.id &&
              standing.drills.length < course.drills.length && (
                <p className="note">
                  First time at the terminal? The{" "}
                  <a href={href({ name: "training" })}>training range</a> shows
                  how to write a request, in about six minutes.
                </p>
              )}
            {placement && (
              <p className="note">
                You are attempting this assessment as a placement, without
                having played the cases that lead to it. Completing it without
                viewing its solution promotes you past this level.
              </p>
            )}
            {clearance > standing.clearance && (
              <p className="note">
                The terminal will use the archive as seen at clearance{" "}
                {clearance} for this case.
              </p>
            )}
            <p className="briefing__go">
              <button
                type="button"
                className="button button--primary"
                onClick={() => dispatch({ type: "begin" })}
              >
                Open the terminal
              </button>{" "}
              <a className="button button--quiet" href={href({ name: "home" })}>
                Back to assignments
              </a>
            </p>
          </div>
        </article>
      </main>
    );
  }

  const timed = state.clock === "active";
  const location =
    archiveWorld.cities.find((c) => c.id === stage.scene)?.name ??
    archiveWorld.countries.find((c) => c.code === stage.location)?.name ??
    stage.location;
  const showVariables = clearance >= 5 || stageState.variables.trim() !== "";
  // From clearance 13 a request may hold several operations, and the player
  // chooses which one to transmit (SDD 6.1).
  const operations = clearance >= 13 ? operationNames(typed) : [];
  const named = operations.filter((n): n is string => n !== null);
  const choosing = operations.length > 1;
  const chosen =
    choosing &&
    stageState.operationName &&
    named.includes(stageState.operationName)
      ? stageState.operationName
      : "";
  const drillByStage: Readonly<Record<string, string>> = {
    manifests: "one-field",
    routes: "three-links",
    luanda: "open-a-record",
  };
  const drill =
    mission.id === course.missions[0]?.id
      ? course.drills.find((entry) => entry.id === drillByStage[state.stageId])
      : undefined;
  const watches = openWatches(state);
  const next = nextWatchEvent(state);
  const showWatches = clearance >= 13 || (state.watches?.length ?? 0) > 0;

  return (
    <WorkspaceContext.Provider value={value}>
      <main className="workspace">
        <header className="casebar" aria-label="Case status">
          <div className="casebar__title">
            <p className="label casebar__label">
              {mission.title} · {location}
            </p>
            <p className="casebar__objective" tabIndex={-1}>
              <span className="visually-hidden">Objective: </span>
              {stage.objective}
            </p>
          </div>
          {mission.clock && (
            <div
              className="casebar__clock"
              role="status"
              aria-label="Mission clock"
            >
              {timed ? (
                <>
                  <p className="casebar__deadline">
                    {clockLine(mission.clock, state.hoursLeft)}
                  </p>
                  <p className="casebar__budget">
                    <ClockFigure value={state.hoursLeft} /> of{" "}
                    {hours(state.budget)} left
                  </p>
                </>
              ) : (
                <>
                  <p className="casebar__deadline">{mission.clock.expired}</p>
                  <p className="casebar__budget">
                    {state.clock === "continuing"
                      ? "Continuing untimed. Nothing costs time now."
                      : "This attempt is closed."}
                  </p>
                </>
              )}
            </div>
          )}
        </header>

        {stage.scene && (
          <Suspense fallback={null}>
            <Pursuit key={state.stageId} />
          </Suspense>
        )}
        {mission.clock && state.clock === "ended" && (
          <div className="note note--bad workspace__ended" role="alert">
            {mission.debrief.stampExpired && (
              <p className="stamp stamp--land" data-testid="stamp">
                {mission.debrief.stampExpired}
                <Strike cue="stamp" />
              </p>
            )}
            <p>
              {mission.clock.expired}. The deadline has passed and this attempt
              is closed. The solution to this stage is now free to view under
              Hints, and the investigation can be restarted.
            </p>
            <button
              type="button"
              className="button button--small"
              onClick={restart}
            >
              Restart the investigation
            </button>
          </div>
        )}

        <div
          className={
            showWatches
              ? "workspace__grid workspace__grid--watching"
              : stage.paperwork === "terminal"
                ? "workspace__grid workspace__grid--paperwork"
                : "workspace__grid"
          }
        >
          <section
            className={largeEditor ? "terminal terminal--large" : "terminal"}
            aria-labelledby="terminal-title"
          >
            <header className="terminal__head">
              <h2 id="terminal-title">Intelligence terminal</h2>
              <div className="terminal__tools">
                <button
                  type="button"
                  className="folder__jump"
                  onClick={() => document.getElementById("case-file")?.focus()}
                >
                  Case file
                </button>
                {stage.scene && (
                  <button
                    type="button"
                    className="button button--small"
                    aria-expanded={largeEditor}
                    onClick={() => setLargeEditor(!largeEditor)}
                  >
                    {largeEditor ? "Shrink" : "Expand"} editor
                  </button>
                )}
                <VimSwitch />
                <span className="terminal__level">Clearance {clearance}</span>
              </div>
            </header>
            {/* Said only while the editor is blank: once the player types,
                the sentence would no longer be true. */}
            {stage.scaffold.level === "none" &&
              !stage.scaffold.carryOver &&
              typed.trim() === "" && (
                <p className="terminal__blank">
                  The editor is blank, so you write the whole query. The
                  Documentation tab lists what the archive holds, and reading
                  the documentation costs no time.
                </p>
              )}
            <div className="terminal__editor">
              <Editor
                key={`${state.stageId}:${String(attempt)}`}
                initial={stageState.editor}
                schema={schemaFor(clearance)}
                label="GraphQL query"
                vim={game.preferences.vim}
                onChange={(editor) => {
                  setTyped(editor);
                  edit({ editor });
                }}
                onTransmit={transmit}
              />
            </div>
            {showVariables && (
              <div className="terminal__variables">
                <p aria-hidden="true">Variables (JSON)</p>
                <Editor
                  key={`${state.stageId}:${String(attempt)}`}
                  initial={stageState.variables}
                  label="Variables (JSON)"
                  vim={game.preferences.vim}
                  compact
                  testId="variables-editor"
                  onChange={(variables) => edit({ variables })}
                  onTransmit={transmit}
                />
              </div>
            )}
            <footer className="terminal__foot">
              <button
                type="button"
                className="button button--primary"
                data-testid="transmit"
                data-sound="transmit"
                disabled={state.clock === "ended"}
                onClick={transmit}
              >
                {chosen ? `Transmit ${chosen}` : "Transmit"}
                {state.clock !== "none" &&
                  ` (${timed ? hours(COSTS.transmission) : "free"})`}
              </button>
              {choosing && (
                <label className="terminal__operation">
                  Operation to transmit{" "}
                  <select
                    data-testid="operation"
                    value={chosen}
                    onChange={(event) => {
                      flush();
                      dispatch({
                        type: "edit",
                        operationName: event.target.value,
                      });
                    }}
                  >
                    <option value="">Choose one</option>
                    {named.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span className="terminal__key">
                or press Ctrl+Enter (⌘+Enter) in the editor. When you type {"{"}
                , the editor adds the closing {"}"} for you. Type {"}"} to step
                past that brace before you write a field outside the block.
                {state.clock !== "none" &&
                  " A request the clerk cannot read is returned at no cost."}
              </span>
            </footer>
            {drill && (
              <p className="terminal__practice">
                <a
                  href={href({ name: "training", drillId: drill.id })}
                  onClick={flush}
                >
                  Practice with the clerk · {drill.title}
                </a>
              </p>
            )}
            <TerminalPaperwork />
            {showWatches && (
              <section
                className="watches"
                aria-labelledby="watches-title"
                data-testid="watches"
              >
                <h3 id="watches-title">Standing watches</h3>
                {watches.length === 0 ? (
                  <p className="watches__none">
                    No standing watch is open. Transmitting a subscription opens
                    one.
                  </p>
                ) : (
                  <ul className="watches__list">
                    {watches.map((watch) => (
                      <li key={watch.n}>
                        <span>
                          Watch {watch.n}: <code>{watch.label}</code>, with{" "}
                          {watch.delivered.length === 1
                            ? "1 event"
                            : `${String(watch.delivered.length)} events`}{" "}
                          delivered.
                        </span>{" "}
                        <button
                          type="button"
                          className="button button--small button--quiet"
                          disabled={state.clock === "ended"}
                          onClick={() =>
                            dispatch({ type: "close-watch", watch: watch.n })
                          }
                        >
                          Close watch {watch.n}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {next ? (
                  <button
                    type="button"
                    className="button"
                    data-testid="keep-watch"
                    disabled={state.clock === "ended"}
                    onClick={() => {
                      flush();
                      dispatch({ type: "keep-watch" });
                    }}
                  >
                    Keep watch until the next event (
                    {next.hours === 0 ? "now" : hours(next.hours)})
                  </button>
                ) : (
                  watches.length > 0 && (
                    <p className="watches__none">
                      No standing watch that you keep open has another event
                      coming.
                    </p>
                  )
                )}
                <p className="watches__note">
                  The clock moves only when you spend hours. Keep watch lets the
                  hours pass until the next event that an open watch reports. An
                  open watch costs nothing to keep, and it delivers its events
                  whenever hours pass, until you close it. A closed watch does
                  not deliver the events that come while it is closed.
                </p>
              </section>
            )}
          </section>

          <Results />
          {/* A new stage opens on its own briefing and clues. */}
          <div className="workspace__file">
            <CaseFile key={state.stageId} />
            <DraftPanel />
          </div>
          <Tools />
        </div>
      </main>
    </WorkspaceContext.Provider>
  );
}
