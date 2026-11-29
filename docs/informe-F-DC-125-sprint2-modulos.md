# 4.3.2 Desarrollo de los módulos de la aplicación — Sprint 2 (F-DC-125)

> **Fuente.** La sección se redactó a partir del código del repositorio
> (`lib/`, `firestore.rules`, `storage.rules`). Las rutas y los números de línea
> corresponden al commit `3ccd87c` (28 de noviembre de 2026). Los textos entre
> comillas son literales del código, con su ortografía original.
>
> **Nota sobre el «Rol Admin».** En el código, el panel de gestión de reportes
> corresponde a los roles **mantenimiento** (toma el reporte y cambia su estado)
> y **superadministrador** (consulta, estadísticas y administración general). El
> rol **administrativo** comparte la experiencia del estudiante: crea y consulta
> sus propios reportes, y el enrutador no le habilita el panel. Las reglas de
> Firestore sí le permiten actualizar reportes, pero la interfaz no le ofrece la
> pantalla. Si el informe usa «Rol Admin» como sinónimo de «administrativo», hay
> una discrepancia entre el documento y la implementación que conviene resolver
> antes de la sustentación.

## 4.3.2.1. Registro e inicio de sesión

**Pantallas y archivos**

| Pantalla | Archivo | Clase |
| :--- | :--- | :--- |
| Bienvenida | `lib/features/auth/presentation/welcome_screen.dart` | `WelcomeScreen` |
| Iniciar sesión | `lib/features/auth/presentation/login_screen.dart:18` | `LoginScreen` |
| Registro | `lib/features/auth/presentation/register_screen.dart:21` | `RegisterScreen` |
| Verificar correo | `lib/features/auth/presentation/verify_email_screen.dart:16` | `VerifyEmailScreen` |
| Completar perfil | `lib/features/auth/presentation/complete_profile_screen.dart:22` | `CompleteProfileScreen` |
| Recuperar contraseña | `lib/features/auth/presentation/forgot_password_screen.dart` | `ForgotPasswordScreen` |
| Cuenta bloqueada | `lib/features/auth/presentation/blocked_account_screen.dart` | `BlockedAccountScreen` |

**Rol y condición.** El módulo es público en sus primeras pantallas y queda
condicionado por el *gate* de sesión (`lib/core/routes/app_router.dart:208-256`).
El estado se resolvió en `SesionController` (`lib/core/routes/session_provider.dart:144-184`) en
cinco pasos: sin sesión, correo pendiente, perfil pendiente, rol aplicado y
cuenta bloqueada. El rol real se leyó de `users/{uid}`; la elección
«Estudiante/Administrativo» del login solo validó que la cuenta correspondiera
al acceso pedido (`lib/features/auth/domain/tipo_acceso.dart:10-28`,
`session_provider.dart:297-326`).

**Datos de entrada y persistencia.** El formulario de registro recibió nombre,
correo, contraseña y confirmación. La cuenta se creó en Firebase Authentication
(`firebase_auth_repository.dart:41-49`) y el perfil se escribió en
`users/{uid}` **solo después** de verificar el correo
(`session_provider.dart:364-434`). Los campos persistidos fueron `nombre`,
`correo`, `rol`, `activo`, `creadoEn` y `actualizadoEn`, con `cargo` y
`dependencia` opcionales (`firebase_auth_repository.dart:201-212`). El rol de
autorregistro fue siempre `persona`; el superadministrador sembrado pudo crear
su propio perfil mediante la lista `super_admins_permitidos`
(`firebase_auth_repository.dart:171-199`).

**Validaciones y reglas**

| Validación | Ubicación |
| :--- | :--- |
| Correo obligatorio y con formato | `lib/core/utils/validators.dart:4-8` |
| Nombre obligatorio y sin números | `validators.dart:18-23`; `register_screen.dart:145` |
| Contraseña de mínimo 6 caracteres | `validators.dart:51-56` |
| Confirmación igual a la contraseña | `validators.dart:62-66` |
| Correo verificado antes de crear el perfil | `session_provider.dart:161-164`, `371-376` |
| Perfil inexistente → completar registro | `session_provider.dart:165-174` |
| Cuenta inactiva → pantalla de bloqueo | `session_provider.dart:175-178` |
| Rol del perfil coherente con el tipo de acceso | `session_provider.dart:297-326` |
| `users` solo se crea con el propio UID y correo verificado | `firestore.rules:117-133` |
| El dueño no puede cambiar su rol ni su estado | `firestore.rules:141-147` |

