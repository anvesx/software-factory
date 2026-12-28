/** Builds the real agent from the settings, and says how to install Antigravity when it is missing. */
import { existsSync } from 'node:fs';
import { adkAgent } from '#connectors/builder/adk/adk-agent.ts';
import { antigravityAgent } from '#connectors/builder/antigravity/antigravity-agent.ts';
import type { Agent } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { FactoryEnv } from '../env/factory-env.ts';
import type { Settings } from '../env/settings.ts';
import { StartFailed } from '../server/errors.ts';
import { geminiAgent } from './gemini-agent.ts';

export function makeAgent({
  settings,
  models,
  sandbox,
  doorPort,
}: {
  settings: Settings;
  models: FactoryEnv['models'];
  sandbox: Sandbox;
  doorPort: number;
}): Agent {
  if (!existsSync(settings.python)) {
    throw new StartFailed(
      `There is no ${settings.python}. Run these commands:

uv venv --python 3.13 .venv-antigravity
uv pip install --python .venv-antigravity/bin/python google-antigravity==0.1.24`,
    );
  }
  const names = {
    'gemini-flash': models.flash,
    'gemini-pro': models.pro,
    'gemini-checker': models.check,
  };
  const reader = adkAgent({ sandbox, doorPort, models: names, now: Date.now });
  const editor = antigravityAgent({
    sandbox,
    doorPort,
    models: names,
    python: settings.python,
    now: Date.now,
  });
  return geminiAgent({ reader, editor });
}
