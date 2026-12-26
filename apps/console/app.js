/* Factory console: state, the shared atlas frame, the simulation clock and the Live screen.
   Other screens register themselves on window.App in screens.js and panels.js. */
(function () {
  'use strict';
  const L = Logic, D = DATA, A = Atlas, esc = L.esc, ic = A.ic;
  const $ = function (id) { return document.getElementById(id); };
  const q = new URLSearchParams(location.search);
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');
  const clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  const store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode: keep it in memory only */ } } };

  const S = { t: 0, speed: [1, 4, 12].indexOf(+q.get('speed')) >= 0 ? +q.get('speed') : 4, freeze: q.get('freeze') === '1',
    scene: q.get('scene') || 'live', route: 'live', want: 'live', sel: 'FAC-284', focus: null, panel: null, palette: false, menu: false,
    role: 'approver', auth: 'out', filter: 'people', target: 0, feed: 'ok', note: null, confirm: null, tab: 'look', hi: 0, draft: '', redraw: true, enter: true, hover: null };
  const DB = { runs: clone(D.runs), conns: clone(D.connectors), reqs: clone(D.requests),
    trail: D.trail.map(function (r) { return { who: r[0], did: r[1], res: r[2], v: r[3], why: r[4], at: r[5] }; }) };
  DB.runs.forEach(function (r) { r.extra = []; });

  (function init() {
    const sc = S.scene, by = function (id) { return DB.runs.find(function (r) { return r.id === id; }); };
    if (sc === 'gate') S.sel = 'FAC-279';
    if (sc === 'sentback') { S.sel = 'FAC-291'; S.t = 112; }
    if (sc === 'done') S.sel = 'FAC-263';
    if (sc === 'paused') by('FAC-284').pausedAt = 0;
    if (sc === 'empty' || sc === 'firstrun') DB.runs = [];
    if (sc === 'firstrun') DB.conns.forEach(function (c) { c.status = 'off'; c.rate = 0; });
    if (sc === 'error') S.feed = 'lost';
    if (q.get('t') !== null && isFinite(+q.get('t'))) S.t = +q.get('t');
    const role = q.get('role') || store.get('fc-role');
    if (L.ROLES.indexOf(role) >= 0) S.role = role; else if (role) S.role = 'viewer';
    const auth = q.get('auth') || store.get('fc-auth');
    S.auth = ['in', 'out', 'expired', 'denied', 'domain'].indexOf(auth) >= 0 ? auth : 'out';
  })();

  /* ---- small helpers ---- */
  const sameDo = function (el, d) { return Array.prototype.filter.call(el.querySelectorAll('[data-do]'), function (n) { return n.dataset.do === d; }); };
  /* Replace el's content, keeping what a person would lose: typed notes, the caret, scroll and keyboard focus. */
  function put(el, html) {
    const keep = {}, sc = {}, a = document.activeElement, inside = a && a !== el && el.contains(a);
    let fk = null;
    if (inside) fk = a.id ? { id: a.id } : a.dataset && a.dataset.do ? { d: a.dataset.do, i: sameDo(el, a.dataset.do).indexOf(a) } : null;
    const caret = inside && a.tagName === 'TEXTAREA' ? [a.selectionStart, a.selectionEnd] : null;
    el.querySelectorAll('[data-keep]').forEach(function (n) { keep[n.dataset.keep] = n.value; });
    el.querySelectorAll('[data-scroll]').forEach(function (n) { sc[n.dataset.scroll] = n.scrollTop; });
    el.innerHTML = html; el._h = html;
    el.querySelectorAll('[data-keep]').forEach(function (n) { if (keep[n.dataset.keep] != null) n.value = keep[n.dataset.keep]; });
    el.querySelectorAll('[data-scroll]').forEach(function (n) { if (sc[n.dataset.scroll]) n.scrollTop = sc[n.dataset.scroll]; });
    if (fk) {
      const list = fk.id ? null : sameDo(el, fk.d), to = fk.id ? $(fk.id) : list[fk.i] || list[0];
      if (to && el.contains(to)) { to.focus({ preventScroll: true }); if (caret && to.tagName === 'TEXTAREA') to.setSelectionRange(caret[0], caret[1]); }
    }
  }
  function swap(el, html) { if (el._h === html) return false; put(el, html); return true; }
  function rich(text) { return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>'); }
  function can(a) { return L.can(S.role, a); }
  /* A button that stays clickable when the role may not use it, so the click can say why. */
  function btn(label, act, o) {
    o = o || {};
    const ok = !o.need || can(o.need);
    return '<button type="button" class="btn ' + (o.cls || '') + '" data-do="' + act + '"' + (ok ? '' : ' aria-disabled="true" title="' + esc(L.whyNot(S.role, o.need)) + '"') + '>' +
      (o.icon ? ic(o.icon, 13) : '') + esc(label) + (ok ? '' : ic('lock', 11).replace('class="ic"', 'class="ic lk"')) + '</button>';
  }
  function toast(text, tone, icon) {
    const el = document.createElement('div');
    el.className = 'glass toast ' + (tone || '');
    el.innerHTML = ic(icon || 'spark', 14) + '<span>' + rich(text) + '</span>';
    const box = $('toasts'); box.appendChild(el);
    while (box.children.length > 1) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('bye'); setTimeout(function () { el.remove(); }, 320); }, 5200);
  }
  function cur() { return DB.runs.find(function (r) { return r.id === S.sel; }) || DB.runs[0] || null; }
  function state(run) { return L.runState(run, S.t); }
  function ago(s) { return s < 5 ? 'now' : s < 90 ? Math.round(s) + ' s ago' : Math.round(s / 60) + ' min ago'; }
  function trail(who, did, res, v, why) { DB.trail.unshift({ who: who, did: did, res: res, v: v, why: why, at: L.clock(Date.now()) }); DB.trail.length = Math.min(DB.trail.length, 12); }
  function needs() {
    const out = [], rank = L.ROLES.indexOf(S.role);
    DB.runs.forEach(function (run) {
      const st = state(run);
      if (st.status !== 'waiting') return;
      if (st.stage === 'gate-plan' && can('approvePlan')) out.push({ kind: 'gate', run: run, text: 'Approve the plan', sub: run.id + ' · ' + run.title });
      if (st.stage === 'gate-merge' && can('approveMerge')) out.push({ kind: 'gate', run: run, text: 'Review pull request #' + run.pr + ' in GitHub', sub: run.id + ' · ' + run.title });
    });
    DB.reqs.forEach(function (r) { if (rank >= L.ROLES.indexOf(r.decider)) out.push({ kind: 'req', req: r, text: r.agent + ' asks for access', sub: r.run + ' · ' + r.asks.replace(/`/g, '') }); });
    return out;
  }

  /* ---- geometry: one place decides where the core, the tiles and the right column sit ---- */
  function geo(n) {
    const W = window.innerWidth, H = Math.max(window.innerHeight, 640), compact = W < 900;
    const top = 150, bot = H - 108, mid = Math.round((top + bot) / 2);
    const tw = W >= 1360 ? 236 : W >= 1160 ? 214 : 204;
    n = Math.max(1, n);
    const pitch = Math.min(66, (bot - top) / n), th = Math.round(Math.max(38, Math.min(56, pitch - 8)));
    const colH = (n - 1) * pitch + th, ty0 = Math.round(mid - colH / 2), tx = Math.round(W * 0.365);
    const r = Math.round(Math.max(54, Math.min(84, W * 0.056)));
    const orb = { x: Math.round(Math.max(150, W * 0.17)), y: Math.round(top + (bot - top) * 0.4), r: r };
    const rx = Math.round(W * 0.655);
    return { W: W, H: H, compact: compact, top: top, bot: bot, mid: mid, tw: tw, th: th, pitch: pitch, ty0: ty0, tx: tx, orb: orb, rx: rx, rw: W - rx - 28, n: n,
      ty: function (i) { return ty0 + i * pitch + th / 2; } };
  }
  function orbP(g, x, y) {
    const a = Math.atan2(y - g.orb.y, x - g.orb.x) * 0.9;
    return { x: g.orb.x + Math.cos(a) * g.orb.r * 0.97, y: g.orb.y + Math.sin(a) * g.orb.r * 0.97, h: 3 };
  }

  /* ---- Live screen ---- */
  const ROLE_TAG = { 'Intake agent': 'reads the ticket', 'Spec writer': 'writes the checks', Planner: 'writes the plan', 'Scout A': 'read-only', 'Scout B': 'read-only',
    Builder: 'writes code', 'Helper A': 'read-only', 'Helper B': 'read-only', 'Test runner': 'runs the tests', 'Cheat check': 'looks for edited tests',
    'Can tests fail': 'plants wrong edits', 'Preview recorder': 'records the screen', 'Review judge': 'reads the diff', Factory: 'plain code' };
  const KIND = { think: 'thinks', read: 'reads', edit: 'edits', run: 'runs', pass: 'pass', fail: 'fail', note: 'note', you: 'you' };
  function lineHTML(l) { return '<span class="k">' + KIND[l.kind] + '</span>' + rich(l.text) + (l.kind === 'you' ? '<span class="tk">also on the ticket</span>' : ''); }
  function planOf(run) {
    const v = run.vars;
    return run.plan || [v.step1, v.edit1, v.edit2, 'Run `' + v.cmd + '`', 'Record the preview', 'Open the pull request'].map(function (s) { return s.charAt(0).toUpperCase() + s.slice(1); });
  }
  function planDone(run, st) {
    const bi = run.script.findIndex(function (s) { return s.stage === 'build'; });
    if (st.i < bi) return 0;
    if (st.stage === 'build') return Math.min(5, Math.floor(st.elapsed / (st.seg.dur || 1) * 6));
    return 6;
  }
  function vmLive() {
    const run = cur();
    if (!run) return null;
    const st = state(run), sv = L.stageView(run, st), lines = L.streamLines(run, S.t, D.streams);
    const fid = S.focus && L.STAGE[S.focus] ? S.focus : st.stage, fst = L.STAGE[fid], fv = sv[fst.i];
    const vm = { run: run, st: st, sv: sv, lines: lines, fid: fid, fst: fst, fv: fv, lt: L.localTime(run, S.t) };
    vm.gateNow = fst.kind === 'gate' && fv.state === 'active' && st.status === 'waiting';
    let segI = null;
    if (fv.state === 'active') segI = st.i;
    else if (fv.state === 'done') { for (let k = st.hist.length - 1; k >= 0; k--) if (st.hist[k].stage === fid) { segI = st.hist[k].i; break; } }
    vm.segI = segI;
    vm.lanes = (fst.agents.length ? fst.agents : ['Factory']).map(function (name) {
      return { name: name, lines: segI == null ? [] : lines.filter(function (l) { return l.seg === segI && (l.agent === name || l.to === name); }) };
    });
    return vm;
  }
  function liveTiles(vm) {
    return L.STAGES.map(function (s, i) {
      const v = vm ? vm.sv[i] : { state: 'todo', time: s.typ, tries: 0, failed: false }, st = vm && vm.st, gate = s.kind === 'gate';
      const t = { id: s.id, icon: s.icon, label: s.name, num: gate ? '1' : String(s.agents.length), unit: gate ? 'person' : s.agents.length === 1 ? 'agent' : s.agents.length ? 'agents' : 'agents · code',
        tone: '', count: '', status: '', cls: 's-' + v.state + (gate ? ' gate' : ''), bars: A.seeded('b' + s.id, 22, 0.06, 0.06), now: -1 };
      if (v.state === 'todo') t.status = gate ? 'a person' : s.id === 'watch' ? '7 days' : 'about ' + L.mins(s.typ) + ' min';
      if (v.state === 'done') {
        t.tone = v.failed ? 'ember' : 'ice'; t.bars = A.seeded('b' + s.id + (vm ? vm.run.id : ''), 22, 0.3, 0.95);
        t.status = v.failed ? (gate ? 'sent back' : 'failed, sent back') : gate ? 'approved' : 'done in ' + L.took(v.time);
        if (v.failed) t.cls += ' s-fail';
      }
      if (v.state === 'active') {
        const p = st.seg.dur ? st.elapsed / st.seg.dur : 0, ni = Math.min(21, Math.floor(p * 22)), base = A.seeded('b' + s.id + vm.run.id + st.i, 22, 0.3, 0.9);
        t.count = L.mmss(st.elapsed);
        if (st.status === 'working') { t.tone = 'ice live'; t.status = 'working' + (v.tries > 1 ? ', try ' + v.tries : ''); t.now = ni; t.bars = base.map(function (b, k) { return k < ni ? b : k === ni ? 1 : 0.06; }); }
        else if (st.status === 'waiting') {
          t.tone = 'amber live'; t.cls = 's-wait gate'; t.now = Math.floor(st.elapsed / 4) % 22; t.bars = base.map(function () { return 0.1; }); t.bars[t.now] = 1;
          t.count = ''; t.status = (s.id === 'gate-plan' ? can('approvePlan') : can('approveMerge')) ? 'needs you' : 'waiting';
        } else if (st.status === 'watch') { t.tone = 'ice'; t.count = ''; t.status = 'watching, day 1 of 7'; t.now = 3; t.bars = base.map(function (b, k) { return k < 3 ? b * 0.6 : k === 3 ? 1 : 0.06; }); }
        else if (st.status === 'paused') { t.tone = 'amber'; t.status = vm.run.taken ? 'you have it' : 'paused'; t.bars = base.map(function (b, k) { return k <= ni ? b : 0.06; }); }
        else { t.tone = 'ember'; t.status = 'stopped'; t.cls += ' s-fail'; t.bars = base.map(function (b, k) { return k <= ni ? b : 0.06; }); }
      }
      if (vm && vm.fid === s.id) t.cls += ' focus';
      t.aria = s.name + ': ' + t.num + ' ' + t.unit + ', ' + (t.count ? t.count + ' ' : '') + t.status;
      return t;
    });
  }
  function factoryStats() {
    let live = 0, agents = 0, wait = 0, next = Infinity;
    DB.runs.forEach(function (r) { const st = state(r); if (st.stage !== 'watch' && st.status !== 'stopped') live++; agents += st.agents; if (st.status === 'waiting') wait++; if (st.status === 'working') next = Math.min(next, st.remaining); });
    return { live: live, agents: agents, wait: wait, next: next };
  }
  function gateCard(vm, relMid) {
    const run = vm.run, st = vm.st, plan = st.stage === 'gate-plan', okRole = plan ? can('approvePlan') : can('approveMerge');
    const qa = vm.lines.filter(function (l) { return l.seg === st.i && l.x; }).slice(-3);
    let h = '<div class="glass gatecard" style="top:' + relMid + 'px"><div class="lab">' + ic('person', 13) + (plan ? 'Needs a person · plan gate' : 'Needs a code owner · merge gate') + ' · waiting ' + L.mins(st.elapsed) + ' min</div>';
    if (plan) {
      h += '<h2>The plan for ' + esc(run.id) + ' is ready</h2><p>6 steps, 3 files, about $4.10, low risk. Agents are stopped and the clock does not count until a person decides.</p><ol class="steps">' +
        planOf(run).map(function (s) { return '<li>' + rich(s) + '</li>'; }).join('') + '</ol>';
      qa.forEach(function (l) { h += '<p class="ln k-' + l.kind + '" style="white-space:normal;margin-top:4px">' + lineHTML(l) + '</p>'; });
      if (S.note === 'sendback') h += '<textarea class="note" id="note" data-keep="note" placeholder="Say what to change. The Planner reads this and writes the plan again." aria-label="Note for the Planner"></textarea><div class="acts">' + btn('Send back to the Planner', 'sendnote', { cls: 'warm', icon: 'back', need: 'approvePlan' }) + btn('Cancel', 'nonote') + '</div>';
      else h += '<div class="acts">' + btn('Approve the plan', 'approve', { cls: 'pri', icon: 'check', need: 'approvePlan' }) + btn('Send back with a note', 'sendback', { icon: 'back', need: 'approvePlan' }) + btn('Ask a question', 'ask', { icon: 'chat', need: 'steer' }) + '</div>';
    } else {
      h += '<h2>Pull request #' + run.pr + ' is ready</h2><p>All five proofs are on the pull request. The merge is approved in GitHub, not here, so GitHub stays the one record.</p><ol class="steps">' +
        ['The new test fails on the old code', 'It passes on the change', 'No test that already existed was edited', 'The tests catch planted wrong edits', 'The preview is recorded'].map(function (s) { return '<li class="done">' + s + '</li>'; }).join('') +
        '</ol><div class="acts">' + btn('Review in GitHub', 'github', { cls: 'pri', icon: 'link', need: 'approveMerge' }) + '</div>';
    }
    if (!okRole) h += '<p class="why">' + ic('lock', 12) + esc(L.whyNot(S.role, plan ? 'approvePlan' : 'approveMerge')) + '</p>';
    return h + '</div>';
  }
  const LH = 84;
  const Live = {
    tiles: function () { return liveTiles(this.vm = vmLive()); },
    tint: function () { const st = this.vm && this.vm.st; return !st ? 'dim' : st.status === 'waiting' || st.status === 'paused' ? 'amber' : st.status === 'stopped' ? 'ember' : 'ice'; },
    cap: function () {
      const vm = this.vm; if (!vm) return ['The factory', 'no runs yet'];
      const st = vm.st, s = L.STAGE[st.stage];
      const l2 = st.status === 'working' ? st.agents + (st.agents === 1 ? ' agent' : ' agents') + ' working · about ' + L.mins(st.remaining) + ' min left'
        : st.status === 'waiting' ? 'waiting on a person · the clock is stopped' : st.status === 'watch' ? 'merged · watching for 7 days' : st.status === 'paused' ? (vm.run.taken ? 'you have the sandbox' : 'paused by a person') : 'stopped by a person';
      return [vm.run.id + ' · ' + s.name + (st.attempt > 1 ? ' · try ' + st.attempt : ''), l2];
    },
    head: function () {
      const vm = this.vm, leg = '<div class="legend"><span class="lab"><i class="dot ice"></i>Working</span><span class="lab"><i class="dot amber"></i>Waiting on a person</span><span class="lab"><i class="dot ember"></i>Failed</span><i class="bar"></i><span class="lab">Bars = how far through the stage</span>';
      if (!vm) return '<div class="hrow"><h1>Live</h1></div>' + leg + '</div>';
      const run = vm.run, st = vm.st; let b = '';
      if (S.confirm === 'stop') b = '<span class="txt">Stop this run? The branch is kept.</span>' + btn('Stop the run', 'stopyes', { cls: 'hot', icon: 'stop', need: 'stopRun' }) + btn('Keep it running', 'stopno');
      else if (st.status === 'stopped') b = '<span class="pill ember">Stopped</span>';
      else if (st.stage !== 'watch') {
        b = run.taken ? btn('Hand back', 'handback', { cls: 'warm', icon: 'play', need: 'takeover' })
          : (st.status === 'paused' ? btn('Resume', 'resume', { cls: 'pri', icon: 'play', need: 'pause' }) : btn('Pause', 'pause', { icon: 'pause', need: 'pause' })) + btn('Take over', 'takeover', { icon: 'hand', need: 'takeover' });
        b += btn('Stop', 'stop', { icon: 'stop', need: 'stopRun' });
      }
      return '<div class="hrow"><span class="idtag">' + esc(run.id) + '</span><h1>' + esc(run.title) + '</h1>' + b + '</div>' + leg + '<i class="bar"></i><span class="lab">' + esc(run.type + ' · ' + run.repo + ' · asked by ' + run.who) + '</span></div>' +
        (run.taken ? '<p class="sub">You have the sandbox. Agents are paused and will read what you changed when you hand back.</p>' : '');
    },
    chips: function () {
      const f = factoryStats(), vm = this.vm, st = vm && vm.st, out = [];
      out.push({ icon: 'live', label: 'Runs live', tag: f.wait ? f.wait + ' waiting' : '', num: f.live, unit: 'of ' + DB.runs.length, spark: [2, 3, 3, 2, 4, 3, 4, f.live], tone: 'ice2' });
      out.push({ icon: 'bot', label: 'Agents working', tag: '', num: f.agents, unit: isFinite(f.next) ? 'next finish ' + L.mins(f.next) + ' min' : 'none running', spark: [5, 7, 4, 8, 6, 9, 7, f.agents], tone: 'ice2' });
      if (st) out.push(st.status === 'working' ? { icon: 'clock', label: 'This run', tag: '', num: L.mins(st.remaining), unit: 'min left · done about ' + L.clock(Date.now() + st.remaining * 1000), tone: 'ice2' }
        : { icon: 'clock', label: 'This run', tag: st.status === 'waiting' ? 'clock stopped' : '', num: st.status === 'watch' ? '7' : L.mins(st.remaining), unit: st.status === 'watch' ? 'days of watching' : 'min of work left', tone: 'amber' });
      return out;
    },
    left: function () {
      if (!DB.runs.length) return '';
      return '<div class="lab"><span>Runs</span><span>' + DB.runs.length + ' of 5</span></div>' + DB.runs.map(function (r) {
        const st = state(r), s = L.STAGE[st.stage];
        const tone = st.status === 'working' ? 'ice live' : st.status === 'waiting' || st.status === 'paused' ? 'amber' : st.status === 'stopped' ? 'ember' : 'ice';
        const rt = st.status === 'working' ? L.mins(st.remaining) + ' min' : st.status === 'waiting' ? 'needs you' : st.status === 'watch' ? 'merged' : st.status;
        return '<button type="button" class="lrow ' + (r.id === S.sel ? 'on' : '') + '" data-do="sel:' + r.id + '" aria-label="' + esc(r.id + ', ' + r.title + ', ' + s.name + ', ' + rt) + '"' + (r.id === S.sel ? ' aria-current="true"' : '') + '><i class="dot ' + tone + '"></i><span class="tt"><b>' + esc(r.title) + '</b><small>' + esc(r.id + ' · ' + s.name) + '</small></span><span class="rt">' + rt + '</span></button>';
      }).join('');
    },
    right: function (g) {
      const vm = this.vm, relMid = g.mid - g.top;
      if (!vm) {
        const first = S.scene === 'firstrun';
        this.ys = [];
        return { sig: 'none' + g.W + g.H + S.role, html: '<div class="glass empty" style="left:6px;top:' + (relMid - 80) + 'px"><div class="lab">' + (first ? 'First run' : 'Nothing running') + '</div><h2>' + (first ? 'Connect your systems first' : 'No runs yet') +
          '</h2><p>' + (first ? 'The factory needs sign-in, a code host and a tracker before it can take a ticket. The ten stages on the left are what every run goes through.' : 'Add the factory label to a ticket and its run shows up here, one stage at a time.') + '</p>' +
          (first ? '<div class="acts">' + btn('Open Connectors', 'nav:connectors', { cls: 'pri', icon: 'plug' }) + '</div>' : '') + '</div>' };
      }
      if (vm.gateNow) {
        this.ys = [g.mid];
        const qa = vm.lines.filter(function (l) { return l.seg === vm.st.i && l.x; }).length;
        return { sig: ['gate', vm.run.id, vm.st.i, S.note, S.role, qa, L.mins(vm.st.elapsed), g.W, g.H].join('|'), html: gateCard(vm, relMid) };
      }
      const n = vm.lanes.length, top = Math.round(relMid - n * LH / 2 + 8), s = vm.fst, off = vm.fid !== vm.st.stage;
      this.ys = vm.lanes.map(function (_, k) { return g.top + top + k * LH + 12; });
      const tone = vm.fv.state === 'active' && vm.st.status === 'working' ? 'ice live' : vm.fv.state === 'todo' ? '' : 'ice';
      let h = '<div class="rh" style="top:' + (top - 34) + 'px"><span class="lab">Streams · ' + esc(s.name) + ' · ' + (s.agents.length ? s.agents.length + (s.agents.length === 1 ? ' agent' : ' agents') : 'plain code') + '</span>' +
        (off ? '<button type="button" class="kbd" data-do="follow">Back to now</button>' : '<span class="lab">' + (vm.fv.tries > 1 ? 'try ' + vm.fv.tries : 'newest line on top') + '</span>') + '</div>';
      vm.lanes.forEach(function (ln, k) {
        h += '<div class="lane" data-lane="' + k + '" style="top:' + (top + k * LH) + 'px"><i class="dot ' + tone + '"></i><div class="lh"><b>' + esc(ln.name) + '</b><span data-ago></span></div><p class="ln" data-new></p><p class="ln old" data-old></p></div>';
      });
      return { sig: ['lanes', vm.run.id, vm.fid, vm.segI, vm.fv.state, tone, vm.fv.tries, off, g.W, g.H].join('|'), html: h };
    },
    live: function () {
      const vm = this.vm, box = $('right');
      if (!vm || vm.gateNow) return;
      vm.lanes.forEach(function (ln, k) {
        const el = box.querySelector('[data-lane="' + k + '"]'); if (!el) return;
        const n = ln.lines[ln.lines.length - 1], o = ln.lines[ln.lines.length - 2], key = n ? n.t.toFixed(2) + n.kind + n.text.length : 'none';
        const pn = el.querySelector('[data-new]'), po = el.querySelector('[data-old]');
        if (pn.dataset.key !== key) {
          const first = pn.dataset.key === undefined; pn.dataset.key = key; typing.delete(pn);
          po.className = 'ln old' + (o ? ' k-' + o.kind : ''); po.innerHTML = o ? lineHTML(o) : '';
          if (!n) { pn.className = 'ln old'; pn.textContent = vm.fv.state === 'todo' ? 'Not started yet. ' + vm.fst.does : vm.fv.state === 'active' ? 'Starting.' : 'Wrote nothing in this stage.'; }
          else if (first || RM || S.freeze) { pn.className = 'ln new2 k-' + n.kind; pn.innerHTML = lineHTML(n); }
          else { pn.className = 'ln new new2 typing k-' + n.kind; pn.innerHTML = '<span class="k">' + KIND[n.kind] + '</span><span></span>'; typing.set(pn, { text: n.text.replace(/`/g, ''), i: 0, html: lineHTML(n) }); }
        }
        el.querySelector('[data-ago]').textContent = (ROLE_TAG[ln.name] || '') + (n ? ' · ' + ago(vm.lt - n.t) : '');
      });
    },
    strands: function (g) {
      const vm = this.vm, B = [], arcs = [], ys = this.ys || [], n = L.STAGES.length;
      L.STAGES.forEach(function (s, i) {
        const v = vm ? vm.sv[i] : { state: 'todo' }, st = vm && vm.st, y = g.ty(i), gate = s.kind === 'gate';
        const b = { a: orbP(g, g.tx, y), b: { x: g.tx, y: y, h: g.th * 0.16 }, n: 3, key: 'L' + (vm ? vm.run.id : '') + s.id, col: gate ? 'amber' : 'dim', op: gate ? 0.3 : 0.3, w: 0.8 };
        if (v.state === 'done') { b.col = v.failed ? 'ember' : 'ice'; b.n = 6; b.op = 0.5; b.glow = true; }
        if (v.state === 'active') {
          b.glow = true; b.op = 0.85; b.n = 9;
          if (st.status === 'working') { b.col = 'ice'; b.flow = 4; b.dur = 2.6; }
          else if (st.status === 'watch') { b.col = 'ice'; b.n = 6; b.flow = 1; b.dur = 6; }
          else if (st.status === 'waiting') { b.col = 'amber'; b.n = 8; b.flow = 2; b.dur = 5.5; b.rev = true; }
          else if (st.status === 'paused') { b.col = 'amber'; b.n = 6; b.op = 0.55; }
          else { b.col = 'ember'; b.n = 6; b.op = 0.6; }
        }
        B.push(b);
        const ra = { x: g.tx + g.tw, y: y, h: g.th * 0.16 };
        if (vm && s.id === vm.fid && ys.length) ys.forEach(function (ly, k) {
          B.push({ a: ra, b: { x: g.rx - 5, y: ly, h: 1.5 }, n: 3, key: 'R' + s.id + k, col: vm.gateNow ? 'amber' : v.state === 'todo' ? 'dim' : 'ice', op: v.state === 'todo' ? 0.3 : 0.8, w: 0.8, glow: v.state !== 'todo', flow: v.state === 'active' && (st.status === 'working' || st.status === 'waiting') ? 1 : 0, dur: 2.4 + k * 0.5 });
        });
        else B.push({ a: ra, b: { x: g.rx - 24, y: g.mid + (i - (n - 1) / 2) * g.pitch * 1.22, h: 8 }, n: v.state === 'todo' ? 2 : 4, key: 'F' + s.id, col: v.state === 'todo' ? 'dim' : b.col, op: v.state === 'todo' ? 0.24 : 0.5, w: 0.7, fade: [g.tx + g.tw + 30, g.rx - 24] });
      });
      if (vm && vm.st.sentBack) {
        const from = vm.st.hist[vm.st.hist.length - 1].stage, yA = g.ty(L.STAGE[from].i), yB = g.ty(L.STAGE[vm.st.stage].i), x = g.tx - 2;
        if (yA !== yB) arcs.push({ d: 'M' + x + ',' + yA + ' C' + (x - 62) + ',' + yA + ' ' + (x - 62) + ',' + yB + ' ' + x + ',' + yB, col: from.indexOf('gate') === 0 ? 'amber' : 'ember' });
      }
      return { bundles: B, arcs: arcs };
    },
    cmd: function () {
      const vm = this.vm, st = vm && vm.st, ags = st ? L.STAGE[st.stage].agents : [];
      const idle = !st || st.status === 'stopped' || (!ags.length && st.stage !== 'gate-plan');
      const tg = idle ? 'nobody' : st.stage === 'gate-plan' ? 'Planner' : ags[S.target % ags.length];
      this.targetName = tg; this.idle = idle;
      const ok = can('steer');
      return { icon: 'spark', cl: !vm ? 'No run to steer yet' : idle ? 'No agent is working on this run right now' : ok ? 'Steering ' + tg + ' · also posted on the ticket' : L.whyNot(S.role, 'steer'),
        ph: idle || !ok ? 'Type a command, or press ' + (MAC ? 'Cmd' : 'Ctrl') + ' K' : st.stage === 'gate-plan' ? 'Ask the Planner about this plan' : 'Tell ' + tg + ' what to change',
        small: 'To', big: tg.charAt(0).toUpperCase() + tg.slice(1), quick: !idle && ok ? ['Keep the change smaller', 'Explain what you are doing', 'Add a test for the empty case'] : [] };
    },
    ctx: function () { const st = this.vm && this.vm.st, ags = st ? L.STAGE[st.stage].agents : []; if (ags.length > 1) S.target = (S.target + 1) % ags.length; else toast('Only one agent is working in this stage.', '', 'bot'); },
    enter: function (text) { if (this.vm && this.idle) { toast('No agent is working on this run right now, so there is nobody to steer.', 'amber', 'bot'); return; } steer(text); },
  };

  function steer(text) {
    const run = cur();
    if (!run) { toast('There is no run to steer yet.', 'amber', 'spark'); return; }
    if (!can('steer')) { toast(L.whyNot(S.role, 'steer'), 'amber', 'lock'); return; }
    const st = state(run), lt = L.localTime(run, S.t), ags = L.STAGE[st.stage].agents;
    if (st.status === 'stopped') { toast('This run is stopped. Start a new one from the ticket.', 'amber', 'stop'); return; }
    const gate = st.stage === 'gate-plan', tg = gate ? 'Planner' : ags.length ? ags[S.target % ags.length] : 'Factory';
    run.extra.push({ t: lt, seg: st.i, stage: st.stage, agent: 'You', to: tg, kind: 'you', text: text, x: 1 });
    if (gate) run.extra.push({ t: lt + 3, seg: st.i, stage: st.stage, agent: 'Planner', to: tg, kind: 'note', x: 1, text: 'This is the smallest change that makes the new check pass. Send it back with a note and I will change it.' });
    else if (!ags.length) run.extra.push({ t: lt + 3, seg: st.i, stage: st.stage, agent: 'Factory', kind: 'note', x: 1, text: 'Noted on the ticket. The next agent to start reads it first.' });
    else {
      const step = Math.min(5, planDone(run, st));
      run.extra.push({ t: lt + 4, seg: st.i, stage: st.stage, agent: tg, kind: 'think', x: 1, text: 'Read your note. Changing course.' });
      run.extra.push({ t: lt + 10, seg: st.i, stage: st.stage, agent: tg, kind: 'edit', x: 1, text: 'Changed step ' + (step + 1) + ' of the plan to follow your note.' });
      run.changed = step;
    }
    trail(D.me.name, 'steered ' + run.id, 'Runs', 'a', L.ROLE_NAME[S.role].toLowerCase());
    toast(st.status === 'paused' ? 'Posted on the ticket. ' + tg + ' reads it when the run resumes.' : 'Sent to ' + tg + ' and posted on the ticket.', '', 'chat');
  }

  /* ---- painting ---- */
  const routes = Object.assign(Object.create(null), { live: Live }), panels = {}, typing = new Map();
  let G = null, orb = null, tileEls = {}, tileIds = '', strandSig = '', dustSig = '';
  function paintNav() {
    const n = needs().length, items = [['live', 'live', 'Live'], ['connectors', 'plug', 'Connectors'], ['access', 'shield', 'Access']];
    swap($('nav'), '<span class="mark" title="Factory console">' + ic('logo', 18) + '</span>' + items.map(function (it) {
      return '<button type="button" class="nb ' + (S.route === it[0] ? 'on' : '') + '" data-do="nav:' + it[0] + '" aria-label="' + it[2] + '"' + (S.route === it[0] ? ' aria-current="page"' : '') + '>' + ic(it[1], 15) + '<span>' + it[2] + '</span></button>';
    }).join('') + '<i class="sep"></i><button type="button" class="nb" data-do="needs" aria-label="Needs you: ' + n + '">' + ic('bell', 15) + (n ? '<i class="cnt">' + n + '</i>' : '') + '<span>Needs you</span></button>' +
      '<button type="button" class="nb" id="mb" data-do="menu" aria-label="Your account: ' + esc(D.me.name) + ', ' + L.ROLE_NAME[S.role] + '" aria-expanded="' + S.menu + '"><i class="av">' + D.me.initials + '</i><span>' + L.ROLE_NAME[S.role] + '</span></button>');
  }
  function paintMenu() {
    const el = $('menu'), r = D.roles.find(function (x) { return x.id === S.role; });
    el.classList.toggle('open', S.menu);
    swap(el, '<div class="lab">Signed in with Google Workspace</div><h2 style="margin-top:6px">' + esc(D.me.name) + '</h2><p>' + esc(D.me.email) + '</p>' +
      '<dl class="kv" style="margin:12px 0"><dt>Role</dt><dd>' + r.name + ', from the group ' + esc(r.group) + '</dd><dt>May</dt><dd>' + esc(r.may[r.may.length - 1]) + '</dd><dt>Session</dt><dd>Ends in 7 h 42 min, then you sign in again</dd></dl>' +
      '<div class="lab">Demo only: view as</div><div class="roles">' + D.roles.map(function (x) { return '<button type="button" class="' + (x.id === S.role ? 'on' : '') + '" data-do="role:' + x.id + '">' + x.name + '</button>'; }).join('') + '</div>' +
      btn('Sign out', 'signout', { icon: 'out' }));
  }
  function paintChips(list) {
    swap($('chips'), list.map(function (c) {
      return '<div class="glass chip"><div class="c1">' + ic(c.icon, 12) + '<span class="lab">' + esc(c.label) + '</span>' + (c.tag ? '<em>' + esc(c.tag) + '</em>' : '') + '</div><div class="c2"><b>' + esc(c.num) + '</b><small>' + esc(c.unit) + '</small>' + (c.spark ? A.spark(c.spark, c.tone) : '') + '</div></div>';
    }).join(''));
  }
  function paintTiles(tiles, g) {
    const box = $('tiles'), ids = S.route + tiles.map(function (t) { return t.id; }).join();
    if (ids !== tileIds) { box.innerHTML = ''; tileEls = {}; tileIds = ids; tiles.forEach(function (t) { const el = document.createElement('button'); el.type = 'button'; el.dataset.do = 'tile:' + t.id; el.dataset.hover = t.id; box.appendChild(el); tileEls[t.id] = el; }); }
    tiles.forEach(function (t, i) {
      const el = tileEls[t.id], cls = 'tile ' + t.cls + (g.th < 50 ? ' tight' : '');
      const pos = t.box ? t.box : 'left:' + g.tx + 'px;top:' + Math.round(g.ty0 + i * g.pitch) + 'px;width:' + g.tw + 'px;height:' + g.th + 'px';
      if (el.className !== cls) el.className = cls;
      if (el._pos !== pos) { el.style.cssText = pos + ';--i:' + i; el._pos = pos; }
      if (el.getAttribute('aria-label') !== t.aria) el.setAttribute('aria-label', t.aria);
      swap(el, t.html || ('<span class="t-top"><span class="t-lab">' + ic(t.icon, 13) + '<b>' + esc(t.label) + '</b></span><span class="t-st">' + (t.tone ? '<i class="dot ' + t.tone + '"></i>' : '') + '<b data-n></b><span>' + esc(t.status) + '</span></span></span>' +
        '<span class="t-bot"><span class="t-num">' + esc(t.num) + '</span><span class="t-unit">' + esc(t.unit) + '</span>' + A.bars(t.bars, t.now) + '</span>'));
      const n = el.querySelector('[data-n]'); if (n && n.textContent !== (t.count || '')) n.textContent = t.count || '';
    });
  }
  function paintPanel() {
    const el = $('panel'), p = S.panel, b = p && panels[p.kind] ? panels[p.kind](p) : null;
    if (p && !b) S.panel = null;
    el.classList.toggle('open', !!b);
    if (!b) return;
    swap(el, '<div class="ph">' + ic(b.icon, 15) + '<span class="lab">' + esc(b.title) + '</span><span class="lab r">' + esc(b.tag || '') + '</span><button type="button" class="xb" data-do="close" aria-label="Close details">' + ic('x', 14) + '</button></div><div class="pb" data-scroll="pb">' + b.body + '</div>' + (b.foot ? '<div class="pf">' + b.foot + '</div>' : ''));
  }
  function paint() {
    if (S.auth !== 'in') { S.route = 'sign-in'; S.palette = false; S.panel = null; S.menu = false; }
    const r = routes[S.route] || Live, app = $('app'), tiles = r.tiles(), g = G = (r.geo ? r.geo(geo(tiles.length)) : geo(tiles.length));
    document.body.className = 'r-' + S.route + ' ' + (g.compact ? 'compact ' : '') + (S.route === 'sign-in' ? 'signin ' : '') + (S.feed === 'lost' ? 'lost' : '');
    document.title = (S.route === 'sign-in' ? 'Sign in' : S.route.charAt(0).toUpperCase() + S.route.slice(1)) + ' · Factory console';
    if (S.enter) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); clearTimeout(app._t); app._t = setTimeout(function () { app.classList.remove('enter'); }, 1700); }
    const ds = g.W + 'x' + g.H; if (ds !== dustSig) { dustSig = ds; A.dust($('dust'), g.W, g.H); }
    paintNav(); paintMenu(); paintChips(r.chips ? r.chips() : []);
    swap($('head'), r.head ? r.head() : '');
    paintTiles(tiles, g);
    const R = r.right(g), box = $('right');
    box.style.cssText = g.compact ? '' : 'left:' + g.rx + 'px;top:' + g.top + 'px;width:' + g.rw + 'px;height:' + (g.bot - g.top) + 'px';
    if (box._sig !== S.route + R.sig) { box._sig = S.route + R.sig; put(box, R.html); typing.clear(); } else if (R.live) swap(box, R.html);
    if (r.live) r.live(g);
    swap($('left'), r.left ? r.left() : '');
    const cap = r.cap(); swap($('orbcap'), '<b>' + esc(cap[0]) + '</b><span>' + esc(cap[1]) + '</span>');
    const os = g.orb.x + '|' + g.orb.y + '|' + g.orb.r + '|' + g.compact;
    if (os !== orb._s) { orb._s = os; orb.place(g.orb.x, g.orb.y, g.compact ? 58 : g.orb.r, g.compact); if (RM || S.freeze) orb.draw(4000, true); }
    $('orbcap').style.cssText = g.compact ? '' : 'left:' + g.orb.x + 'px;top:' + (g.orb.y + g.orb.r + 22) + 'px';
    orb.setTint(r.tint());
    const oc = $('orb'), oti = S.route === 'sign-in' ? -1 : 0; if (oc.tabIndex !== oti) oc.tabIndex = oti;
    const c = r.cmd();
    swap($('cl'), esc(c.cl)); swap($('cic'), ic(c.icon, 15)); $('cin').placeholder = c.ph; $('kk').textContent = MAC ? 'Cmd K' : 'Ctrl K';
    swap($('ctx'), ic('filter', 14) + '<span><small>' + esc(c.small) + '</small><b>' + esc(c.big) + '</b></span>');
    $('quick').className = 'quick' + (c.quick.length && !S.palette ? ' has' : '');
    swap($('quick'), c.quick.map(function (x) { return '<button type="button" class="qc" data-do="chip" data-text="' + esc(x) + '">' + esc(x) + '</button>'; }).join(''));
    swap($('speed'), '<span class="lab">Demo speed</span>' + [1, 4, 12].map(function (n) { return '<button type="button" class="' + (S.speed === n ? 'on' : '') + '" data-do="speed:' + n + '" aria-pressed="' + (S.speed === n) + '">' + n + '×</button>'; }).join(''));
    const bn = $('banner'); bn.hidden = S.feed !== 'lost';
    if (S.feed === 'lost') swap(bn, ic('pulse', 14) + '<span>Lost the live feed. This is the last state the factory sent. Runs keep going.</span><button type="button" class="kbd" data-do="retry">Try again</button>');
    paintPanel();
    if (App.paintPalette) App.paintPalette();
    if (!g.compact) {
      const sp = r.strands(g), sig = JSON.stringify([g.W, g.H, sp]);
      if (sig !== strandSig || S.redraw) { strandSig = sig; A.drawStrands({ line: $('s-line'), glow: $('s-glow'), flow: $('s-flow') }, g.W, g.H, sp.bundles, sp.arcs, S.redraw && !RM); }
    }
    S.redraw = false; S.enter = false;
  }

  /* ---- clock and run changes ---- */
  const seen = {};
  function watch() {
    DB.runs.forEach(function (run) {
      const st = state(run), p = seen[run.id]; seen[run.id] = st.i;
      if (p == null || p === st.i) return;
      const s = L.STAGE[st.stage], mine = run.id === S.sel;
      if (st.sentBack && st.stage === 'build') toast(run.id + ': a check failed in Verify. Sent back to Build for try ' + st.attempt + '. Nothing else is redone.', 'ember', 'back');
      else if (st.sentBack) toast(run.id + ': the plan went back to the Planner with a note.', 'amber', 'back');
      else if (st.status === 'waiting' && st.stage === 'gate-plan') toast(run.id + ' needs a person. Its plan is ready to approve.', 'amber', 'person');
      else if (st.status === 'waiting') toast(run.id + ': pull request #' + run.pr + ' is ready for a code owner in GitHub.', 'amber', 'person');
      else if (st.stage === 'watch') toast(run.id + ' is merged. The factory watches production for 7 days.', '', 'merge');
      else if (mine) toast(run.id + ' moved to ' + s.name + (s.agents.length ? ' with ' + s.agents.length + (s.agents.length === 1 ? ' agent.' : ' agents.') : '.'), '', s.icon);
      if (mine) { orb.pulse(performance.now()); S.focus = null; S.target = 0; S.note = null; if (S.panel && S.panel.kind === 'stage') S.panel = { kind: 'stage', id: st.stage }; }
    });
  }
  let last = performance.now();
  function advance() {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (!S.freeze && S.feed === 'ok' && S.auth === 'in') S.t += dt * S.speed;
  }
  function frame(ts) {
    advance();
    if (!RM && !S.freeze) orb.draw(ts, false);
    typing.forEach(function (j, el) {
      if (!el.isConnected) { typing.delete(el); return; }
      j.i += 2;
      if (j.i >= j.text.length) { el.innerHTML = j.html; el.classList.remove('typing'); typing.delete(el); } else el.lastChild.textContent = j.text.slice(0, j.i);
    });
    requestAnimationFrame(frame);
  }

  /* ---- actions ---- */
  const GATED = { pause: 'pause', resume: 'pause', takeover: 'takeover', handback: 'takeover', stop: 'stopRun', stopyes: 'stopRun', approve: 'approvePlan', sendback: 'approvePlan', sendnote: 'approvePlan', ask: 'steer', github: 'approveMerge', chip: 'steer' };
  const DO = {
    nav: function (r) { go(r); },
    sel: function (id) { S.sel = id; S.focus = null; S.target = 0; S.note = null; S.confirm = null; S.redraw = true; if (S.route !== 'live') go('live'); if (S.panel && S.panel.kind !== 'run') S.panel = null; orb.pulse(performance.now()); },
    tile: function (id) { const r = routes[S.route]; if (r.tile) r.tile(id); else { S.focus = id; S.panel = { kind: 'stage', id: id }; } },
    orb: function () { if (S.route === 'live' && cur()) S.panel = { kind: 'run' }; else if (routes[S.route].orb) routes[S.route].orb(); },
    follow: function () { S.focus = null; },
    close: function () { S.panel = null; },
    pause: function () { const r = cur(); if (r.pausedAt == null) r.pausedAt = S.t; trail(D.me.name, 'paused ' + r.id, 'Runs', 'a', L.ROLE_NAME[S.role].toLowerCase()); toast(r.id + ' is paused. Agents stop after their current step.', 'amber', 'pause'); },
    resume: function () { const r = cur(); if (r.pausedAt != null) { r.pausedTotal = (r.pausedTotal || 0) + (S.t - r.pausedAt); r.pausedAt = null; } r.taken = false; toast(r.id + ' is running again.', '', 'play'); },
    takeover: function () { const r = cur(); if (r.pausedAt == null) r.pausedAt = S.t; r.taken = true; trail(D.me.name, 'took over ' + r.id, 'Sandboxes', 'a', L.ROLE_NAME[S.role].toLowerCase()); toast('You have the sandbox for ' + r.id + '. Agents are paused until you hand back.', 'amber', 'hand'); },
    handback: function () { DO.resume(); const r = cur(); r.extra.push({ t: L.localTime(r, S.t) + 2, seg: state(r).i, stage: state(r).stage, agent: L.STAGE[state(r).stage].agents[0] || 'Factory', kind: 'read', x: 1, text: 'Read what the person changed in the sandbox. Carrying on from there.' }); },
    stop: function () { S.confirm = 'stop'; }, stopno: function () { S.confirm = null; },
    stopyes: function () { const r = cur(); r.stopped = true; if (r.pausedAt == null) r.pausedAt = S.t; S.confirm = null; trail(D.me.name, 'stopped ' + r.id, 'Runs', 'a', L.ROLE_NAME[S.role].toLowerCase()); toast(r.id + ' is stopped. Its branch is kept.', 'ember', 'stop'); },
    approve: function () {
      const r = cur(), st = state(r); if (st.stage !== 'gate-plan' || st.status !== 'waiting') return;
      r.decided = r.decided || {}; r.decided[st.i] = L.localTime(r, S.t); S.note = null;
      trail(D.me.name, 'approved the plan for ' + r.id, 'Runs', 'a', L.ROLE_NAME[S.role].toLowerCase());
    },
    sendback: function () { S.note = 'sendback'; setTimeout(function () { const n = $('note'); if (n) n.focus(); }, 30); }, nonote: function () { S.note = null; },
    sendnote: function () {
      const r = cur(), st = state(r), n = $('note'), text = n ? n.value.trim() : '';
      if (!text) { toast('Write what to change first. The Planner only gets your note.', 'amber', 'back'); if (n) n.focus(); return; }
      if (st.stage !== 'gate-plan') return;
      const lt = L.localTime(r, S.t);
      r.script[st.i].result = 'fail'; r.script.splice(st.i + 1, 0, { stage: 'plan', dur: 90, stream: 'plan2' }, { stage: 'gate-plan' });
      r.decided = r.decided || {}; r.decided[st.i] = lt; S.note = null;
      r.extra.push({ t: lt + 0.5, seg: st.i + 1, stage: 'plan', agent: 'You', to: 'Planner', kind: 'you', text: text, x: 1 });
      trail(D.me.name, 'sent the plan for ' + r.id + ' back', 'Runs', 'h', 'with a note');
    },
    ask: function () { const i = $('cin'); i.focus(); toast('Type your question in the bar below. The Planner answers here and on the ticket.', '', 'chat'); },
    github: function () { const r = cur(); toast('Demo: this opens pull request #' + r.pr + ' in GitHub. The merge is approved there.', '', 'link'); },
    ctx: function () { const r = routes[S.route]; if (r.ctx) r.ctx(); },
    chip: function (_, el) { routes[S.route].enter(el.dataset.text); },
    speed: function (n) { S.speed = +n; },
    retry: function () { S.feed = 'ok'; toast('The live feed is back.', '', 'pulse'); },
    needs: function () { S.panel = { kind: 'needs' }; },
    menu: function () { S.menu = !S.menu; },
    role: function (r) { S.role = r; store.set('fc-role', r); S.redraw = false; toast('Viewing as ' + L.ROLE_NAME[r] + '. Controls you may not use show a lock and say why.', '', 'person'); },
    signout: function () { S.auth = 'out'; S.menu = false; S.panel = null; S.palette = false; store.set('fc-auth', 'out'); S.si = { msg: 'You signed out. Your runs keep going.' }; go('sign-in'); },
    palette: function () { S.palette = !S.palette; S.hi = 0; if (S.palette) $('cin').focus(); },
  };
  const own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  /* Actions that need a run, and the ones a stopped run refuses. */
  const NEEDS_RUN = ['pause', 'resume', 'takeover', 'handback', 'stop', 'stopyes', 'approve', 'sendback', 'sendnote', 'github'];
  const NOT_WHEN_STOPPED = ['pause', 'resume', 'takeover', 'handback', 'stop', 'stopyes', 'approve', 'sendback', 'sendnote'];
  function run(name, arg, el) {
    if (!own(DO, name)) return;
    if (S.auth !== 'in' && name !== 'signin') return;
    const need = own(GATED, name) ? GATED[name] : null;
    if (need && !can(need)) { toast(L.whyNot(S.role, need), 'amber', 'lock'); paint(); return; }
    if (NEEDS_RUN.indexOf(name) >= 0) {
      const r = cur();
      if (!r) { toast('There is no run yet. Label a ticket to start one.', 'amber', 'inbox'); paint(); return; }
      if (r.stopped && NOT_WHEN_STOPPED.indexOf(name) >= 0) { toast(r.id + ' is stopped. Start a new run from the ticket.', 'amber', 'stop'); paint(); return; }
    }
    DO[name](arg, el); paint();
  }
  function go(r) {
    S.want = r === 'sign-in' ? S.want : r;
    S.route = r; S.panel = null; S.focus = null; S.redraw = true; S.enter = true; S.hover = null;
    if (location.hash !== '#/' + r) { try { history.replaceState(null, '', location.pathname + location.search + '#/' + r); } catch (e) { location.hash = '#/' + r; } }
  }
  function fromHash() { const h = (location.hash || '').replace('#/', ''); return own(routes, h) ? h : 'live'; }

  document.addEventListener('click', function (e) {
    const el = e.target.closest ? e.target.closest('[data-do]') : null;
    if (S.menu && !e.target.closest('#menu') && !(el && el.dataset.do === 'menu')) { S.menu = false; if (!el) paint(); }
    if (!el) return;
    const d = el.dataset.do, k = d.indexOf(':');
    run(k < 0 ? d : d.slice(0, k), k < 0 ? undefined : d.slice(k + 1), el);
  });
  document.addEventListener('mouseover', function (e) {
    const t = e.target.closest ? e.target.closest('[data-hover]') : null, v = t ? t.dataset.hover : null;
    if (v !== S.hover && routes[S.route].hover) { S.hover = v; paint(); }
  });
  document.addEventListener('keydown', function (e) {
    const inp = $('cin'), typingIn = /INPUT|TEXTAREA/.test((e.target.tagName || ''));
    if (S.auth !== 'in') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); run('palette'); return; }
    if (e.key === 'Escape') { if (S.palette) { S.palette = false; S.draft = ''; inp.value = ''; } else if (S.menu) S.menu = false; else if (S.panel) S.panel = null; else if (S.focus) S.focus = null; else return; paint(); return; }
    if (e.key === '/' && !typingIn) { e.preventDefault(); inp.focus(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'orb') { e.preventDefault(); run('orb'); return; }
    if (e.target !== inp) return;
    if (S.palette && App.paletteKey && App.paletteKey(e)) { paint(); return; }
    if (e.key === 'Enter') {
      const text = inp.value.trim(); if (!text) return;
      inp.value = ''; S.draft = '';
      const r = routes[S.route];
      if (text.charAt(0) === '/' || !r.enter) { S.palette = true; S.draft = text.replace(/^\//, ''); inp.value = S.draft; } else r.enter(text);
      paint();
    }
  });
  $('cin').addEventListener('input', function (e) {
    S.draft = e.target.value;
    if (S.draft.charAt(0) === '/') { S.palette = true; S.draft = S.draft.slice(1); e.target.value = S.draft; }
    if (S.palette) { S.hi = 0; paint(); }
  });
  let rz = 0;
  window.addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { S.redraw = false; strandSig = ''; paint(); }); });
  window.addEventListener('hashchange', function () { const r = fromHash(); if (r !== S.route) { go(r); paint(); } });

  const App = window.App = { S: S, DB: DB, L: L, D: D, A: A, $: $, esc: esc, ic: ic, rich: rich, btn: btn, can: can, toast: toast, swap: swap, routes: routes, panels: panels, DO: DO, GATED: GATED,
    myGroups: function () { const me = D.roles.find(function (r) { return r.id === S.role; }); return [me.group].concat(D.me.groups.filter(function (g) { return g.indexOf('factory-') !== 0; })); },
    cur: cur, state: state, trail: trail, needs: needs, orbP: orbP, go: go, paint: paint, run: run, vmLive: vmLive, planOf: planOf, planDone: planDone, lineHTML: lineHTML, ago: ago, factoryStats: factoryStats, ROLE_TAG: ROLE_TAG, RM: RM, MAC: MAC, store: store,
    pulse: function () { orb.pulse(performance.now()); },
    start: function () {
      orb = A.Orb($('orb'));
      S.want = fromHash() === 'sign-in' ? 'live' : fromHash();
      S.route = S.auth === 'in' ? S.want : 'sign-in';
      DB.runs.forEach(function (r) { seen[r.id] = state(r).i; });
      paint();
      setInterval(function () { advance(); watch(); paint(); }, 250);
      requestAnimationFrame(frame);
    } };
})();