**Mensajes exactos**

- «Cuenta creada. Revisa tu correo institucional y confirma el enlace de verificación.» (`register_screen.dart:68-74`).
- «Correo de verificación reenviado. Revisa tu bandeja de entrada.» (`verify_email_screen.dart:34-41`).
- «Correo verificado. Tu rol asignado es: {rol}.» (`verify_email_screen.dart:59-65`).
- «El correo aún no está verificado. Si ya confirmaste el enlace, espera unos segundos y vuelve a intentar.» (`session_provider.dart:372-376`).
- «Tu cuenta fue deshabilitada por el superadministrador.» (`session_provider.dart:388-390`).
- «Perfil creado. Tu rol asignado es: {rol}.» (`complete_profile_screen.dart:66-75`).
- «No encontramos una cuenta administrativa con este correo. Selecciona "Estudiante" o usa una cuenta creada por el superadministrador.» (`session_provider.dart:314-316`).
- «Esta cuenta está registrada como {rol}. Cambia el tipo de acceso a "{acceso}".» (`session_provider.dart:324-325`).
- Errores de Firebase: «Correo o contraseña incorrectos.», «Este correo ya está registrado. Prueba iniciando sesión.», «Demasiados intentos fallidos. Espera unos minutos y vuelve a intentarlo.», «La contraseña debe tener al menos 6 caracteres.», «Sin conexión a internet. Verifica tu red e inténtalo de nuevo.» (`lib/features/auth/data/firebase_auth_messages.dart:11-56`).

**Servicios y repositorios.** `AuthRepository` (interfaz,
`lib/features/auth/domain/auth_repository.dart`) y su implementación
`FirebaseAuthRepository` (`lib/features/auth/data/firebase_auth_repository.dart`)
sobre Firebase Authentication y Firestore. El estado se expuso con
`sesionProvider` (`session_provider.dart:591-593`) y los proveedores de
autenticación (`lib/features/auth/data/providers/auth_providers.dart`).

**Captura sugerida.** La pantalla de inicio de sesión con el teclado abierto y
un error de validación visible («Correo no válido»), o la pantalla «Verifica tu
correo» con la cuenta y el botón «Ya verifiqué mi correo». Para el registro, el
formulario con los cuatro campos y el botón «REGISTRARSE».

## 4.3.2.2. Creación de reportes

**Pantallas y archivos**

| Pantalla | Archivo | Clase |
| :--- | :--- | :--- |
| Reportar daños | `lib/features/reportes/presentation/report_damage_screen.dart:41` | `ReportDamageScreen` |
| Confirmación (aviso) | Misma pantalla, `_irAMisReportes` | — |

**Rol y condición.** La pantalla se habilitó para los roles **persona** y
**administrativo** (`firestore.rules:219`, `isReportante`). Cuando la sesión
correspondía a mantenimiento o superadministrador, la misma ruta mostró el panel
de catálogos (`report_damage_screen.dart:446-449`), porque esos roles
administran los catálogos y no crean reportes.

**Datos de entrada y persistencia.** El formulario recibió el sitio, el tipo de
daño, la descripción y la foto. En Firestore se escribió un documento en
`reports` con `uid`, `correoAutor`, `tipoDano`, `tipoUbicacion`,
`tipoUbicacionNombre`, `edificio`, `piso`, `espacio`, `referencia`,
`ubicacionTexto`, `descripcion`, `estado: 'Pendiente'`, `tieneFoto` y
`creadoEn` (`firebase_reporte_repository.dart:90-110`). En el mismo lote
atómico se crearon:

- `reports/{id}/historial/{id}_inicial` con `estadoAnterior`, `estadoNuevo`,
  `creadoEn` (`firebase_reporte_repository.dart:112-117`).
- `notifications/{id}_creado` con `tipo`, `titulo`, `mensaje`, `reportId`,
  `evento`, `estadoNuevo`, `uidDestino`, `destinoRol`, `autorUid`, `creadoEn`
  (`firebase_reporte_repository.dart:119-133`).
- `reports/{id}/media/foto` con `storagePath`, `downloadUrl`, `tamanoBytes`,
  `mimeType`, `creadoEn` (`firebase_reporte_repository.dart:142-148`).

La foto se subió antes del lote a `reports/{uid}/{reportId}/foto.jpg`
(`firebase_almacenamiento_imagen.dart:31-56`). El lote se confirmó con
`WriteBatch` (`firebase_reporte_repository.dart:135-151`); si fallaba, se
eliminaba la foto huérfana.

