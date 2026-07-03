/* ===================================================================
   resenas.service.js · Reseñas (RF-005)
   Se habilitan solo para clientes con una reserva COMPLETADA (aprobada
   y con fecha de salida ya pasada). Esa verificación se hace en la vista
   (Mis reservaciones), donde se conoce el estado de la reserva.
   =================================================================== */

import { db } from "./firebase.config.js";
import {
  collection, addDoc, getDocs, query, where, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL = "resenas";

/** Crea una reseña con calificación (1–5) y comentario (RF-005). */
export function crearResena({ usuarioId, usuarioNombre, habitacionId, habitacionNombre, reservaId, calificacion, comentario }) {
  return addDoc(collection(db, COL), {
    usuarioId, usuarioNombre: usuarioNombre || "",
    habitacionId, habitacionNombre: habitacionNombre || "",
    reservaId: reservaId || "",
    calificacion, comentario: comentario || "",
    creadoEn: serverTimestamp(),
  });
}

/** Reseñas de una cabina. Ordena en el cliente (sin índice compuesto). */
export async function resenasDeHabitacion(habitacionId) {
  const q = query(collection(db, COL), where("habitacionId", "==", habitacionId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.creadoEn?.seconds ?? 0) - (a.creadoEn?.seconds ?? 0));
}

/** Todas las reseñas (para la página pública). Ordenadas por fecha desc. */
export async function listarResenas() {
  const snap = await getDocs(collection(db, COL));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.creadoEn?.seconds ?? 0) - (a.creadoEn?.seconds ?? 0));
}
