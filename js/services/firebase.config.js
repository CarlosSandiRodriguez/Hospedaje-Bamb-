/* ===================================================================
   firebase.config.js · Conexión a Firebase (SDK modular v10, vía CDN)
   -------------------------------------------------------------------
   1. Creá el proyecto en https://console.firebase.google.com
   2. Agregá una "Web App" y copiá el objeto firebaseConfig acá abajo.
   3. Activá Authentication (Email/Password y Google) y Cloud Firestore.

   Toda la comunicación con Firebase usa HTTPS por defecto (RNF-003).
   Este es el ÚNICO punto donde se inicializa el SDK; el resto de la app
   importa { auth, db } desde aquí (RNF-002).
   =================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ⚠️ REEMPLAZÁ con las llaves de tu proyecto (Configuración del proyecto › Tus apps)
const firebaseConfig = {
  apiKey: "AIzaSyClAWrIt8RT843jDR9CqUTo0wGmlVTE2sI",
  authDomain: "bambuweb-9046f.firebaseapp.com",
  projectId: "bambuweb-9046f",
  storageBucket: "bambuweb-9046f.firebasestorage.app",
  messagingSenderId: "209866954326",
  appId: "1:209866954326:web:ef273823f607c25fd64df7",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db   = getFirestore(app);
export default app;
