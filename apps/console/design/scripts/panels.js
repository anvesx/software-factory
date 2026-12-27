/* The right-hand detail panel for every screen, and the command window. Last script: it starts the app. */
(function () {
  'use strict';
  const App = window.App, S = App.S, DB = App.DB, L = App.L, D = App.D, A = App.A, esc = App.esc, ic = App.ic, rich = App.rich, btn = App.btn, can = App.can, P = App.panels;
  const sec = function (title, right, body) { return '<div class="sec"><div class="lab"><span>' + title + '</span><span>' + (right || '') + '</span></div>' + body + '</div>'; };
  const big = function (n, text, em) { return '<div class="big"><b>' + esc(n) + '</b><span>' + esc(text) + '</span>' + (em ? '<em>' + em + '</em>' : '') + '</div>'; };
  const cards = function (list) { return '<div class="cards">' + list.map(function (c) { return '<div class="card"><div class="lab"><i class="dot ' + c[3] + '"></i>' + c[0] + '</div><b>' + c[1] + '</b><small>' + c[2] + '</small>' + A.spark(A.seeded(c[0] + c[1], 9, 1, 9).concat([c[4] == null ? 6 : c[4]]), c[3] === 'ice' ? 'ice2' : c[3], 110, 18) + '</div>'; }).join('') + '</div>'; };
  const kv = function (rows) { return '<dl class="kv">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>'; };
  const dots = function (list, tone) { return list.length ? list.map(function (x) { return '<div class="prow" style="grid-template-columns:14px 1fr"><i class="dot ' + tone + '" style="justify-self:center"></i><div class="pt"><p style="margin:0">' + rich(x) + '</p></div></div>'; }).join('') : '<p class="txt">Nothing.</p>'; };
  const cost = function (run) { const st = App.state(run); return st.hist.reduce(function (a, h) { return a + (isFinite(h.dur) ? h.dur : 0) * L.STAGE[h.stage].agents.length * 0.0007; }, 0) + st.elapsed * st.agents * 0.0007; };

  /* ---- Live: one stage ---- */
  P.stage = function (p) {
    const vm = App.vmLive(), s = L.STAGE[p.id]; if (!vm || !s) return null;
    const v = vm.sv[s.i], st = vm.st, act = v.state === 'active', gate = s.kind === 'gate';
    let segI = null; if (act) segI = st.i; else for (let k = st.hist.length - 1; k >= 0; k--) if (st.hist[k].stage === s.id) { segI = st.hist[k].i; break; }
    const lines = segI == null ? [] : vm.lines.filter(function (l) { return l.seg === segI; }), cnt = function (k) { return lines.filter(function (l) { return l.kind === k; }).length; };
    let b = act ? (st.status === 'waiting' ? big(L.mins(st.elapsed), 'min waiting on a person · the clock is stopped') : st.status === 'watch' ? big('7', 'days of watching production') : big(L.mins(st.elapsed), 'min in · about ' + L.mins(Math.max(0, (st.seg.dur || 0) - st.elapsed)) + ' min to go', v.tries > 1 ? 'try ' + v.tries : ''))
      : v.state === 'done' ? big(L.took(v.time).split(' ')[0], L.took(v.time).split(' ')[1] + ' · this stage is done', v.failed ? '<span class="pill ember">sent back</span>' : '') : big(gate ? '1' : '~' + L.mins(s.typ), gate ? 'person decides here · not reached yet' : 'min · not started yet');
    b += '<p class="txt" style="margin-top:10px">' + esc(s.does) + '</p>';
    if (!gate) {
      const prog = act && st.seg.dur ? st.elapsed / st.seg.dur : v.state === 'done' ? 1 : 0, ni = Math.min(29, Math.floor(prog * 30)), base = A.seeded('pb' + s.id + vm.run.id, 30, 0.25, 0.95);
      b += sec('This stage · lines a minute', act ? '<span style="color:var(--now)">now</span>' : '', A.bars(base.map(function (x, k) { return v.state === 'todo' ? 0.05 : act ? (k < ni ? x : k === ni ? 1 : 0.05) : x; }), act && st.status === 'working' ? ni : -1, 'lg') + '<div class="axis"><span class="lab">Start</span><span class="lab">Halfway</span><span class="lab">About ' + L.mins(act ? st.seg.dur : s.typ) + ' min</span></div>');
      b += cards([['Reads', cnt('read'), cnt('read') === 1 ? 'file' : 'files', 'ice', cnt('read')], ['Edits', cnt('edit'), cnt('edit') === 1 ? 'change' : 'changes', 'amber', cnt('edit')], ['Checks', cnt('run') + cnt('pass') + cnt('fail'), cnt('fail') ? cnt('fail') + ' failed' : 'none failed', cnt('fail') ? 'ember' : 'ice', cnt('pass')]]);
      const names = s.agents.length ? s.agents : ['Factory'];
      b += sec('Agents · who is doing what', names.length + (names.length === 1 ? ' lane' : ' lanes'), names.map(function (n) {
        const mine = lines.filter(function (l) { return l.agent === n; }), lastL = mine[mine.length - 1];
        return '<div class="prow"><b>' + mine.length + '</b><div class="pt"><strong><i class="dot ' + (act && st.status === 'working' ? 'ice live' : mine.length ? 'ice' : '') + '"></i>' + esc(n) + '</strong><small>' + esc(App.ROLE_TAG[n] || '') + ' · ' + mine.length + (mine.length === 1 ? ' line' : ' lines') + '</small>' + (lastL ? '<p>' + rich(lastL.text) + '</p>' : '') + '</div></div>';
      }).join(''));
      if (s.id === 'verify') {
        const proofs = [['The new test fails on the old code', /fails on the old code/], ['It passes on the change', /passes on the change/], ['No test that already existed was edited', /No test that already existed/], ['The tests catch planted wrong edits', /caught \d+ of/], ['The preview is recorded', /All 5 proofs|Recorded the preview/]];
        b += sec('Proofs · all five before review', '', '<ol class="steps">' + proofs.map(function (pr) { const ok = lines.some(function (l) { return pr[1].test(l.text) && l.kind !== 'fail'; }); return '<li class="' + (ok ? 'done' : '') + '">' + pr[0] + '</li>'; }).join('') + '</ol>');
      }
    } else if (s.id === 'gate-plan') b += sec('The plan · 6 steps', '$4.10 · low risk', '<ol class="steps">' + App.planOf(vm.run).map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ol>');
    b += sec('Done when', '', '<p class="txt">' + esc(s.done) + '</p>');
    if (lines.length) b += sec('Stream · newest first', lines.length + (lines.length === 1 ? ' line' : ' lines'), '<ul class="feed">' + lines.slice().reverse().slice(0, 16).map(function (l) { return '<li><small>' + esc(l.agent.split(' ')[0]) + '</small><span class="ln k-' + l.kind + '" style="white-space:normal">' + App.lineHTML(l) + '</span></li>'; }).join('') + '</ul>');
    let foot = '';
    if (act && s.id === 'gate-plan' && st.status === 'waiting') foot = '<div class="acts" style="margin:0">' + btn('Approve the plan', 'approve', { cls: 'pri', icon: 'check', need: 'approvePlan' }) + btn('Send back with a note', 'sendback', { icon: 'back', need: 'approvePlan' }) + '</div>';
    else if (act && s.id === 'gate-merge') foot = '<div class="acts" style="margin:0">' + btn('Review in GitHub', 'github', { cls: 'pri', icon: 'link', need: 'approveMerge' }) + '</div>';
    else if (act && st.status === 'working') foot = '<div class="acts" style="margin:0">' + btn('Steer this stage', 'focuscmd', { cls: 'pri', icon: 'spark', need: 'steer' }) + btn('Pause', 'pause', { icon: 'pause', need: 'pause' }) + '</div>';
    return { icon: s.icon, title: s.name, tag: gate ? 'a person' : s.agents.length ? s.agents.length + (s.agents.length === 1 ? ' agent' : ' agents') : 'plain code', body: b, foot: foot };
  };
  App.DO.focuscmd = function () { S.panel = null; setTimeout(function () { App.$('cin').focus(); }, 60); };

  /* ---- Live: the whole run ---- */
  P.run = function () {
    const vm = App.vmLive(); if (!vm) return null;
    const run = vm.run, st = vm.st, done = App.planDone(run, st), plan = App.planOf(run);
    let b = st.status === 'working' ? big(L.mins(st.remaining), 'min left · done about ' + L.clock(Date.now() + st.remaining * 1000)) : st.status === 'waiting' ? big(L.mins(st.remaining), 'min of work left · waiting on a person', '<span class="pill amber">clock stopped</span>')
      : st.status === 'watch' ? big('7', 'days of watching · merged') : big(L.mins(st.remaining), 'min of work left', '<span class="pill ' + (st.status === 'stopped' ? 'ember' : 'amber') + '">' + st.status + '</span>');
    b += '<p class="txt" style="margin-top:10px">' + esc(run.title) + '. ' + esc(run.vars.symptom.charAt(0).toUpperCase() + run.vars.symptom.slice(1)) + '.</p>';
    b += sec('Ticket', '', kv([['Type', esc(run.type)], ['Repo', '<code>' + esc(run.repo) + '</code>'], ['Asked by', esc(run.who)], ['Pull request', '#' + run.pr + ' on <code>' + esc(run.vars.branch) + '</code>'], ['Cost so far', '$' + cost(run).toFixed(2) + ' of about $4.10']]));
    b += sec('Plan · ' + plan.length + ' steps', done + ' done', '<ol class="steps">' + plan.map(function (x, i) { return '<li class="' + (i < done ? 'done' : i === done && st.stage === 'build' ? 'cur' : '') + '">' + rich(x) + (run.changed === i ? '<span class="tk">changed by you</span>' : '') + '</li>'; }).join('') + '</ol>');
    b += sec('Time by stage', 'waiting on a person is not counted', '<ul class="feed">' + vm.sv.map(function (v, i) {
      const s = L.STAGES[i];
      return '<li><small>' + (v.state === 'done' ? 'done' : v.state === 'active' ? 'now' : 'next') + '</small><span><b>' + s.name + '</b> ' + (v.state === 'done' ? L.took(v.time) + (v.tries > 1 ? ', ' + v.tries + ' tries' : '') : v.state === 'active' ? L.mins(st.elapsed) + ' min so far' : s.kind === 'gate' ? 'a person decides' : s.id === 'watch' ? '7 days' : 'about ' + L.mins(s.typ) + ' min') + '</span></li>';
    }).join('') + '</ul>');
    let foot = '';
    if (st.stage !== 'watch' && st.status !== 'stopped') foot = '<div class="acts" style="margin:0">' + (run.taken ? btn('Hand back', 'handback', { cls: 'warm', icon: 'play', need: 'takeover' }) : (st.status === 'paused' ? btn('Resume', 'resume', { cls: 'pri', icon: 'play', need: 'pause' }) : btn('Pause', 'pause', { icon: 'pause', need: 'pause' })) + btn('Take over', 'takeover', { icon: 'hand', need: 'takeover' })) + btn('Stop', 'stop', { icon: 'stop', need: 'stopRun' }) + '</div>';
    return { icon: 'ring', title: run.id, tag: run.type, body: b, foot: foot };
  };

  /* ---- everything waiting on the signed-in person ---- */
  P.needs = function () {
    const list = App.needs();
    const b = big(String(list.length), list.length === 1 ? 'thing is waiting on you' : 'things are waiting on you') + '<p class="txt" style="margin-top:10px">As ' + L.ROLE_NAME[S.role].toLowerCase() + ' you see what your role may decide. Runs wait here and their clock stops.</p>' +
      sec('Waiting', 'oldest first', list.length ? list.map(function (n, i) {
        return '<button type="button" class="prow" data-do="' + (n.kind === 'gate' ? 'sel:' + n.run.id : 'req:' + n.req.id) + '"><b>' + (i + 1) + '</b><div class="pt"><strong><i class="dot amber live"></i>' + esc(n.text) + '</strong><small>' + esc(n.sub) + '</small></div>' + ic('chev', 13) + '</button>';
      }).join('') : '<p class="txt">Nothing is waiting on you.</p>');
    return { icon: 'bell', title: 'Needs you', tag: L.ROLE_NAME[S.role], body: b };
  };

  /* ---- Connectors: one system ---- */
  P.conn = function (p) {
    const c = App.conn(p.id); if (!c) return null;
    const on = c.status !== 'off', f = c.flow, caps = App.CAPS.filter(function (x) { return x[0] === c.id; });
    let b = big(on ? String(c.rate) : '0', 'events an hour', '<span class="pill ' + (c.status === 'ok' ? 'ice' : c.status === 'warn' ? 'amber' : c.core ? 'ember' : '') + '">' + (c.status === 'ok' ? 'connected' : c.status === 'warn' ? 'needs attention' : 'not connected') + '</span>');
    if (c.note) b += '<p class="why" style="color:#FFD88A">' + ic('bell', 13) + esc(c.note) + '</p>';
    if (!on && !f) b += '<p class="txt" style="margin-top:10px">' + (c.core ? 'The factory cannot take tickets without this.' : 'The factory runs without this. ' + (caps[0] && caps[0][2] ? 'Until it is connected, ' + caps[0][2] + '.' : '')) + '</p>';
    if (f && !f.done) {
      const st = function (n) { return f.step > n ? 'done' : f.step === n ? 'cur' : 'todo'; };
      b += sec('Connect ' + esc(c.product), 'step ' + f.step + ' of 3', '<div class="flowsteps">' +
        '<div class="fs ' + st(1) + '"><strong>Sign in at ' + esc(c.product) + '</strong><p>A ' + esc(c.product) + ' window opens and you sign in there. The factory never sees a password and never stores one.</p>' + (f.step === 1 ? '<div class="acts">' + (f.busy ? '<span class="txt"><i class="spin"></i>Waiting for you in the ' + esc(c.product) + ' window</span>' : btn('Open ' + c.product + ' sign-in', 'csign:' + c.id, { cls: 'pri', icon: 'link', need: 'connect' })) + '</div>' : '') + '</div>' +
        '<div class="fs ' + st(2) + '"><strong>Check what the factory may do</strong>' + (f.step === 2 ? '<p>Reads: ' + esc(c.reads.join(', ') || 'nothing') + '.</p><p>Writes: ' + esc(c.writes.join(', ') || 'nothing') + '.</p><div class="acts">' + btn('Allow these, nothing more', 'callow:' + c.id, { cls: 'pri', icon: 'check', need: 'connect' }) + '</div>' : '<p>You see the exact list before anything is allowed.</p>') + '</div>' +
        '<div class="fs ' + st(3) + '"><strong>Send a test event</strong><p>One event goes out and comes back, so you know it works before a run depends on it.</p>' + (f.step === 3 ? '<div class="acts">' + (f.busy ? '<span class="txt"><i class="spin"></i>Sending one test event</span>' : btn('Send a test event', 'csend:' + c.id, { cls: 'pri', icon: 'pulse', need: 'connect' })) + '</div>' : '') + '</div></div>');
    }
    if (f && f.done) b += '<p class="why" style="color:var(--ice)">' + ic('check', 13) + 'Connected. The test event came back in ' + f.done + ' ms.</p>';
    if (c.test) b += '<p class="why">' + (c.test.busy ? '<i class="spin"></i>Sending one event out and back' : ic('pulse', 13) + 'Last round trip: ' + c.test.ms + ' ms.') + '</p>';
    if (on) {
      b += sec('Last hour · events, 2 minutes a bar', '<span style="color:var(--now)">now</span>', A.bars(A.seeded('cb' + c.id, 30, 0.15, 0.95), 29, 'lg') + '<div class="axis"><span class="lab">60 min</span><span class="lab">30 min</span><span class="lab">15 min</span><span class="lab">Now</span></div>');
      const rd = c.writes.length ? (c.reads.length ? 40 + L.hash(c.id) % 40 : 0) : 100;
      b += cards([['Reads', rd + '%', 'share', 'ice', 7], ['Writes', (100 - rd) + '%', 'share', 'amber', 5], ['Errors', '0', 'this hour', 'ice', 1]]);
    }
    b += sec('What it may touch', on ? esc(c.scope) : 'not connected', kv([['Reads', esc(c.reads.join(', ') || 'nothing')], ['Writes', esc(c.writes.join(', ') || 'nothing')], ['Needed', c.core ? 'Yes. No tickets without it.' : 'No. The factory runs without it.']]));
    b += sec('Jobs it does for the factory', caps.length + '', dots(caps.map(function (x) { return x[1] + (on ? '' : x[2] ? ' (off: ' + x[2] + ')' : ' (off)'); }), on ? (c.status === 'warn' ? 'amber' : 'ice') : c.core ? 'ember' : ''));
    if (on) b += sec('Latest events', '', '<ul class="feed">' + c.events.map(function (e, i) { return '<li><small>' + (i * 3 + 1) + ' min</small><span>' + esc(e) + '</span></li>'; }).join('') + '</ul>');
    let foot = '<div class="acts" style="margin:0">';
    if (c.ask) foot += '<span class="txt">Disconnect ' + esc(c.product) + '?' + (c.core ? ' Runs stop taking tickets.' : '') + '</span>' + btn('Disconnect', 'cdisyes:' + c.id, { cls: 'hot', need: 'connect' }) + btn('Keep it', 'cdisno:' + c.id);
    else if (!on) foot += f && !f.done ? btn('Cancel', 'cdisno:' + c.id + ':x') : btn('Connect ' + c.product, 'cgo:' + c.id, { cls: 'pri', icon: 'plug', need: 'connect' });
    else foot += (c.status === 'warn' ? btn('Renew the token', 'crenew:' + c.id, { cls: 'pri', icon: 'key', need: 'connect' }) : '') + btn('Test round trip', 'ctest:' + c.id, { cls: c.status === 'warn' ? '' : 'pri', icon: 'pulse', need: 'test' }) + btn('Disconnect', 'cdis:' + c.id, { need: 'connect' });
    return { icon: c.icon, title: c.name, tag: c.product, body: b, foot: foot + '</div>' };
  };
  const cdisno = App.DO.cdisno;
  App.DO.cdisno = function (arg) { const id = arg.split(':')[0]; if (arg.indexOf(':x') > 0) App.conn(id).flow = null; else cdisno(id); };

  /* ---- Access: one role or one agent identity ---- */
  P.who = function (p) {
    const role = D.roles.find(function (r) { return r.id === p.id; }), idn = D.identities.find(function (r) { return r.id === p.id; }), w = role || idn; if (!w) return null;
    const g = D.grants[w.id] || {}, GW = { a: 'allowed', h: 'asks a person each time', b: 'blocked' }, GT = { a: 'ice', h: 'amber', b: 'ember' };
    const reach = sec('What it may reach', '', D.resources.map(function (r) { const v = g[r.id]; return '<div class="prow" style="grid-template-columns:14px 1fr auto"><i class="dot ' + (v ? GT[v] : '') + '" style="justify-self:center"></i><div class="pt"><p style="margin:0;color:' + (v ? 'var(--text)' : 'var(--muted)') + '">' + r.name + '</p></div><span class="lab">' + (v ? GW[v] : 'no access') + '</span></div>'; }).join(''));
    let b;
    if (role) {
      b = big(String(role.members.length), 'people in ' + role.group, role.id === S.role ? '<span class="pill ice">you</span>' : '') +
        sec('May', '', dots(role.may, 'ice')) + (role.not.length ? sec('May not', '', dots(role.not, 'ember')) : '') + reach +
        sec('People', role.members.length + '', '<p class="txt">' + esc(role.members.join(', ')) + '</p>') +
        '<p class="why">' + ic('group', 13) + 'To change who is in this role, change the group in Google Workspace. The factory reads it at sign-in.</p>';
    } else {
      b = big(String(idn.n), idn.kind === 'app' ? 'code host app' : idn.n === 1 ? 'agent uses this identity' : 'agents share this identity') +
        sec('What it is for', '', kv([['Reads', esc(idn.reads.join(', ') || 'nothing')], ['Writes', esc(idn.writes.join(', ') || 'nothing')], ['Never', esc(idn.never.join(', '))]])) + reach +
        sec('Its token', 'never shown', '<p class="txt">' + (idn.kind === 'app' ? 'The code host makes a token for this app when a run needs it. It lasts one hour.' : 'Made when a run starts and gone when the run ends.') + ' No person and no model ever sees it, and it does not appear in any stream.</p>');
    }
    return { icon: role ? 'group' : idn.kind === 'app' ? 'key' : 'bot', title: w.name, tag: role ? 'role' : idn.kind === 'app' ? 'app' : 'agent identity', body: b };
  };

  /* ---- Access: one request from an agent ---- */
  P.req = function (p) {
    const r = DB.reqs.find(function (x) { return x.id === p.id; }); if (!r) return null;
    const res = D.resources.find(function (x) { return x.id === r.res; }), need = r.decider === 'admin' ? 'decideAlways' : 'decideRun';
    let b = '<h2 style="font:300 21px/1.25 var(--sans);margin-top:8px">' + esc(r.agent) + ' asks: ' + rich(r.asks.charAt(0).toLowerCase() + r.asks.slice(1)) + '</h2>' +
      sec('The request', esc(r.id), kv([['Run', esc(r.run)], ['Wants', esc(res.name)], ['Why', esc(r.why)], ['Today', 'Not on its list, so the run is waiting'], ['Decides', L.ROLE_NAME[r.decider] + ' or higher']])) +
      sec('Your choices', '', dots(['**For this run**: ends when the run ends. Nothing changes for other runs.', '**Always**: becomes a rule for every run. Admins only.', '**Deny**: the agent gets your note and plans around it.'].map(function (x) { return x.replace(/\*\*/g, ''); }), ''));
    if (S.note === 'deny') b += '<textarea class="note" id="note" data-keep="note" placeholder="One line on why. The agent reads this." aria-label="Why you deny this"></textarea>';
    if (!can(need)) b += '<p class="why">' + ic('lock', 12) + esc(L.whyNot(S.role, need)) + '</p>';
    const foot = '<div class="acts" style="margin:0">' + (S.note === 'deny' ? btn('Deny and send the note', 'rdenyyes:' + r.id, { cls: 'hot', need: need }) + btn('Cancel', 'nonote')
      : btn('Allow for this run', 'rallow:' + r.id, { cls: 'pri', icon: 'check', need: need }) + btn('Allow always', 'ralways:' + r.id, { need: 'decideAlways' }) + btn('Deny with a note', 'rdeny:' + r.id, { icon: 'x', need: need })) + '</div>';
    return { icon: 'shield', title: 'Access request', tag: r.run, body: b, foot: foot };
  };
  P.trail = function () {
    const W = { a: ['ice', 'allowed'], h: ['amber', 'held'], b: ['ember', 'blocked'] };
    return { icon: 'clock', title: 'Trail', tag: 'last 12 decisions', body: '<p class="txt" style="margin-top:8px">Every allow, hold and block, newest first. People and agents are in the same list.</p><ul class="feed" style="margin-top:12px">' +
      DB.trail.map(function (t) { return '<li><small>' + esc(t.at) + '</small><span><b>' + esc(t.who) + '</b> ' + rich(t.did) + ' <span class="pill ' + W[t.v][0] + '">' + W[t.v][1] + '</span><br><span style="color:var(--muted)">' + esc(t.res) + ' · ' + esc(t.why) + '</span></span></li>'; }).join('') + '</ul>' };
  };

  /* ---------- command window ---------- */
  function runRows() { return DB.runs.map(function (r) { const st = App.state(r); return { k: r.id, v: L.STAGE[st.stage].name + ' · ' + r.title, tag: st.status === 'working' ? L.mins(st.remaining) + ' min' : st.status, tone: st.status === 'waiting' || st.status === 'paused' ? 'amber' : st.status === 'stopped' ? 'ember' : 'ice' }; }); }
  function why() {
    const run = DB.runs.find(function (r) { return App.state(r).status === 'waiting'; });
    if (!run) return { cmd: 'why is a run waiting', title: 'No run is waiting', num: '0', cap: 'runs waiting on a person', rows: runRows(), foot: [['Waiting', '0'], ['Feed', S.feed], ['Role', L.ROLE_NAME[S.role]], ['Next', 'nothing']] };
    const st = App.state(run), plan = st.stage === 'gate-plan';
    return { cmd: 'why is ' + run.id + ' waiting', title: 'Why ' + run.id + ' is waiting', num: L.mins(st.elapsed), cap: 'min waiting · held for a person, so the clock is stopped',
      rows: [{ k: 'Run', v: run.id + ' · ' + run.title, tag: run.repo }, { k: 'Did', v: plan ? 'Planner wrote a plan of 6 steps' : 'Review judge wrote the review card', tag: plan ? '3 files' : '5 proofs', tone: 'ice' },
        { k: 'Checked', v: plan ? 'Every plan needs a person' : 'Every merge needs a code owner', tag: plan ? 'plan gate' : 'merge gate', tone: 'ice' }, { k: 'Decided', v: plan ? 'Held for an approver' : 'Held for a code owner in GitHub', tag: 'held', tone: 'amber' }],
      foot: [['Stage', L.STAGE[st.stage].name], ['Who can', plan ? 'approvers' : 'code owners'], ['Cost', '$' + cost(run).toFixed(2)], ['Next', plan ? 'Build' : 'Merge']], go: function () { App.run('sel', run.id); }, goLabel: 'Open ' + run.id };
  }
  function items() {
    const f = App.factoryStats(), run = App.cur(), st = run && App.state(run), me = D.roles.find(function (r) { return r.id === S.role; });
    const total = DB.runs.reduce(function (a, r) { return a + cost(r); }, 0);
    const actItem = function (cmd, label, need, doName, what) {
      const ok = can(need);
      return { tab: 'act', cmd: cmd, ico: 'spark', title: label, num: ok ? 'Yes' : 'No', cap: ok ? 'your role may do this' : L.whyNot(S.role, need), rows: [{ k: 'Run', v: run ? run.id + ' · ' + run.title : 'no run', tag: '' }, { k: 'Does', v: what, tag: '', tone: 'ice' }, { k: 'Record', v: 'Posted on the ticket and added to the trail', tag: 'always', tone: 'ice' }, { k: 'You', v: L.ROLE_NAME[S.role], tag: ok ? 'allowed' : 'blocked', tone: ok ? 'ice' : 'ember' }],
        foot: [['Needs', L.ROLE_NAME[L.ROLES[L.NEED[need]]]], ['You', L.ROLE_NAME[S.role]], ['Undo', doName === 'stop' ? 'no' : 'yes'], ['Where', 'ticket']], go: run ? function () { App.run(doName); } : null, goLabel: label };
    };
    const w = why();
    const list = [
      { tab: 'try', cmd: w.cmd, ico: 'spark', right: '', res: w },
      { tab: 'try', cmd: 'factory status', ico: 'ring', right: f.live + ' live', res: { title: 'Factory status', num: String(f.live), cap: 'runs live · ' + f.agents + ' agents working · ' + f.wait + ' waiting on a person', rows: runRows(), foot: [['Agents', String(f.agents)], ['Waiting', String(f.wait)], ['Next finish', isFinite(f.next) ? L.mins(f.next) + ' min' : 'none'], ['Feed', S.feed === 'ok' ? 'live' : 'lost']], go: function () { App.go('live'); }, goLabel: 'Open Live' } },
      { tab: 'try', cmd: 'cost so far', ico: 'clock', right: '$' + total.toFixed(2), res: { title: 'Cost so far today', num: '$' + total.toFixed(2), cap: 'across ' + DB.runs.length + ' runs · 63% of the monthly cap is used', rows: DB.runs.map(function (r) { return { k: r.id, v: r.title, tag: '$' + cost(r).toFixed(2), tone: 'ice' }; }), foot: [['Cap', '$400 a month'], ['Used', '63%'], ['Per run', '$' + (total / Math.max(1, DB.runs.length)).toFixed(2)], ['Models', '2']] } },
      { tab: 'look', cmd: 'time left', ico: 'clock', right: st ? L.mins(st.remaining) + ' min' : '', res: { title: run ? 'Time left on ' + run.id : 'No run selected', num: st ? L.mins(st.remaining) : '0', cap: 'min of work left · waiting on a person is not counted', rows: (st ? L.STAGES.slice(L.STAGE[st.stage].i) : []).slice(0, 6).map(function (s, i) { return { k: i ? 'Next' : 'Now', v: s.name, tag: s.kind === 'gate' ? 'a person' : s.id === 'watch' ? '7 days' : '~' + L.mins(s.typ) + ' min', tone: i ? '' : 'ice' }; }), foot: [['Done about', st ? L.clock(Date.now() + st.remaining * 1000) : 'none'], ['Stage', st ? L.STAGE[st.stage].name : 'none'], ['Try', st ? String(st.attempt) : '0'], ['Gates left', st ? String(L.STAGES.slice(L.STAGE[st.stage].i).filter(function (s) { return s.kind === 'gate'; }).length) : '0']] } },
      { tab: 'look', cmd: 'who am i', ico: 'person', right: L.ROLE_NAME[S.role], res: { title: 'Who the factory thinks you are', num: L.ROLE_NAME[S.role], cap: 'from the group ' + me.group, rows: [{ k: 'Identity', v: D.me.name + ' · ' + D.me.email, tag: 'Google', tone: 'ice' }, { k: 'Groups', v: App.myGroups().join(', '), tag: '', tone: 'ice' }, { k: 'May', v: me.may[me.may.length - 1], tag: '', tone: 'ice' }, { k: 'May not', v: me.not[0] || 'Nothing is off limits', tag: '', tone: me.not.length ? 'ember' : 'ice' }], foot: [['Session', '7 h 42 min'], ['Sign-in', 'Google'], ['Password', 'never seen'], ['Role', L.ROLE_NAME[S.role]]], go: function () { App.go('access'); }, goLabel: 'Open Access' } },
      { tab: 'look', cmd: 'systems', ico: 'plug', right: DB.conns.filter(function (c) { return c.status !== 'off'; }).length + ' of ' + DB.conns.length, res: { title: 'Connected systems', num: String(DB.conns.filter(function (c) { return c.status !== 'off'; }).length), cap: 'of ' + DB.conns.length + ' systems are connected', rows: DB.conns.map(function (c) { return { k: c.name, v: c.product, tag: c.status === 'ok' ? 'connected' : c.status === 'warn' ? 'attention' : 'off', tone: c.status === 'ok' ? 'ice' : c.status === 'warn' ? 'amber' : c.core ? 'ember' : '' }; }).slice(0, 7), foot: [['Needed', String(DB.conns.filter(function (c) { return c.core; }).length)], ['Optional', String(DB.conns.filter(function (c) { return !c.core; }).length)], ['Tokens', 'never shown'], ['Passwords', 'never seen']], go: function () { App.go('connectors'); }, goLabel: 'Open Connectors' } },
      { tab: 'find', cmd: w.cmd, ico: 'search', right: '', res: w },
      { tab: 'find', cmd: 'who can approve', ico: 'group', right: '', res: { title: 'Who can approve what', num: String(D.roles[2].members.length), cap: 'people can approve a plan today', rows: [{ k: 'Plans', v: D.roles[2].members.join(', '), tag: 'approvers', tone: 'ice' }, { k: 'Merges', v: D.roles[3].members.slice(0, 3).join(', '), tag: 'code owners', tone: 'ice' }, { k: 'Access', v: 'For one run: approvers. For good: ' + D.roles[4].members.join(', '), tag: '', tone: 'amber' }, { k: 'Nobody', v: 'No agent approves anything', tag: 'blocked', tone: 'ember' }], foot: [['Plan gate', 'here'], ['Merge gate', 'GitHub'], ['Source', 'Workspace groups'], ['Read at', 'sign-in']], go: function () { App.go('access'); }, goLabel: 'Open Access' } },
      { tab: 'find', cmd: 'what changed', ico: 'code', right: '', res: { title: run ? 'What ' + run.id + ' changed' : 'No run selected', num: run ? '3' : '0', cap: 'files on ' + (run ? run.vars.branch : 'no branch'), rows: run ? [{ k: 'Edited', v: run.vars.file, tag: run.vars.fn, tone: 'ice' }, { k: 'Edited', v: run.vars.file2, tag: run.vars.helper, tone: 'ice' }, { k: 'Test', v: run.vars.testfile, tag: 'new test', tone: 'ice' }, { k: 'Never', v: 'No test that already existed', tag: 'locked', tone: 'amber' }] : [], foot: [['Branch', run ? run.vars.branch.replace('factory/', '') : 'none'], ['Lines', '48'], ['Repo', run ? run.repo : 'none'], ['PR', run ? '#' + run.pr : 'none']] } },
      actItem(st && st.status === 'paused' ? 'resume this run' : 'pause this run', st && st.status === 'paused' ? 'Resume this run' : 'Pause this run', 'pause', st && st.status === 'paused' ? 'resume' : 'pause', 'Agents stop after their current step and keep their work'),
      actItem('take over', 'Take over the sandbox', 'takeover', 'takeover', 'Agents pause and you work in the same sandbox'),
      actItem('approve the plan', 'Approve the plan', 'approvePlan', 'approve', 'Build starts with 3 agents'),
      actItem('stop this run', 'Stop this run', 'stopRun', 'stop', 'The run ends and its branch is kept'),
    ];
    list.forEach(function (it) { if (!it.res) it.res = it; });
    return list;
  }
  function visible() {
    const all = items(), qy = S.draft.trim().toLowerCase();
    if (qy) return all.filter(function (it, i) { return it.cmd.indexOf(qy) >= 0 && all.findIndex(function (o) { return o.cmd === it.cmd; }) === i; });
    return all.filter(function (it) { return it.tab === 'try' || it.tab === S.tab; });
  }
  App.paintPalette = function () {
    const el = App.$('palette'); el.classList.toggle('open', S.palette);
    if (!S.palette) return;
    const vis = visible(), qy = S.draft.trim(); S.hi = Math.max(0, Math.min(S.hi, vis.length - 1));
    const it = vis[S.hi], r = it && it.res;
    const row = function (x, i) { return '<button type="button" class="pi ' + (x.tab === 'try' ? '' : 'cmd ') + (i === S.hi ? 'hi' : '') + '" data-do="pitem:' + i + '">' + ic(x.ico, 13) + '<span>' + esc(x.cmd) + '</span><small>' + esc(x.right || '') + '</small></button>'; };
    let left = '';
    if (qy) left = '<div class="lab"><span>Matches</span><span>' + vis.length + '</span></div>' + (vis.length ? vis.map(row).join('') : '<p class="txt" style="padding:6px">No command matches. Press Enter to close this and keep your text in the bar, then Enter again to send it as a note.</p>');
    else {
      const nTry = vis.filter(function (x) { return x.tab === 'try'; }).length;
      left = '<div class="lab"><span>Try</span><span>worked examples</span></div>' + vis.slice(0, nTry).map(row).join('') + '<div class="lab"><span>Commands</span><span class="tabs">' + ['look', 'find', 'act'].map(function (t) { return '<button type="button" class="' + (S.tab === t ? 'on' : '') + '" data-do="ptab:' + t + '">' + t + '</button>'; }).join('') + '</span></div>' + vis.slice(nTry).map(function (x, i) { return row(x, i + nTry); }).join('');
    }
    const right = !r ? '<p class="txt">Type to search the commands.</p>' : '<div class="lab"><span>' + ic(it.ico, 12) + '</span><span>' + (it.tab === 'act' ? 'Act · asks first if your role may' : it.tab === 'find' ? 'Find · shows it on the atlas' : 'Look · answers here') + '</span><span class="kbd" style="margin-left:auto">' + esc(it.cmd) + '</span></div><h2>' + esc(r.title) + '</h2>' +
      '<div class="big" style="margin-top:8px"><b style="font-size:30px">' + esc(r.num) + '</b><span>' + esc(r.cap) + '</span></div><ol class="tl">' + r.rows.map(function (x) { return '<li class="' + (x.tone || '') + '"><small>' + esc(x.k) + '</small><span>' + esc(x.v) + '</span><small>' + esc(x.tag || '') + '</small></li>'; }).join('') + '</ol>' +
      '<div class="foot4">' + r.foot.map(function (x) { return '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
    App.swap(el, '<div class="pl-h">' + ic('spark', 14) + '<span class="lab" style="color:var(--text)">Command</span><button type="button" class="xb" data-do="palette" aria-label="Close the command window">' + ic('x', 14) + '</button></div><div class="pl-l" data-scroll="pl">' + left + '</div><div class="pl-r">' + right + '</div>' +
      '<div class="pl-f"><span><i class="kbd">↑↓</i>choose</span><span><i class="kbd">Tab</i>complete</span><span><i class="kbd">Enter</i>' + (r && r.go ? esc(r.goLabel || 'run') : vis.length ? 'keep open' : 'close') + '</span><span><i class="kbd">Esc</i>close</span></div>');
  };
  function fire() { const it = visible()[S.hi], r = it && it.res; if (r && r.go) { S.palette = false; S.draft = ''; App.$('cin').value = ''; r.go(); } }
  App.paletteKey = function (e) {
    const n = visible().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); S.hi = (S.hi + 1) % Math.max(1, n); return true; }
    if (e.key === 'ArrowUp') { e.preventDefault(); S.hi = (S.hi - 1 + n) % Math.max(1, n); return true; }
    if (e.key === 'Tab') { e.preventDefault(); const it = visible()[S.hi]; if (it) { App.$('cin').value = it.cmd; S.draft = it.cmd; S.hi = 0; } return true; }
    if (e.key === 'Enter') { e.preventDefault(); if (!n) { S.palette = false; S.draft = ''; } else fire(); return true; }
    return false;
  };
  App.DO.pitem = function (i) { if (+i === S.hi) fire(); else S.hi = +i; };
  App.DO.ptab = function (t) { S.tab = t; S.hi = 0; };

  App.start();
})();
