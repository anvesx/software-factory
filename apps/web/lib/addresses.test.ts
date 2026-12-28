/** The addresses a person copies while setting up agree in every file, and stay on this machine. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const WEB_APP = 'http://localhost:4310';
const read = (file: string) => readFile(new URL(`../../../${file}`, import.meta.url), 'utf8');

for (const file of ['README.md', '.env.example']) {
  test(`${file} sends Google and people to the web app`, async () => {
    const text = await read(file);
    assert.deepEqual(text.match(/http:\S+\/auth\/callback/g), [`${WEB_APP}/auth/callback`]);
    assert.match(text, new RegExp(`(^|\`)PUBLIC_ORIGIN=${WEB_APP}`, 'm'));
  });
}

test('the web app listens on this machine only, on the port people are given', async () => {
  const { scripts } = JSON.parse(await read('apps/web/package.json'));
  for (const name of ['dev', 'start']) {
    assert.match(scripts[name], /--port 4310 --hostname 127\.0\.0\.1$/, name);
  }
});
