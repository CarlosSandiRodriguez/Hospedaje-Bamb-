# Hospedaje Bambú · Sitio web

Sitio informativo + sistema de reservas para Hospedaje Bambú (San Vito de Coto Brus, Costa Rica).
SPA en HTML/CSS/JavaScript vanilla con Firebase (Auth + Firestore).

## Cómo correrlo

Los módulos ES (`import`) requieren servirse por HTTP (no abras `index.html` con doble clic).
Desde la carpeta del proyecto:

```bash
npx serve .
# o
python3 -m http.server 5500
```

Luego abrí la URL que indique (p. ej. http://localhost:5500).

## Configurar Firebase

1. Creá un proyecto en https://console.firebase.google.com
2. Agregá una **Web App** y copiá `firebaseConfig`.
3. Pegá esas llaves en `js/services/firebase.config.js`.
4. Activá **Authentication** (Email/Password y Google) y **Cloud Firestore**.

## Estructura

```
index.html                 Shell: navbar + #app + footer
css/
  tokens.css               Variables de diseño (paleta, tipografía, espaciado)
  base.css                 Reset, tipografía, navbar, footer, botones, transiciones
js/
  app.js                   Entrada: init Firebase, sesión, rutas, router
  router.js                Router SPA por hash (#/ruta)
  services/                CAPA DE LÓGICA (aislada de la UI)
    firebase.config.js     Init del SDK → exporta { auth, db }
    auth.service.js        RF-001 · registro, login, perfil
    habitaciones.service.js RF-002 / RF-007 · cabinas
    reservas.service.js    RF-003 / RF-006 / RF-008 · reservas
    resenas.service.js     RF-005 · reseñas
    consultas.service.js   RF-004 / RF-009 · contacto
  views/                   CAPA DE PRESENTACIÓN (una vista por ruta)
    inicio · cabinas · reservar · resenas · contacto · cuenta · admin · noencontrado
  utils/
    dom.js                 Helpers (qs, el, escapeHtml)
assets/img/                Logos procesados (principal, claro, sello, favicon)
```

## Identidad

- **Paleta:** verde bambú `#1C5A47`, aqua golfo `#4FC2A9`, dorado de marca `#E2A755`,
  fondo `#EEF2E8`, texto `#15332A`.
- **Tipografía:** Bricolage Grotesque (títulos) + DM Sans (cuerpo).
- **Logo:** principal (heliconia) como marca; roundel como sello en el pie.
- **Firma:** divisores de nudos de bambú · heliconia como emblema.

## Cloudinary (imágenes)

Cuenta configurada en `js/services/cloudinary.service.js`:
- cloud name: `jtawk27l`
- upload preset (unsigned): `Cabinas`

Verificá en Cloudinary que el preset `Cabinas` esté en modo **Unsigned**
(Settings → Upload → Upload presets) y, si querés, asignale una carpeta,
formatos y tamaño máximo.

Las imágenes de las cabinas se guardan en **Cloudinary**; en Firestore solo se
almacena la URL (`imagen` principal + `galeria[]`). El catálogo lee esa URL y la
muestra optimizada (`f_auto,q_auto`) vía `js/utils/cloudinary.js`. La **subida**
(unsigned, desde el panel admin) se implementará con el panel: requiere el
*cloud name* y un *upload preset unsigned*.

## Semilla de datos (desarrollo)

Para ver el catálogo con datos, abrí `dev/seed.html` (con Firebase ya configurado)
y tocá **Sembrar cabinas**. Inserta 4 cabinas de ejemplo con IDs fijos.

## Panel de administración (RF-006 a 009)

La ruta `#/admin` está protegida por **rol**: solo perfiles con `rol: "admin"`.
El enlace "Admin" en la navbar también aparece solo para administradores.

Implementado: gestión de **reservas** (aprobar / rechazar / cancelar / contactar)
y **consultas** (responder). Pendiente: **cabinas** (CRUD + Cloudinary) y **calendario**.

### Cómo volverte admin
El registro siempre crea `rol: "cliente"`. Para tener acceso al panel:
1. Entrá a Firestore Console → colección `usuarios` → tu documento.
2. Cambiá el campo `rol` a `admin`.
(Opción robusta a futuro: custom claims de Firebase Auth.)

### Seguridad real: Security Rules
El guard del cliente es solo de UX. La protección verdadera está en
`firestore.rules` (en la raíz del proyecto). Publicá esas reglas en
Firebase Console → Firestore → Reglas, o con `firebase deploy --only firestore:rules`.
Probálas en el simulador antes de publicar.

## Estado

Scaffold funcional: navegación SPA, identidad aplicada y servicios con sus
métodos definidos (mapeados a cada RF). Las vistas de cada sección están como
placeholder, listas para construirse una por una.
```
