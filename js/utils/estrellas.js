/* ===================================================================
   estrellas.js · Utilitario de calificación por estrellas (RF-005)
   =================================================================== */

/** Estrellas de solo lectura para una calificación 0–5. */
export function estrellasHTML(n = 0) {
  const llenas = Math.max(0, Math.min(5, Math.round(n)));
  return `<span class="estrellas">${"★".repeat(llenas)}<span class="vacia">${"★".repeat(5 - llenas)}</span></span>`;
}

/** Marcado del input interactivo de estrellas. */
export function starInputHTML() {
  return `<div class="star-input" data-star-input>${[1, 2, 3, 4, 5]
    .map((i) => `<button type="button" data-val="${i}" aria-label="${i} estrella(s)">★</button>`)
    .join("")}</div>`;
}

/** Activa un input de estrellas dentro de `root`. Devuelve { get() }. */
export function wireStarInput(root) {
  const wrap = root.querySelector("[data-star-input]");
  let valor = 0;
  const pintar = (v) => wrap.querySelectorAll("button")
    .forEach((b) => b.classList.toggle("on", Number(b.dataset.val) <= v));
  wrap.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => { valor = Number(b.dataset.val); pintar(valor); });
    b.addEventListener("mouseenter", () => pintar(Number(b.dataset.val)));
  });
  wrap.addEventListener("mouseleave", () => pintar(valor));
  return { get: () => valor };
}
