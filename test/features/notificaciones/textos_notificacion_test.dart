import 'package:flutter_test/flutter_test.dart';

import 'package:repcampusoft/features/notificaciones/domain/textos_notificacion.dart';

/// Los textos esperados son los MISMOS que verifica `functions/textos.js`
/// (ver docs/arquitectura.md §8.2): bandeja y push deben decir lo mismo.
void main() {
  const String dano = 'Silla dañada';
  const String lugar = 'Edificio A · Piso 2 · Aula 204';

  test('reporte nuevo: mensaje para mantenimiento, no para el autor', () {
    expect(TextosNotificacion.tituloNuevoReporte, 'Nuevo reporte de daño');
    final String mensaje = TextosNotificacion.mensajeNuevoReporte(
      tipoDano: dano,
      ubicacion: lugar,
    );
    expect(
      mensaje,
      'Se reportó «Silla dañada» en Edificio A · Piso 2 · Aula 204. '
      'Está pendiente de revisión.',
    );
    expect(mensaje, isNot(contains('tu reporte')));
  });

  test('cambios de estado: títulos y mensajes claros para el autor', () {
    expect(
      TextosNotificacion.tituloCambioEstado('En revision'),
      'Tu reporte está en revisión',
    );
    expect(
      TextosNotificacion.mensajeCambioEstado(
        estadoNuevo: 'En revision',
        tipoDano: dano,
        ubicacion: lugar,
      ),
      'Mantenimiento está revisando tu reporte «Silla dañada» en '
      'Edificio A · Piso 2 · Aula 204.',
    );
    expect(
      TextosNotificacion.tituloCambioEstado('En proceso'),
      'Tu reporte está en proceso',
    );
    expect(
      TextosNotificacion.mensajeCambioEstado(
        estadoNuevo: 'En proceso',
        tipoDano: dano,
        ubicacion: lugar,
      ),
      'Mantenimiento está reparando el daño «Silla dañada» que reportaste en '
      'Edificio A · Piso 2 · Aula 204.',
    );
    expect(
      TextosNotificacion.tituloCambioEstado('Solucionado'),
      'Tu reporte fue solucionado',
    );
    expect(
      TextosNotificacion.mensajeCambioEstado(
        estadoNuevo: 'Solucionado',
        tipoDano: dano,
        ubicacion: lugar,
      ),
      'El daño «Silla dañada» que reportaste en Edificio A · Piso 2 · Aula 204 '
      'fue solucionado. Abre el reporte para ver la evidencia.',
    );
  });

  test('agrega la observación del encargado, normalizada y recortada', () {
    expect(
      TextosNotificacion.mensajeCambioEstado(
        estadoNuevo: 'En proceso',
        tipoDano: dano,
        ubicacion: lugar,
        observacion: '  Se cambia   la paleta  ',
      ),
      endsWith('Observación: Se cambia la paleta'),
    );
    final String larga = 'x' * 300;
    final String mensaje = TextosNotificacion.mensajeCambioEstado(
      estadoNuevo: 'En proceso',
      tipoDano: dano,
      ubicacion: lugar,
      observacion: larga,
    );
    expect(mensaje, endsWith('…'));
    expect(
      mensaje.split('Observación: ').last.length,
      TextosNotificacion.maxObservacion,
    );
  });

  test('corrige «dano» heredado sin tilde y no toca «dañado»', () {
    expect(
      TextosNotificacion.mensajeNuevoReporte(
        tipoDano: 'Otro dano',
        ubicacion: lugar,
      ),
      contains('«Otro daño»'),
    );
    expect(
      TextosNotificacion.mensajeCambioEstado(
        estadoNuevo: 'Pendiente',
        tipoDano: 'Mesa dañada',
        ubicacion: lugar,
      ),
      'Tu reporte «Mesa dañada» en Edificio A · Piso 2 · Aula 204 cambió a '
      'Pendiente.',
    );
  });
}
