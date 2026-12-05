# Arquitectura de Software - REPCAMPUSOFT

Documento técnico que define la arquitectura del sistema, el modelo de datos, las reglas de seguridad, los flujos de autenticación, la navegación y las dependencias del proyecto. Refleja el **estado actual del código** (`lib/`, `firestore.rules`, `storage.rules`, `functions/`).

**Entradas base**: `AGENTS.md`, `docs/requisitos.md`, `docs/diseno/pantallas.md`.

> **Fuente de verdad.** Ante cualquier diferencia entre este documento y los archivos `firestore.rules`, `storage.rules`, `firestore.indexes.json` o `functions/index.js`, mandan esos archivos. Este documento explica el porqué y resume el qué.

---

## 1. Arquitectura por Capas y Estructura de Carpetas Flutter

La aplicación usa una **arquitectura BaaS** (Flutter + Firebase, sin backend propio) con **organización por features** (regla de código de `AGENTS.md`). En cada feature, las capas `data`, `domain` y `presentation` tienen una dependencia unidireccional:

- `presentation` → `domain` ← `data` → Firebase.
- `domain` declara contratos (`abstract interface class ...Repository`) y modelos; `data` los implementa sobre Firebase; `presentation` solo consume providers de Riverpod.
- `core` es compartido (infraestructura transversal: rutas, sesión, tema, constantes, utilidades) y no conoce pantallas concretas.
- Los widgets **no contienen lógica de negocio**: la lógica vive en dominio, datos y controladores de estado.

### 1.1. Árbol de Carpetas

```
lib/
├── main.dart                  # Firebase.initializeApp(), handler FCM en segundo plano, ProviderScope con overrides
├── app.dart                   # MaterialApp.router (locale es), bootstrap de notificaciones
├── firebase_options.dart      # Configuración generada por FlutterFire
├── core/
│   ├── constants/             # Catálogos locales de respaldo: edificios, espacios (TipoEspacio), tipos de daño
│   ├── routes/
│   │   ├── app_router.dart    # go_router: rutas, gate de sesión y listas de rutas permitidas por rol
│   │   └── session_provider.dart  # SesionController (Notifier<Sesion>): login, registro, verificación, perfil
│   ├── theme/                 # Colores UTS, tipografía, tema, EstadoReporte (color + icono + valor Firestore)
│   └── utils/                 # Result (sealed), validadores, filtros de texto, MesAnio, RangoFechas
├── features/
│   ├── auth/                  # Login (correo/contraseña y Google), registro, verificación, recuperar contraseña,
│   │                          # completar perfil, cuenta bloqueada, cambiar contraseña; RolEnum y TipoAcceso
│   ├── reportes/              # Crear reporte, Tus reportes, detalle, exportación CSV, estadísticas;
│   │                          # ReporteRepository, almacenamiento de imágenes (Storage), sonda de conectividad
│   ├── admin/                 # Daños reportados, Mis reportes asignados, Gestionar reporte (mantenimiento)
│   ├── catalogos/             # Catálogos dinámicos (edificios, sitios, tipos de daño, zonas exteriores)
│   ├── notificaciones/        # Bandejas, FirebaseNotificacionRepository, notificaciones locales y push FCM
│   ├── perfil/                # Perfil del estudiante y del panel, editar perfil
│   ├── usuarios/              # Gestión de usuarios del superadministrador (crear, cambiar rol, deshabilitar, reactivar)
│   ├── fallas_app/            # Buzón de fallas de la app (reportar / revisar)
│   └── home/                  # Inicio del estudiante e inicio del panel
└── shared/widgets/            # Widgets de la identidad UTS (encabezado, fondo curvo, tarjetas, badges, campos)
```

Fuera de `lib/`:

```
functions/index.js        # Cloud Function enviarPushNotificacion (Node 22, us-central1)
firestore.rules           # Reglas de seguridad de Firestore (fuente de verdad de permisos)
storage.rules             # Reglas de Firebase Storage (imágenes de reportes)
firestore.indexes.json    # Índices compuestos
test/                     # Pruebas unitarias y de widgets (fakes en test/fakes/)
```

### 1.2. Gestión de Estado: Elección de **Riverpod**

Se usa **Riverpod** (`flutter_riverpod`) como única solución de gestión de estado:

- **Menos boilerplate que Bloc**: no requiere `Events`/`States` por pantalla.
- **Integración natural con streams de Firebase**: `StreamProvider` consume directamente los `snapshots()` de Firestore (reportes, historial, notificaciones en tiempo real).
- **Inyección de dependencias**: los providers de dominio (`reporteRepositoryProvider`, `sondaConectividadProvider`, `servicioAlmacenamientoImagenProvider`, `catalogoRepositoryProvider`, `notificacionRepositoryProvider`) se sobreescriben en el `ProviderScope` de `main.dart` con las implementaciones Firebase (`reportesOverrides`, `notificacionesOverrides`, `catalogosOverrides`) y en las pruebas con fakes.
- **Sesión**: `sesionProvider` (`NotifierProvider<SesionController, Sesion>`) escucha `authStateChanges` y resuelve el gate de §5.3; el `GoRouter` se refresca con `router.refresh()` al cambiar la sesión, sin recrearse.

---

## 2. Modelo de Base de Datos (Cloud Firestore)

Convención: **los nombres de las entidades, colecciones y estados en español** (regla de `AGENTS.md`); el código en inglés. Las fechas usan `FieldValue.serverTimestamp()`.

Colecciones: `users`, `super_admins_permitidos`, `reports` (+ `historial`, `media`), `notifications`, `fallas_app`, `catalogos_edificios`, `catalogos_sitios`, `catalogos_danos`, `catalogos_zonas`. Subcolección de lectura: `users/{uid}/notificacionesLeidas`.

### 2.1. `users/{uid}` — Usuario

```
users/{uid}
├── nombre:        string
├── correo:        string          # en minúsculas, == auth.token.email
├── rol:           string          # "persona" | "administrativo" | "mantenimiento" | "superadministrador" (solo lo cambia el superadmin)
├── activo:        bool            # false = cuenta deshabilitada (baja lógica); ausente se trata como true
├── telefono:      string (opc.)   # 10 dígitos
├── cargo:         string (opc.)
├── dependencia:   string (opc.)
├── fcmToken:      string|null     # token FCM del dispositivo actual; null al cerrar sesión
├── eliminadoEn / reactivadoEn: timestamp (opc.)  # auditoría de baja/reactivación
├── rolActualizadoEn: timestamp (opc.)  # último cambio de rol hecho por el superadmin
├── creadoEn:      timestamp
└── actualizadoEn: timestamp
```

