# Manual de usuario — Rol administrativo

**Aplicación:** REPCAMPUSOFT  
**Rol documentado:** `administrativo` (etiqueta visible: «Administrativo»)  
**Fuente:** código del repositorio en `HEAD 210ba88`, reglas `firestore.rules` y `storage.rules`, y Cloud Function `functions/index.js`.  
**Fecha de capturas:** 4 de diciembre de 2026, emulador Android 14 (API 34).

> **Advertencia de alcance.** En el código, el rol `administrativo` **no** es el rol que gestiona reportes. Comparte la experiencia completa del estudiante y no tiene acceso al panel de gestión. La gestión de reportes corresponde al rol `mantenimiento`; el `superadministrador` solo consulta. Esta diferencia está implementada en `lib/core/routes/app_router.dart:231-240,259-269`, en `lib/features/auth/domain/rol_enum.dart:31-35` y documentada en `docs/acceso-por-rol.md:34-51`. El manual no inventa pantallas de gestión para este rol.

---

## 1. Descripción del rol

### 1.1. Para qué existe

El rol `administrativo` identifica a personal administrativo de las UTS dentro de la app. Según `docs/acceso-por-rol.md:34-45`, comparte la experiencia del estudiante: perfil, reportar daños, tus reportes, notificaciones, editar perfil, cambiar contraseña y reportar fallas de la app. La única diferencia con `persona` es el valor del rol en `users/{uid}` y la etiqueta que se muestra en la gestión de usuarios.

No es un rol de gestión. El panel `/inicio-admin`, la lista global «Daños Reportados», «Gestionar Reporte», los catálogos, la gestión de usuarios y la exportación CSV no están en su conjunto de rutas (`app_router.dart:231-240,259-269`).

### 1.2. Quién lo tiene

Las cuentas con `rol: "administrativo"` en `users/{uid}`. No se autorregistran: las crea un superadministrador desde «Gestión de usuarios → Crear usuario» (`RolEnum.rolesGestionables`, `rol_enum.dart:13-20`; `firebase_usuario_repository.dart:42-142`).

### 1.3. Cómo se asigna

1. El superadministrador entra a «Gestión de usuarios» y pulsa «Crear usuario».
2. Completa nombre, correo institucional, contraseña inicial, rol «Administrativo», cargo, dependencia/área y teléfono opcional.
3. La app crea la cuenta en Firebase Authentication con una instancia secundaria, envía el correo de verificación y escribe `users/{uid}` con `rol: "administrativo"` y `activo: true`.
4. El rol queda inmutable: la regla `update` exige `request.resource.data.rol == resource.data.rol` (`firestore.rules:141-147`).

### 1.4. Área o alcance

**No consta en el repositorio** una asignación de área, edificio o zona para el rol. El campo `dependencia` existe en `users/{uid}` y se captura al crear la cuenta, pero no se usa para filtrar reportes ni para decidir permisos. Los reportes tampoco tienen un campo de área responsable.

El alcance efectivo es distinto en dos capas:

| Capa | Alcance |
|---|---|
| Interfaz de la app | Solo sus propios reportes, porque usa las pantallas del estudiante (`/mis-reportes` consulta `uid` del autor). |
| Reglas de Firestore | Puede leer todos los reportes y actualizarlos (`canManageReports()` incluye `isAdministrativo()`), aunque la interfaz no le ofrece esas pantallas. |
| Storage | Cualquier usuario autenticado puede leer cualquier imagen de reporte (`storage.rules:27`). |

Esta diferencia entre reglas e interfaz está reconocida en `docs/informe-F-DC-125-sprint2-modulos.md:8-14`.

---

## 2. Acceso a la aplicación

### 2.1. Requisitos previos

- La cuenta debe haber sido creada por un superadministrador.
- El correo debe estar verificado en Firebase Authentication.
- La cuenta debe tener `activo: true` en `users/{uid}`.

### 2.2. Pasos de ingreso

1. Abrir la app. Se muestra la pantalla de bienvenida con el logo UTS, el texto «Sistema de reporte de daños» y los botones «INICIAR SESIÓN» y «REGISTRARSE».

![Figura 1. Pantalla de bienvenida de REPCAMPUSOFT](capturas_manual_administrativo/admin_01_bienvenida.png)

2. Pulsar el botón «?» de la esquina superior derecha para consultar la información institucional. La pantalla se titula «¿Qué es Repcampusoft?».

![Figura 2. Pantalla informativa «¿Qué es Repcampusoft?»](capturas_manual_administrativo/admin_02_sobre.png)

3. Volver y pulsar «INICIAR SESIÓN». Se abre la pantalla «INICIAR SESIÓN» con el selector «Ingresa como».

