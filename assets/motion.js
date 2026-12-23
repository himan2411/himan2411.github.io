// Motion through the home page, one idea per section: the light and dark sections change over, the split-flap
// figure, and the smaller pieces below. Each piece starts when its section comes into view and then rests. With
// reduced motion nothing here runs and every section shows its finished picture.
(() => {
  const root = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const once = (el, fn, margin = "0px 0px -12% 0px") => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  };

  // Light and dark: the section across the middle of the screen sets the colours of the whole screen.
  const zones = [...document.querySelectorAll("main > section, body > footer")];
  const zio = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      const z = e.target.classList.contains("band") ? "band" : "plain";
      if (root.dataset.zone !== z) { root.dataset.zone = z; document.dispatchEvent(new Event("zonechange")); }
      // Eased from the second change on, so the first paint is not a fade.
      requestAnimationFrame(() => root.classList.add("zoned"));
    }
  }, { rootMargin: "-50% 0px -50% 0px" });
  zones.forEach((z) => zio.observe(z));

  // Split-flap: each character turns through the ones between, the way an airport board does.
  document.querySelectorAll("[data-flap]").forEach((el) => {
    const to = el.textContent.trim(), from = el.dataset.flap.padStart(to.length);
    const board = document.createElement("span");
    board.className = "flaps"; board.setAttribute("aria-hidden", "true");
    const cells = [...to].map((c, i) => {
      const f = document.createElement("span");
      f.className = "fl";
      f.innerHTML = '<span class="t"></span><span class="b"></span><span class="ft"></span><span class="fb"></span>';
      const set = (ch) => f.querySelectorAll("span").forEach((s) => { s.textContent = ch; });
      set(from[i]);
      board.append(f);
      return { f, set, path: steps(from[i], c) };
    });
    el.innerHTML = `<span class="sr-only">${to}</span>`;
    el.prepend(board);
    once(el, () => cells.forEach(({ f, set, path }, i) => {
      const [t, b, ft, fb] = f.children;
      path.slice(1).forEach((ch, k) => setTimeout(() => {
        const old = ft.textContent;
        t.textContent = ch; b.textContent = old; ft.textContent = old; fb.textContent = ch;
        ft.animate([{ transform: "rotateX(0)" }, { transform: "rotateX(-90deg)" }], { duration: 70, easing: "ease-in", fill: "forwards" });
        fb.animate([{ transform: "rotateX(90deg)" }, { transform: "rotateX(0)" }], { duration: 70, delay: 70, easing: "ease-out", fill: "forwards" })
          .finished.then(() => { b.textContent = ch; ft.textContent = ch; ft.getAnimations().forEach((a) => a.cancel()); });
      }, 250 + i * 60 + k * 150));
    }));
  });
  // The characters a flap passes through on its way from a to b.
  function steps(a, b) {
    const ring = "0123456789", i = ring.indexOf(a), j = ring.indexOf(b);
    if (a === b || i < 0 || j < 0) return a === b ? [a] : [a, b];
    const out = [a];
    for (let k = (i + 1) % 10; ; k = (k + 1) % 10) { out.push(ring[k]); if (k === j) break; }
    return out;
  }

  // Six weeks: the stop that is up gets .on, and its example builds itself (CSS); the counts run up here.
  const tlp = document.querySelector(".tlp");
  if (tlp) {
    const panels = [...tlp.querySelectorAll(".tl-panel")];
    const play = (p) => {
      if (p.classList.contains("on")) return;
      p.classList.add("on");
      p.querySelectorAll("[data-count]").forEach((el) => {
        const to = +el.textContent, t0 = performance.now();
        const tick = (now) => { const k = Math.min(1, (now - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
        el.textContent = "0"; setTimeout(() => requestAnimationFrame(tick), 200);
      });
    };
    if (getComputedStyle(tlp.querySelector(".tl")).position === "sticky") {
      const step = () => {
        const r = tlp.getBoundingClientRect();
        if (r.top > innerHeight * 0.6 || r.bottom < 0) return;
        const p = Math.min(0.999, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
        play(panels[Math.floor(p * panels.length)]);
      };
      addEventListener("scroll", step, { passive: true });
      step();
    } else panels.forEach((p) => once(p, () => play(p), "0px 0px -25% 0px"));
  }

  // The airliner: a part and its name light up together, from either side; a drag turns the drawing a little.
  const plane = document.querySelector("[data-plane]");
  if (plane) {
    const parts = [...plane.querySelectorAll(".pp")], items = [...plane.querySelectorAll(".plane-parts li")], svg = plane.querySelector(".plane-fig svg");
    const lit = (k) => {
      parts.forEach((p) => p.classList.toggle("lit", +p.dataset.part === k));
      items.forEach((li, i) => li.classList.toggle("lit", i + 1 === k));
    };
    parts.forEach((p) => { p.addEventListener("pointerenter", () => lit(+p.dataset.part)); p.addEventListener("pointerleave", () => lit(0)); });
    items.forEach((li, i) => {
      li.tabIndex = 0;
      li.addEventListener("pointerenter", () => lit(i + 1)); li.addEventListener("focus", () => lit(i + 1));
      li.addEventListener("pointerleave", () => lit(0)); li.addEventListener("blur", () => lit(0));
    });
    let x0 = 0, y0 = 0, held = false;
    svg.addEventListener("pointerdown", (e) => { held = true; x0 = e.clientX; y0 = e.clientY; svg.classList.add("held"); svg.setPointerCapture(e.pointerId); });
    svg.addEventListener("pointermove", (e) => {
      if (!held) return;
      const ay = Math.max(-22, Math.min(22, (e.clientX - x0) * 0.12)), ax = e.pointerType === "mouse" ? Math.max(-14, Math.min(14, -(e.clientY - y0) * 0.1)) : 0;
      svg.style.transform = `rotateY(${ay}deg) rotateX(${ax}deg)`;
    });
    const drop = () => { if (!held) return; held = false; svg.classList.remove("held"); svg.style.transform = ""; };
    svg.addEventListener("pointerup", drop); svg.addEventListener("pointercancel", drop);
  }

  // A project tile opens from its place: it carries the view transition name into the page it links to.
  document.querySelectorAll(".orb-ring a").forEach((a) => a.addEventListener("click", () => { if (a.host === location.host) a.classList.add("vt-tile"); }));
  addEventListener("pageshow", () => document.querySelectorAll(".orb-ring .vt-tile").forEach((a) => a.classList.remove("vt-tile")));

  // Project tiles tilt a little toward the cursor.
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) document.querySelectorAll(".orb-ring a").forEach((a) => {
    a.addEventListener("pointermove", (e) => {
      const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      a.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    a.addEventListener("pointerleave", () => { a.style.transform = ""; });
  });
})();