Toda cuenta autorregistrada nace como `persona`. **Solo el superadministrador** cambia el rol, desde Gestión de usuarios, entre `persona`, `administrativo` y `mantenimiento` (nunca hacia ni desde `superadministrador`). El dueño no puede tocar `rol`, `activo` ni `correo` (ver §3 y §4.1).

**Roles** (valores de `users/{uid}.rol`, ver `lib/features/auth/domain/rol_enum.dart`):

| Rol | Experiencia en la app | Permisos en Firestore |
| :--- | :--- | :--- |
| `persona` (Estudiante) | Inicio estudiante: reportar daños, Tus reportes, detalle, notificaciones propias, perfil, reportar falla de la app. | Crea reportes propios y lee **solo los suyos** (con su historial y fotos) y **solo sus** notificaciones (`uidDestino`). |
| `administrativo` | **Idéntica a la del estudiante** (`rutasPersona`). | **Idénticos a los de `persona`** (`isReportante()`). No lee reportes ajenos, no cambia estados, no sube evidencia de solución, no lee el buzón de gestión, no crea notificaciones de gestión y no recibe push de reportes ajenos. |
| `mantenimiento` | Panel: Daños reportados, Mis reportes asignados, Gestionar reporte, notificaciones de gestión, catálogos. | Lee todos los reportes; **toma** reportes sin asignar; solo el **asignado** cambia su estado y sube la evidencia de solución; lee el buzón de gestión; administra catálogos. |
| `superadministrador` | Panel: usuarios, fallas de la app, estadísticas, exportar CSV, catálogos, reportes en solo lectura. | Lee todos los usuarios y reportes; crea cuentas `persona`/`administrativo`/`mantenimiento`; **cambia el rol** entre esos tres (y libera los reportes abiertos de quien deja mantenimiento); deshabilita/reactiva; lee fallas; **no** modifica reportes. |

> **Decisión vigente (diciembre 2026).** El rol `administrativo` tiene exactamente los mismos permisos que el estudiante. Antes las reglas le permitían leer todos los reportes y cambiar el estado de cualquiera de ellos, aunque la app no lo exponía; ese permiso se **eliminó** de `firestore.rules` y de `functions/index.js` (push del buzón de gestión). El acceso de login sigue siendo "Administrativo" (`TipoAcceso.administrativo`), solo como selector de tipo de cuenta.

### 2.2. `super_admins_permitidos/{correo}` — Lista blanca de aprovisionamiento del superadministrador

```
super_admins_permitidos/{correo}   # ID del documento = correo EN MINÚSCULAS
└── (contenido libre: no se usa)
```

Escritura **solo manual** (consola): la regla es `allow read, write: if false`. El servidor lo comprueba con `exists(...)` al crear `users/{uid}`. Su único efecto es permitir que ese correo cree su perfil como `superadministrador`. Los roles `administrativo` y `mantenimiento` solo los crea un superadministrador activo desde la app. Procedimiento en `docs/superadministrador.md`.

> Firebase Auth normaliza el correo a minúsculas, por eso los IDs se guardan **siempre en minúsculas**.

### 2.3. `reports/{id}` — Reporte de daño

```
reports/{id}
├── uid:                  string     # autor (auth.uid)
├── correoAutor:          string     # == auth.token.email
├── tipoUbicacion:        string     # aula | laboratorio | sala_computo | bano | pasillo | oficina | auditorio |
│                                    # biblioteca | cafeteria | escaleras | ascensor | zona_exterior | parqueadero | acceso | otro
├── tipoUbicacionNombre:  string (opc.)  # nombre visible del sitio del catálogo dinámico
├── tipoDano:             string
├── descripcion:          string
├── edificio:             string (opc.)
├── piso:                 string (opc.)  # piso, tramo de escaleras o piso/cabina del ascensor
├── espacio:              string     # "Salón 402 A", "Baño de mujeres", "Jardines"
├── referencia:           string (opc.)  # obligatoria en zona_exterior
├── ubicacionTexto:       string     # "Edificio A · Piso 4 · Salón 402 A"
├── salon:                string (legado, solo reportes antiguos)
├── tieneFoto:            bool       # true obligatorio en reportes nuevos
├── estado:               string     # "Pendiente" | "En revision" | "En proceso" | "Solucionado" (ASCII)
├── asignadoA / asignadoNombre / asignadoEn   # encargado de mantenimiento que tomó el reporte
├── observacionAdmin:     string (opc.)  # nota del encargado al gestionar
├── encargadoUid / encargadoNombre       # quien lo solucionó
├── tieneEvidenciaSolucion: bool         # true si existe media/solucion
├── creadoEn:             timestamp
└── actualizadoEn:        timestamp
```

`ubicacionTexto` se construye en el dominio con `construirUbicacionTexto(...)`. Detalle del formulario adaptativo en `docs/ubicaciones_reportes.md`.

**Estados** (`EstadoReporte`, `lib/core/theme/estado_reporte_style.dart`): en Firestore se guardan en ASCII sin tildes (`valorFirestore`); la UI muestra la etiqueta con tilde (`nombre`). Transiciones permitidas (`transicionesPermitidas` en el dominio e `isAllowedStateTransition` en las reglas):

```
Pendiente → En revision → En proceso → Solucionado
```

Sin retrocesos, saltos ni reapertura. `Solucionado` exige foto de evidencia (`media/solucion`).

### 2.4. `reports/{id}/historial/{id}` — Historial de transiciones

```
reports/{id}/historial/{histId}
├── estadoAnterior:  string
├── estadoNuevo:     string
├── observacion:     string (opc.)
├── adminUid:        string     # encargado de mantenimiento que hizo el cambio
├── adminNombre:     string
└── creadoEn:        timestamp
```

IDs deterministas: `{reportId}_inicial` (creación, estado Pendiente → Pendiente) y `{reportId}_{estadoNuevo}` (cada transición). Documentos inmutables.

