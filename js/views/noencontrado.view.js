/* noencontrado.view.js · Ruta inexistente (404) */
export default {
  render() {
    return `
      <section class="seccion wrap placeholder">
        <div class="heli">❧</div>
        <span class="eyebrow">Error 404</span>
        <h2>Esta página se perdió en la selva</h2>
        <p>La ruta que buscás no existe. Volvé al inicio para seguir explorando.</p>
        <a href="#/inicio" class="btn btn--primario" style="margin-top:var(--sp-5);">Ir al inicio</a>
      </section>
    `;
  },
};
