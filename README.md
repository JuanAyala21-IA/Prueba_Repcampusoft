# REPCAMPUSOFT

**REPCAMPUSOFT** es una aplicación móvil multiplataforma para **Android e iOS**, desarrollada en **Flutter + Firebase**, para reportar y dar seguimiento a daños en la infraestructura del campus de las **Unidades Tecnológicas de Santander (UTS)**.

| Área | Contenido |
|---|---|
| **App** | Flutter `1.0.0+1`, Dart `3.13.3`, Flutter `3.47.3` |
| **Backend** | Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Messaging |
| **Estado** | `flutter_riverpod` |
| **Navegación** | `go_router` |
| **Funciones** | Node.js `22`, `firebase-functions`, `firebase-admin` |
| **Android** | `applicationId`/`namespace` `co.edu.uts.repcampusoft`, `minSdk 24`, `targetSdk 36` |
| **iOS** | Bundle `co.edu.uts.repcampusoft`, `IPHONEOS_DEPLOYMENT_TARGET 15.0` |

---

## 1. Qué hace la aplicación

La aplicación permite a la comunidad UTS:

- Registrar e iniciar sesión con correo y contraseña o Google.
- Crear reportes de daño con ubicación, tipo de daño, descripción y **foto obligatoria**.
- Consultar sus propios reportes, evidencias e historial.
- Recibir notificaciones en la bandeja y, cuando la infraestructura está disponible, push FCM/APNs.
- Editar perfil, cambiar contraseña, cerrar sesión y reportar fallas de la app.

El personal con permisos puede revisar reportes, gestionar estados, administrar catálogos, gestionar usuarios y revisar fallas.

---

## 2. Roles

Valores en `users/{uid}.rol`:

| Rol | Qué puede hacer |
|---|---|
| `persona` | Usuario/estudiante. Crea reportes propios, ve solo sus reportes, notificaciones propias, perfil, cambio de contraseña y puede reportar fallas. |
| `administrativo` | Mismos permisos que el estudiante, en la app y en las reglas: crea reportes propios, ve solo sus reportes y notificaciones y puede reportar fallas. No tiene panel de gestión. |
| `mantenimiento` | Panel de gestión. Ve reportes sin asignar o asignados a él; toma reportes; avanza estado; agrega observación; adjunta evidencia de solución; administra catálogos. |
| `superadministrador` | Gobierno global. Lee todos los usuarios y reportes; crea usuarios no privilegiados; cambia el rol (estudiante, administrativo, mantenimiento); deshabilita/reactiva; administra catálogos; revisa fallas; ve estadísticas; exporta CSV. No modifica reportes. |

**Panel.** `mantenimiento` y `superadministrador` entran a `/inicio-admin`. `administrativo` navega como `persona`. `mantenimiento` no gestiona usuarios ni exporta CSV; `superadministrador` no toma reportes ni cambia estado. `mantenimiento` no cambia estado de un reporte asignado a otra persona.

**Asignación.** Todo el que se registra queda como `persona` (Estudiante). Solo el `superadministrador` cambia el rol entre estudiante, administrativo y mantenimiento desde Gestión de usuarios (el cambio aplica de inmediato y, si alguien deja mantenimiento o se deshabilita, sus reportes sin solucionar quedan libres); también puede crear cuentas de esos roles. `superadministrador` no se crea desde la app: se siembra manualmente un documento `super_admins_permitidos/{correo-en-minusculas}` en Firestore Console antes del primer registro. La regla solo permite `rol: superadministrador` si ese documento existe. El usuario no puede cambiar su propio rol. Ver `docs/acceso-por-rol.md` y `docs/superadministrador.md`.

**Bloqueo.** `activo: false` envía la cuenta a `Cuenta deshabilitada`; no se borra la cuenta ni sus reportes. `superadministrador` no puede deshabilitarse ni deshabilitar a otro `superadministrador` desde la app. No hay borrado físico de usuarios.

---

## 3. Estados de un reporte

Estados canónicos:

```text
Pendiente → En revisión → En proceso → Solucionado
```

