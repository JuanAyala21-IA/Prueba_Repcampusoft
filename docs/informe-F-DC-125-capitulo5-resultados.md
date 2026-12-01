# 5. Resultados — F-DC-125

## 5. Resultados

Este capítulo presentó los resultados obtenidos en la ejecución del trabajo de
grado. La exposición se organizó conforme a los productos definidos en la
propuesta aprobada: la aplicación móvil, el sistema de gestión de reportes, el
sistema de notificaciones y el sistema validado. En primer lugar, la sección 5.1
describió las pantallas y las funciones de la aplicación; en segundo lugar, la
sección 5.2 presentó los resultados de las pruebas; y, por último, la sección
5.3 recogió los resultados de la encuesta aplicada a los usuarios.

## 5.1. Pantallas y funciones de la aplicación

**Aplicación móvil REPCAMPUSOFT**

La aplicación se presentó como una sucesión de pantallas que conservaron el
verde lima institucional, las tarjetas blancas de bordes redondeados y el
encabezado con botón circular de retroceso. El recorrido del usuario comenzó en
la pantalla de bienvenida (`/`), que mostró el logo de las UTS, el texto
«Sistema de reporte de daños» y dos botones, «INICIAR SESIÓN» y «REGISTRARSE».
Desde allí no se consultó ningún dato: la pantalla solo abrió el acceso o el
registro. (Figura 5. Bienvenida. Fuente: Autores.)

En el inicio de sesión (`/login`) el usuario eligió el tipo de acceso, escribió
su correo institucional y su contraseña y pulsó «Iniciar sesión»; también
encontró el acceso con Google y el enlace «¿Olvidaste tu contraseña?». La
pantalla consultó la cuenta en Firebase Authentication y, con el rol del
documento del usuario, dirigió al panel correspondiente. (Figura 6. Iniciar
sesión. Fuente: Autores.)

El registro (`/registro`) reunió nombre, correo y contraseña con su
confirmación, y el sistema envió el correo de verificación. La pantalla de
verificación (`/verificar-correo`) mostró el estado de la cuenta y permitió
reenviar el mensaje, mientras que «Completar perfil» (`/completar-perfil`)
solicitó el teléfono y los datos restantes. El registro quedó en
Authentication y el perfil en el documento `users/{uid}`. (Figura 7. Registro y
verificación de la cuenta. Fuente: Autores.)

Cuando la cuenta estaba inactiva, la aplicación mostró la pantalla de cuenta
bloqueada (`/cuenta-bloqueada`) con el aviso institucional y la opción de volver
al inicio de sesión; esa pantalla consultó el campo `activo` del perfil.
(Figura 8. Cuenta bloqueada. Fuente: Autores.)

El panel del estudiante (`/inicio-estudiante`) presentó el saludo con el nombre
del usuario y cuatro tarjetas: Perfil, Reportar daños, Tus reportes y
Notificaciones, además del botón «Cerrar Sesión». Cada tarjeta abrió su pantalla
y el panel no almacenó datos propios: leyó el nombre y el rol del perfil.
(Figura 9. Inicio del estudiante. Fuente: Autores.)

En «Reportar daños» (`/reportar-danos`) el estudiante eligió el tipo de espacio
y la ubicación —edificio, piso, espacio y referencia—, seleccionó el tipo de
daño de un catálogo filtrado, escribió la descripción y adjuntó la foto
obligatoria. Al enviar, la aplicación confirmó con el mensaje «Reporte enviado»
y guardó el reporte en estado «Pendiente» con la imagen asociada. (Figura 10.
Reportar daños. Fuente: Autores.)

«Tus reportes» (`/mis-reportes`) listó únicamente los reportes del usuario
autenticado, del más reciente al más antiguo, con el tipo de daño, la ubicación,
la miniatura de la foto y la insignia de estado. El detalle
(`/detalle-reporte`) mostró la ubicación exacta, la descripción, la foto en
tamaño completo, el estado vigente y la línea de tiempo con los cambios
registrados. (Figura 11. Tus reportes y detalle del reporte. Fuente: Autores.)

