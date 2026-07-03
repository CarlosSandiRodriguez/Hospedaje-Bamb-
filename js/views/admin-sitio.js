/* ===================================================================
   admin-sitio.js · Contenido del sitio (RF-007-style, para el landing)
   Permite al admin subir/cambiar las imágenes del landing con la misma
   lógica de Cloudinary que las cabinas: hero, bienvenida y galería.
   Se guarda en sitio/landing y el landing lo lee al cargar.
   =================================================================== */

import { obtenerContenido, guardarContenido } from "../services/sitio.service.js";
import { subirImagen } from "../services/cloudinary.service.js";
import { optimizar } from "../utils/cloudinary.js";
import { escapeHtml } from "../utils/dom.js";

let cont = null;
let datos = null; // { heroImagen, bienvenidaImagen, galeria: [] }

export async function montarSitioAdmin(content) {
  cont = content;
  cont.innerHTML = `<div class="admin-cargando">Cargando contenido…</div>`;
  try {
    const c = await obtenerContenido();
    datos = {
      heroImagen: c.heroImagen || "",
      bienvenidaImagen: c.bienvenidaImagen || "",
      galeria: Array.isArray(c.galeria) ? [...c.galeria] : [],
    };
  } catch (err) {
    console.error(err);
    cont.innerHTML = `<div class="admin-vacio"><h3 style="color:var(--error)">No pudimos cargar el contenido</h3></div>`;
    return;
  }
  render();
}

function previaSimple(url, quitarAttr) {
  if (!url) return "";
  return `<img src="${escapeHtml(optimizar(url, { w: 220, h: 150 }))}" alt="">
          <button type="button" ${quitarAttr}>✕</button>`;
}

function thumbsGaleria() {
  return datos.galeria.map((url, i) => `
    <div class="galeria-edit__item">
      <img src="${escapeHtml(optimizar(url, { w: 170, h: 124 }))}" alt="">
      <button type="button" data-quitar-galeria="${i}">✕</button>
    </div>`).join("");
}

function render() {
  cont.innerHTML = `
    <div class="cab-admin__top">
      <p>Estas imágenes se muestran en la página de inicio. Si dejás alguna vacía, se usa el diseño con gradiente de marca.</p>
    </div>
    <div class="cab-form" style="max-width:820px;">

      <div class="uploader">
        <span class="uploader__label">Imagen del hero (portada)</span>
        <div class="uploader__zona">
          <button type="button" class="uploader__btn" id="btn-hero">Subir imagen</button>
          <span class="uploader__hint" id="hint-hero">Se ve de fondo en la portada, con un velo verde encima.</span>
          <div class="uploader__previa" id="previa-hero">${previaSimple(datos.heroImagen, 'id="quitar-hero"')}</div>
        </div>
      </div>

      <div class="uploader">
        <span class="uploader__label">Imagen de bienvenida</span>
        <div class="uploader__zona">
          <button type="button" class="uploader__btn" id="btn-bienv">Subir imagen</button>
          <span class="uploader__hint" id="hint-bienv">Acompaña el texto “Diseñado para ti”.</span>
          <div class="uploader__previa" id="previa-bienv">${previaSimple(datos.bienvenidaImagen, 'id="quitar-bienv"')}</div>
        </div>
      </div>

      <div class="uploader">
        <span class="uploader__label">Galería del inicio</span>
        <div class="uploader__zona">
          <button type="button" class="uploader__btn" id="btn-gal">Agregar imágenes</button>
          <span class="uploader__hint" id="hint-gal">Podés subir varias. Se muestran en el mosaico del inicio.</span>
        </div>
        <div class="galeria-edit" id="gal-items">${thumbsGaleria()}</div>
      </div>

      <input type="file" accept="image/*" id="file-hero" hidden>
      <input type="file" accept="image/*" id="file-bienv" hidden>
      <input type="file" accept="image/*" id="file-gal" hidden multiple>

      <p class="cab-form__error" id="sitio-msg"></p>
      <div class="acciones">
        <button class="btn btn--primario" id="sitio-guardar">Guardar contenido</button>
      </div>
    </div>`;

  wire();
}

