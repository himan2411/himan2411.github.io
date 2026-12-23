// Drift check: population stability index (PSI) per numeric column between a baseline
// sample and a current sample. Bins are baseline deciles, so each baseline bin holds ~10%.
(function (exports) {
  const EPS = 1e-4;

  function parseCsv(text) {
    const lines = String(text).trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return { cols: [], rows: [] };
    const cols = lines[0].split(",").map((c) => c.trim());
    const rows = lines.slice(1).map((l) => l.split(",").map((v) => v.trim()));
    return { cols, rows };
  }

  function numericColumns(t) {
    return t.cols.map((name, i) => ({ name, values: t.rows.map((r) => Number(r[i])) }))
      .filter((c) => c.values.length && c.values.every((v) => Number.isFinite(v)));
  }

  function edges(values, bins = 10) {
    const s = [...values].sort((a, b) => a - b);
    const out = [];
    for (let i = 1; i < bins; i++) out.push(s[Math.floor((i / bins) * (s.length - 1))]);
    return [...new Set(out)];
  }

  function shares(values, cuts) {
    const counts = new Array(cuts.length + 1).fill(0);
    for (const v of values) {
      let k = 0;
      while (k < cuts.length && v > cuts[k]) k++;
      counts[k]++;
    }
    return counts.map((c) => c / values.length);
  }

  function psi(base, cur) {
    const cuts = edges(base);
    const b = shares(base, cuts), c = shares(cur, cuts);
    const value = b.reduce((s, bi, i) => {
      const x = Math.max(bi, EPS), y = Math.max(c[i], EPS);
      return s + (y - x) * Math.log(y / x);
    }, 0);
    return { value, base: b, cur: c };
  }

  // Common rule of thumb: under 0.1 stable, 0.1 to 0.25 watch, above 0.25 drifted.
  const level = (v) => (v < 0.1 ? "stable" : v < 0.25 ? "watch" : "drifted");

  function check(baseText, curText) {
    const a = parseCsv(baseText), b = parseCsv(curText);
    const bc = new Map(numericColumns(b).map((c) => [c.name, c.values]));
    return numericColumns(a).filter((c) => bc.has(c.name)).map((c) => {
      const r = psi(c.values, bc.get(c.name));
      return { name: c.name, psi: r.value, level: level(r.value), base: r.base, cur: r.cur };
    }).sort((x, y) => y.psi - x.psi);
  }

  // Invented store data. In the current sample, buying behavior has shifted for two columns.
  function sample() {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const normal = (m, s) => m + s * Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const make = (n, shift) => {
      const rows = ["weekly_units,basket_size,distinct_skus,promo_share,visits_per_week"];
      for (let i = 0; i < n; i++) {
        rows.push([
          Math.max(0, normal(420 + shift.units, 90)).toFixed(0),
          Math.max(1, normal(6.2, 1.4)).toFixed(2),
          Math.max(1, normal(38 + shift.skus, 7)).toFixed(0),
          Math.min(1, Math.max(0, normal(0.18 + shift.promo, 0.06))).toFixed(3),
          Math.max(1, normal(4.1, 0.9)).toFixed(2),
        ].join(","));
      }
      return rows.join("\n");
    };
    return { base: make(600, { units: 0, skus: 0, promo: 0 }), cur: make(600, { units: 25, skus: -6, promo: 0.07 }) };
  }

  Object.assign(exports, { parseCsv, numericColumns, edges, shares, psi, level, check, sample });
})(typeof module !== "undefined" ? module.exports : (window.Drift = {}));
