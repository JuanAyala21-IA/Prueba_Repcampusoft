# 4.3.3 Implementación del sistema de notificaciones push — Sprint 2 (F-DC-125)

> **Fuente.** La sección se redactó a partir del código del repositorio
> (`lib/features/notificaciones/`, `functions/index.js`, `firebase.json`,
> `firestore.rules`, `storage.rules`, `android/` e `ios/`). Las rutas y líneas
> corresponden al commit `280d246` (28 de noviembre de 2026). Los textos entre
> comillas son literales del código.

## 4.3.3.1. Servicio y paquetes

El proyecto usó **Firebase Cloud Messaging (FCM)** como servicio de
notificaciones push, complementado con **notificaciones locales** para el primer
plano. La arquitectura fue híbrida: el cliente escribió el documento en
Firestore y una **Cloud Function** envió el push a los dispositivos.

| Paquete | Versión | Participación |
| :--- | :--- | :--- |
| `firebase_messaging` | 16.7.1 | Permiso, token, recepción de push y apertura desde la notificación |
| `flutter_local_notifications` | 18.0.1 | Canal de Android y alerta local con la app en primer plano |
| `firebase_core` | 4.15.2 | Inicialización de Firebase y del handler de segundo plano |
| `cloud_firestore` | 6.10.2 | Escritura y escucha de `notifications` y `notificacionesLeidas` |
| `firebase_auth` | 6.7.1 | UID del destinatario y sesión activa |

En `functions/package.json` participaron `firebase-admin` (^13.4.0) y
`firebase-functions` (^6.4.0), con Node.js 22 como entorno.

## 4.3.3.2. Permiso y token del dispositivo

La inicialización se programó después del primer fotograma en
`lib/app.dart:17`, mediante `notificacionesBootstrapProvider`
(`lib/features/notificaciones/data/providers/notificacion_providers.dart:188-208`).
Ese proveedor llamó primero al servicio local y luego al de FCM.

- **Permiso FCM:** `PushNotificationService.inicializar` ejecutó
  `_messaging.requestPermission(alert: true, badge: true, sound: true)` en
  `lib/features/notificaciones/data/push_notification_service.dart:45`. En
  Android 13+ y en iOS, el servicio local también solicitó permisos en
  `local_notificaciones_service.dart:105-119`.
- **Token:** se obtuvo con `_messaging.getToken()` dentro de `_esperarToken`
  (`push_notification_service.dart:114-134`). En iOS esperó el token de APNs y
  reintentó hasta **5 veces** con intervalos de 2 segundos, porque APNs puede
  tardar en entregarlo.
- **Guardado:** el token se escribió en **`users/{uid}.fcmToken`** con
  `users.doc(uid).update({'fcmToken': token})`
  (`push_notification_service.dart:136-142`). Las reglas permiten al dueño
  actualizar ese campo (`firestore.rules:141-147`).
- **Renovación:** `onTokenRefresh` volvió a guardar el token
  (`push_notification_service.dart:103-106`).
- **Cierre de sesión:** se borró el token (`fcmToken: null`) para que el
  dispositivo dejara de recibir avisos de esa cuenta
  (`push_notification_service.dart:59-64` y `145-151`).

## 4.3.3.3. Cómo se envía la notificación

El envío tuvo dos partes:

1. **El cliente creó el documento** en `notifications/{notifId}` dentro de un
   `WriteBatch` o de una `runTransaction`. La app **no** llamó a
   `FirebaseMessaging.send`.
2. **La Cloud Function `enviarPushNotificacion`** escuchó la creación y envió el
   push. Se declaró en `functions/index.js:64-126` con
   `onDocumentCreated('notifications/{notifId}')`, región `us-central1`
   (`:15`), máximo 10 instancias y Node.js 22. Resolvió los tokens con
   `tokensDestino` (`:30-49`), envió con
   `getMessaging().sendEachForMulticast(...)` (`:104`) y limpió los tokens
   inválidos (`:52-62`, `:106-119`). El payload incluyó `notifId`, `tipo`,
   `evento`, `reportId` y `fallaId` en `data` (`:85-91`).

Fue la **única** Cloud Function del proyecto; `firebase.json` declaró la carpeta
`functions` con runtime `nodejs22` y el despliegue se hace con
`firebase deploy --only functions`.

## 4.3.3.4. Eventos que generan notificación y destinatarios

