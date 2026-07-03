/* ===================================================================
   consultas.service.js · Consultas y sugerencias
   (RF-004 enviar · RF-009 responder)
   =================================================================== */

import { db } from "./firebase.config.js";
import {
  collection, addDoc, getDocs, doc, updateDoc, orderBy, query, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL = "consultas";

/** Envía una consulta/sugerencia desde el formulario de contacto (RF-004). */
export function enviarConsulta({ nombre, correo, mensaje }) {
  return addDoc(collection(db, COL), {
    nombre, correo, mensaje,
    estado: "abierta",
    creadoEn: serverTimestamp(),
  });
}

/** Lista las consultas para el panel admin (RF-009). */
export async function listarConsultas() {
  const q = query(collection(db, COL), orderBy("creadoEn", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Registra la respuesta del administrador a una consulta (RF-009). */
export function responderConsulta(id, respuesta) {
  return updateDoc(doc(db, COL, id), {
    respuesta, estado: "respondida", respondidoEn: serverTimestamp(),
  });
}
