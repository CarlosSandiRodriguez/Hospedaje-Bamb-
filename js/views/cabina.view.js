/* ===================================================================
   cabina.view.js · Detalle de una cabina (#/cabina/:id)
   Lee la cabina por id, muestra galería (imagen principal + galeria[]),
   descripción, amenidades, capacidad y precio, con CTA a reservar.
   =================================================================== */

import { obtenerHabitacion } from "../services/habitaciones.service.js";
import { resenasDeHabitacion } from "../services/resenas.service.js";
import { estrellasHTML } from "../utils/estrellas.js";
import { optimizar } from "../utils/cloudinary.js";
import { escapeHtml } from "../utils/dom.js";

const ICO_check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>`;

const colones = (n) =>
  typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : "Consultar";

/** Imagen (con respaldo de gradiente si no hay/falla). */
function media({ url, escena, w, h }) {
  const fondo = `<div class="escena ${escena}"></div>`;
  const img = url
    ? `<img src="${escapeHtml(optimizar(url, { w, h }))}" alt="" loading="lazy" onerror="this.remove()">`
    : "";
  return fondo + img;
}

function vistaDetalle(c) {
  // Lista de imágenes: principal primero, luego galería (sin vacíos).
  const imagenes = [c.imagen, ...(Array.isArray(c.galeria) ? c.galeria : [])].filter(Boolean);
  const escenaPrincipal = "escena--cabina";

  const principal = `
    <div class="galeria-det__principal" id="det-principal">
      ${media({ url: imagenes[0], escena: escenaPrincipal, w: 1100, h: 825 })}
    </div>`;

  const thumbs = imagenes.length > 1 ? `
    <div class="galeria-det__thumbs">
      ${imagenes.map((url, i) => `
        <button class="galeria-det__thumb ${i === 0 ? "is-active" : ""}"
                data-full="${escapeHtml(optimizar(url, { w: 1100, h: 825 }))}"
                aria-label="Ver imagen ${i + 1}">
          ${media({ url, escena: escenaPrincipal, w: 180, h: 130 })}
        </button>`).join("")}
    </div>` : "";

  const amenidades = Array.isArray(c.amenidades) && c.amenidades.length ? `
    <div class="detalle__amenidades">
      <h3>Qué incluye</h3>
      <ul>${c.amenidades.map((a) => `<li>${ICO_check} ${escapeHtml(a)}</li>`).join("")}</ul>
    </div>` : "";

  return `
    <a href="#/cabinas" class="detalle__volver">← Volver a las cabinas</a>

    <div class="detalle__grid">
      <div>
        ${principal}
        ${thumbs}
        <div class="detalle__desc">
          <h2>Sobre esta cabina</h2>
          <p>${escapeHtml(c.descripcion || "Sin descripción por ahora.")}</p>
        </div>
        ${amenidades}
      </div>

      <aside class="reserva-panel">
        <h1>${escapeHtml(c.nombre || "Cabina")}</h1>
        <div class="reserva-panel__precio">${colones(c.precioNoche)} <small>/ noche</small></div>
        <div class="reserva-panel__cap">
          ${Number.isFinite(c.capacidad) ? `Hasta ${c.capacidad} huéspedes` : "Capacidad a consultar"}
        </div>
        <a href="#/reservar/${encodeURIComponent(c.id)}" class="btn btn--acento">Reservar esta cabina</a>
        <p class="reserva-panel__nota">No se cobra nada todavía — confirmás los detalles en el siguiente paso.</p>
      </aside>
    </div>

    <div class="resenas-bloque" id="detalle-resenas"></div>`;
}

function estado(html) {
  return `<div class="estado">${html}</div>`;
}

export default {
  render() {
    return `<section class="detalle wrap" id="detalle-root">
      ${estado(`<div class="heli">❧</div><p>Cargando cabina…</p>`)}
    </section>`;
  },

  async init(root, params) {
    const cont = root.querySelector("#detalle-root");
    const id = params?.id;

    if (!id) {
      cont.innerHTML = estado(`<div class="heli">❧</div>
        <h3>Cabina no encontrada</h3>
        <a href="#/cabinas" class="btn btn--primario">Ver todas las cabinas</a>`);
      return;
    }

    try {
      const cabina = await obtenerHabitacion(id);
      if (!cabina) {
        cont.innerHTML = estado(`<div class="heli">❧</div>
          <h3>Esa cabina no existe o ya no está disponible</h3>
          <a href="#/cabinas" class="btn btn--primario">Ver todas las cabinas</a>`);
        return;
      }
      cont.innerHTML = vistaDetalle(cabina);
      this.activarGaleria(cont);
      this.cargarResenas(cont, id);
    } catch (err) {
      console.error("Error cargando la cabina:", err);
      cont.innerHTML = estado(`<div class="heli">❧</div>
        <h3 style="color:var(--error)">No pudimos cargar la cabina</h3>
        <p>Revisá tu conexión e intentá de nuevo.</p>
        <a href="#/cabinas" class="btn btn--primario">Volver al catálogo</a>`);
    }
  },

  /** Carga y muestra las reseñas de la cabina (RF-005). */
  async cargarResenas(cont, id) {
    const cajon = cont.querySelector("#detalle-resenas");
    if (!cajon) return;
    try {
      const resenas = await resenasDeHabitacion(id);
      if (!resenas.length) {
        cajon.innerHTML = `<div class="resenas-bloque__cab"><h2>Reseñas</h2></div>
          <p class="resenas-vacio">Todavía no hay reseñas de esta cabina.</p>`;
        return;
      }
      const prom = resenas.reduce((s, r) => s + (r.calificacion || 0), 0) / resenas.length;
      cajon.innerHTML = `
        <div class="resenas-bloque__cab">
          <h2>Reseñas</h2>
          <span class="resenas-prom">${estrellasHTML(prom)} <b>${prom.toFixed(1)}</b> · ${resenas.length} reseña(s)</span>
        </div>
        ${resenas.map((r) => `
          <article class="resena">
            <div class="resena__top"><span class="quien">${escapeHtml(r.usuarioNombre || "Huésped")}</span>${estrellasHTML(r.calificacion)}</div>
            <p class="resena__coment">${escapeHtml(r.comentario || "")}</p>
          </article>`).join("")}`;
    } catch (err) {
      console.error("Error cargando reseñas:", err);
    }
  },

  /** Click en miniatura → cambia la imagen principal. */
  activarGaleria(cont) {
    const principal = cont.querySelector("#det-principal");
    const thumbs = cont.querySelectorAll(".galeria-det__thumb");
    thumbs.forEach((t) => {
      t.addEventListener("click", () => {
        const full = t.dataset.full;
        if (!full) return;
        // reemplaza/crea la <img> principal manteniendo el gradiente de respaldo
        let img = principal.querySelector("img");
        if (!img) {
          img = document.createElement("img");
          principal.append(img);
        }
        img.src = full;
        img.onerror = () => img.remove();
        thumbs.forEach((x) => x.classList.remove("is-active"));
        t.classList.add("is-active");
      });
    });
  },
};
