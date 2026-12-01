# 4.4. Evaluación y validación del sistema — Sprint 4 (F-DC-125)

## 4.4. Evaluación y validación del sistema

La evaluación y validación del sistema correspondió al Sprint 4. En esta etapa
se evaluó la aplicación móvil multiplataforma para verificar el funcionamiento
de los módulos y la comunicación entre sus componentes, y para comprobar el
cumplimiento de los requerimientos establecidos. El trabajo respondió al
objetivo específico 4: «Evaluar el funcionamiento de la aplicación móvil
multiplataforma con pruebas funcionales y de verificación, para la validación
del cumplimiento de los requerimientos anteriormente establecidos». La sección
se organizó en tres partes: pruebas funcionales y de integración (4.4.1),
encuesta de percepción (4.4.2) y corrección de errores y validación de la
versión final (4.4.3). Los resultados detallados se presentaron en el capítulo 5.

## 4.4.1. Pruebas funcionales y de integración

Las pruebas funcionales verificaron cada módulo de la aplicación por separado,
con el fin de comprobar que su comportamiento coincidiera con lo especificado en
los requerimientos. Se aplicaron sobre el registro e inicio de sesión, la
creación y consulta de reportes, la gestión de estados por parte del área
administrativa y las notificaciones, entre otros módulos. Cada uno se abordó
desde dos frentes: la interfaz, mediante la interacción con los formularios, los
filtros y los mensajes de validación, y la capa de datos, mediante la
comprobación de las escrituras en Firestore y del contenido de los documentos
generados. Las pruebas de integración, por su parte, verificaron la comunicación
entre la aplicación, la base de datos en la nube y las notificaciones push. Para
ello se ejecutaron recorridos completos que atravesaron varios componentes: el
registro de un usuario creó su documento y asignó su rol; el alta de un reporte
escribió el documento del reporte, la imagen en Cloud Storage y la notificación
asociada; el cambio de estado por parte del área administrativa actualizó el
reporte y generó el aviso al autor; y la creación de la notificación disparó la
Cloud Function que resolvió los tokens y envió el push por Firebase Cloud
Messaging. Estos recorridos se ejecutaron contra el proyecto real de Firebase y
sobre el emulador de Android, con cuentas de estudiante y de los roles
administrativos.

El criterio de aceptación fue único: un caso se consideró aprobado cuando el
resultado obtenido coincidió exactamente con el resultado esperado, sin
diferencias en los datos almacenados, en los mensajes mostrados ni en la
navegación. Cualquier desviación se registró como hallazgo y se corrigió antes
de repetir el caso. Las pruebas se ejecutaron en un teléfono V2322 con Android
15 y en el emulador `repcampusoft` (Android 14, API 34, 1080 × 2280 px,
arquitectura x86_64). En iOS no se registró un dispositivo físico ni un
simulador con sesión de pruebas: [DATO FALTANTE]. La ejecución estuvo a cargo de
los autores del proyecto, [DATO FALTANTE: nombres completos], y se distribuyó a
lo largo del periodo de desarrollo comprendido entre el 19 de septiembre y el 30
de noviembre de 2026; la corrida de verificación se realizó el 30 de noviembre
de 2026 y se repitió el 1 de diciembre de 2026.

De forma complementaria se construyó una suite de pruebas automatizadas con
`flutter test` y el paquete `flutter_test`. La suite reunió 44 archivos de
prueba y 329 casos, de los cuales 3 quedaron marcados como omitidos. La
cobertura se repartió entre pruebas de widgets (pantallas, formularios y
navegación), pruebas de repositorios y servicios contra `FakeFirebaseFirestore`
(con `fake_cloud_firestore` 4.3.0), pruebas de dominio y utilidades
(validadores, catálogos de espacios, estadísticas y rangos de fechas) y pruebas
de rutas y guardas de sesión. Para aislar la autenticación y las dependencias
externas se usaron `firebase_auth_mocks` 0.15.0 y objetos falsos propios. No se
implementaron pruebas de integración automatizadas mediante el paquete
`integration_test`: la verificación entre componentes se realizó de forma
manual, según se describió. El detalle de los casos por módulo y por archivo de
prueba se presenta en el Anexo A [DATO FALTANTE: número definitivo del anexo].

**Tabla 4. Resumen de casos de prueba funcionales y de integración**

