/* ===================================================================
   admin.view.js · Panel de administración (#/admin)
   Protegido por rol: solo usuarios con perfil.rol === "admin".
   Implementado en este tramo:
     · RF-006 · Gestión de reservas (aprobar / rechazar / cancelar / contactar)
     · RF-009 · Consultas y sugerencias (responder)
   Pendiente para el siguiente tramo:
     · RF-007 · Cabinas (CRUD + subida a Cloudinary)
     · RF-008 · Calendario de ocupación
   La protección REAL vive en las Security Rules de Firestore
   (ver firestore.rules); este guard del cliente es solo de UX.
   =================================================================== */

import { observarSesion, obtenerPerfil } from "../services/auth.service.js";
import { listarReservas, cambiarEstadoReserva, reservasQueChocan, actualizarReserva } from "../services/reservas.service.js";
import { listarConsultas, responderConsulta } from "../services/consultas.service.js";
import { montarCabinasAdmin } from "./admin-cabinas.js";
import { montarCalendarioAdmin } from "./admin-calendario.js";
import { montarSitioAdmin } from "./admin-sitio.js";
import { escapeHtml } from "../utils/dom.js";

const colones = (n) => (typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : "—");
const HOY = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
const ESTADOS = { pendiente: "Pendiente", aprobada: "Aprobada", rechazada: "Rechazada", cancelada: "Cancelada" };
const fmtFecha = (s) => {
  if (!s) return "—";
  const d = new Date(s + "T00:00:00");
  return isNaN(d) ? s : d.toLocaleDateString("es-CR", { day: "2-digit", month: "short", year: "numeric" });
};

let unsub = null;
let tabActual = "reservas";
let reservas = [];
let filtroReserva = "todas";

/* ======================= GUARD + SHELL ======================= */

function vistaDeny() {
  return `
    <div class="admin-deny">
      <div class="heli">❧</div>
      <h2>Acceso restringido</h2>
      <p>Esta sección es solo para administradores de Hospedaje Bambú.</p>
      <a href="#/inicio" class="btn btn--primario">Volver al inicio</a>
    </div>`;
}

function shell() {
  const tab = (id, label) =>
    `<button class="admin-tab ${tabActual === id ? "is-active" : ""}" data-tab="${id}">${label}</button>`;
  return `
    <div class="admin__head">
      <span class="eyebrow">Panel · Hospedaje Bambú</span>
      <h1 style="font-size:var(--t-2xl);">Administración</h1>
      <p>Gestioná las reservas y las consultas de los huéspedes.</p>
    </div>
    <div class="admin-tabs">
      ${tab("reservas", "Reservas")}
      ${tab("cabinas", "Cabinas")}
      ${tab("calendario", "Calendario")}
      ${tab("consultas", "Consultas")}
      ${tab("sitio", "Sitio")}
    </div>
    <div id="admin-content"><div class="admin-cargando">Cargando…</div></div>`;
}

/* ======================= RF-006 · RESERVAS ======================= */

const PAGO = { pendiente: "Pendiente", pago: "Pagado", moroso: "Moroso" };
const PAGO_CLASE = { pendiente: "badge--pendiente", pago: "badge--pago", moroso: "badge--moroso" };

/** Normaliza un teléfono a dígitos con código de país (CR = 506). */
function telWhatsapp(t) {
  let d = (t || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 8) d = "506" + d; // número local de Costa Rica
  return d;
}

/** Texto del comprobante para enviar por WhatsApp. */
function mensajeFactura(r) {
  const num = `BAM-${String(r.id).slice(-6).toUpperCase()}`;
  const subtotal = (r.noches || 0) * (r.precioNoche || 0);
  return [
    "*Hospedaje Bambú* — Comprobante de estadía",
    `N.º ${num}`,
    "",
    `Hola ${r.usuarioNombre || ""}, ¡gracias por tu visita!`,
    "",
    `Cabina: ${r.habitacionNombre || "—"}`,
    `Estadía: ${fmtFecha(r.checkIn)} a ${fmtFecha(r.checkOut)}`,
    `${r.noches || 0} noche(s) × ${colones(r.precioNoche || 0)}`,
    `Huéspedes: ${r.huespedes || 1}`,
    "",
    `*Total: ${colones(r.total ?? subtotal)}*`,
    "",
    "Comprobante interno sin validez fiscal.",
    "Linda Vista, San Vito de Coto Brus.",
  ].join("\n");
}

