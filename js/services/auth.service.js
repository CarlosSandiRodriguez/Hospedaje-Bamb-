/* ===================================================================
   auth.service.js · Autenticación y perfil de usuario (RF-001)
   Capa de servicio: aísla toda la lógica de Auth del resto de la app.
   =================================================================== */

import { auth, db } from "./firebase.config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc, setDoc, getDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const googleProvider = new GoogleAuthProvider();

/** Registra un usuario nuevo y crea su perfil en Firestore. */
export async function registrar({ nombre, correo, telefono, password }) {
  // El "correo ya existe" lo lanza Firebase como auth/email-already-in-use → se maneja en la vista.
  const cred = await createUserWithEmailAndPassword(auth, correo, password);
  await setDoc(doc(db, "usuarios", cred.user.uid), {
    nombre, correo, telefono,
    rol: "cliente",
    creadoEn: serverTimestamp(),
  });
  return cred.user;
}

/** Inicia sesión con correo y contraseña. */
export function iniciarSesion(correo, password) {
  return signInWithEmailAndPassword(auth, correo, password);
}

/** Inicia sesión con Google (popup). */
export function iniciarConGoogle() {
  return signInWithPopup(auth, googleProvider);
}

/** Cierra la sesión actual. */
export function cerrarSesion() {
  return fbSignOut(auth);
}

/** Devuelve el perfil (documento Firestore) del usuario. */
export async function obtenerPerfil(uid) {
  const snap = await getDoc(doc(db, "usuarios", uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Suscribe un callback a los cambios de sesión. Devuelve la función de unsubscribe. */
export function observarSesion(callback) {
  return onAuthStateChanged(auth, callback);
}

/** Devuelve el usuario autenticado actual (o null) de forma sincrónica. */
export function usuarioActual() {
  return auth.currentUser;
}
