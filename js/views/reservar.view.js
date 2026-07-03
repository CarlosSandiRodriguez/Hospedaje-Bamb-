/* ===================================================================
   reservar.view.js · Crear solicitud de reserva (RF-003)
   Rutas: #/reservar (elegir cabina) y #/reservar/:id (cabina preseleccionada).
   Requiere sesión. Crea un documento en `reservas` con estado "pendiente",
   que el panel admin luego aprueba o rechaza (RF-006).
   =================================================================== */

import { observarSesion, obtenerPerfil } from "../services/auth.service.js";
import { listarHabitacionesActivas, obtenerHabitacion } from "../services/habitaciones.service.js";
import { crearReserva, reservasQueChocan } from "../services/reservas.service.js";
import { optimizar } from "../utils/cloudinary.js";
import { escapeHtml } from "../utils/dom.js";

const CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>`;
const colones = (n) => (typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : "—");
const hoyISO = () => new Date().toISOString().slice(0, 10);
const noches = (a, b) => {
  if (!a || !b) return 0;
  const d = (new Date(b) - new Date(a)) / 86400000;
  return d > 0 ? Math.round(d) : 0;
};

let unsub = null;
let preId = null;          // cabina preseleccionada (desde el detalle)
let cabinas = [];          // cabinas activas para el selector
let seleccion = null;      // cabina elegida actualmente

/* ======================= PLANTILLAS ======================= */

function miniCabina(c) {
  const img = c?.imagen ? `<img src="${escapeHtml(optimizar(c.imagen, { w: 140, h: 100 }))}" alt="">` : "";
  return `<div class="mini"><div class="escena escena--cabina"></div>${img}</div>`;
}

function selectorCabina() {
  if (seleccion && preId) {
    // Cabina fija (vino del detalle)
    return `
      <div class="reserva__cabina">
        ${miniCabina(seleccion)}
        <div><b>${escapeHtml(seleccion.nombre)}</b>
          <span>${colones(seleccion.precioNoche)} / noche · hasta ${seleccion.capacidad} huéspedes</span></div>
      </div>
      <input type="hidden" id="cabina" value="${escapeHtml(seleccion.id)}">`;
  }
  // Selector
  const opts = cabinas.map((c) =>
    `<option value="${escapeHtml(c.id)}" ${seleccion?.id === c.id ? "selected" : ""}>${escapeHtml(c.nombre)} — ${colones(c.precioNoche)}/noche</option>`
  ).join("");
  return `
    <div class="campo" data-campo="cabina">
      <label for="cabina">Cabina</label>
      <select id="cabina"><option value="">Elegí una cabina…</option>${opts}</select>
      <p class="ayuda"></p>
    </div>`;
}

function vistaFormulario() {
  const min = hoyISO();
  return `
    <div class="reserva__grid">
      <form class="reserva__form" id="form-reserva" novalidate>
        ${selectorCabina()}
        <div class="reserva__fila">
          <div class="campo" data-campo="entrada">
            <label for="entrada">Entrada</label>
            <input type="date" id="entrada" min="${min}">
            <p class="ayuda"></p>
          </div>
          <div class="campo" data-campo="salida">
            <label for="salida">Salida</label>
            <input type="date" id="salida" min="${min}">
            <p class="ayuda"></p>
          </div>
        </div>
        <div class="campo" data-campo="huespedes">
          <label for="huespedes">Huéspedes</label>
          <input type="number" id="huespedes" min="1" value="2">
          <p class="ayuda"></p>
        </div>
        <div class="campo" data-campo="notas">
          <label for="notas">Notas (opcional)</label>
          <textarea id="notas" placeholder="¿Algo que debamos saber? Hora de llegada, necesidades especiales…"></textarea>
        </div>
      </form>

      <aside class="resumen">
        <h3>Resumen</h3>
        <div class="resumen__linea"><span id="r-cabina">Cabina</span><span id="r-precio">—</span></div>
        <div class="resumen__linea"><span id="r-noches">Noches</span><span id="r-subnoches">—</span></div>
        <div class="resumen__linea total"><span>Total estimado</span><b id="r-total">—</b></div>
        <button type="submit" form="form-reserva" class="btn btn--acento" id="btn-reservar">Enviar solicitud</button>
        <p class="resumen__nota">No se cobra nada ahora. Tu solicitud queda <b>pendiente</b> de confirmación.</p>
      </aside>
    </div>`;
}

function vistaLoginRequerido() {
  return `
    <div class="reserva-login">
      <div class="heli">❧</div>
      <h2>Ingresá para reservar</h2>
      <p>Necesitás una cuenta para enviar tu solicitud y darle seguimiento.</p>
      <a href="#/cuenta" class="btn btn--primario">Ingresar o crear cuenta</a>
    </div>`;
}

function vistaExito(nombreCabina) {
  return `
    <div class="reserva-ok">
      <div class="reserva-ok__icono">${CHECK}</div>
      <h2>¡Solicitud enviada!</h2>
      <p>Tu reserva en <b>${escapeHtml(nombreCabina)}</b> quedó <b>pendiente</b> de confirmación.
         Te contactaremos para confirmarla. Podés ver su estado en tus reservaciones.</p>
      <div class="acciones">
        <a href="#/mis-reservas" class="btn btn--primario">Ver mis reservaciones</a>
        <a href="#/cabinas" class="btn btn--secundario">Seguir viendo cabinas</a>
      </div>
    </div>`;
}

/* ======================= LÓGICA ======================= */

function setError(cont, id, msg) {
  const w = cont.querySelector(`[data-campo="${id}"]`);
  if (!w) return;
  w.classList.toggle("error", !!msg);
  const a = w.querySelector(".ayuda");
  if (a && msg) a.textContent = msg;
}

function leerForm(cont) {
  const g = (id) => cont.querySelector(`#${id}`);
  return {
    cabinaId: g("cabina")?.value || "",
    entrada: g("entrada")?.value || "",
    salida: g("salida")?.value || "",
    huespedes: Number(g("huespedes")?.value || 0),
    notas: g("notas")?.value.trim() || "",
  };
}

