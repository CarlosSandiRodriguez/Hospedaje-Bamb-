/* ===================================================================
   admin-calendario.js · Calendario de ocupación (RF-008)
   Muestra, por mes, las noches ocupadas a partir de las reservas
   aprobadas (ocupado) y pendientes (tentativo). Permite filtrar por
   cabina y navegar entre meses. Al tocar un día ocupado, muestra el
   detalle de esas reservas.
   Convención hotelera: una reserva ocupa [checkIn, checkOut) — la noche
   de salida queda libre para el siguiente huésped.
   =================================================================== */

import { listarReservas } from "../services/reservas.service.js";
import { listarHabitaciones } from "../services/habitaciones.service.js";
import { escapeHtml } from "../utils/dom.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const pad = (n) => String(n).padStart(2, "0");
const diaStr = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

let cont = null;
let reservas = [];       // solo aprobada/pendiente, con checkIn/checkOut
let cabinas = [];
let cursor = null;       // { y, m }
let filtroCabina = "";   // "" = todas
let seleccion = null;    // día seleccionado (string)

const hoy = (() => { const d = new Date(); return diaStr(d.getFullYear(), d.getMonth(), d.getDate()); })();

/* ===================== ENTRADA ===================== */

export async function montarCalendarioAdmin(content) {
  cont = content;
  cont.innerHTML = `<div class="admin-cargando">Cargando calendario…</div>`;
  try {
    const [rs, cs] = await Promise.all([listarReservas(), listarHabitaciones()]);
    reservas = rs.filter((r) => ["aprobada", "pendiente"].includes(r.estado) && r.checkIn && r.checkOut);
    cabinas = cs;
  } catch (err) {
    console.error(err);
    cont.innerHTML = `<div class="admin-vacio"><h3 style="color:var(--error)">No pudimos cargar el calendario</h3></div>`;
    return;
  }
  const n = new Date();
  cursor = { y: n.getFullYear(), m: n.getMonth() };
  render();
}

/* ===================== OCUPACIÓN ===================== */

/** Devuelve un mapa { 'YYYY-MM-DD': [reservas...] } para el mes visible. */
function ocupacionDelMes() {
  const mapa = {};
  const prefijo = `${cursor.y}-${pad(cursor.m + 1)}-`;
  const relevantes = filtroCabina ? reservas.filter((r) => r.habitacionId === filtroCabina) : reservas;

  for (const r of relevantes) {
    let d = new Date(r.checkIn + "T12:00:00");
    const fin = new Date(r.checkOut + "T12:00:00");
    while (d < fin) {
      const s = diaStr(d.getFullYear(), d.getMonth(), d.getDate());
      if (s.startsWith(prefijo)) (mapa[s] ||= []).push(r);
      d.setDate(d.getDate() + 1);
    }
  }
  return mapa;
}

/* ===================== RENDER ===================== */

function render() {
  const opts = ['<option value="">Todas las cabinas</option>']
    .concat(cabinas.map((c) => `<option value="${escapeHtml(c.id)}" ${filtroCabina === c.id ? "selected" : ""}>${escapeHtml(c.nombre)}</option>`))
    .join("");

  cont.innerHTML = `
    <div class="cal-toolbar">
      <div class="cal-nav">
        <button id="cal-prev" aria-label="Mes anterior">‹</button>
        <span class="cal-mes">${MESES[cursor.m]} ${cursor.y}</span>
        <button id="cal-next" aria-label="Mes siguiente">›</button>
      </div>
      <div class="cal-filtro"><select id="cal-cabina">${opts}</select></div>
    </div>
    <div class="cal-leyenda">
      <span><i class="lg-ocupado"></i> Ocupado (aprobada)</span>
      <span><i class="lg-pendiente"></i> Pendiente</span>
      <span><i class="lg-libre"></i> Disponible</span>
    </div>
    <div class="cal-grid" id="cal-grid"></div>
    <div id="cal-detalle"></div>`;

  cont.querySelector("#cal-prev").addEventListener("click", () => moverMes(-1));
  cont.querySelector("#cal-next").addEventListener("click", () => moverMes(1));
  cont.querySelector("#cal-cabina").addEventListener("change", (e) => {
    filtroCabina = e.target.value; seleccion = null; render();
  });

  pintarGrid();
}

function pintarGrid() {
  const grid = cont.querySelector("#cal-grid");
  const mapa = ocupacionDelMes();
  const primerDia = new Date(cursor.y, cursor.m, 1).getDay(); // 0=Dom
  const diasMes = new Date(cursor.y, cursor.m + 1, 0).getDate();

  let html = DIAS.map((d) => `<div class="cal-cab">${d}</div>`).join("");
  for (let i = 0; i < primerDia; i++) html += `<div class="cal-dia cal-dia--vacio"></div>`;

  for (let d = 1; d <= diasMes; d++) {
    const s = diaStr(cursor.y, cursor.m, d);
    const res = mapa[s] || [];
    const hayAprob = res.some((r) => r.estado === "aprobada");
    const clases = ["cal-dia"];
    if (res.length) clases.push(hayAprob ? "cal-dia--ocupado" : "cal-dia--pendiente");
    if (s === hoy) clases.push("cal-dia--hoy");
    if (s < hoy) clases.push("cal-dia--pasado");
    if (s === seleccion) clases.push("is-sel");
    const badge = res.length > 1 ? `<span class="cal-dia__badge">${res.length}</span>` : "";
    html += `<div class="${clases.join(" ")}" ${res.length ? `data-dia="${s}"` : ""}>
      <span class="cal-dia__num">${d}</span>${badge}</div>`;
  }

  grid.innerHTML = html;
  grid.querySelectorAll("[data-dia]").forEach((cell) => {
    cell.addEventListener("click", () => {
      seleccion = seleccion === cell.dataset.dia ? null : cell.dataset.dia;
      pintarGrid();
      pintarDetalle(mapa);
    });
  });
  pintarDetalle(mapa);
}

function nombreCabina(id) {
  return cabinas.find((c) => c.id === id)?.nombre || "Cabina";
}

function pintarDetalle(mapa) {
  const cajon = cont.querySelector("#cal-detalle");
  if (!seleccion || !mapa[seleccion]?.length) { cajon.innerHTML = ""; return; }
  const [y, m, d] = seleccion.split("-").map(Number);
  const items = mapa[seleccion].map((r) => `
    <div class="cal-detalle__item">
      <span><b>${escapeHtml(r.habitacionNombre || nombreCabina(r.habitacionId))}</b>
        <span class="badge badge--${r.estado}">${r.estado}</span></span>
      <span class="quien">${escapeHtml(r.usuarioNombre || "—")}</span>
    </div>`).join("");
  cajon.innerHTML = `<div class="cal-detalle"><h4>${d} de ${MESES[m - 1]} · ${mapa[seleccion].length} reserva(s)</h4>${items}</div>`;
}

function moverMes(delta) {
  let m = cursor.m + delta, y = cursor.y;
  if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
  cursor = { y, m }; seleccion = null;
  render();
}