La bandeja de notificaciones del estudiante (`/notificaciones-estudiante`)
mostró los avisos del mes en curso, con el selector para consultar meses
anteriores, la campana con el número de no leídas y la marca de lectura al tocar
cada tarjeta. El perfil del estudiante (`/perfil-estudiante`) reunió nombre,
rol, correo y teléfono, con las opciones de editar los datos y cambiar la
contraseña; la edición y el cambio se resolvieron en
`/editar-perfil` y `/cambiar-contrasena`. (Figura 12. Notificaciones y perfil
del estudiante. Fuente: Autores.)

El panel del Rol Admin (`/inicio-admin`) conservó la misma estructura, con el
nombre del funcionario y su área, y ofreció las tarjetas Perfil, Daño y gestión
de reportes y Notificaciones. Según el rol aparecieron además Mis reportes
asignados, Catálogos de reportes, Gestión de usuarios, Fallas de la app y
Descargar reportes (CSV). (Figura 13. Inicio del Rol Admin. Fuente: Autores.)

«Daño y gestión de reportes» (`/danos-reportados`) presentó la lista completa de
reportes con el buscador por ubicación, los filtros «Todos», «Pendientes», «En
revisión» y «Solucionados», el filtro por edificio y una vista de estadísticas.
Cada tarjeta abrió «Gestionar reporte» (`/gestion-reporte`), donde el
funcionario consultó los datos del autor, la ubicación, la descripción y la
evidencia, tomó el reporte, cambió el estado por una transición válida, escribió
la observación y, al pasar a «Solucionado», adjuntó la foto de la solución. El
cambio quedó en el historial del reporte. (Figura 14. Daño y gestión de
reportes. Fuente: Autores.)

«Mis reportes asignados» (`/mis-reportes-asignados`) mostró los reportes que el
funcionario tomó, y la bandeja del área (`/notificaciones-admin`) reunió los
avisos de reportes nuevos y de fallas de la app, con pestañas por tipo y el
mismo selector de mes. El área del superadministrador se completó con «Gestión
de usuarios» (`/gestion-usuarios` y `/crear-usuario`), «Catálogos de reportes»
(`/reportar-danos`), «Fallas de la app» (`/fallas-app` y `/reportar-falla`) y
«Descargar reportes (CSV)» (`/exportar-reportes`). (Figura 15. Notificaciones
del área y módulos del superadministrador. Fuente: Autores.)

Las capturas de las figuras 5, 7 y 8 a 15 quedaron pendientes de incorporación:
[DATO FALTANTE: capturas de las pantallas de la aplicación terminada]. Las
figuras 6, 9 y 10 se tomaron del emulador (`docs/diseno/emulador/1_login.png`,
`4_dashboard.png` y `8_reportar.png`).

**Sistema de gestión de reportes**

La base de datos en la nube quedó operativa con las colecciones `users`,
`reports`, `notifications`, `catalogos` (`catalogos_danos`,
`catalogos_edificios`, `catalogos_sitios` y `catalogos_zonas`), `fallas_app` y
`super_admins_permitidos`. Cada reporte se guardó como documento de `reports`
con el identificador del autor, el tipo de espacio y la ubicación, el tipo de
daño, la descripción, el estado y la fecha de creación; la foto se conservó en
la subcolección `media` y los cambios de estado en la subcolección `historial`.
El registro se produjo desde el formulario de la aplicación y la consulta se
resolvió de dos maneras: el estudiante leyó solo sus documentos por el
identificador del autor, y el área administrativa leyó la colección completa con
los filtros de estado y edificio. El historial conservó, por cada cambio, el
estado anterior, el estado nuevo, la observación, el funcionario y la fecha, de
modo que el detalle de la aplicación reconstruyó la línea de tiempo. El modelo
completo se presenta en la Figura 2. Modelo de datos.

**Sistema de notificaciones**

