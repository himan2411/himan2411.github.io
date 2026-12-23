(() => {
  const $ = (id) => document.getElementById(id);
  const log = $("log");

  function findings(r) {
    const out = [];
    for (const b of r.bots) {
      if (b.blocked) out.push(["bad", `${b.name} (${b.company}) was blocked ${b.blocked} times. If you want to appear in ${b.company}'s answers, check your firewall and robots rules.`]);
      else if (b.errors) out.push(["warn", `${b.name} hit ${b.errors} server errors. Crawlers that keep failing come back less often.`]);
    }
    const seen = new Set(r.bots.map((b) => b.company));
    for (const c of ["OpenAI", "Perplexity", "Anthropic", "Google", "Microsoft"]) if (!seen.has(c)) out.push(["warn", `No ${c} crawler in this log. Check that you are not blocking it by accident.`]);
    if (!out.length) out.push(["good", "Every AI crawler in this log got its pages without blocks or errors."]);
    return out;
  }

  function run() {
    const text = log.value;
    if (!text.trim()) { $("errors").textContent = "Paste some log lines or load the sample."; return; }
    const r = Crawler.analyze(text);
    if (!r.parsed) { $("errors").textContent = "No lines matched the combined log format."; return; }
    $("errors").textContent = r.skipped ? `${r.skipped} lines did not match the log format and were skipped.` : "";
    const max = Math.max(1, ...r.bots.map((b) => b.requests));
    $("tiles").replaceChildren(tile(r.parsed.toLocaleString(), "lines read"), tile(r.aiRequests.toLocaleString(), "requests from AI and search crawlers"),
      tile(String(r.bots.length), "crawlers seen"), tile(String(r.bots.reduce((s, b) => s + b.blocked, 0)), "blocked requests"));
    $("bots").replaceChildren(...r.bots.map((b) => h("tr", {},
      h("td", {}, h("b", {}, b.name)), h("td", {}, b.company), h("td", {}, b.purpose),
      h("td", { class: "num" }, h("span", { class: "inbar" }, h("i", { style: `width:${(b.requests / max) * 100}%` }), String(b.requests))),
      h("td", { class: "num" }, String(b.pages)),
      h("td", { class: "num" }, b.blocked ? statusTag("bad", String(b.blocked)) : "0"),
      h("td", { class: "num" }, b.errors - b.blocked > 0 ? statusTag("warn", String(b.errors - b.blocked)) : "0"))));
    $("findings").replaceChildren(...findings(r).map(([lvl, t]) => h("li", {}, statusTag(lvl, t))));
    $("pages").replaceChildren(...r.pages.slice(0, 8).map((p) => h("tr", {}, h("td", {}, h("code", {}, p.path)), h("td", { class: "num" }, String(p.hits)), h("td", {}, p.bots.join(", ")))));
    $("results").hidden = false;
  }
  $("load").addEventListener("click", () => { log.value = Crawler.sample(); run(); });
  $("run").addEventListener("click", run);
  $("file").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 20e6) { $("errors").textContent = "That file is over 20 MB. Paste a slice of it instead."; return; }
    log.value = await f.text();
    run();
  });
  log.value = Crawler.sample();
  run();
})();
