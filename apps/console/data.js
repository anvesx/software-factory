/** Replaces the demo data the screens load first. It says what each system is for and holds no
 * person, ticket or run: `wire/start.ts` fills those from the server. */
((root) => {
  // The demo page took its role, clock and scene from the address and the tab. The server decides now.
  root.history.replaceState(null, '', root.location.pathname + root.location.hash);
  for (const key of ['fc-role', 'fc-auth']) root.sessionStorage.removeItem(key);

  const system = (id, name, product, icon, reads, writes, short) => {
    const words = { id, name, product, icon, reads, writes, short };
    return { ...words, status: 'off', rate: 0, scope: '', events: [] };
  };

  const connectors = [
    system(
      ...['signin', 'Sign-in', 'Google Workspace', 'key'],
      ['who you are', 'which groups you are in'],
      [],
      'Workspace',
    ),
    system(
      ...['code', 'Code host', 'GitHub', 'code'],
      ['code', 'pull requests', 'checks'],
      ['branches named factory/*', 'pull requests', 'one comment per pull request'],
    ),
    system(
      ...['tracker', 'Tracker', 'Linear', 'inbox'],
      ['tickets with the factory label'],
      ['status', 'comments', 'questions'],
    ),
    system(
      ...['chat', 'Chat', 'Slack', 'chat'],
      ['replies to its own questions'],
      ['questions and alerts to the right person'],
    ),
    system('alerts', 'Alerts', 'Sentry', 'bell', ['production errors'], []),
    system(
      ...['cloud', 'Cloud', 'Google Cloud', 'cloud'],
      ['run logs', 'cost'],
      ['sandboxes', 'previews'],
    ),
    system(
      ...['models', 'Models', 'Gemini on Vertex AI', 'spark'],
      [],
      ['prompts, within the monthly cap'],
      'Vertex AI',
    ),
  ];

  const me = { name: '', initials: '', email: '', groups: [] };
  const empty = { requests: [], runs: [], trail: [], streams: {}, grants: {} };
  root.DATA = { me, ...empty, connectors, ...root.ACCESS_WORDS };
})(globalThis);
