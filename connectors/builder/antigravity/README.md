# Antigravity Agent

An editing agent that runs Google's Antigravity SDK in a locked sandbox.

## Install

```bash
uv venv --python 3.13 .venv-antigravity
uv pip install --python .venv-antigravity/bin/python google-antigravity==0.1.24
```

The worker checks the SDK version at startup and refuses to run on any other.

The package `antigravity-sdk` is not Google's SDK. Only `google-antigravity` is official.
