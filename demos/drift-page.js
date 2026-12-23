(() => {
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  const labels = { stable: ["good", "Stable"], watch: ["warn", "Watch"], drifted: ["bad", "Drifted"] };

  function bars(base, cur) {
    const W = 220, H = 44, n = base.length, slot = W / n, bw = Math.max(2, slot / 2 - 2);
    const max = Math.max(...base, ...cur);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "hist");
    svg.setAttribute("aria-hidden", "true");
    base.forEach((b, i) => {
      for (const [v, cls, dx] of [[b, "hb", 1], [cur[i], "hc", bw + 2]]) {
        const r = document.createElementNS(NS, "rect");
        const hh = Math.max(1, (v / max) * (H - 2));
        Object.entries({ x: i * slot + dx, y: H - hh, width: bw, height: hh, rx: 1.5, class: cls }).forEach(([k, val]) => r.setAttribute(k, val));
        svg.appendChild(r);
      }
    });
    return svg;
  }

  function run() {
    const rows = Drift.check($("base").value, $("cur").value);
    $("errors").textContent = rows.length ? "" : "No numeric columns appear in both files. Check the headers.";
    $("rows").replaceChildren(...rows.map((r) => {
      const [lvl, text] = labels[r.level];
      return h("tr", {}, h("td", {}, h("code", {}, r.name)), h("td", { class: "num" }, r.psi.toFixed(3)), h("td", {}, statusTag(lvl, text)), h("td", {}, bars(r.base, r.cur)));
    }));
  }
  $("run").addEventListener("click", run);
  run();
})();