**Validaciones y reglas**

| Validación | Ubicación |
| :--- | :--- |
| Sitio y tipo de daño obligatorios | `report_damage_screen.dart:358-362` |
| Foto obligatoria antes de enviar | `report_damage_screen.dart:364-371` |
| Conexión activa para enviar | `report_damage_screen.dart:373-384` |
| Descripción obligatoria y sin números | `report_damage_screen.dart:682-683`; `validators.dart:38-49` |
| Tamaño máximo de la foto (704.640 bytes) | `firebase_reporte_repository.dart:72-75` |
| Estado inicial `Pendiente` | `firebase_reporte_repository.dart:107`; `firestore.rules:222` |
| Autoría con el propio `uid` y correo | `firestore.rules:220-221` |
| Campos no vacíos (`espacio`, `ubicacionTexto`, `tipoDano`, `descripcion`) | `firestore.rules:232-235` |
| Foto presente en el mismo lote (`existsAfter`) | `firestore.rules:274-275` |
| Imagen menor de 2 MB y tipo JPEG/PNG | `firestore.rules:364-366`; `storage.rules:19-35` |

**Mensajes exactos**

- «Completa la ubicación y el tipo de daño.» (`report_damage_screen.dart:360`).
- «La foto del daño es obligatoria.» (`report_damage_screen.dart:369`).
- «Sin conexión: necesitas internet para enviar el reporte con su foto.» (`report_damage_screen.dart:380-382`).
- «Reporte enviado. Ya aparece en Tus reportes.» (`report_damage_screen.dart:432`).
- «No se pudo procesar la imagen.» (`report_damage_screen.dart:331`).
- «Procesando imagen...» (`report_damage_screen.dart:721`).
- Repositorio: «Debes iniciar sesion para reportar (RF-11).» (`firebase_reporte_repository.dart:60`), «La foto es demasiado grande» (`:74`), «No se pudo subir la foto: …» (`:86`), «No se pudo guardar el reporte.» (`:168`).

**Servicios y repositorios.** `ReporteRepository` (interfaz,
`lib/features/reportes/domain/reporte_repository.dart:23`) y
`FirebaseReporteRepository` (`lib/features/reportes/data/firebase_reporte_repository.dart`).
La foto se resolvió con `ServicioAlmacenamientoImagen` y
`FirebaseAlmacenamientoImagen`; el selector y la compresión se expusieron en
`lib/features/reportes/data/providers/foto_reporte_provider.dart`. Los
proveedores de reportes se declararon en
`lib/features/reportes/data/providers/reporte_providers.dart:19-78` y se
inyectaron en `main.dart` con `reportesOverrides`.

**Captura sugerida.** El formulario completo con un sitio seleccionado, el tipo
de daño, la descripción y la miniatura de la foto con el texto «Foto lista para
enviar». Como alternativa, el aviso «Reporte enviado. Ya aparece en Tus
reportes.» sobre la lista.

## 4.3.2.3. Registro de daños y ubicación

**Pantallas y archivos.** El bloque de ubicación forma parte de
`ReportDamageScreen` (`report_damage_screen.dart:516-674`) y se apoyó en el
catálogo de sitios, edificios, daños y zonas
(`lib/features/catalogos/data/providers/catalogo_providers.dart`). La
adaptación de campos se resolvió con los getters `_requiereEdificio`,
`_requierePiso`, `_muestraReferencia` y `_referenciaObligatoria`
(`report_damage_screen.dart:72-85`), y con `_muestraEspacioTexto` y
`_espacioSoloTexto` (`:181-205`).

**Rol y condición.** Los mismos de la creación de reportes: persona y
administrativo. Los catálogos son configurables por mantenimiento y
superadministrador (`CatalogosScreen`, abierta desde la misma ruta para esos
roles).

**Datos de entrada y persistencia.** El usuario eligió el sitio («¿Dónde
ocurrió?»), y según el tipo aparecieron edificio, piso, tramo de escaleras,
ascensor y piso/cabina, baño (hombres/mujeres), zona exterior, referencia y el
texto del espacio. Al guardar se construyó `ubicacionTexto` con el formato
`Edificio A · Piso 2 · Salón 203` (`reporte.dart:11-41`). Los campos persistidos
fueron `tipoUbicacion` (slug), `tipoUbicacionNombre`, `edificio`, `piso`,
`espacio`, `referencia` y `ubicacionTexto` (`firebase_reporte_repository.dart:94-105`).