El sistema de notificaciones quedó integrado a la bandeja y al push. La
creación de un reporte generó el aviso «Nuevo reporte de daño», que llegó al
buzón del área administrativa; los cambios a «En revisión», «En proceso» y
«Solucionado» generaron «Reporte en revisión», «Reporte en proceso» y «Reporte
solucionado», dirigidos al autor del reporte; y una falla de la aplicación
generó «Nueva falla de la app» para el superadministrador. Cada aviso mostró el
título y el mensaje del evento, la fecha y, cuando correspondía, el estado
nuevo; al tocar la notificación, la aplicación abrió la gestión del reporte, el
detalle o el listado de fallas según el rol. La bandeja del área agrupó los
avisos por tipo y el push llegó al dispositivo con el mismo título y mensaje.
(Figura 4. Flujo del sistema de notificaciones push. Fuente: Autores.) La
captura del aviso en el dispositivo quedó pendiente: [DATO FALTANTE: captura de
la notificación push recibida en el teléfono].

## 5.2. Resultados de las pruebas de la aplicación

La ejecución siguió el diseño descrito en la sección 4.4.1: una suite
automatizada con `flutter test` sobre la máquina de desarrollo y recorridos
manuales de integración en el teléfono V2322 (Android 15) y en el emulador
`repcampusoft` (Android 14). La corrida final del 1 de diciembre de 2026 ejecutó
329 casos, con 326 aprobados, ninguno fallido y 3 omitidos, para un porcentaje
global de aprobación del 99,1 %. Los cinco escenarios de integración
(CP-I-01 a CP-I-05) no conservaron un registro de resultado en el repositorio:
[DATO FALTANTE: resultado obtenido en cada escenario de integración].

**Tabla 7. Resultados de las pruebas funcionales y de integración por módulo**

| ID | Módulo | Escenario | Resultado esperado | Resultado obtenido | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| M-01 | Autenticación y registro | Registro, verificación del correo, inicio de sesión con correo y con Google, selección del tipo de acceso, validaciones y mensajes de error | La cuenta se crea, el acceso se concede al rol correcto y cada error muestra su mensaje | 62 de 62 casos aprobados | OK |
| M-02 | Inicio y dashboards por rol | Presentación del panel del estudiante y del panel administrativo, tarjetas visibles por rol y navegación a cada opción | Cada rol ve sus tarjetas y cada una abre la pantalla correspondiente | 11 de 11 casos aprobados | OK |
| M-03 | Perfil de usuario | Consulta de los datos del perfil del estudiante y del funcionario, edición y cambio de contraseña | El perfil muestra los datos de la cuenta y la edición conserva los cambios | 6 de 6 casos aprobados | OK |
| M-04 | Creación de reportes | Formulario adaptativo por tipo de espacio, catálogo de daños, foto obligatoria, compresión, alta del reporte y carga de la imagen | El reporte se guarda con todos sus campos y la foto; sin foto o sin conexión el envío se bloquea | 56 de 56 casos aprobados | OK |
| M-05 | Consulta de reportes del estudiante | Listado de reportes propios, orden por fecha, detalle, evidencia y línea de tiempo | El listado muestra solo los reportes del autor y el detalle presenta el estado y el historial | 12 de 14 casos aprobados; 2 omitidos por limitación de los `StreamProvider` en prueba unitaria | OK |
| M-06 | Gestión administrativa de reportes | Búsqueda, chips de estado, filtro por edificio, detalle, toma del reporte y cambio de estado | El panel filtra según el criterio elegido y el cambio de estado respeta la matriz de transiciones | 32 de 33 casos aprobados; 1 omitido por limitación de los `StreamProvider` en prueba unitaria | OK |
| M-07 | Notificaciones | Bandejas del estudiante y del área, filtros por tipo, selector de mes, marca de lectura, badge y apertura del destino | Cada bandeja muestra los avisos del destinatario y el toque abre la pantalla correspondiente | 31 de 31 casos aprobados | OK |
| M-08 | Catálogos y usuarios | Consulta y edición de catálogos y gestión de usuarios del superadministrador | Los catálogos reflejan los cambios y la gestión de usuarios respeta los permisos | 32 de 32 casos aprobados | OK |
| M-09 | Estadísticas y exportación | Cálculo de indicadores por rango de fechas, generación del CSV y descarga del archivo | Los indicadores corresponden al rango y el archivo contiene las columnas definidas | 17 de 17 casos aprobados | OK |
| M-10 | Fallas de la aplicación | Registro de una falla y consulta del listado por el superadministrador | La falla se guarda y aparece en el listado del rol correspondiente | 16 de 16 casos aprobados | OK |
| M-11 | Rutas, utilidades y componentes | Guardas de sesión, rutas nombradas, catálogo de espacios, rangos de fechas, estilos de estado y vista previa de imagen | Las rutas respetan el rol y las utilidades devuelven el valor esperado | 51 de 51 casos aprobados | OK |

