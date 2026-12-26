/* Pure logic for the factory console: stages, run state, streams, roles. No DOM, no clock, no randomness
   that is not seeded. Loaded in the browser as window.Logic and in Node by test.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Logic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STAGES = [
    { id: 'intake', name: 'Intake', icon: 'inbox', typ: 60, agents: ['Intake agent'],
      does: 'Reads the ticket, checks who asked, and names the work type.', done: 'The ticket is accepted with a work type and a repo.' },
    { id: 'spec', name: 'Spec', icon: 'doc', typ: 180, agents: ['Spec writer'],
      does: 'Writes what done means as checks a machine can run.', done: 'Acceptance checks exist, and one names the test that must fail today.' },
    { id: 'plan', name: 'Plan', icon: 'list', typ: 240, agents: ['Planner', 'Scout A', 'Scout B'],
      does: 'Finds the files, picks the smallest change, and writes the steps.', done: 'A plan with steps, files, cost and risk is ready for a person.' },
    { id: 'gate-plan', name: 'Approve plan', icon: 'person', kind: 'gate', typ: 0, agents: [],
      does: 'A person reads the plan and approves it or sends it back.', done: 'An approver has approved the plan.' },
    { id: 'build', name: 'Build', icon: 'code', typ: 840, agents: ['Builder', 'Helper A', 'Helper B'],
      does: 'The builder edits code in a sandbox. Helpers only read.', done: 'The change is committed on its own branch and local tests pass.' },
    { id: 'verify', name: 'Verify', icon: 'check', typ: 540, agents: ['Test runner', 'Cheat check', 'Can tests fail', 'Preview recorder'],
      does: 'Checks the change in a clean room the builder never touched.', done: 'All five proofs are in: fails first, passes after, no test edited, tests can fail, preview recorded.' },
    { id: 'review', name: 'Review', icon: 'eye', typ: 180, agents: ['Review judge'],
      does: 'Reads the diff and the proofs, and writes one review card.', done: 'The review card is on the pull request.' },
    { id: 'gate-merge', name: 'Approve merge', icon: 'person', kind: 'gate', typ: 0, agents: [],
      does: 'A code owner reviews the pull request in GitHub.', done: 'A code owner has approved in GitHub.' },
    { id: 'merge', name: 'Merge', icon: 'merge', typ: 60, agents: [],
      does: 'Plain code rebases, re-runs the checks and merges.', done: 'The pull request is merged.' },
    { id: 'watch', name: 'Watch', icon: 'pulse', typ: 0, agents: [],
      does: 'Plain code watches production for this change for 7 days.', done: 'Seven quiet days. If the error returns, the ticket reopens.' },
  ];
  const STAGE = {};
  STAGES.forEach((s, i) => { s.i = i; STAGE[s.id] = s; });

  /* Roles, lowest to highest. Each action names the lowest role that may do it. */
  const ROLES = ['viewer', 'requester', 'approver', 'owner', 'admin'];
  const ROLE_NAME = { viewer: 'Viewer', requester: 'Requester', approver: 'Approver', owner: 'Code owner', admin: 'Admin' };
  const NEED = { start: 1, steer: 2, pause: 2, takeover: 2, stopRun: 2, approvePlan: 2, test: 2, decideRun: 2,
    approveMerge: 3, connect: 4, decideAlways: 4, stopFactory: 4 };
  const VERB = { start: 'start work', steer: 'steer a run', pause: 'pause a run', takeover: 'take over a run', stopRun: 'stop a run',
    approvePlan: 'approve a plan', test: 'test a connection', decideRun: 'decide an access request', approveMerge: 'approve a merge',
    connect: 'connect a system', decideAlways: 'allow access for good', stopFactory: 'stop the factory' };
  const CAN_DO = { viewer: 'can watch', requester: 'can watch and start work', approver: 'can steer and approve plans',
    owner: 'can also approve merges', admin: 'can do everything' };
  const A_ROLE = { requester: 'a requester', approver: 'an approver', owner: 'a code owner', admin: 'an admin' };

  function can(role, action) {
    const r = ROLES.indexOf(role);
    return r >= 0 && Object.prototype.hasOwnProperty.call(NEED, action) && r >= NEED[action];
  }
  function whyNot(role, action) {
    if (can(role, action) || !Object.prototype.hasOwnProperty.call(NEED, action)) return '';
    const name = ROLE_NAME[role] || 'People without a role', does = CAN_DO[role] || 'cannot use the factory';
    return name + 's ' + does + '. Ask ' + A_ROLE[ROLES[NEED[action]]] + ' to ' + VERB[action] + '.';
  }

  function localTime(run, t) { return (run.pausedAt != null ? run.pausedAt : t) - (run.pausedTotal || 0); }

  /* Where a run is at sim time t. A gate ends when a person decides, or after seg.wait seconds in the demo script. */
  function runState(run, t) {
    const lt = localTime(run, t), hist = [], n = run.script.length;
    let c = run.start;
    for (let i = 0; i < n; i++) {
      const seg = run.script[i], st = STAGE[seg.stage];
      let end;
      if (st.kind === 'gate') {
        const d = run.decided ? run.decided[i] : undefined;
        end = d != null ? d : (seg.wait != null ? c + seg.wait : Infinity);
      } else if (seg.stage === 'watch') end = Infinity;
      else end = c + seg.dur;
      if (lt < end || i === n - 1) {
        const elapsed = Math.max(0, lt - c);
        let remaining = 0;
        if (st.kind !== 'gate' && seg.stage !== 'watch') remaining += Math.max(0, seg.dur - elapsed);
        for (let j = i + 1; j < n; j++) {
          const s2 = run.script[j];
          if (STAGE[s2.stage].kind !== 'gate' && s2.stage !== 'watch') remaining += s2.dur;
        }
        const working = st.kind !== 'gate' && seg.stage !== 'watch';
        const status = run.stopped ? 'stopped' : run.pausedAt != null ? 'paused' : st.kind === 'gate' ? 'waiting' : working ? 'working' : 'watch';
        return { i: i, seg: seg, stage: seg.stage, start: c, elapsed: elapsed, remaining: remaining, status: status, hist: hist,
          attempt: run.script.slice(0, i + 1).filter(function (s) { return s.stage === seg.stage; }).length,
          agents: status === 'working' ? st.agents.length : 0,
          sentBack: i > 0 && run.script[i - 1].result === 'fail' };
      }
      hist.push({ i: i, stage: seg.stage, start: c, dur: end - c, result: seg.result || 'ok' });
      c = end;
    }
    return null;
  }

  /* One row per stage for the selected run: done, active or todo, with the time to show. */
  function stageView(run, st) {
    return STAGES.map(function (s) {
      const past = st.hist.filter(function (h) { return h.stage === s.id; });
      const v = { id: s.id, state: 'todo', time: s.typ, failed: past.some(function (h) { return h.result === 'fail'; }), tries: past.length };
      if (st.stage === s.id) { v.state = 'active'; v.time = st.elapsed; v.tries = past.length + 1; }
      else if (past.length) { v.state = 'done'; v.time = past.reduce(function (a, h) { return a + h.dur; }, 0); }
      return v;
    });
  }

  function fill(text, vars) {
    return String(text).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? String(vars[k]) : m; });
  }

  /* Every stream line the run has produced up to t, oldest first. Lines are spread evenly over their stage. */
  function streamLines(run, t, streams) {
    const st = runState(run, t), lt = localTime(run, t), out = [];
    if (!st) return out;
    const segs = st.hist.map(function (h) { return { i: h.i, start: h.start, dur: h.dur }; });
    segs.push({ i: st.i, start: st.start, dur: st.seg.dur || 0 });
    segs.forEach(function (g) {
      const seg = run.script[g.i], stage = STAGE[seg.stage], list = (streams && streams[seg.stream || seg.stage]) || [];
      const span = stage.kind === 'gate' || seg.stage === 'watch' || !g.dur || !isFinite(g.dur) ? 8 : g.dur;
      list.forEach(function (ln, k) {
        const at = g.start + span * (k + 0.6) / (list.length + 0.2);
        if (at <= lt) out.push({ t: at, seg: g.i, stage: seg.stage, agent: stage.agents[ln[0]] || 'Factory', kind: ln[1], text: fill(ln[2], run.vars) });
      });
    });
    (run.extra || []).forEach(function (e) { if (e.t <= lt) out.push(e); });
    return out.sort(function (a, b) { return a.t - b.t; });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function mmss(s) {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0');
  }
  function mins(s) { s = Math.max(0, s); return s < 60 ? '<1' : String(Math.round(s / 60)); }
  function took(s) { s = Math.max(0, s); return s < 90 ? Math.round(s) + ' s' : (s / 60).toFixed(1) + ' min'; }
  function clock(ms) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function clockS(ms) { const d = new Date(ms); return clock(ms) + ':' + String(d.getSeconds()).padStart(2, '0'); }

  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  return { STAGES: STAGES, STAGE: STAGE, ROLES: ROLES, ROLE_NAME: ROLE_NAME, NEED: NEED, can: can, whyNot: whyNot, localTime: localTime,
    runState: runState, stageView: stageView, streamLines: streamLines, fill: fill, esc: esc, mmss: mmss, mins: mins, took: took,
    clock: clock, clockS: clockS, hash: hash, rng: rng };
});