### 2.5. `reports/{id}/media/{mediaId}` — Evidencia fotográfica (documento separado)

```
reports/{id}/media/foto         # foto del daño (obligatoria)
reports/{id}/media/solucion     # evidencia de la solución (obligatoria al pasar a Solucionado)
├── storagePath:  string        # "reports/{uidQueSube}/{reportId}/foto.jpg" | ".../solucion.jpg"
├── downloadUrl:  string        # URL de descarga con token
├── tamanoBytes:  int           # <= 2 MB
├── mimeType:     string        # "image/jpeg"
└── creadoEn:     timestamp
```

La imagen vive en **Firebase Storage**; Firestore solo guarda ruta, URL y tamaño (ver §8.1). Los documentos antiguos pueden tener un campo `base64` en lugar de `storagePath`/`downloadUrl`; la carga (`media_reporte_loader.dart`) los sigue leyendo. Las listas no descargan imágenes: solo el detalle pide `media/*`, con una caché LRU en memoria que se limpia al cerrar sesión.

### 2.6. `notifications/{id}` — Notificaciones

```
notifications/{notifId}
├── tipo:         string          # "reporte" | "administrativo" | "sistema"
├── titulo:       string
├── mensaje:      string
├── reportId:     string|null
├── evento:       string|null     # "creado" | "en_revision" | "en_proceso" | "solucionado"
├── estadoNuevo:  string|null
├── uidDestino:   string|null     # EXACTAMENTE uno de uidDestino / destinoRol
├── destinoRol:   string|null     # "administrativo" (buzón de gestión) | "superadministrador" (fallas)
├── autorUid:     string
├── fallaId:      string|null
└── creadoEn:     timestamp
```

> **Nombre histórico del buzón.** `destinoRol == 'administrativo'` es el identificador del **buzón de gestión**. Se conserva por compatibilidad con los documentos existentes, pero **no** lo leen los usuarios con rol `administrativo`: lo leen `mantenimiento` y `superadministrador`, y la Cloud Function solo envía su push a esos dos roles.

Quién crea qué:

| Evento | Quién | Destino | ID |
| :--- | :--- | :--- | :--- |
| Reporte creado | `persona` o `administrativo` (autor), en el batch de creación | `destinoRol: 'administrativo'` (buzón de gestión) | `{reportId}_creado` |
| Cambio de estado | `mantenimiento` asignado, en la transacción del cambio | `uidDestino: autor del reporte` | `{reportId}_{evento}` |
| Falla de la app | `persona`, `administrativo` o `superadministrador`, en el batch de la falla | `destinoRol: 'superadministrador'` | `{fallaId}_falla` |

El estado leída/no leída se guarda por usuario en `users/{uid}/notificacionesLeidas/{notifId}` (`leida: true`, `leidaEn`). La bandeja muestra el **mes en curso** y permite consultar meses anteriores (consulta por rango de `creadoEn`); el badge cuenta solo las no leídas del mes en curso.

**Idempotencia.** El `reportId` se genera en el cliente antes del batch. Si un reintento choca con IDs ya existentes, Firestore lo evalúa como `update`, la regla lo niega y devuelve `PERMISSION_DENIED`; el cliente consulta entonces `reports/{reportId}` (o el historial de la transición) y, si ya existe, lo trata como éxito sin duplicar.

### 2.7. Catálogos dinámicos

Colecciones `catalogos_edificios`, `catalogos_sitios`, `catalogos_danos` y `catalogos_zonas`. Las lee cualquier usuario autenticado y las administran `mantenimiento` y `superadministrador` (pantalla de catálogos, a la que se llega desde la ruta `/reportar-danos` para esos roles). Si las colecciones están vacías, `sembrarIniciales()` las crea a partir de las constantes de `lib/core/constants/`; mientras cargan, el formulario usa esos mismos valores locales. Ver `docs/catalogos-reportes.md`.

### 2.8. `fallas_app/{fallaId}` — Buzón de fallas de la app

Sin estados ni seguimiento: `uid`, `correo`, `mensaje`, `pantalla` (opc.), `plataforma`, `sistemaOperativo`, `dispositivo`, `versionApp` (opc., ≤ 80 caracteres) y `creadoEn`. La crean usuarios activos con rol `persona`, `administrativo` o `superadministrador`; **solo la lee el superadministrador**. El rol `mantenimiento` no tiene acceso a este módulo.

### 2.9. Índices Compuestos (`firestore.indexes.json`)

| # | Colección | Campos | Consulta |
| :-: | :--- | :--- | :--- |
| 1 | `reports` | `uid` ASC, `creadoEn` DESC | Tus reportes (estudiante y administrativo) |
| 2 | `reports` | `estado` ASC, `creadoEn` DESC | Filtro por estado del panel |
| 3 | `reports` | `edificio` ASC, `creadoEn` DESC | Filtro por edificio del panel |
| 4 | `reports` | `estado` ASC, `edificio` ASC, `creadoEn` DESC | Estado + edificio |
| 5 | `notifications` | `uidDestino` ASC, `creadoEn` DESC | Bandeja personal |
| 6 | `notifications` | `uidDestino` ASC, `tipo` ASC, `creadoEn` DESC | Bandeja personal por tipo |
| 7 | `notifications` | `destinoRol` ASC, `creadoEn` DESC | Buzón de gestión / fallas |
| 8 | `notifications` | `destinoRol` ASC, `tipo` ASC, `creadoEn` DESC | Buzón por tipo |

La búsqueda por texto del panel se resuelve en memoria sobre la lista cargada.

---

## 3. Reglas de Seguridad (`firestore.rules`)

Las reglas completas están en `firestore.rules`. Funciones auxiliares principales:

```
isRol(rol)            // perfil existe, activo != false y rol coincide
isReportante()        = isPersona() || isAdministrativo()   // permisos de estudiante
canManageReports()    = isMantenimiento()                   // gestión de reportes
canManageCatalogos()  = isMantenimiento() || isSuperadministrador()
correoConfiable()     // email_verified == true o proveedor google.com
isAllowedStateTransition(actual, nuevo)  // Pendiente→En revision→En proceso→Solucionado
```