*Fuente: Autores.*

**Tabla 8. Consolidado de resultados por módulo**

| Módulo | Casos ejecutados | Aprobados | Fallidos | Omitidos | Porcentaje de aprobación |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Autenticación y registro | 62 | 62 | 0 | 0 | 100,0 % |
| Inicio y dashboards por rol | 11 | 11 | 0 | 0 | 100,0 % |
| Perfil de usuario | 6 | 6 | 0 | 0 | 100,0 % |
| Creación de reportes | 56 | 56 | 0 | 0 | 100,0 % |
| Consulta de reportes del estudiante | 14 | 12 | 0 | 2 | 85,7 % |
| Gestión administrativa de reportes | 33 | 32 | 0 | 1 | 97,0 % |
| Notificaciones | 31 | 31 | 0 | 0 | 100,0 % |
| Catálogos y usuarios | 32 | 32 | 0 | 0 | 100,0 % |
| Estadísticas y exportación | 17 | 17 | 0 | 0 | 100,0 % |
| Fallas de la aplicación | 16 | 16 | 0 | 0 | 100,0 % |
| Rutas, utilidades y componentes | 51 | 51 | 0 | 0 | 100,0 % |
| **Total** | **329** | **326** | **0** | **3** | **99,1 %** |

*Fuente: Autores.* El porcentaje se calculó sobre los casos ejecutados de cada
módulo. Los casos omitidos no se contabilizaron como aprobados ni como fallidos.

Nueve de los once módulos alcanzaron el 100 % de aprobación. El mejor desempeño
se concentró en autenticación y registro, creación de reportes y notificaciones,
que además reunieron el mayor número de casos y cubrieron los flujos con más
reglas de negocio. El desempeño más bajo correspondió a la consulta de reportes
del estudiante (85,7 %) y a la gestión administrativa (97,0 %). En ambos casos
la causa no fue un fallo del código: los tres casos omitidos corresponden a los
estados de error de las pantallas, que dependen de un proveedor de estado con
error y no se renderizan igual en la prueba unitaria. Esa limitación quedó
documentada en la propia suite y dejó sin verificar el comportamiento visual de
esos estados, aunque la consulta que los origina sí se cubrió.

Las fallas que aparecieron durante el proceso se registraron y corrigieron según
lo descrito en la sección 4.4.3 (Tabla 6). La corrida final no presentó fallos,
pero esa ausencia no equivale a la validación completa del sistema: los cinco
escenarios de integración carecen de resultado registrado y los tres casos
omitidos no se ejecutaron. Tampoco se conservó en el repositorio el resultado de
las pruebas manuales en dispositivo por caso, solo la referencia a su ejecución.

La comparación con los criterios de aceptación de la Tabla 1 de la sección 3.6
no se pudo completar: [DATO FALTANTE: criterios e indicadores de aceptación de
la Tabla 1 y el resultado de cada uno]. Sin esa lista no es posible afirmar que
los indicadores se cumplieron ni identificar cuáles quedaron por debajo del
umbral. Lo que sí se verificó fue el comportamiento de cada módulo frente a su
resultado esperado, según la Tabla 7.

El porcentaje de aprobación por módulo se representa en la Figura 16.
Porcentaje de aprobación por módulo.

**Figura 16. Porcentaje de aprobación por módulo**

![Figura 16. Porcentaje de aprobación por módulo](imagenes/figura16-aprobacion-por-modulo.png)

*Fuente: Autores.*
