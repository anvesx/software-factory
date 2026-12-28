/** Test set-up: a door with a spending limit, in front of a Google that the test controls. */
import type { TestContext } from 'node:test';
import type { Spending } from '#contracts/ports/guards/spending.ts';
import { startModelDoor } from '../model-door.ts';
import { memorySpending } from './spending-rig.ts';

/** 100 tokens in and 10 out of gemini-3.5-flash: 150 + 90 millionths of a dollar. */
export const USED = { usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 10 } };
export const REAL_COST = 240;
export const FLASH = 'gemini-3.5-flash';

type Options = {
  limit?: number;
  token?: () => Promise<string>;
  spending?: Partial<Spending>;
};

export async function capped(
  t: TestContext,
  google: (call: number) => Response | Promise<Response>,
  { limit, token = async () => 'token', spending = {} }: Options = {},
) {
  const record = memorySpending(limit);
  const seen = { google: 0, tokens: 0 };
  const urls: string[] = [];
  const door = await startModelDoor({
    allowedHosts: [],
    port: 0,
    log: () => {
      // Spending tests do not inspect connection records.
    },
    google: {
      project: 'p1',
      location: 'global',
      spending: { reserve: record.reserve, settle: record.settle, ...spending },
      token: () => {
        seen.tokens += 1;
        return token();
      },
      fetch: async (url) => {
        seen.google += 1;
        urls.push(String(url));
        return google(seen.google);
      },
    },
  });
  t.after(() => door.close());
  const ask = (model = FLASH, init: RequestInit = {}, callId?: string) => {
    const call = callId ? `/calls/${callId}` : '';
    const url = `http://127.0.0.1:${door.port}/gemini${call}/v1beta/models/${model}:generateContent`;
    return fetch(url, { method: 'POST', body: '{}', ...init });
  };
  return { ask, record, seen, urls };
}