![Figura 3. Pantalla de inicio de sesión](capturas_manual_administrativo/admin_03_login.png)

4. Seleccionar la pestaña «Administrativo», escribir el correo y la contraseña, y pulsar «Iniciar sesión».

![Figura 4. Inicio de sesión con la pestaña «Administrativo» seleccionada](capturas_manual_administrativo/admin_04_login_datos.png)

> El selector no cambia el rol. Solo valida que la cuenta corresponda al tipo de acceso elegido (`tipo_acceso.dart`; `session_provider.dart:297-326`). Un usuario `administrativo` que elija «Estudiante» recibe: «Esta cuenta está registrada como Administrativo. Cambia el tipo de acceso a "Administrativo".» y la sesión se cierra.

### 2.3. Si la cuenta está bloqueada

El superadministrador puede deshabilitar la cuenta con `activo: false`. El gate de sesión la envía a la pantalla «Cuenta deshabilitada». El mensaje exacto es:

> «Tu cuenta fue deshabilitada por el superadministrador.»  
> «Cuenta: {correo}»  
> «Si crees que se trata de un error, comunícate con la oficina de las UTS encargada de REPCAMPUSOFT.»

La única acción disponible es «Cerrar sesión».

![Figura 5. Pantalla «Cuenta deshabilitada»](capturas_manual_administrativo/admin_15_cuenta_bloqueada.png)

**Precisión del gate:** primero se valida el correo verificado, después el perfil y luego `activo` (`session_provider.dart:161-178`). Si la cuenta está bloqueada pero el correo no está verificado, se muestra primero «Verifica tu correo»; la pantalla de bloqueo aparece cuando el correo ya es confiable.

### 2.4. Recuperación de contraseña

Desde «INICIAR SESIÓN» existe el enlace «¿Olvidaste tu contraseña?», que abre «Recuperar contraseña» (`forgot_password_screen.dart`). Al enviar, el mensaje es «Te enviamos un enlace de recuperación a tu correo institucional.» o el error correspondiente.

> **Captura no incluida:** esta pantalla es pública y no forma parte de los procedimientos del rol autenticado. Su archivo y comportamiento constan en el mapa y en el código; no se tomó captura en esta sesión.

---

## 3. Mapa de navegación

### 3.1. Pantallas públicas o previas al inicio de sesión

| Nombre exacto que ve el usuario | Archivo `.dart` |
|---|---|
| Bienvenida: «Sistema de reporte de daños» | `lib/features/auth/presentation/welcome_screen.dart` |
| «¿Qué es Repcampusoft?» | `lib/features/auth/presentation/about_screen.dart` |
| «INICIAR SESIÓN» | `lib/features/auth/presentation/login_screen.dart` |
| «Recuperar contraseña» | `lib/features/auth/presentation/forgot_password_screen.dart` |
| «REGISTRO» | `lib/features/auth/presentation/register_screen.dart` |
| «Verifica tu correo» | `lib/features/auth/presentation/verify_email_screen.dart` |
| «Completa tu registro» | `lib/features/auth/presentation/complete_profile_screen.dart` |
| «Cuenta deshabilitada» | `lib/features/auth/presentation/blocked_account_screen.dart` |

> «REGISTRO» y «Completa tu registro» son públicas, pero **no crean cuentas administrativas**: el autorregistro solo produce `persona` (`register_screen.dart:17-20`; `session_provider.dart:400-429`). Para el rol administrativo no se usan.

### 3.2. Pantallas a las que accede después del login

| Nombre exacto que ve el usuario | Archivo `.dart` | Función |
|---|---|---|
| Inicio del estudiante: nombre del usuario + «Información personal» | `lib/features/home/presentation/student_home_screen.dart` | Panel con Perfil, Reportar daños, Tus reportes y Notificaciones |
| «Perfil» | `lib/features/perfil/presentation/student_profile_screen.dart` | Datos de contacto y opciones de cuenta |
| «Editar Perfil» | `lib/features/perfil/presentation/edit_profile_screen.dart` | Editar nombre y teléfono |
| «Cambiar Contraseña» | `lib/features/auth/presentation/change_password_screen.dart` | Cambiar la contraseña con la actual |
| «Reportar daños» | `lib/features/reportes/presentation/report_damage_screen.dart` | Crear un reporte propio |
| «Tus Reportes» | `lib/features/reportes/presentation/my_reports_screen.dart` | Listado de reportes propios |
| Detalle del reporte (título «Tus Reportes») | `lib/features/reportes/presentation/report_detail_screen.dart` | Datos, evidencias e historial |
| «Notificaciones» | `lib/features/notificaciones/presentation/student_notifications_screen.dart` | Bandeja personal |
| «Reportar falla de la app» | `lib/features/fallas_app/presentation/reportar_falla_screen.dart` | Enviar una falla al superadministrador |

