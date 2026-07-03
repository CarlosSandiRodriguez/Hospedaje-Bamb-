/* ===================================================================
   cuenta.view.js · Ingresar / Crear cuenta / Perfil (RF-001)
   Conectada a auth.service.js. Maneja la sesión con observarSesion:
   sin sesión → formularios; con sesión → perfil.
   =================================================================== */

import {
  registrar, iniciarSesion, iniciarConGoogle, cerrarSesion,
  obtenerPerfil, observarSesion,
} from "../services/auth.service.js";
import { escapeHtml } from "../utils/dom.js";

/* --- Mapeo de errores de Firebase a mensajes claros --- */
const ERRORES = {
  "auth/email-already-in-use":  "Ese correo ya está registrado. Probá iniciar sesión.",
  "auth/invalid-email":         "El correo no tiene un formato válido.",
  "auth/missing-password":      "Ingresá tu contraseña.",
  "auth/weak-password":         "La contraseña debe tener al menos 6 caracteres.",
  "auth/invalid-credential":    "Correo o contraseña incorrectos.",
  "auth/wrong-password":        "Correo o contraseña incorrectos.",
  "auth/user-not-found":        "No encontramos una cuenta con ese correo.",
  "auth/too-many-requests":     "Demasiados intentos. Esperá un momento y probá de nuevo.",
  "auth/network-request-failed":"Sin conexión. Revisá tu internet e intentá de nuevo.",
  "auth/popup-closed-by-user":  "Cerraste la ventana de Google antes de terminar.",
  "auth/popup-blocked":         "El navegador bloqueó la ventana de Google. Permitila e intentá otra vez.",
};
const mensajeError = (code) => ERRORES[code] || "Algo salió mal. Probá de nuevo.";

const HELI = `<svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M20 36 V14" stroke="#E2A755" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M20 16c-5-3-9-2-12-6 5-1 9 0 12 4Z" fill="#E2A755"/>
  <path d="M20 21c-5-2-9 0-13-3 5-2 9-1 13 2Z" fill="#15332A"/>
  <path d="M20 18c5-3 9-2 12-7-5-1-9 0-12 5Z" fill="#15332A"/>
  <path d="M20 23c5-2 9 0 12-4-5-1-8 0-12 3Z" fill="#E2A755"/></svg>`;

const G_ICON = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24c0-1.6-.1-2.8-.4-4H24v8.5h11.8c-.2 1.9-1.5 4.8-4.4 6.7l-.04.3 6.4 4.9.4.04C42.2 36.5 45 30.8 45 24z"/><path fill="#34A853" d="M24 46c5.8 0 10.6-1.9 14.2-5.2l-6.8-5.2c-1.8 1.3-4.3 2.2-7.4 2.2-5.6 0-10.4-3.8-12.1-9l-.3.02-6.6 5.1-.1.3C8.3 41 15.6 46 24 46z"/><path fill="#FBBC05" d="M11.9 28.8C11.5 27.6 11.2 26.3 11.2 25s.3-2.6.7-3.8l-.02-.3-6.7-5.2-.2.1C3.7 18.9 3 21.4 3 25s.7 6.1 1.9 8.9l7-5.1z"/><path fill="#EA4335" d="M24 11.5c4 0 6.6 1.7 8.2 3.2l6-5.8C34.6 5.5 29.8 3.5 24 3.5 15.6 3.5 8.3 8.5 4.9 16.1l7 5.1C13.6 15.3 18.4 11.5 24 11.5z"/></svg>`;

let unsub = null;
let modo = "login"; // "login" | "registro"

/* ======================= PLANTILLAS ======================= */

function campo({ id, label, type = "text", placeholder = "", ayuda = "", autocomplete = "" }) {
  return `
    <div class="campo" data-campo="${id}">
      <label for="${id}">${label}</label>
      <input id="${id}" name="${id}" type="${type}" placeholder="${placeholder}"
             autocomplete="${autocomplete}">
      <p class="ayuda">${ayuda}</p>
    </div>`;
}

