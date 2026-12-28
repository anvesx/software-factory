"""One Antigravity agent with file tools. Usage: worker.py <job.json>"""
import asyncio
import functools
import importlib.metadata
import json
import os
import sys

def fail(message: str) -> None:
    print(json.dumps({'error': message}), file=sys.stdout, flush=True)
    sys.exit(1)

try:
    version = importlib.metadata.version('google-antigravity')
    if version != '0.1.24':
        fail(f'google-antigravity is {version}, not 0.1.24')
except importlib.metadata.PackageNotFoundError:
    fail('google-antigravity is not installed, need 0.1.24')

with open(sys.argv[1], 'r', encoding='utf-8') as f:
    job = json.load(f)
prompt, model, folder, base_url, port, state = (
    job['prompt'], job['model'], job['folder'], job['baseUrl'], job['port'], job['state']
)

os.environ['NO_PROXY'] = os.environ['no_proxy'] = 'localhost,127.0.0.1'

# These come after the version check and NO_PROXY, because the package reads both on import.
from google.antigravity import Agent, LocalAgentConfig, types  # noqa: E402
from google.antigravity.hooks import policy  # noqa: E402
from google.antigravity.models import GeminiAPIEndpoint, ModelTarget, ModelType  # noqa: E402
from google.antigravity.proto import localharness_pb2  # noqa: E402
from worker_notes import Notes  # noqa: E402

if int(port):
    localharness_pb2.InputConfig = functools.partial(
        localharness_pb2.InputConfig, port=int(port), bind_address='127.0.0.1')

TOOLS = types.BuiltinTools

async def main():
    notes = Notes(state)
    endpoint = GeminiAPIEndpoint(base_url=base_url, api_key='dummy-key')
    config = LocalAgentConfig(
        models=[ModelTarget(name=model, types=[ModelType.TEXT, ModelType.IMAGE], endpoint=endpoint)],
        capabilities=types.CapabilitiesConfig(
            enable_subagents=False,
            enabled_tools=[
                TOOLS.LIST_DIR, TOOLS.SEARCH_DIR, TOOLS.FIND_FILE,
                TOOLS.VIEW_FILE, TOOLS.CREATE_FILE, TOOLS.EDIT_FILE,
            ],
        ),
        policies=[*policy.workspace_only([folder]), policy.allow_all()],
        workspaces=[folder],
        save_dir=os.path.join(state, 'save'),
        app_data_dir=os.path.join(state, 'app'),
        triggers=[notes.watch],
    )
    async with Agent(config) as agent:
        response = await agent.chat(prompt)
        text = await notes.finish(agent, await response.text())
        print(json.dumps({'text': text}), flush=True)

asyncio.run(main())
