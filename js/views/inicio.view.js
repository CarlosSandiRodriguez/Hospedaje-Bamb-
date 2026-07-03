/* ===================================================================
   inicio.view.js · Landing completo de Hospedaje Bambú
   Ubicación: Linda Vista, San Vito de Coto Brus, Puntarenas, Costa Rica.
   Secciones: hero + buscador · bienvenida · experiencia · cabinas
   destacadas · galería · reseñas · CTA final.
   =================================================================== */

import { ir } from "../router.js";
import { obtenerContenido } from "../services/sitio.service.js";
import { listarHabitacionesActivas } from "../services/habitaciones.service.js";
import { optimizar } from "../utils/cloudinary.js";
import { escapeHtml } from "../utils/dom.js";

/* --- Iconos (line icons inline) --- */
const ICO = {
  vista:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19h18"/><path d="m3 19 6-9 3.5 4.5L16 9l5 10"/><circle cx="17" cy="6" r="1.6"/></svg>`,
  escudo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.4 3 7.7 7 9 4-1.3 7-4.6 7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>`,
  plato:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18"/><path d="M12 11a9 8 0 0 1 9 8H3a9 8 0 0 1 9-8Z"/><path d="M12 6v0"/></svg>`,
  ave:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 7h.01"/><path d="M3.4 18C8 18 11 15 11 9a5 5 0 0 1 5-5 4 4 0 0 1 4 4c0 7-5 11-12 11"/><path d="M11 9a5 5 0 0 0-5 5"/></svg>`,
};

const HELI = `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M20 36 V14" stroke="#E2A755" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M20 16c-5-3-9-2-12-6 5-1 9 0 12 4Z" fill="#E2A755"/>
  <path d="M20 21c-5-2-9 0-13-3 5-2 9-1 13 2Z" fill="#15332A"/>
  <path d="M20 18c5-3 9-2 12-7-5-1-9 0-12 5Z" fill="#15332A"/>
  <path d="M20 23c5-2 9 0 12-4-5-1-8 0-12 3Z" fill="#E2A755"/>
</svg>`;

/* --- Datos de ejemplo para cabinas destacadas --- */
const CABINAS_DEMO = [
  { nombre: "Cabina Guayacán", desc: "Para 2 · vista a la montaña, terraza privada y baño propio.", precio: "₡38.000", estrellas: 4, escena: "escena--cabina" },
  { nombre: "Cabina Roble",    desc: "Para 4 · cocina equipada y balcón abierto al valle.",        precio: "₡62.000", estrellas: 5, escena: "escena--canopy" },
  { nombre: "Cabina Tucán",    desc: "Para 2 · la más fresca, rodeada de bambú y aves.",           precio: "₡45.000", estrellas: 5, escena: "escena--rio" },
];

const estrellasHTML = (n) =>
  "★".repeat(n) + `<span class="vacia">${"★".repeat(5 - n)}</span>`;

const colones = (n) => (typeof n === "number" ? "₡" + n.toLocaleString("es-CR") : (n || "—"));
const ESCENAS = ["escena--cabina", "escena--canopy", "escena--rio", "escena--golfo", "escena--bambu"];

/* --- Galería del inicio: escenas por defecto (con respaldo de gradiente) --- */
const SLIDES_DEFAULT = [
  { cls: "escena--canopy", cap: "Vistas de montaña" },
  { cls: "escena--golfo",  cap: "Atardecer en el valle" },
  { cls: "escena--bambu",  cap: "Cañas de bambú" },
  { cls: "escena--cabina", cap: "Cabinas" },
  { cls: "escena--rio",    cap: "Naturaleza alrededor" },
];

function slideEscena(e) {
  return `<div class="carrusel__media"><div class="escena ${e.cls}"></div></div>${e.cap ? `<figcaption>${escapeHtml(e.cap)}</figcaption>` : ""}`;
}
function slideImagen(url) {
  return `<div class="carrusel__media"><div class="escena escena--canopy"></div>
    <img src="${escapeHtml(optimizar(url, { w: 1400, h: 800 }))}" alt="" onerror="this.remove()"></div>`;
}