function actualizarResumen(cont) {
  const d = leerForm(cont);
  const cab = cabinas.find((c) => c.id === d.cabinaId) || (preId ? seleccion : null);
  const n = noches(d.entrada, d.salida);
  const total = cab && n ? n * (cab.precioNoche || 0) : 0;

  cont.querySelector("#r-cabina").textContent = cab ? cab.nombre : "Cabina";
  cont.querySelector("#r-precio").textContent = cab ? `${colones(cab.precioNoche)}/noche` : "—";
  cont.querySelector("#r-noches").textContent = n ? `Noches (${n})` : "Noches";
  cont.querySelector("#r-subnoches").textContent = total ? colones(total) : "—";
  cont.querySelector("#r-total").textContent = total ? colones(total) : "—";
}

function validar(cont, d) {
  let ok = true;
  const fallar = (id, m) => { setError(cont, id, m); ok = false; };
  const cab = cabinas.find((c) => c.id === d.cabinaId) || (preId ? seleccion : null);

  if (!d.cabinaId) fallar("cabina", "Elegí una cabina.");
  if (!d.entrada) fallar("entrada", "Elegí la fecha de entrada.");
  if (!d.salida) fallar("salida", "Elegí la fecha de salida.");
  if (d.entrada && d.entrada < hoyISO()) fallar("entrada", "La entrada no puede ser en el pasado.");
  if (d.entrada && d.salida && noches(d.entrada, d.salida) <= 0) fallar("salida", "La salida debe ser después de la entrada.");
  if (!d.huespedes || d.huespedes < 1) fallar("huespedes", "Indicá al menos 1 huésped.");
  else if (cab && Number.isFinite(cab.capacidad) && d.huespedes > cab.capacidad)
    fallar("huespedes", `Esta cabina admite hasta ${cab.capacidad} huéspedes.`);

  return ok;
}

