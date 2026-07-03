/* ===================================================================
   router.js · Router SPA por hash (#/ruta) — navegación fluida sin
   recargar la página. Soporta rutas exactas (#/cabinas) y rutas con
   parámetro (#/cabina/:id). Cada vista exporta render() y, opcional,
   init(nodo, params) y destroy().
   =================================================================== */

const exactas  = new Map();   // "/cabinas"      -> loader
const patrones = [];          // { regex, claves, loader } para "/cabina/:id"
let notFound = null;
let mountEl = null;
let current = null;

/** Registra las rutas. Claves con ":" se tratan como parámetros. */
export function definirRutas(config, { contenedor, fallback }) {
  for (const [path, loader] of Object.entries(config)) {
    if (path.includes(":")) {
      const claves = [];
      const regex = new RegExp(
        "^" + path.replace(/:[^/]+/g, (m) => { claves.push(m.slice(1)); return "([^/]+)"; }) + "$"
      );
      patrones.push({ regex, claves, loader });
    } else {
      exactas.set(path, loader);
    }
  }
  notFound = fallback;
  mountEl = contenedor;
}

function rutaActual() {
  const hash = location.hash.replace(/^#/, "") || "/inicio";
  return hash.split("?")[0];
}

/** Resuelve un path a { loader, params }. */
function emparejar(path) {
  if (exactas.has(path)) return { loader: exactas.get(path), params: {} };
  for (const { regex, claves, loader } of patrones) {
    const m = path.match(regex);
    if (m) {
      const params = {};
      claves.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      return { loader, params };
    }
  }
  return { loader: notFound, params: {} };
}

async function resolver() {
  const path = rutaActual();
  const { loader, params } = emparejar(path);
  if (!loader) return;

  if (current?.destroy) current.destroy();

  const modulo = await loader();
  const vista = modulo.default || modulo;

  const salida = await vista.render(params);
  mountEl.innerHTML = "";
  if (typeof salida === "string") {
    mountEl.innerHTML = `<div class="view">${salida}</div>`;
  } else {
    const wrap = document.createElement("div");
    wrap.className = "view";
    wrap.append(salida);
    mountEl.append(wrap);
  }

  if (vista.init) vista.init(mountEl, params);
  current = vista;

  // Enlace activo en la navbar (coincidencia exacta o por prefijo de sección).
  document.querySelectorAll(".nav__links a").forEach((a) => {
    const href = a.getAttribute("href")?.replace(/^#/, "") || "";
    a.classList.toggle("is-active", href === path || (href !== "/inicio" && path.startsWith(href)));
  });

  document.querySelector(".nav")?.classList.remove("is-open");
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

export function iniciarRouter() {
  window.addEventListener("hashchange", resolver);
  resolver();
}

export function ir(path) {
  location.hash = path;
}