**Validaciones y reglas**

| Validación | Ubicación |
| :--- | :--- |
| Sitio obligatorio | `report_damage_screen.dart:516-533` |
| Edificio y piso obligatorios en espacios interiores | `report_damage_screen.dart:543-570`; `firestore.rules:241-251` |
| Cafetería solo en edificios A, C y E | `firestore.rules:253-257` |
| Sala de cómputo solo en A o B y «Piso 3» | `firestore.rules:259-263` |
| Zona exterior con referencia obligatoria | `firestore.rules:265-268`; `report_damage_screen.dart:649-661` |
| Campo «Otro» sin números | `report_damage_screen.dart:626-634`; `validators.dart:42-43` |
| Referencia sin números | `report_damage_screen.dart:656-660`; `validators.dart:38-48` |
| Tipo de daño filtrado por sitio | `report_damage_screen.dart:456-465` |
| Slugs de ubicación válidos | `firestore.rules:227-231` |

**Mensajes exactos**

- «Campo obligatorio» (`report_damage_screen.dart:95-96`).
- «No se permiten números» (`validators.dart:43`).
- «Solo se permiten letras y puntuación básica» (`validators.dart:48`).
- «Completa la ubicación y el tipo de daño.» (`report_damage_screen.dart:360`).
- «Sin conexión: la foto del daño es obligatoria y necesita conexión activa. Conéctate y reintenta.» (`report_damage_screen.dart:506-508`).

**Servicios y repositorios.** Catálogos: `CatalogoRepository` y
`FirebaseCatalogoRepository` (`lib/features/catalogos/data/firebase_catalogo_repository.dart`),
con los proveedores `edificiosCatalogoProvider`, `sitiosCatalogoProvider`,
`tiposDanoCatalogoProvider` y `zonasCatalogoProvider`. La persistencia de la
ubicación la ejecutó `FirebaseReporteRepository.crear`
(`firebase_reporte_repository.dart:55-172`).

**Captura sugerida.** El formulario con «Laboratorio» seleccionado y los campos
Edificio B, Piso 2 y una referencia ya escritos. Para evidenciar la validación,
el campo «Descripción de la ubicación» (opción «Otro») con el mensaje «No se
permiten números».

## 4.3.2.4. Consulta de reportes

**Pantallas y archivos**

| Pantalla | Archivo | Clase |
| :--- | :--- | :--- |
| Tus reportes (estudiante) | `lib/features/reportes/presentation/my_reports_screen.dart:19` | `MyReportsScreen` |
| Daños reportados (panel) | `lib/features/admin/presentation/reported_damages_screen.dart:25` | `ReportedDamagesScreen` |
| Mis reportes asignados | `lib/features/admin/presentation/assigned_reports_screen.dart:22` | `AssignedReportsScreen` |

**Rol y condición.** El estudiante y el administrativo consultaron únicamente
sus reportes, por la consulta `where('uid', isEqualTo: user.uid)`
(`firebase_reporte_repository.dart:180-184`). El panel de daños reportados se
abrió para mantenimiento y superadministrador; mantenimiento vio los reportes
asignados a él y los que seguían sin asignar y no estaban solucionados
(`reported_damages_screen.dart:100-105`).

**Datos de entrada y persistencia.** La consulta no escribió datos. Recibió
filtros de fecha (`DateRangeFilter`), estado, edificio y un texto de búsqueda;
la búsqueda comparó tipo de daño, descripción, correo del autor y ubicación
(`reported_damages_screen.dart:82-99`). Los datos leídos fueron los campos de
`reports` mapeados en `Reporte` (`reporte.dart:92-183`).

**Validaciones y reglas**

| Validación | Ubicación |
| :--- | :--- |
| Solo el autor ve sus reportes | `firestore.rules:215-217` |
| El personal de gestión ve todos | `firestore.rules:216` |
| El superadministrador ve todos | `firestore.rules:217` |
| Orden cronológico descendente | `firebase_reporte_repository.dart:180-189` |
| Filtro por rango de fechas en memoria | `my_reports_screen.dart:65-70` |
| Visibilidad de mantenimiento (asignados, sin asignar y no solucionados) | `reported_damages_screen.dart:100-105` |

**Mensajes exactos**

