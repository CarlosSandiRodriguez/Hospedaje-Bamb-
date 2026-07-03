/* ===================================================================
   admin-cabinas.js · Gestión de cabinas para el panel admin (RF-007)
   Lista + alta/edición + eliminación, con subida de imágenes a Cloudinary.
   Bloquea la eliminación si la cabina tiene reservas vigentes.
   =================================================================== */

import {
  listarHabitaciones, crearHabitacion, actualizarHabitacion, eliminarHabitacion,
} from "../services/habitaciones.service.js";
import { reservasVigentesDeHabitacion } from "../services/reservas.service.js";
import { subirImagen } from "../services/cloudinary.service.js";
import { optimizar } from "../utils/cloudinary.js";
import { escapeHtml } from "../utils/dom.js";

const colones = (n) => (typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : "—");

let cont = null;
let lista = [];
let form = null;   // estado del formulario en edición

/* ===================== ENTRADA ===================== */

export async function montarCabinasAdmin(content) {
  cont = content;
  await cargarLista();
}

async function cargarLista() {
  cont.innerHTML = `<div class="admin-cargando">Cargando cabinas…</div>`;
  try {
    lista = await listarHabitaciones();
  } catch (err) {
    console.error(err);
    cont.innerHTML = `<div class="admin-vacio"><h3 style="color:var(--error)">No pudimos cargar las cabinas</h3></div>`;
    return;
  }
  renderLista();
}

/* ===================== LISTA ===================== */

function miniHTML(c) {
  const img = c.imagen ? `<img src="${escapeHtml(optimizar(c.imagen, { w: 170, h: 120 }))}" alt="">` : "";
  return `<div class="cab-row__mini"><div class="escena escena--cabina"></div>${img}</div>`;
}

function filaCabina(c) {
  return `
    <article class="cab-row">
      ${miniHTML(c)}
      <div class="cab-row__info">
        <h3>${escapeHtml(c.nombre || "Cabina")}</h3>
        <p>${colones(c.precioNoche)}/noche · hasta ${c.capacidad ?? "—"} huéspedes ·
           <span class="badge ${c.activa ? "badge--aprobada" : "badge--cancelada"}">${c.activa ? "Visible" : "Oculta"}</span></p>
      </div>
      <div class="cab-row__acc">
        <button class="btn btn--secundario btn--mini" data-editar="${escapeHtml(c.id)}">Editar</button>
        <button class="btn btn--secundario btn--mini" data-toggle="${escapeHtml(c.id)}">${c.activa ? "Ocultar" : "Mostrar"}</button>
        <button class="btn btn--peligro btn--mini" data-eliminar="${escapeHtml(c.id)}">Eliminar</button>
      </div>
    </article>`;
}

function renderLista() {
  cont.innerHTML = `
    <div class="cab-admin__top">
      <p>${lista.length} cabina(s). Las marcadas como “Visible” aparecen en el catálogo.</p>
      <button class="btn btn--acento btn--mini" id="cab-nueva">+ Nueva cabina</button>
    </div>
    <div id="cab-lista">${lista.length ? lista.map(filaCabina).join("") : `<div class="admin-vacio"><div class="heli">❧</div><p>Todavía no hay cabinas. Creá la primera.</p></div>`}</div>`;

  cont.querySelector("#cab-nueva").addEventListener("click", () => abrirForm(null));
  cont.querySelector("#cab-lista").addEventListener("click", onAccionLista);
}

async function onAccionLista(e) {
  const editar = e.target.closest("[data-editar]");
  const toggle = e.target.closest("[data-toggle]");
  const elim = e.target.closest("[data-eliminar]");

  if (editar) {
    const c = lista.find((x) => x.id === editar.dataset.editar);
    if (c) abrirForm(c);
    return;
  }
  if (toggle) {
    const c = lista.find((x) => x.id === toggle.dataset.toggle);
    if (!c) return;
    toggle.disabled = true;
    try {
      await actualizarHabitacion(c.id, { activa: !c.activa });
      c.activa = !c.activa;
      renderLista();
    } catch (err) { console.error(err); toggle.disabled = false; alert("No se pudo cambiar la visibilidad."); }
    return;
  }
  if (elim) {
    const c = lista.find((x) => x.id === elim.dataset.eliminar);
    if (!c) return;
    elim.disabled = true;
    try {
      // RF-007: no eliminar si tiene reservas vigentes.
      const vigentes = await reservasVigentesDeHabitacion(c.id);
      if (vigentes.length) {
        elim.disabled = false;
        alert(`No se puede eliminar: la cabina tiene ${vigentes.length} reserva(s) vigente(s). Cancelalas o esperá a que terminen.`);
        return;
      }
      if (!confirm(`¿Eliminar “${c.nombre}” definitivamente?`)) { elim.disabled = false; return; }
      await eliminarHabitacion(c.id);
      lista = lista.filter((x) => x.id !== c.id);
      renderLista();
    } catch (err) { console.error(err); elim.disabled = false; alert("No se pudo eliminar la cabina."); }
  }
}