function wireForm(cont, root, user, perfil) {
  // Recalcular resumen ante cualquier cambio
  ["cabina", "entrada", "salida", "huespedes"].forEach((id) => {
    cont.querySelector(`#${id}`)?.addEventListener("input", () => {
      if (id === "cabina") seleccion = cabinas.find((c) => c.id === cont.querySelector("#cabina").value) || seleccion;
      actualizarResumen(cont);
    });
  });
  actualizarResumen(cont);

  cont.querySelector("#form-reserva").addEventListener("submit", async (e) => {
    e.preventDefault();
    ["cabina", "entrada", "salida", "huespedes"].forEach((id) => setError(cont, id, ""));
    const d = leerForm(cont);
    if (!validar(cont, d)) return;

    const cab = cabinas.find((c) => c.id === d.cabinaId) || seleccion;
    const n = noches(d.entrada, d.salida);
    const btn = cont.querySelector("#btn-reservar");
    btn.disabled = true; btn.textContent = "Verificando disponibilidad…";

    try {
      // Chequeo de solape (RF-002 · disponibilidad): no permitir fechas ocupadas.
      const choques = await reservasQueChocan(cab.id, d.entrada, d.salida);
      if (choques.length) {
        btn.disabled = false; btn.textContent = "Enviar solicitud";
        setError(cont, "salida", "Esas fechas ya están ocupadas para esta cabina. Probá otras.");
        return;
      }

      btn.textContent = "Enviando…";
      await crearReserva({
        usuarioId: user.uid,
        usuarioNombre: perfil?.nombre || user.displayName || "",
        usuarioCorreo: perfil?.correo || user.email || "",
        usuarioTelefono: perfil?.telefono || "",
        habitacionId: cab.id,
        habitacionNombre: cab.nombre,
        habitacionImagen: cab.imagen || "",
        precioNoche: cab.precioNoche || 0,
        checkIn: d.entrada,
        checkOut: d.salida,
        noches: n,
        huespedes: d.huespedes,
        total: n * (cab.precioNoche || 0),
        notas: d.notas,
      });
      // Nota: la validación de disponibilidad (fechas sin choque) la resuelve
      // el admin al aprobar (RF-006). Acá solo se crea la solicitud.
      root.querySelector("#reserva-root").innerHTML = vistaExito(cab.nombre);
    } catch (err) {
      console.error("Error creando la reserva:", err);
      btn.disabled = false; btn.textContent = "Enviar solicitud";
      setError(cont, "huespedes", "");
      const aviso = document.createElement("p");
      aviso.className = "resumen__nota";
      aviso.style.color = "var(--error)";
      aviso.textContent = "No pudimos enviar la solicitud. Revisá tu conexión e intentá de nuevo.";
      cont.querySelector(".resumen").append(aviso);
    }
  });
}

/* ======================= VISTA ======================= */

export default {
  render() {
    return `
      <section class="reserva wrap">
        <div class="reserva__head">
          <span class="eyebrow">RF-003 · Reservar</span>
          <h1 style="font-size:var(--t-2xl);">Reservá tu estadía</h1>
          <p>Elegí fechas y huéspedes. Tu solicitud queda pendiente hasta que la confirmemos.</p>
        </div>
        <div id="reserva-root">
          <div class="estado" style="text-align:center; padding:var(--sp-8); color:var(--musgo);">Cargando…</div>
        </div>
      </section>`;
  },

  async init(root, params) {
    preId = params?.id || null;
    const cont = root.querySelector("#reserva-root");

    unsub = observarSesion(async (user) => {
      if (!user) { cont.innerHTML = vistaLoginRequerido(); return; }

      try {
        const [lista, perfil] = await Promise.all([
          listarHabitacionesActivas(),
          obtenerPerfil(user.uid).catch(() => null),
        ]);
        cabinas = lista;
        seleccion = preId ? (await obtenerHabitacion(preId)) : null;
        if (preId && (!seleccion || seleccion.activa === false)) {
          // La cabina del enlace no existe/está inactiva → caer al selector.
          preId = null; seleccion = null;
        }

        cont.innerHTML = vistaFormulario();
        wireForm(cont, root, user, perfil);
      } catch (err) {
        console.error("Error preparando la reserva:", err);
        cont.innerHTML = `<div class="estado" style="text-align:center; padding:var(--sp-8);">
          <h3 style="color:var(--error)">No pudimos cargar las cabinas</h3>
          <p style="color:var(--musgo)">Revisá tu conexión e intentá de nuevo.</p></div>`;
      }
    });
  },

  destroy() {
    if (unsub) unsub();
    unsub = null; preId = null; cabinas = []; seleccion = null;
  },
};
