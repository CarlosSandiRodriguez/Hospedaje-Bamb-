/* ===================================================================
   mis-reservas.view.js · Historial del cliente (RF-003) + reseñas (RF-005)
   Una reserva se considera COMPLETADA de forma automática cuando fue
   aprobada y su fecha de salida ya pasó. En ese caso se habilita dejar
   una reseña (una sola vez por reserva).
   =================================================================== */

import { observarSesion } from "../services/auth.service.js";
import { reservasDeUsuario, cambiarEstadoReserva, marcarReservaResenada } from "../services/reservas.service.js";
import { crearResena } from "../services/resenas.service.js";
import { optimizar } from "../utils/cloudinary.js";
import { estrellasHTML, starInputHTML, wireStarInput } from "../utils/estrellas.js";
import { escapeHtml } from "../utils/dom.js";

const colones = (n) => (typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : "—");
const HOY = new Date().toISOString().slice(0, 10);
const ESTADOS = { pendiente: "Pendiente", aprobada: "Aprobada", rechazada: "Rechazada", cancelada: "Cancelada", completada: "Completada" };
const fmtFecha = (s) => {
  if (!s) return "—";
  const d = new Date(s + "T00:00:00");
  return isNaN(d) ? s : d.toLocaleDateString("es-CR", { day: "2-digit", month: "short", year: "numeric" });
};

// Una reserva está completada si fue aprobada y su salida ya pasó.
const estaCompletada = (r) => r.estado === "aprobada" && (r.checkOut || "") < HOY;

let unsub = null;
let cache = [];

function mini(r) {
  const img = r.habitacionImagen
    ? `<img src="${escapeHtml(optimizar(r.habitacionImagen, { w: 160, h: 120 }))}" alt="">` : "";
  return `<div class="reserva-item__mini"><div class="escena escena--cabina"></div>${img}</div>`;
}

function item(r) {
  const completada = estaCompletada(r);
  const estadoVis = completada ? "completada" : (r.estado || "pendiente");
  const puedeCancelar = r.estado === "pendiente" || (r.estado === "aprobada" && !completada);
  const puedeResenar = completada && !r.resenada;

  const acciones = [];
  if (puedeCancelar) acciones.push(`<button class="btn btn--secundario btn--mini" data-cancelar="${escapeHtml(r.id)}">Cancelar</button>`);
  if (puedeResenar) acciones.push(`<button class="btn btn--acento btn--mini" data-resena="${escapeHtml(r.id)}">Dejar reseña</button>`);
  if (completada && r.resenada) acciones.push(`<span class="reserva-item__resenada">Reseñada ✓</span>`);

  return `
    <div class="reserva-wrap" data-wrap="${escapeHtml(r.id)}">
      <article class="reserva-item">
        ${mini(r)}
        <div class="reserva-item__info">
          <h3>${escapeHtml(r.habitacionNombre || "Cabina")}</h3>
          <p>${fmtFecha(r.checkIn)} → ${fmtFecha(r.checkOut)} · ${r.noches || 0} noche(s) · ${r.huespedes || 1} huésped(es)</p>
        </div>
        <div class="reserva-item__lado">
          <span class="badge badge--${estadoVis}">${ESTADOS[estadoVis] || estadoVis}</span>
          <span class="reserva-item__total">${colones(r.total)}</span>
          <div class="reserva-item__acc">${acciones.join("")}</div>
        </div>
      </article>
      <div class="resena-slot"></div>
    </div>`;
}

function pintar(cont) {
  if (!cache.length) {
    cont.innerHTML = `
      <div class="estado" style="text-align:center; padding:var(--sp-9);">
        <div class="heli" style="font-size:2.2rem; margin-bottom:var(--sp-3);">❧</div>
        <h3>Todavía no tenés reservaciones</h3>
        <p style="color:var(--musgo); margin:var(--sp-2) 0 var(--sp-5);">Cuando reservés una cabina, vas a verla acá.</p>
        <a href="#/cabinas" class="btn btn--primario">Ver cabinas</a>
      </div>`;
    return;
  }
  cont.innerHTML = cache.map(item).join("");
  wireAcciones(cont);
}