/** Construye el markup del carrusel a partir de una lista de "slides" (HTML interno). */
function construirCarrusel(slidesHTML) {
  const slides = slidesHTML.map((s, i) => `<figure class="carrusel__slide ${i === 0 ? "is-active" : ""}">${s}</figure>`).join("");
  const dots = slidesHTML.map((_, i) => `<button class="carrusel__dot ${i === 0 ? "is-active" : ""}" data-idx="${i}" aria-label="Imagen ${i + 1}"></button>`).join("");
  return `<div class="carrusel" id="carrusel">
    <div class="carrusel__pista">${slides}</div>
    <div class="carrusel__dots">${dots}</div>
  </div>`;
}

/** Tarjeta de cabina destacada (soporta datos reales de Firestore o demo). */
function tarjetaCabina(c, i) {
  const nombre = c.nombre || "Cabina";
  const desc = c.descripcion || c.desc || "";
  const precio = typeof c.precioNoche === "number" ? colones(c.precioNoche) : (c.precio || "—");
  const escena = c.escena || ESCENAS[i % ESCENAS.length];
  const href = c.id ? `#/cabina/${encodeURIComponent(c.id)}` : "#/cabinas";
  const img = c.imagen
    ? `<img class="cabina__img" src="${escapeHtml(optimizar(c.imagen, { w: 700, h: 360 }))}" alt="${escapeHtml(nombre)}" loading="lazy" onerror="this.remove()">`
    : "";
  const cap = Number.isFinite(c.capacidad) ? `<span class="chip">Hasta ${c.capacidad} huéspedes</span>` : "";
  return `
    <article class="cabina reveal is-visible">
      <a href="${href}" class="cabina__foto" aria-label="Ver ${escapeHtml(nombre)}">
        <div class="escena ${escena}" style="height:100%"></div>${img}
        <span class="cabina__tag">Disponible</span>
      </a>
      <div class="cabina__cuerpo">
        <h3>${escapeHtml(nombre)}</h3>
        <p class="cabina__desc">${escapeHtml(desc)}</p>
        ${cap ? `<div class="cabina__chips">${cap}</div>` : ""}
        <div class="cabina__pie">
          <span class="cabina__precio">${escapeHtml(precio)} <small>/ noche</small></span>
          <a href="${href}" class="btn btn--secundario btn--mini">Ver cabina</a>
        </div>
      </div>
    </article>`;
}