| Evento | Quién crea el documento | Documento | Destinatario | Destino |
| :--- | :--- | :--- | :--- | :--- |
| Reporte nuevo | `FirebaseReporteRepository.crear` (`firebase_reporte_repository.dart:119-133`) | `{reportId}_creado` | Rol administrativo (buzón compartido) | `destinoRol: 'administrativo'`, `uidDestino: null` |
| Cambio a «En revisión» | `cambiarEstado` (`:404-432`) | `{reportId}_en_revision` | Autor del reporte | `uidDestino: uidAutor`, `destinoRol: null` |
| Cambio a «En proceso» | `cambiarEstado` (`:404-432`) | `{reportId}_en_proceso` | Autor del reporte | `uidDestino: uidAutor` |
| Cambio a «Solucionado» | `cambiarEstado` (`:404-432`) | `{reportId}_solucionado` | Autor del reporte | `uidDestino: uidAutor` |
| Falla de la aplicación | `FirebaseFallasAppRepository.registrar` (`firebase_fallas_app_repository.dart:50-61`) | `{fallaId}_falla` | Superadministrador | `destinoRol: 'superadministrador'`, `tipo: 'sistema'` |

La Cloud Function amplió el buzón `administrativo` a los roles
**administrativo, mantenimiento y superadministrador**
(`functions/index.js:20-27`). En la app, mantenimiento consultó ese buzón
(`destinoRol == 'administrativo'`) y el superadministrador consultó
`administrativo` y `superadministrador`
(`notificacion_providers.dart:155-176`).

**Sobre el Rol Admin.** El aviso de reporte nuevo llega a mantenimiento y al
superadministrador, que son los roles con acceso al panel de notificaciones. El
rol administrativo también recibe el push, pero su panel es el del estudiante y
no consulta el buzón por rol; además, su pantalla de inicio no ofrece la bandeja
administrativa (`app_router.dart:236-240`, `rutasPersona`). Es una inconsistencia
de roles, no del sistema de notificaciones.

No existió notificación para «reporte rechazado» (ese estado no está en el
modelo) ni avisos manuales del área administrativa, aunque la regla permite
crear `tipo: 'administrativo'` (`firestore.rules:434-437`).

## 4.3.3.5. Contenido de las notificaciones

| Evento | Título | Mensaje |
| :--- | :--- | :--- |
| Reporte nuevo | «Nuevo reporte de daño» | «Se registró tu reporte de {tipoDano} en {ubicacionTexto}.» |
| En revisión | «Reporte en revisión» | «Tu reporte de {tipoDano} en {ubicacion} está siendo revisado.» |
| En proceso | «Reporte en proceso» | «Tu reporte de {tipoDano} en {ubicacion} está en proceso de reparación.» |
| Solucionado | «Reporte solucionado» | «Tu reporte de {tipoDano} en {ubicacion} ha sido solucionado.» |
| Falla de la app | «Nueva falla de la app» | El texto que escribió el usuario en el reporte de la falla |

Las plantillas de los cambios de estado están en
`firebase_reporte_repository.dart:404-419` y la del alta en `:120-133`. La de
fallas, en `firebase_fallas_app_repository.dart:50-61`. El campo `estadoNuevo`
acompañó cada documento con el estado destino.

## 4.3.3.6. Colección `notifications` y marca de lectura

Cada documento guardó `tipo` (`reporte`, `administrativo` o `sistema`),
`titulo`, `mensaje`, `reportId`, `evento` (`creado`, `en_revision`,
`en_proceso`, `solucionado`), `estadoNuevo`, `autorUid`, `fallaId` y `creadoEn`,
con **exactamente uno** de `uidDestino` o `destinoRol`
(`firestore.rules:402-449`). Los documentos fueron **inmutables**: no admitieron
`update` ni `delete` (`:451`).

La lectura se resolvió con una subcolección por usuario:
`users/{uid}/notificacionesLeidas/{notifId}` con `leida: true` y `leidaEn`
(`firebase_notificacion_repository.dart:90-100`). La sola existencia del
documento equivalió a «leída»; el repositorio cruzó los IDs de la bandeja con los
de esa subcolección (`_leerLeidas`, `:124-139`) y el contador restó las leídas
(`_contarNoLeidas`, `:178-180`). Al tocar una tarjeta se marcó como leída y se
navegó al detalle (`student_notifications_screen.dart:209-220`,
`admin_notifications_screen.dart:226-247`). La campana con badge mostró el
conteo de no leídas del **mes en curso** (`BellBadge`).

## 4.3.3.7. Primer plano, segundo plano y app cerrada

**Primer plano.** `LocalNotificacionesService` escuchó `notifications` en
Firestore (`local_notificaciones_service.dart:121-157`), tomó la primera emisión
como línea base (`:159-170`) y mostró una notificación local solo para documentos
nuevos, no leídos y creados después de volver a primer plano, con 5 segundos de
tolerancia por el desfase del reloj (`:184-200`). La alerta usó el canal
`notificaciones_repcampusoft` con importancia alta (`:202-230`). En FCM se
desactivó la presentación automática en primer plano
(`push_notification_service.dart:49-53`) y no se registró `onMessage`, de modo
que no hubo duplicados.