function wireAcciones(cont) {
  cont.querySelectorAll("[data-cancelar]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("¿Seguro que querés cancelar esta reserva?")) return;
      btn.disabled = true; btn.textContent = "Cancelando…";
      try {
        await cambiarEstadoReserva(btn.dataset.cancelar, "cancelada");
        const r = cache.find((x) => x.id === btn.dataset.cancelar);
        if (r) r.estado = "cancelada";
        pintar(cont);
      } catch (err) { console.error(err); btn.disabled = false; btn.textContent = "Cancelar"; alert("No pudimos cancelar. Probá de nuevo."); }
    });
  });

  cont.querySelectorAll("[data-resena]").forEach((btn) => {
    btn.addEventListener("click", () => abrirFormResena(cont, btn.dataset.resena));
  });
}

function abrirFormResena(cont, id) {
  const wrap = cont.querySelector(`[data-wrap="${id}"]`);
  const slot = wrap?.querySelector(".resena-slot");
  if (!slot || slot.dataset.abierto) return;
  slot.dataset.abierto = "1";
  slot.innerHTML = `
    <div class="resena-form">
      <h4>¿Cómo estuvo tu estadía?</h4>
      ${starInputHTML()}
      <label for="rz-${id}">Comentario</label>
      <textarea id="rz-${id}" placeholder="Contá tu experiencia…"></textarea>
      <p class="resena-form__error" data-err hidden></p>
      <div class="acciones">
        <button class="btn btn--primario btn--mini" data-enviar>Publicar reseña</button>
        <button class="btn btn--secundario btn--mini" data-cerrar>Cancelar</button>
      </div>
    </div>`;

  const estrellas = wireStarInput(slot);
  slot.querySelector("[data-cerrar]").addEventListener("click", () => { slot.innerHTML = ""; delete slot.dataset.abierto; });
  slot.querySelector("[data-enviar]").addEventListener("click", async () => {
    const err = slot.querySelector("[data-err]");
    const calificacion = estrellas.get();
    const comentario = slot.querySelector("textarea").value.trim();
    err.hidden = true;
    if (!calificacion) { err.hidden = false; err.textContent = "Elegí una calificación (1 a 5 estrellas)."; return; }

    const r = cache.find((x) => x.id === id);
    const btn = slot.querySelector("[data-enviar]");
    btn.disabled = true; btn.textContent = "Publicando…";
    try {
      await crearResena({
        usuarioId: r.usuarioId, usuarioNombre: r.usuarioNombre,
        habitacionId: r.habitacionId, habitacionNombre: r.habitacionNombre,
        reservaId: r.id, calificacion, comentario,
      });
      await marcarReservaResenada(r.id);
      r.resenada = true;
      pintar(cont);
    } catch (e2) {
      console.error(e2);
      btn.disabled = false; btn.textContent = "Publicar reseña";
      err.hidden = false; err.textContent = "No se pudo publicar. Tu texto quedó acá; reintentá.";
    }
  });
}

export default {
  render() {
    return `
      <section class="misreservas wrap">
        <div class="misreservas__head">
          <span class="eyebrow">RF-003 · Reservaciones</span>
          <h1 style="font-size:var(--t-2xl);">Mis reservaciones</h1>
        </div>
        <div id="misreservas-root">
          <div class="estado" style="text-align:center; padding:var(--sp-8); color:var(--musgo);">Cargando…</div>
        </div>
      </section>`;
  },

  init(root) {
    const cont = root.querySelector("#misreservas-root");
    unsub = observarSesion(async (user) => {
      if (!user) {
        cont.innerHTML = `
          <div class="reserva-login">
            <div class="heli">❧</div>
            <h2>Ingresá para ver tus reservas</h2>
            <p>Necesitás tu cuenta para ver y gestionar tus reservaciones.</p>
            <a href="#/cuenta" class="btn btn--primario">Ingresar o crear cuenta</a>
          </div>`;
        return;
      }
      try {
        cache = await reservasDeUsuario(user.uid);
        pintar(cont);
      } catch (err) {
        console.error(err);
        cont.innerHTML = `<div class="estado" style="text-align:center; padding:var(--sp-8);">
          <h3 style="color:var(--error)">No pudimos cargar tus reservaciones</h3>
          <p style="color:var(--musgo)">Revisá tu conexión e intentá de nuevo.</p></div>`;
      }
    });
  },

  destroy() { if (unsub) unsub(); unsub = null; cache = []; },
};