function vistaAuth() {
  const esLogin = modo === "login";
  const campos = esLogin
    ? campo({ id: "correo", label: "Correo electrónico", type: "email", placeholder: "vos@correo.com", autocomplete: "email" })
      + campo({ id: "password", label: "Contraseña", type: "password", placeholder: "••••••••", autocomplete: "current-password" })
    : campo({ id: "nombre", label: "Nombre completo", placeholder: "Ana Jiménez", autocomplete: "name" })
      + campo({ id: "correo", label: "Correo electrónico", type: "email", placeholder: "vos@correo.com", autocomplete: "email" })
      + campo({ id: "telefono", label: "Teléfono", type: "tel", placeholder: "8888-8888", autocomplete: "tel" })
      + campo({ id: "password", label: "Contraseña", type: "password", placeholder: "Mínimo 6 caracteres", ayuda: "Al menos 6 caracteres.", autocomplete: "new-password" })
      + campo({ id: "password2", label: "Repetir contraseña", type: "password", placeholder: "••••••••", autocomplete: "new-password" });

  return `
  <div class="auth-card">
    <div class="auth-card__head">
      <span class="heli">${HELI}</span>
      <h2>${esLogin ? "Bienvenido de nuevo" : "Creá tu cuenta"}</h2>
      <p>${esLogin ? "Ingresá para gestionar tus reservas." : "Reservá y seguí tus estadías en Bambú."}</p>
    </div>

    <div class="auth-tabs" role="tablist">
      <button class="auth-tab ${esLogin ? "is-active" : ""}" data-modo="login" role="tab">Ingresar</button>
      <button class="auth-tab ${!esLogin ? "is-active" : ""}" data-modo="registro" role="tab">Crear cuenta</button>
    </div>

    <div class="auth-alerta" id="auth-alerta" role="alert"></div>

    <form class="auth-form" id="auth-form" novalidate>
      ${campos}
      <button type="submit" class="btn btn--primario" id="auth-submit">
        ${esLogin ? "Ingresar" : "Crear cuenta"}
      </button>
    </form>

    <div class="auth-divisor">o</div>
    <button class="btn-google" id="btn-google" type="button">${G_ICON} Continuar con Google</button>
  </div>`;
}

function inicial(nombre, correo) {
  const base = (nombre || correo || "?").trim();
  return base ? base[0].toUpperCase() : "?";
}

function vistaPerfil(user, perfil) {
  const nombre = perfil?.nombre || user.displayName || "Huésped";
  const correo = perfil?.correo || user.email || "—";
  const telefono = perfil?.telefono || "—";
  const rol = perfil?.rol || "cliente";

  return `
  <div class="perfil-card">
    <div class="perfil-card__top">
      <div class="perfil-avatar">${escapeHtml(inicial(nombre, correo))}</div>
      <h2>${escapeHtml(nombre)}</h2>
      <span class="perfil-rol">${escapeHtml(rol)}</span>
    </div>
    <div class="perfil-card__body">
      <div class="perfil-dato"><span class="k">Correo</span><span class="v">${escapeHtml(correo)}</span></div>
      <div class="perfil-dato"><span class="k">Teléfono</span><span class="v">${escapeHtml(telefono)}</span></div>
      <div class="perfil-acciones">
        <a href="#/mis-reservas" class="btn btn--secundario">Mis reservaciones</a>
        <button class="btn btn--primario" id="btn-salir">Cerrar sesión</button>
      </div>
    </div>
  </div>`;
}

/* ======================= VALIDACIÓN ======================= */

function setError(cont, id, msg) {
  const wrap = cont.querySelector(`[data-campo="${id}"]`);
  if (!wrap) return;
  wrap.classList.toggle("error", !!msg);
  const ayuda = wrap.querySelector(".ayuda");
  if (msg) ayuda.textContent = msg;
}

function limpiarErrores(cont) {
  cont.querySelectorAll(".campo.error").forEach((c) => c.classList.remove("error"));
  const alerta = cont.querySelector("#auth-alerta");
  if (alerta) { alerta.classList.remove("is-shown"); alerta.textContent = ""; }
}