> `perfil.data.get('activo', true)` se usa en lugar de `perfil.data.activo` porque acceder a un campo inexistente produce error en las reglas; así los perfiles antiguos sin `activo` se consideran activos.

### 3.1. Matriz de permisos por colección

| Colección / operación | `persona` | `administrativo` | `mantenimiento` | `superadministrador` |
| :--- | :-: | :-: | :-: | :-: |
| `users/{uid}` crear propio (autorregistro) | solo `persona` | se registra como `persona` y el superadmin le cambia el rol (o el superadmin crea la cuenta) | igual que administrativo | si está en `super_admins_permitidos` |
| `users` leer | propio | propio | propio | todos |
| `users` actualizar propio (`nombre`, `telefono`, `cargo`, `dependencia`, `fcmToken`, `actualizadoEn`) | ✔ | ✔ | ✔ | ✔ |
| `users` crear cuentas ajenas / deshabilitar / reactivar | ✘ | ✘ | ✘ | ✔ (no superadmins) |
| `users` cambiar rol (`persona` ↔ `administrativo` ↔ `mantenimiento`) | ✘ | ✘ | ✘ | ✔ (no superadmins, no su propia cuenta) |
| `reports` crear (propio, `Pendiente`, con `media/foto` en el mismo batch) | ✔ | ✔ | ✘ | ✘ |
| `reports` leer | propios | propios | todos | todos |
| `reports` tomar (asignarse) | ✘ | ✘ | ✔ si está sin asignar | ✘ |
| `reports` liberar (quitar `asignadoA`) | ✘ | ✘ | ✘ | ✔ solo si el asignado ya no es mantenimiento o fue deshabilitado, y el reporte no está `Solucionado` |
| `reports` cambiar estado | ✘ | **✘** | ✔ solo el asignado | ✘ |
| `historial` leer | de sus reportes | de sus reportes | todos | todos |
| `historial` crear `_inicial` (en el batch de creación) | ✔ | ✔ | ✘ | ✘ |
| `historial` crear transición | ✘ | **✘** | ✔ | ✘ |
| `media` leer | de sus reportes | de sus reportes | todos | todos |
| `media/foto` crear (en el batch de creación) | ✔ | ✔ | ✘ | ✘ |
| `media/solucion` crear | ✘ | **✘** | ✔ solo el asignado | ✘ |
| `notifications` leer | `uidDestino == uid` | `uidDestino == uid` | propias + buzón de gestión | propias + gestión + fallas |
| `notifications` crear `_creado` / `_falla` | ✔ / ✔ | ✔ / ✔ | ✘ / ✘ | ✘ / ✔ |
| `notifications` crear cambio de estado | ✘ | **✘** | ✔ | ✘ |
| `notificacionesLeidas` marcar | de las que puede leer | de las que puede leer | de las que puede leer | de las que puede leer |
| `fallas_app` crear / leer | ✔ / ✘ | ✔ / ✘ | **✘ / ✘** | ✔ / ✔ |
| Catálogos leer / escribir | ✔ / ✘ | ✔ / ✘ | ✔ / ✔ | ✔ / ✔ |
| Borrar `users`, `reports`, `historial`, `media`, `notifications`, `fallas_app` | ✘ | ✘ | ✘ | ✘ |

> **Fallas de la app**: solo el superadministrador las **ve**. Las reportan estudiante, administrativo y el superadministrador; el rol `mantenimiento` no tiene acceso a este módulo (ni la ruta `/reportar-falla` en la app ni permiso en `fallas_app`).

### 3.2. Puntos clave

- **Creación atómica del reporte**: `reports` create exige `tieneFoto == true` y `existsAfter(.../media/foto)`; `historial/_inicial`, `media/foto` y `notifications/{id}_creado` usan `!exists(report)` + `getAfter(report)` para validar que el reporte se crea **en el mismo batch** y es del autor.
- **Gestión exclusiva de mantenimiento**: no existe ninguna regla `update` de `reports` para `administrativo`. Mantenimiento tiene dos: *tomar* (`asignadoA` vacío → `auth.uid`, sin cambiar estado) y *cambiar estado* (solo si `asignadoA == auth.uid`, transición válida, y al solucionar `encargadoUid == auth.uid` + `existsAfter(media/solucion)`). El superadministrador tiene una única regla `update` de `reports`: *liberar* (`asignadoA` → vacío, sin tocar el estado), válida solo si `getAfter(users/{asignadoA}).rol != 'mantenimiento'` (va en el mismo batch que el cambio de rol).
- **Evidencia de solución**: `media/solucion` solo la crea el mantenimiento **asignado** y solo si el reporte queda en `Solucionado` en la misma transacción.
- **Notificación de cambio de estado**: solo para `uidDestino == autor del reporte`, con `get(report).estado != getAfter(report).estado` (la transición ocurre en ese mismo commit).
- **Inmutabilidad**: `historial`, `media`, `notifications` y `fallas_app` no admiten `update` ni `delete`.
- **Solo los campos de la app (`keys().hasOnly`)**: en `reports` (crear), `historial`, `media`, `notifications` y `fallas_app`. Así nadie puede crear un reporte ya asignado (`asignadoA` inventado lo dejaba bloqueado), solucionado o con evidencia falsa. Al cambiar de estado, `encargadoUid`, `encargadoNombre` y `tieneEvidenciaSolucion` solo se aceptan al pasar a `Solucionado`.
- **Fechas del servidor**: `creadoEn`, `asignadoEn` y `actualizadoEn` deben ser `request.time` (la app usa `FieldValue.serverTimestamp()`); no se pueden antedatar reportes ni alterar las estadísticas.
- **Máximos de texto** (`textoObligatorio` / `textoOpcional`, iguales a `lib/core/constants/limites_texto.dart`): descripción 1000, espacio 120, referencia 200, ubicación 600, tipo de daño 120, observación 500, nombres 120, falla 1000, pantalla 120, título de notificación 120 y mensaje 1200.
- **Imágenes verificadas** (`imagenDeStorage`): `media/foto` y `media/solucion` exigen `storagePath == reports/{auth.uid}/{reportId}/{archivo}` y una `downloadUrl` del bucket `repcampusoft.firebasestorage.app` con esa misma ruta: no se puede apuntar a una imagen de internet ni a la de otro reporte. Ya no se acepta Base64 (la app solo lee documentos antiguos que lo tengan).
- **Notificaciones coherentes**: `estadoNuevo` debe corresponder al `evento`; la notificación de una falla debe copiar exactamente el mensaje de la falla. Se eliminó la regla de "avisos" libres de mantenimiento, que permitía enviar push con cualquier texto a todo el buzón de gestión.

