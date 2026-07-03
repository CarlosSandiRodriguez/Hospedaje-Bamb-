/* ===================================================================
   dev/seed.js · Semilla de datos para desarrollo.
   Inserta cabinas de ejemplo en Firestore usando IDs fijos (setDoc),
   de modo que correrlo varias veces ACTUALIZA en vez de duplicar.
   No usar en producción. Requiere firebase.config.js configurado.

   Las URLs de imagen apuntan a la nube DEMO de Cloudinary solo como
   ejemplo del flujo (URL guardada → mostrada en el catálogo). Cuando
   el panel admin suba imágenes reales, este campo tendrá la secure_url
   de TU cuenta. Las cabinas sin `imagen` muestran el gradiente de marca.
   =================================================================== */

import { db } from "../js/services/firebase.config.js";
import {
  doc, setDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const CABINAS = [
  {
    id: "guayacan",
    nombre: "Cabina Guayacán",
    descripcion: "Acogedora cabina para dos, con vista a la montaña, terraza privada y baño propio.",
    capacidad: 2, precioNoche: 38000,
    imagen: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    galeria: [
      "https://res.cloudinary.com/demo/image/upload/samples/landscapes/nature-mountains.jpg",
      "https://res.cloudinary.com/demo/image/upload/samples/landscapes/beach-boat.jpg",
    ],
    amenidades: ["Wifi", "Agua caliente", "Terraza"],
    activa: true,
  },
  {
    id: "roble",
    nombre: "Cabina Roble",
    descripcion: "Cabina amplia con cocina equipada y balcón abierto al valle. Ideal para familias.",
    capacidad: 4, precioNoche: 62000,
    imagen: "https://res.cloudinary.com/demo/image/upload/samples/landscapes/nature-mountains.jpg",
    galeria: [
      "https://res.cloudinary.com/demo/image/upload/samples/landscapes/architecture-signs.jpg",
      "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    ],
    amenidades: ["Wifi", "Cocina", "Balcón", "Parqueo"],
    activa: true,
  },
  {
    id: "tucan",
    nombre: "Cabina Tucán",
    descripcion: "La más fresca, rodeada de bambú. Despertás con el canto de las aves.",
    capacidad: 2, precioNoche: 45000,
    imagen: "",                 // sin imagen → gradiente de marca (respaldo)
    galeria: [],
    amenidades: ["Wifi", "Agua caliente", "Vista al bosque"],
    activa: true,
  },
  {
    id: "cristal",
    nombre: "Cabina Cristal",
    descripcion: "Para grupos: dos habitaciones, sala y comedor, con la mejor vista del atardecer.",
    capacidad: 6, precioNoche: 85000,
    imagen: "",
    galeria: [],
    amenidades: ["Wifi", "Cocina", "2 habitaciones", "Parqueo"],
    activa: true,
  },
];

const RESERVAS = [
  {
    id: "r-demo-1", usuarioId: "demo-user",
    usuarioNombre: "Ana Jiménez", usuarioCorreo: "ana@correo.com", usuarioTelefono: "8888-1111",
    habitacionId: "guayacan", habitacionNombre: "Cabina Guayacán",
    habitacionImagen: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    precioNoche: 38000, checkIn: "2026-07-10", checkOut: "2026-07-13",
    noches: 3, huespedes: 2, total: 114000, notas: "Llegamos cerca de las 4pm.",
    estado: "pendiente",
  },
  {
    id: "r-demo-2", usuarioId: "demo-user",
    usuarioNombre: "Marco Vargas", usuarioCorreo: "marco@correo.com", usuarioTelefono: "8888-2222",
    habitacionId: "roble", habitacionNombre: "Cabina Roble",
    habitacionImagen: "https://res.cloudinary.com/demo/image/upload/samples/landscapes/nature-mountains.jpg",
    precioNoche: 62000, checkIn: "2026-08-01", checkOut: "2026-08-05",
    noches: 4, huespedes: 4, total: 248000, notas: "",
    estado: "pendiente",
  },
  {
    id: "r-demo-3", usuarioId: "demo-user",
    usuarioNombre: "Laura Mora", usuarioCorreo: "laura@correo.com", usuarioTelefono: "8888-3333",
    habitacionId: "tucan", habitacionNombre: "Cabina Tucán",
    habitacionImagen: "", precioNoche: 45000, checkIn: "2026-07-20", checkOut: "2026-07-22",
    noches: 2, huespedes: 2, total: 90000, notas: "",
    estado: "aprobada",
  },
  {
    // Estadía ya pasada y aprobada → se considera COMPLETADA (habilita reseña).
    id: "r-demo-4", usuarioId: "demo-user",
    usuarioNombre: "Diego Soto", usuarioCorreo: "diego@correo.com", usuarioTelefono: "8888-4444",
    habitacionId: "guayacan", habitacionNombre: "Cabina Guayacán",
    habitacionImagen: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    precioNoche: 38000, checkIn: "2026-05-02", checkOut: "2026-05-05",
    noches: 3, huespedes: 2, total: 114000, notas: "",
    estado: "aprobada", resenada: false, pagoEstado: "pendiente",
  },
];

const CONSULTAS = [
  {
    id: "c-demo-1", nombre: "Esteban R.", correo: "esteban@correo.com",
    mensaje: "¿Las cabinas aceptan mascotas? Viajamos con un perro pequeño.",
    estado: "abierta",
  },
  {
    id: "c-demo-2", nombre: "Sofía L.", correo: "sofia@correo.com",
    mensaje: "¿Tienen parqueo para dos carros y desayuno incluido?",
    estado: "abierta",
  },
];

const RESENAS = [
  {
    id: "res-1", usuarioId: "demo-user", usuarioNombre: "Ana J.",
    habitacionId: "guayacan", habitacionNombre: "Cabina Guayacán",
    reservaId: "", calificacion: 5,
    comentario: "Vista increíble y todo muy limpio. Despertarse con ese paisaje no tiene precio.",
  },
  {
    id: "res-2", usuarioId: "demo-user", usuarioNombre: "Marco V.",
    habitacionId: "roble", habitacionNombre: "Cabina Roble",
    reservaId: "", calificacion: 4,
    comentario: "Cómoda y espaciosa, ideal para la familia. El balcón al valle, precioso.",
  },
  {
    id: "res-3", usuarioId: "demo-user", usuarioNombre: "Laura M.",
    habitacionId: "guayacan", habitacionNombre: "Cabina Guayacán",
    reservaId: "", calificacion: 5,
    comentario: "Trato muy familiar y un silencio total. Volveríamos sin dudarlo.",
  },
];

export async function sembrar(log = console.log) {
  for (const { id, ...datos } of CABINAS) {
    await setDoc(doc(db, "habitaciones", id), { ...datos, creadoEn: serverTimestamp() });
    log(`✓ ${datos.nombre}`);
  }
  for (const { id, ...datos } of RESERVAS) {
    await setDoc(doc(db, "reservas", id), { ...datos, creadoEn: serverTimestamp() });
    log(`✓ Reserva ${datos.habitacionNombre} (${datos.estado})`);
  }
  for (const { id, ...datos } of CONSULTAS) {
    await setDoc(doc(db, "consultas", id), { ...datos, creadoEn: serverTimestamp() });
    log(`✓ Consulta de ${datos.nombre}`);
  }
  for (const { id, ...datos } of RESENAS) {
    await setDoc(doc(db, "resenas", id), { ...datos, creadoEn: serverTimestamp() });
    log(`✓ Reseña de ${datos.usuarioNombre}`);
  }
  log(`Listo: ${CABINAS.length} cabinas, ${RESERVAS.length} reservas, ${CONSULTAS.length} consultas, ${RESENAS.length} reseñas.`);
}