![Figura 6. Inicio del rol administrativo (experiencia del estudiante)](capturas_manual_administrativo/admin_05_inicio.png)

**Pantallas compartidas con el rol `persona`.** Todas las de esta tabla son las mismas del estudiante. La diferencia es el valor del rol y los permisos de Firestore, no la interfaz.

> El inicio no muestra la etiqueta «Administrativo»: muestra el nombre y «Información personal». La etiqueta del rol solo es visible para el superadministrador en «Gestión de usuarios», pantalla a la que este rol no accede.

### 3.3. Pantallas que NO tiene este rol

| Pantalla | Motivo |
|---|---|
| Inicio del Rol Admin (`/inicio-admin`) | No está en `rutasPersona` |
| «Daños Reportados» | No está en `rutasPersona` |
| «Mis reportes asignados» | Solo `mantenimiento` |
| «Gestionar Reporte» | Solo `mantenimiento` y `superadministrador` |
| «Notificaciones» del área (`/notificaciones-admin`) | Solo `mantenimiento` y `superadministrador` |
| «Catálogos de reportes» | Solo `mantenimiento` y `superadministrador` |
| «Gestión de usuarios» | Solo `superadministrador` |
| «Fallas de la app» | Solo `superadministrador` |
| «Descargar reportes» (CSV) | Solo `superadministrador` |

Evidencia: `app_router.dart:259-304`; `admin_home_screen.dart:143-184`.

---

## 4. Procedimientos paso a paso

### 4.1. Ver el listado y el detalle de los reportes

**Pantalla de partida:** inicio del estudiante.

1. Pulsar la tarjeta «Tus reportes».
2. La pantalla «Tus Reportes» muestra solo los reportes del usuario autenticado. En la parte superior aparecen los filtros de fecha y el contador, por ejemplo «3 de 3 reportes».
3. Cada tarjeta muestra el tipo de daño, la ubicación, la fecha y el estado: «Pendiente», «En revisión», «En proceso» o «Solucionado».
4. Pulsar una tarjeta para abrir el detalle.

![Figura 7. Listado «Tus Reportes» con reportes de prueba](capturas_manual_administrativo/admin_11_listado.png)

5. El detalle muestra «Tipo de espacio», «Edificio», «Piso», «Espacio», «Descripción», «Evidencia» y, si existe, «Evidencia de la solución».
6. Deslizar hacia abajo para ver «Historial de estados». Cada entrada muestra la fecha, la transición («Pendiente → En revisión», etc.), la observación y «Atendido por:».

![Figura 8. Detalle de un reporte con evidencia y evidencia de solución](capturas_manual_administrativo/admin_12_detalle.png)

![Figura 9. Historial de estados del reporte](capturas_manual_administrativo/admin_13_historial.png)

**Validaciones y mensajes**

- Solo se leen reportes cuyo `uid` coincide con el usuario. La regla lo exige (`firestore.rules:214-217`).
- Si la consulta falla: «No se pudieron cargar tus reportes» (`my_reports_screen.dart`).
- Si no hay reportes: «No tienes reportes aún» y «Cuando crees un reporte desde "Reportar daños", aparecerá aquí para que puedas hacerle seguimiento.»
- Si el rango de fechas no tiene datos: «No hay reportes en este rango de fechas».
- Si el detalle no carga: «No se pudo cargar el detalle».
- Si el ID no existe: «El reporte no existe» y «Es posible que haya sido eliminado o el ID sea incorrecto.» con el botón «Volver a mis reportes».

**Mensaje de éxito:** no hay un mensaje explícito; la pantalla muestra la lista o el detalle cargado.

### 4.2. Filtrar o buscar reportes

**Pantalla de partida:** «Tus Reportes».

1. Pulsar uno de los filtros de fecha: «Todo el tiempo», «Hoy», «Últimos 7 días» o «Este mes».
2. La lista se recalcula en el cliente y el contador cambia (por ejemplo, «1 de 3 reportes»).
3. No existe buscador de texto en esta pantalla. El buscador por ubicación y los filtros por estado y edificio pertenecen a «Daños Reportados», pantalla que este rol no tiene. Los filtros de fecha pueden verse en la Figura 7.

**Validaciones:** no hay validación de formulario; el filtro es una selección. Si no hay coincidencias, aparece «No hay reportes en este rango de fechas» con el botón «Ver todo el tiempo».

**Mensaje de éxito:** el contador y la lista actualizada. **Error posible:** el de carga de la lista, ya citado.

