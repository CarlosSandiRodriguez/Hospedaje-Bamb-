/* ===================================================================
   cloudinary.js · Utilitario de LECTURA para Cloudinary.
   No sube nada (eso será el cloudinary.service del panel admin).
   Solo inserta transformaciones de entrega en una URL ya guardada,
   para servir imágenes optimizadas (formato y calidad automáticos,
   tamaño acotado) sin necesidad de credenciales.
   =================================================================== */

/**
 * Devuelve la URL de Cloudinary con transformaciones de entrega.
 * Si la URL no es de Cloudinary, la regresa intacta.
 *   optimizar(url, { w: 800, h: 500, crop: "fill" })
 */
export function optimizar(url, { w, h, crop = "fill" } = {}) {
  if (!url || !url.includes("/upload/")) return url;
  const t = [
    "f_auto", "q_auto",
    w && `w_${w}`,
    h && `h_${h}`,
    w && h && `c_${crop}`,
  ].filter(Boolean).join(",");
  return url.replace("/upload/", `/upload/${t}/`);
}