export default {
  render() {
    return `
    <!-- ===== HERO ===== -->
    <section class="hero">
      <div class="wrap hero__inner">
        <p class="eyebrow hero__eyebrow">Linda Vista · San Vito de Coto Brus · Costa Rica</p>
        <h1>Donde la montaña respira y las vistas lo calman todo.</h1>
        <p class="hero__lead">
          Cabinas de bambú en un terreno privado de Linda Vista, San Vito.
          Despertá con el clima fresco de la montaña, vistas que se abren al
          valle y la tranquilidad de un lugar seguro.
        </p>
        <div class="hero__cta">
          <a href="#/reservar" class="btn btn--acento">Reservar mi estadía</a>
          <a href="#/cabinas" class="btn btn--fantasma">Ver las cabinas</a>
        </div>

        <!-- Buscador de disponibilidad (RF-002) -->
        <form class="buscador" id="buscador" novalidate>
          <div class="buscador__campo">
            <label for="b-entrada">Entrada</label>
            <input type="date" id="b-entrada" name="entrada">
          </div>
          <div class="buscador__campo">
            <label for="b-salida">Salida</label>
            <input type="date" id="b-salida" name="salida">
          </div>
          <div class="buscador__campo">
            <label for="b-huespedes">Huéspedes</label>
            <select id="b-huespedes" name="huespedes">
              <option value="1">1 huésped</option>
              <option value="2" selected>2 huéspedes</option>
              <option value="3">3 huéspedes</option>
              <option value="4">4 huéspedes</option>
              <option value="5">5+ huéspedes</option>
            </select>
          </div>
          <button type="submit" class="btn btn--primario">Buscar cabinas</button>
        </form>
      </div>
    </section>

    <!-- ===== BIENVENIDA ===== -->
    <section class="seccion wrap">
      <div class="bienvenida">
        <div class="reveal">
          <span class="bienvenida__tag">${HELI} Diseñado para ti</span>
          <h2>Naturaleza y vistas, con la calma de un lugar seguro</h2>
          <p style="color:var(--musgo); margin-bottom:var(--sp-4);">
            En Hospedaje Bambú cada cabina se abre a la montaña. Estamos en un
            terreno privado de Linda Vista, en San Vito de Coto Brus, así que
            descansás tranquilo, con el clima fresco de la altura y vistas
            naturales por todos lados.
          </p>
          <p style="color:var(--musgo);">
            Atendemos como en casa: poca cosa, bien hecha. Esa es la idea.
          </p>
        </div>
        <div class="bienvenida__media reveal" aria-hidden="true">
          <div class="heli">${HELI}</div>
        </div>
      </div>
    </section>

    <!-- ===== EXPERIENCIA / AMENIDADES ===== -->
    <section class="seccion wrap" style="padding-top:0;">
      <div class="sec-head sec-head--center reveal">
        <span class="eyebrow">La experiencia</span>
        <h2>Todo lo que rodea tu estadía</h2>
        <p>San Vito, en las montañas de Coto Brus, regala clima fresco, café
           y naturaleza hasta donde alcanza la vista.</p>
      </div>
      <div class="amenidades">
        <article class="amenidad reveal">
          <div class="amenidad__ico">${ICO.vista}</div>
          <h3>Vistas naturales</h3>
          <p>Montañas, café y bosque que se abren frente a cada cabina.</p>
        </article>
        <article class="amenidad reveal">
          <div class="amenidad__ico">${ICO.escudo}</div>
          <h3>Entorno seguro</h3>
          <p>Terreno privado y resguardado. Descansá con total tranquilidad.</p>
        </article>
        <article class="amenidad reveal">
          <div class="amenidad__ico">${ICO.plato}</div>
          <h3>Restaurante</h3>
          <p>Cocina tica casera, servida con la mejor vista de la zona.</p>
        </article>
        <article class="amenidad reveal">
          <div class="amenidad__ico">${ICO.ave}</div>
          <h3>Naturaleza y aves</h3>
          <p>Clima fresco de altura, senderos y la fauna de Coto Brus.</p>
        </article>
      </div>
    </section>

    <!-- ===== CABINAS DESTACADAS ===== -->
    <section class="seccion wrap" style="padding-top:0;">
      <div class="sec-head reveal">
        <span class="eyebrow">RF-002 · Cabinas</span>
        <h2>Nuestras cabinas</h2>
        <p>Cada una con su carácter. Estas son algunas; mirá todas y su disponibilidad.</p>
      </div>
      <div class="destacadas__grid" id="cabinas-destacadas"></div>
      <div class="destacadas__mas">
        <a href="#/cabinas" class="btn btn--secundario">Ver todas las cabinas</a>
      </div>
    </section>

    <!-- ===== GALERÍA (carrusel) ===== -->
    <section class="seccion wrap" style="padding-top:0;">
      <div class="sec-head sec-head--center reveal">
        <span class="eyebrow">El lugar</span>
        <h2>Un vistazo a Bambú</h2>
      </div>
      <div class="reveal" id="galeria-wrap">
        ${construirCarrusel(SLIDES_DEFAULT.map(slideEscena))}
      </div>
    </section>

    <!-- ===== TESTIMONIOS ===== -->
    <section class="seccion wrap" style="padding-top:0;">
      <div class="sec-head sec-head--center reveal">
        <span class="eyebrow">RF-005 · Reseñas</span>
        <h2>Lo que cuentan nuestros huéspedes</h2>
      </div>
      <div class="testimonios">
        <figure class="testi reveal">
          <div class="estrellas">${estrellasHTML(5)}</div>
          <blockquote>"Despertarse con esas vistas no tiene precio. Clima fresco y un silencio total."</blockquote>
          <figcaption>María F. · San José</figcaption>
        </figure>
        <figure class="testi reveal">
          <div class="estrellas">${estrellasHTML(5)}</div>
          <blockquote>"Nos sentimos seguros todo el tiempo; el terreno es privado y precioso. Volvemos seguro."</blockquote>
          <figcaption>Lukas · Alemania</figcaption>
        </figure>
        <figure class="testi reveal">
          <div class="estrellas">${estrellasHTML(4)}</div>
          <blockquote>"Trato familiar y comida muy rica. La vista desde el restaurante, espectacular."</blockquote>
          <figcaption>Andrea M. · Pérez Zeledón</figcaption>
        </figure>
      </div>
    </section>

    <!-- ===== CTA FINAL ===== -->
    <section class="seccion wrap" style="padding-top:0;">
      <div class="cta-final reveal">
        <span class="eyebrow" style="color:var(--aqua-claro);">Tu próxima escapada</span>
        <h2 style="margin-top:var(--sp-2);">La montaña ya te está esperando</h2>
        <p>Reservá tu cabina en Hospedaje Bambú y vení a respirar hondo.</p>
        <a href="#/reservar" class="btn btn--acento">Reservar mi estadía</a>
      </div>
    </section>
    `;
  },

  init(root) {
    this.montarCabinas(root);
    this.conectarBuscador(root);
    this.activarRevelado(root);
    // El carrusel se activa DESPUÉS de aplicar el contenido del admin,
    // para que opere sobre los slides finales (imágenes reales o gradientes).
    this.aplicarContenido(root).finally(() => this.activarCarrusel(root));
  },

  /** Aplica las imágenes editables del sitio (definidas por el admin). */
  async aplicarContenido(root) {
    let c;
    try { c = await obtenerContenido(); } catch { return; }
    if (!c) return;

    if (c.heroImagen) {
      const hero = root.querySelector(".hero");
      if (hero) {
        hero.style.backgroundImage =
          `linear-gradient(160deg, rgba(31,102,80,.86) 0%, rgba(28,90,71,.9) 58%, rgba(21,73,58,.94) 100%), url("${optimizar(c.heroImagen, { w: 1600, h: 900 })}")`;
        hero.style.backgroundSize = "cover";
        hero.style.backgroundPosition = "center";
      }
    }

    if (c.bienvenidaImagen) {
      const media = root.querySelector(".bienvenida__media");
      if (media) {
        media.innerHTML =
          `<img src="${optimizar(c.bienvenidaImagen, { w: 900, h: 700 })}" alt=""
                style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover;"
                onerror="this.remove()">`;
      }
    }

    if (Array.isArray(c.galeria) && c.galeria.length) {
      const wrap = root.querySelector("#galeria-wrap");
      if (wrap) wrap.innerHTML = construirCarrusel(c.galeria.slice(0, 8).map(slideImagen));
    }
  },

  async montarCabinas(root) {
    const cont = root.querySelector("#cabinas-destacadas");
    if (!cont) return;
    let lista = [];
    try { lista = await listarHabitacionesActivas(); } catch { lista = []; }
    // Si hay cabinas reales, se muestran las 3 primeras; si no, datos de ejemplo.
    const cabinas = (lista && lista.length) ? lista.slice(0, 3) : CABINAS_DEMO;
    cont.innerHTML = cabinas.map(tarjetaCabina).join("");
  },

  /** Carrusel automático (5s) con zoom "ken burns" en el slide activo. */
  activarCarrusel(root) {
    const car = root.querySelector("#carrusel");
    if (!car) return;
    const slides = [...car.querySelectorAll(".carrusel__slide")];
    const dots = [...car.querySelectorAll(".carrusel__dot")];
    if (!slides.length) return;

    const media = (s) => s.querySelector(".carrusel__media");
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let i = 0;

    const mostrar = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, idx) => {
        s.classList.toggle("is-active", idx === i);
        const m = media(s);
        if (!m || reduce) return;
        if (idx === i) {
          // crece lentamente mientras está visible
          m.style.transition = "transform 5.6s linear";
          requestAnimationFrame(() => { m.style.transform = "scale(1.12)"; });
        } else {
          // vuelve atrás al salir
          m.style.transition = "transform .8s var(--ease)";
          m.style.transform = "scale(1)";
        }
      });
      dots.forEach((d, idx) => d.classList.toggle("is-active", idx === i));
    };

    const reiniciar = () => {
      clearInterval(this._timer);
      if (!reduce && slides.length > 1) this._timer = setInterval(() => mostrar(i + 1), 5000);
    };

    dots.forEach((d, idx) => d.addEventListener("click", () => { mostrar(idx); reiniciar(); }));
    car.addEventListener("mouseenter", () => clearInterval(this._timer));
    car.addEventListener("mouseleave", reiniciar);

    mostrar(0);
    reiniciar();
  },

  conectarBuscador(root) {
    const form = root.querySelector("#buscador");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      // TODO: pasar fechas/huéspedes como filtro a la vista de cabinas.
      ir("/cabinas");
    });
  },

  activarRevelado(root) {
    document.body.classList.add("reveal-ready");
    const items = root.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  },

  destroy() {
    clearInterval(this._timer);
    document.body.classList.remove("reveal-ready");
  },
};