### 4.3. Gestionar un reporte: cambiar estado, observaciones, evidencias o asignación

**Este rol no puede realizar esta tarea desde la aplicación.** No existe una pantalla de gestión en su mapa de navegación y no se tomó captura porque no hay interfaz que capturar.

Evidencia concreta:

- `RolEnum.puedeGestionarReportes` devuelve `true` solo para `mantenimiento` (`rol_enum.dart:31-35`).
- `rutasPersona` —el conjunto que usa el rol administrativo— no contiene `/danos-reportados`, `/gestion-reporte` ni `/inicio-admin` (`app_router.dart:259-269`).
- El panel `AdminHomeScreen` solo se abre en `/inicio-admin`, ruta que el gate no le concede al administrativo (`app_router.dart:231-240`).
- La pantalla «Gestionar Reporte» implementa «Tomar reporte», «Cambiar estado», «Observación», «Adjuntar imagen» y «Guardar cambios» (`manage_report_screen.dart`), pero pertenece a los roles con acceso a esa ruta.

**Contradicción verificable:** `firestore.rules:279-289` permite que un `administrativo` actualice cualquier reporte, pero la interfaz no le ofrece la pantalla. Esta discrepancia está documentada en `docs/informe-F-DC-125-sprint2-modulos.md:8-14`. El manual no debe instruir una acción que la app no muestra.

**Qué sí puede hacer:** crear sus propios reportes, consultarlos y seguir su estado; esas acciones se describen en 4.5.1.

### 4.4. Recibir y abrir notificaciones

**Pantalla de partida:** inicio del estudiante.

1. Pulsar la tarjeta «Notificaciones» del inicio. Dentro de la bandeja, la campana de la esquina superior derecha muestra el número de no leídas.
2. La pantalla «Notificaciones» muestra el mes seleccionado. Por defecto, «Diciembre 2026 (mes actual)»; el selector permite consultar meses anteriores.
3. Cada tarjeta muestra el título, el mensaje, la fecha y el icono del tipo. El badge de la campana indica las no leídas.
4. Pulsar una tarjeta. La app marca la notificación como leída en `users/{uid}/notificacionesLeidas` y abre el detalle del reporte asociado.

![Figura 10. Bandeja de notificaciones del rol administrativo](capturas_manual_administrativo/admin_14_notificaciones.png)

**Validaciones y mensajes**

- Solo se muestran notificaciones con `uidDestino == uid` (`firebase_notificacion_repository.dart:20-28`).
- Sin datos: «No tienes notificaciones» o «No tienes notificaciones en {mes}».
- Error de carga: «No se pudieron cargar las notificaciones».
- El toque marca leída y navega; si el reporte no existe, el detalle muestra «El reporte no existe».

**Mensaje de éxito:** no hay snackbar; el cambio se refleja en el badge y en la tarjeta.

### 4.5. Otras funciones del rol

#### 4.5.1. Crear un reporte de daño

**Pantalla de partida:** inicio del estudiante.

1. Pulsar «Reportar daños».
2. En «¿Dónde ocurrió?», elegir el tipo de espacio. Según el sitio, aparecen «Edificio», «Piso», «Salón», «Referencia (opcional)», baño (hombre/mujer), escaleras (tramo), ascensor, zona exterior o parqueadero.
3. Elegir el «Tipo de daño» del catálogo filtrado.
4. Escribir la «Descripción». Solo se permiten letras, espacios y puntuación básica; no se admiten números.
5. Adjuntar la foto obligatoria con «Tocar para tomar una foto o elegir de la galería». Se comprime antes de subir.
6. Pulsar «ENVIAR REPORTE».

![Figura 11. Formulario «Reportar daños» con un tipo de espacio seleccionado](capturas_manual_administrativo/admin_10_reportar.png)

**Validaciones y mensajes**

- Si faltan ubicación o tipo de daño: «Completa la ubicación y el tipo de daño.»
- Si no hay foto: «La foto del daño es obligatoria.»
- Si no hay conexión: «Sin conexión: necesitas internet para enviar el reporte con su foto.»
- Si la imagen no se puede procesar: «No se pudo procesar la imagen.»
- Si el repositorio falla: se muestra el mensaje devuelto por el servicio.
- Si el envío es exitoso: «Reporte enviado. Ya aparece en Tus reportes.» y la app navega a «Tus Reportes».

#### 4.5.2. Consultar el perfil

1. Desde el inicio, pulsar «Perfil».
2. La pantalla «Perfil» muestra el nombre, «Información de contacto» (correo y teléfono) y «Configuración de la cuenta» con «Editar información», «Cambiar contraseña» y «Reportar falla de la app», además del botón «Cerrar sesión».