- «No se pudieron cargar tus reportes» (`my_reports_screen.dart:111`).
- «No tienes reportes aún» (`my_reports_screen.dart:154`).
- «Cuando crees un reporte desde "Reportar daños", aparecerá aquí para que puedas hacerle seguimiento.» (`my_reports_screen.dart:160`).
- «No hay reportes en este rango de fechas» (`my_reports_screen.dart:190`).
- «Ver todo el tiempo» (`my_reports_screen.dart:204`).
- «No se pudieron cargar los reportes» (`reported_damages_screen.dart:345`).
- «No hay reportes con esos filtros» (`reported_damages_screen.dart:382`).
- «No tienes reportes asignados» / «No hay reportes asignados en este rango» (`assigned_reports_screen.dart:203-204`).

**Servicios y repositorios.** Los proveedores `misReportesProvider`,
`todosLosReportesProvider` y `reporteByIdProvider`
(`reporte_providers.dart:19-60`), sobre `FirebaseReporteRepository`
(`watchMisReportes`, `watchTodosLosReportes`, `watchReporteById`). La lista se
renderizó con `ReportesAgrupadosPorFecha` y `ReportCard`.

**Captura sugerida.** «Tus reportes» con tres tarjetas en estados distintos
(Pendiente, En proceso y Solucionado) y el filtro de fechas visible. En el
panel, «Daños reportados» con los chips de estado y el buscador.

## 4.3.2.5. Gestión de estados (Rol Admin)

**Pantallas y archivos**

| Pantalla | Archivo | Clase |
| :--- | :--- | :--- |
| Daños reportados | `lib/features/admin/presentation/reported_damages_screen.dart:25` | `ReportedDamagesScreen` |
| Gestionar reporte | `lib/features/admin/presentation/manage_report_screen.dart:31` | `ManageReportScreen` |
| Mis reportes asignados | `lib/features/admin/presentation/assigned_reports_screen.dart:22` | `AssignedReportsScreen` |

**Rol y condición.** La gestión la ejerció **mantenimiento**: tomó un reporte
sin asignar y, desde ese momento, solo él pudo cambiar su estado
(`manage_report_screen.dart:344-356`; `firestore.rules:291-314`). El
**superadministrador** entró en modo consulta y con estadísticas
(`reported_damages_screen.dart:117-119`, `185-202`), y la pantalla le mostró el
aviso de solo lectura porque `puedeGestionar` no se cumplía
(`manage_report_screen.dart:564-590`). El rol **administrativo** no llegó a la
pantalla por el enrutador, aunque las reglas le permitieran actualizar
(`firestore.rules:279-289`).

**Datos de entrada y persistencia.** El funcionario eligió el estado destino,
escribió una observación opcional y, al pasar a `Solucionado`, adjuntó la foto
de la solución. Se actualizaron `reports.estado`, `observacionAdmin`,
`actualizadoEn`, `tieneEvidenciaSolucion` y, al cerrar, `encargadoUid` y
`encargadoNombre` (`firebase_reporte_repository.dart:372-380`). En la misma
transacción se creó `reports/{id}/historial/{id}_{estadoNuevo}` con
`estadoAnterior`, `estadoNuevo`, `observacion`, `adminUid`, `adminNombre` y
`creadoEn` (`:394-401`), se guardó `reports/{id}/media/solucion` (`:383-391`) y
se creó `notifications/{id}_{evento}` para el autor (`:421-432`). La toma del
reporte escribió `asignadoA`, `asignadoNombre`, `asignadoEn` y `actualizadoEn`
(`:529-534`).

**Validaciones y reglas**

| Validación | Ubicación |
| :--- | :--- |
| Solo transiciones Pendiente → En revisión → En proceso → Solucionado | `lib/features/reportes/domain/reporte_repository.dart:10-14`; `firestore.rules:76-80` |
| La transición se revalida en la transacción | `firebase_reporte_repository.dart:348-355` |
| Evidencia obligatoria al solucionar | `manage_report_screen.dart:216-224`, `798-809`; `firebase_reporte_repository.dart:357-364` |
| El estado debe cambiar para guardar | `manage_report_screen.dart:220-224` |
| Solo mantenimiento asignado cambia el estado | `firestore.rules:302-314` |
| El reporte solucionado exige `encargadoUid`, nombre y `media/solucion` | `firestore.rules:283-289` |
| Historial inmutable y con ID determinista | `firestore.rules:324-339` |
| No se puede tomar un reporte ya cerrado o tomado por otro | `firebase_reporte_repository.dart:510-525` |

**Mensajes exactos**

