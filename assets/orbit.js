// The orbit gallery on the home page: the project cards ride a tilted ring around the headline.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  // Frame-rate independent damping: move a fraction of the way to the target, more with a higher k.
  const damp = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
  // Calls step(dt, seconds) every frame while el is near the screen; under reduced motion, once per view and resize.
  const run = (el, step) => {
    let on = false, id = 0, last = 0;
    const frame = (now) => {
      id = 0;
      step(last ? Math.min((now - last) / 1000, 0.05) : 0.016, now / 1000);
      last = now;
      if (on && !still) id = requestAnimationFrame(frame);
    };
    const go = () => { if (on && !id) { last = 0; id = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }, { rootMargin: "120px 0px" }).observe(el);
    addEventListener("resize", go);
    // One frame at load, so the cards are already in place on the ring before the section comes near.
    id = requestAnimationFrame(frame);
    return go;
  };
  // 0 when the tall section's top reaches the top of the screen, 1 when its bottom reaches the bottom.
  const pinned = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

  // Orbit gallery: the project cards on a tilted ring around the headline. Scrolling the pinned stage turns the
  // ring once, slowly, and it stops when the scrolling stops. Cards behind the headline shrink and fade. A card that gets keyboard focus is turned to the front. Under reduced motion, without JavaScript and
  // on narrow or short screens the cards are a plain grid (.orb-live is off).
  const orb = document.querySelector("[data-orbit]");
  if (orb) {
    const stage = orb.querySelector(".orb-stage"), cards = [...orb.querySelectorAll(".orb-ring li")], n = cards.length;
    let turn = 0, focusAt = -1, drawn = NaN;
    cards.forEach((c, i) => {
      c.addEventListener("focusin", () => { focusAt = i; });
      c.addEventListener("focusout", () => { focusAt = -1; });
    });
    // Decided up front and on resize, not when the section comes into view, so its height never jumps mid-scroll.
    const setLive = () => { drawn = NaN; if (!orb.classList.toggle("orb-live", !still && innerWidth >= 760 && innerHeight >= 600)) cards.forEach((c) => c.removeAttribute("style")); };
    setLive();
    addEventListener("resize", setLive);
    // The tile at the front comes alive: a short, silent recording of that demo working, played once each time
    // it comes to the front (in the grid, once it is in view), and stopped when it leaves. Its still picture is the poster.
    const front = (c, on) => {
      if (still || on === !!c.dataset.live) return;
      c.dataset.live = on ? "1" : "";
      if (!on) { c.querySelector("video")?.pause(); return; }
      let v = c.querySelector("video");
      if (!v) {
        v = document.createElement("video");
        Object.assign(v, { muted: true, playsInline: true, preload: "auto", src: c.dataset.preview, poster: c.querySelector("img").currentSrc });
        v.setAttribute("aria-hidden", "true");
        c.querySelector(".shot").append(v);
      }
      v.currentTime = 0;
      v.play().catch(() => {});
    };
    if (!still) cards.forEach((c) => {
      if (c.dataset.preview) new IntersectionObserver(([e]) => { if (!e.isIntersecting || !orb.classList.contains("orb-live")) front(c, e.isIntersecting); }, { threshold: 0.7 }).observe(c);
    });
    run(orb, (dt) => {
      if (!orb.classList.contains("orb-live")) return;
      const W = stage.clientWidth, H = stage.clientHeight;
      // A card at the side of the ring is drawn at about 0.81 scale; keep it 16px inside the stage.
      const Rx = Math.min(W * 0.4, W / 2 - cards[0].offsetWidth * 0.41 - 16, 600), Ry = H * 0.3;
      // One full turn over the pinned scroll, and nothing moves while the page is still.
      let want = pinned(orb) * Math.PI * 2;
      // Turn the focused card to the front (angle pi/2 is nearest the viewer, at the bottom of the ring).
      if (focusAt >= 0) { const base = Math.PI / 2 - (focusAt / n) * Math.PI * 2; want = turn + Math.atan2(Math.sin(base - turn), Math.cos(base - turn)); }
      turn = damp(turn, want, 2.6, dt);
      const atTop = orb.getBoundingClientRect().top < innerHeight * 0.2;
      // Nothing to write while the ring stands still; only the front tile's preview is checked.
      if (Math.abs(turn - drawn) < 1e-4) {
        cards.forEach((c, i) => { if (c.dataset.preview) front(c, Math.sin(turn + (i / n) * Math.PI * 2) > 0.96 && atTop); });
        return;
      }
      drawn = turn;
      cards.forEach((c, i) => {
        const a = turn + (i / n) * Math.PI * 2, z = Math.sin(a);
        const x = Math.cos(a) * Rx, y = z * Ry;
        const s = 0.62 + 0.38 * (z + 1) / 2;
        c.style.setProperty("--x", x.toFixed(1) + "px"); c.style.setProperty("--y", y.toFixed(1) + "px");
        c.style.setProperty("--s", s.toFixed(3)); c.style.setProperty("--o", (0.12 + 0.88 * Math.pow((z + 1) / 2, 1.4)).toFixed(3));
        c.style.setProperty("--z", z > 0 ? 3 + Math.round(z * 10) : 1);
        if (c.dataset.preview) front(c, z > 0.96 && atTop);
      });
    });
  }
})();