![Figura 12. Pantalla «Perfil» del rol administrativo](capturas_manual_administrativo/admin_06_perfil.png)

#### 4.5.3. Editar el perfil

1. En «Perfil», pulsar «Editar información».
2. Modificar «Nombre» y/o «Teléfono». El teléfono es opcional; si se escribe, debe tener exactamente 10 dígitos.
3. Pulsar «GUARDAR».

![Figura 13. Pantalla «Editar Perfil»](capturas_manual_administrativo/admin_07_editar_perfil.png)

**Validaciones:** nombre obligatorio y sin números; teléfono de 10 dígitos («Ingresa exactamente 10 números»).  
**Éxito:** «Perfil actualizado correctamente».  
**Error:** el mensaje devuelto por Firebase o «Error inesperado: …».

#### 4.5.4. Cambiar la contraseña

1. En «Perfil», pulsar «Cambiar contraseña».
2. Escribir «Contraseña actual», «Nueva contraseña» y «Confirmar nueva contraseña».
3. Pulsar «CAMBIAR CONTRASEÑA».

![Figura 14. Pantalla «Cambiar Contraseña»](capturas_manual_administrativo/admin_08_cambiar_contrasena.png)

**Validaciones:** los tres campos son obligatorios; la nueva contraseña debe tener mínimo 6 caracteres; la confirmación debe coincidir.  
**Éxito:** «Contraseña cambiada correctamente»; la app cierra la sesión y vuelve al login.  
**Error:** «La contraseña actual es incorrecta» o el mensaje de Firebase.

#### 4.5.5. Reportar una falla de la app

1. En «Perfil», pulsar «Reportar falla de la app».
2. Escribir «¿Qué falla viste en la app?».
3. Opcionalmente, indicar «¿En qué pantalla pasó?».
4. Pulsar «ENVIAR REPORTE».

![Figura 15. Pantalla «Reportar falla de la app»](capturas_manual_administrativo/admin_09_reportar_falla.png)

**Validaciones:** el mensaje es obligatorio («Describe la falla»).  
**Datos automáticos:** versión de la app, sistema operativo y modelo del dispositivo.  
**Éxito:** «Reporte enviado. Gracias por tu ayuda.»  
**Error:** «No se pudo enviar el reporte. Inténtalo de nuevo.»

#### 4.5.6. Cerrar sesión

Pulsar «Cerrar Sesión» en el inicio o «Cerrar sesión» en el perfil. La app limpia la caché de evidencias, cierra la sesión de Firebase y borra el token FCM del usuario (`session_provider.dart:518-530`; `push_notification_service.dart:55-65`).

---

## 5. Estados de un reporte

El rol administrativo **no puede cambiar el estado de ningún reporte desde la aplicación**. No tiene la pantalla «Gestionar Reporte» ni el botón «Guardar cambios».

| Estado actual | Estado destino permitido | Quién puede hacerlo |
|---|---|---|
| Pendiente | En revisión | `administrativo` (solo reglas, sin UI) o `mantenimiento` asignado |
| En revisión | En proceso | `administrativo` (solo reglas, sin UI) o `mantenimiento` asignado |
| En proceso | Solucionado | `administrativo` (solo reglas, sin UI) o `mantenimiento` asignado, con foto obligatoria |
| Solucionado | — | Nadie; es el estado final |

Evidencia: `reporte_repository.dart:10-14`; `firestore.rules:82-86,279-314`; `manage_report_screen.dart:226-227,338-356`.

**Lo que el rol sí puede hacer:** crear un reporte en estado «Pendiente», consultar su estado y su historial, y recibir notificaciones cuando el área de mantenimiento cambie el estado. No puede retroceder estados, reabrir un reporte ni saltarse una transición.

---

## 6. Permisos y restricciones

### 6.1. Tabla acción vs. permiso

