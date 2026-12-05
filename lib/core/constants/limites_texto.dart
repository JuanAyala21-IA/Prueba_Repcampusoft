import 'package:flutter/services.dart';

/// Máximo de caracteres de los textos libres que se guardan en Firestore.
///
/// `firestore.rules` exige EXACTAMENTE estos límites (`textoObligatorio` /
/// `textoOpcional`); la app los aplica mientras se escribe para que el usuario
/// nunca reciba un rechazo de permisos por un texto demasiado largo.
abstract final class LimitesTexto {
  static const int descripcionReporte = 1000;
  static const int espacioReporte = 120;
  static const int referenciaReporte = 200;
  static const int observacionMantenimiento = 500;
  static const int mensajeFalla = 1000;
  static const int pantallaFalla = 120;

  static TextInputFormatter maximo(int caracteres) =>
      LengthLimitingTextInputFormatter(caracteres);
}
