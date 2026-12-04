# Diagramas

Guía para editar diagramas del proyecto sin depender solo de las imágenes.

## Tipos de archivo

| Extensión | Uso |
|---|---|
| `.mdj` | Proyecto **StarUML** (JSON interno). Ábrelo con StarUML y regenera `.svg`/`.png`. No edites el JSON a mano salvo que sepas lo que haces. |
| `.svg` | Fuente vectorial editable; escala sin perder calidad. |
| `.png` | Salida rasterizada para informes, README y documentos Word. |

## Flujo recomendado (StarUML `.mdj`)

1. Si el diagrama tiene `.mdj`, edítalo en **StarUML**.
2. Exporta a `.svg` y `.png`.
3. Guarda `.mdj`, `.svg` y `.png` con el mismo nombre.
4. Referencia `.png` en Markdown para verlo en GitHub; usa `.svg` para calidad; conserva `.mdj` como fuente editable.

> No hay `.mdj` propio versionado en este repositorio. Los ejemplos `.mdj` de `Mejoragithub/` pertenecen a otro proyecto (PATO) y no se importan. Los diagramas UML propios se generan por script (ver abajo), no con StarUML.

## Diagramas UML propios (`docs/diagramas/uml/`)

Ocho diagramas generados por script, en `.svg` + `.png`. Fuente editable del script: `tool/generar_diagramas_uml.js`. No inventa campos: contrasta `lib/`, `firestore.rules`, `storage.rules`, `functions/index.js`, `firebase.json`, CI.

| Diagrama | Archivo | Tipo UML |
|---|---|---|
| Componentes | `componentes-repcampusoft.*` | Componentes |
| Clases y dominio | `diagrama-clases-repcampusoft.*` | Clases |
| Modelo de datos Firestore | `modelo-datos-firestore-repcampusoft.*` | Modelo de datos |
| Crear reporte | `secuencia-crear-reporte.*` | Secuencia |
| Tomar y cambiar estado | `secuencia-tomar-cambiar-estado.*` | Secuencia |
| Estados del reporte | `diagrama-estados-reporte.*` | Estados |
| Notificaciones | `diagrama-notificaciones.*` | Componentes/secuencia |
| Despliegue | `diagrama-despliegue.*` | Despliegue |

**Regenerar** (requiere **Node 22+** y un navegador Chrome/Chromium/Edge para rasterizar PNG; `CHROME_PATH` si no está en la ruta por defecto):

```bash
node tool/generar_diagramas_uml.js
```

Sin navegador se generan los `.svg` pero no los `.png`.

## Diagramas actuales de REPCAMPUSOFT

| Tema | Archivos |
|---|---|
| Arquitectura | `docs/imagenes/arquitectura-repcampusoft.*` |
| Modelo de datos | `docs/imagenes/modelo-datos-repcampusoft.*` |
| Flujo usuario | `docs/imagenes/figura3a-flujo-usuario.*` |
| Flujo Rol Admin (mantenimiento) | `docs/imagenes/figura3b-flujo-admin.*` |
| Notificaciones push | `docs/imagenes/figura4-notificaciones.*` · `docs/imagenes/figura4a-push-recibido.png` |
| UML propios | `docs/diagramas/uml/*.svg` · `docs/diagramas/uml/*.png` |
| Diseño de pantallas | `docs/diseno/`, `docs/diseno/pantallas.md`, `docs/diseno/emulador/` |

## Ejemplos proporcionados

La carpeta `Mejoragithub/` contiene ejemplos `.md`, `.mdj` de estilo proporcionados por el autor. Son referencia visual; **no son diagramas funcionales de REPCAMPUSOFT**. No se copia su contenido técnico ni se incorpora su arquitectura (proyecto PATO).

## No incluir

No incluyas capturas con datos personales, correos, nombres, teléfonos ni claves. No incluyas diagramas generados a partir de código no versionado. No subas claves ni secretos Firebase.
