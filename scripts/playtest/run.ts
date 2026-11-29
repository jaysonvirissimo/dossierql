import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { TransmissionResult } from "../../src/graphql/execute.ts";
import {
  aliasPrompt,
  loadProbes,
  maxQueryAttempts,
  move,
  pairs,
  queryArchive,
  scoreAlias,
  scoreDeparture,
  seeds,
  setupDeparture,
  unwrap,
  type Pair,
} from "./probes.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const directory = join(root, ".playtest", "runs");
const settings = { temperature: 0.2, topP: 0.9, maxTokens: 320 };
const maxAliasAttempts = 2;
const protocolVersion = 1;
const requiredEnv = [
  "TALKIE_PYTHON",
  "TALKIE_RUNTIME",
  "TALKIE_MODEL",
  "TALKIE_MODEL_REVISION",
];

const identity = z.strictObject({
  revision: z.string(),
  weights: z.string(),
  runtime: z.string(),
  mlx: z.string(),
  tokenizer: z.string(),
  python: z.string(),
});
const reply = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ready"), model: identity }),
  z.object({
    kind: z.literal("text"),
    text: z.string(),
    promptTokens: z.number(),
    outputTokens: z.number(),
    elapsedMs: z.number(),
  }),
  z.object({
    kind: z.literal("error"),
    message: z.string(),
    recoverable: z.boolean(),
  }),
]);
type Message = { role: "user" | "assistant"; content: string };
type Metadata = z.infer<typeof identity>;
type Trace = (event: object) => void;

const trialSchema = z.object({
  probe: z.enum(["alias-control", "alias-lesson", "departure"]),
  fixture: z.string(),
  seed: z.number(),
  attempts: z.number(),
  firstPass: z.boolean().optional(),
  passed: z.boolean().optional(),
  destinationCorrect: z.boolean().optional(),
  evidenceComplete: z.boolean().optional(),
  error: z.string().optional(),
});
type Trial = z.infer<typeof trialSchema>;
type TrialKey = Pick<Trial, "probe" | "fixture" | "seed">;
const runSchema = z.object({
  commit: z.string(),
  dirty: z.boolean(),
  fixtureHash: z.string(),
  inputHashes: z.record(z.string(), z.string()),
  settings: z.object({
    temperature: z.number(),
    topP: z.number(),
    maxTokens: z.number(),
  }),
  model: identity,
  trials: z.array(trialSchema),
});

function digest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function labelPath(label: string) {
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(label)) {
    throw new Error(
      "Use a run label with 1–80 letters, digits, hyphens, or underscores.",
    );
  }
  return join(directory, label);
}

class TrialError extends Error {}

function startModel() {
  for (const name of requiredEnv) {
    if (!process.env[name])
      throw new Error(
        `Set ${name} using the local setup instructions in docs/playtest/harness.md.`,
      );
  }
  const child = spawn(
    process.env.TALKIE_PYTHON!,
    ["-u", fileURLToPath(new URL("talkie.py", import.meta.url))],
    {
      cwd: root,
      stdio: ["pipe", "pipe", "inherit"],
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
    },
  );
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  let processError: Error | undefined;
  child.on("error", (error) => {
    processError = error;
  });
  child.stdin.on("error", (error) => {
    processError = error;
  });
  const output = lines[Symbol.asyncIterator]();
  return {
    async read() {
      const timeout = setTimeout(() => {
        processError = new Error(
          "Talkie did not respond within three minutes.",
        );
        child.kill();
      }, 180_000);
      try {
        const line = await output.next();
        if (line.done)
          throw (
            processError ??
            new Error("Talkie stopped before returning a response.")
          );
        const result = reply.parse(JSON.parse(line.value));
        if (result.kind === "error") {
          if (result.recoverable) throw new TrialError(result.message);
          throw new Error(result.message);
        }
        return result;
      } finally {
        clearTimeout(timeout);
      }
    },
    send(request: object) {
      child.stdin.write(JSON.stringify(request) + "\n");
    },
    close() {
      child.stdin.end();
      child.kill();
      lines.close();
    },
  };
}

function conversation(
  model: ReturnType<typeof startModel>,
  trial: TrialKey,
  trace: Trace,
) {
  const messages: Message[] = [];
  let turn = 0;
  return async (content: string) => {
    messages.push({ role: "user", content });
    const seed = trial.seed + turn++;
    const request = { messages, seed, ...settings };
    trace({ event: "prompt", ...trial, ...request });
    model.send(request);
    try {
      const result = await model.read();
      if (result.kind !== "text")
        throw new Error("Unexpected Talkie setup message.");
      trace({ event: "model", ...trial, ...result });
      messages.push({ role: "assistant", content: result.text });
      return result.text;
    } catch (error) {
      trace({ event: "model-error", ...trial, message: String(error) });
      throw error;
    }
  };
}

