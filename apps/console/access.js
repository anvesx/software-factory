/* Access, drawn as the lattice: every row is who, every column is what, every crossing is one light. */
(function () {
  'use strict';
  const App = window.App, S = App.S, DB = App.DB, L = App.L, D = App.D, esc = App.esc, ic = App.ic, btn = App.btn;
  const WORD = { a: 'allowed', h: 'asks a person each time', b: 'blocked' };
  const MARK = { a: 'a', h: 'h', b: 'b' };

  const people = function (w) { return !!w.members; };
  const iconOf = function (w) { return people(w) ? 'group' : w.kind === 'app' ? 'key' : 'bot'; };
  const countOf = function (w) { return people(w) ? w.members.length : w.n; };
  const countWords = function (w) {
    const n = countOf(w);
    if (people(w)) return n + (n === 1 ? ' person' : ' people');
    return n + (w.kind === 'app' ? (n === 1 ? ' app' : ' apps') : (n === 1 ? ' agent' : ' agents'));
  };
  const grant = function (who, res) { return (D.grants[who] || {})[res]; };
  const reqAt = function (who, res) { return DB.reqs.find(function (r) { return r.who === who && r.res === res; }); };
  const mayDecide = function (r) { return L.ROLES.indexOf(S.role) >= L.ROLES.indexOf(r.decider); };

  /* What is lit: the pointer first, else whatever the open panel is about. */
  function lit() {
    const h = S.hover, p = S.panel;
    if (h) {
      if (h.indexOf('col:') === 0) return { r: null, c: h.slice(4) };
      if (h.indexOf('x:') === 0) { const k = h.split(':'); return { r: k[1], c: k[2] }; }
      return { r: h, c: null };
    }
    if (p && p.kind === 'who') return { r: p.id, c: null };
    if (p && p.kind === 'req') { const q = DB.reqs.find(function (x) { return x.id === p.id; }); if (q) return { r: q.who, c: q.res }; }
    return { r: null, c: null };
  }

  function layout(g) {
    const W = g.W, H = g.H;
    const x0 = Math.round(Math.max(316, W * 0.25)), rowW = W >= 1360 ? 214 : W >= 1160 ? 196 : 176;
    const cx0 = x0 + rowW + (W >= 1160 ? 16 : 8), colW = Math.min(112, (W - 34 - cx0) / D.resources.length);
    const headY = 168, headH = 38, rowsY = headY + headH + 6, lab = 19, gap = 8;
    const n = D.roles.length + D.identities.length;
    const pitch = Math.min(46, (H - 118 - rowsY - lab * 2 - gap) / n);
    const ys = {};
    D.roles.forEach(function (w, i) { ys[w.id] = rowsY + lab + pitch * (i + 0.5); });
    const lab2 = rowsY + lab + pitch * D.roles.length + gap;
    D.identities.forEach(function (w, i) { ys[w.id] = lab2 + lab + pitch * (i + 0.5); });
    return { x0: x0, rowW: rowW, cx0: cx0, colW: colW, headY: headY, headH: headH, rowsY: rowsY, lab2: lab2, pitch: pitch,
      pill: Math.round(Math.max(20, Math.min(34, pitch - 6))), ys: ys,
      cx: function (j) { return cx0 + colW * (j + 0.5); }, end: cx0 + colW * D.resources.length, bottom: lab2 + lab + pitch * D.identities.length };
  }

  /* How many of all rows reach one column, by kind: the short meter in its header. */
  function reach(res) {
    const c = { a: 0, h: 0, b: 0 };
    D.roles.concat(D.identities).forEach(function (w) { const v = grant(w.id, res.id); if (v) c[v]++; });
    return c;
  }

  const box = function (x, y, w, h) { return 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px'; };

  function rowButton(w, i, style) {
    const me = people(w) && w.id === S.role;
    return '<button type="button" class="ax-who' + (me ? ' me' : '') + '" data-do="tile:' + w.id + '" data-hover="' + w.id + '" data-r="' + w.id + '" style="' + style + ';--i:' + i + '" aria-label="' +
      esc(w.name + ', ' + countWords(w) + (me ? ', your role' : '') + '. Open what it may reach') + '">' + ic(iconOf(w), 13) + '<b>' + esc(w.name) + '</b>' + (me ? '<em>you</em>' : '') +
      '<span class="n">' + countOf(w) + '</span></button>';
  }

  function crossing(w, res, i, j, style) {
    const q = reqAt(w.id, res.id), v = grant(w.id, res.id), say = w.name + ', ' + res.name + ': ' + (v ? WORD[v] : 'no access');
    const at = ' data-hover="x:' + w.id + ':' + res.id + '" data-r="' + w.id + '" data-c="' + res.id + '" style="' + style + ';--w:' + (i + j) + '"';
    if (!q) return '<span class="ax-x ' + (v ? MARK[v] : 'o') + '" role="img" aria-label="' + esc(say) + '" title="' + esc(say) + '"' + at + '><i></i></span>';
    const mine = mayDecide(q), tell = say + '. ' + q.agent + ' is asking now for run ' + q.run + (mine ? '' : '. ' + L.ROLE_NAME[q.decider] + ' decides');
    return '<button type="button" class="ax-x knock ' + (v ? MARK[v] : 'o') + (mine ? '' : ' locked') + '" data-do="req:' + q.id + '" aria-label="' + esc(tell) + '" title="' + esc(tell) + '"' + at + '>' +
      '<i></i><u></u><u></u><span class="tag">asks' + (mine ? '' : ic('lock', 9)) + '</span></button>';
  }

  function lattice(g) {
    const M = layout(g), RS = D.resources;
    let h = '<div class="ax" aria-label="Who may reach what" role="group">';
    RS.forEach(function (r, j) {
      const c = reach(r), say = c.a + ' allowed, ' + c.h + ' ask, ' + c.b + ' blocked';
      h += '<i class="ax-band" data-c="' + r.id + '" style="' + box(M.cx(j) - M.colW * 0.36, M.headY + M.headH, M.colW * 0.72, M.bottom - M.headY - M.headH) + '"></i>' +
        '<i class="ax-v" data-c="' + r.id + '" style="' + box(M.cx(j), M.headY + M.headH, 1, M.bottom - M.headY - M.headH) + ';--i:' + j + '"></i>' +
        '<button type="button" class="ax-col" data-hover="col:' + r.id + '" data-c="' + r.id + '" style="' + box(M.cx(j) - (M.colW - 6) / 2, M.headY, M.colW - 6, M.headH) + ';--i:' + j + '" aria-label="' + esc(r.name + ' column: ' + say) + '" title="' + esc(say) + '"><span>' + esc(r.name) + '</span><s aria-hidden="true">' +
        ['a', 'h', 'b'].map(function (k) { return c[k] ? '<i class="' + k + '" style="flex:' + c[k] + '"></i>' : ''; }).join('') + '</s></button>';
    });
    h += '<span class="lab ax-lab" style="left:' + (M.x0 + 4) + 'px;top:' + M.rowsY + 'px">People</span>' +
      '<span class="lab ax-lab" style="left:' + (M.x0 + 4) + 'px;top:' + M.lab2 + 'px">Agents and apps</span>';
    D.roles.concat(D.identities).forEach(function (w, i) {
      const y = M.ys[w.id], me = people(w) && w.id === S.role;
      h += '<i class="ax-h' + (me ? ' me' : '') + '" data-r="' + w.id + '" style="' + box(M.x0 + M.rowW, y, M.end - M.x0 - M.rowW, 1) + ';--i:' + i + '"></i>' +
        rowButton(w, i, box(M.x0, y - M.pill / 2, M.rowW, M.pill));
      /* The light a row carries: from its name out to the farthest thing it may reach. */
      const far = RS.reduce(function (m, r, j) { const v = grant(w.id, r.id); return v === 'a' || v === 'h' ? j : m; }, -1);
      if (far >= 0) h += '<i class="ax-beam" data-r="' + w.id + '" style="' + box(M.x0 + M.rowW, y - 1.5, M.cx(far) - M.x0 - M.rowW, 3) + ';--i:' + i + '"><u></u></i>';
      RS.forEach(function (r, j) { h += crossing(w, r, i, j, box(M.cx(j) - 11, y - 11, 22, 22)); });
    });
    return h + '</div>';
  }

  /* Under 900 px there is no grid: one card per row, then what it can reach as chips. */
  function stack() {
    const group = function (title, list, from) {
      return '<div class="lab ax-lab">' + title + '</div>' + list.map(function (w, i) {
        return '<div class="ax-card">' + rowButton(w, from + i, '') + '<ul>' + D.resources.map(function (r) {
          const v = grant(w.id, r.id); if (!v) return '';
          return '<li class="ax-x ' + MARK[v] + '" aria-label="' + esc(r.name + ': ' + WORD[v]) + '" title="' + esc(w.name + ', ' + r.name + ': ' + WORD[v]) + '"><i></i>' + esc(r.name) + '</li>';
        }).join('') + '</ul></div>';
      }).join('');
    };
    return '<div class="ax">' + group('People', D.roles, 0) + group('Agents and apps', D.identities, D.roles.length) + '</div>';
  }

  Object.assign(App.routes.access, {
    geo: function (g) {
      if (g.compact) return g;
      const r = Math.round(Math.max(42, Math.min(56, g.W * 0.039)));
      g.ax = layout(g);
      g.orb = { x: Math.round(Math.max(116, g.W * 0.11)), y: Math.round(Math.min((g.ax.rowsY + g.ax.bottom) / 2, g.H - 240 - r)), r: r };
      g.top = 0; g.rx = 0; g.rw = g.W; g.bot = g.H;
      return g;
    },
    tiles: function () { return []; },
    head: function () {
      return '<div class="hrow"><h1>Access</h1>' + btn('Trail', 'trail', { icon: 'clock' }) + '</div>' +
        '<div class="legend ax-leg"><span class="lab"><i class="ax-key a"></i>Allowed</span><span class="lab"><i class="ax-key h"></i>Asks a person each time</span><span class="lab"><i class="ax-key b"></i>Blocked</span></div>' +
        '<p class="sub">People get a role from their Google Workspace group. Agents get a token made for one run. It ends with the run and is never shown.</p>';
    },
    right: function (g) {
      const sig = ['lattice', g.compact, g.W, g.H, S.role, DB.reqs.map(function (r) { return r.id; }).join()].join('|');
      return { sig: sig, html: g.compact ? stack() : lattice(g) };
    },
    live: function () {
      const root = App.$('right').querySelector('.ax'); if (!root) return;
      const l = lit(), open = S.panel && S.panel.kind === 'req' ? S.panel.id : null;
      root.classList.toggle('only', !!S.onlyHeld);
      root.querySelectorAll('.ax-beam[data-r="' + S.role + '"]').forEach(function (el) { el.classList.add('me'); });
      root.querySelectorAll('[data-r],[data-c]').forEach(function (el) {
        const r = el.dataset.r, c = el.dataset.c, onR = !!r && r === l.r, onC = !!c && c === l.c;
        /* A header only answers to its own axis. A crossing answers to both. */
        const off = r && c ? !!(l.r || l.c) && !onR && !onC : r ? !!l.r && !onR : !!l.c && !onC;
        el.classList.toggle('lit', onR || onC);
        el.classList.toggle('off', off);
        if (el.dataset.do && el.classList.contains('knock')) el.classList.toggle('on', el.dataset.do === 'req:' + open);
      });
    },
    strands: function (g) {
      const M = g.ax, B = [], l = lit();
      if (!M) return { bundles: B, arcs: [] };
      D.roles.concat(D.identities).forEach(function (w) {
        const y = M.ys[w.id], me = people(w) && w.id === S.role, hot = l.r === w.id, asks = DB.reqs.some(function (r) { return r.who === w.id; });
        const fade = l.r && !hot ? 0.4 : 1, strong = hot || asks || me;
        B.push({ a: App.orbP(g, M.x0, y), b: { x: M.x0 - 2, y: y, h: M.pill * 0.22 }, n: hot ? 9 : strong ? 6 : 3, key: 'AL' + w.id,
          col: asks ? 'amber' : 'ice', op: (hot ? 0.95 : me ? 0.75 : asks ? 0.6 : 0.24) * fade, w: 0.8, glow: strong && fade === 1,
          flow: hot ? 4 : me ? 2 : asks ? 2 : 0, dur: asks && !hot ? 4.8 : 3 });
      });
      return { bundles: B, arcs: [] };
    },
    cmd: function () {
      return { icon: 'search', cl: 'Hover a row or a column to light it', ph: 'Ask who can do what, or press ' + (App.MAC ? 'Cmd' : 'Ctrl') + ' K', small: 'Showing',
        big: S.onlyHeld ? 'Asks and blocks' : 'All crossings', quick: [] };
    },
    ctx: function () { S.onlyHeld = !S.onlyHeld; },
  });
})();
