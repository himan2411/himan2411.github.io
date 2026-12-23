(() => {
  const $ = (id) => document.getElementById(id);
  const label = Object.fromEntries(Evals.CHECKS.map((c) => [c.key, c.label]));
  const verdict = (row) => row.pass ? statusTag("good", "Pass") : statusTag("bad", row.failed.map((k) => label[k]).join(", "));

  function run() {
    let cases, v1, v2;
    try { cases = JSON.parse($("cases-json").value); v1 = JSON.parse($("v1-json").value); v2 = JSON.parse($("v2-json").value); }
    catch (e) { $("errors").textContent = "One of the JSON boxes does not parse: " + e.message; return; }
    const errs = Evals.validate(cases, [["Version 1", v1], ["Version 2", v2]]);
    $("errors").textContent = errs.join(" ");
    if (errs.length) return;
    const c = Evals.compare(cases, v1, v2);
    const n = c.a.total;
    $("verdict").replaceChildren(c.ship
      ? statusTag("good", `Ship it: ${c.fixes.length} cases fixed and no regressions.`)
      : statusTag("bad", `Do not ship: version 2 passes ${c.b.passed} of ${n}, but ${c.regressions.length} case${c.regressions.length === 1 ? "" : "s"} that passed before now fail${c.regressions.length === 1 ? "s" : ""}.`));
    $("tiles").replaceChildren(tile(`${c.a.passed}/${n}`, "version 1 passes"), tile(`${c.b.passed}/${n}`, "version 2 passes"),
      tile(String(c.fixes.length), "cases fixed"), tile(String(c.regressions.length), "regressions"));
    $("checks").replaceChildren(...Evals.CHECKS.map((k) => h("tr", {}, h("td", {}, k.label),
      h("td", { class: "num" }, `${c.a.perCheck[k.key]} of ${n}`), h("td", { class: "num" }, `${c.b.perCheck[k.key]} of ${n}`))));
    const byId = new Map(cases.map((x) => [x.id, x]));
    $("cases").replaceChildren(...c.a.rows.map((ra, i) => {
      const rb = c.b.rows[i];
      const tr = h("tr", { class: ra.pass && !rb.pass ? "regress" : "" }, h("td", {}, h("code", {}, ra.id)), h("td", {}, byId.get(ra.id).input || ""), h("td", {}, verdict(ra)), h("td", {}, verdict(rb)));
      return tr;
    }));
  }
  $("run").addEventListener("click", run);
  run();
})();
