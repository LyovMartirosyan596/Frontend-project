/* Scroll-reveal and pointer glow. Purely visual; the site works without it. */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  const SELECTOR = ".product-card,.home-category-card,.benefits>div,.home-section-head,.smart-promo,.contact-card,.adv-card";
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { const t = e.target; t.classList.add("in"); io.unobserve(t); setTimeout(() => t.classList.remove("reveal", "in"), 900 + (parseInt(t.style.getPropertyValue("--d")) || 0)); }
  }), { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
  const watch = el => {
    if (el.classList.contains("reveal")) return;
    const siblings = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty("--d", Math.min(siblings, 7) * 70 + "ms");
    el.classList.add("reveal"); io.observe(el);
  };
  const scan = root => { if (root.matches?.(SELECTOR)) watch(root); root.querySelectorAll?.(SELECTOR).forEach(watch); };
  scan(document);
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && scan(n)))).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("pointermove", e => {
    const card = e.target.closest?.(".home-category-card"); if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", (e.clientX - r.left) + "px"); card.style.setProperty("--my", (e.clientY - r.top) + "px");
  });
})();