function mostrarAlerta(cont, msg) {
  const alerta = cont.querySelector("#auth-alerta");
  if (alerta) { alerta.textContent = msg; alerta.classList.add("is-shown"); }
}

const esCorreoValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function validar(cont, datos) {
  let ok = true;
  const fallar = (id, msg) => { setError(cont, id, msg); ok = false; };

  if (modo === "registro" && !datos.nombre)        fallar("nombre", "Ingresá tu nombre.");
  if (!datos.correo)                                fallar("correo", "Ingresá tu correo.");
  else if (!esCorreoValido(datos.correo))           fallar("correo", "El correo no es válido.");
  if (modo === "registro" && !datos.telefono)       fallar("telefono", "Ingresá un teléfono de contacto.");
  if (!datos.password)                              fallar("password", "Ingresá tu contraseña.");
  else if (modo === "registro" && datos.password.length < 6) fallar("password", "Mínimo 6 caracteres.");
  if (modo === "registro" && datos.password !== datos.password2) fallar("password2", "Las contraseñas no coinciden.");

  return ok;
}

/* ======================= EVENTOS ======================= */

function wireAuth(cont, root) {
  // Cambiar entre Ingresar / Crear cuenta
  cont.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      modo = tab.dataset.modo;
      cont.innerHTML = vistaAuth();
      wireAuth(cont, root);
    });
  });

  // Envío del formulario
  const form = cont.querySelector("#auth-form");
  const submit = cont.querySelector("#auth-submit");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores(cont);

    const datos = {
      nombre:    form.nombre?.value.trim() || "",
      correo:    form.correo?.value.trim() || "",
      telefono:  form.telefono?.value.trim() || "",
      password:  form.password?.value || "",
      password2: form.password2?.value || "",
    };
    if (!validar(cont, datos)) return;

    submit.disabled = true;
    const textoOriginal = submit.textContent;
    submit.textContent = modo === "login" ? "Ingresando…" : "Creando cuenta…";

    try {
      if (modo === "login") {
        await iniciarSesion(datos.correo, datos.password);
      } else {
        await registrar(datos);
      }
      // observarSesion detecta el cambio y muestra el perfil.
    } catch (err) {
      submit.disabled = false;
      submit.textContent = textoOriginal;
      // Caso especial RF-001: correo ya registrado → pasar a Ingresar.
      if (err.code === "auth/email-already-in-use") {
        modo = "login";
        cont.innerHTML = vistaAuth();
        wireAuth(cont, root);
        cont.querySelector("#correo").value = datos.correo;
        mostrarAlerta(cont, mensajeError(err.code));
      } else {
        mostrarAlerta(cont, mensajeError(err.code));
      }
    }
  });

  // Ingreso con Google
  cont.querySelector("#btn-google").addEventListener("click", async () => {
    limpiarErrores(cont);
    try {
      await iniciarConGoogle();
    } catch (err) {
      mostrarAlerta(cont, mensajeError(err.code));
    }
  });
}

function wirePerfil(cont) {
  cont.querySelector("#btn-salir")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await cerrarSesion(); } catch { e.target.disabled = false; }
  });
}

/* ======================= VISTA ======================= */

export default {
  render() {
    return `
      <section class="auth-screen wrap">
        <div class="auth-root" id="cuenta-root">
          <div class="auth-cargando">Cargando…</div>
        </div>
      </section>`;
  },

  init(root) {
    const cont = root.querySelector("#cuenta-root");
    // observarSesion emite el estado actual al suscribirse y en cada cambio.
    unsub = observarSesion(async (user) => {
      if (user) {
        const perfil = await obtenerPerfil(user.uid).catch(() => null);
        cont.innerHTML = vistaPerfil(user, perfil);
        wirePerfil(cont);
      } else {
        cont.innerHTML = vistaAuth();
        wireAuth(cont, root);
      }
    });
  },

  destroy() {
    if (unsub) unsub();
    unsub = null;
    modo = "login";
  },
};
