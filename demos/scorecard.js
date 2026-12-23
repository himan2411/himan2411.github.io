// Weighted self-assessment. Questions, weights and fixes come from the page's
// <script type="application/json" id="scorecard-data">, so one script serves every scorecard.
(() => {
  const cfg = JSON.parse(document.getElementById("scorecard-data").textContent);
  const VALS = { yes: 1, partly: 0.5, no: 0 };
  const form = document.getElementById("card");
  const fill = document.querySelector(".gauge .fill");
  const num = document.querySelector(".gauge .num");
  const verdict = document.getElementById("verdict");
  const areasEl = document.getElementById("areas");
  const todo = document.getElementById("todo");
  const C = 2 * Math.PI * 50;
  const count = cfg.areas.reduce((s, a) => s + a.qs.length, 0);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

  cfg.areas.forEach((a) => {
    const sec = el("section", "area");
    sec.append(el("h2", "", a.name), el("p", "", a.note));
    a.qs.forEach((q, i) => {
      const fs = el("fieldset", "q");
      fs.append(el("legend", "", q.q));
      const choices = el("div", "choices");
      for (const v of ["yes", "partly", "no"]) {
        const label = el("label");
        const input = el("input");
        Object.assign(input, { type: "radio", name: a.id + i, value: v });
        label.append(input, el("span", "", v[0].toUpperCase() + v.slice(1)));
        choices.append(label);
      }
      fs.append(choices);
      sec.append(fs);
    });
    form.append(sec);
  });

  const empty = (text) => { const li = el("li", "empty", text); return li; };

  function update() {
    const data = new FormData(form);
    let total = 0, got = 0, answered = 0;
    const gaps = [];
    areasEl.replaceChildren(...cfg.areas.map((a) => {
      let at = 0, ag = 0;
      a.qs.forEach((q, i) => {
        const v = data.get(a.id + i);
        at += q.w; total += q.w;
        if (v) { answered++; ag += q.w * VALS[v]; if (v !== "yes") gaps.push({ fix: q.fix, cost: q.w * (1 - VALS[v]) }); }
      });
      got += ag;
      const pct = Math.round((ag / at) * 100);
      const li = el("li");
      const bar = el("span", "bar"), fillBar = el("i");
      fillBar.style.width = pct + "%";
      bar.append(fillBar);
      li.append(el("span", "", a.name), el("span", "pct", pct + "%"), bar);
      return li;
    }));
    const score = Math.round((got / total) * 100);
    fill.setAttribute("stroke-dasharray", (C * score) / 100 + " " + C);
    fill.style.opacity = score ? 1 : 0;
    num.textContent = score;
    if (!answered) { verdict.textContent = cfg.start; todo.replaceChildren(empty(cfg.emptyList)); return; }
    const v = score >= 75 ? cfg.verdicts.high : score >= 45 ? cfg.verdicts.mid : cfg.verdicts.low;
    verdict.textContent = (answered < count ? `${answered} of ${count} answered. ` : "") + v;
    gaps.sort((a, b) => b.cost - a.cost);
    todo.replaceChildren(...(gaps.length ? gaps.slice(0, 3).map((g) => el("li", "", g.fix)) : [empty(cfg.none)]));
  }
  form.addEventListener("change", update);
  update();
})();