function responseBody(result: TransmissionResult) {
  const { data, errors } = result.result;
  return {
    data,
    errors: errors?.map(({ message, path, locations }) => ({
      message,
      path,
      locations,
    })),
  };
}

async function aliasTrial(
  probes: ReturnType<typeof loadProbes>,
  pair: Pair,
  trial: Trial,
  ask: (text: string) => Promise<string>,
  trace: Trace,
) {
  const lesson = trial.probe === "alias-lesson" ? probes.lesson : "";
  let prompt = aliasPrompt(probes.aliasDocs, pair, lesson);
  for (let index = 0; index < maxAliasAttempts; index++) {
    const operation = unwrap(await ask(prompt));
    trial.attempts++;
    const { sent, verdict } = scoreAlias(
      probes.env.store,
      probes.kata,
      pair,
      operation,
    );
    const response = responseBody(sent);
    trace({ event: "alias-attempt", ...trial, operation, response, verdict });
    if (verdict === "passed") {
      trial.firstPass = index === 0;
      trial.passed = true;
      return;
    }
    prompt = `Archive response:\n${JSON.stringify(response)}\nThe task is still open. Try once more. Write only the query.`;
  }
  trial.firstPass = false;
  trial.passed = false;
}

const decisionPrompt = [
  "To file your decision, return JSON only in this shape.",
  '{"lead":"lead ID","support":["1:response.path"],"rivals":{"rival lead ID":["1:response.path"]}}',
  "Give paths from your own numbered responses. Separate field names and zero-based list positions with periods. Include the links that connect records as well as the values that decide each lead.",
].join("\n");

async function departureTrial(
  probes: ReturnType<typeof loadProbes>,
  trial: Trial,
  ask: (text: string) => Promise<string>,
  trace: Trace,
) {
  const queryPrompt =
    'To send a query, return JSON only in this shape. {"query":"your GraphQL query"}';
  const next = `${queryPrompt}\n${decisionPrompt}`;
  const responses = new Map<number, TransmissionResult>();
  let prompt = `${probes.departure}\n\nYou have ${maxQueryAttempts} turns to query the archive. An unreadable reply uses a turn.\n${next}`;
  for (let turn = 0; turn <= maxQueryAttempts; turn++) {
    if (turn === maxQueryAttempts)
      prompt += `\nThe query allowance is used up. File your decision now.\n${decisionPrompt}`;
    const raw = unwrap(await ask(prompt));
    let output: unknown;
    try {
      output = JSON.parse(raw);
    } catch {
      // The model used a different response format.
    }
    const parsed = move.safeParse(output);
    if (parsed.success && !("query" in parsed.data)) {
      const score = scoreDeparture(
        probes.env,
        probes.trail,
        responses,
        parsed.data,
      );
      trial.destinationCorrect = score.destinationCorrect;
      trial.evidenceComplete = score.evidenceComplete;
      trace({
        event: "departure-decision",
        ...trial,
        decision: parsed.data,
        score,
      });
      return;
    }
    if (turn === maxQueryAttempts) break;
    if (parsed.success && "query" in parsed.data) {
      const operation = parsed.data.query;
      const response = queryArchive(probes.env, operation);
      const number = responses.size + 1;
      responses.set(number, response);
      trial.attempts++;
      const body = responseBody(response);
      trace({
        event: "departure-query",
        ...trial,
        number,
        operation,
        response: body,
      });
      prompt = `Response ${number}: ${JSON.stringify(body)}`;
    } else {
      trace({ event: "invalid-action", ...trial, turn });
      prompt = "The reply could not be read. Use one of the JSON shapes.";
    }
  }
  trial.destinationCorrect = false;
  trial.evidenceComplete = false;
}

function trialKey({ probe, fixture, seed }: TrialKey) {
  return `${probe}/${fixture}/${seed}`;
}

