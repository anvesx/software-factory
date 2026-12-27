/* Connectors screen, "the dock": the factory is the core in the middle, every outside system is a port
   docked around it and joined by a cable of light. Overrides the route registered in screens.js. */
(function () {
  'use strict';
  const App = window.App, S = App.S, DB = App.DB, L = App.L, A = App.A, esc = App.esc, ic = App.ic;
  const WINGS = [{ side: 'l', label: 'Work comes in', ids: ['signin', 'tracker', 'chat', 'alerts'] },
    { side: 'r', label: 'Work gets done', ids: ['code', 'cloud', 'models'] }];
  const ORDER = WINGS[0].ids.concat(WINGS[1].ids);
  const TONE = { ok: 'ice', warn: 'amber', off: 'dim' }, WORD = { ok: 'connected', warn: 'needs attention', off: 'not connected' };
  const ANGLE = 36 * Math.PI / 180, PLUG = 0.55, STAGGER = 3;
  const conn = function (id) { return App.conn(id); };
  const jobs = function (id) { return App.CAPS.filter(function (c) { return c[0] === id; }); };
  const clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  const lit = function () { return S.hover || (S.panel && S.panel.kind === 'conn' ? S.panel.id : null); };
  const muted = function (c) { const hi = lit(); return !!((hi && hi !== c.id) || (!hi && S.cfilter === 'needs' && c.status === 'ok')); };
  const tone = function (c) { return c.status === 'off' && c.core ? 'ember' : TONE[c.status]; };
  const sentence = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };

  /* One place decides where the core, the port cards, their sockets and the loose plugs sit. */
  function layout() {
    const W = window.innerWidth, H = Math.max(window.innerHeight, 640);
    const cx = Math.round(W / 2), cy = Math.round((150 + H - 108) / 2), r = Math.round(clamp(W * 0.054, 56, 78));
    const tight = W < 1360, cw = W >= 1360 ? 254 : W >= 1160 ? 236 : 222, angle = tight ? ANGLE * 0.36 : ANGLE;
    const dMax = Math.min(372, cx - cw - (W >= 1160 ? 40 : 16)), arc = Math.round(dMax * 0.15);
    const top = (W >= 1320 ? 174 : 196) + 22;
    const ports = {}, wings = [];
    let span = null;
    WINGS.forEach(function (w) {
      const left = w.side === 'l', floor = H - (left ? 24 : 70);
      const hs = w.ids.map(function (id) { return 84 + 18 * jobs(id).length; });
      const sum = hs.reduce(function (a, b) { return a + b; }, 0);
      /* the right wing takes the left wing's height, so both labels and both ends line up */
      const gap = span ? clamp((Math.min(floor, span[1]) - span[0] - sum) / (w.ids.length - 1), 6, 120) : clamp((floor - top - sum) / (w.ids.length - 1), 6, 40);
      const total = sum + gap * (w.ids.length - 1);
      let y = span ? span[0] : Math.round(clamp(cy - total / 2, top, Math.max(top, floor - total)));
      if (!span) span = [y, y + total];
      w.ids.forEach(function (id, i) {
        const h = hs[i], mid = y + h / 2, u = clamp(Math.abs(mid - cy) / 250, 0, 1), d = dMax - arc * (1 - u * u);
        const x = Math.round(left ? cx - d - cw : cx + d), dir = left ? 1 : -1, ang = clamp((mid - cy) / 250, -1, 1) * angle;
        const port = { x: left ? x + cw : x, y: Math.round(mid) };
        const core = { x: cx - dir * Math.cos(ang) * r * 0.99, y: cy + Math.sin(ang) * r * 0.99, out: [-dir * Math.cos(ang), Math.sin(ang)] };
        const reach = tight ? PLUG * 0.7 : PLUG, plug = { x: port.x + (core.x - port.x) * reach, y: port.y + (core.y - port.y) * reach };
        ports[id] = { side: w.side, dir: dir, x: x, y: y, w: cw, h: h, port: port, core: core, plug: plug };
        if (!i) wings.push({ side: w.side, label: w.label, x: x, y: y - 24, w: cw });
        y = Math.round(y + h + gap);
      });
    });
    return { W: W, H: H, cx: cx, cy: cy, r: r, ports: ports, wings: wings, tight: tight, stream: { y: cy + r + 64, w: tight ? 224 : Math.round(clamp(2 * (dMax - arc) - 90, 260, 360)) } };
  }

  function cardHTML(c) {
    const on = c.status !== 'off';
    const lines = jobs(c.id).map(function (j, k) {
      const text = on || !j[2] ? j[1] : sentence(j[2]);
      return '<span class="p-job" style="--k:' + k + '"><i></i><span>' + esc(text) + '</span></span>';
    }).join('');
    return '<span class="t-top"><span class="t-lab">' + ic(c.icon, 13) + '<b>' + esc(c.name) + '</b></span><span class="t-st"><i class="dot ' + tone(c) + (c.status === 'warn' ? ' live' : '') + '"></i><span>' + WORD[c.status] + '</span></span></span>' +
      '<span class="t-bot"><span class="t-num">' + (on ? c.rate : 0) + '</span><span class="t-unit"><span>events an hour</span><span class="p-prod">' + esc(c.short || c.product) + '</span></span>' +
      A.bars(on ? A.seeded('c' + c.id, 20, 0.25, 0.95) : A.seeded('c', 20, 0.06, 0.06), on ? 19 : -1) + '</span>' +
      '<span class="p-jobs">' + lines + '</span>';
  }

  /* The newest three events. The pick is a pure function of the 6 second slot, so a line never changes under you. */
  function streamHTML() {
    const on = DB.conns.filter(function (c) { return c.status !== 'off'; });
    if (!on.length) return '<p class="cx-none">Events show up here once a system is connected.</p>';
    const base = Math.floor(S.t / 6) + 1000;
    let h = '';
    for (let k = 0; k < 3; k++) {
      const hh = L.hash('ev' + (base - k)), c = on[hh % on.length], ev = c.events[(hh >>> 8) % c.events.length];
      h += '<p class="cx-ev"><i class="dot ' + TONE[c.status] + '"></i><span class="cx-what">' + esc(ev) + '</span><span class="cx-who">' + esc(c.name) + ' · ' + (k ? k * 6 + ' s ago' : S.feed === 'ok' ? 'now' : 'stopped') + '</span></p>';
    }
    return h;
  }

  Object.assign(App.routes.connectors, {
    geo: function (g) {
      const l = layout();
      g.orb = { x: l.cx, y: l.cy, r: l.r };
      if (!g.compact) { g.rx = 0; g.top = 0; g.rw = g.W; g.bot = g.H; }
      return g;
    },
    tiles: function () {
      const l = layout(), hi = lit();
      return ORDER.map(function (id, i) {
        const c = conn(id), p = l.ports[id], on = c.status !== 'off';
        const delay = 520 + (i < 4 ? i : i - 4) * 90;
        return { id: id,
          cls: 'port w' + p.side + (c.status === 'ok' ? ' s-done' : c.status === 'warn' ? ' s-wait' : ' s-todo' + (c.core ? ' blk' : '')) + (hi === id ? ' focus' : '') + (muted(c) ? ' mute' : ''),
          box: 'left:' + p.x + 'px;top:' + p.y + 'px;width:' + p.w + 'px;height:' + p.h + 'px;--d:' + delay + 'ms',
          html: cardHTML(c),
          aria: c.name + ', ' + c.product + ': ' + WORD[c.status] + (on ? ', ' + c.rate + ' events an hour' : '') + '. ' + jobs(id).map(function (j) { return on || !j[2] ? j[1] : sentence(j[2]); }).join('. ') };
      });
    },
    left: function () { return ''; },
    right: function (g) {
      const l = layout();
      let h = '';
      if (!g.compact) {
        l.wings.forEach(function (w) { h += '<div class="cx-wing w' + w.side + '" style="left:' + w.x + 'px;top:' + w.y + 'px;width:' + w.w + 'px"><span class="lab">' + w.label + '</span><i></i></div>'; });
        ORDER.forEach(function (id, i) {
          const p = l.ports[id], at = function (pt) { return 'left:' + pt.x.toFixed(1) + 'px;top:' + pt.y.toFixed(1) + 'px;--i:' + i; };
          h += '<i class="cx-skt" data-port="' + id + '" style="' + at(p.port) + '"></i><i class="cx-skt cx-in" data-in="' + id + '" style="' + at(p.core) + '"></i>' +
            '<span class="cx-plug" data-plug="' + id + '" style="' + at(p.plug) + '"><i></i><span class="lab">' + (conn(id).core ? 'blocks the factory' : 'unplugged') + '</span></span>';
        });
      }
      h += '<div class="cx-stream' + (l.tight && !g.compact ? ' stack' : '') + '" role="log" aria-label="Latest events" aria-live="off"' + (g.compact ? '' : ' style="left:' + l.cx + 'px;top:' + l.stream.y + 'px;width:' + l.stream.w + 'px"') + '></div>';
      return { sig: ['dock', g.W, g.H, g.compact].join('|'), html: h };
    },
    live: function () {
      const box = App.$('right'), hi = lit();
      ORDER.forEach(function (id) {
        const c = conn(id), off = c.status === 'off';
        const state = ' ' + tone(c) + (muted(c) ? ' mute' : '') + (hi === id ? ' hot' : '');
        const set = function (sel, cls) { const el = box.querySelector(sel); if (el && el.className !== cls) el.className = cls; };
        set('[data-port="' + id + '"]', 'cx-skt' + state);
        set('[data-in="' + id + '"]', 'cx-skt cx-in' + state + (off ? ' gone' : ''));
        set('[data-plug="' + id + '"]', 'cx-plug' + state + (off ? '' : ' gone'));
      });
      const cap = App.$('orbcap'), core = layout().r + 'px';
      if (cap && cap.style.getPropertyValue('--core') !== core) cap.style.setProperty('--core', core);
      const st = box.querySelector('.cx-stream');
      if (st) App.swap(st, streamHTML());
    },
    strands: function (g) {
      const l = layout(), hi = lit(), B = [];
      ORDER.forEach(function (id, i) {
        const c = conn(id), p = l.ports[id], hot = hi === id, k = muted(c) ? 0.3 : 1;
        if (c.status === 'off') {
          const dx = p.plug.x - p.port.x, dy = p.plug.y - p.port.y, n = Math.hypot(dx, dy * 0.5) || 1;
          B.push({ a: { x: p.port.x, y: p.port.y, h: 9, t: [p.dir, 0] }, b: { x: p.plug.x - p.dir * 7, y: p.plug.y, h: 1, t: [dx / n, dy * 0.5 / n] }, spread: 7,
            n: hot ? 7 : 4, key: 'D' + id, col: c.core ? 'ember' : 'dim', op: (c.core ? 0.55 : 0.6) * k + (hot ? 0.3 : 0), w: hot ? 1.2 : 0.8, glow: hot || (c.core && k === 1), flow: hot ? 2 : 0, dur: 4 });
        } else {
          B.push({ a: { x: p.core.x, y: p.core.y, h: 7, t: p.core.out }, b: { x: p.port.x, y: p.port.y, h: hot ? 32 : 24, t: [-p.dir, 0] }, spread: hot ? 30 : 22,
            n: hot ? 13 : 8, key: 'D' + id, col: TONE[c.status], op: (hot ? 0.95 : 0.72) * k, w: hot ? 1.2 : 0.9, glow: k === 1, flow: k < 1 ? 0 : hot ? 9 : 4, dur: c.status === 'warn' ? 4.4 : hot ? 2.2 : 3.2, rev: true });
        }
        /* empty bundles only space out the draw-in, so the cables leave the core one after another */
        for (let z = 0; z < STAGGER; z++) B.push({ a: { x: 0, y: 0 }, b: { x: 1, y: 0 }, n: 0, key: 'Z' + i + z, col: 'dim', op: 0 });
      });
      if (S.pulseConn && DB.conns[S.pulseConn.i]) {
        const id = DB.conns[S.pulseConn.i].id, p = l.ports[id];
        B.push({ a: { x: p.core.x, y: p.core.y, h: 4, t: p.core.out }, b: { x: p.port.x, y: p.port.y, h: 10, t: [-p.dir, 0] }, spread: 12, n: 8, key: 'P' + id, col: 'ice', op: 1, w: 1.4, glow: true, flow: 8, dur: 0.8, rev: true });
      }
      return { bundles: B, arcs: [] };
    },
  });
})();