/* ===================== FORMULARIO ===================== */

function abrirForm(cabina) {
  form = {
    id: cabina?.id || null,
    nombre: cabina?.nombre || "",
    descripcion: cabina?.descripcion || "",
    capacidad: cabina?.capacidad ?? 2,
    precioNoche: cabina?.precioNoche ?? 0,
    activa: cabina?.activa ?? true,
    imagen: cabina?.imagen || "",
    imagenId: cabina?.imagenId || "",
    galeria: Array.isArray(cabina?.galeria) ? [...cabina.galeria] : [],
    amenidades: Array.isArray(cabina?.amenidades) ? [...cabina.amenidades] : [],
  };
  renderForm();
}

function thumbPrincipal() {
  if (!form.imagen) return "";
  return `<img src="${escapeHtml(optimizar(form.imagen, { w: 200, h: 150 }))}" alt="">
          <button type="button" id="quitar-principal" title="Quitar">✕</button>`;
}

function thumbsGaleria() {
  return form.galeria.map((url, i) => `
    <div class="galeria-edit__item">
      <img src="${escapeHtml(optimizar(url, { w: 170, h: 124 }))}" alt="">
      <button type="button" data-quitar-galeria="${i}" title="Quitar">✕</button>
    </div>`).join("");
}

function renderForm() {
  cont.innerHTML = `
    <form class="cab-form" id="cab-form" novalidate>
      <h3>${form.id ? "Editar cabina" : "Nueva cabina"}</h3>

      <div class="campo" data-campo="nombre">
        <label for="f-nombre">Nombre</label>
        <input id="f-nombre" type="text" value="${escapeHtml(form.nombre)}" placeholder="Cabina Guayacán">
        <p class="ayuda"></p>
      </div>

      <div class="campo">
        <label for="f-desc">Descripción</label>
        <textarea id="f-desc" placeholder="Acogedora cabina con vista a la montaña…">${escapeHtml(form.descripcion)}</textarea>
      </div>

      <div class="fila">
        <div class="campo" data-campo="capacidad">
          <label for="f-cap">Capacidad (huéspedes)</label>
          <input id="f-cap" type="number" min="1" value="${form.capacidad}">
          <p class="ayuda"></p>
        </div>
        <div class="campo" data-campo="precio">
          <label for="f-precio">Precio por noche (₡)</label>
          <input id="f-precio" type="number" min="0" step="500" value="${form.precioNoche}">
          <p class="ayuda"></p>
        </div>
      </div>

      <div class="campo">
        <label for="f-amen">Amenidades (separadas por coma)</label>
        <input id="f-amen" type="text" value="${escapeHtml(form.amenidades.join(", "))}" placeholder="Wifi, Cocina, Terraza">
      </div>

      <!-- Imagen principal -->
      <div class="uploader">
        <span class="uploader__label">Imagen principal</span>
        <div class="uploader__zona">
          <button type="button" class="uploader__btn" id="btn-principal">Subir imagen</button>
          <span class="uploader__hint" id="hint-principal">JPG o PNG. Se sube a Cloudinary.</span>
          <input type="file" accept="image/*" id="file-principal" hidden>
          <div class="uploader__previa" id="previa-principal">${thumbPrincipal()}</div>
        </div>
      </div>

      <!-- Galería -->
      <div class="uploader">
        <span class="uploader__label">Galería (varias imágenes)</span>
        <div class="uploader__zona">
          <button type="button" class="uploader__btn" id="btn-galeria">Agregar a galería</button>
          <span class="uploader__hint" id="hint-galeria">Podés subir varias.</span>
          <input type="file" accept="image/*" id="file-galeria" hidden multiple>
        </div>
        <div class="galeria-edit" id="galeria-edit">${thumbsGaleria()}</div>
      </div>

      <label class="switch"><input type="checkbox" id="f-activa" ${form.activa ? "checked" : ""}> Visible en el catálogo</label>

      <p class="cab-form__error" id="cab-error"></p>
      <div class="acciones">
        <button type="submit" class="btn btn--primario" id="cab-guardar">${form.id ? "Guardar cambios" : "Crear cabina"}</button>
        <button type="button" class="btn btn--secundario" id="cab-cancelar">Cancelar</button>
      </div>
    </form>`;

  wireForm();
}