/** CSS para la ventana de impresión de la factura (documento independiente). */
const FACTURA_CSS = `
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#15332A;padding:32px;background:#fff}
  .factura{max-width:600px;margin:0 auto}
  .factura__head{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #1C5A47;padding-bottom:16px;margin-bottom:18px}
  .factura__marca{font-size:1.4rem;font-weight:800;color:#1C5A47}
  .factura__sub{font-size:.72rem;color:#6E8378;margin-top:4px;max-width:34ch}
  .factura__num{text-align:right;font-size:.72rem;color:#6E8378;display:flex;flex-direction:column;gap:2px}
  .factura__num b{font-size:1rem;color:#15332A}
  .factura__cliente{display:flex;gap:22px;flex-wrap:wrap;margin-bottom:18px}
  .factura__cliente>div span{display:block;font-size:.66rem;text-transform:uppercase;letter-spacing:.05em;color:#6E8378}
  .factura__cliente b{font-size:.9rem}
  .factura__tabla{width:100%;border-collapse:collapse;margin-bottom:8px;font-size:.85rem}
  .factura__tabla th{text-align:left;background:#EEF2E8;color:#6E8378;font-size:.68rem;text-transform:uppercase;letter-spacing:.04em;padding:9px 10px}
  .factura__tabla td{padding:11px 10px;border-bottom:1px solid #D9E2DA}
  .factura__tabla th:last-child,.factura__tabla td:last-child{text-align:right}
  .factura__total{display:flex;justify-content:flex-end;align-items:baseline;gap:16px;padding:10px}
  .factura__total span{color:#6E8378;font-size:.8rem;text-transform:uppercase;letter-spacing:.05em}
  .factura__total b{font-size:1.5rem;color:#1C5A47;font-weight:800}
  .factura__nota{margin-top:16px;font-size:.72rem;color:#6E8378;border-top:1px solid #D9E2DA;padding-top:12px}
`;

/** Cuerpo de la factura (se usa en el modal y en la impresión). */
function facturaInner(r) {
  const num = `BAM-${String(r.id).slice(-6).toUpperCase()}`;
  const emision = new Date().toLocaleDateString("es-CR", { day: "2-digit", month: "long", year: "numeric" });
  const subtotal = (r.noches || 0) * (r.precioNoche || 0);
  return `
    <div class="factura">
      <div class="factura__head">
        <div>
          <div class="factura__marca">Hospedaje Bambú</div>
          <div class="factura__sub">Linda Vista, San Vito de Coto Brus · Costa Rica · Tel 2773-4949</div>
        </div>
        <div class="factura__num"><span>Comprobante</span><b>${num}</b><span>${emision}</span></div>
      </div>
      <div class="factura__cliente">
        <div><span>Cliente</span><b>${escapeHtml(r.usuarioNombre || "—")}</b></div>
        ${r.usuarioTelefono ? `<div><span>Teléfono</span><b>${escapeHtml(r.usuarioTelefono)}</b></div>` : ""}
        ${r.usuarioCorreo ? `<div><span>Correo</span><b>${escapeHtml(r.usuarioCorreo)}</b></div>` : ""}
      </div>
      <table class="factura__tabla">
        <thead><tr><th>Detalle</th><th>Cant.</th><th>Precio</th><th>Total</th></tr></thead>
        <tbody>
          <tr>
            <td>${escapeHtml(r.habitacionNombre || "Cabina")} · ${fmtFecha(r.checkIn)} a ${fmtFecha(r.checkOut)}</td>
            <td>${r.noches || 0} noche(s)</td>
            <td>${colones(r.precioNoche || 0)}</td>
            <td>${colones(subtotal)}</td>
          </tr>
        </tbody>
      </table>
      <div class="factura__total"><span>Total</span><b>${colones(r.total ?? subtotal)}</b></div>
      <div class="factura__nota">Comprobante interno sin validez fiscal · ${r.huespedes || 1} huésped(es).</div>
    </div>`;
}