async function run(label: string) {
  const target = labelPath(label);
  mkdirSync(directory, { recursive: true });
  try {
    mkdirSync(target);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new Error(`Run "${label}" already exists. Choose another label.`, {
        cause: error,
      });
    }
    throw error;
  }
  const trace: Trace = (event) =>
    appendFileSync(join(target, "trace.jsonl"), JSON.stringify(event) + "\n");
  try {
    const probes = loadProbes();
    const startingState = setupDeparture(probes.env, probes.opening);
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
    const manifest = {
      commit: git("rev-parse", "HEAD"),
      dirty: git("status", "--porcelain").length > 0,
      fixtureHash: digest({
        protocolVersion,
        pairs,
        seeds,
        maxAliasAttempts,
        maxQueryAttempts,
        harness: ["run.ts", "probes.ts", "talkie.py"].map((file) =>
          readFileSync(new URL(file, import.meta.url), "utf8"),
        ),
      }),
      inputHashes: {
        lesson: digest(probes.lesson),
        aliasDocs: digest(probes.aliasDocs),
        departure: digest(probes.departure),
        mission: digest(probes.env.mission),
        startingState: digest(startingState),
        archive: digest(probes.archive),
      },
      settings,
    };
    const model = startModel();
    try {
      const ready = await model.read();
      if (ready.kind !== "ready")
        throw new Error("Talkie did not send its setup information.");
      const metadata: Metadata = ready.model;
      trace({ event: "run", ...manifest, model: metadata });
      const trials: Trial[] = [];
      async function record(key: TrialKey, pair?: Pair) {
        const trial: Trial = { ...key, attempts: 0 };
        const ask = conversation(model, key, trace);
        try {
          if (pair) await aliasTrial(probes, pair, trial, ask, trace);
          else await departureTrial(probes, trial, ask, trace);
        } catch (error) {
          if (!(error instanceof TrialError)) throw error;
          trial.error = error.message;
        }
        trace({ event: "trial", ...trial });
        trials.push(trial);
        console.log(
          `${trialKey(trial)} ${trial.error ? `error: ${trial.error}` : "recorded"}`,
        );
      }
      for (const pair of pairs) {
        for (const seed of seeds) {
          const fixture = pair.map(([id]) => id).join("-");
          await record({ probe: "alias-control", fixture, seed }, pair);
          await record({ probe: "alias-lesson", fixture, seed }, pair);
        }
      }
      for (const seed of seeds)
        await record({
          probe: "departure",
          fixture: "three-couriers/trail",
          seed,
        });
      writeFileSync(
        join(target, "summary.json"),
        JSON.stringify({ ...manifest, model: metadata, trials }, null, 2) +
          "\n",
      );
      console.log(`Saved ${target}`);
      if (trials.some((trial) => trial.error)) process.exitCode = 1;
    } finally {
      model.close();
    }
  } catch (error) {
    trace({ event: "run-error", message: String(error) });
    throw error;
  }
}

function compare(baseline: string, revised: string) {
  const read = (label: string) =>
    runSchema.parse(
      JSON.parse(readFileSync(join(labelPath(label), "summary.json"), "utf8")),
    );
  const before = read(baseline);
  const after = read(revised);
  if (
    before.fixtureHash !== after.fixtureHash ||
    digest(before.model) !== digest(after.model) ||
    digest(before.settings) !== digest(after.settings)
  ) {
    throw new Error(
      "The runs use different fixtures, model builds, or sampling settings.",
    );
  }
  const right = new Map(after.trials.map((trial) => [trialKey(trial), trial]));
  const keys = new Set(before.trials.map(trialKey));
  if (
    keys.size !== before.trials.length ||
    right.size !== after.trials.length ||
    keys.size !== right.size ||
    [...keys].some((key) => !right.has(key))
  ) {
    throw new Error("The runs do not contain the same unique trials.");
  }
  console.log(
    `${baseline} ${before.commit}${before.dirty ? " (dirty)" : ""} → ${revised} ${after.commit}${after.dirty ? " (dirty)" : ""}`,
  );
  const statuses = ["alias-control", "alias-lesson", "departure"] as const;
  for (const probe of statuses) {
    const left = before.trials.filter((trial) => trial.probe === probe);
    const pairs = left.map(
      (trial) => [trial, right.get(trialKey(trial))!] as const,
    );
    const complete = pairs.filter(
      ([old, current]) => !old.error && !current.error,
    );
    console.log(`\n${probe} (${complete.length}/${pairs.length} usable pairs)`);
    const metrics =
      probe === "departure"
        ? (["destinationCorrect", "evidenceComplete"] as const)
        : (["firstPass", "passed"] as const);
    for (const metric of metrics) {
      const leftPasses = complete.filter(([old]) => old[metric]).length;
      const rightPasses = complete.filter(
        ([, current]) => current[metric],
      ).length;
      const gains = complete.filter(
        ([old, current]) => !old[metric] && current[metric],
      ).length;
      const losses = complete.filter(
        ([old, current]) => old[metric] && !current[metric],
      ).length;
      console.log(
        `  ${metric}: ${leftPasses}/${complete.length} → ${rightPasses}/${complete.length} (+${gains}, -${losses} paired)`,
      );
    }
    for (const [old, current] of pairs) {
      const display = (trial: Trial) =>
        trial.error
          ? `error: ${trial.error}`
          : metrics
              .map((metric) => (trial[metric] ? "pass" : "fail"))
              .join("/") + ` (${trial.attempts} query attempts)`;
      console.log(
        `  ${old.fixture} seed ${old.seed}: ${display(old)} → ${display(current)}`,
      );
    }
  }
}

try {
  const [command, first, second, ...rest] = process.argv.slice(2);
  if (!rest.length && command === "run" && first === "--label" && second)
    await run(second);
  else if (!rest.length && command === "compare" && first && second)
    compare(first, second);
  else
    throw new Error(
      "Usage: npm run eval:playtest -- run --label baseline | compare baseline revised",
    );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