function wireForm() {
  // Volver a la lista
  cont.querySelector("#cab-cancelar").addEventListener("click", () => renderLista());

  // Subida principal
  const fileP = cont.querySelector("#file-principal");
  cont.querySelector("#btn-principal").addEventListener("click", () => fileP.click());
  fileP.addEventListener("change", async () => {
    const file = fileP.files?.[0];
    if (!file) return;
    await conSubida(cont.querySelector("#btn-principal"), cont.querySelector("#hint-principal"), async () => {
      const { url, publicId } = await subirImagen(file);
      form.imagen = url; form.imagenId = publicId;
      cont.querySelector("#previa-principal").innerHTML = thumbPrincipal();
      bindQuitarPrincipal();
    });
    fileP.value = "";
  });
  bindQuitarPrincipal();

  // Subida galería (múltiple)
  const fileG = cont.querySelector("#file-galeria");
  cont.querySelector("#btn-galeria").addEventListener("click", () => fileG.click());
  fileG.addEventListener("change", async () => {
    const files = [...(fileG.files || [])];
    if (!files.length) return;
    await conSubida(cont.querySelector("#btn-galeria"), cont.querySelector("#hint-galeria"), async () => {
      for (const f of files) {
        const { url } = await subirImagen(f);
        form.galeria.push(url);
      }
      cont.querySelector("#galeria-edit").innerHTML = thumbsGaleria();
      bindQuitarGaleria();
    });
    fileG.value = "";
  });
  bindQuitarGaleria();

  // Guardar
  cont.querySelector("#cab-form").addEventListener("submit", guardar);
}

function bindQuitarPrincipal() {
  const b = cont.querySelector("#quitar-principal");
  if (b) b.addEventListener("click", () => {
    form.imagen = ""; form.imagenId = "";
    cont.querySelector("#previa-principal").innerHTML = "";
  });
}

function bindQuitarGaleria() {
  cont.querySelectorAll("[data-quitar-galeria]").forEach((b) => {
    b.addEventListener("click", () => {
      form.galeria.splice(Number(b.dataset.quitarGaleria), 1);
      cont.querySelector("#galeria-edit").innerHTML = thumbsGaleria();
      bindQuitarGaleria();
    });
  });
}

/** Envuelve una subida con estado de carga y manejo de error. */
async function conSubida(btn, hint, fn) {
  const txt = btn.textContent;
  btn.disabled = true; btn.textContent = "Subiendo…";
  hint.textContent = "Subiendo a Cloudinary…";
  try {
    await fn();
    hint.textContent = "Listo ✓";
  } catch (err) {
    console.error(err);
    hint.textContent = err.message || "No se pudo subir.";
    hint.style.color = "var(--error)";
  } finally {
    btn.disabled = false; btn.textContent = txt;
  }
}

function setCampoError(id, msg) {
  const w = cont.querySelector(`[data-campo="${id}"]`);
  if (!w) return;
  w.classList.toggle("error", !!msg);
  const a = w.querySelector(".ayuda");
  if (a) a.textContent = msg || "";
}

async function guardar(e) {
  e.preventDefault();
  const nombre = cont.querySelector("#f-nombre").value.trim();
  const descripcion = cont.querySelector("#f-desc").value.trim();
  const capacidad = Number(cont.querySelector("#f-cap").value);
  const precioNoche = Number(cont.querySelector("#f-precio").value);
  const activa = cont.querySelector("#f-activa").checked;
  const amenidades = cont.querySelector("#f-amen").value.split(",").map((s) => s.trim()).filter(Boolean);

  // Validación
  ["nombre", "capacidad", "precio"].forEach((c) => setCampoError(c, ""));
  let ok = true;
  if (!nombre) { setCampoError("nombre", "El nombre es obligatorio."); ok = false; }
  if (!capacidad || capacidad < 1) { setCampoError("capacidad", "Mínimo 1 huésped."); ok = false; }
  if (precioNoche < 0 || Number.isNaN(precioNoche)) { setCampoError("precio", "Precio inválido."); ok = false; }
  if (!ok) return;

  const datos = {
    nombre, descripcion, capacidad, precioNoche, activa,
    imagen: form.imagen || "", imagenId: form.imagenId || "",
    galeria: form.galeria, amenidades,
  };

  const btn = cont.querySelector("#cab-guardar");
  const err = cont.querySelector("#cab-error");
  btn.disabled = true; btn.textContent = "Guardando…"; err.textContent = "";

  try {
    if (form.id) await actualizarHabitacion(form.id, datos);
    else await crearHabitacion(datos);
    await cargarLista();
  } catch (e2) {
    console.error(e2);
    btn.disabled = false; btn.textContent = form.id ? "Guardar cambios" : "Crear cabina";
    err.textContent = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";
  }
}