/** Abre el modal con la factura y sus acciones. */
function abrirFactura(r) {
  const num = telWhatsapp(r.usuarioTelefono);
  const wa = num
    ? `<a class="btn btn--acento btn--mini" target="_blank" rel="noopener" href="https://wa.me/${num}?text=${encodeURIComponent(mensajeFactura(r))}">Enviar por WhatsApp</a>`
    : `<span class="factura-sintel">Sin teléfono para WhatsApp</span>`;

  const ov = document.createElement("div");
  ov.className = "factura-overlay";
  ov.innerHTML = `<div class="factura-modal">${facturaInner(r)}
    <div class="factura-acciones">
      ${wa}
      <button class="btn btn--secundario btn--mini" data-imprimir>Imprimir / PDF</button>
      <button class="btn btn--secundario btn--mini" data-cerrar>Cerrar</button>
    </div></div>`;
  document.body.appendChild(ov);

  const cerrar = () => ov.remove();
  ov.addEventListener("click", (e) => { if (e.target === ov) cerrar(); });
  ov.querySelector("[data-cerrar]").addEventListener("click", cerrar);
  ov.querySelector("[data-imprimir]").addEventListener("click", () => imprimirFactura(r));
}

/** Abre una ventana con la factura y lanza el diálogo de impresión/PDF. */
function imprimirFactura(r) {
  const w = window.open("", "_blank", "width=720,height=900");
  if (!w) { alert("Permití las ventanas emergentes para imprimir la factura."); return; }
  w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
    <title>Factura ${escapeHtml(String(r.id))}</title><style>${FACTURA_CSS}</style></head>
    <body onload="window.print()">${facturaInner(r)}</body></html>`);
  w.document.close();
}

function controlPago(r) {
  const p = r.pagoEstado || "pendiente";
  const btns = ["pendiente", "pago", "moroso"].map((k) =>
    `<button class="pago-btn ${p === k ? "is-active" : ""}" data-pago="${k}" data-id="${escapeHtml(r.id)}">${PAGO[k]}</button>`
  ).join("");
  return `<div class="pago-control"><span class="pago-control__lbl">Pago</span>${btns}</div>`;
}

function filaReserva(r) {
  const estado = r.estado || "pendiente";
  const correo = r.usuarioCorreo || "";
  const pasada = (r.checkOut || "") < HOY;        // la estadía ya ocurrió
  const completada = estado === "aprobada" && pasada;
  const asunto = encodeURIComponent(`Tu reserva en ${r.habitacionNombre || "Hospedaje Bambú"}`);

  const acciones = [];
  if (estado === "pendiente") {
    acciones.push(`<button class="btn btn--primario btn--mini" data-accion="aprobada" data-id="${escapeHtml(r.id)}">Aprobar</button>`);
    acciones.push(`<button class="btn btn--peligro btn--mini" data-accion="rechazada" data-id="${escapeHtml(r.id)}">Rechazar</button>`);
  }
  if (estado === "pendiente" || estado === "aprobada") {
    if (correo) acciones.push(`<a class="btn btn--secundario btn--mini" href="mailto:${escapeHtml(correo)}?subject=${asunto}">Contactar</a>`);
    if (!pasada) {
      acciones.push(`<button class="btn btn--secundario btn--mini" data-editar-fechas="${escapeHtml(r.id)}">Editar fechas</button>`);
      acciones.push(`<button class="btn btn--secundario btn--mini" data-accion="cancelada" data-id="${escapeHtml(r.id)}">Cancelar</button>`);
    }
  }
  // Estadía completada: comprobante / factura.
  if (completada) acciones.push(`<button class="btn btn--secundario btn--mini" data-factura="${escapeHtml(r.id)}">Factura</button>`);

  const pagoBadge = completada
    ? `<span class="badge ${PAGO_CLASE[r.pagoEstado || "pendiente"]}">Pago: ${PAGO[r.pagoEstado || "pendiente"]}</span>` : "";

  return `
    <div class="admin-row-wrap" data-wrap="${escapeHtml(r.id)}">
      <article class="admin-row">
        <div class="admin-row__info">
          <h3>${escapeHtml(r.habitacionNombre || "Cabina")}</h3>
          <p>${fmtFecha(r.checkIn)} → ${fmtFecha(r.checkOut)} · ${r.noches || 0} noche(s) · ${r.huespedes || 1} huésped(es)</p>
          <p class="quien">Solicita: <b>${escapeHtml(r.usuarioNombre || "—")}</b>${correo ? ` · ${escapeHtml(correo)}` : ""}</p>
        </div>
        <div class="admin-row__lado">
          <div class="admin-row__badges">
            <span class="badge badge--${estado}">${ESTADOS[estado] || estado}</span>
            ${pagoBadge}
          </div>
          <span class="admin-row__total">${colones(r.total)}</span>
          <div class="admin-row__acciones">${acciones.join("")}</div>
          ${completada ? controlPago(r) : ""}
        </div>
      </article>
      <div class="admin-edit-slot"></div>
    </div>`;
}

function pintarReservas(content) {
  const cont = content.querySelector("#admin-reservas-lista");
  if (!cont) return;
  const lista = filtroReserva === "todas"
    ? reservas
    : reservas.filter((r) => (r.estado || "pendiente") === filtroReserva);
  cont.innerHTML = lista.length
    ? lista.map(filaReserva).join("")
    : `<div class="admin-vacio"><div class="heli">❧</div><p>No hay reservas en este estado.</p></div>`;
}

async function seccionReservas(content) {
  content.innerHTML = `<div class="admin-cargando">Cargando reservas…</div>`;
  try {
    reservas = await listarReservas();
  } catch (err) {
    console.error(err);
    content.innerHTML = `<div class="admin-vacio"><h3 style="color:var(--error)">No pudimos cargar las reservas</h3></div>`;
    return;
  }

  const chips = ["todas", "pendiente", "aprobada", "rechazada", "cancelada"]
    .map((e) => `<button class="admin-chip ${filtroReserva === e ? "is-active" : ""}" data-filtro="${e}">${e === "todas" ? "Todas" : ESTADOS[e]}</button>`)
    .join("");

  content.innerHTML = `<div class="admin-filtros">${chips}</div><div id="admin-reservas-lista"></div>`;
  pintarReservas(content);

  // Filtros
  content.querySelectorAll(".admin-chip").forEach((c) => {
    c.addEventListener("click", () => {
      filtroReserva = c.dataset.filtro;
      content.querySelectorAll(".admin-chip").forEach((x) => x.classList.toggle("is-active", x === c));
      pintarReservas(content);
    });
  });

  // Acciones (delegación)
  content.querySelector("#admin-reservas-lista").addEventListener("click", async (e) => {
    const editar = e.target.closest("[data-editar-fechas]");
    if (editar) { abrirEdicionFechas(content, editar.dataset.editarFechas); return; }

    // Factura (comprobante) de una estadía completada
    const fact = e.target.closest("[data-factura]");
    if (fact) {
      const r = reservas.find((x) => x.id === fact.dataset.factura);
      if (r) abrirFactura(r);
      return;
    }

    // Estado de pago (Pendiente / Pagado / Moroso)
    const pago = e.target.closest("[data-pago]");
    if (pago) {
      const r = reservas.find((x) => x.id === pago.dataset.id);
      if (!r || (r.pagoEstado || "pendiente") === pago.dataset.pago) return;
      const anterior = r.pagoEstado || "pendiente";
      r.pagoEstado = pago.dataset.pago;
      pintarReservas(content);
      try {
        await actualizarReserva(r.id, { pagoEstado: r.pagoEstado });
      } catch (err) {
        console.error(err);
        r.pagoEstado = anterior; pintarReservas(content);
        alert("No se pudo actualizar el estado de pago. Probá de nuevo.");
      }
      return;
    }

    const btn = e.target.closest("[data-accion]");
    if (!btn) return;
    const { accion, id } = btn.dataset;
    if (accion === "rechazada" && !confirm("¿Rechazar esta solicitud de reserva?")) return;
    if (accion === "cancelada" && !confirm("¿Cancelar esta reserva?")) return;
    btn.disabled = true;
    try {
      await cambiarEstadoReserva(id, accion);
      const r = reservas.find((x) => x.id === id);
      if (r) r.estado = accion;
      pintarReservas(content);
    } catch (err) {
      console.error(err);
      btn.disabled = false;
      alert("No se pudo actualizar la reserva. Probá de nuevo.");
    }
  });
}

/** Formulario inline para que el admin cambie las fechas de una reserva (RF-006). */
function abrirEdicionFechas(content, id) {
  const wrap = content.querySelector(`[data-wrap="${id}"]`);
  const slot = wrap?.querySelector(".admin-edit-slot");
  const r = reservas.find((x) => x.id === id);
  if (!slot || !r || slot.dataset.abierto) return;
  slot.dataset.abierto = "1";
  slot.innerHTML = `
    <div class="edit-fechas">
      <div class="edit-fechas__campos">
        <label>Entrada <input type="date" data-ef-entrada value="${escapeHtml(r.checkIn || "")}"></label>
        <label>Salida <input type="date" data-ef-salida value="${escapeHtml(r.checkOut || "")}"></label>
      </div>
      <p class="edit-fechas__error" data-ef-error hidden></p>
      <div class="edit-fechas__acc">
        <button class="btn btn--primario btn--mini" data-ef-guardar>Guardar fechas</button>
        <button class="btn btn--secundario btn--mini" data-ef-cerrar>Cancelar</button>
      </div>
    </div>`;

  const cerrar = () => { slot.innerHTML = ""; delete slot.dataset.abierto; };
  slot.querySelector("[data-ef-cerrar]").addEventListener("click", cerrar);
  slot.querySelector("[data-ef-guardar]").addEventListener("click", async () => {
    const entrada = slot.querySelector("[data-ef-entrada]").value;
    const salida = slot.querySelector("[data-ef-salida]").value;
    const err = slot.querySelector("[data-ef-error]");
    err.hidden = true;

    const noches = entrada && salida ? Math.round((new Date(salida) - new Date(entrada)) / 86400000) : 0;
    if (!entrada || !salida) { err.hidden = false; err.textContent = "Completá ambas fechas."; return; }
    if (noches <= 0) { err.hidden = false; err.textContent = "La salida debe ser después de la entrada."; return; }

    const btn = slot.querySelector("[data-ef-guardar]");
    btn.disabled = true; btn.textContent = "Guardando…";
    try {
      // Solape con OTRAS reservas de la misma cabina (excluye esta).
      const choques = await reservasQueChocan(r.habitacionId, entrada, salida, r.id);
      if (choques.length) {
        btn.disabled = false; btn.textContent = "Guardar fechas";
        err.hidden = false; err.textContent = "Esas fechas chocan con otra reserva de esta cabina.";
        return;
      }
      const total = noches * (r.precioNoche || 0);
      await actualizarReserva(r.id, { checkIn: entrada, checkOut: salida, noches, total });
      Object.assign(r, { checkIn: entrada, checkOut: salida, noches, total });
      pintarReservas(content);
    } catch (e2) {
      console.error(e2);
      btn.disabled = false; btn.textContent = "Guardar fechas";
      err.hidden = false; err.textContent = "No se pudo guardar. Probá de nuevo.";
    }
  });
}

/* ======================= RF-009 · CONSULTAS ======================= */

function tarjetaConsulta(c) {
  const estado = c.estado || "abierta";
  const respondida = estado === "respondida";
  return `
    <article class="consulta" data-id="${escapeHtml(c.id)}">
      <div class="consulta__top">
        <div>
          <h3>${escapeHtml(c.nombre || "Anónimo")}</h3>
          <span class="meta">${escapeHtml(c.correo || "")}</span>
        </div>
        <span class="badge ${respondida ? "badge--aprobada" : "badge--pendiente"}">${respondida ? "Respondida" : "Abierta"}</span>
      </div>
      <div class="consulta__msg">${escapeHtml(c.mensaje || "")}</div>
      ${respondida ? `<div class="consulta__respuesta"><b>Tu respuesta:</b> ${escapeHtml(c.respuesta || "")}</div>` : ""}
      <textarea data-resp placeholder="Escribí tu respuesta…">${respondida ? "" : ""}</textarea>
      <button class="btn btn--primario btn--mini" data-responder>${respondida ? "Responder de nuevo" : "Responder"}</button>
      <p class="consulta__error" data-err hidden></p>
    </article>`;
}

async function seccionConsultas(content) {
  content.innerHTML = `<div class="admin-cargando">Cargando consultas…</div>`;
  let consultas;
  try {
    consultas = await listarConsultas();
  } catch (err) {
    console.error(err);
    content.innerHTML = `<div class="admin-vacio"><h3 style="color:var(--error)">No pudimos cargar las consultas</h3></div>`;
    return;
  }
  if (!consultas.length) {
    content.innerHTML = `<div class="admin-vacio"><div class="heli">❧</div><p>No hay consultas por ahora.</p></div>`;
    return;
  }
  content.innerHTML = consultas.map(tarjetaConsulta).join("");

  content.querySelectorAll(".consulta").forEach((card) => {
    const btn = card.querySelector("[data-responder]");
    const ta = card.querySelector("[data-resp]");
    const err = card.querySelector("[data-err]");
    btn.addEventListener("click", async () => {
      const texto = ta.value.trim();
      err.hidden = true;
      if (!texto) { err.hidden = false; err.textContent = "Escribí una respuesta antes de enviar."; return; }
      btn.disabled = true; btn.textContent = "Enviando…";
      try {
        await responderConsulta(card.dataset.id, texto);
        // Refleja la respuesta en la tarjeta.
        card.querySelector(".consulta__top .badge").className = "badge badge--aprobada";
        card.querySelector(".consulta__top .badge").textContent = "Respondida";
        const prev = card.querySelector(".consulta__respuesta");
        const html = `<b>Tu respuesta:</b> ${escapeHtml(texto)}`;
        if (prev) prev.innerHTML = html;
        else ta.insertAdjacentHTML("beforebegin", `<div class="consulta__respuesta">${html}</div>`);
        ta.value = "";
        btn.disabled = false; btn.textContent = "Responder de nuevo";
      } catch (e) {
        console.error(e);
        // RF-009: si falla el envío, el texto queda en el área (borrador) y se avisa.
        btn.disabled = false; btn.textContent = "Reintentar";
        err.hidden = false; err.textContent = "No se pudo enviar. Tu texto quedó guardado; reintentá.";
      }
    });
  });
}

/* ======================= PRÓXIMAMENTE ======================= */

function seccionPronto(content, titulo, texto) {
  content.innerHTML = `
    <div class="admin-pronto">
      <div class="heli">❧</div>
      <h3>${titulo}</h3>
      <p>${texto}</p>
    </div>`;
}

/* ======================= ROUTER DE TABS ======================= */

function abrirTab(root, id) {
  tabActual = id;
  root.querySelectorAll(".admin-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === id));
  const content = root.querySelector("#admin-content");
  if (id === "reservas") return seccionReservas(content);
  if (id === "consultas") return seccionConsultas(content);
  if (id === "cabinas") return montarCabinasAdmin(content);
  if (id === "calendario") return montarCalendarioAdmin(content);
  if (id === "sitio") return montarSitioAdmin(content);
}

/* ======================= VISTA ======================= */

export default {
  render() {
    return `<section class="admin wrap" id="admin-root">
      <div class="admin-cargando">Verificando acceso…</div>
    </section>`;
  },

  init(root) {
    const cont = root.querySelector("#admin-root");
    unsub = observarSesion(async (user) => {
      if (!user) { cont.innerHTML = vistaDeny(); return; }
      const perfil = await obtenerPerfil(user.uid).catch(() => null);
      if (perfil?.rol !== "admin") { cont.innerHTML = vistaDeny(); return; }

      cont.innerHTML = shell();
      cont.querySelectorAll(".admin-tab").forEach((t) => {
        t.addEventListener("click", () => abrirTab(cont, t.dataset.tab));
      });
      abrirTab(cont, tabActual);
    });
  },

  destroy() {
    if (unsub) unsub();
    unsub = null; tabActual = "reservas"; reservas = []; filtroReserva = "todas";
  },
};
