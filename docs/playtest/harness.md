# Local model playtests

The harness runs two text probes against the checkout you run it from. The
alias probe measures whether Talkie can use the Zanzibar lesson in _Three
Couriers_ to make two fresh lookups in one response. The departure probe
measures whether Talkie can choose the first destination and support its
choice and refutations with evidence from its own responses. These probes
measure lesson text and evidence reasoning. Browser playtests are still
needed for layout and discoverability, and sessions with beginners are
needed to evaluate human learning.

## One-time setup on Apple Silicon

Install Node 24, Python 3.11 or later, and Git. Set up the
[Talkie MLX port](https://github.com/joseluissaorin/talkie-mlx) and its
[4-bit instruction-tuned checkpoint](https://huggingface.co/joseluissaorin/talkie-1930-13b-it-mlx-q4)
in a directory outside this checkout. The model download is about 7.4 GB.
Use the full checkpoint commit hash shown in its Hugging Face history in
place of `<checkpoint-commit>`. The commands below use Python 3.12.

```sh
mkdir -p "$HOME/.local/share/dossierql-playtest"
export DOSSIERQL_PLAYTEST_HOME="$HOME/.local/share/dossierql-playtest"

python3.12 -m venv "$DOSSIERQL_PLAYTEST_HOME/venv"
export TALKIE_PYTHON="$DOSSIERQL_PLAYTEST_HOME/venv/bin/python"
"$TALKIE_PYTHON" -m pip install mlx tiktoken blobfile huggingface_hub

export TALKIE_RUNTIME="$DOSSIERQL_PLAYTEST_HOME/talkie-mlx"
git clone https://github.com/joseluissaorin/talkie-mlx.git "$TALKIE_RUNTIME"

export TALKIE_MODEL="$DOSSIERQL_PLAYTEST_HOME/model"
export TALKIE_MODEL_REVISION='<checkpoint-commit>'
"$DOSSIERQL_PLAYTEST_HOME/venv/bin/hf" download \
  joseluissaorin/talkie-1930-13b-it-mlx-q4 \
  --revision "$TALKIE_MODEL_REVISION" --local-dir "$TALKIE_MODEL"
```

Export the four `TALKIE_*` variables again in new shells. The harness records
the runtime Git revision, versions of Python and inference dependencies, and a
fingerprint of the model files. Keep the local installation fixed across runs.
The harness loads the model once per run and uses local paths throughout.

## Capture and compare

From the DossierQL checkout with npm dependencies installed, run the
baseline before editing the candidate lesson or case. Then make the change
and run the revised version in the same checkout.

```sh
npm run eval:playtest -- run --label baseline
npm run eval:playtest -- run --label revised
npm run eval:playtest -- compare baseline revised
```

Each run writes `summary.json` and `trace.jsonl` inside
`.playtest/runs/<label>/`. Labels are reserved once used, including when a
run stops early. Use a fresh label to retry. A model that gives a wrong
answer records a failed trial and lets the run finish. A context overflow
is recorded as a harness error and excluded from usable pairs. A startup
or adapter failure stops the run and leaves a trace. The comparison
requires matching trial keys, scoring fixtures, model builds, and settings.

Read the no-lesson control alongside the alias lesson results. It measures
what Talkie could already do with the field signatures and task alone.
The departure probe reports the chosen destination and cited evidence
separately so a correct guess is visible. Use the trace to inspect the
exact inputs, responses, and evidence verdicts behind any difference.