async function conSubida(btn, hint, fn) {
  const txt = btn.textContent;
  btn.disabled = true; btn.textContent = "Subiendo…";
  hint.textContent = "Subiendo a Cloudinary…"; hint.style.color = "";
  try { await fn(); hint.textContent = "Listo ✓"; }
  catch (err) { console.error(err); hint.textContent = err.message || "No se pudo subir."; hint.style.color = "var(--error)"; }
  finally { btn.disabled = false; btn.textContent = txt; }
}

function wire() {
  const fileHero = cont.querySelector("#file-hero");
  const fileBienv = cont.querySelector("#file-bienv");
  const fileGal = cont.querySelector("#file-gal");

  cont.querySelector("#btn-hero").addEventListener("click", () => fileHero.click());
  fileHero.addEventListener("change", async () => {
    const f = fileHero.files?.[0]; if (!f) return;
    await conSubida(cont.querySelector("#btn-hero"), cont.querySelector("#hint-hero"), async () => {
      const { url } = await subirImagen(f);
      datos.heroImagen = url;
      cont.querySelector("#previa-hero").innerHTML = previaSimple(url, 'id="quitar-hero"');
      bindQuitarSimple("#quitar-hero", "heroImagen", "#previa-hero");
    });
    fileHero.value = "";
  });

  cont.querySelector("#btn-bienv").addEventListener("click", () => fileBienv.click());
  fileBienv.addEventListener("change", async () => {
    const f = fileBienv.files?.[0]; if (!f) return;
    await conSubida(cont.querySelector("#btn-bienv"), cont.querySelector("#hint-bienv"), async () => {
      const { url } = await subirImagen(f);
      datos.bienvenidaImagen = url;
      cont.querySelector("#previa-bienv").innerHTML = previaSimple(url, 'id="quitar-bienv"');
      bindQuitarSimple("#quitar-bienv", "bienvenidaImagen", "#previa-bienv");
    });
    fileBienv.value = "";
  });

  cont.querySelector("#btn-gal").addEventListener("click", () => fileGal.click());
  fileGal.addEventListener("change", async () => {
    const files = [...(fileGal.files || [])]; if (!files.length) return;
    await conSubida(cont.querySelector("#btn-gal"), cont.querySelector("#hint-gal"), async () => {
      for (const f of files) { const { url } = await subirImagen(f); datos.galeria.push(url); }
      cont.querySelector("#gal-items").innerHTML = thumbsGaleria();
      bindQuitarGaleria();
    });
    fileGal.value = "";
  });

  bindQuitarSimple("#quitar-hero", "heroImagen", "#previa-hero");
  bindQuitarSimple("#quitar-bienv", "bienvenidaImagen", "#previa-bienv");
  bindQuitarGaleria();

  cont.querySelector("#sitio-guardar").addEventListener("click", guardar);
}

function bindQuitarSimple(sel, campo, previaSel) {
  const b = cont.querySelector(sel);
  if (b) b.addEventListener("click", () => { datos[campo] = ""; cont.querySelector(previaSel).innerHTML = ""; });
}

function bindQuitarGaleria() {
  cont.querySelectorAll("[data-quitar-galeria]").forEach((b) => {
    b.addEventListener("click", () => {
      datos.galeria.splice(Number(b.dataset.quitarGaleria), 1);
      cont.querySelector("#gal-items").innerHTML = thumbsGaleria();
      bindQuitarGaleria();
    });
  });
}

async function guardar() {
  const btn = cont.querySelector("#sitio-guardar");
  const msg = cont.querySelector("#sitio-msg");
  btn.disabled = true; btn.textContent = "Guardando…"; msg.textContent = ""; msg.style.color = "";
  try {
    await guardarContenido(datos);
    msg.style.color = "var(--exito)";
    msg.textContent = "Contenido guardado. Se verá en el inicio.";
  } catch (err) {
    console.error(err);
    msg.style.color = "var(--error)";
    msg.textContent = "No se pudo guardar. Probá de nuevo.";
  } finally {
    btn.disabled = false; btn.textContent = "Guardar contenido";
  }
}
