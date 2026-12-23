// Handover checklist: ticks are a per-viewer convenience, kept in localStorage when it works.
(() => {
  const boxes = [...document.querySelectorAll(".checklist input")];
  const count = document.getElementById("ho-count");
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("playbook-handover") || "{}"); } catch {}
  const sync = () => { count.textContent = boxes.filter((b) => b.checked).length; };
  boxes.forEach((b) => {
    b.checked = !!saved[b.dataset.key];
    b.addEventListener("change", () => {
      saved[b.dataset.key] = b.checked;
      try { localStorage.setItem("playbook-handover", JSON.stringify(saved)); } catch {}
      sync();
    });
  });
  sync();
})();
