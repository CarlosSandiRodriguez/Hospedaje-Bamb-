/* ===================================================================
   resenas.view.js · Página pública de reseñas (RF-005 · consulta)
   Muestra las reseñas más recientes de todas las cabinas.
   =================================================================== */

import { listarResenas } from "../services/resenas.service.js";
import { estrellasHTML } from "../utils/estrellas.js";
import { escapeHtml } from "../utils/dom.js";

function tarjeta(r) {
  return `
    <article class="resena">
      ${r.habitacionNombre ? `<div class="habit">${escapeHtml(r.habitacionNombre)}</div>` : ""}
      <div class="resena__top">
        <span class="quien">${escapeHtml(r.usuarioNombre || "Huésped")}</span>
        ${estrellasHTML(r.calificacion)}
      </div>
      <p class="resena__coment">${escapeHtml(r.comentario || "")}</p>
    </article>`;
}

export default {
  render() {
    return `
      <section class="resenas-pub wrap">
        <div class="resenas-pub__head">
          <span class="eyebrow">RF-005 · Reseñas</span>
          <h1 style="font-size:var(--t-2xl);">Lo que dicen nuestros huéspedes</h1>
          <p>Experiencias reales de quienes ya se quedaron en Hospedaje Bambú.</p>
        </div>
        <div id="resenas-root">
          <div class="estado" style="text-align:center; padding:var(--sp-8); color:var(--musgo);">Cargando…</div>
        </div>
      </section>`;
  },

  async init(root) {
    const cont = root.querySelector("#resenas-root");
    try {
      const resenas = await listarResenas();
      if (!resenas.length) {
        cont.innerHTML = `
          <div class="estado" style="text-align:center; padding:var(--sp-8);">
            <div class="heli" style="font-size:2rem; margin-bottom:var(--sp-3);">❧</div>
            <h3>Todavía no hay reseñas</h3>
            <p style="color:var(--musgo);">Sé el primero en compartir tu experiencia después de tu estadía.</p>
          </div>`;
        return;
      }
      cont.innerHTML = `<div class="resenas-pub__grid">${resenas.map(tarjeta).join("")}</div>`;
    } catch (err) {
      console.error("Error cargando reseñas:", err);
      cont.innerHTML = `<div class="estado" style="text-align:center; padding:var(--sp-8);">
        <h3 style="color:var(--error)">No pudimos cargar las reseñas</h3>
        <p style="color:var(--musgo)">Revisá tu conexión e intentá de nuevo.</p></div>`;
    }
  },
};
