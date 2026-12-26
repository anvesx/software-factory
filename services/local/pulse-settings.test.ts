/** Proves Pulse is used only when it is fully set up, and a half set-up is refused without the token. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pulseSettings } from './pulse-settings.ts';

const full = {
  PULSE_URL: 'https://pulse.example.com/',
  PULSE_TOKEN: 'pulse_pat_secret123',
  PULSE_PROJECT: 'project-1',
  PULSE_PEOPLE: 'user-1=ana@factory.local, user-2=bo@factory.local',
};

test('with no Pulse setting, tickets come from files', () => {
  assert.equal(pulseSettings({ PATH: '/bin' }), undefined);
});

test('a full set-up gives the board, the token and the people', () => {
  assert.deepEqual(pulseSettings(full), {
    url: 'https://pulse.example.com',
    token: 'pulse_pat_secret123',
    projectId: 'project-1',
    people: { 'user-1': 'ana@factory.local', 'user-2': 'bo@factory.local' },
  });
});

for (const name of Object.keys(full)) {
  test(`a set-up without ${name} is refused by name, not read from files instead`, () => {
    assert.throws(
      () => pulseSettings({ ...full, [name]: '' }),
      ({ message }: Error) => message.includes(name) && !message.includes(full.PULSE_TOKEN),
    );
  });
}

test('a person without an email is refused', () => {
  assert.throws(() => pulseSettings({ ...full, PULSE_PEOPLE: 'user-1' }), /PULSE_PEOPLE/);
});

test('an address that would send the token unprotected is refused', () => {
  assert.throws(() => pulseSettings({ ...full, PULSE_URL: 'http://pulse.example.com' }), /https/);
});

test('spaces around a value are dropped, so the token is always recognised and hidden', () => {
  const spaced = Object.fromEntries(
    Object.entries(full).map(([name, text]) => [name, ` ${text} `]),
  );
  assert.deepEqual(pulseSettings(spaced), pulseSettings(full));
  assert.throws(() => pulseSettings({ ...full, PULSE_TOKEN: ' ' }), /PULSE_TOKEN is missing/);
});