| ID | Módulo | Descripción | Resultado esperado | Tipo |
| :--- | :--- | :--- | :--- | :--- |
| CP-F-01 | Autenticación y registro | Registro con correo y contraseña, verificación del correo, inicio de sesión, asignación de rol y cierre de sesión | La cuenta se crea, el correo se verifica, el rol asignado coincide con la lista de administradores y el cierre de sesión no deja tokens activos | Funcional |
| CP-F-02 | Inicio y dashboards por rol | Presentación del menú de estudiante y del menú administrativo y navegación a cada opción | Cada rol ve las opciones que le corresponden y cada tarjeta abre su pantalla | Funcional |
| CP-F-03 | Perfil de usuario | Consulta de los datos del perfil, edición y recuperación de contraseña | El perfil muestra los datos de la cuenta, la edición guarda los cambios y el enlace de recuperación llega al correo | Funcional |
| CP-F-04 | Creación de reportes | Formulario adaptativo por tipo de espacio, catálogo de daños, foto obligatoria y compresión de la imagen | El reporte se guarda con ubicación, descripción y foto; sin foto o sin conexión el envío se bloquea | Funcional |
| CP-F-05 | Consulta de reportes del estudiante | Listado de reportes propios, detalle y visualización de la foto en tamaño completo | El listado muestra solo los reportes del autor, ordenados por fecha, y el detalle presenta la evidencia y el historial | Funcional |
| CP-F-06 | Gestión administrativa de reportes | Búsqueda por ubicación, chips de estado, filtro por edificio, detalle y cambio de estado con observación | El panel filtra según el criterio elegido y el cambio de estado respeta la matriz de transiciones | Funcional |
| CP-F-07 | Notificaciones | Bandeja por mes, filtros por tipo, marca de lectura, badge y apertura del detalle | La bandeja muestra las notificaciones del destinatario, el badge cuenta las no leídas del mes y el toque abre la pantalla correspondiente | Funcional |
| CP-F-08 | Catálogos y usuarios | Consulta y edición de los catálogos de edificios y daños y gestión de usuarios desde el rol superadministrador | Los catálogos reflejan los cambios y la gestión de usuarios respeta los permisos del rol | Funcional |
| CP-F-09 | Estadísticas y exportación | Cálculo de indicadores por rango de fechas y generación del archivo CSV | Los indicadores corresponden a los reportes del rango y el archivo contiene las columnas definidas | Funcional |
| CP-F-10 | Fallas de la aplicación | Registro de una falla desde la app y consulta del listado por parte del superadministrador | La falla se guarda con su descripción y aparece en el listado del rol correspondiente | Funcional |
| CP-I-01 | Sesión y perfil | Inicio de sesión con Firebase Authentication y creación o lectura del documento `users/{uid}` | La sesión activa corresponde al usuario autenticado y su documento conserva el rol y el token del dispositivo | Integración |
| CP-I-02 | Reporte completo | Alta de un reporte con documento en `reports`, imagen en `media/foto` de Cloud Storage y notificación en `notifications` | Los tres registros se crean en la misma operación y quedan vinculados por el identificador del reporte | Integración |
| CP-I-03 | Cambio de estado y aviso | Cambio de estado en `reports` y generación del documento en `notifications` con destino al autor | El reporte actualiza su estado y el autor recibe la notificación con el estado nuevo | Integración |
| CP-I-04 | Push de extremo a extremo | Creación en `notifications`, disparo de la Cloud Function `enviarPushNotificacion`, resolución del `fcmToken` y entrega por FCM | El dispositivo con token registrado recibe el push con el título y el mensaje del evento | Integración |
| CP-I-05 | Reglas de seguridad | Lectura y escritura con las cuentas de cada rol contra las reglas desplegadas y el emulador de Firestore | Las operaciones permitidas se completan y las no autorizadas se rechazan con `PERMISSION_DENIED` | Integración |

*Fuente: Autores.*

## 4.4.3. Corrección de errores y validación de la versión final

Los errores y las dificultades se identificaron por tres vías: las pruebas
funcionales, las pruebas de integración y los comentarios recogidos en la
encuesta de percepción. Cada desviación se registró con un identificador, el
módulo afectado, la descripción del comportamiento observado y la corrección
aplicada. El equipo reprodujo el caso, corrigió la causa en la capa
correspondiente (interfaz, repositorio, regla de Firestore o configuración del
proyecto) y repitió la prueba. Cuando la corrección afectó una regla o un
repositorio, se añadió o ajustó el caso automatizado correspondiente y se
ejecutó de nuevo la suite completa con `flutter test`. Cada corrección quedó
como un commit independiente con mensaje descriptivo, de modo que el historial
de Git conservó la trazabilidad entre el error, el cambio y la prueba.

