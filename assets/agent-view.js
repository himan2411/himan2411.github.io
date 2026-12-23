// Human / Agent view. Agent view replaces the page with its markdown twin: the same file
// an AI crawler or agent reads (index.md, demos/<page>.md). The switch "x-rays" the page
// first: each visible element gets an outline and its tag, the outlines blur away, then the
// markdown fades in. The state lives in the URL (?view=agent) so it can be shared.
(() => {
  const btn = document.querySelector(".view-toggle");
  const main = document.querySelector("main");
  if (!btn || !main) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const path = location.pathname.endsWith("/") ? location.pathname + "index.md" : location.pathname.replace(/\.html$/, ".md");
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // The agent view, built once.
  const view = el("section", "agent-view");
  view.hidden = true;
  view.setAttribute("aria-labelledby", "av-title");
  const wrap = el("div", "wrap");
  const bar = el("div", "av-bar");
  const head = el("div");
  const title = el("p", "av-title");
  title.id = "av-title";
  title.append("What an AI reads: ", el("code", "", path));
  head.append(title, el("p", "av-sub", "This is the markdown twin of this page. Crawlers and agents get this text: no layout, no scripts, nothing that only appears after JavaScript runs."));
  const actions = el("div", "av-actions");
  const copy = el("button", "btn-s", "Copy as markdown");
  copy.type = "button";
  const raw = el("a", "btn-s", "Open the raw file");
  raw.href = path;
  const back = el("button", "btn-s primary", "Back to the human view");
  back.type = "button";
  const live = el("span", "sr-only");
  live.setAttribute("aria-live", "polite");
  actions.append(copy, raw, back, live);
  bar.append(head, actions);
  const pre = el("pre", "av-md");
  pre.tabIndex = 0;
  pre.setAttribute("aria-label", "Markdown of this page");
  wrap.append(bar, pre);
  view.append(wrap);
  main.append(view);

  let md = null;
  async function load() {
    if (md !== null) return md;
    try {
      const r = await fetch(path, { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      md = await r.text();
    } catch {
      md = "This page's markdown could not be loaded. Open the site through a web server to see it.";
    }
    return md;
  }

  // Outline what the reader can see right now, labelled with each element's tag.
  function xray() {
    const layer = el("div", "xray");
    layer.setAttribute("aria-hidden", "true");
    const picks = [...main.querySelectorAll(":scope > :not(.agent-view) :is(h1, h2, h3, h4, p, li, a, button, figure, table, input, pre)")]
      .filter((n) => {
        const r = n.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !n.closest("[hidden], [aria-hidden='true'], [data-md-skip]");
      })
      .slice(0, 70);
    for (const n of picks) {
      const r = n.getBoundingClientRect();
      const box = el("div", "xray-box");
      box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      const words = (n.innerText || n.value || n.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ");
      box.append(el("span", "", n.tagName + (words ? ` "${words.slice(0, 32)}${words.length > 32 ? "…" : ""}"` : "")));
      layer.append(box);
    }
    document.body.append(layer);
    return layer;
  }

  function setUrl(agent) {
    const u = new URL(location.href);
    if (agent) u.searchParams.set("view", "agent"); else u.searchParams.delete("view");
    history.replaceState(null, "", u);
  }
  function setButton(agent) {
    btn.setAttribute("aria-checked", String(agent));
    document.documentElement.classList.toggle("agent-mode", agent);
  }

  let busy = false;
  async function toAgent(animate) {
    if (busy) return;
    busy = true;
    setButton(true);
    setUrl(true);
    const text = load();
    if (animate && !still) {
      const layer = xray();
      main.classList.add("xraying");
      await wait(30);
      layer.classList.add("on");
      await wait(480);
      layer.classList.add("blur");
      await wait(420);
      pre.textContent = await text;
      main.classList.add("agent-on");
      main.classList.remove("xraying");
      scrollTo(0, 0);
      view.hidden = false;
      view.classList.add("fade-in");
      layer.remove();
      await wait(320);
      view.classList.remove("fade-in");
    } else {
      pre.textContent = await text;
      main.classList.add("agent-on");
      view.hidden = false;
      if (animate) scrollTo(0, 0);
    }
    busy = false;
  }
  async function toHuman() {
    if (busy) return;
    busy = true;
    setButton(false);
    setUrl(false);
    if (!still) { view.classList.add("fade-out"); await wait(220); view.classList.remove("fade-out"); }
    view.hidden = true;
    main.classList.remove("agent-on");
    scrollTo(0, 0);
    busy = false;
  }

  btn.addEventListener("click", () => (btn.getAttribute("aria-checked") === "true" ? toHuman() : toAgent(true)));
  back.addEventListener("click", () => { toHuman(); btn.focus(); });
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(await load()); live.textContent = "Markdown copied."; copy.textContent = "Copied"; }
    catch { live.textContent = "Copy failed. Select the text and copy it by hand."; }
    setTimeout(() => { copy.textContent = "Copy as markdown"; }, 1500);
  });
  if (new URLSearchParams(location.search).get("view") === "agent") toAgent(false);
})();
