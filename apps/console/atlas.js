/* Drawing for the factory console: the core (canvas), the strands of light (SVG), icons and tiny charts.
   No app state lives here. Loaded as window.Atlas. */
(function (root) {
  'use strict';
  const L = root.Logic;
  const TINT = { ice: [159, 194, 255], amber: [245, 181, 68], ember: [255, 122, 69], dim: [110, 128, 160] };
  const COL = { ice: '#DCE8FF', ice2: '#9FC2FF', warm: '#FFE2B0', amber: '#F5B544', ember: '#FF7A45', dim: '#62738F' };

  const P = {
    logo: '<circle cx="8" cy="8" r="2.8"/><ellipse cx="8" cy="8" rx="6.6" ry="2.5" transform="rotate(-24 8 8)"/>',
    live: '<path d="M1.5 8h3l1.5-4 3 8 1.5-4h4"/>', pulse: '<path d="M1.5 8h3l1.5-4 3 8 1.5-4h4"/>',
    inbox: '<path d="M2 9.5 4 3h8l2 6.5V13H2z"/><path d="M2 9.5h3.2l.8 1.7h4l.8-1.7H14"/>',
    doc: '<path d="M4 2h5.5L12 4.5V14H4z"/><path d="M9.5 2v2.5H12M6 8h4M6 10.5h4"/>',
    list: '<path d="M6 4h8M6 8h8M6 12h8M2.5 4h.6M2.5 8h.6M2.5 12h.6"/>',
    person: '<circle cx="8" cy="5.2" r="2.4"/><path d="M3 13.5c.6-2.6 2.6-3.9 5-3.9s4.4 1.3 5 3.9"/>',
    code: '<path d="m5.5 4.5-3.5 3.5 3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3 7 13"/>',
    check: '<circle cx="8" cy="8" r="6"/><path d="m5.3 8.2 1.9 1.9 3.6-4"/>',
    eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.9"/>',
    merge: '<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="8" r="1.5"/><path d="M4 5v6M4 5c0 2.2 2.5 3 6.5 3"/>',
    key: '<circle cx="5" cy="8" r="2.6"/><path d="M7.6 8H14M11.5 8v2.2M13.5 8v1.6"/>',
    chat: '<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>',
    bell: '<path d="M4 11V7.5a4 4 0 0 1 8 0V11l1 1.2H3z"/><path d="M6.8 14h2.4"/>',
    cloud: '<path d="M4.5 12.5a3 3 0 0 1-.3-6 4 4 0 0 1 7.7.8 2.6 2.6 0 0 1-.4 5.2z"/>',
    spark: '<path d="M8 1.8 9.4 6.6 14.2 8 9.4 9.4 8 14.2 6.6 9.4 1.8 8 6.6 6.6z"/>',
    plug: '<path d="M6 2v3M10 2v3M4.5 5h7v2.5a3.5 3.5 0 0 1-7 0zM8 11v3"/>',
    shield: '<path d="M8 1.8 13 3.6v4.2c0 3-2 5.2-5 6.4-3-1.2-5-3.4-5-6.4V3.6z"/>',
    lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1.2"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
    x: '<path d="m4 4 8 8M12 4l-8 8"/>', chev: '<path d="m6 3.5 4.5 4.5L6 12.5"/>', plus: '<path d="M8 3v10M3 8h10"/>',
    pause: '<path d="M5.5 3.5v9M10.5 3.5v9"/>', play: '<path d="M5 3.2v9.6L12.5 8z"/>', stop: '<rect x="4" y="4" width="8" height="8" rx="1"/>',
    hand: '<path d="M5.5 8.5V3.7a1 1 0 0 1 2 0V7.5m0-.4V2.9a1 1 0 0 1 2 0v4.6m0-.3V3.9a1 1 0 0 1 2 0v6c0 2.6-1.7 4.3-4.1 4.3-2 0-3.2-1-4.2-2.6L2.9 9.6a1 1 0 0 1 1.6-1.1l1 1.2"/>',
    clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.4 1.6"/>', search: '<circle cx="7" cy="7" r="4.2"/><path d="m10.2 10.2 3.3 3.3"/>',
    back: '<path d="M6 4 2.5 7.5 6 11M2.5 7.5H10a3.5 3.5 0 0 1 0 7H8"/>', out: '<path d="M9.5 3H13v10H9.5M9 8H2.5M5 5.5 2.5 8 5 10.5"/>',
    filter: '<path d="M2.5 4h11M4.5 8h7M6.5 12h3"/>', link: '<path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5"/>',
    ring: '<circle cx="8" cy="8" r="5.5"/>', group: '<circle cx="6" cy="6" r="2.1"/><circle cx="11.3" cy="7" r="1.6"/><path d="M2 13c.5-2.2 2-3.3 4-3.3s3.5 1.1 4 3.3M11 10c1.6 0 2.6.9 3 2.6"/>',
    bot: '<rect x="3" y="5.5" width="10" height="7.5" rx="2"/><path d="M8 5.5V3M6.2 9v1M9.8 9v1"/><circle cx="8" cy="2.4" r=".7"/>',
  };
  function ic(name, size) {
    const s = size || 14;
    return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.ring) + '</svg>';
  }

  /* A row of thin bars. vals are 0..1. The bar at index `now` is the bright one. */
  function bars(vals, now, cls) {
    let h = '<span class="bars ' + (cls || '') + '" aria-hidden="true">';
    for (let i = 0; i < vals.length; i++) h += '<i' + (i === now ? ' class="now"' : '') + ' style="height:' + Math.round(Math.max(0.06, Math.min(1, vals[i])) * 100) + '%"></i>';
    return h + '</span>';
  }
  function seeded(key, n, lo, hi) { const r = L.rng(L.hash(key)), out = []; for (let i = 0; i < n; i++) out.push(lo + r() * (hi - lo)); return out; }
  function spark(vals, tone, w, h) {
    w = w || 62; h = h || 16;
    const max = Math.max.apply(null, vals), min = Math.min.apply(null, vals), span = max - min || 1;
    const pts = vals.map(function (v, i) { return [(i / (vals.length - 1)) * (w - 4) + 1, h - 2 - ((v - min) / span) * (h - 5)]; });
    const d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const e = pts[pts.length - 1], c = COL[tone] || COL.ice2;
    return '<svg class="spk" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.1" stroke-linecap="round" opacity=".85"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="1.7" fill="' + c + '"/></svg>';
  }

  /* ---- strands ---- */
  const f = function (n) { return n.toFixed(1); };
  function bundlePaths(b) {
    const r = L.rng(L.hash(b.key)), out = [], dx = b.b.x - b.a.x, dy = b.b.y - b.a.y, len = Math.hypot(dx, dy) || 1, tan = b.a.t || b.b.t;
    const spread = b.spread == null ? Math.min(26, (tan ? len : Math.abs(dx)) * 0.13) : b.spread;
    for (let i = 0; i < b.n; i++) {
      const s = (r() - 0.5) * (b.a.h || 0) * 2, e = (r() - 0.5) * (b.b.h || 0) * 2, j1 = (r() - 0.5) * spread * 2, j2 = (r() - 0.5) * spread * 2;
      if (tan) {
        /* a.t = unit direction the strand leaves a in; b.t = unit direction it is travelling in when it reaches b. h spreads across that direction. */
        const ta = b.a.t || [dx / len, dy / len], tb = b.b.t || [dx / len, dy / len], k1 = len * (0.32 + r() * 0.16), k2 = len * (0.32 + r() * 0.16);
        const ax = b.a.x - ta[1] * s, ay = b.a.y + ta[0] * s, bx = b.b.x - tb[1] * e, by = b.b.y + tb[0] * e;
        out.push('M' + f(ax) + ',' + f(ay) + ' C' + f(ax + ta[0] * k1 - ta[1] * j1) + ',' + f(ay + ta[1] * k1 + ta[0] * j1) + ' ' + f(bx - tb[0] * k2 - tb[1] * j2) + ',' + f(by - tb[1] * k2 + tb[0] * j2) + ' ' + f(bx) + ',' + f(by));
        continue;
      }
      const c1 = b.a.x + dx * (0.36 + r() * 0.16), c2 = b.b.x - dx * (0.4 + r() * 0.16);
      out.push('M' + f(b.a.x) + ',' + f(b.a.y + s) + ' C' + f(c1) + ',' + f(b.a.y + s + j1) + ' ' + f(c2) + ',' + f(b.b.y + e + j2) + ' ' + f(b.b.x) + ',' + f(b.b.y + e));
    }
    return out;
  }
  /* bundles: [{a:{x,y,h}, b:{x,y,h}, n, key, col, op, w, glow, flow, dur, rev, fade:[x1,x2]}], arcs: [{d, col}] */
  function drawStrands(els, W, H, bundles, arcs, animate) {
    let line = '', glow = '', flow = '', defs = '', gi = 0;
    bundles.forEach(function (b, bi) {
      const paths = bundlePaths(b), delay = (animate ? 120 + bi * 22 : 0);
      paths.forEach(function (d, i) {
        const col = b.col === 'ice' ? (i % 5 === 3 ? '#FFB27A' : i % 3 === 2 ? COL.warm : i % 2 ? COL.ice2 : COL.ice) : (COL[b.col] || COL.dim);
        let stroke = col;
        if (b.fade) { const id = 'fd' + (gi++); defs += '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + b.fade[0] + '" y1="0" x2="' + b.fade[1] + '" y2="0"><stop offset="0" stop-color="' + col + '"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient>'; stroke = 'url(#' + id + ')'; }
        line += '<path pathLength="1" d="' + d + '" stroke="' + stroke + '" stroke-opacity="' + (b.op * (0.7 + 0.3 * ((i * 7) % 5) / 4)).toFixed(2) + '" stroke-width="' + (b.w || 0.8) + '" style="animation-delay:' + delay + 'ms"/>';
        if (b.glow && i % 2 === 0) glow += '<path d="' + d + '" stroke="' + col + '" stroke-opacity="' + Math.min(1, b.op).toFixed(2) + '" stroke-width="3.2"/>';
        if (i < (b.flow || 0)) {
          const dur = (b.dur || 3) * (0.8 + ((i * 13) % 7) / 10);
          flow += '<path pathLength="100" d="' + d + '" stroke="' + (b.col === 'ice' ? '#FFFFFF' : col) + '" stroke-width="1.5" style="animation-duration:' + dur.toFixed(2) + 's;animation-delay:-' + ((i * 0.83 + bi * 0.37) % dur).toFixed(2) + 's' + (b.rev && i % 2 ? ';animation-direction:reverse' : '') + '"/>';
        }
      });
    });
    (arcs || []).forEach(function (a) {
      line += '<path class="arc" pathLength="1" d="' + a.d + '" stroke="' + (COL[a.col] || COL.ember) + '" stroke-width="1.6" stroke-dasharray="1"/>';
      glow += '<path d="' + a.d + '" stroke="' + (COL[a.col] || COL.ember) + '" stroke-width="4"/>';
    });
    const vb = '0 0 ' + W + ' ' + H;
    [els.line, els.glow, els.flow].forEach(function (el) { el.setAttribute('viewBox', vb); });
    els.line.innerHTML = '<defs>' + defs + '</defs>' + line;
    els.glow.innerHTML = glow;
    els.flow.innerHTML = flow;
    els.line.classList.toggle('draw', !!animate);
    if (animate) { clearTimeout(els.line._t); els.line._t = setTimeout(function () { els.line.classList.remove('draw'); }, 1700); }
    return bundles.length;
  }

  /* ---- the core ---- */
  function Orb(cv) {
    const ctx = cv.getContext('2d'), pts = [], r = L.rng(7);
    for (let i = 0; i < 340; i++) {
      const u = r() * 2 - 1, th = r() * 6.283, rad = Math.cbrt(r()) * 0.93, s = Math.sqrt(1 - u * u);
      pts.push({ x: rad * s * Math.cos(th), y: rad * u, z: rad * s * Math.sin(th), w: r() < 0.24, s: 0.35 + r() * 1.25, p: r() * 6.283 });
    }
    let R = 80, dpr = 1, tint = TINT.ice.slice(), want = TINT.ice, ripples = [], cx = 0, cy = 0;
    function place(x, y, rad, inFlow) {
      R = rad; dpr = Math.min(2, root.devicePixelRatio || 1);
      const w = Math.round(R * 5.2), h = Math.round(R * 3.9);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      cv.style.left = inFlow ? '' : (x - w / 2) + 'px'; cv.style.top = inFlow ? '' : (y - h / 2) + 'px';
      cv.width = w * dpr; cv.height = h * dpr; cx = cv.width / 2; cy = cv.height / 2;
    }
    function ring(time, front, c) {
      const rr = R * dpr, a0 = front ? 0 : Math.PI, a1 = front ? Math.PI : Math.PI * 2;
      ctx.save(); ctx.lineWidth = 1 * dpr;
      ctx.strokeStyle = 'rgba(' + c + ',' + (front ? 0.62 : 0.28) + ')';
      ctx.beginPath(); ctx.ellipse(cx, cy, rr * 1.74, rr * 0.4, -0.2, a0, a1); ctx.stroke();
      ctx.setLineDash([1.5 * dpr, 5 * dpr]); ctx.strokeStyle = 'rgba(' + c + ',' + (front ? 0.3 : 0.14) + ')';
      ctx.beginPath(); ctx.ellipse(cx, cy, rr * 2.05, rr * 0.52, -0.2, a0, a1); ctx.stroke(); ctx.setLineDash([]);
      const an = (time * 0.00045) % 6.283;
      if ((Math.sin(an) > 0) === front) {
        const ex = Math.cos(an) * rr * 1.74, ey = Math.sin(an) * rr * 0.4, co = Math.cos(-0.2), si = Math.sin(-0.2);
        ctx.shadowColor = 'rgba(' + c + ',1)'; ctx.shadowBlur = 10 * dpr; ctx.fillStyle = 'rgba(240,246,255,.95)';
        ctx.beginPath(); ctx.arc(cx + ex * co - ey * si, cy + ex * si + ey * co, 1.8 * dpr, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }
    function draw(time, still) {
      for (let i = 0; i < 3; i++) tint[i] += (want[i] - tint[i]) * (still ? 1 : 0.06);
      const w = cv.width, h = cv.height, rr = R * dpr, c = (tint[0] | 0) + ',' + (tint[1] | 0) + ',' + (tint[2] | 0);
      if (!w) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
      let g = ctx.createRadialGradient(cx, cy, rr * 0.6, cx, cy, rr * 1.9);
      g.addColorStop(0, 'rgba(' + c + ',.42)'); g.addColorStop(0.45, 'rgba(' + c + ',.12)'); g.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ring(time, false, c);
      g = ctx.createRadialGradient(cx - rr * 0.36, cy - rr * 0.42, rr * 0.05, cx, cy, rr);
      g.addColorStop(0, 'rgba(226,238,255,.50)'); g.addColorStop(0.4, 'rgba(' + c + ',.26)'); g.addColorStop(0.82, 'rgba(22,34,58,.70)'); g.addColorStop(1, 'rgba(10,16,30,.88)');
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.283); ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rr * 0.985, 0, 6.283); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      const a = time * 0.00017, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(0.42), sb = Math.sin(0.42);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], x1 = p.x * ca + p.z * sa, z1 = -p.x * sa + p.z * ca, y1 = p.y * cb - z1 * sb, z2 = p.y * sb + z1 * cb;
        const tw = 0.55 + 0.45 * Math.sin(time * 0.0013 + p.p), dep = (z2 + 1) / 2, al = (0.22 + 0.78 * dep) * tw;
        ctx.fillStyle = p.w ? 'rgba(255,214,150,' + (al * 0.9).toFixed(3) + ')' : 'rgba(' + c + ',' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(cx + x1 * rr, cy + y1 * rr, p.s * dpr * (0.65 + 0.55 * dep), 0, 6.283); ctx.fill();
      }
      g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr * 0.6); g.addColorStop(0, 'rgba(' + c + ',.26)'); g.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = g; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
      ctx.restore();
      ctx.lineWidth = 1.3 * dpr; ctx.strokeStyle = 'rgba(' + c + ',.62)'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.283); ctx.stroke();
      ctx.save(); ctx.shadowColor = 'rgba(' + c + ',.95)'; ctx.shadowBlur = 12 * dpr; ctx.lineWidth = 1.7 * dpr;
      ctx.strokeStyle = 'rgba(242,247,255,.88)'; ctx.beginPath(); ctx.arc(cx, cy, rr, -2.55, -1.05); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + c + ',.8)'; ctx.beginPath(); ctx.arc(cx, cy, rr, -0.5, 0.62); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(cx - rr * 0.42, cy - rr * 0.5); ctx.rotate(-0.6); ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.3, rr * 0.13, 0, 0, 6.283); ctx.fill(); ctx.restore();
      ring(time, true, c);
      for (let i = ripples.length - 1; i >= 0; i--) {
        const k = (time - ripples[i]) / 1100;
        if (k > 1 || still) { ripples.splice(i, 1); continue; }
        ctx.lineWidth = 1.4 * dpr; ctx.strokeStyle = 'rgba(' + c + ',' + (0.55 * (1 - k)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(cx, cy, rr * (1 + k * 0.75), 0, 6.283); ctx.stroke();
      }
    }
    return { place: place, draw: draw, setTint: function (n) { want = TINT[n] || TINT.ice; }, pulse: function (time) { ripples.push(time); } };
  }

  /* Still dust and two faint arcs behind everything. Drawn once per size. */
  function dust(cv, W, H) {
    const dpr = Math.min(2, root.devicePixelRatio || 1), ctx = cv.getContext('2d'), r = L.rng(11);
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    for (let i = 0; i < 170; i++) { ctx.fillStyle = 'rgba(200,218,255,' + (0.04 + r() * 0.26).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(r() * W, r() * H, 0.4 + r() * 0.9, 0, 6.283); ctx.fill(); }
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(150,180,235,.055)';
    ctx.beginPath(); ctx.ellipse(W * 0.2, H * 0.48, W * 0.42, H * 0.62, -0.25, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,100,.04)'; ctx.beginPath(); ctx.ellipse(W * 0.78, H * 1.02, W * 0.5, H * 0.4, 0.12, 0, 6.283); ctx.stroke();
  }

  root.Atlas = { ic: ic, bars: bars, seeded: seeded, spark: spark, drawStrands: drawStrands, bundlePaths: bundlePaths, Orb: Orb, dust: dust, COL: COL };
})(typeof self !== 'undefined' ? self : this);
