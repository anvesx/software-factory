/** The job descriptions on the Access screen, loaded before `data.js`. What a job may do, never who
 * holds it: this version of the server does not report that. */
((root) => {
  const role = (id, name, group, may, not) => ({ id, name, group, may, not, members: [] });
  const roles = [
    role(
      ...['viewer', 'Viewer', 'factory-viewers'],
      ['Watch runs and streams', 'Read the proof on any run'],
      ['Start, steer or approve anything'],
    ),
    role(
      ...['requester', 'Requester', 'factory-requesters'],
      ['Everything a viewer may', 'Start a ticket and answer its questions'],
      ['Stop a run or approve a plan'],
    ),
    role(
      ...['approver', 'Approver', 'factory-approvers'],
      [
        'Everything a requester may',
        'Approve a plan or send it back',
        'Pause, resume or stop a run',
      ],
      ['Approve a merge', 'Connect a system'],
    ),
    role(
      ...['owner', 'Code owner', 'CODEOWNERS in each repo'],
      ['Everything an approver may', 'Approve merges for their repos'],
      ['Connect a system'],
    ),
    role('admin', 'Admin', 'factory-admins', ['Everything a code owner may'], []),
  ];

  const agent = (id, name, n, reads, writes, never) => {
    return { id, name, kind: 'agent', n, reads, writes, never };
  };
  const app = (...words) => ({ ...agent(...words), kind: 'app' });
  const branches = 'branches named factory/*';
  const identities = [
    agent(
      ...['planner', 'Planner and scouts', 3],
      ['code', 'tickets'],
      ['the plan'],
      ['push code', 'read secrets'],
    ),
    agent(
      ...['builder', 'Builder and helpers', 3],
      ['code', 'the plan'],
      ['its own branch, in the sandbox'],
      ['push to main', 'reach production'],
    ),
    agent(
      ...['verifier', 'Verifier', 4],
      ['the branch', 'the preview database'],
      ['its result, once per try'],
      ['edit a test', 'hold a cloud identity'],
    ),
    agent('judge', 'Review judge', 1, ['the diff', 'the proofs'], ['the review card'], ['merge']),
    app('app-read', 'Reader app', 1, ['code'], [], ['write anything']),
    app('app-push', 'PR pusher app', 1, [], [branches, 'pull requests'], ['push to main']),
    app(
      ...['app-verify', 'Verifier app', 1],
      ['pull requests'],
      ['the proof check on a pull request'],
      ['change code'],
    ),
  ];

  const place = (id, name) => ({ id, name });
  const resources = [
    ...[place('runs', 'Runs and streams'), place('tracker', 'Tracker'), place('repos', 'Repos')],
    ...[place('sandbox', 'Sandboxes'), place('models', 'Models')],
    ...[place('preview', 'Preview data'), place('prod', 'Production')],
  ];
  root.ACCESS_WORDS = { roles, identities, resources };
})(globalThis);
