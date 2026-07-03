/* ===================================================================
   sitio.service.js · Contenido editable del sitio (imágenes del landing)
   Un único documento sitio/landing con las imágenes que el admin puede
   cambiar: hero, bienvenida y galería. El landing las lee y las usa.
   =================================================================== */

import { db } from "./firebase.config.js";
import {
  doc, getDoc, setDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const REF = () => doc(db, "sitio", "landing");

/** Devuelve el contenido del landing (o {} si aún no existe). */
export async function obtenerContenido() {
  const snap = await getDoc(REF());
  return snap.exists() ? snap.data() : {};
}

/** Guarda (merge) el contenido del landing. */
export function guardarContenido(datos) {
  return setDoc(REF(), { ...datos, actualizadoEn: serverTimestamp() }, { merge: true });
}
