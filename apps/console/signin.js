/* Sign-in: "the gate". A core in the middle, four arcs around it (the four checks), the sign-in text under it,
   and the five roles in a row. It overrides the route object from screens.js; App.DO.signin is left as it is. */
(function () {
  'use strict';
  const App = window.App, S = App.S, D = App.D, esc = App.esc, ic = App.ic, swap = App.swap;
  const CHECKS = [['Identity', 188, 262, -1, -1, 'Who Google says you are'], ['Domain', 278, 352, 1, -1, 'Where your account is from'],
    ['Groups', 8, 82, 1, 1, 'The factory groups you are in'], ['Role', 98, 172, -1, 1, 'What you may do here']];
  const clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  const f = function (n) { return Math.round(n * 10) / 10; };

  /* The sentences are the ones screens.js writes for each check. Read them from there, so there is one copy. */
  function sentences(si) {
    if (!si.step) return [];
    const t = document.createElement('template');
    t.innerHTML = App.siRows(si);
    return Array.prototype.map.call(t.content.querySelectorAll('li span'), function (n) { return n.textContent; });
  }
  function message(si) {
    if (si.fail === 'domain') return ['ember', 'lock', 'This factory only lets in accounts from acme.example. Sign in with your work account.'];
    if (si.fail === 'denied') return ['ember', 'lock', 'Google knows you, but you are in no factory group. Ask an admin to add you to factory-viewers.'];
    if (S.auth === 'expired' && !si.step) return ['amber', 'clock', 'Your session ended after 8 hours. Your runs kept going while you were away.'];
    if (si.msg && !si.step) return ['amber', 'out', si.msg];
    return null;
  }

  function ring(R, compact) {
    const half = R + 26, pt = function (deg, rad) { const a = deg * Math.PI / 180; return f(rad * Math.cos(a)) + ' ' + f(rad * Math.sin(a)); };
    let defs = '', arcs = '';
    CHECKS.forEach(function (c, i) {
      const d = 'M' + pt(c[1], R) + ' A' + R + ' ' + R + ' 0 0 1 ' + pt(c[2], R);
      const y = c[4] * R * 0.64, lead = compact ? '' : '<path class="sg-lead" d="M' + f(c[3] * R * 0.768) + ' ' + f(y) + ' H' + c[3] * (R + 15) + '"/><circle class="sg-node" cx="' + f(c[3] * R * 0.768) + '" cy="' + f(y) + '" r="2.6"/>';
      defs += '<mask id="sgm' + i + '" maskUnits="userSpaceOnUse" x="' + -half + '" y="' + -half + '" width="' + 2 * half + '" height="' + 2 * half + '"><path class="sg-wipe" style="--i:' + i + '" pathLength="100" d="' + d + '"/></mask>';
      arcs += '<g class="sg-arc a' + i + '" data-arc="' + i + '"><path class="sg-band" d="' + d + '"/><path class="sg-base" mask="url(#sgm' + i + ')" d="' + d + '"/><path class="sg-halo" pathLength="100" d="' + d + '"/><path class="sg-lit" pathLength="100" d="' + d + '"/><path class="sg-scan" pathLength="100" d="' + d + '"/>' + lead + '</g>';
    });
    return '<svg class="sg-ring" viewBox="' + -half + ' ' + -half + ' ' + 2 * half + ' ' + 2 * half + '" width="' + 2 * half + '" height="' + 2 * half + '" aria-hidden="true" focusable="false"><defs>' + defs + '</defs>' +
      '<circle class="sg-ticks" r="' + (R - 11) + '"/><circle class="sg-outer" r="' + (R + 11) + '"/><circle class="sg-burst" r="' + R + '"/>' + arcs + '</svg>';
  }

  Object.assign(App.routes['sign-in'], {
    hover: true,
    geo: function (g) {
      g.top = 0; g.bot = g.H; g.rx = 0; g.rw = g.W;
      const r = g.compact ? 58 : Math.round(clamp(104 * Math.min(g.W / 1440, g.H / 900), 64, 104));
      g.orb = { x: Math.round(g.W / 2), y: Math.round(g.H * (g.H < 760 ? 0.33 : 0.355)), r: r };
      return g;
    },
    tiles: function () { return []; },
    cap: function () { return ['', '']; },
    right: function (g) {
      const c = g.compact, R = g.orb.r + (g.compact ? 40 : 46), x = g.orb.x, y = g.orb.y, lw = Math.min(270, x - R - 44);
      let h = '<div class="sg" style="--R:' + R + 'px">';
      h += '<div class="sg-gate"' + (c ? '' : ' style="left:' + x + 'px;top:' + y + 'px"') + '>' + ring(R, c) + '</div>';
      h += '<ol class="sg-checks" aria-label="Sign-in checks" aria-live="polite">';
      CHECKS.forEach(function (k, i) {
        const pos = c ? '' : ' style="' + (k[3] < 0 ? 'right:' + (g.W - x + R + 22) : 'left:' + (x + R + 22)) + 'px;top:' + Math.round(y + k[4] * R * 0.64) + 'px;width:' + lw + 'px"';
        h += '<li class="sg-ck ' + (k[3] < 0 ? 'l' : 'r') + '" data-ck="' + i + '"' + pos + '><small>' + k[0] + '</small><span class="sg-res"></span><span class="sg-sr"></span></li>';
      });
      h += '</ol>';
      h += '<div class="sg-body"' + (c ? '' : ' style="top:' + (y + R + (g.H < 760 ? 6 : 16)) + 'px"') + '><div class="sg-copy">' +
        '<div class="lab sg-rise" style="--d:0">Factory console · acme</div><h1 class="sg-rise" style="--d:1"></h1>' +
        '<p class="sg-line sg-rise" style="--d:2">Your Google Workspace account decides what you may do here. Google does the sign-in, so the factory never sees a password.</p></div>' +
        '<p class="sg-msg none" role="status"></p>' +
        '<div class="sg-act sg-rise" style="--d:3"><button type="button" class="btn pri sg-go" data-do="signin" data-hover="go"></button></div>' +
        '<div class="sg-notes sg-rise" style="--d:4"><span class="lab">acme.example accounts only</span><span class="lab">A session lasts 8 hours</span></div>' +
        '<ul class="sg-roles" aria-label="Roles a Workspace group can give you">';
      D.roles.forEach(function (r, i) {
        h += '<li class="sg-role sg-rise" style="--d:' + (5 + i * 0.6) + '" data-role="' + r.id + '"><span class="sg-nm"><b>' + esc(r.name) + '</b><em>you</em></span><small>' + esc(r.group) + '</small></li>';
      });
      h += '</ul></div></div>';
      return { sig: 'gate|' + g.W + 'x' + g.H + '|' + c, html: h };
    },
    live: function () {
      const root = App.$('right').querySelector('.sg'); if (!root) return;
      const si = App.siState(), res = sentences(si), bad = si.fail ? si.step - 1 : -1;
      const expired = S.auth === 'expired';
      root.classList.toggle('busy', !!si.busy);
      root.classList.toggle('ok', !!si.ok);
      root.classList.toggle('bad', !!si.fail);
      root.classList.toggle('expired', expired && !si.step);
      for (let i = 0; i < 4; i++) {
        const st = i === bad ? 'fail' : i < si.step ? 'pass' : si.busy && i === si.step ? 'next' : 'idle';
        const arc = root.querySelector('[data-arc="' + i + '"]'), ck = root.querySelector('[data-ck="' + i + '"]');
        [arc, ck].forEach(function (el) { ['pass', 'fail', 'next', 'idle'].forEach(function (s) { el.classList.toggle(s, s === st); }); });
        const txt = ck.querySelector('.sg-res'), want = i < si.step ? res[i] || '' : CHECKS[i][5];
        if (txt.textContent !== want) txt.textContent = want;
        const sr = ck.querySelector('.sg-sr'), word = { pass: 'passed', fail: 'failed', next: 'checking now', idle: 'not checked yet' }[st];
        if (sr.textContent !== word) sr.textContent = word;
      }
      const h1 = root.querySelector('h1'), title = expired ? 'Sign in again' : 'Sign in to the factory';
      if (h1.textContent !== title) h1.textContent = title;
      const m = message(si), box = root.querySelector('.sg-msg');
      if (m) {
        swap(box, ic(m[1], 14) + '<span>' + esc(m[2]) + '</span>');
        box.className = 'sg-msg ' + m[0];
      } else if (!box.classList.contains('none')) box.classList.add('gone'); /* keeps its height, so the button does not jump */
      const b = root.querySelector('.sg-go');
      swap(b, si.busy ? '<i class="spin"></i>Waiting for Google' : si.ok ? 'Opening the factory' : si.fail ? 'Try another Google account' : ic('key', 15) + 'Continue with Google');
      if (si.busy || si.ok) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      root.querySelectorAll('[data-role]').forEach(function (el) {
        const you = !!si.ok && el.dataset.role === S.role;
        el.classList.toggle('you', you);
        if (you) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
      });
    },
    strands: function (g) {
      const si = App.siState(), B = [], R = g.orb.r, x = g.orb.x, y = g.orb.y, hot = S.hover === 'go' && !si.busy && !si.ok;
      const col = si.fail ? 'ember' : S.auth === 'expired' && !si.step ? 'amber' : 'ice', fast = si.busy || si.ok;
      [-1, 1].forEach(function (side) {
        const edge = side < 0 ? -30 : g.W + 30, end = { x: x + side * R * 0.96, y: y, h: R * 0.16 };
        B.push({ a: { x: edge, y: y + side * 34, h: g.H * 0.2 }, b: end, n: fast ? 15 : 11, key: 'gate' + side, col: col, op: fast ? 0.85 : hot ? 0.72 : 0.44, w: 0.8, glow: true,
          flow: si.busy ? 9 : si.ok ? 7 : si.fail ? 2 : hot ? 6 : 3, dur: si.busy ? 1.25 : si.ok ? 0.9 : hot ? 3 : 6.5 });
        B.push({ a: { x: edge, y: y - side * g.H * 0.2, h: g.H * 0.1 }, b: { x: end.x, y: y, h: R * 0.1 }, n: 5, key: 'far' + side, col: col === 'ice' ? 'dim' : col, op: fast ? 0.55 : 0.3, w: 0.7, flow: fast ? 3 : 1, dur: fast ? 1.8 : 9 });
      });
      const pill = si.ok && App.$('right').querySelector('.sg-role[data-role="' + S.role + '"]');
      if (pill) {
        const p = pill.getBoundingClientRect(), a = App.$('app').getBoundingClientRect();
        B.push({ a: { x: x, y: y + R * 0.97, h: 5, t: [0, 1] }, b: { x: p.left - a.left + p.width / 2, y: p.top - a.top, h: p.width * 0.12, t: [0, 1] }, n: 11, key: 'you', col: 'ice', op: 1, w: 1, glow: true, flow: 8, dur: 0.8 });
      }
      return { bundles: B, arcs: [] };
    },
  });
})();