**Tabla 6. Errores identificados y correcciones aplicadas**

| ID | Módulo | Descripción del error | Corrección aplicada | Estado |
| :--- | :--- | :--- | :--- | :--- |
| E-01 | Notificaciones | El identificador de la notificación de un reporte nuevo se armó con el estado (`Pendiente`) en lugar del evento (`creado`), y la regla de Firestore exigía `{reportId}_creado`; la escritura se rechazaba con `PERMISSION_DENIED` | Se fijó el identificador como `{reportId}_creado` y se alinearon los campos `evento` y `estadoNuevo` | Corregido y verificado con pruebas automatizadas |
| E-02 | Notificaciones | La lectura de `users/{uid}/notificacionesLeidas` exigía `canReadNotif()`, de modo que marcar o borrar una lectura sin haber abierto la notificación producía `PERMISSION_DENIED` | La lectura de la subcolección quedó limitada al propio `uid`; la creación y la actualización conservan `exists()` y `canReadNotif()` | Corregido y verificado con pruebas automatizadas |
| E-03 | Notificaciones | La bandeja del superadministrador consultaba la subcolección de leídas con un `whereIn` que superaba el límite de 30 valores de Firestore; la excepción no se propagaba y la pantalla quedaba cargada de forma indefinida | La lectura se resolvió en lotes de 30, los errores del flujo se propagaron al estado de la pantalla y la consulta se acotó al mes visible con el índice `destinoRol` + `creadoEn` | Corregido y verificado en dispositivo |
| E-04 | Notificaciones | El título de la notificación de reporte nuevo se guardó como «Nuevo reporte de dano», sin la tilde, en documentos inmutables ya creados | Se corrigió el texto de origen y se normalizaron los textos heredados al leerlos (`corregirTexto`), sin reescribir los documentos | Corregido |
| E-05 | Consulta de reportes | El estado vacío de «Tus reportes» incluía un `Expanded` dentro de una columna ya expandida y producía un desbordamiento `RenderFlex` | Se eliminó el `Expanded` anidado del widget de estado vacío | Corregido y verificado con pruebas automatizadas |
| E-06 | Navegación | El enrutador declaraba `/detalle-reporte` y `/detalle-reporte/:reportId` como rutas independientes, y la primera quedaba con el parámetro en su definición | La ruta base quedó sin parámetro y la variante con `:reportId` se define al registrar la pantalla | Corregido y verificado con pruebas de rutas |
| E-07 | Navegación | Las pantallas de detalle y de gestión usaban `context.pop()` para volver y, sin pila de navegación, la acción no tenía efecto | Se reemplazó por `context.push` y `maybePop` según el origen de la pantalla | Corregido |
| E-08 | Evidencias | La carga de la foto del reporte fallaba cuando la URL de descarga de Cloud Storage no respondía en el primer intento | Se añadió una URL de descarga con reintento, almacenamiento en memoria de las imágenes y decodificación al tamaño de pantalla | Corregido y verificado en dispositivo |
| E-09 | Interfaz | Errores menores agrupados: textos heredados sin tilde o mal escritos en las bandejas, badge de notificaciones con valor estático en los prototipos y textos del perfil administrativo con campos que no correspondían a la especificación | Se aplicó la corrección ortográfica en los textos, el badge se calculó a partir de las notificaciones no leídas y se retiraron el cargo y la dependencia del perfil | Corregido |

*Fuente: Autores.*

La validación de la versión final se hizo por comparación, no por impresión
general. Para cada requerimiento identificado en el Sprint 1 se revisó su
evidencia: la prueba automatizada que lo cubre, la verificación manual en
dispositivo o el documento de Firestore generado. Esa lista de verificación se
contrastó con los indicadores definidos en la sección 3.6, con el fin de
establecer la correspondencia entre cada indicador y el medio de comprobación
empleado [DATO FALTANTE: relación de indicadores de la sección 3.6 y su medio de
verificación]. La versión validada fue la **1.0.0 (build 1)**, con el APK de
release generado el 23 de noviembre de 2026 y el IPA sin firma publicado el 26
de noviembre de 2026. La fecha de cierre de la validación fue [DATO FALTANTE:
fecha de validación final].

La revisión de la versión final por parte del director del proyecto y de los
usuarios: [DATO FALTANTE: nombre del director, usuarios participantes y fecha de
la revisión].