- «Reporte asignado a ti. Ya puedes atenderlo.» (`manage_report_screen.dart:240`).
- «Estado actualizado correctamente» (`manage_report_screen.dart:318`).
- «No se pudo comprimir la imagen.» (`manage_report_screen.dart:278`).
- «Debes adjuntar la foto de evidencia para marcar el reporte como solucionado.» (`manage_report_screen.dart:800-802`).
- «Este reporte no tiene encargado. Tómalo para atenderlo: desde ese momento solo tú podrás cambiar su estado.» (`manage_report_screen.dart:515-517`).
- «Este reporte ya fue tomado por {nombre}. Solo esa persona puede atenderlo.» (`manage_report_screen.dart:555-557`).
- «Vista de solo lectura. Los administrativos y el personal de mantenimiento son quienes actualizan el estado de los reportes.» (`manage_report_screen.dart:582-584`).
- «Este reporte ya está en un estado final ({estado}). No se pueden realizar más cambios.» (`manage_report_screen.dart:609-610`).
- Repositorio: «Transición no permitida: {actual} → {nuevo}» (`firebase_reporte_repository.dart:353`), «La evidencia es obligatoria para marcar el reporte como solucionado.» (`:362`), «El reporte ya está cerrado.» (`:514`), «Otro encargado ya tomó este reporte.» (`:523`).

**Servicios y repositorios.** `FirebaseReporteRepository.cambiarEstado` y
`tomarReporte` (`firebase_reporte_repository.dart:243-550`), con
`runTransaction` para leer el estado actual y escribir reporte, historial,
media y notificación de forma atómica. Los proveedores
`reporteByIdProvider` y `historialProvider` alimentaron la pantalla en tiempo
real (`reporte_providers.dart:29-41`).

**Captura sugerida.** «Gestionar Reporte» con un reporte en «En proceso», los
chips de transición visibles, la observación escrita y el botón «Guardar
cambios». Si se quiere mostrar la evidencia, la misma pantalla con
«Solucionado» seleccionado y la foto adjunta. Para mantenimiento, la tarjeta
«Este reporte no tiene encargado» con el botón «Tomar reporte».

## 4.3.2.6. Seguimiento (historial y detalle del reporte)

**Pantallas y archivos**

| Pantalla | Archivo | Clase |
| :--- | :--- | :--- |
| Detalle del reporte | `lib/features/reportes/presentation/report_detail_screen.dart:19` | `ReportDetailScreen` |
| Historial dentro de la gestión | `lib/features/admin/presentation/manage_report_screen.dart:1035-1138` | `_HistorialSection` |

**Rol y condición.** El autor (persona o administrativo) consultó el detalle de
sus reportes desde «Tus reportes»; el personal de gestión y el
superadministrador vieron el mismo historial dentro de la pantalla de gestión
(`firestore.rules:319-322`). La lectura del reporte y de sus subcolecciones
quedó restringida al autor, al personal de gestión y al superadministrador
(`firestore.rules:215-217`, `342-346`).

**Datos de entrada y persistencia.** El módulo fue de solo lectura. Mostró el
tipo de daño, el estado con `StatusBadge`, el tipo de espacio, edificio, piso,
espacio, referencia, descripción, la foto del daño, la evidencia de la solución
y la línea de tiempo del historial (`report_detail_screen.dart:195-255`). Cada
entrada del historial mostró `estadoAnterior → estadoNuevo`, la fecha, la
observación y el nombre del funcionario (`report_detail_screen.dart:503-573`).
Los datos provinieron de `reports/{id}` y de
`reports/{id}/historial` ordenados por `creadoEn` ascendente
(`firebase_reporte_repository.dart:204-217`).

**Validaciones y reglas**

| Validación | Ubicación |
| :--- | :--- |
| El historial no se actualiza ni se borra | `firestore.rules:339` |
| Cada entrada se crea solo dentro de una transición válida | `firestore.rules:324-338` |
| El autor solo ve su propio reporte | `firestore.rules:215`, `321-322` |
| El historial se ordena por fecha ascendente | `firebase_reporte_repository.dart:210` |
| La evidencia se carga desde Storage o Base64 heredado | `media_reporte_loader.dart` |

**Mensajes exactos**

- «Historial de estados» (`report_detail_screen.dart:489`).
- «Observación: {texto}» (`report_detail_screen.dart:554`).
- «Atendido por: {nombre}» (`report_detail_screen.dart:564`).
- «El reporte no existe» (`report_detail_screen.dart:137`).
- «Es posible que haya sido eliminado o el ID sea incorrecto.» (`report_detail_screen.dart:143`).
- «No se pudo cargar el detalle» (`report_detail_screen.dart:93`).
- «No se pudo cargar la imagen» / «Reintentar» (`report_detail_screen.dart:415-422`).

