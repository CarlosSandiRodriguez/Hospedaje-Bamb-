/* ===================================================================
   habitaciones.service.js · Cabinas: catálogo y administración
   (RF-002 consultar · RF-007 administrar)
   =================================================================== */

import { db } from "./firebase.config.js";
import {
  collection, getDocs, doc, getDoc, addDoc, updateDoc, deleteDoc,
  query, where, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL = "habitaciones";

/** Lista todas las cabinas (RF-007 · admin: incluye inactivas). */
export async function listarHabitaciones() {
  const snap = await getDocs(collection(db, COL));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Lista solo las cabinas visibles en el catálogo público (RF-002).
 * Filtra por activa==true y ordena por precio en el cliente, para no
 * requerir un índice compuesto en Firestore.
 */
export async function listarHabitacionesActivas() {
  const q = query(collection(db, COL), where("activa", "==", true));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.precioNoche ?? 0) - (b.precioNoche ?? 0));
}

/** Obtiene una cabina por id. */
export async function obtenerHabitacion(id) {
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Crea una cabina (RF-007 · admin). */
export function crearHabitacion(datos) {
  return addDoc(collection(db, COL), { ...datos, creadoEn: serverTimestamp() });
}

/** Actualiza una cabina (RF-007 · admin). */
export function actualizarHabitacion(id, cambios) {
  return updateDoc(doc(db, COL, id), cambios);
}

/**
 * Elimina una cabina, salvo que tenga reservas activas/futuras (RF-007 excepción).
 * La verificación real contra "reservas" se implementa al construir reservas.service.
 */
export async function eliminarHabitacion(id) {
  // TODO: bloquear si existen reservas activas/futuras para esta cabina.
  return deleteDoc(doc(db, COL, id));
}
