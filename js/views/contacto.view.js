/* ===================================================================
   contacto.view.js · Formulario de contacto público (RF-004)
   Envía consultas/sugerencias a Firestore (colección "consultas"),
   que el panel admin (RF-009) lee y responde. Valida campos obligatorios.
   No requiere sesión.
   =================================================================== */

import { enviarConsulta } from "../services/consultas.service.js";

const CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>`;
const ICO_tel = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.4-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>`;
const ICO_pin = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

const esCorreoValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function setError(cont, id, msg) {
  const w = cont.querySelector(`[data-campo="${id}"]`);
  if (!w) return;
  w.classList.toggle("error", !!msg);
  const a = w.querySelector(".ayuda");
  if (a) a.textContent = msg || "";
}

function vistaExito(cont) {
  cont.querySelector(".contacto__form").innerHTML = `
    <div class="contacto-ok">
      <div class="contacto-ok__icono">${CHECK}</div>
      <h3>¡Gracias por escribirnos!</h3>
      <p>Recibimos tu mensaje y te responderemos pronto al correo que dejaste.</p>
      <button class="btn btn--secundario" id="otro-mensaje">Enviar otro mensaje</button>
    </div>`;
  cont.querySelector("#otro-mensaje").addEventListener("click", () => montarFormulario(cont));
}

function montarFormulario(cont) {
  cont.querySelector(".contacto__form").innerHTML = `
    <form id="form-contacto" novalidate>
      <div class="campo" data-campo="nombre">
        <label for="c-nombre">Nombre</label>
        <input id="c-nombre" type="text" placeholder="Tu nombre" autocomplete="name">
        <p class="ayuda"></p>
      </div>
      <div class="campo" data-campo="correo">
        <label for="c-correo">Correo electrónico</label>
        <input id="c-correo" type="email" placeholder="vos@correo.com" autocomplete="email">
        <p class="ayuda"></p>
      </div>
      <div class="campo" data-campo="mensaje">
        <label for="c-mensaje">Mensaje</label>
        <textarea id="c-mensaje" placeholder="Contanos tu consulta o sugerencia…"></textarea>
        <p class="ayuda"></p>
      </div>
      <button type="submit" class="btn btn--acento" id="c-enviar">Enviar mensaje</button>
    </form>`;
  wireFormulario(cont);
}

function wireFormulario(cont) {
  cont.querySelector("#form-contacto").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = cont.querySelector("#c-nombre").value.trim();
    const correo = cont.querySelector("#c-correo").value.trim();
    const mensaje = cont.querySelector("#c-mensaje").value.trim();

    ["nombre", "correo", "mensaje"].forEach((id) => setError(cont, id, ""));
    let ok = true;
    if (!nombre) { setError(cont, "nombre", "Ingresá tu nombre."); ok = false; }
    if (!correo) { setError(cont, "correo", "Ingresá tu correo."); ok = false; }
    else if (!esCorreoValido(correo)) { setError(cont, "correo", "El correo no es válido."); ok = false; }
    if (!mensaje) { setError(cont, "mensaje", "Escribí tu mensaje."); ok = false; }
    if (!ok) return;

    const btn = cont.querySelector("#c-enviar");
    btn.disabled = true; btn.textContent = "Enviando…";
    try {
      await enviarConsulta({ nombre, correo, mensaje });
      vistaExito(cont);
    } catch (err) {
      console.error(err);
      btn.disabled = false; btn.textContent = "Enviar mensaje";
      setError(cont, "mensaje", "No se pudo enviar. Revisá tu conexión e intentá de nuevo.");
    }
  });
}

export default {
  render() {
    return `
      <section class="contacto wrap">
        <div class="contacto__head">
          <span class="eyebrow">RF-004 · Contacto</span>
          <h1 style="font-size:var(--t-2xl);">Conversemos</h1>
          <p>¿Tenés una consulta o una sugerencia? Escribinos y te respondemos pronto.</p>
        </div>

        <div class="contacto__grid">
          <aside class="contacto__info">
            <h2>Hospedaje Bambú</h2>
            <p class="intro">Cabinas de bambú con vistas naturales, en un terreno privado y seguro.</p>
            <div class="contacto__dato">
              <div class="ico">${ICO_tel}</div>
              <div><div class="k">Teléfono</div><div class="v"><a href="tel:+50627734949">2773-4949</a></div></div>
            </div>
            <div class="contacto__dato">
              <div class="ico">${ICO_pin}</div>
              <div><div class="k">Ubicación</div><div class="v">Linda Vista, San Vito de Coto Brus, Costa Rica</div></div>
            </div>
          </aside>

          <div class="contacto__form"></div>
        </div>
      </section>`;
  },

  init(root) {
    montarFormulario(root);
  },
};
