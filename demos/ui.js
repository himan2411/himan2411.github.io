// Tiny DOM helpers shared by the demo pages. Text always goes in through textContent.
window.h = (tag, attrs, ...kids) => {
  const n = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k === "class") n.className = attrs[k];
    else if (k === "style") n.style.cssText = attrs[k];
    else n.setAttribute(k, attrs[k]);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c instanceof Node ? c : String(c));
  return n;
};
window.statusTag = (level, text) => {
  const icons = {
    good: '<circle cx="8" cy="8" r="7" fill="currentColor"/><path d="m4.8 8.2 2.1 2.1 4.3-4.5" fill="none" stroke="var(--surface)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    warn: '<path d="M8 1.5 15 14H1Z" fill="currentColor"/><path d="M8 6v3.5M8 11.5v.5" stroke="var(--surface)" stroke-width="1.6" stroke-linecap="round"/>',
    bad: '<circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M8 4.5v4.2M8 10.8v.7" stroke="var(--surface)" stroke-width="1.8" stroke-linecap="round"/>',
  };
  const s = h("span", { class: "status " + level });
  s.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${icons[level]}</svg>`;
  s.append(text);
  return s;
};
window.tile = (value, label) => h("div", { class: "tile" }, h("p", { class: "v" }, value), h("p", {}, label));