### 3.3. Storage (`storage.rules`)

> **Estado (diciembre 2026):** desplegada la versión completa; la cuenta de servicio de Storage ya tiene el rol de §9. Si ese rol se quitara, Storage rechazaría todas las subidas (`firebase_storage/unauthorized`).

Rutas `reports/{uploaderUid}/{reportId}/foto.jpg` y `.../solucion.jpg` (cualquier otra ruta está cerrada). Las reglas consultan Firestore (`firestore.get` / `firestore.exists`), lo que exige que la cuenta de servicio de Storage tenga el rol `roles/firebaserules.firestoreServiceAgent` (ver §9). **Límite de Firebase: cada petición puede consultar como máximo 2 documentos distintos de Firestore**; el emulador no lo aplica, así que hay que contarlos al cambiar estas reglas (por eso la foto no consulta `media/foto`: si el reporte no existe, ese documento tampoco; y la evidencia no consulta `media/solucion`: si el reporte está En proceso, aún no se registró).

| Operación | `foto.jpg` (daño) | `solucion.jpg` (evidencia) |
| :--- | :--- | :--- |
| Subir / reemplazar | el autor (`persona`/`administrativo`) en su carpeta, **antes** de que exista el reporte | el mantenimiento **asignado**, con el reporte `En proceso` |
| Borrar | quien la subió, **solo si aún no está registrada** en `media/foto` (limpieza si el envío falló) | ídem con `media/solucion` |
| Leer (SDK) | quien la subió, el autor del reporte, mantenimiento y superadministrador | ídem |

Una vez registrada en `media/*`, la imagen es **evidencia inmutable**: no se puede reemplazar ni borrar. Solo se aceptan `image/jpeg` o `image/png` de menos de 2 MB. En la app, `cambiarEstado` no vuelve a subir la evidencia si el reporte ya está `Solucionado` (reintento), porque antes se sobrescribía y borraba la foto real.

---

## 4. Flujo de Registro con Verificación de Rol

El autorregistro público **solo crea `persona`**: un administrativo o un encargado de mantenimiento se registra igual que un estudiante y queda como estudiante hasta que el superadministrador le cambie el rol (§4.1). El rol `superadministrador` se habilita con un documento en `super_admins_permitidos`. Además, el superadministrador puede seguir creando cuentas `persona`, `administrativo` y `mantenimiento` desde la app (instancia secundaria de Firebase Auth para no cerrar su sesión).

**Mecanismo de seguridad principal: el correo verificado.** La cuenta no obtiene perfil (`users/{uid}`) hasta confirmar el enlace de verificación; la regla exige `correoConfiable()`.

**Excepción Google.** Con `google_sign_in` (selector nativo) + `signInWithCredential`, Firebase puede no marcar `email_verified`; la app y las reglas confían en el proveedor `google.com`. En el primer acceso con Google, la pantalla "Completa tu registro" crea el perfil y luego vincula una contraseña. Ver `docs/configuracion_google.md`.

**Validación del tipo de acceso.** En el login se elige "Estudiante" o "Administrativo" (`TipoAcceso`); si el rol guardado no corresponde, la sesión se cierra y se indica el acceso correcto. "Administrativo" agrupa `administrativo`, `mantenimiento` y `superadministrador`.

```mermaid
sequenceDiagram
    participant U as Usuario
    participant C as App (SesionController)
    participant FA as Firebase Authentication
    participant FR as Firestore (rules)

    U->>C: Registro (nombre, correo, contraseña)
    C->>FA: createUserWithEmailAndPassword(correo en minúsculas)
    C->>FA: sendEmailVerification()
    FA-->>U: correo con enlace
    U->>FA: confirma el enlace
    U->>C: "Ya verifiqué"
    C->>FA: reload() + getIdToken(true)
    C->>FR: set users/{uid} { rol: 'persona', activo: true, ... }
    alt correo en super_admins_permitidos
        FR-->>C: niega 'persona'; la app reintenta con 'superadministrador' → ok
    else
        FR-->>C: ok → persona
    end
    C-->>U: navega al inicio según el rol
```

Notas:
- El cliente nunca lee `super_admins_permitidos`; lo resuelve el servidor con `exists()`.
- El rol solo lo cambia el superadministrador (ver §4.1); el dueño nunca puede modificarlo.
- Si el superadministrador ya creó el perfil (cuentas `administrativo`/`mantenimiento`), al verificar el correo se usa ese perfil y no se crea otro.

### 4.1. Cambio de rol por el superadministrador

En **Gestión de usuarios**, cada cuenta (salvo la del superadministrador) tiene el botón **Cambiar rol**, que permite moverla entre Estudiante, Administrativo y Mantenimiento en cualquier dirección.

- **Escritura atómica** (`FirebaseUsuarioRepository.cambiarRol`): en un mismo batch se actualiza `users/{uid}` (`rol`, `rolActualizadoEn`, `actualizadoEn`) y, si la cuenta **deja de ser mantenimiento**, se **liberan** sus reportes tomados y no solucionados (se borran `asignadoA`, `asignadoNombre` y `asignadoEn`; el estado no cambia), para que otro encargado los tome. Tras el commit se repite la consulta para liberar algún reporte tomado justo antes del cambio.
- **Reglas**: el cambio de rol exige `isSuperadministrador()`, cuenta ajena, rol origen y destino en `persona`/`administrativo`/`mantenimiento` y solo esos campos. La liberación exige que el asignado ya no sea mantenimiento (o esté deshabilitado) según `getAfter`, así el superadministrador nunca puede quitarle un reporte a un encargado activo.
- **Deshabilitar a un encargado** (`FirebaseUsuarioRepository.eliminarUsuario`): igual que al quitarle el rol, en el mismo batch que `activo: false` se liberan sus reportes sin solucionar, para que otro encargado los tome; la regla de liberación acepta un asignado con `activo == false` (validado con `getAfter`).
- **Efecto inmediato**: `SesionController` escucha `users/{uid}` (`AuthRepository.watchPerfil`) mientras hay sesión con perfil; si cambia el rol (o la cuenta se deshabilita) actualiza la sesión y el router lleva al usuario al inicio de su nuevo rol sin cerrar sesión. Las reglas aplican el rol nuevo desde el primer instante, porque leen el perfil en cada petición.
- **Login posterior**: el selector de acceso sigue aplicando: con rol `persona` se entra por "Estudiante"; con `administrativo` o `mantenimiento`, por "Administrativo".

