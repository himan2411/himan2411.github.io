// Theme toggle, scroll reveals, the boarding pass, the airliner step-through, timelines and other small page behaviour.
(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const toggle = document.querySelector(".theme-toggle");
  const sync = () => {
    const dark = root.dataset.theme === "dark";
    toggle?.setAttribute("aria-pressed", String(dark));
    toggle?.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  };
  sync();
  toggle?.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
    sync();
    document.dispatchEvent(new Event("themechange"));
  });

  // The nav becomes a floating pill once the page scrolls.
  const header = document.querySelector(".site-header");
  const onScroll = () => header?.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = "IntersectionObserver" in window && !still;

  // Reveals: .reveal fades a block in, .stagger fades its children in order.
  document.querySelectorAll(".stagger").forEach((list) => [...list.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 8))));
  const items = document.querySelectorAll(".reveal, .stagger");
  if (animate) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach((el) => io.observe(el));

  } else {
    items.forEach((el) => el.classList.add("in"));
  }

  // The boarding pass: it tilts a few degrees toward a mouse pointer, turns over on a click or with its button,
  // and the stub tears off with the other button (or a click on the stub). It settles as soon as the pointer leaves.
  document.querySelectorAll(".pass").forEach((pass) => {
    const inner = pass.querySelector(".pass-inner"), wrap = pass.parentElement;
    const flipBtn = wrap.querySelector('[data-pass="flip"]'), boardBtn = wrap.querySelector('[data-pass="board"]');
    const flip = () => { const on = pass.classList.toggle("flipped"); flipBtn.setAttribute("aria-pressed", String(on)); };
    const board = () => { const on = pass.classList.toggle("boarded"); boardBtn.setAttribute("aria-pressed", String(on)); boardBtn.textContent = on ? "Put the stub back" : "Tear the stub"; };
    if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      pass.addEventListener("pointermove", (e) => {
        const r = pass.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        inner.style.transition = "transform .2s ease-out";
        inner.style.transform = `rotateY(${(pass.classList.contains("flipped") ? 180 : 0) + x * 7}deg) rotateX(${-y * 5}deg)`;
      });
      pass.addEventListener("pointerleave", () => { inner.style.transition = ""; inner.style.transform = ""; });
    }
    pass.addEventListener("click", (e) => { inner.style.transition = ""; inner.style.transform = ""; (e.target.closest(".pass-stub") ? board : flip)(); });
    flipBtn.addEventListener("click", flip);
    boardBtn.addEventListener("click", board);
  });

  // The airliner, taken apart: the part whose line has passed the middle of the screen comes out, outlined in
  // yellow; the ones before it stay out. With reduced motion or without the observer it is shown fully open.
  const plane = document.querySelector("[data-plane]");
  if (plane) {
    const parts = [...plane.querySelectorAll(".pp")], tags = [...plane.querySelectorAll(".pn-tag")], items = [...plane.querySelectorAll(".plane-parts li")];
    const show = (k, mark) => {
      parts.forEach((p) => {
        const n = +p.dataset.part, out = n <= k;
        p.classList.toggle("out", out);
        p.classList.toggle("on", mark && n === k);
        p.style.transform = out ? p.dataset.open : (p.dataset.closed || "");
      });
      tags.forEach((t) => t.classList.toggle("out", +t.dataset.part <= k));
      items.forEach((li, i) => {
        li.classList.toggle("seen", i + 1 < k);
        if (mark && i + 1 === k) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
    };
    if (animate) {
      plane.classList.add("plane-live");
      let at = -1;
      const step = () => {
        const mid = innerHeight * 0.55;
        let k = 0;
        items.forEach((li, i) => { if (li.getBoundingClientRect().top < mid) k = i + 1; });
        // The last part also comes out once the section is ending, on screens too short to scroll its line up.
        if (plane.getBoundingClientRect().bottom < innerHeight * 0.85) k = items.length;
        if (k !== at) { at = k; show(k, true); }
      };
      addEventListener("scroll", step, { passive: true });
      addEventListener("resize", step);
      step();
    } else show(items.length, false);
  }

  // Engagement timelines: tabs the reader moves through. Nothing advances on a timer.
  document.querySelectorAll("[data-tl]").forEach((tl) => {
    const tabs = [...tl.querySelectorAll('[role="tab"]')];
    const track = tl.querySelector(".tl-track");
    let at = 0;
    const pick = (i, focus) => {
      at = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === at;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      track.style.setProperty("--p", at + 1);
      if (focus) tabs[at].focus();
    };
    tabs.forEach((t, k) => t.addEventListener("click", () => pick(k)));
    track.addEventListener("keydown", (e) => {
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(to, true);
    });
    tl.querySelector("[data-tl-prev]").addEventListener("click", () => pick(at - 1));
    tl.querySelector("[data-tl-next]").addEventListener("click", () => pick(at + 1));
  });

  // "Where I would start": one plan visible at a time.
  const chips = document.querySelectorAll(".chip[data-plan]");
  chips.forEach((chip) => chip.addEventListener("click", () => {
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    document.querySelectorAll(".plan").forEach((p) => { p.hidden = p.dataset.plan !== chip.dataset.plan; });
  }));

  // Scroll-spy: the nav link for the section in view gets aria-current. Every section is watched, so a section
  // with no link clears the highlight instead of leaving the last one lit.
  for (const nav of document.querySelectorAll(".nav-links, .page-nav")) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const targets = [...document.querySelectorAll("main section[id]")];
    if (!links.length || !("IntersectionObserver" in window)) continue;
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.setAttribute("aria-current", String(a.hash === "#" + e.target.id)));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    targets.forEach((t) => spy.observe(t));
  }

  // Copy email, with a spoken confirmation.
  document.querySelectorAll("[data-copy-email]").forEach((btn) => btn.addEventListener("click", async () => {
    const live = btn.parentElement.querySelector(".copy-live");
    try { await navigator.clipboard.writeText(btn.dataset.copyEmail); live.textContent = "Email address copied."; }
    catch { live.textContent = "Copy failed. The address is " + btn.dataset.copyEmail + "."; }
    setTimeout(() => { live.textContent = ""; }, 3000);
  }));

  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