- `Pendiente → En revisión`
- `En revisión → En proceso`
- `En proceso → Solucionado`

No hay retroceso, saltos ni reapertura. La UI guarda `En revision`, `En proceso`, `Solucionado`. Para `mantenimiento`, primero debe **tomar** el reporte; luego solo el asignado puede cambiarlo. `Solucionado` exige evidencia fotográfica y registra `encargado`, `observacionAdmin`, `actualizadoEn`, `historial` y `media/solucion`. `superadministrador` y el rol `mantenimiento` pueden leer, pero `superadministrador` no puede actualizar.

---

## 4. Firebase

Proyecto Firebase: `repcampusoft`. Configuración versionada:

- `lib/firebase_options.dart`
- `android/app/google-services.json`
- `ios/Runner/GoogleService-Info.plist`
- `firebase.json`, `firestore.indexes.json`
- `firestore.rules`, `storage.rules`
- `functions/`

**Firestore.** Colecciones principales: `users`, `reports`, `notifications`, `fallas_app`, `super_admins_permitidos`, `catalogos_edificios`, `catalogos_sitios`, `catalogos_danos`, `catalogos_zonas`. Subcolecciones: `reports/{id}/historial`, `reports/{id}/media`, `users/{uid}/notificacionesLeidas`. `reports/{id}/media/foto` es obligatorio en todo reporte nuevo; `media/solucion` al solucionar.

**Storage.** Imágenes en `reports/{uid}/{reportId}/foto.jpg` y `reports/{uid}/{reportId}/solucion.jpg`. Cualquier autenticado puede leer; solo la ruta propia permite subir; `< 2 MB`, `image/*`. Ver `storage.rules`.

**Seguridad.** No subas claves adicionales, `.env`, `.p8`, `.p12`, `.mobileprovision`, `firebase-adminsdk*`, credenciales ni datos personales. Las reglas no sustituyen la verificación de correo ni el gate de sesión. La protección real está en `firestore.rules`, `storage.rules` y Firebase Authentication. El plan de facturación **no consta en el repositorio**.

---

## 5. Cloud Function

`functions/index.js` exporta `enviarPushNotificacion`:

- `onDocumentCreated('notifications/{notifId}')`
- runtime `nodejs22`
- región `us-central1`
- envía FCM por `sendEachForMulticast`
- resuelve `uidDestino` o `destinoRol`
- canal Android `notificaciones_repcampusoft`
- limpia tokens inválidos

El proyecto no declara plan Spark/Blaze en archivos versionados; la documentación es histórica. FCM/APNs requiere que la infraestructura esté habilitada. Ver `docs/notificaciones-y-storage.md` y `docs/superadministrador.md`.

---

## 6. Estructura del repositorio

```text
lib/
├── app.dart
├── main.dart
├── firebase_options.dart
├── core/               # rutas, tema, constantes, utilidades, sesión
│   ├── routes/
│   ├── theme/
│   ├── constants/
│   └── utils/
├── features/           # arquitectura por funcionalidad
│   ├── auth/
│   ├── admin/
│   ├── catalogos/
│   ├── fallas_app/
│   ├── home/
│   ├── notificaciones/
│   ├── perfil/
│   ├── reportes/
│   └── usuarios/
└── shared/widgets/

test/                  # pruebas unitarias y de widgets
functions/             # Cloud Functions
docs/                  # documentación, manuales, diagramas y capturas
android/
ios/
```

**Convención del proyecto.** Código en inglés; dominio, colecciones y estados en español. No hay lógica de negocio dentro de los widgets: vive en capa de datos/dominio/estado. Null safety obligatorio. Ver `AGENTS.md`.

---

## 7. Requisitos

- Flutter `3.47.3` canal `stable` (usado por el CI).
- Dart `3.13.3`; `environment.sdk: ^3.13.3`.
- Android SDK; JDK `17`; `minSdk 24`; `compileSdk`/`targetSdk` `36`.
- iOS 15.0+; Xcode; CocoaPods; macOS para compilar iOS.
- Firebase CLI para reglas, índices, Storage y Functions.
- Node `22` para `functions/`.