---

## 5. Mapa de Navegación

Rutas en `lib/core/routes/app_router.dart` (`AppRoutes`). Las listas `rutasPersona`, `rutasMantenimiento` y `rutasSuperadministrador` definen qué rutas abre cada rol; cualquier otra redirige a su inicio.

### 5.1. Estudiante (`persona`) y Administrativo (`administrativo`)

Ambos roles usan **`rutasPersona`** y comparten exactamente las mismas pantallas.

```mermaid
flowchart LR
    Welcome[Bienvenida] --> Login[Iniciar sesión]
    Welcome --> Reg[Registro]
    Welcome --> Info[Qué es Repcampusoft]
    Login --> PassRec[Recuperar contraseña]
    Login --> HomeS[Inicio estudiante]
    HomeS --> PerfS[Perfil]
    HomeS --> Crear[Reportar daños]
    HomeS --> Lista[Tus reportes]
    HomeS --> NotS[Notificaciones]
    PerfS --> EditPerf[Editar perfil]
    PerfS --> CambiarPass[Cambiar contraseña]
    PerfS --> Falla[Reportar falla de la app]
    Crear -->|"envía reporte"| Lista
    Lista --> DetS[Detalle del reporte]
    NotS -->|"tap notificación"| DetS
```

### 5.2. Mantenimiento y Superadministrador (panel)

```mermaid
flowchart LR
    Login[Iniciar sesión: acceso Administrativo] --> HomeA[Inicio panel]
    HomeA --> PerfA[Perfil panel]
    HomeA --> Danos[Daños reportados]
    HomeA --> NotA[Notificaciones de gestión]
    HomeA -->|mantenimiento| Asignados[Mis reportes asignados]
    HomeA -->|mantenimiento / superadmin| Catalogos[Catálogos]
    HomeA -->|superadmin| Usuarios[Gestión de usuarios]
    HomeA -->|superadmin| Fallas[Fallas de la app]
    HomeA -->|superadmin| CSV[Exportar reportes]
    Danos -->|"tap en tarjeta"| Gest[Gestionar reporte]
    Asignados --> Gest
    NotA -->|"tap notificación"| Gest
    Usuarios --> Crear[Crear usuario]
```

En "Gestionar reporte", mantenimiento primero **toma** el reporte; luego solo el asignado cambia el estado. El superadministrador lo ve en solo lectura.

### 5.3. Selector de inicio (Gate por sesión y rol)

```mermaid
flowchart TD
    Auth{¿Sesión?} -- no --> Pub[Rutas públicas]
    Auth -- sí --> emailV{¿Correo confiable?}
    emailV -- no --> Verif[Verificar correo]
    emailV -- sí --> ReadU{¿Existe users/uid?}
    ReadU -- no --> Onb[Completar perfil]
    ReadU -- sí --> Activo{¿activo?}
    Activo -- no --> Bloq[Cuenta deshabilitada]
    Activo -- sí --> Rol{rol}
    Rol -->|persona / administrativo| HomeS[Inicio estudiante]
    Rol -->|mantenimiento / superadministrador| HomeA[Inicio panel]
```

Estados de `Sesion`: `sinSesion`, `correoPendiente`, `rolPendiente`, `rolAplicado`, `cuentaBloqueada`.

---

## 6. Diagramas Mermaid

Los diagramas UML completos (componentes, clases, modelo de datos, secuencias, estados, notificaciones y despliegue) están en `docs/diagramas/uml/` y se generan con `node tool/generar_diagramas_uml.js`.

### 6.1. Diagrama de Componentes

```mermaid
flowchart TB
    subgraph APP["App Flutter"]
        PRES["presentation (pantallas por feature)"]
        PROV["Riverpod providers + SesionController + GoRouter"]
        DOM["domain (Reporte, EstadoReporte, Usuario, RolEnum, Notificacion, contratos)"]
        DATA["data (FirebaseReporteRepository, FirebaseAlmacenamientoImagen,<br/>FirebaseNotificacionRepository, Local/PushNotificationService, ...)"]
    end
    subgraph FB["Firebase"]
        AUTH["Authentication"]
        FS["Cloud Firestore + rules"]
        ST["Storage + rules"]
        FCM["Cloud Messaging"]
        CF["Cloud Function enviarPushNotificacion"]
    end
    PRES --> PROV --> DOM
    DATA --> DOM
    PROV --> DATA
    DATA --> AUTH
    DATA --> FS
    DATA --> ST
    DATA --> FCM
    FS -->|onDocumentCreated notifications| CF --> FCM
```

### 6.2. Secuencia: Crear Reporte → Notificación al buzón de gestión

```mermaid
sequenceDiagram
    participant S as Estudiante / Administrativo (app)
    participant ST as Storage
    participant FS as Firestore
    participant CF as Cloud Function
    participant M as Mantenimiento / Superadmin

    S->>S: valida formulario, foto obligatoria comprimida (≤1280 px JPEG)
    S->>S: comprueba conexión (sin conexión no se envía)
    S->>S: genera reportId
    S->>ST: putData reports/{uid}/{reportId}/foto.jpg
    ST-->>S: downloadUrl
    S->>FS: WriteBatch: reports/{reportId} + historial/{reportId}_inicial + notifications/{reportId}_creado (destinoRol 'administrativo') + media/foto
    Note over FS: reglas: existsAfter(media/foto), !exists + getAfter(report) en historial, media y notificación
    alt commit falla
        S->>ST: borra foto.jpg (best effort)
        S->>FS: ¿existe reports/{reportId} con uid propio? → éxito idempotente o error
    end
    FS-->>CF: onDocumentCreated(notifications/{id})
    CF->>M: push FCM a usuarios activos con rol mantenimiento o superadministrador
    Note over M: bandeja de gestión (destinoRol 'administrativo') en tiempo real
```

