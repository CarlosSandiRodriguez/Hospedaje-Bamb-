/* ===================================================================
   reservas.service.js · Reservaciones
   (RF-003 cliente: historial / modificar / cancelar ·
    RF-006 admin: aprobar / rechazar / modificar · RF-008 calendario)
   =================================================================== */

import { db } from "./firebase.config.js";
import {
  collection, addDoc, getDocs, doc, updateDoc,
  query, where, orderBy, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL = "reservas";

/** Crea una solicitud de reserva (estado inicial: "pendiente"). */
export function crearReserva(datos) {
  return addDoc(collection(db, COL), {
    ...datos,
    estado: "pendiente",
    creadoEn: serverTimestamp(),
  });
}

/** Historial de reservas de un usuario (RF-003). Ordena en el cliente
 *  para no requerir un índice compuesto en Firestore. */
export async function reservasDeUsuario(uid) {
  const q = query(collection(db, COL), where("usuarioId", "==", uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.creadoEn?.seconds ?? 0) - (a.creadoEn?.seconds ?? 0));
}

/** Lista TODAS las reservas para el panel admin (RF-006). Ordena en el
 *  cliente por fecha de creación, sin requerir índice. */
export async function listarReservas() {
  const snap = await getDocs(collection(db, COL));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.creadoEn?.seconds ?? 0) - (a.creadoEn?.seconds ?? 0));
}

/** Cambia el estado de una reserva: aprobada | rechazada | cancelada (RF-006). */
export function cambiarEstadoReserva(id, estado) {
  return updateDoc(doc(db, COL, id), { estado, actualizadoEn: serverTimestamp() });
}

/** Marca una reserva como ya reseñada (para no reseñar dos veces). */
export function marcarReservaResenada(id) {
  return updateDoc(doc(db, COL, id), { resenada: true });
}

/** Reservas en un rango de fechas, para la vista de calendario (RF-008). */
export async function reservasEnRango(desde, hasta) {
  const q = query(
    collection(db, COL),
    where("checkIn", ">=", desde),
    where("checkIn", "<=", hasta)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Reservas vigentes (pendiente/aprobada y con salida futura) de una cabina.
 * Sirve para impedir borrar una cabina con reservas activas (RF-007).
 */
export async function reservasVigentesDeHabitacion(habitacionId) {
  const q = query(collection(db, COL), where("habitacionId", "==", habitacionId));
  const snap = await getDocs(q);
  const hoy = new Date().toISOString().slice(0, 10);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((r) => ["pendiente", "aprobada"].includes(r.estado) && (r.checkOut || "") >= hoy);
}

/**
 * Reservas que se SOLAPAN con [checkIn, checkOut) en una cabina.
 * Cuenta como ocupadas las pendientes y aprobadas. `excluirId` permite
 * ignorar la propia reserva cuando el admin edita fechas.
 * Solape: existe.checkIn < nueva.checkOut && nueva.checkIn < existe.checkOut.
 */
export async function reservasQueChocan(habitacionId, checkIn, checkOut, excluirId = null) {
  const q = query(collection(db, COL), where("habitacionId", "==", habitacionId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((r) =>
      r.id !== excluirId &&
      ["pendiente", "aprobada"].includes(r.estado) &&
      r.checkIn && r.checkOut &&
      r.checkIn < checkOut && checkIn < r.checkOut
    );
}

/** Actualiza campos de una reserva (fechas, noches, total, etc.) (RF-006). */
export function actualizarReserva(id, cambios) {
  return updateDoc(doc(db, COL, id), { ...cambios, actualizadoEn: serverTimestamp() });
}