**Segundo plano.** Android mostró automáticamente la notificación del bloque
`notification` que envió la Cloud Function. El handler
`firebaseMessagingBackgroundHandler` solo escribió un `debugPrint`
(`push_notification_service.dart:15-18`) y se registró en `main.dart:23`. Al
volver a primer plano, el listener descartó lo ocurrido mientras la app estuvo
fuera porque la marca de tiempo quedó antes de `_escuchandoDesde`.

**Cerrada.** Si el usuario tocó la notificación que abrió la app,
`getInitialMessage()` recuperó el mensaje (`push_notification_service.dart:78-87`)
y navegó con 800 ms de espera. Con la app en segundo plano,
`onMessageOpenedApp` hizo lo mismo (`:75`). La ruta dependió del rol
(`:159-179`): gestión de mantenimiento o superadministrador →
`/gestion-reporte?reportId=…`; autor → `/detalle-reporte/{id}`; falla →
`/fallas-app`.

**Toque de una notificación local.** El `payload` guardó el `reportId`
(`local_notificaciones_service.dart:228`) y el manejador navegó según el rol
(`:232-254`).

## 4.3.3.8. Configuración de Android e iOS

**Android**

- Permisos `INTERNET` y `POST_NOTIFICATIONS` en
  `android/app/src/main/AndroidManifest.xml` (Android 13+).
- Canal por defecto declarado en el manifiesto:
  `com.google.firebase.messaging.default_notification_channel_id =
  notificaciones_repcampusoft` y el icono
  `com.google.firebase.messaging.default_notification_icon`.
- Canal `notificaciones_repcampusoft` («Notificaciones REPCAMPUSOFT», importancia
  alta) creado al arrancar en `local_notificaciones_service.dart:74-84`.
- `google-services.json` y el plugin `com.google.gms.google-services` en
  `android/app/build.gradle.kts`.
- Desugaring de Java (`isCoreLibraryDesugaringEnabled = true` y
  `desugar_jdk_libs:2.1.4`) que exige `flutter_local_notifications`; `minSdk` 24
  y `compileSdk` 36.

**iOS**

- `UNUserNotificationCenter.current().delegate = self` en
  `ios/Runner/AppDelegate.swift`, para reenviar los eventos a
  `flutter_local_notifications` y a Firebase Messaging.
- `UIBackgroundModes = remote-notification` en `ios/Runner/Info.plist`.
- `aps-environment = development` en `ios/Runner/Runner.entitlements`; el perfil
  de distribución lo cambia a `production`.
- `GoogleService-Info.plist` en el target Runner y la llave APNs configurada en
  la consola de Firebase (no vive en el código).
- La app solicitó permiso en tiempo de ejecución
  (`push_notification_service.dart:45` y
  `local_notificaciones_service.dart:113-118`).

## 4.3.3.9. Limitaciones y casos no cubiertos

- **Un solo token por usuario.** `users.fcmToken` guarda el último dispositivo
  que inició sesión; no hay soporte para varias tabletas o teléfonos. Al cerrar
  sesión se borra el token y ese dispositivo deja de recibir push.
- **Sin token no hay push.** El usuario debe abrir la app al menos una vez con
  la versión que registra el token. Una instalación nueva no recibe avisos hasta
  ese primer arranque.
- **Dependencia de Blaze.** La Cloud Function y FCM requieren el plan Blaze y el
  despliegue de `functions`. Sin la función, la bandeja de Firestore conserva su
  funcionamiento, pero no hay push.
- **Cuenta desactivada.** La función no verificó `activo` cuando el destino fue
  `uidDestino` (`functions/index.js:33-36`); solo lo hizo para los roles
  (`:41`). Una cuenta bloqueada con token vigente podría recibir el push.
- **Primer plano acotado.** La alerta local solo aparece para eventos ocurridos
  después de volver a primer plano (tolerancia de 5 s) y sin leer; no se
  muestran avisos antiguos al abrir la app.
- **Sin conexión.** La alerta local depende del listener de Firestore; sin red
  no hay banner, aunque el push de FCM sí puede llegar por la red del sistema.
- **Redacción del alta.** El aviso de reporte nuevo lo recibe el área
  administrativa, pero el mensaje dice «Se registró **tu** reporte…», texto
  pensado para el autor.
- **Tipo `administrativo` invisible.** Las bandejas filtran `reporte` y
  `sistema` (`notificacion_providers.dart:167-175`); un aviso manual
  `tipo: 'administrativo'` se guardaría pero no se mostraría.
- **Sin «marcar todo como leído» ni borrado.** La lectura es individual y los
  documentos son inmutables; la bandeja muestra por defecto el mes en curso y los
  anteriores con el selector.
- **Sin agrupación.** Cada evento genera una notificación independiente; no hay
  resumen por reporte.
