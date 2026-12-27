/** The job descriptions on the Access screen, loaded before `data.js`. What a job may do, never who
 * holds it: this version of the server does not report that. */
// A block, so these names cannot clash with the design's scripts, which share the page's scope.
{
  const group = "the factory's settings";
  const role = (id, name, may, not) => ({ id, name, group, may, not, members: [] });
  const roles = [
    role(
      ...['viewer', 'Viewer'],
      ['Watch runs and streams', 'Read the proof on any run'],
      ['Start, steer or approve anything'],
    ),
    role(
      ...['requester', 'Requester'],
      ['Everything a viewer may', 'Start a ticket and answer its questions'],
      ['Stop a run or approve a plan'],
    ),
    role(
      ...['approver', 'Approver'],
      [
        'Everything a requester may',
        'Approve a plan or send it back',
        'Pause, resume or stop a run',
      ],
      ['Approve a merge', 'Connect a system'],
    ),
    role(
      ...['owner', 'Code owner'],
      ['Everything an approver may', 'Approve merges for their repos'],
      ['Connect a system'],
    ),
    role('admin', 'Admin', ['Everything a code owner may'], []),
  ];

  const agent = ([id, name], reads, writes, never) => {
    return { id, name, kind: 'agent', n: 0, reads, writes, never };
  };
  const app = (who, reads, writes, never) => ({
    ...agent(who, reads, writes, never),
    kind: 'app',
  });
  const branches = 'branches named factory/*';
  const identities = [
    agent(['planner', 'Planner'], ['code', 'tickets'], ['the plan'], ['push code', 'read secrets']),
    agent(
      ['builder', 'Builder'],
      ['code', 'the plan'],
      ['its own branch, in the sandbox'],
      ['push to main', 'reach production'],
    ),
    agent(
      ['verifier', 'Verifier'],
      ['the branch', 'the preview database'],
      ['its result, once per try'],
      ['edit a test', 'hold a cloud identity'],
    ),
    agent(['judge', 'Review judge'], ['the diff', 'the proofs'], ['the review card'], ['merge']),
    app(['app-read', 'Reader app'], ['code'], [], ['write anything']),
    app(['app-push', 'PR pusher app'], [], [branches, 'pull requests'], ['push to main']),
    app(
      ['app-verify', 'Verifier app'],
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
  globalThis.ACCESS_WORDS = { roles, identities, resources };
}
