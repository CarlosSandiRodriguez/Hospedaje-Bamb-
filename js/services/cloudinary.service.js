/* ===================================================================
   cloudinary.service.js · Subida de imágenes a Cloudinary (RF-007)
   Subida UNSIGNED: usa el cloud name + un upload preset sin firma.
   Como no hay backend, el preset queda visible en el cliente; por eso
   conviene restringirlo (carpeta, formatos, tamaño) en la consola de
   Cloudinary. Devuelve la secure_url que se guarda en Firestore.
   =================================================================== */

const CLOUD_NAME = "jtawk27l";
const UPLOAD_PRESET = "Cabinas";
const ENDPOINT = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

/**
 * Sube un archivo de imagen a Cloudinary y devuelve { url, publicId }.
 * @param {File} file  archivo proveniente de un <input type="file">
 */
export async function subirImagen(file) {
  if (!file) throw new Error("No hay archivo para subir.");
  if (!file.type?.startsWith("image/")) throw new Error("El archivo debe ser una imagen.");

  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", UPLOAD_PRESET);
  // La carpeta se define en el preset (Settings → Upload → Cabinas).

  const res = await fetch(ENDPOINT, { method: "POST", body: fd });
  if (!res.ok) {
    let msg = "No se pudo subir la imagen.";
    try { msg = (await res.json())?.error?.message || msg; } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  return { url: data.secure_url, publicId: data.public_id };
}
