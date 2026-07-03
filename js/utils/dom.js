/* ===================================================================
   dom.js · utilitarios mínimos para construir vistas sin framework
   =================================================================== */

/** Atajo para querySelector. */
export const qs = (sel, ctx = document) => ctx.querySelector(sel);

/** Atajo para querySelectorAll (devuelve array). */
export const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/**
 * Crea un elemento con atributos e hijos.
 * el("button", { class:"btn", onClick:fn }, "Texto")
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === "class") {
      node.className = v;
    } else if (k === "html") {
      node.innerHTML = v;
    } else {
      node.setAttribute(k, v);
    }
  }
  for (const c of children.flat()) {
    if (c == null) continue;
    node.append(c.nodeType ? c : document.createTextNode(c));
  }
  return node;
}

/** Escapa texto para insertarlo de forma segura en innerHTML. */
export function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}