| Acción | ¿Permitido? | Sustento |
|---|:---:|---|
| Crear un reporte propio | Sí | `isReportante()` incluye `administrativo` (`firestore.rules:68-70,219`) |
| Leer sus propios reportes | Sí | `resource.data.uid == request.auth.uid` (`firestore.rules:214-217`) |
| Leer todos los reportes | Sí en reglas / No en la interfaz | `canManageReports()` (`firestore.rules:73-75`); rutas |
| Leer el historial de sus reportes | Sí | `firestore.rules:318-322` |
| Leer las fotos de sus reportes | Sí | `firestore.rules:342-346`; `storage.rules:27` |
| Crear un reporte con foto | Sí, en un solo batch | `firestore.rules:269-275` |
| Cambiar el estado de un reporte | Sí en reglas / No en la interfaz | `firestore.rules:279-289`; no hay ruta |
| Tomar o asignar un reporte | No | Solo `mantenimiento` (`firestore.rules:293-300`) |
| Adjuntar evidencia de solución | Sí en reglas / No en la interfaz | `firestore.rules:371-387` |
| Crear o editar catálogos | No | `canManageCatalogos()` = mantenimiento o superadministrador (`firestore.rules:78-80`) |
| Crear usuarios | No | Solo superadministrador (`firestore.rules:129-133`) |
| Deshabilitar o reactivar cuentas | No | Solo superadministrador (`firestore.rules:152-164`) |
| Leer fallas de la app | No | Solo superadministrador (`firestore.rules:455-457`) |
| Reportar una falla de la app | Sí | `firestore.rules:459-478` |
| Leer el buzón del área | Sí en reglas / No en la interfaz | `firestore.rules:394-400`; no hay ruta |
| Exportar CSV | No | Ruta solo de superadministrador |
| Editar su nombre y teléfono | Sí | `firestore.rules:141-147` |
| Cambiar su rol, correo o estado | No | `firestore.rules:143-145` |
| Eliminar su cuenta o un reporte | No | `allow delete: if false` (`firestore.rules:166,316`) |

### 6.2. Fragmentos de `firestore.rules`

**Definición de roles y acciones permitidas**
```js
function isAdministrativo()   { return isRol('administrativo'); }
function isReportante()       { return isPersona() || isAdministrativo(); }
function canManageReports()   { return isAdministrativo() || isMantenimiento(); }
function canManageCatalogos() { return isMantenimiento() || isSuperadministrador(); }
```
(`firestore.rules:62,68-80`)

**Lectura de reportes**
```js
allow read: if (isReportante() && resource.data.uid == request.auth.uid)
           || canManageReports()
           || isSuperadministrador();
```
(`firestore.rules:214-217`)

**Creación de reportes**
```js
allow create: if isReportante()
  && request.resource.data.uid == request.auth.uid
  && request.resource.data.correoAutor == request.auth.token.email
  && request.resource.data.estado == 'Pendiente'
  && ... validaciones de ubicación y texto ...
  && request.resource.data.tieneFoto == true
  && existsAfter(/databases/$(database)/documents/reports/$(reportId)/media/foto);
```
(`firestore.rules:219-275`)

**Actualización por administrativo**
```js
allow update: if isAdministrativo()
  && isAllowedStateTransition(resource.data.estado, request.resource.data.estado)
  && request.resource.data.diff(resource.data).affectedKeys()
       .hasOnly(['estado','observacionAdmin','actualizadoEn','encargadoUid',
                 'encargadoNombre','tieneEvidenciaSolucion'])
  && (request.resource.data.estado != 'Solucionado'
      || (request.resource.data.encargadoUid == request.auth.uid
          && request.resource.data.tieneEvidenciaSolucion == true
          && existsAfter(.../media/solucion)));
```
(`firestore.rules:279-289`)

**Perfil propio**
```js
allow update: if isAuthenticated() && request.auth.uid == uid
  && request.resource.data.rol == resource.data.rol
  && request.resource.data.activo == resource.data.activo
  && request.resource.data.correo == resource.data.correo
  && affectedKeys().hasOnly(['nombre','telefono','cargo','dependencia',
                             'fcmToken','actualizadoEn']);
```
(`firestore.rules:141-147`)

**Notificaciones**
```js
allow read: if uidDestino == request.auth.uid
  || (canManageReports() && destinoRol == 'administrativo')
  || (isSuperadministrador() && destinoRol in ['administrativo','superadministrador']);
```
(`firestore.rules:394-400`)

**Fallas de la app**
```js
allow read: if isSuperadministrador();
allow create: if isActivo() && uid == auth.uid && correo == token.email
  && mensaje is string && mensaje.size() > 0;
```
(`firestore.rules:455-478`)

### 6.3. Fragmento de `storage.rules`

```js
match /reports/{uploaderUid}/{reportId}/{fileName} {
  allow read: if isAuth();
  allow create, update: if isAuth()
    && request.auth.uid == uploaderUid
    && fileName in ['foto.jpg', 'solucion.jpg']
    && esImagenValida();
  allow delete: if isAuth() && request.auth.uid == uploaderUid;
}
```
(`storage.rules:25-36`)

**Observación de seguridad:** la lectura de imágenes está permitida a cualquier usuario autenticado; no se limita al autor ni al personal autorizado. La integridad de los metadatos sí se valida en Firestore.

---

## 7. Notificaciones

### 7.1. Notificaciones dentro de la app

El rol administrativo usa la bandeja del estudiante. Recibe únicamente notificaciones con `uidDestino` igual a su UID. Los eventos que las generan son los cambios de estado de **sus propios reportes**:

| Evento | Título | Mensaje |
|---|---|---|
| Paso a En revisión | «Tu reporte está en revisión» | «Mantenimiento está revisando tu reporte «{tipo}» en {ubicación}.» |
| Paso a En proceso | «Tu reporte está en proceso» | «Mantenimiento está reparando el daño «{tipo}» que reportaste en {ubicación}.» |
| Paso a Solucionado | «Tu reporte fue solucionado» | «El daño «{tipo}» que reportaste en {ubicación} fue solucionado. Abre el reporte para ver la evidencia.» |

Si el encargado escribió una observación, el mensaje la agrega al final («Observación: …», hasta 140 caracteres). El push del celular muestra exactamente el mismo texto.

Evidencia: `lib/features/notificaciones/domain/textos_notificacion.dart` (app) y `functions/textos.js` (push).

**No recibe** en su bandeja las notificaciones de «reporte nuevo» del área: esas se crean con `destinoRol: 'administrativo'` y la bandeja del estudiante solo consulta `uidDestino`. La app no le ofrece la pantalla `/notificaciones-admin`.

### 7.2. Push (FCM)

La Cloud Function `enviarPushNotificacion` (`functions/index.js:64-125`) envía el push a los tokens de `users/{uid}`, y para `destinoRol: 'administrativo'` incluye los roles `administrativo`, `mantenimiento` y `superadministrador` (`functions/index.js:19-27`). Por tanto, una cuenta administrativa **puede** recibir el push de un reporte nuevo en el dispositivo.

Sin embargo, en el código hay dos limitaciones:

1. No tiene bandeja del área para leer ese aviso (`rutasPersona` no incluye `/notificaciones-admin`).
2. Al tocar el push de un reporte, `push_notification_service.dart:172-178` decide la ruta: como el administrativo no gestiona y no es superadministrador, abre `/detalle-reporte/{id}`. Ese reporte no es suyo y las reglas solo autorizan la lectura de reportes propios (`firestore.rules:214-217`), por lo que la lectura no está permitida.

La captura del push no se incluyó; véase la sección 8.

---

## 8. Capturas de pantalla

Todas las capturas se tomaron con una cuenta de prueba (`rol: administrativo`), nombre «Administrativo de Prueba», correo `admin.manual@example.com` y reportes con imágenes sintéticas. No se usaron nombres, correos, teléfonos ni fotos de personas reales. Los datos de prueba se eliminaron al terminar.

| Figura | Archivo | Pantalla que muestra | Paso del manual |
|---:|---|---|---|
| 1 | `admin_01_bienvenida.png` | Bienvenida | 2.2, paso 1 |
| 2 | `admin_02_sobre.png` | «¿Qué es Repcampusoft?» | 2.2, paso 2 |
| 3 | `admin_03_login.png` | «INICIAR SESIÓN» | 2.2, paso 3 |
| 4 | `admin_04_login_datos.png` | Login con «Administrativo» y credenciales de prueba | 2.2, paso 4 |
| 5 | `admin_15_cuenta_bloqueada.png` | «Cuenta deshabilitada» | 2.3 |
| 6 | `admin_05_inicio.png` | Inicio del estudiante con el nombre de prueba | 3.2 |
| 7 | `admin_11_listado.png` | «Tus Reportes» con filtros y tres reportes | 4.1, pasos 1-3; 4.2 |
| 8 | `admin_12_detalle.png` | Detalle con evidencia y evidencia de solución | 4.1, pasos 4-5 |
| 9 | `admin_13_historial.png` | «Historial de estados» | 4.1, paso 6 |
| 10 | `admin_14_notificaciones.png` | «Notificaciones» con avisos de cambio de estado | 4.4 |
| 11 | `admin_10_reportar.png` | «Reportar daños» | 4.5.1 |
| 12 | `admin_06_perfil.png` | «Perfil» | 4.5.2 |
| 13 | `admin_07_editar_perfil.png` | «Editar Perfil» | 4.5.3 |
| 14 | `admin_08_cambiar_contrasena.png` | «Cambiar Contraseña» | 4.5.4 |
| 15 | `admin_09_reportar_falla.png` | «Reportar falla de la app» | 4.5.5 |

### Capturas no realizadas