**Servicios y repositorios.** `reporteByIdProvider` y `historialProvider`
(`reporte_providers.dart:29-41`), sobre `watchReporteById` y `watchHistorial`
(`firebase_reporte_repository.dart:192-217`). Las imágenes se resolvieron con
`cargarMediaReporte` (`lib/features/reportes/data/media_reporte_loader.dart`).

**Captura sugerida.** El detalle de un reporte con la insignia «En proceso» o
«Solucionado», la evidencia y el historial con al menos tres entradas
(Pendiente → En revisión → En proceso). Si ya está solucionado, incluir la
evidencia de la solución.

## 4.3.2.7. Conexión de los módulos con la base de datos

La aplicación siguió el patrón **repositorio con inversión de dependencias**,
apoyado en Riverpod:

1. **Pantalla (`presentation`).** Los widgets observaron proveedores con
   `ref.watch` y llamaron acciones con `ref.read`; no accedieron a Firestore de
   forma directa.
2. **Proveedor (`data/providers`).** `reporteRepositoryProvider`,
   `misReportesProvider`, `reporteByIdProvider`, `historialProvider`,
   `sesionProvider` y los proveedores de catálogos construyeron los flujos de
   datos y resolvieron la sesión activa.
3. **Interfaz de dominio (`domain`).** `ReporteRepository`, `AuthRepository`,
   `CatalogoRepository` y `ServicioAlmacenamientoImagen` definieron los
   contratos y los tipos (`Reporte`, `HistorialEntry`, `Usuario`).
4. **Implementación (`data`).** `FirebaseReporteRepository`,
   `FirebaseAuthRepository`, `FirebaseCatalogoRepository` y
   `FirebaseAlmacenamientoImagen` ejecutaron las consultas, los `WriteBatch` y
   las `runTransaction`.
5. **Inyección.** `lib/main.dart:25-33` reemplazó las implementaciones por
   defecto con `reportesOverrides`, `notificacionesOverrides` y
   `catalogosOverrides` dentro del `ProviderScope`.

Las lecturas usaron `snapshots()` para actualizar la interfaz en tiempo real y
las escrituras que afectaron varias colecciones usaron un único lote atómico.
Este esquema permitió sustituir Firebase por dobles de prueba en los *tests*
(`fake_cloud_firestore`, `firebase_auth_mocks`, `mockito`).

## 4.3.2.8. Reglas de seguridad de Firestore y Storage

**Firestore** (`firestore.rules`). Todas las operaciones exigieron sesión y una
cuenta activa (`activo != false`, líneas 44-64). El resumen por colección:

| Colección | Quién lee | Quién escribe |
| :--- | :--- | :--- |
| `users/{uid}` | El dueño y el superadministrador | El dueño crea su perfil `persona` con correo verificado; el superadministrador crea `persona`, `administrativo` y `mantenimiento`; el dueño actualiza solo nombre, teléfono, cargo, dependencia, token y fecha; el superadministrador activa o desactiva; no se borra |
| `users/{uid}/notificacionesLeidas` | Solo el dueño | Solo el dueño, y únicamente si puede ver la notificación |
| `reports/{id}` | Autor, mantenimiento, administrativo y superadministrador | Autor al crear (estado `Pendiente`, foto en el lote); management al cambiar de estado; mantenimiento asignado; nadie borra |
| `reports/{id}/historial` | Autor, management y superadministrador | Management dentro de una transición válida; inmutable |
| `reports/{id}/media` | Autor, management y superadministrador | Autor crea `foto`; management crea `solucion` al cerrar; inmutable |
| `notifications/{id}` | Destinatario, management por rol y superadministrador | Cualquier usuario autenticado con un destino y un ID deterministas; inmutable |
| `catalogos_edificios`, `catalogos_sitios`, `catalogos_danos`, `catalogos_zonas` | Cualquier usuario autenticado | Mantenimiento y superadministrador |
| `fallas_app/{id}` | Solo el superadministrador | Cualquier usuario activo, con su propio UID y correo; inmutable |
| `super_admins_permitidos` | Nadie desde la app | Nadie desde la app (solo consola) |
| `catalogos/{docId}` (heredada) | Cualquier usuario autenticado | Nadie |