### 6.3. Secuencia: Mantenimiento cambia estado → Notificación al autor

```mermaid
sequenceDiagram
    participant A as Mantenimiento asignado (app)
    participant ST as Storage
    participant FS as Firestore
    participant CF as Cloud Function
    participant S as Autor del reporte

    A->>FS: tomarReporte (transacción): asignadoA = auth.uid si estaba vacío
    A->>A: elige el siguiente estado permitido + observación
    opt estado == Solucionado
        A->>ST: putData reports/{uid}/{reportId}/solucion.jpg
    end
    A->>FS: runTransaction: update estado (+ encargado, tieneEvidenciaSolucion) + historial/{reportId}_{estado} + notifications/{reportId}_{evento} (uidDestino autor) [+ media/solucion]
    Note over FS: reglas: isMantenimiento, asignadoA == auth.uid, transición válida, existsAfter(media/solucion) al solucionar
    FS-->>CF: onDocumentCreated(notifications/{id})
    CF->>S: push FCM al fcmToken del autor
```

---

## 7. Dependencias de `pubspec.yaml`

| Paquete | Propósito |
| :--- | :--- |
| `firebase_core` | Inicialización de Firebase. |
| `firebase_auth` | Correo/contraseña, Google, verificación y recuperación. |
| `google_sign_in` | Selector nativo de cuentas de Google (ID token para `signInWithCredential`). |
| `cloud_firestore` | Datos, subcolecciones y streams en tiempo real. |
| `firebase_storage` | Imágenes de reportes y evidencias de solución. |
| `firebase_messaging` | Token FCM, push en segundo plano y app cerrada, navegación al tocar. |
| `flutter_local_notifications` | Alertas en primer plano y canal Android `notificaciones_repcampusoft`. |
| `flutter_riverpod` | Estado e inyección de dependencias. |
| `go_router` | Navegación y gate por sesión/rol. |
| `image_picker` / `flutter_image_compress` | Captura y compresión de fotos (≤1280 px, JPEG). |
| `connectivity_plus` | Sonda de conectividad antes de enviar un reporte. |
| `http` | Descarga de imágenes por `downloadUrl`. |
| `file_saver` | Guardar el CSV de reportes (superadministrador). |
| `package_info_plus` / `device_info_plus` | Metadatos técnicos en las fallas de la app. |
| `google_fonts` | Tipografía Inter empaquetada en `assets/google_fonts/` (sin descarga en tiempo de ejecución). |
| *dev* `fake_cloud_firestore`, `firebase_auth_mocks`, `mockito`, `flutter_lints` | Pruebas y lint. |

---

## 8. Decisiones de Implementación Vigentes

### 8.1. DECIDIDO — Almacenamiento de Fotografías: **Firebase Storage + metadatos en `media/*`**

- La foto del daño es **obligatoria** en todo reporte nuevo: el formulario no envía sin ella y las reglas rechazan cualquier `reports` sin `tieneFoto: true` y su `media/foto` en el mismo batch.
- Se captura con `image_picker` y se comprime (`comprimirImagenReporte`): máximo 1280 px, JPEG calidad 60 (~150–250 KB), con respaldo a calidad 45 y 1024 px.
- Se sube **antes** del batch a `reports/{uid}/{reportId}/foto.jpg`; el batch escribe `media/foto` con `storagePath`, `downloadUrl`, `tamanoBytes` y `mimeType`. Si el commit falla, se borra el objeto de Storage.
- La evidencia de solución sigue el mismo patrón (`solucion.jpg` + `media/solucion`) dentro de la transacción del cambio de estado.
- Motivo: no consumir el límite de 1 MiB por documento de Firestore y permitir más fotos.

### 8.2. DECIDIDO — Notificaciones: **bandeja en Firestore + push FCM por Cloud Function**

- Cada evento crea un documento inmutable en `notifications` desde el cliente (ver §2.6), validado por reglas con IDs deterministas.
- La Cloud Function `enviarPushNotificacion` (`onDocumentCreated('notifications/{notifId}')`, Node 22, `us-central1`) envía el push con `sendEachForMulticast`:
  - `uidDestino` → `fcmToken` de ese usuario.
  - `destinoRol == 'administrativo'` (buzón de gestión) → usuarios activos con rol **`mantenimiento` o `superadministrador`** (el rol `administrativo` no recibe este push).
  - `destinoRol == 'superadministrador'` → superadministradores.
  - Limpia los tokens que FCM reporta como inválidos.
- En primer plano, `LocalNotificacionesService` muestra la alerta al detectar el documento nuevo en Firestore (iOS desactiva la presentación automática del push para no duplicarla). En segundo plano y con la app cerrada la muestra FCM; al tocarla, `PushNotificationService` navega al detalle o a la gestión según el rol.
- **Textos únicos.** Título y mensaje salen de las mismas plantillas en la app (`lib/features/notificaciones/domain/textos_notificacion.dart`) y en la función (`functions/textos.js`). Para reportes, la función **arma el push** con esas plantillas a partir de `reports/{reportId}` (`tipoDano`, `ubicacionTexto`, `observacionAdmin`), así el mensaje es correcto aunque el documento lo haya escrito una versión vieja de la app; en cualquier otro caso usa el texto guardado pasado por `corregirTexto` («dano» → «daño»).

  | Evento | Destino del push | Título | Mensaje |
  | :--- | :--- | :--- | :--- |
  | `creado` | mantenimiento + superadministrador | «Nuevo reporte de daño» | «Se reportó «{tipoDano}» en {ubicación}. Está pendiente de revisión.» |
  | `en_revision` | autor del reporte | «Tu reporte está en revisión» | «Mantenimiento está revisando tu reporte «{tipoDano}» en {ubicación}.» |
  | `en_proceso` | autor del reporte | «Tu reporte está en proceso» | «Mantenimiento está reparando el daño «{tipoDano}» que reportaste en {ubicación}.» |
  | `solucionado` | autor del reporte | «Tu reporte fue solucionado» | «El daño «{tipoDano}» que reportaste en {ubicación} fue solucionado. Abre el reporte para ver la evidencia.» |
  | falla de la app | superadministrador | «Nueva falla de la app» | texto escrito por quien la reporta |

  En los cambios de estado, si hay observación del encargado se agrega «Observación: …» (máx. 140 caracteres).
