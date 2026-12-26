// The hero opening: dots gather into a twin-engine airliner, climbing, drawn as a halftone on a canvas. Every dot is
// one cell of the finished picture, and on load the dots gather into place over about two seconds; dot size carries
// the shading. Then it rests; only the cursor and scroll move it. The first scroll carries the opening on: the
// airliner climbs along its nose, then its dots pour down into the project tiles below and settle as a halftone of
// each tile's picture, and the real tiles fade in over them. In the footer the same airliner crosses once along the
// big name. With reduced motion the finished picture is drawn once and the tiles are simply there. The canvases are
// aria-hidden; the headline, buttons, pass and tiles are ordinary HTML and never wait for this script.
(() => {
  const root = document.documentElement, hero = document.querySelector(".hero"), cv = hero?.querySelector(".hero-canvas");
  if (!cv) return;
  const ctx = cv.getContext("2d"), art = hero.querySelector(".hero-art");
  const orb = document.querySelector("#projects"), tiles = orb ? [...orb.querySelectorAll(".orb-ring li")] : [];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const END = 2.2;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const out3 = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const damp = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- the airliner as a cloud of surface points ----------
  // Model space: x from tail (-0.5) to nose (+0.5), y up, z across the wings. Each sample is
  // [x, y, z, nx, ny, nz, kind], kind 0 skin, 1 window, 2 fin, 3 intake.
  const model = (q) => {
    const S = [], R = 0.056, add = (x, y, z, nx, ny, nz, k) => { const l = Math.hypot(nx, ny, nz) || 1; S.push(x, y, z, nx / l, ny / l, nz / l, k); };
    const rad = (x) => x > 0.34 ? R * Math.pow(Math.max(0, 1 - Math.pow((x - 0.34) / 0.16, 2.2)), 0.5)
      : x < -0.2 ? R * (1 - 0.8 * Math.pow((-0.2 - x) / 0.3, 1.2)) : R;
    const cy = (x) => x > 0.34 ? -0.3 * R * Math.pow((x - 0.34) / 0.16, 2) : x < -0.2 ? (R - rad(x)) * 0.9 : 0;
    const NX = Math.round(620 * q), NT = Math.round(220 * q);
    for (let i = 0; i <= NX; i++) {
      const x = -0.5 + i / NX, r = rad(x), c = cy(x), dr = (rad(x + 0.002) - rad(x - 0.002)) / 0.004;
      for (let j = 0; j < NT; j++) {
        const t = (j / NT) * 6.2832, co = Math.cos(t), si = Math.sin(t);
        let k = 0;
        if (x > -0.22 && x < 0.32 && co > 0.18 && co < 0.42 && Math.abs(si) > 0.6 && ((x + 1) / 0.019) % 1 < 0.5) k = 1;
        if (x > 0.405 && x < 0.448 && co > 0.3 && co < 0.72 && Math.abs(si) > 0.3) k = 1;
        add(x, c + r * co, r * si, -dr, co, si, k);
      }
    }
    // A thin swept surface: root and tip leading-edge x, chords, spanwise z range, base y, dihedral and thickness.
    const surface = (xr, cr, xt, ct, z0, z1, y0, dih, th, k, NU, NV) => {
      for (const side of [-1, 1]) for (let a = 0; a <= NU; a++) for (let b = 0; b <= NV; b++) {
        const u = a / NU, v = b / NV, ch = cr + (ct - cr) * u, x = xr + (xt - xr) * u - v * ch, z = side * (z0 + (z1 - z0) * u);
        const y = y0 + (z1 - z0) * u * Math.tan(dih), h = ch * th * 2.6 * Math.sqrt(v) * (1 - v), fx = (0.3 - v) * 0.9;
        add(x, y + h, z, fx, 1, -side * Math.tan(dih), k);
        add(x, y - h, z, fx, -1, side * Math.tan(dih), k);
      }
    };
    surface(0.08, 0.21, -0.17, 0.06, 0.03, 0.5, -0.034, 0.09, 0.05, 0, Math.round(300 * q), Math.round(110 * q));
    surface(-0.33, 0.105, -0.445, 0.045, 0.01, 0.18, 0.02, 0.1, 0.04, 0, Math.round(120 * q), Math.round(60 * q));
    // The fin, standing on the tail.
    const NU = Math.round(130 * q), NV = Math.round(90 * q);
    for (let a = 0; a <= NU; a++) for (let b = 0; b <= NV; b++) {
      const u = a / NU, v = b / NV, ch = 0.15 + (0.065 - 0.15) * u, x = -0.3 - 0.16 * u - v * ch, y = R * 0.85 + 0.19 * u, h = ch * 0.05 * 2.6 * Math.sqrt(v) * (1 - v);
      add(x, y, h, (0.3 - v) * 0.9, 0, 1, 2);
      add(x, y, -h, (0.3 - v) * 0.9, 0, -1, 2);
    }
    // Two engines under the wings, with a dark intake at the front, and a pylon up to the wing.
    for (const side of [-1, 1]) {
      const ez = side * 0.17, ey = -0.072, x0 = 0.125, L = 0.135;
      for (let i = 0; i <= Math.round(150 * q); i++) {
        const s = i / Math.round(150 * q), x = x0 - s * L, r = 0.03 * (1 - 0.28 * s * s) * (s < 0.06 ? 0.93 + s : 1), dr = 0.03 * 0.56 * s / L;
        for (let j = 0; j < Math.round(110 * q); j++) {
          const t = (j / Math.round(110 * q)) * 6.2832, co = Math.cos(t), si = Math.sin(t);
          add(x, ey + r * co, ez + r * si, dr, co, si, 0);
        }
      }
      for (let i = 0; i <= Math.round(40 * q); i++) for (let j = 0; j < Math.round(90 * q); j++) {
        const rr = 0.027 * i / Math.round(40 * q), t = (j / Math.round(90 * q)) * 6.2832;
        add(x0 + 0.002, ey + rr * Math.cos(t), ez + rr * Math.sin(t), 1, 0, 0, 3);
      }
      for (let a = 0; a <= Math.round(40 * q); a++) for (let b = 0; b <= Math.round(30 * q); b++) {
        const u = a / Math.round(40 * q), v = b / Math.round(30 * q);
        add(0.07 - u * 0.09, ey + 0.026 + v * 0.03, ez, 0, 0, 1, 0);
        add(0.07 - u * 0.09, ey + 0.026 + v * 0.03, ez, 0, 0, -1, 0);
      }
    }
    return S;
  };
  // 3x3 rotations, row-major.
  const mul = (A, B) => A.map((_, i) => { const r = i - (i % 3), c = i % 3; return A[r] * B[c] + A[r + 1] * B[c + 3] + A[r + 2] * B[c + 6]; });
  const rx = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
  const ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
  const rz = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
  // Climbing: nose up and to the right, banked a little, turned three-quarters toward the viewer, seen from above.
  const BASE = mul(rz(0.2), mul(rx(0.8), mul(ry(-0.62), mul(rx(-0.25), rz(0.5)))));
  const LIGHT = (() => { const l = [-0.45, 0.55, 0.7], n = Math.hypot(...l); return l.map((v) => v / n); })();
  const F = 3.2; // perspective, in plane lengths

  // ---------- shared state ----------
  let lastArrive = "", W = 0, H = 0, VW = 0, VH = 0, dpr = 1, key = "", dots = [], cell = 5, scale = 1, plane = null, cards = null;
  let recolour = 0, dirty = false, started = false, t0 = -1, t = 0, yaw = 0, pitch = 0, tyaw = 0, tpitch = 0, raf = 0, visible = true, lastNow = 0;

  // A dot: rest position (x, y), gather path, and its 3D point, normal and kind.
  const gatherFrom = (d, cx, cy, spread, minX) => {
    const k = rand(), dx = d.x - cx, dy = d.y - cy;
    d.k = k; d.delay = 0.08 + 0.5 * rand() * 0.6 + 0.3 * Math.min(1, Math.hypot(dx, dy) / spread);
    d.ox = dx * (0.8 + 1.1 * k) + (rand() - 0.5) * spread * 0.35; d.oy = dy * (0.8 + 1.1 * k) + (rand() - 0.5) * spread * 0.35;
    if (d.x + d.ox < minX) d.ox = minX - d.x + rand() * 30;
    d.curl = (rand() - 0.5) * 1.4;
    d.j = rand() - 0.5;
  };

  const buildA = () => {
    const box = art.getBoundingClientRect(), hb = hero.getBoundingClientRect();
    // The frame: the art column, and on wide screens out into the right margin, so the plane is large.
    const narrow = W < 960, fx = box.left - hb.left - (narrow ? 0 : box.width * 0.04);
    const fw = narrow ? box.width : Math.min(W - fx - 16, box.width * 1.3), fh = box.width * (narrow ? 0.6 : 0.66), fy = box.top - hb.top - (narrow ? 0 : box.width * 0.06);
    cell = 4;
    // Fit the projected model into the frame, then rasterise it with a depth buffer at one sample per cell.
    const q = clamp(fw / 900, 0.45, 1.2);
    seed = 11;
    const S = model(q), n = S.length / 7, P = new Float32Array(n * 3);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const o = i * 7, X = BASE[0] * S[o] + BASE[1] * S[o + 1] + BASE[2] * S[o + 2], Y = BASE[3] * S[o] + BASE[4] * S[o + 1] + BASE[5] * S[o + 2], Z = BASE[6] * S[o] + BASE[7] * S[o + 1] + BASE[8] * S[o + 2];
      const p = F / (F - Z);
      P[i * 3] = X * p; P[i * 3 + 1] = -Y * p; P[i * 3 + 2] = Z;
      if (X * p < x0) x0 = X * p; if (X * p > x1) x1 = X * p; if (-Y * p < y0) y0 = -Y * p; if (-Y * p > y1) y1 = -Y * p;
    }
    scale = Math.min(fw / (x1 - x0), fh / (y1 - y0));
    const ox = fx + (fw - (x1 - x0) * scale) / 2 - x0 * scale, oy = fy + (fh - (y1 - y0) * scale) / 2 - y0 * scale;
    const GW = Math.ceil(W / cell) + 1, GH = Math.ceil(H / cell) + 1, depth = new Float32Array(GW * GH).fill(-1e9), who = new Int32Array(GW * GH).fill(-1);
    for (let i = 0; i < n; i++) {
      const gx = Math.floor((ox + P[i * 3] * scale) / cell), gy = Math.floor((oy + P[i * 3 + 1] * scale) / cell);
      if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue;
      const g = gy * GW + gx;
      if (P[i * 3 + 2] > depth[g]) { depth[g] = P[i * 3 + 2]; who[g] = i; }
    }
    dots = [];
    const cx = ox + ((x0 + x1) / 2) * scale, cyy = oy + ((y0 + y1) / 2) * scale;
    for (let g = 0; g < who.length; g++) {
      const i = who[g];
      if (i < 0) continue;
      const o = i * 7, d = { x: (g % GW) * cell + cell / 2, y: Math.floor(g / GW) * cell + cell / 2, p: [S[o], S[o + 1], S[o + 2]], nm: [S[o + 3], S[o + 4], S[o + 5]], kind: S[o + 6] };
      gatherFrom(d, cx, cyy, fw * 0.5, narrow ? -40 : box.left - hb.left - 24);
      dots.push(d);
    }
    // The way the nose points on screen: the dots leave along it on scroll.
    const tip = (v) => { const X = BASE[0] * v + 0, Y = BASE[3] * v, Z = BASE[6] * v, p = F / (F - Z); return [X * p, -Y * p]; };
    const [ax, ay] = tip(-0.5), [bx, by] = tip(0.5), len = Math.hypot(bx - ax, by - ay);
    plane = { fw, dir: [(bx - ax) / len, (by - ay) / len] };
  };

  const build = () => {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2); W = Math.round(r.width); H = Math.round(r.height);
    // With motion the canvas is fixed to the screen, so the dots can leave the hero for the projects below.
    const flow = !still;
    VW = flow ? innerWidth : W; VH = flow ? innerHeight : H;
    const k = W + "x" + H + "/" + VW + "x" + VH + root.dataset.theme;
    if (k === key) return;
    key = k; cards = null;
    cv.width = VW * dpr; cv.height = VH * dpr;
    buildA();
  };

  // Where each dot lands: a cell of the picture of one of the tiles in view once the projects reach the top of the
  // screen. A tile gets dots in proportion to its size and how clearly it shows, and they keep the picture's tone.
  // Each tile picture's tone at 64 samples across, shrunk off the main thread once the page is idle.
  const tones = new Map();
  const prepTones = () => tiles.forEach(async (li) => {
    const img = li.querySelector(".shot img");
    try {
      if (!img || tones.has(img)) return;
      await img.decode();
      const w = 64, h = Math.max(2, Math.round(64 * img.naturalHeight / img.naturalWidth));
      const b = await createImageBitmap(img, { resizeWidth: w, resizeHeight: h, resizeQuality: "medium" });
      const x = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close();
      tones.set(img, { w, h, d: x.getImageData(0, 0, w, h).data });
    } catch {}
  });
  const assign = () => {
    const off = orb.getBoundingClientRect().top, list = [];
    tiles.forEach((li) => {
      const s = li.querySelector(".shot"), r = s.getBoundingClientRect();
      if (r.top - off < innerHeight - 60 && r.width > 20) list.push({ s, r, img: s.querySelector("img") });
    });
    // One spacing for every tile, chosen so there is about one landing cell per dot.
    const area = list.reduce((a, c) => a + c.r.width * c.r.height, 0), step = clamp(Math.sqrt(area / dots.length), 3.5, 8), T = [];
    list.forEach((c, ci) => {
      const cols = Math.max(2, Math.round(c.r.width / step)), rows = Math.max(2, Math.round(c.r.height / step));
      c.cols = cols;
      // The picture's tone, one sample per cell: bigger dots where it is lighter (the projects band is dark).
      // Read from a small copy made ahead of time (see tones below), so landing costs no image work mid-scroll.
      const tn = c.img && tones.get(c.img);
      for (let i = 0; i < cols * rows; i++) {
        const gx = i % cols, gy = Math.floor(i / cols);
        let L = 0.4;
        if (tn) { const o = (Math.floor((gy + 0.5) / rows * tn.h) * tn.w + Math.floor((gx + 0.5) / cols * tn.w)) * 4; L = (tn.d[o] * 0.3 + tn.d[o + 1] * 0.59 + tn.d[o + 2] * 0.11) / 255; }
        const u = (gx + 0.5) / cols, v = (gy + 0.5) / rows;
        T.push({ c: ci, u, v, r: 0.2 + 0.7 * L, key: c.r.left + u * c.r.width + 0.3 * (c.r.top + v * c.r.height) });
      }
    });
    // Neighbours stay neighbours: dots and landing cells are matched in the same left-to-right order. With more
    // cells than dots some cells stay empty; with fewer, some dots share a cell.
    T.sort((a, b) => a.key - b.key);
    const order = dots.map((d, i) => i).sort((i, j) => (dots[i].x + 0.3 * dots[i].y) - (dots[j].x + 0.3 * dots[j].y));
    let n0 = 1e9, n1 = -1e9;
    for (const d of dots) { const v = d.x * plane.dir[0] + d.y * plane.dir[1]; d.along = v; if (v < n0) n0 = v; if (v > n1) n1 = v; }
    order.forEach((di, k) => { const d = dots[di]; d.t = T[Math.floor(k * T.length / dots.length)]; d.ord = 0.75 * (n1 - d.along) / Math.max(1, n1 - n0) + 0.25 * d.k; });
    cards = list;
  };

  const ink = () => getComputedStyle(root).getPropertyValue("--ink").trim();
  const signal = () => getComputedStyle(root).getPropertyValue("--signal").trim();

  // ---------- drawing ----------
  // Dots are grouped by colour and by opacity in eight steps, so each frame is a handful of fills.
  const draw = () => {
    const dark = root.dataset.theme === "dark", buckets = new Map();
    const put = (col, a, x, y, r) => {
      if (a <= 0.02 || r <= 0.15) return;
      const kq = col + "|" + Math.min(8, Math.round(a * 8));
      let p = buckets.get(kq);
      if (!p) buckets.set(kq, (p = new Path2D()));
      p.moveTo(x + r, y); p.arc(x, y, r, 0, 6.2832);
    };
    // The flow into the projects runs from when the whole picture is on screen (at once on a wide screen) until
    // the projects reach the top of the screen.
    const hb = hero.getBoundingClientRect(), flowOn = !still && orb && tiles.length;
    const f0 = Math.max(0, art.getBoundingClientRect().bottom + scrollY - innerHeight);
    const f = flowOn ? clamp((scrollY - f0) / Math.max(1, orb.getBoundingClientRect().top + scrollY - f0)) : 0;
    const arrive = smooth((f - 0.8) / 0.2).toFixed(3);
    if (flowOn && arrive !== lastArrive) { orb.style.setProperty("--arrive", arrive); lastArrive = arrive; }
    const tt = still ? END : t;
    const INK = ink(), SIG = signal();

    {
      const R = mul(rx(pitch), ry(yaw)), M = mul(R, BASE);
      if (f > 0 && !cards) assign();
      const rects = f > 0 ? cards.map((c) => c.s.getBoundingClientRect()) : null;
      const [ux, uy] = plane.dir, climb = plane.fw * 0.16 * smooth(f / 0.3), fade = 1 - smooth((f - 0.88) / 0.12);
      for (const d of fade > 0 ? dots : []) {
        // Turn: move each dot by how far its point moves under the cursor's extra rotation.
        const [px, py, pz] = d.p;
        let X = M[0] * px + M[1] * py + M[2] * pz, Y = M[3] * px + M[4] * py + M[5] * pz, Z = M[6] * px + M[7] * py + M[8] * pz;
        const X0 = BASE[0] * px + BASE[1] * py + BASE[2] * pz, Y0 = BASE[3] * px + BASE[4] * py + BASE[5] * pz, Z0 = BASE[6] * px + BASE[7] * py + BASE[8] * pz;
        const p = F / (F - Z), p0 = F / (F - Z0);
        let x = d.x + (X * p - X0 * p0) * scale, y = d.y - (Y * p - Y0 * p0) * scale;
        const [nx, ny, nz] = d.nm;
        let n0 = M[0] * nx + M[1] * ny + M[2] * nz, n1 = M[3] * nx + M[4] * ny + M[5] * nz, n2 = M[6] * nx + M[7] * ny + M[8] * nz;
        if (n2 < 0) { n0 = -n0; n1 = -n1; n2 = -n2; }
        let sh = 0.1 + 0.9 * Math.max(0, n0 * LIGHT[0] + n1 * LIGHT[1] + n2 * LIGHT[2]);
        if (d.kind === 1) sh *= 0.2; else if (d.kind === 3) sh = 0.04;
        // Light theme: ink dots, bigger where it is darker. Dark theme: pale dots, bigger where it is lit.
        let r = cell * 0.5 * (0.56 + 0.44 * (dark ? sh : 1 - sh));
        let a = 1;
        // Opening: each dot comes in on a short curve, growing and fading in.
        const e = out3((tt - d.delay) / 1.5);
        if (e < 1) {
          const rest = 1 - e, ang = d.curl * rest * rest, c = Math.cos(ang), s = Math.sin(ang);
          x += (d.ox * c - d.oy * s) * rest * rest; y += (d.ox * s + d.oy * c) * rest * rest;
          a = clamp(e * 2.2); r *= 0.45 + 0.55 * e;
        }
        if (flowOn) { x += hb.left; y += hb.top; }
        let col = d.kind === 2 ? SIG : INK;
        // Scroll: the airliner climbs along its nose, then from the nose back its dots peel off, arc over and pour
        // down into the tiles, where they settle as the tile's picture.
        if (f > 0) {
          x += ux * climb; y += uy * climb;
          const e = smooth((f - 0.02 - 0.56 * d.ord) / 0.4);
          if (e > 0 && d.t) {
            // A curve that leaves along the nose and comes down into the tile from above.
            const tg = d.t, rc = rects[tg.c], tx = rc.left + tg.u * rc.width, ty = rc.top + tg.v * rc.height;
            const ax = x + ux * 90, ay = y + uy * 90, bx = tx, by = ty - 0.35 * innerHeight, m = 1 - e;
            x = m * m * m * x + 3 * m * m * e * ax + 3 * m * e * e * bx + e * e * e * tx;
            y = m * m * m * y + 3 * m * m * e * ay + 3 * m * e * e * by + e * e * e * ty;
            r += (tg.r * 0.5 * rc.width / cards[tg.c].cols - r) * e;
            if (e > 0.5) col = INK;
          }
          a *= fade;
        }
        put(col, a, x, y, r);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, VW, VH);
    dirty = buckets.size > 0;
    for (const [kq, p] of buckets) { const [col, a] = kq.split("|"); ctx.globalAlpha = +a / 8; ctx.fillStyle = col; ctx.fill(p); }
    ctx.globalAlpha = 1;
  };

  // ---------- the loop: runs during the opening and while the cursor turn settles, then stops ----------
  const frame = (now) => {
    raf = 0;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;
    if (t0 < 0 && started) t0 = now / 1000;
    t = t0 < 0 ? 0 : now / 1000 - t0;
    yaw = damp(yaw, tyaw, 3, dt); pitch = damp(pitch, tpitch, 3, dt);
    build();
    draw();
    const settling = Math.abs(yaw - tyaw) + Math.abs(pitch - tpitch) > 0.0005 || now < recolour;
    if (!still && visible && ((started && t < END + 0.1) || settling)) kick();
    else lastNow = 0;
  };
  // Also once more after the hero has gone, to clear dots left on the fixed canvas by a fast scroll.
  const kick = () => { if (!raf && (visible || dirty)) raf = requestAnimationFrame(frame); };
  const redraw = () => { if (t0 >= 0 || still) kick(); };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(hero);
  // The opening starts once the picture is on screen, which on a phone can be after a short scroll.
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { started = true; io.disconnect(); kick(); } }, { threshold: 0.3 }).observe(art);
  addEventListener("scroll", redraw, { passive: true });
  addEventListener("resize", () => { key = ""; redraw(); });
  document.addEventListener("themechange", () => { key = ""; redraw(); });
  // The screen's colours ease over when a light or dark section takes over: keep the dots in step.
  document.addEventListener("zonechange", () => { recolour = performance.now() + 800; redraw(); });
  if (fine && !still) {
    addEventListener("pointermove", (e) => { tyaw = (e.clientX / innerWidth - 0.5) * 0.2; tpitch = (e.clientY / innerHeight - 0.5) * 0.1; kick(); }, { passive: true });
    document.addEventListener("pointerleave", () => { tyaw = tpitch = 0; kick(); });
  }
  // ---------- the footer: the same airliner in dots crosses once along the big name and climbs away ----------
  const word = document.querySelector(".mega-word");
  if (word && !still) {
    const fc = document.createElement("canvas"), fx = fc.getContext("2d");
    fc.className = "foot-canvas"; fc.setAttribute("aria-hidden", "true"); word.append(fc);
    // Level flight, nose to the right, seen a little from above and from the front.
    const POSE = mul(rx(0.42), ry(0.32));
    const make = (len) => {
      const c = len > 220 ? 3 : 2.5, S = model(clamp(len / 1000, 0.25, 0.5)), n = S.length / 7, cells = new Map();
      for (let i = 0; i < n; i++) {
        const o = i * 7, X = POSE[0] * S[o] + POSE[1] * S[o + 1] + POSE[2] * S[o + 2], Y = POSE[3] * S[o] + POSE[4] * S[o + 1] + POSE[5] * S[o + 2], Z = POSE[6] * S[o] + POSE[7] * S[o + 1] + POSE[8] * S[o + 2];
        const p = F / (F - Z), k = Math.floor((X * p * len) / c) + "," + Math.floor((-Y * p * len) / c), was = cells.get(k);
        if (!was || Z > was.z) cells.set(k, { z: Z, i });
      }
      const out = [];
      for (const [k, { i }] of cells) {
        const [gx, gy] = k.split(",").map(Number), o = i * 7, nx = S[o + 3], ny = S[o + 4], nz = S[o + 5];
        let n0 = POSE[0] * nx + POSE[1] * ny + POSE[2] * nz, n1 = POSE[3] * nx + POSE[4] * ny + POSE[5] * nz, n2 = POSE[6] * nx + POSE[7] * ny + POSE[8] * nz;
        if (n2 < 0) { n0 = -n0; n1 = -n1; n2 = -n2; }
        let sh = 0.1 + 0.9 * Math.max(0, n0 * LIGHT[0] + n1 * LIGHT[1] + n2 * LIGHT[2]);
        if (S[o + 6] === 1) sh *= 0.2; else if (S[o + 6] === 3) sh = 0.04;
        out.push([gx * c + c / 2, gy * c + c / 2, c * 0.5 * (0.5 + 0.5 * sh), S[o + 6] === 2]);
      }
      return out;
    };
    let pts = null, t0 = 0;
    const fly = (now) => {
      const r = fc.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), d = Math.min(devicePixelRatio || 1, 2);
      if (fc.width !== W * d || fc.height !== H * d) { fc.width = W * d; fc.height = H * d; }
      const len = clamp(W * 0.2, 120, 300);
      pts ||= make(len);
      const u = clamp((now - t0) / 3200), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      // Along the name at the height of its letters' tops, then up and away past its end.
      const X = -len * 0.7 + (W + len * 1.4) * (0.15 * u + 0.85 * e), lift = Math.pow(clamp((u - 0.5) / 0.5), 2), Y = H * 0.34 - lift * H * 0.5;
      const a = -Math.atan2(H * 0.5 * 2 * clamp((u - 0.5) / 0.5), (W + len * 1.4) * 2) * 2.4, ca = Math.cos(a), sa = Math.sin(a);
      fx.setTransform(d, 0, 0, d, 0, 0); fx.clearRect(0, 0, W, H);
      const INK = ink(), SIG = signal(), ink2 = new Path2D(), sig2 = new Path2D();
      for (const [px, py, pr, fin] of pts) {
        const x = X + px * ca - py * sa, y = Y + px * sa + py * ca, p = fin ? sig2 : ink2;
        p.moveTo(x + pr, y); p.arc(x, y, pr, 0, 6.2832);
      }
      fx.fillStyle = INK; fx.fill(ink2); fx.fillStyle = SIG; fx.fill(sig2);
      if (u < 1) requestAnimationFrame(fly); else fx.clearRect(0, 0, W, H);
    };
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); t0 = performance.now(); requestAnimationFrame(fly); } }, { threshold: 0.9 }).observe(word);
  }

  // Start after the webfonts, so the layout the picture is fitted to has settled.
  (document.fonts?.ready || Promise.resolve()).then(kick);
  if (!still && tiles.length) setTimeout(() => (window.requestIdleCallback || setTimeout)(prepTones), (END + 0.4) * 1000);
})();