| Pantalla o elemento | Motivo |
|---|---|
| Notificación push del sistema | Depende del token FCM de un dispositivo y de un envío por FCM; no es una pantalla de la app. Además, para este rol el push de reporte nuevo abriría una ruta que no puede leer. Debe tomarse en el teléfono. |
| «Daños Reportados», «Gestionar Reporte», «Mis reportes asignados», «Notificaciones» del área, «Catálogos», «Gestión de usuarios», «Fallas de la app» y «Descargar reportes» | No son accesibles para el rol administrativo; no existen en su mapa de navegación. |
| «Recuperar contraseña», «REGISTRO», «Verifica tu correo» y «Completa tu registro» | Son pantallas públicas del flujo de autenticación; no forman parte de los procedimientos del rol autenticado. Su archivo y comportamiento constan en el mapa. |

---

## 9. Errores comunes y su solución

Solo se incluyen mensajes y comportamientos verificables en el código.

| Mensaje o situación | Causa | Solución en la app |
|---|---|---|
| «Correo o contraseña incorrectos.» | Credenciales inválidas | Verificar correo y contraseña; usar «¿Olvidaste tu contraseña?» |
| «Esta cuenta está registrada como Estudiante. Cambia el tipo de acceso a "Estudiante".» | Se eligió «Administrativo» con una cuenta `persona` | Volver y elegir «Estudiante» |
| «Esta cuenta está registrada como Administrativo. Cambia el tipo de acceso a "Administrativo".» | Se eligió «Estudiante» con una cuenta administrativa | Volver y elegir «Administrativo» |
| «No encontramos una cuenta administrativa con este correo. Selecciona "Estudiante" o usa una cuenta creada por el superadministrador.» | La cuenta no tiene perfil y se intentó entrar como administrativo | Usar una cuenta creada por el superadministrador |
| «Tu cuenta fue deshabilitada por el superadministrador.» | `activo: false` | Contactar a la oficina de las UTS; solo queda «Cerrar sesión» |
| «El correo aún no está verificado…» | El enlace de verificación no se ha confirmado | Revisar el correo y pulsar «Ya verifiqué mi correo» |
| «Demasiados intentos fallidos. Espera unos minutos y vuelve a intentarlo.» | Firebase bloqueó temporalmente los intentos | Esperar y reintentar |
| «Sin conexión a internet. Verifica tu red e inténtalo de nuevo.» | Fallo de red en autenticación | Revisar la conexión |
| «No se pudieron cargar tus reportes» | Error de lectura en Firestore | Reintentar; verificar la sesión |
| «No tienes reportes aún» | El usuario no ha creado reportes | Usar «Reportar daños» |
| «No hay reportes en este rango de fechas» | El filtro de fecha no tiene coincidencias | Pulsar «Ver todo el tiempo» |
| «No se pudo cargar el detalle» | Error al leer el reporte o su media | Volver e reintentar |
| «El reporte no existe» | ID incorrecto o documento eliminado | Volver a «Tus Reportes» |
| «Completa la ubicación y el tipo de daño.» | Faltan el sitio o el tipo de daño | Completar ambos campos |
| «La foto del daño es obligatoria.» | Se intentó enviar sin foto | Adjuntar una foto desde cámara o galería |
| «Sin conexión: necesitas internet para enviar el reporte con su foto.» | Sin conectividad al enviar | Conectarse y reintentar |
| «No se pudo procesar la imagen.» | Fallo al comprimir o leer la imagen | Elegir otra imagen |
| «No se permiten números» | La descripción o la referencia contienen dígitos | Escribir solo letras y puntuación |
| «Ingresa exactamente 10 números» | Teléfono con longitud distinta de 10 | Corregir el teléfono o dejarlo vacío |
| «Mínimo 6 caracteres» | Nueva contraseña demasiado corta | Usar al menos 6 caracteres |
| «Las contraseñas no coinciden» | Confirmación distinta | Repetir la misma contraseña |
| «La contraseña actual es incorrecta.» | Reautenticación fallida | Verificar la contraseña actual |
| «Describe la falla» | Mensaje vacío en «Reportar falla de la app» | Escribir el mensaje |
| «No se pudo enviar el reporte. Inténtalo de nuevo.» | Fallo al guardar la falla | Reintentar |
| «No tienes permiso para realizar esta acción.» | Una regla de Firestore denegó la operación | Usar solo las pantallas y acciones del rol |
| «No se pudo iniciar sesión con Google. Inténtalo de nuevo.» | Fallo o cancelación del flujo de Google | Reintentar o usar correo y contraseña |

---

### Nota final de verificabilidad

Este manual se limita a lo que el repositorio permite comprobar. El rol administrativo no tiene pantallas de gestión; por eso no se documentaron «cambiar estado», «agregar comentarios», «adjuntar evidencias de solución» ni «asignar a alguien» como procedimientos de este rol. Esas acciones existen en el código para `mantenimiento` y, en el caso de las reglas, para `administrativo`, pero no hay interfaz que las exponga al rol administrativo.