- **iOS.** El simulador no recibe push, la app debe estar firmada y la llave
  APNs debe existir en Firebase. El IPA sin firma no puede registrar tokens.
- **Carrera en arranque en frío.** La navegación desde `getInitialMessage` usa
  800 ms de espera; si la sesión tarda más, el *router* puede redirigir antes de
  abrir el detalle.

## 4.3.3.10. Flujo en pasos para la figura

La **Figura 4** representó el recorrido completo con cuatro carriles (App
Flutter, Cloud Firestore, Cloud Function y FCM/APNs) y los pasos numerados del
evento a la marca de lectura.

![Figura 4. Flujo del sistema de notificaciones push](imagenes/figura4-notificaciones.png)

*Figura 4. Flujo del sistema de notificaciones push de REPCAMPUSOFT.*

| # | Paso | Evidencia |
| :-: | :--- | :--- |
| 1 | Ocurre un evento: alta de reporte, cambio de estado o falla de la app | `firebase_reporte_repository.dart:55-172` y `:243-469`; `firebase_fallas_app_repository.dart:30-80` |
| 2 | El cliente escribe el documento en `notifications/{notifId}` dentro de un lote o transacción | `firebase_reporte_repository.dart:135-151` y `:394-432`; `firebase_fallas_app_repository.dart:63-65` |
| 3 | Firestore dispara `onDocumentCreated('notifications/{notifId}')` | `functions/index.js:64-66` |
| 4 | La función resuelve destinatarios: `uidDestino` o los roles del buzón | `functions/index.js:30-49` |
| 5 | La función envía el push con `sendEachForMulticast` y limpia tokens inválidos | `functions/index.js:78-119` |
| 6 | FCM entrega a Android (canal `notificaciones_repcampusoft`) o a iOS (APNs) | `functions/index.js:92-101`; manifiesto y `Runner.entitlements` |
| 7 | Si la app está abierta, el listener de Firestore muestra la alerta local; si está en segundo plano o cerrada, la muestra el sistema | `local_notificaciones_service.dart:121-230`; `push_notification_service.dart:15-18` |
| 8 | El usuario toca la notificación y la app abre el detalle, la gestión o las fallas según su rol | `push_notification_service.dart:159-179`; `local_notificaciones_service.dart:232-254` |
| 9 | En la bandeja, el toque marca la notificación como leída y actualiza el badge | `firebase_notificacion_repository.dart:90-100`; `student_notifications_screen.dart:209-220`; `admin_notifications_screen.dart:226-247` |

**Sugerencia para la figura.** Un diagrama de secuencia con cuatro carriles:
**App (cliente)**, **Firestore**, **Cloud Function** y **Dispositivo (FCM)**.
Las flechas siguen los pasos 2 a 6; debajo, dos notas: «primer plano → alerta
local» y «segundo plano/cerrada → notificación del sistema». En el carril del
dispositivo se puede añadir el toque y la ruta (`detalle`, `gestión` o
`fallas`). El siguiente esquema Mermaid reproduce el flujo y sirve como base
editable:

```mermaid
sequenceDiagram
    participant App as App Flutter
    participant FS as Cloud Firestore
    participant CF as Cloud Function
    participant FCM as FCM / APNs
    participant User as Usuario

    App->>FS: 1. WriteBatch/Transaction crea notifications/{id}
    FS-->>CF: 2. onDocumentCreated(notifications/{id})
    CF->>FS: 3. Lee users (fcmToken, rol, activo)
    CF->>FCM: 4. sendEachForMulticast(titulo, mensaje, data)
    FCM-->>App: 5. Push (segundo plano/cerrada)
    FS-->>App: 5b. Listener en primer plano
    App-->>User: 6. Alerta local o notificación del sistema
    User->>App: 7. Toca la notificación
    App->>App: 8. Navega a detalle / gestión / fallas según el rol
    App->>FS: 9. Marca leída en users/{uid}/notificacionesLeidas
```

## Tabla [N]. Componentes del sistema de notificaciones

| Componente | Archivo | Función |
| :--- | :--- | :--- |
| Servicio de push | `push_notification_service.dart` | Permiso, token, renovación, navegación al tocar |
| Servicio local | `local_notificaciones_service.dart` | Canal de Android, alerta en primer plano, permisos |
| Repositorio | `firebase_notificacion_repository.dart` | Bandeja por mes, cruce con leídas, contadores |
| Proveedores | `notificacion_providers.dart` | Filtros por rol, mes y arranque de los servicios |
| Cloud Function | `functions/index.js` | `enviarPushNotificacion` sobre `notifications/{notifId}` |
| Pantallas | `student_notifications_screen.dart`, `admin_notifications_screen.dart` | Bandeja, badge, mes y marca de lectura |
| Reglas | `firestore.rules` | Lectura por destinatario o rol; escritura inmutable |
