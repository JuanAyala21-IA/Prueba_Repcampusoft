/**
 * Textos únicos de las notificaciones de reportes.
 *
 * Son EXACTAMENTE las plantillas de la app
 * (`lib/features/notificaciones/domain/textos_notificacion.dart`): si se cambia
 * una, hay que cambiar la otra para que la bandeja y el push digan lo mismo.
 *
 * El push se arma aquí (y no con el texto que guardó el cliente) para que
 * todos los celulares reciban el mismo mensaje correcto aunque alguno tenga
 * una versión vieja de la app.
 */

const MAX_OBSERVACION = 140;

/** Corrige «dano»/«danos» heredados sin tilde (igual que la app). */
function corregirTexto(texto) {
  return String(texto || "")
    .replace(/\bDano\b/g, "Daño")
    .replace(/\bdano\b/g, "daño")
    .replace(/\bDanos\b/g, "Daños")
    .replace(/\bdanos\b/g, "daños");
}

function etiquetaEstado(estado) {
  return estado === "En revision" ? "En revisión" : estado;
}

function observacionCorta(observacion) {
  const texto = String(observacion || "").trim().replace(/\s+/g, " ");
  if (texto.length <= MAX_OBSERVACION) return texto;
  return `${texto.substring(0, MAX_OBSERVACION - 1).trimEnd()}…`;
}

const TITULO_NUEVO_REPORTE = "Nuevo reporte de daño";

function mensajeNuevoReporte(tipoDano, ubicacion) {
  return corregirTexto(
    `Se reportó «${String(tipoDano).trim()}» en ${String(ubicacion).trim()}. ` +
      "Está pendiente de revisión."
  );
}

function tituloCambioEstado(estadoNuevo) {
  switch (estadoNuevo) {
    case "En revision":
      return "Tu reporte está en revisión";
    case "En proceso":
      return "Tu reporte está en proceso";
    case "Solucionado":
      return "Tu reporte fue solucionado";
    default:
      return "Tu reporte cambió de estado";
  }
}

function mensajeCambioEstado(estadoNuevo, tipoDano, ubicacion, observacion) {
  const dano = String(tipoDano).trim();
  const lugar = String(ubicacion).trim();
  let base;
  switch (estadoNuevo) {
    case "En revision":
      base = `Mantenimiento está revisando tu reporte «${dano}» en ${lugar}.`;
      break;
    case "En proceso":
      base =
        `Mantenimiento está reparando el daño «${dano}» que reportaste en ` +
        `${lugar}.`;
      break;
    case "Solucionado":
      base =
        `El daño «${dano}» que reportaste en ${lugar} fue solucionado. ` +
        "Abre el reporte para ver la evidencia.";
      break;
    default:
      base =
        `Tu reporte «${dano}» en ${lugar} cambió a ` +
        `${etiquetaEstado(estadoNuevo)}.`;
  }
  const nota = observacionCorta(observacion);
  return corregirTexto(nota ? `${base} Observación: ${nota}` : base);
}

module.exports = {
  corregirTexto,
  TITULO_NUEVO_REPORTE,
  mensajeNuevoReporte,
  tituloCambioEstado,
  mensajeCambioEstado,
};
