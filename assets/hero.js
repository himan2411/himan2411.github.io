// The hero opening. It draws a halftone picture in dots on a canvas: every dot is one cell of the finished picture, and
// on load the dots gather into place over about two seconds. Then it rests; only the cursor and scroll move it.
// Dot size carries the shading. With reduced motion the finished picture is drawn once. The canvas is aria-hidden;
// the headline, buttons and pass are ordinary HTML and never wait for this script.
(() => {
  const root = document.documentElement, hero = document.querySelector(".hero"), cv = hero?.querySelector(".hero-canvas");
  const mode = root.classList.contains("hero-a") ? "a" : root.classList.contains("hero-b") ? "b" : "";
  if (!mode || !cv) return;
  const ctx = cv.getContext("2d"), art = hero.querySelector(".hero-art"), pass = hero.querySelector(".pass");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  // Review only: ?at=1.2 freezes the opening at 1.2 seconds, for comparing frames.
  const at = new URLSearchParams(location.search).get("at"), frozen = at !== null;
  const END = mode === "a" ? 2.2 : 2.6;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const out3 = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const damp = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (mode === "b") root.classList.add("hb-js");

  // ---------- A: a twin-engine airliner as a cloud of surface points ----------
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
  let W = 0, H = 0, dpr = 1, key = "", dots = [], cell = 5, scale = 1, stub = [], plane = null;
  let started = false, t0 = -1, t = 0, yaw = 0, pitch = 0, tyaw = 0, tpitch = 0, raf = 0, visible = true, lastNow = 0;

  // A dot: rest position (x, y), radius at rest, colour slot, gather path, and for A its 3D point and normal.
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

  // ---------- B: the boarding pass, drawn from the real pass's own boxes ----------
  const buildB = () => {
    const hb = hero.getBoundingClientRect(), main = pass.querySelector(".pass-main").getBoundingClientRect(), st = pass.querySelector(".pass-stub").getBoundingClientRect();
    const narrow = W < 960;
    cell = narrow ? 3 : 4;
    const L = Math.floor(main.left - hb.left), T = Math.floor(main.top - hb.top), PW = Math.ceil(st.right - main.left), PH = Math.ceil(main.height);
    const c = document.createElement("canvas"); c.width = PW; c.height = PH;
    const x = c.getContext("2d");
    const rel = (r) => [r.left - main.left, r.top - main.top, r.width, r.height];
    // Ink on transparent: alpha is how dark each spot of the pass is.
    const box = (r, a, rr) => { x.fillStyle = `rgba(0,0,0,${a})`; x.beginPath(); x.roundRect(...r, rr); x.fill(); };
    const text = (el, a = 1) => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.fillStyle = `rgba(0,0,0,${a})`; x.textBaseline = "alphabetic";
      const m = x.measureText(el.textContent.trim());
      x.fillText(el.textContent.trim(), r.left - main.left, r.top - main.top + (r.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    };
    box(rel(main), 0.16, [20, 0, 0, 20]);
    box(rel(st), 0.16, [0, 20, 20, 0]);
    x.strokeStyle = "rgba(0,0,0,.55)"; x.lineWidth = 2;
    x.beginPath(); x.roundRect(1, 1, PW - 2, PH - 2, 20); x.stroke();
    x.setLineDash([5, 5]); x.beginPath(); x.moveTo(st.left - main.left, 4); x.lineTo(st.left - main.left, PH - 4); x.stroke(); x.setLineDash([]);
    pass.querySelectorAll(".pass-route b, .pass-stub b").forEach((el) => text(el));
    pass.querySelectorAll(".pass-top span, .pass-route span, .pass-fields small, .pass-stub small").forEach((el) => el.offsetWidth && text(el, 0.6));
    pass.querySelectorAll(".pass-fields div").forEach((el) => { const s = el.lastChild; if (s?.nodeType === 3) { const r = document.createRange(); r.selectNode(s); const b = r.getBoundingClientRect(); x.font = `600 14px ${getComputedStyle(el).fontFamily}`; x.fillStyle = "#000"; x.fillText(s.textContent.trim(), b.left - main.left, b.bottom - main.top - 3); } });
    const bc = pass.querySelector(".barcode").getBoundingClientRect();
    for (let i = 0, X = bc.left - main.left; X < bc.right - main.left; i++) { const w = [2, 1, 3, 1][i % 4]; x.fillStyle = "#000"; x.fillRect(X, bc.top - main.top, w, bc.height); X += w + [2, 3, 1, 2][i % 4]; }
    const rt = pass.querySelector(".pass-route svg").getBoundingClientRect();
    x.fillStyle = "rgba(0,0,0,.7)";
    for (let X = rt.left - main.left; X < rt.right - main.left - 8; X += 6) x.fillRect(X, rt.top - main.top + rt.height / 2 - 1, 3, 1.4);
    const px = x.getImageData(0, 0, PW, PH).data;
    dots = []; stub = [];
    seed = 23;
    const sx = st.left - main.left;
    for (let gy = 0; gy * cell < PH; gy++) for (let gx = 0; gx * cell < PW; gx++) {
      // Average darkness over the cell.
      let a = 0, n = 0;
      for (let yy = gy * cell; yy < Math.min(PH, gy * cell + cell); yy++) for (let xx = gx * cell; xx < Math.min(PW, gx * cell + cell); xx++) { a += px[(yy * PW + xx) * 4 + 3]; n++; }
      a /= n * 255;
      if (a < 0.05) continue;
      const d = { x: L + gx * cell + cell / 2, y: T + gy * cell + cell / 2, dark: a, stub: gx * cell + cell / 2 > sx + 2 };
      gatherFrom(d, L + PW / 2, T + PH / 2, PW * 0.5, narrow ? -40 : art.getBoundingClientRect().left - hb.left - 24);
      (d.stub ? stub : dots).push(d);
    }
    dots.push(...stub);
    plane = { route: [rt.left - hb.left, rt.right - hb.left, rt.top - hb.top + rt.height / 2], stubBox: [st.left - hb.left, st.top - hb.top, st.width, st.height] };
  };

  const build = () => {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2); W = Math.round(r.width); H = Math.round(r.height);
    const k = W + "x" + H + root.dataset.theme;
    if (k === key) return;
    key = k;
    cv.width = W * dpr; cv.height = H * dpr;
    (mode === "a" ? buildA : buildB)();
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
    // Scroll progress: from when the picture's top passes a quarter of the screen, over most of the hero's height.
    const from = Math.max(0, art.getBoundingClientRect().top + scrollY - innerHeight * 0.25), sc = still ? 0 : clamp((scrollY - from) / Math.max(1, hero.offsetHeight * 0.9));
    const tt = still ? END : t;
    const INK = ink(), SIG = signal();

    if (mode === "a") {
      const R = mul(rx(pitch), ry(yaw)), M = mul(R, BASE);
      const lift = sc;
      for (const d of dots) {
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
        // Scroll: the dots lift off to the upper right and thin out, some sooner than others.
        if (lift > 0) {
          const qq = clamp(lift * 1.5 - d.k * 0.5), q2 = qq * qq;
          const go = q2 * (0.5 + d.k) * plane.fw * 0.9;
          x += go * plane.dir[0] - d.j * qq * 50 * plane.dir[1]; y += go * plane.dir[1] + d.j * qq * 50 * plane.dir[0];
          a *= 1 - qq; r *= 1 - 0.4 * qq;
        }
        put(d.kind === 2 ? SIG : INK, a, x, y, r);
      }
    } else {
      // B: dots gather into the pass, then the real pass fades in over them and they go.
      const solid = still ? 1 : smooth((tt - 1.15) / 0.4), fly = still ? 1 : smooth((tt - 1.55) / 0.75), land = still ? 1 : smooth((tt - 2.25) / 0.3);
      hero.style.setProperty("--hb-solid", solid.toFixed(3));
      hero.style.setProperty("--route", fly.toFixed(3));
      hero.style.setProperty("--land", land.toFixed(3));
      const tear = sc > 0.004 && solid >= 1 && !pass.classList.contains("boarded") && !pass.classList.contains("flipped");
      hero.classList.toggle("hb-torn", tear);
      const PAPER = dark ? "#eceeea" : INK;
      for (const d of dots) {
        let x = d.x, y = d.y, a = 1 - solid, col = PAPER;
        let r = cell * 0.5 * (dark ? 0.16 + 0.7 * (1 - d.dark) : 0.12 + 0.86 * d.dark);
        if (d.stub && tear) {
          // The stub, torn: it swings down and away from the perforation, then its dots scatter and thin out.
          const [bx, by, , bh] = plane.stubBox, e1 = smooth(sc / 0.25), ang = e1 * 0.2, c = Math.cos(ang), s = Math.sin(ang);
          const lx = x - bx, ly = y - (by + bh);
          x = bx + lx * c - ly * s + e1 * 26; y = by + bh + lx * s + ly * c + e1 * 34;
          const e2 = clamp((sc - 0.12) / 0.6 * 1.4 - d.k * 0.4), q2 = e2 * e2;
          x += (d.ox * 0.9 + 40) * q2; y += (d.oy * 0.9 + 60) * q2;
          a = 1 - e2; col = d.dark > 0.75 ? "#15171a" : SIG; r = cell * 0.5 * (d.dark > 0.75 ? 0.9 : 0.8);
        } else if (solid >= 1) continue;
        const e = still ? 1 : out3((tt - d.delay) / 1.2);
        if (e < 1) {
          const rest = 1 - e, ang = d.curl * rest * rest, c = Math.cos(ang), s = Math.sin(ang);
          x += (d.ox * c - d.oy * s) * rest * rest; y += (d.ox * s + d.oy * c) * rest * rest;
          a *= clamp(e * 2.2); r *= 0.45 + 0.55 * e;
        }
        put(col, a, x, y, r);
      }
      // The small dotted plane flies the route once, from DMO to PRD.
      if (fly > 0 && fly < 1) {
        const [x0, x1, yy] = plane.route, px = x0 + (x1 - x0) * fly, arc = Math.sin(fly * Math.PI) * -6;
        for (const [u, v, r] of PLANE) put("#15171a", Math.min(1, fly * 6, (1 - fly) * 6), px + u * 1.25, yy + arc + v * 1.25, r);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const [kq, p] of buckets) { const [col, a] = kq.split("|"); ctx.globalAlpha = +a / 8; ctx.fillStyle = col; ctx.fill(p); }
    ctx.globalAlpha = 1;
  };
  // A tiny airliner seen from above, nose to the right, as dots: [x, y, radius].
  const PLANE = [];
  for (let u = -8; u <= 8; u += 2) PLANE.push([u, 0, 1.3]);
  for (let s = 1; s <= 4; s++) PLANE.push([1 - s * 1.2, -s * 2, 1.1], [1 - s * 1.2, s * 2, 1.1]);
  for (let s = 1; s <= 2; s++) PLANE.push([-7 - s * 0.6, -s * 1.7, 1], [-7 - s * 0.6, s * 1.7, 1]);

  // ---------- the loop: runs during the opening and while the cursor turn settles, then stops ----------
  const frame = (now) => {
    raf = 0;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;
    if (t0 < 0 && started) t0 = now / 1000;
    t = frozen ? +at : t0 < 0 ? 0 : now / 1000 - t0;
    yaw = damp(yaw, tyaw, 3, dt); pitch = damp(pitch, tpitch, 3, dt);
    build();
    draw();
    const settling = Math.abs(yaw - tyaw) + Math.abs(pitch - tpitch) > 0.0005;
    if (!still && !frozen && visible && ((started && t < END + 0.1) || settling)) kick();
    else lastNow = 0;
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
  const redraw = () => { if (t0 >= 0 || still || frozen) kick(); };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(hero);
  // The opening starts once the picture is on screen, which on a phone can be after a short scroll.
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { started = true; io.disconnect(); kick(); } }, { threshold: 0.3 }).observe(art);
  addEventListener("scroll", redraw, { passive: true });
  addEventListener("resize", () => { key = ""; redraw(); });
  document.addEventListener("themechange", () => { key = ""; redraw(); });
  pass?.addEventListener("click", () => setTimeout(redraw, 0));
  hero.querySelectorAll("[data-pass]").forEach((b) => b.addEventListener("click", () => setTimeout(redraw, 0)));
  if (mode === "a" && fine && !still) {
    addEventListener("pointermove", (e) => { tyaw = (e.clientX / innerWidth - 0.5) * 0.2; tpitch = (e.clientY / innerHeight - 0.5) * 0.1; kick(); }, { passive: true });
    document.addEventListener("pointerleave", () => { tyaw = tpitch = 0; kick(); });
  }
  // Wait for the webfonts, so the pass in dots is drawn with the same letters as the real one.
  (document.fonts?.ready || Promise.resolve()).then(kick);
})();