- **Filtros de destinatarios.** Nunca se envía al autor del evento (`autorUid`) ni a cuentas deshabilitadas (`activo == false`), tampoco cuando el destino es `uidDestino`.
- **Un token por cuenta.** El token se guarda en `users/{uid}.fcmToken` al iniciar sesión. Al cerrar sesión, `FirebaseAuthRepository.cerrarSesion` lo borra del perfil **antes** del `signOut` (después Firestore rechazaría la escritura) y elimina el token del dispositivo (`deleteToken`). Además, la función `deduplicarTokenFcm` (`onDocumentWritten('users/{uid}')`) quita ese token de cualquier otro perfil cuando un usuario lo guarda: un celular compartido nunca recibe push de la cuenta anterior.

### 8.3. Tabla de decisiones

| Tema | Decisión vigente |
| :--- | :--- |
| Fotos | Storage + metadatos en `reports/{id}/media/*` |
| Push | FCM + Cloud Function `enviarPushNotificacion` |
| Notificaciones | Clientes escriben `notifications` validadas por reglas; lectura por usuario en `notificacionesLeidas` |
| Rol administrativo | Mismos permisos que el estudiante (app, reglas y push) |
| Gestión de reportes | Solo mantenimiento asignado; superadministrador en solo lectura |
| Bajas de usuario | Lógicas (`activo: false`), sin borrado físico |

### 8.4. Riesgos de abuso con clientes escribiendo notificaciones

| # | Riesgo | Estado | Mitigación |
| :-: | :--- | :--- | :--- |
| 1 | Spam al buzón de gestión | Mitigado | Cada aviso `_creado` exige su propio reporte creado en el mismo batch (`!exists` + `getAfter`) con foto obligatoria. |
| 2 | Notificación falsa a otro usuario | Mitigado | Solo mantenimiento crea `uidDestino`, y solo hacia el autor del reporte y en el mismo commit de la transición. |
| 3 | Avisos generales al buzón de gestión | Aceptado | Solo `mantenimiento` puede crearlos (sin `reportId` ni `evento`); depende de la confianza en el personal. La app no los muestra en las bandejas. |
| 4 | Lectura de reportes ajenos por cuentas `administrativo` | **Corregido** | `canManageReports()` ya no incluye `administrativo`. |

> **Regla de oro**: las reglas de Firestore garantizan aislamiento (quién lee/escribe qué) e integridad de vínculos entre documentos con `getAfter()`/`existsAfter()` + IDs deterministas. La interfaz nunca es la única barrera.

---

## 9. Infraestructura y despliegue

- Proyecto Firebase `repcampusoft`. Servicios en uso: Authentication, Firestore, Storage, Cloud Messaging y Cloud Functions (estas dos últimas requieren el plan Blaze; el plan contratado no consta en el repositorio).
- Despliegue:

```bash
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only storage
firebase deploy --only functions
```

- **Storage consulta Firestore.** La primera vez que se despliegan las reglas de Storage hay que hacerlo en modo **interactivo** (sin `--non-interactive`) y responder **Sí** cuando el CLI pregunta *"Cloud Storage for Firebase needs an IAM Role to use cross-service rules. Grant the new role?"*. En modo no interactivo el CLI omite esa verificación y, sin el rol, Storage rechaza todas las subidas. Alternativa: en Google Cloud Console → IAM, dar el rol **Firebase Rules Firestore Service Agent** a `service-895201556108@gcp-sa-firebasestorage.iam.gserviceaccount.com`.
- **Pruebas de reglas.** Antes de desplegar cambios en las reglas conviene correrlas en el emulador (`firebase emulators:exec --only firestore,storage ...`) con escrituras idénticas a las de la app.

- iOS requiere APNs configurado en Firebase y la capacidad Push en Xcode (ver `docs/notificaciones-y-storage.md` y `docs/paridad-android-ios.md`). El CI genera un IPA sin firma (`.github/workflows/ios-ipa-build.yml`, `codemagic.yaml`).

---

## 10. Trazabilidad Rápida (RFs ↔ Arquitectura)

| Requisito | Componente principal |
| :--- | :--- |
| RF-01 / RF-03 / RF-10 / RF-20 | `features/auth`, Firebase Auth, `users/{uid}` |
| RF-04 | `firestore.rules` (creación de `users/{uid}` con `exists(super_admins_permitidos)`) |
| RF-05 / RF-06 | Gate por sesión y rol (§5.3, `app_router.dart`) |
| RF-07 / RF-08 / RF-09 | `features/perfil`, `users/{uid}` (update restringido) |
| RF-11 / RF-12 / RF-13 | `features/reportes`, `reports/{id}` + `media/foto` (Storage) en WriteBatch atómico (§6.2) |
| RF-14 / RF-15 | `features/admin`, solo `mantenimiento` asignado; transacción con historial y notificación (§6.3) |
| RF-16 / RF-17 / RF-18 | `features/notificaciones`, `notifications` + `notificacionesLeidas` + FCM (§8.2) |
| RF-19 | `SesionController.cerrarSesion()` (limpia token FCM y caché de imágenes) |

---

## 11. Mejoras futuras / deuda técnica conocida

- **Paginación**: `watchMisReportes`, `watchTodosLosReportes` y las bandejas no usan `limit()`; al crecer el volumen conviene `limit` + `startAfterDocument`.
- **Validación de texto en reglas**: las reglas no tienen `trim()`; un texto solo con espacios pasaría `size() > 0` (el cliente ya lo valida). Los máximos sí se validan (ver §3.2).
- **URL con token de Storage**: quien obtiene la `downloadUrl` de una imagen puede abrirla sin sesión (así funciona Firebase Storage). La URL solo se entrega a través de `media/*`, protegido por Firestore.
- **Área táctil**: algunos controles (`circular_button_uts.dart`, `ChoiceChip` de gestión) miden menos de 48 dp.
- **Nombre del buzón**: `destinoRol: 'administrativo'` podría renombrarse a `gestion` con una migración de datos; hoy se conserva por compatibilidad.
