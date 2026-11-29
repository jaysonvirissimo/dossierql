import { lazy, Suspense, use, useEffect, useRef } from "react";
import { loadMission } from "../content/course.ts";
import { availability } from "../engine/clearance.ts";
import { HomeRoute } from "../routes/HomeRoute.tsx";
import { ManualRoute } from "../routes/ManualRoute.tsx";
import { OrientationRoute } from "../routes/OrientationRoute.tsx";
import { href, type Route } from "../routes/parseRoute.ts";
import { SettingsRoute } from "../routes/SettingsRoute.tsx";
import { useHashRoute } from "../routes/useHashRoute.ts";
import { useGame } from "./GameProvider.tsx";
import { useDeskSounds } from "../sound/useDeskSounds.ts";
import { switchSoundOn } from "../sound/sound.ts";

// The editor, the GraphQL engine and the world data load when a case opens.
const Workspace = lazy(() => import("../features/workspace/Workspace.tsx"));
const Training = lazy(() => import("../features/training/Training.tsx"));
// The debrief reads the parsed query, so it loads with the GraphQL parser.
const DebriefRoute = lazy(() =>
  import("../routes/DebriefRoute.tsx").then((m) => ({
    default: m.DebriefRoute,
  })),
);

function DebriefScreen({ missionId }: { missionId: string }) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <p className="loading" role="status">
            Filing the debrief…
          </p>
        </main>
      }
    >
      <DebriefRoute missionId={missionId} />
    </Suspense>
  );
}

function TrainingRoute({
  kataId,
  drillId,
}: {
  kataId?: string;
  drillId?: string;
}) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <p className="loading" role="status">
            Opening the training range…
          </p>
        </main>
      }
    >
      <Training key={drillId} kataId={kataId} drillId={drillId} />
    </Suspense>
  );
}

/** Waits for the case file: the stages load with the workspace (SDD 4.3). */
function MissionLoader({ missionId }: { missionId: string }) {
  const mission = use(loadMission(missionId));
  return <Workspace mission={mission} />;
}

function MissionRoute({ missionId }: { missionId: string }) {
  const { course, standing } = useGame();
  const mission = course.missions.find((m) => m.id === missionId);
  // A coda that is not open yet answers as if nothing were filed, so that its
  // title gives nothing away (SDD 8.2).
  if (!mission || availability(mission, course.missions, standing) === "hidden")
    return <NotFound what={`No case is filed as "${missionId}".`} />;
  return (
    <Suspense
      fallback={
        <main className="page">
          <p className="loading" role="status">
            Fetching the case file…
          </p>
        </main>
      }
    >
      <MissionLoader key={mission.id} missionId={mission.id} />
    </Suspense>
  );
}

function NotFound({ what }: { what: string }) {
  return (
    <main className="page">
      <article className="paper sheet">
        <div className="sheet__body">
          <h1>Nothing filed here</h1>
          <p>{what}</p>
          <a className="button" href={href({ name: "home" })}>
            Back to assignments
          </a>
        </div>
      </article>
    </main>
  );
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case "home":
      return <HomeRoute />;
    case "mission":
      return <MissionRoute missionId={route.missionId} />;
    case "debrief":
      return <DebriefScreen missionId={route.missionId} />;
    case "manual":
      return <ManualRoute entryId={route.entryId} />;
    case "orientation":
      return <OrientationRoute />;
    case "training":
      return <TrainingRoute drillId={route.drillId} />;
    case "kata":
      return <TrainingRoute kataId={route.kataId} />;
    case "settings":
      return <SettingsRoute />;
    case "not-found":
      return <NotFound what={`The archive has no page at "${route.path}".`} />;
  }
}

const TITLES: Record<Route["name"], string> = {
  home: "Assignments",
  mission: "Case",
  debrief: "Debrief",
  manual: "Tradecraft manual",
  orientation: "Orientation",
  training: "Training range",
  kata: "Kata",
  settings: "Settings",
  "not-found": "Not found",
};

export function App() {
  const route = useHashRoute();
  const game = useGame();
  const key = JSON.stringify(route);
  const first = useRef(true);
  const manualEntry = route.name === "manual" ? route.entryId : undefined;
  useDeskSounds();

  useEffect(() => {
    document.title = `${TITLES[route.name]} · DossierQL`;
    if (first.current) {
      first.current = false;
      return;
    }
    // A link to a glossary entry lands on the entry: the manual has already
    // scrolled to it and focused it, and this effect runs after the manual's.
    if (manualEntry) return;
    // Moving to a new screen puts keyboard and screen reader users at its top.
    document.getElementById("screen")?.focus();
    window.scrollTo(0, 0);
  }, [key, route.name, manualEntry]);

  return (
    <>
      <a className="skip" href="#screen">
        Skip to content
      </a>
      <header className="shell-bar">
        <a className="shell-bar__brand" href={href({ name: "home" })}>
          DossierQL
        </a>
        <nav aria-label="Main">
          <ul className="shell-bar__nav">
            <li>
              <a href={href({ name: "home" })}>Assignments</a>
            </li>
            <li>
              <a href={href({ name: "manual" })}>Tradecraft manual</a>
            </li>
            <li>
              <a href={href({ name: "training" })}>Training</a>
            </li>
            <li>
              <a href={href({ name: "orientation" })}>Orientation</a>
            </li>
            <li>
              <a href={href({ name: "settings" })}>Settings</a>
            </li>
          </ul>
        </nav>
        <p className="shell-bar__rank">Clearance {game.standing.clearance}</p>
        <button
          type="button"
          className="shell-bar__sound"
          aria-pressed={game.preferences.sound}
          data-testid="sound-toggle"
          data-sound={game.preferences.sound ? "toggle-off" : "toggle-on"}
          onClick={() => {
            const sound = !game.preferences.sound;
            game.setPreferences({ ...game.preferences, sound });
            if (sound) switchSoundOn();
          }}
        >
          Sound
          <span aria-hidden="true">
            {game.preferences.sound ? " on" : " off"}
          </span>
        </button>
      </header>
      {!game.remembers && (
        <p className="shell-notice" role="status">
          {game.loadNote === "too-new"
            ? "Your saved progress was written by a newer version of the game. It has been left untouched, and this visit will not be saved."
            : "This browser is not storing progress. The game is playable, and nothing will be remembered after you leave."}
        </p>
      )}
      {game.loadNote === "unreadable" && (
        <p className="shell-notice" role="status">
          The saved progress could not be read, so the record starts again.
        </p>
      )}
      {game.restarted.length > 0 && (
        <p className="shell-notice" role="status">
          A case you had in progress has been revised since, so it starts again.
          Completed cases keep their record.
        </p>
      )}
      <div id="screen" tabIndex={-1}>
        <Screen route={route} />
      </div>
      <footer className="shell-foot">
        <p>
          DossierQL is an independent project. Geography from the CIA World
          Factbook, mledoze/countries (ODbL) and Natural Earth. Every character,
          agency and crime is invented.
        </p>
        <p>
          The source code is{" "}
          <a href="https://github.com/jaysonvirissimo/dossierql">on GitHub</a>.
        </p>
      </footer>
    </>
  );
}
