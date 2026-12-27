/* Connectors, Access and Sign-in. Each one fills the same atlas frame as Live: core, tiles, right column. */
(function () {
  'use strict';
  const App = window.App, S = App.S, DB = App.DB, L = App.L, D = App.D, A = App.A, esc = App.esc, ic = App.ic, btn = App.btn, can = App.can, toast = App.toast, orbP = App.orbP;
  const TONE = { ok: 'ice', warn: 'amber', off: 'dim' }, WORD = { ok: 'connected', warn: 'needs attention', off: 'not connected' };
  const legend = function (a, b, c, d) { return '<div class="legend"><span class="lab"><i class="dot ice"></i>' + a + '</span><span class="lab"><i class="dot amber"></i>' + b + '</span><span class="lab"><i class="dot ember"></i>' + c + '</span><i class="bar"></i><span class="lab">' + d + '</span></div>'; };

  /* ---------- Connectors ---------- */
  const CAPS = [['signin', 'Knows who you are and your role'], ['code', 'Reads code and pull requests'], ['code', 'Pushes branches, opens pull requests'], ['tracker', 'Reads tickets with the factory label'],
    ['tracker', 'Posts status and questions on tickets'], ['chat', 'Asks the right person in chat', 'questions go to the ticket'], ['alerts', 'Opens a ticket from a production error', 'errors are not watched'],
    ['cloud', 'Runs sandboxes and previews'], ['models', 'Plans, writes and reviews with models']];
  const conn = function (id) { return DB.conns.find(function (c) { return c.id === id; }); };
  function lit() { return S.hover || (S.panel && S.panel.kind === 'conn' ? S.panel.id : null); }
  const RH = 36;
  const Connectors = {
    hover: true,
    tiles: function () {
      return DB.conns.map(function (c) {
        const on = c.status !== 'off';
        return { id: c.id, icon: c.icon, label: c.name, num: on ? String(c.rate) : '0', unit: '/h · ' + (c.short || c.product), tone: c.status === 'ok' ? 'ice' : c.status === 'warn' ? 'amber live' : '', status: WORD[c.status], count: '',
          cls: (c.status === 'ok' ? 's-done' : c.status === 'warn' ? 's-wait' : 's-todo') + (lit() === c.id ? ' focus' : ''), bars: on ? A.seeded('c' + c.id, 22, 0.25, 0.95) : A.seeded('c', 22, 0.06, 0.06), now: on ? 21 : -1,
          aria: c.name + ', ' + c.product + ': ' + WORD[c.status] + (on ? ', ' + c.rate + ' events an hour' : '') };
      });
    },
    tint: function () { return DB.conns.some(function (c) { return c.core && c.status === 'off'; }) ? 'ember' : DB.conns.some(function (c) { return c.status === 'warn'; }) ? 'amber' : 'ice'; },
    stats: function () {
      const on = DB.conns.filter(function (c) { return c.status !== 'off'; }), warn = DB.conns.filter(function (c) { return c.status === 'warn'; });
      return { on: on.length, warn: warn, rate: on.reduce(function (a, c) { return a + c.rate; }, 0), coreOff: DB.conns.filter(function (c) { return c.core && c.status === 'off'; }) };
    },
    cap: function () { const s = this.stats(); return ['The factory', s.on + ' of ' + DB.conns.length + ' systems · ' + s.rate + ' events an hour']; },
    head: function () {
      const s = this.stats(), chat = conn('chat'), off = DB.conns.find(function (c) { return c.status === 'off'; });
      let line = s.on + ' of ' + DB.conns.length + ' connected. ';
      line += s.coreOff.length ? 'The factory cannot take tickets yet: connect ' + s.coreOff.map(function (c) { return c.name.toLowerCase(); }).join(', ') + '.' : 'Sign-in, code host and tracker are up, so the factory can take tickets.';
      if (!s.coreOff.length && chat.status === 'off') line += ' Chat is off, so questions go to the ticket.';
      if (s.warn.length) line += ' ' + s.warn[0].name + ' needs attention: ' + s.warn[0].note.charAt(0).toLowerCase() + s.warn[0].note.slice(1);
      return '<div class="hrow"><h1>Connectors</h1>' + (off ? btn('Connect ' + off.product, 'tile:' + off.id, { icon: 'plus' }) : '') + '</div>' + legend('Connected', 'Needs attention', 'Blocks the factory', 'Bars = events in the last hour') + '<p class="sub">' + esc(line) + '</p>';
    },
    chips: function () {
      const s = this.stats();
      return [{ icon: 'plug', label: 'Connected', tag: s.coreOff.length ? 'factory blocked' : '', num: s.on, unit: 'of ' + DB.conns.length, tone: 'ice2' },
        { icon: 'live', label: 'Events', tag: '', num: s.rate, unit: 'an hour', spark: [620, 700, 660, 810, 760, 900, 870, Math.max(1, s.rate)], tone: 'ice2' },
        { icon: 'bell', label: 'Needs attention', tag: s.warn.length ? 'token expires' : '', num: s.warn.length, unit: s.warn.length ? s.warn[0].name.toLowerCase() : 'nothing', tone: 'amber' }];
    },
    left: function () {
      const on = DB.conns.filter(function (c) { return c.status !== 'off'; });
      if (!on.length) return '<div class="lab"><span>Latest events</span></div><p class="txt" style="padding:0 8px">Nothing yet. Events show up here once a system is connected.</p>';
      const base = Math.floor(S.t / 6) + 1000;
      let h = '<div class="lab"><span>Latest events</span><span>' + (S.feed === 'ok' ? 'live' : 'stopped') + '</span></div>';
      for (let k = 0; k < 5; k++) {
        const hh = L.hash('ev' + (base - k)), c = on[hh % on.length], ev = c.events[(hh >>> 8) % c.events.length];
        h += '<div class="lrow"><i class="dot ' + TONE[c.status] + '"></i><span class="tt"><b>' + esc(ev) + '</b><small>' + esc(c.name) + ' · ' + (k ? k * 6 + ' s ago' : 'now') + '</small></span><span class="rt"></span></div>';
      }
      return h;
    },
    right: function (g) {
      const relMid = g.mid - g.top, top = Math.round(relMid - CAPS.length * RH / 2 + 6), hi = lit();
      this.ys = CAPS.map(function (_, k) { return g.top + top + k * RH + RH / 2; });
      let h = '<div class="rh" style="top:' + (top - 30) + 'px"><span class="lab">What the factory does with them</span><span class="lab">' + CAPS.length + ' jobs</span></div>';
      CAPS.forEach(function (cp, k) {
        const c = conn(cp[0]), st = c.status;
        h += '<button type="button" class="rrow ' + (st === 'off' ? 'off' : '') + '" data-do="tile:' + c.id + '" data-hover="' + c.id + '" style="top:' + (top + k * RH + 3) + 'px"><i class="dot ' + (st === 'off' ? (c.core ? 'ember' : '') : TONE[st]) + '"></i><span class="nm">' + esc(cp[1]) + '</span><span class="st">' +
          esc(st === 'ok' ? 'working' : st === 'warn' ? 'at risk' : 'off' + (cp[2] && (hi === c.id || !hi) ? ' · ' + cp[2] : '')) + '</span></button>';
      });
      return { sig: h, html: h };
    },
    strands: function (g) {
      const B = [], ys = this.ys || [], hi = lit(), only = S.cfilter === 'needs';
      DB.conns.forEach(function (c, i) {
        const y = g.ty(i), st = c.status, dimmed = (hi && hi !== c.id) || (only && st === 'ok'), k = dimmed ? 0.3 : 1, hot = hi === c.id;
        B.push({ a: orbP(g, g.tx, y), b: { x: g.tx, y: y, h: g.th * 0.16 }, n: st === 'off' ? 3 : hot ? 9 : 6, key: 'C' + c.id, col: st === 'off' ? (c.core ? 'ember' : 'dim') : TONE[st], op: (st === 'off' ? 0.22 : 0.62) * k + (hot ? 0.2 : 0), w: 0.8,
          glow: st !== 'off' && !dimmed, flow: st === 'off' || dimmed ? 0 : hot ? 4 : 2, dur: 3.4, rev: true });
        CAPS.forEach(function (cp, j) {
          if (cp[0] !== c.id) return;
          B.push({ a: { x: g.tx + g.tw, y: y, h: g.th * 0.16 }, b: { x: g.rx - 5, y: ys[j], h: 1.5 }, n: hot ? 4 : 3, key: 'CR' + c.id + j, col: st === 'off' ? (c.core ? 'ember' : 'dim') : TONE[st], op: (st === 'off' ? 0.25 : 0.7) * k + (hot ? 0.2 : 0), w: 0.8, glow: st !== 'off' && !dimmed, flow: st === 'off' || dimmed ? 0 : 1, dur: 2.8 + j * 0.2 });
        });
      });
      if (S.pulseConn) B.push({ a: orbP(g, g.tx, g.ty(S.pulseConn.i)), b: { x: g.tx, y: g.ty(S.pulseConn.i), h: 2 }, n: 5, key: 'P' + S.pulseConn.i, col: 'ice', op: 1, w: 1.1, glow: true, flow: 5, dur: 0.9, rev: true });
      return { bundles: B, arcs: [] };
    },
    cmd: function () { return { icon: 'search', cl: CAPS.length + ' jobs · ' + DB.conns.length + ' systems', ph: 'Ask about a system, or press ' + (App.MAC ? 'Cmd' : 'Ctrl') + ' K', small: 'Showing', big: S.cfilter === 'needs' ? 'Needs attention' : 'All systems', quick: [] }; },
    ctx: function () { S.cfilter = S.cfilter === 'needs' ? 'all' : 'needs'; },
    tile: function (id) { S.panel = { kind: 'conn', id: id }; },
  };
  App.routes.connectors = Connectors;

  /* connect flow: no password or token is ever typed here; the provider's own window does that */
  function after(ms, fn) { setTimeout(function () { fn(); App.paint(); }, ms); }
  function ping(c) { S.pulseConn = { i: DB.conns.indexOf(c) }; App.pulse(); setTimeout(function () { S.pulseConn = null; App.paint(); }, 1500); }
  Object.assign(App.GATED, { cgo: 'connect', csign: 'connect', callow: 'connect', csend: 'connect', crenew: 'connect', cdis: 'connect', cdisno: 'connect', cdisyes: 'connect', ctest: 'test' });
  Object.assign(App.DO, {
    cgo: function (id) { conn(id).flow = { step: 1 }; },
    csign: function (id) { const c = conn(id), f = c.flow = { step: 1, busy: true }; after(1300, function () { if (c.flow === f) c.flow = { step: 2 }; }); },
    callow: function (id) { conn(id).flow = { step: 3 }; },
    csend: function (id) {
      const c = conn(id), f = c.flow = { step: 3, busy: true }; ping(c);
      /* a cancel, a disconnect or a role change while the test event is out means: do not connect */
      after(1200, function () { if (c.flow !== f) return; if (!can('connect')) { c.flow = null; return; } c.status = 'ok'; c.rate = c.rate || 42; c.note = null; c.flow = { done: 380 + L.hash(c.id) % 200 }; App.trail(D.me.name, 'connected ' + c.product, c.name, 'a', 'admin'); toast(c.product + ' is connected. The test event came back in ' + c.flow.done + ' ms.', '', 'plug'); });
    },
    ctest: function (id) {
      const c = conn(id); if (c.status === 'off') { toast(c.name + ' is not connected, so there is nothing to test.', 'amber', 'plug'); return; }
      c.test = { busy: true }; ping(c);
      after(1100, function () { c.test = { ms: 240 + L.hash(c.id + S.t.toFixed(0)) % 260 }; toast('Round trip to ' + c.product + ' took ' + c.test.ms + ' ms.', '', 'pulse'); });
    },
    crenew: function (id) { const c = conn(id); c.status = 'ok'; c.note = null; App.trail(D.me.name, 'renewed the ' + c.product + ' app token', c.name, 'a', 'admin'); toast('The ' + c.product + ' app token is renewed for 90 days.', '', 'key'); },
    cdis: function (id) { conn(id).ask = true; }, cdisno: function (id) { conn(id).ask = false; },
    cdisyes: function (id) { const c = conn(id); c.status = 'off'; c.rate = 0; c.ask = false; c.flow = null; c.test = null; App.trail(D.me.name, 'disconnected ' + c.product, c.name, 'h', 'admin'); toast(c.product + ' is disconnected.' + (c.core ? ' The factory cannot take tickets without it.' : ''), c.core ? 'ember' : 'amber', 'plug'); },
  });
  App.CAPS = CAPS; App.conn = conn;

  /* ---------- Access ---------- */
  const GW = { a: 'allowed', h: 'asks a person each time', b: 'blocked' }, GT = { a: 'ice', h: 'amber', b: 'ember' };
  function whoList() { return S.filter === 'people' ? D.roles : D.identities; }
  function litWho() { return S.hover || (S.panel && S.panel.kind === 'who' ? S.panel.id : null); }
  const Access = {
    hover: true,
    tiles: function () {
      const hi = litWho();
      return whoList().map(function (w) {
        const g = D.grants[w.id] || {}, vals = Object.keys(g).map(function (k) { return g[k]; }), a = vals.filter(function (v) { return v === 'a'; }).length, h = vals.filter(function (v) { return v === 'h'; }).length;
        const person = !!w.members, me = person && w.id === S.role;
        return { id: w.id, icon: person ? 'group' : w.kind === 'app' ? 'key' : 'bot', label: w.name, num: String(person ? w.members.length : w.n), unit: (person ? 'people' : w.kind === 'app' ? 'app' : w.n === 1 ? 'agent' : 'agents') + (h ? ' · ' + h + (h === 1 ? ' asks' : ' ask') : ''),
          tone: h ? 'amber' : 'ice', count: String(a), status: 'allowed' + (me ? ' · you' : ''), cls: 's-done' + (hi === w.id || (me && !hi) ? ' focus' : ''), bars: A.seeded('a' + w.id, 22, 0.15, 0.9), now: 21,
          aria: w.name + ': ' + a + ' things allowed' + (h ? ', ' + h + ' ask a person each time' : '') + (me ? '. This is your role.' : '') };
      });
    },
    tint: function () { return DB.reqs.length ? 'amber' : 'ice'; },
    cap: function () { return ['Access gate', D.roles.length + ' roles · ' + D.identities.length + ' agent identities · ' + DB.reqs.length + ' open']; },
    head: function () {
      return '<div class="hrow"><h1>Access</h1>' + btn('Trail', 'trail', { icon: 'clock' }) + '</div>' + legend('Allowed', 'Asks a person each time', 'Blocked', 'Lines = what each one may reach') +
        '<p class="sub">People get a role from their Google Workspace group. Agents get a token made for one run. It ends with the run and is never shown.</p>';
    },
    chips: function () {
      const people = D.roles.reduce(function (a, r) { return a + r.members.length; }, 0), agents = D.identities.reduce(function (a, r) { return a + r.n; }, 0);
      return [{ icon: 'group', label: 'People', tag: '', num: people, unit: 'in ' + D.roles.length + ' roles', tone: 'ice2' },
        { icon: 'bot', label: 'Agents and apps', tag: '', num: agents, unit: 'in ' + D.identities.length + ' identities', spark: [3, 5, 4, 8, 6, 9, 8, 11], tone: 'ice2' },
        { icon: 'shield', label: 'Open requests', tag: DB.reqs.length ? 'needs a decision' : '', num: DB.reqs.length, unit: DB.reqs.length ? 'from agents' : 'nothing waiting', tone: 'amber' }];
    },
    left: function () {
      let h = '<div class="lab"><span>Access requests</span><span>' + DB.reqs.length + ' open</span></div>';
      if (!DB.reqs.length) return h + '<p class="txt" style="padding:0 8px">No agent is asking for anything.</p>';
      const rank = L.ROLES.indexOf(S.role);
      DB.reqs.forEach(function (r) {
        const mine = rank >= L.ROLES.indexOf(r.decider), res = D.resources.find(function (x) { return x.id === r.res; });
        h += '<button type="button" class="lrow ' + (S.panel && S.panel.kind === 'req' && S.panel.id === r.id ? 'on' : '') + '" data-do="req:' + r.id + '" aria-label="' + esc(r.agent + ' asks for ' + res.name + ', run ' + r.run) + '"><i class="dot amber live"></i><span class="tt"><b>' + esc(r.agent + ' asks for ' + res.name.toLowerCase()) + '</b><small>' + esc(r.run + ' · ' + L.ROLE_NAME[r.decider] + ' decides') + '</small></span><span class="rt">' + (mine ? 'decide' : ic('lock', 11)) + '</span></button>';
      });
      return h;
    },
    right: function (g) {
      const relMid = g.mid - g.top, RS = D.resources, top = Math.round(relMid - RS.length * RH / 2 + 6), hi = litWho(), list = whoList();
      this.ys = RS.map(function (_, k) { return g.top + top + k * RH + RH / 2; });
      let h = '<div class="rh" style="top:' + (top - 30) + 'px"><span class="lab">What they may reach</span><span class="lab">' + (hi ? esc((list.find(function (w) { return w.id === hi; }) || {}).name || '') : (S.filter === 'people' ? 'all roles' : 'all agents and apps')) + '</span></div>';
      RS.forEach(function (r, k) {
        let tone = '', st;
        if (hi) { const v = (D.grants[hi] || {})[r.id]; tone = v ? GT[v] : ''; st = v ? GW[v] : 'no access'; }
        else {
          const c = { a: 0, h: 0, b: 0 }; list.forEach(function (w) { const v = (D.grants[w.id] || {})[r.id]; if (v) c[v]++; });
          tone = c.a ? 'ice' : c.h ? 'amber' : c.b ? 'ember' : ''; st = [c.a ? c.a + ' allowed' : '', c.h ? c.h + ' ask' : '', c.b ? c.b + ' blocked' : ''].filter(Boolean).join(' · ') || 'nobody here';
        }
        h += '<div class="rrow ' + (tone ? '' : 'off') + '" style="top:' + (top + k * RH + 3) + 'px"><i class="dot ' + tone + '"></i><span class="nm">' + esc(r.name) + '</span><span class="st">' + esc(st) + '</span></div>';
      });
      return { sig: h, html: h };
    },
    strands: function (g) {
      const B = [], ys = this.ys || [], hi = litWho();
      whoList().forEach(function (w, i) {
        const y = g.ty(i), hot = hi === w.id, k = hi && !hot ? 0.25 : 1, me = w.id === S.role, gr = D.grants[w.id] || {};
        B.push({ a: orbP(g, g.tx, y), b: { x: g.tx, y: y, h: g.th * 0.16 }, n: hot ? 8 : 4, key: 'A' + w.id, col: 'ice', op: (hot ? 0.9 : 0.5) * k, w: 0.8, glow: hot || (me && !hi), flow: hot ? 3 : me && !hi ? 2 : 0, dur: 3 });
        D.resources.forEach(function (r, j) {
          const v = gr[r.id]; if (!v) return;
          B.push({ a: { x: g.tx + g.tw, y: y, h: g.th * 0.16 }, b: { x: g.rx - 5, y: ys[j], h: 1.5 }, n: hot ? 4 : 2, key: 'AR' + w.id + r.id, col: GT[v], op: (hot ? 0.95 : 0.5) * k, w: 0.8, glow: hot, flow: hot && v !== 'b' ? 1 : 0, dur: 2.6 + j * 0.25 });
        });
      });
      return { bundles: B, arcs: [] };
    },
    cmd: function () { return { icon: 'search', cl: 'Hover a tile to see only its lines', ph: 'Ask who can do what, or press ' + (App.MAC ? 'Cmd' : 'Ctrl') + ' K', small: 'Showing', big: S.filter === 'people' ? 'People' : 'Agents and apps', quick: [] }; },
    ctx: function () { S.filter = S.filter === 'people' ? 'agents' : 'people'; S.panel = S.panel && S.panel.kind === 'who' ? null : S.panel; S.hover = null; S.redraw = true; S.enter = true; },
    tile: function (id) { S.panel = { kind: 'who', id: id }; },
  };
  App.routes.access = Access;

  function decide(id, how) {
    const r = DB.reqs.find(function (x) { return x.id === id; }); if (!r) return;
    const need = how === 'always' || r.decider === 'admin' ? 'decideAlways' : 'decideRun';
    if (!can(need)) { toast(L.whyNot(S.role, need), 'amber', 'lock'); return; }
    let note = '';
    if (how === 'deny') { const n = App.$('note'); note = n ? n.value.trim() : ''; if (!note) { toast('Write one line on why. The agent reads it and changes its plan.', 'amber', 'back'); if (n) n.focus(); return; } }
    const res = D.resources.find(function (x) { return x.id === r.res; }), run = DB.runs.find(function (x) { return x.id === r.run; }), what = r.asks.replace(/`/g, '');
    DB.reqs.splice(DB.reqs.indexOf(r), 1); S.note = null; S.panel = null;
    App.trail(D.me.name, (how === 'deny' ? 'denied: ' : how === 'always' ? 'allowed for good: ' : 'allowed for this run: ') + what, res.name, how === 'deny' ? 'b' : 'a', how === 'deny' ? note : L.ROLE_NAME[S.role].toLowerCase());
    if (run) { const st = App.state(run); run.extra.push({ t: L.localTime(run, S.t) + 1, seg: st.i, stage: st.stage, agent: L.STAGE[st.stage].agents[0] || 'Factory', kind: how === 'deny' ? 'fail' : 'pass', x: 1, text: how === 'deny' ? 'Access denied by ' + D.me.name + ': ' + note : 'Access allowed by ' + D.me.name + (how === 'always' ? ', for good: ' : ', for this run only: ') + what }); }
    toast(how === 'deny' ? 'Denied. ' + r.agent + ' gets your note and plans around it.' : how === 'always' ? 'Allowed for good. This is now a rule, and it is in the trail.' : 'Allowed for ' + r.run + ' only. It ends when the run ends.', how === 'deny' ? 'ember' : '', 'shield');
  }
  Object.assign(App.DO, {
    req: function (id) { S.panel = { kind: 'req', id: id }; S.note = null; if (S.route !== 'access') App.go('access'); S.panel = { kind: 'req', id: id }; },
    trail: function () { S.panel = { kind: 'trail' }; },
    rallow: function (id) { decide(id, 'run'); }, ralways: function (id) { decide(id, 'always'); },
    rdeny: function () { S.note = 'deny'; setTimeout(function () { const n = App.$('note'); if (n) n.focus(); }, 30); }, rdenyyes: function (id) { decide(id, 'deny'); },
  });

  /* ---------- Sign-in ---------- */
  const SI = { identity: 'Identity', domain: 'Domain', groups: 'Groups', role: 'Role' };
  function siState() {
    if (!S.si) S.si = S.auth === 'domain' ? { step: 2, fail: 'domain' } : S.auth === 'denied' ? { step: 3, fail: 'denied' } : { step: 0 };
    return S.si;
  }
  function siRows(si) {
    const bad = S.auth === 'domain', me = D.roles.find(function (r) { return r.id === S.role; });
    const rows = [['identity', 'Google says you are ' + (bad ? 'nandini@other.example' : D.me.name)], ['domain', bad ? 'other.example is not allowed here' : 'acme.example is allowed here'],
      ['groups', S.auth === 'denied' ? 'You are in no factory group' : App.myGroups().join(', ')], ['role', me.name + ': ' + me.may[me.may.length - 1].charAt(0).toLowerCase() + me.may[me.may.length - 1].slice(1)]];
    return rows.slice(0, si.step).map(function (r, i) {
      const failed = si.fail && i === si.step - 1;
      return '<li class="' + (failed ? 'ember' : 'ice') + '"><small>' + SI[r[0]] + '</small><span>' + esc(r[1]) + '</span></li>';
    }).join('');
  }
  const SignIn = {
    geo: function (g) { g.top = 0; g.bot = g.H; g.rx = 0; g.rw = g.W - 28; g.mid = Math.round(g.H / 2); g.orb = { x: Math.round(Math.max(150, g.W * 0.2)), y: g.mid, r: Math.round(Math.max(60, Math.min(96, g.W * 0.066))) }; g.cx = Math.round(g.W * 0.385); g.cw = Math.min(390, g.W - 40); g.lx = Math.round(g.W * 0.75); return g; },
    tiles: function () { return []; },
    tint: function () { const si = siState(); return si.fail ? 'ember' : si.ok ? 'ice' : S.auth === 'expired' ? 'amber' : 'ice'; },
    cap: function () { const si = siState(); return ['Access gate', si.busy ? 'checking who you are' : si.fail ? 'not let in' : si.ok ? 'let in as ' + L.ROLE_NAME[S.role].toLowerCase() : 'nobody signed in']; },
    right: function (g) {
      const si = siState();
      let h = '<div class="glass sicard" style="left:' + g.cx + 'px;top:' + g.mid + 'px;width:' + g.cw + 'px"><div class="lab">Factory console · acme</div><h1>' + (S.auth === 'expired' ? 'Sign in again' : 'Sign in to the factory') + '</h1>' +
        '<p class="txt">Your Google Workspace account decides what you may do here. Google does the sign-in, so the factory never sees a password.</p>';
      if (si.fail === 'domain') h += '<p class="msg ember">' + ic('lock', 14) + '<span>This factory only lets in accounts from acme.example. Sign in with your work account.</span></p>';
      else if (si.fail === 'denied') h += '<p class="msg ember">' + ic('lock', 14) + '<span>Google knows you, but you are in no factory group. Ask an admin to add you to factory-viewers.</span></p>';
      else if (S.auth === 'expired' && !si.step) h += '<p class="msg">' + ic('clock', 14) + '<span>Your session ended after 8 hours. Your runs kept going while you were away.</span></p>';
      else if (si.msg && !si.step) h += '<p class="msg">' + ic('out', 14) + '<span>' + esc(si.msg) + '</span></p>';
      if (si.step) h += '<ol class="tl">' + siRows(si) + '</ol>';
      h += '<button type="button" class="btn pri big" data-do="signin"' + (si.busy || si.ok ? ' aria-disabled="true"' : '') + '>' + (si.busy ? '<i class="spin"></i>Waiting for Google' : si.ok ? 'Opening the factory' : si.fail ? 'Try another Google account' : ic('key', 15) + 'Continue with Google') + '</button>' +
        '<div class="ft"><span class="lab">acme.example accounts only</span><span class="lab">A session lasts 8 hours</span></div></div>';
      if (!g.compact) {
        const top = g.mid - D.roles.length * RH / 2;
        this.ys = D.roles.map(function (_, k) { return top + k * RH + RH / 2; });
        h += '<div class="rh" style="left:' + (g.lx + 14) + 'px;top:' + (top - 28) + 'px"><span class="lab">What your group lets you do</span></div>';
        D.roles.forEach(function (r, k) {
          const on = si.ok && r.id === S.role;
          h += '<div class="rrow ' + (on ? '' : 'off') + '" style="left:' + g.lx + 'px;top:' + (top + k * RH + 3) + 'px"><i class="dot ' + (on ? 'ice live' : '') + '"></i><span class="nm">' + esc(r.name) + '</span><span class="st">' + esc(on ? 'you' : r.group) + '</span></div>';
        });
      }
      return { sig: h, html: h };
    },
    strands: function (g) {
      const si = siState(), B = [], col = si.fail ? 'ember' : S.auth === 'expired' && !si.step ? 'amber' : 'ice', live = si.busy || si.ok;
      B.push({ a: orbP(g, g.cx, g.mid), b: { x: g.cx, y: g.mid, h: 46 }, n: live ? 14 : 11, key: 'S0', col: col, op: live ? 0.9 : 0.7, w: 0.8, glow: true, flow: si.busy ? 6 : si.ok ? 3 : 1, dur: si.busy ? 1.4 : 4, rev: si.busy });
      (this.ys || []).forEach(function (y, k) {
        const on = si.ok && D.roles[k].id === S.role;
        B.push({ a: { x: g.cx + g.cw, y: g.mid, h: 40 }, b: { x: g.lx - 5, y: y, h: 1.5 }, n: on ? 6 : 3, key: 'S' + k, col: on ? 'ice' : 'dim', op: on ? 0.95 : 0.42, w: 0.8, glow: on, flow: on ? 3 : 0, dur: 1.8 });
      });
      return { bundles: B, arcs: [] };
    },
    cmd: function () { return { icon: 'key', cl: '', ph: '', small: '', big: '', quick: [] }; },
  };
  App.routes['sign-in'] = SignIn;
  App.siState = siState; App.siRows = siRows; App.TONE = TONE; App.WORD = WORD; App.legend = legend;
  App.DO.signin = function () {
    const si = siState();
    if (si.busy || si.ok) return;
    if (si.fail) { S.auth = 'out'; S.si = { step: 0, msg: 'Pick your acme.example account in the Google window.' }; return; }
    const stopAt = S.auth === 'domain' ? 2 : S.auth === 'denied' ? 3 : 4;
    S.si = { step: 0, busy: true }; App.pulse();
    (function next() {
      setTimeout(function () {
        S.si.step++;
        if (S.si.step < stopAt) { App.paint(); next(); return; }
        if (stopAt < 4) { S.si = { step: stopAt, fail: S.auth }; App.paint(); return; }
        S.si = { step: 4, ok: true }; App.pulse(); App.paint();
        setTimeout(function () { S.auth = 'in'; App.store.set('fc-auth', 'in'); S.si = null; App.go(S.want || 'live'); toast('Signed in as ' + D.me.name + ', ' + L.ROLE_NAME[S.role].toLowerCase() + '.', '', 'key'); App.paint(); }, 1000);
      }, 620);
    })();
  };
})();
