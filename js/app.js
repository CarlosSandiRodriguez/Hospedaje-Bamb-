/* ===================================================================
   app.js · Punto de entrada de la aplicación
   - Inicializa Firebase (al importar firebase.config).
   - Observa la sesión y ajusta el botón de cuenta.
   - Conecta el menú móvil.
   - Define las rutas y arranca el router SPA.
   =================================================================== */

import { observarSesion, obtenerPerfil } from "./services/auth.service.js";
import { definirRutas, iniciarRouter } from "./router.js";

/* ---- Rutas → vistas (carga diferida) ---- */
definirRutas(
  {
    "/inicio":   () => import("./views/inicio.view.js"),
    "/cabinas":  () => import("./views/cabinas.view.js"),
    "/cabina/:id": () => import("./views/cabina.view.js"),
    "/reservar": () => import("./views/reservar.view.js"),
    "/reservar/:id": () => import("./views/reservar.view.js"),
    "/mis-reservas": () => import("./views/mis-reservas.view.js"),
    "/resenas":  () => import("./views/resenas.view.js"),
    "/contacto": () => import("./views/contacto.view.js"),
    "/cuenta":   () => import("./views/cuenta.view.js"),
    "/admin":    () => import("./views/admin.view.js"),
  },
  {
    contenedor: document.getElementById("app"),
    fallback:   () => import("./views/noencontrado.view.js"),
  }
);

/* ---- Menú móvil ---- */
document.querySelector(".nav__toggle")?.addEventListener("click", () => {
  document.querySelector(".nav")?.classList.toggle("is-open");
});

/* ---- Sesión: botón de cuenta + enlace Admin según rol ---- */
observarSesion(async (usuario) => {
  const btn = document.getElementById("btn-cuenta");
  if (btn) {
    btn.textContent = usuario ? "Mi cuenta" : "Ingresar";
    btn.setAttribute("href", "#/cuenta");
  }
  // El enlace "Admin" solo se muestra a administradores (UX; la seguridad
  // real está en las Security Rules de Firestore).
  const navAdmin = document.getElementById("nav-admin");
  let esAdmin = false;
  if (usuario) {
    const perfil = await obtenerPerfil(usuario.uid).catch(() => null);
    esAdmin = perfil?.rol === "admin";
  }
  if (navAdmin) navAdmin.style.display = esAdmin ? "" : "none";
});

/* ---- Arranque ---- */
iniciarRouter();
