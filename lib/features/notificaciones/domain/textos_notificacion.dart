import 'notificacion.dart';

/// Textos únicos de las notificaciones de reportes (bandeja y push).
///
/// La Cloud Function `enviarPushNotificacion` (`functions/textos.js`) usa
/// EXACTAMENTE las mismas plantillas: si se cambia una, hay que cambiar la
/// otra para que la bandeja y el push digan lo mismo.
abstract final class TextosNotificacion {
  /// Máximo de caracteres de la observación que se agrega al mensaje.
  static const int maxObservacion = 140;

  // ---------- Reporte nuevo (destino: mantenimiento y superadministrador) ----

  static const String tituloNuevoReporte = 'Nuevo reporte de daño';

  static String mensajeNuevoReporte({
    required String tipoDano,
    required String ubicacion,
  }) {
    return Notificacion.corregirTexto(
      'Se reportó «${tipoDano.trim()}» en ${ubicacion.trim()}. '
      'Está pendiente de revisión.',
    );
  }

  // ---------- Cambio de estado (destino: el autor del reporte) ---------------

  static String tituloCambioEstado(String estadoNuevo) {
    return switch (estadoNuevo) {
      'En revision' => 'Tu reporte está en revisión',
      'En proceso' => 'Tu reporte está en proceso',
      'Solucionado' => 'Tu reporte fue solucionado',
      _ => 'Tu reporte cambió de estado',
    };
  }

  static String mensajeCambioEstado({
    required String estadoNuevo,
    required String tipoDano,
    required String ubicacion,
    String? observacion,
  }) {
    final String dano = tipoDano.trim();
    final String lugar = ubicacion.trim();
    final String base = switch (estadoNuevo) {
      'En revision' =>
        'Mantenimiento está revisando tu reporte «$dano» en $lugar.',
      'En proceso' =>
        'Mantenimiento está reparando el daño «$dano» que reportaste en '
            '$lugar.',
      'Solucionado' =>
        'El daño «$dano» que reportaste en $lugar fue solucionado. '
            'Abre el reporte para ver la evidencia.',
      _ =>
        'Tu reporte «$dano» en $lugar cambió a '
            '${etiquetaEstado(estadoNuevo)}.',
    };
    final String nota = _observacionCorta(observacion);
    return Notificacion.corregirTexto(
      nota.isEmpty ? base : '$base Observación: $nota',
    );
  }

  /// Etiqueta con tildes del estado ASCII almacenado en Firestore.
  static String etiquetaEstado(String estado) {
    return switch (estado) {
      'En revision' => 'En revisión',
      _ => estado,
    };
  }

  static String _observacionCorta(String? observacion) {
    final String texto = (observacion ?? '').trim().replaceAll(
      RegExp(r'\s+'),
      ' ',
    );
    if (texto.length <= maxObservacion) return texto;
    return '${texto.substring(0, maxObservacion - 1).trimRight()}…';
  }
}