---

## 8. Ejecutar localmente

```bash
git clone <URL_DEL_REPOSITORIO>
cd repcampusoft
flutter pub get
flutter run
```

Antes de ejecutar:

1. Crea/selecciona un proyecto Firebase.
2. Habilita Firebase Authentication (correo/contraseña y Google según necesidad), Firestore, Storage y FCM.
3. Asegura `lib/firebase_options.dart`, `android/app/google-services.json`, `ios/Runner/GoogleService-Info.plist`.
4. Despliega reglas e índices:

```bash
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only storage
```

5. Para notificaciones push, despliega la función y configura FCM/APNs:

```bash
cd functions
npm ci
cd ..
firebase deploy --only functions
```

En Android, habilita la permisión `POST_NOTIFICATIONS`. En iOS, revisa `aps-environment`, capacidad Push, `remote-notification`, APNs y la configuración FCM. El IPA generado por CI está sin firma.

---

## 9. Comandos de desarrollo

```bash
flutter pub get
flutter analyze
flutter test
flutter test test/features/admin/presentation/manage_report_screen_test.dart
flutter build apk --release
flutter build appbundle --release
flutter build ios --release
flutter build ios --release --no-codesign
```

CI:

- `.github/workflows/ios-ipa-build.yml`: IPA iOS sin firma.
- `codemagic.yaml`: workflow `ios-unsigned`.
- `dist/` contiene artefactos de build; no es necesario editarlo manualmente.

No se produce build web; se eliminó el soporte web. No hay workflow Android en `.github/workflows`.

---

## 10. Documentación

Índice completo: [`docs/README.md`](docs/README.md).

Documentos clave:

- [`docs/arquitectura.md`](docs/arquitectura.md)
- [`docs/requisitos.md`](docs/requisitos.md)
- [`docs/acceso-por-rol.md`](docs/acceso-por-rol.md)
- [`docs/superadministrador.md`](docs/superadministrador.md)
- [`docs/notificaciones-y-storage.md`](docs/notificaciones-y-storage.md)
- [`docs/plan_de_pruebas.md`](docs/plan_de_pruebas.md)
- [`docs/paridad-android-ios.md`](docs/paridad-android-ios.md)
- [`docs/configuracion_google.md`](docs/configuracion_google.md)
- [`docs/configuracion-correo.md`](docs/configuracion-correo.md)

**Manuales por rol.** `docs/manual-usuario-administrativo.md`, `docs/manual-usuario-superadministrador.md`, `docs/manual-usuario-mantenimiento.md`. Capturas en `docs/capturas_manual_*`.

**Informe F-DC-125.** Documentos `docs/informe-F-DC-125-*.md`.

**Diagramas.** `docs/imagenes/`, `docs/diseno/`, `docs/diagramas/README.md`. `.svg`/`.png` son salidas editables/rasterizadas; los `.mdj` son proyectos StarUML cuando existan. Hay 8 diagramas UML propios en `docs/diagramas/uml/` (componentes, clases, modelo de datos, dos secuencias, estados, notificaciones, despliegue) generados por `node tool/generar_diagramas_uml.js`. Ver `docs/diagramas/README.md`.

---

## 11. Seguridad y datos

- No incluyas nombres, correos, teléfonos, fotos de personas reales ni datos sensibles en capturas o ejemplos.
- No subas `firebase-adminsdk`, `.p8`, `.p12`, `.mobileprovision`, `firebase-debug.log`, `.env` ni claves.
- `super_admins_permitidos` no es legible ni escribible desde la app.
- La baja de usuario es lógica; no se borra Authentication ni historial.
- `allow delete: if false` protege los documentos `users`, `reports`, `historial`, `notifications`, `fallas_app` y `media` en Firestore. En Storage, `allow delete` exige ser el `uploaderUid`.
- Hay notas de seguridad conocidas; revisa `firestore.rules`, `storage.rules` y `docs/arquitectura.md` antes de producción.
