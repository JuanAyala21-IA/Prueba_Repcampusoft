# Documentación de REPCAMPUSOFT

Índice de la documentación del repositorio. Para una vista general del proyecto, vuelve al [`README.md`](../README.md).

---

## 1. Inicio, arquitectura y requisitos

| Documento | Contenido |
|---|---|
| [`arquitectura.md`](arquitectura.md) | Arquitectura BaaS con Firebase, módulos, rutas, sesión, Firestore, Storage, notificaciones, seguridad y limitaciones. |
| [`arquitectura-repcampusoft-seccion.md`](arquitectura-repcampusoft-seccion.md) | Sección de arquitectura del informe. |
| [`requisitos.md`](requisitos.md) | Requisitos funcionales, no funcionales, roles, criterios de aceptación y dominio. |
| [`plan_de_pruebas.md`](plan_de_pruebas.md) | Plan de pruebas y cobertura. |
| [`rendimiento.md`](rendimiento.md) | Consideraciones de rendimiento. |
| [`paridad-android-ios.md`](paridad-android-ios.md) | Paridad Android/iOS. |

## 2. Roles y acceso

| Documento | Contenido |
|---|---|
| [`acceso-por-rol.md`](acceso-por-rol.md) | Acceso por rol; `administrativo` comparte experiencia con estudiante. |
| [`superadministrador.md`](superadministrador.md) | `super_admins_permitidos`, aprovisionamiento, creación, deshabilitación y reactivación. |
| [`manual-usuario-administrativo.md`](manual-usuario-administrativo.md) | Manual del rol `administrativo`. Capturas en `capturas_manual_administrativo/`. |
| [`manual-usuario-superadministrador.md`](manual-usuario-superadministrador.md) | Manual del rol `superadministrador`. Capturas en `capturas_manual_superadministrador/`. |
| [`manual-usuario-mantenimiento.md`](manual-usuario-mantenimiento.md) | Manual del rol `mantenimiento`. Capturas en `capturas_manual_mantenimiento/`. |

## 3. Firebase, datos y notificaciones

| Documento | Contenido |
|---|---|
| [`notificaciones-y-storage.md`](notificaciones-y-storage.md) | Notificaciones, push y Storage. |
| [`catalogos-reportes.md`](catalogos-reportes.md) | Catálogos dinámicos de reportes. |
| [`ubicaciones_reportes.md`](ubicaciones_reportes.md) | Tipos de espacio, ubicación, restricciones y formato. |
| [`filtros-fechas-estadisticas.md`](filtros-fechas-estadisticas.md) | Filtros por fecha, agrupación y estadísticas. |
| [`exportacion-reportes.md`](exportacion-reportes.md) | Exportación CSV. |
| [`configuracion_google.md`](configuracion_google.md) | Firebase/Google Sign-In y clientes. |
| [`configuracion-correo.md`](configuracion-correo.md) | Correo de verificación, recuperación, dominio y plantillas. |
| `../firestore.rules`, `../storage.rules`, `../firestore.indexes.json` | Seguridad y índices. |
| `../firebase.json`, `../lib/firebase_options.dart`, `../functions/` | Configuración Firebase y Cloud Function `enviarPushNotificacion`. |

## 4. Diseño, diagramas e imágenes

| Ruta | Contenido |
|---|---|
| [`diagramas/README.md`](diagramas/README.md) | `.mdj` de StarUML, `.svg`/`.png`, flujo de edición. 8 diagramas UML propios en `diagramas/uml/` (`.svg`+`.png`) generados por `node tool/generar_diagramas_uml.js`. |
| [`imagenes/`](imagenes/) | Arquitectura, modelo de datos, figuras del informe y capturas. |
| [`diseno/`](diseno/) | Prototipos y pantallas de diseño. |
| [`diseno/pantallas.md`](diseno/pantallas.md) | Pantallas, nombres, botones y estilos. |
| `Mejoragithub/` (raíz) | Ejemplos de estilo proporcionados por el autor; no se incorporan como diagramas funcionales de REPCAMPUSOFT. |

## 5. Informe F-DC-125

Documentos con prefijo `informe-F-DC-125-*`:

- `informe-F-DC-125-sprint2-base-de-datos.md`
- `informe-F-DC-125-sprint2-modulos.md`
- `informe-F-DC-125-sprint2-flujo-navegacion.md`
- `informe-F-DC-125-sprint2-notificaciones.md`
- `informe-F-DC-125-sprint2-entorno-desarrollo.md`
- `informe-F-DC-125-sprint4-evaluacion.md`
- `informe-F-DC-125-capitulo5-resultados.md`
- `informe-F-DC-125-capitulo5-encuesta.md`

Figuras de la app en `imagenes/figura*.png`. Capturas de los manuales en `capturas_manual_*`.
