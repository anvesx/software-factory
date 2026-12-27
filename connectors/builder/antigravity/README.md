# Antigravity Agent

An editing agent that runs Google's Antigravity SDK in a locked sandbox.

## Install

```bash
uv venv --python 3.13 .venv-antigravity
uv pip install --python .venv-antigravity/bin/python google-antigravity==0.1.24
```

The worker checks the SDK version at startup and refuses to run on any other.

The package `antigravity-sdk` is not Google's SDK. Only `google-antigravity` is official.

## Notes

While the agent works, notes from a person can reach it through two files in the state folder: `notes.jsonl` (one JSON line per note) and `notes-read.txt` (one id per line). The connector polls for waiting notes and the worker sends each one to the model once.