**Storage** (`storage.rules:13-37`). Cualquier usuario autenticado pudo leer las
imágenes de los reportes. Solo el dueño de la ruta
`reports/{uploaderUid}/{reportId}/…` pudo subir, reemplazar o borrar, y
únicamente los archivos `foto.jpg` y `solucion.jpg`, con tipo `image/*` y menos
de 2 MB.

## 4.3.2.9. Funcionalidades del código fuera de la lista

Estas funcionalidades existen y no forman parte de los seis módulos
solicitados; se nombran para que el informe no las pase por alto:

- **Catálogos dinámicos** de edificios, sitios, tipos de daño y zonas
  (`lib/features/catalogos/`), administrados por mantenimiento y
  superadministrador.
- **Gestión de usuarios** y creación de cuentas con rol
  (`lib/features/usuarios/`), exclusiva del superadministrador.
- **Fallas de la aplicación** (`lib/features/fallas_app/`): reporte de errores
  por cualquier usuario y consulta por el superadministrador.
- **Exportación de reportes a CSV** (`export_reports_screen.dart`), con
  `file_saver` y filtros por fecha y estado.
- **Notificaciones** (`lib/features/notificaciones/`): bandeja por mes, marca de
  lectura, push con FCM y alerta local.
- **Perfil, edición de datos y cambio de contraseña**
  (`lib/features/perfil/`, `change_password_screen.dart`).
- **Estadísticas de reportes** para el superadministrador
  (`widgets/reportes_estadisticas_panel.dart`).
- **Cuenta bloqueada** y cierre de sesión por inactividad administrativa.
- **Pantalla «¿Qué es Repcampusoft?»** (`about_screen.dart`).

## Tabla [N]. Módulos de la aplicación

| Módulo | Pantallas/archivos | Rol | Colecciones y campos | Validaciones |
| :--- | :--- | :--- | :--- | :--- |
| Registro e inicio de sesión | `welcome_screen.dart`, `login_screen.dart`, `register_screen.dart`, `verify_email_screen.dart`, `complete_profile_screen.dart`, `forgot_password_screen.dart`, `blocked_account_screen.dart` | Público; después, persona, administrativo, mantenimiento o superadministrador según `users.rol` | Auth (correo y contraseña); `users`: `nombre`, `correo`, `rol`, `activo`, `cargo`, `dependencia`, fechas | Correo válido, nombre sin números, contraseña ≥ 6, confirmación, correo verificado, rol coherente con el acceso |
| Creación de reportes | `report_damage_screen.dart` | Persona y administrativo (`isReportante`) | `reports` (autor, daño, ubicación, estado `Pendiente`, foto); `historial` inicial; `media/foto`; `notifications` | Sitio y daño obligatorios, foto obligatoria, conexión, descripción sin números, foto ≤ 704.640 bytes |
| Registro de daños y ubicación | `report_damage_screen.dart` (bloque adaptativo) y catálogos | Persona y administrativo | `reports`: `tipoUbicacion`, `tipoUbicacionNombre`, `edificio`, `piso`, `espacio`, `referencia`, `ubicacionTexto` | Edificio/piso según el sitio, cafetería A/C/E, sala de cómputo A/B y Piso 3, referencia obligatoria en exteriores, «Otro» sin números, slugs válidos |
| Consulta de reportes | `my_reports_screen.dart`, `reported_damages_screen.dart`, `assigned_reports_screen.dart` | Autor; mantenimiento y superadministrador en el panel | Lectura de `reports` propios o todos, según el rol | Autoría por `uid`, filtros por fecha/estado/edificio, búsqueda por texto |
| Gestión de estados | `reported_damages_screen.dart`, `manage_report_screen.dart`, `assigned_reports_screen.dart` | Mantenimiento (gestiona si está asignado); superadministrador (consulta) | `reports` (`estado`, `observacionAdmin`, `encargadoUid`, `encargadoNombre`, `tieneEvidenciaSolucion`); `historial`; `media/solucion`; `notifications` | Transiciones cerradas, evidencia obligatoria al solucionar, solo el asignado cambia el estado, historial inmutable |
| Seguimiento | `report_detail_screen.dart`; historial en `manage_report_screen.dart` | Autor; management y superadministrador | Lectura de `reports`, `historial` (`estadoAnterior`, `estadoNuevo`, `observacion`, `adminNombre`, `creadoEn`) y `media` | Acceso por autoría o rol; historial inmutable y ordenado por fecha |
