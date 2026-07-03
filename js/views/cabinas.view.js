/* ===================================================================
   cabinas.view.js · Catálogo de cabinas (RF-002)
   Lee las cabinas activas desde Firestore y las muestra con su imagen
   principal de Cloudinary (campo `imagen`). Si no hay imagen o falla la
   carga, cae a un gradiente de marca. Incluye filtro por huéspedes y
   estados de carga / vacío / error.
   =================================================================== */

import { listarHabitacionesActivas } from "../services/habitaciones.service.js";
import { optimizar } from "../utils/cloudinary.js";
import { escapeHtml } from "../utils/dom.js";

// Gradientes de respaldo (cuando una cabina no tiene imagen aún).
const ESCENAS = ["escena--cabina", "escena--canopy", "escena--rio", "escena--golfo", "escena--bambu"];

let cabinas = [];   // cache de lo leído
let filtro = 0;     // huéspedes mínimos (0 = todas)

const colones = (n) =>
  typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : "Consultar";

function tarjeta(c, i) {
  const escena = ESCENAS[i % ESCENAS.length];
  const img = c.imagen
    ? `<img class="cabina__img" src="${escapeHtml(optimizar(c.imagen, { w: 800, h: 380 }))}"
            alt="${escapeHtml(c.nombre || "Cabina")}" loading="lazy"
            onerror="this.remove()">`
    : "";
  const chips = [
    Number.isFinite(c.capacidad) ? `Hasta ${c.capacidad} huéspedes` : null,
    ...(Array.isArray(c.amenidades) ? c.amenidades.slice(0, 3) : []),
  ].filter(Boolean).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("");

  return `
    <article class="cabina">
      <div class="cabina__foto">
        <div class="escena ${escena}" style="height:100%"></div>
        ${img}
        <span class="cabina__tag">Disponible</span>
      </div>
      <div class="cabina__cuerpo">
        <h3>${escapeHtml(c.nombre || "Cabina")}</h3>
        <p class="cabina__desc">${escapeHtml(c.descripcion || "")}</p>
        <div class="cabina__chips">${chips}</div>
        <div class="cabina__pie">
          <span class="cabina__precio">${colones(c.precioNoche)} <small>/ noche</small></span>
        </div>
        <div class="cabina__cta">
          <a href="#/cabina/${encodeURIComponent(c.id)}" class="btn btn--primario">Ver cabina</a>
        </div>
      </div>
    </article>`;
}

function pintarGrid(root) {
  const grid = root.querySelector("#catalogo-grid");
  if (!grid) return;
  const lista = filtro ? cabinas.filter((c) => (c.capacidad ?? 0) >= filtro) : cabinas;

  if (!lista.length) {
    grid.innerHTML = `
      <div class="estado" style="grid-column:1 / -1;">
        <div class="heli">❧</div>
        <h3>Sin cabinas para esa cantidad</h3>
        <p>Probá con menos huéspedes o mirá todas las opciones disponibles.</p>
      </div>`;
    return;
  }
  grid.innerHTML = lista.map(tarjeta).join("");
}

function skeletons(n = 6) {
  return Array.from({ length: n }).map(() => `
    <div class="skeleton">
      <div class="sk-foto"></div>
      <div class="sk-linea"></div>
      <div class="sk-linea corta"></div>
    </div>`).join("");
}

export default {
  render() {
    return `
      <section class="catalogo wrap">
        <header class="catalogo__head">
          <div>
            <span class="eyebrow">RF-002 · Cabinas</span>
            <h1 style="font-size:var(--t-2xl);">Nuestras cabinas</h1>
            <p>Elegí la tuya. Cada cabina con su carácter, todas con vistas a la montaña.</p>
          </div>
          <div class="catalogo__filtro">
            <label for="f-huespedes">Huéspedes</label>
            <select id="f-huespedes">
              <option value="0">Todas</option>
              <option value="2">2 o más</option>
              <option value="4">4 o más</option>
              <option value="6">6 o más</option>
            </select>
          </div>
        </header>

        <div class="catalogo__grid" id="catalogo-grid">${skeletons()}</div>
      </section>`;
  },

  async init(root) {
    // Filtro por huéspedes
    root.querySelector("#f-huespedes")?.addEventListener("change", (e) => {
      filtro = Number(e.target.value) || 0;
      pintarGrid(root);
    });

    // Carga desde Firestore
    const grid = root.querySelector("#catalogo-grid");
    try {
      cabinas = await listarHabitacionesActivas();
      if (!cabinas.length) {
        grid.innerHTML = `
          <div class="estado" style="grid-column:1 / -1;">
            <div class="heli">❧</div>
            <h3>Todavía no hay cabinas publicadas</h3>
            <p>Pronto vas a poder ver y reservar nuestras cabinas acá.</p>
          </div>`;
        return;
      }
      pintarGrid(root);
    } catch (err) {
      console.error("Error cargando cabinas:", err);
      grid.innerHTML = `
        <div class="estado estado--error" style="grid-column:1 / -1;">
          <div class="heli">❧</div>
          <h3>No pudimos cargar las cabinas</h3>
          <p>Revisá tu conexión e intentá de nuevo en un momento.</p>
        </div>`;
    }
  },

  destroy() {
    cabinas = [];
    filtro = 0;
  },
};
