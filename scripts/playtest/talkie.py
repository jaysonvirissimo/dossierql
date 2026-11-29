"""Local JSONL bridge for the instruction-tuned Talkie MLX port."""

import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from importlib.metadata import version
from time import perf_counter


CONTEXT = 2048


def reply(**fields):
    print(json.dumps(fields), flush=True)


def fingerprint(model_path):
    digest = hashlib.sha256()
    files = [model_path / "config.json", model_path / "vocab.txt"]
    index = model_path / "model.safetensors.index.json"
    if index.is_file():
        files.append(index)
        names = sorted(set(json.loads(index.read_text())["weight_map"].values()))
        files.extend(model_path / name for name in names)
    else:
        files.extend(sorted(model_path.glob("*.safetensors")))
    for path in files:
        with path.open("rb") as source:
            digest.update(path.name.encode("utf-8"))
            digest.update(hashlib.file_digest(source, "sha256").digest())
    return digest.hexdigest()


def main():
    model_path = Path(os.environ["TALKIE_MODEL"]).expanduser().resolve(strict=True)
    runtime = Path(os.environ["TALKIE_RUNTIME"]).expanduser().resolve(strict=True)
    if not (runtime / "talkie_mlx" / "generate.py").is_file():
        raise ValueError("TALKIE_RUNTIME must point to the Talkie MLX checkout.")

    def runtime_git(*args):
        return subprocess.check_output(["git", "-C", str(runtime), *args], text=True).strip()

    revision = runtime_git("rev-parse", "HEAD")
    if runtime_git("status", "--porcelain", "--untracked-files=no"):
        raise ValueError("The Talkie MLX runtime must have a clean checkout.")
    config = json.loads((model_path / "config.json").read_text())
    if config.get("style") != "it" or config.get("quantize_bits") != 4:
        raise ValueError("TALKIE_MODEL must point to the 4-bit instruction-tuned MLX checkpoint.")

    sys.path.insert(0, str(runtime))
    import mlx.core as mx
    from talkie_mlx.chat import Message, format_chat, truncate_at_stop
    from talkie_mlx.generate import Talkie

    weights = fingerprint(model_path)
    model = Talkie(model_path, style="it", max_seq_len=CONTEXT)
    reply(kind="ready", model={
        "revision": os.environ["TALKIE_MODEL_REVISION"],
        "weights": weights,
        "runtime": revision,
        "mlx": version("mlx"),
        "tokenizer": version("tiktoken"),
        "python": sys.version.split()[0],
    })
    for line in sys.stdin:
        request = json.loads(line)
        messages = [Message(**message) for message in request["messages"]]
        prompt = format_chat(messages)
        prompt_tokens = len(model.tokenizer.encode(prompt, allowed_special="all"))
        max_tokens = request["maxTokens"]
        if prompt_tokens + max_tokens > CONTEXT:
            reply(
                kind="error",
                message=f"Context overflow: {prompt_tokens} prompt + {max_tokens} reserved output tokens exceeds {CONTEXT}.",
                recoverable=True,
            )
            continue

        mx.random.seed(request["seed"])
        started = perf_counter()
        # chat_stream yields pieces of text rather than individual tokens.
        # Count the emitted text with the same tokenizer for the trace.
        text = "".join(model.chat_stream(
            messages,
            temperature=request["temperature"],
            top_p=request["topP"],
            max_tokens=max_tokens,
        ))
        text, _ = truncate_at_stop(text)
        output_tokens = len(model.tokenizer.encode_ordinary(text))
        reply(
            kind="text", text=text, promptTokens=prompt_tokens,
            outputTokens=output_tokens, elapsedMs=round((perf_counter() - started) * 1000),
        )


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        reply(kind="error", message=f"{type(error).__name__}: {error}", recoverable=False)
        sys.exit(1)
