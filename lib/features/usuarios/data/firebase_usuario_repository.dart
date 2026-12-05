import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart' as fb;
import 'package:firebase_core/firebase_core.dart';

import '../../../core/utils/results.dart';
import '../../auth/data/firebase_auth_messages.dart';
import '../../auth/domain/rol_enum.dart';
import '../../auth/domain/usuario.dart';
import '../domain/usuario_repository.dart';

/// Gestión de cuentas sobre Firebase Auth + Firestore.
///
/// Firebase no permite que un cliente cree cuentas de otros usuarios con el
/// SDK normal, así que se usa una instancia secundaria de Firebase Auth: se
/// crea la cuenta allí, se escribe el perfil desde la sesión del
/// superadministrador y se cierra la instancia secundaria. La eliminación es
/// lógica (`activo: false`): el SDK cliente tampoco puede borrar cuentas de
/// Auth ajenas sin Admin SDK/Cloud Functions.
class FirebaseUsuarioRepository implements UsuarioRepository {
  FirebaseUsuarioRepository({
    FirebaseFirestore? firestore,
    fb.FirebaseAuth? auth,
  }) : _firestore = firestore ?? FirebaseFirestore.instance,
       _auth = auth ?? fb.FirebaseAuth.instance;

  final FirebaseFirestore _firestore;
  final fb.FirebaseAuth _auth;

  @override
  Stream<List<Usuario>> watchUsuarios() {
    return _firestore.collection('users').snapshots().map((snapshot) {
      final usuarios = snapshot.docs.map(_mapUsuario).toList()
        ..sort((a, b) {
          // Activos primero; dentro de cada estado, por nombre.
          if (a.activo != b.activo) return a.activo ? -1 : 1;
          return a.nombre.toLowerCase().compareTo(b.nombre.toLowerCase());
        });
      return usuarios;
    });
  }

  @override
  Future<Result<Usuario>> crearUsuario({
    required String nombre,
    required String correo,
    required String contrasena,
    required RolEnum rol,
    String? cargo,
    String? dependencia,
    String? telefono,
  }) async {
    if (!RolEnum.rolesGestionables.contains(rol)) {
      return const Failure(
        'El rol seleccionado no se puede crear desde la app.',
      );
    }

    final String correoNormalizado = correo.trim().toLowerCase();
    final String nombreNormalizado = nombre.trim();
    if (nombreNormalizado.isEmpty) {
      return const Failure('Ingresa el nombre completo.');
    }
    if (contrasena.length < 6) {
      return const Failure('La contraseña debe tener al menos 6 caracteres.');
    }

    final String nombreApp =
        'repcampusoft-usuarios-${DateTime.now().microsecondsSinceEpoch}';
    FirebaseApp? appSecundaria;
    fb.FirebaseAuth? authSecundaria;
    fb.User? usuarioCreado;

    try {
      appSecundaria = await Firebase.initializeApp(
        name: nombreApp,
        options: Firebase.app().options,
      );
      authSecundaria = fb.FirebaseAuth.instanceFor(app: appSecundaria);
      final fb.UserCredential credencial = await authSecundaria
          .createUserWithEmailAndPassword(
            email: correoNormalizado,
            password: contrasena,
          );
      usuarioCreado = credencial.user;
      if (usuarioCreado == null) {
        return const Failure('No se pudo crear la cuenta del usuario.');
      }

      // El nuevo usuario debe confirmar su correo antes de entrar al sistema.
      try {
        await usuarioCreado.sendEmailVerification();
      } catch (_) {
        // La cuenta ya existe; el usuario puede reenviar la verificación al
        // iniciar sesión.
      }

      final Map<String, dynamic> datos = {
        'nombre': nombreNormalizado,
        'correo': correoNormalizado,
        'rol': rol.nombreFirestore,
        'activo': true,
        if (cargo != null && cargo.trim().isNotEmpty) 'cargo': cargo.trim(),
        if (dependencia != null && dependencia.trim().isNotEmpty)
          'dependencia': dependencia.trim(),
        if (telefono != null && telefono.trim().isNotEmpty)
          'telefono': telefono.trim(),
        'creadoEn': FieldValue.serverTimestamp(),
        'actualizadoEn': FieldValue.serverTimestamp(),
      };

      await _firestore.collection('users').doc(usuarioCreado.uid).set(datos);

      return Success(
        Usuario(
          uid: usuarioCreado.uid,
          nombre: nombreNormalizado,
          correo: correoNormalizado,
          rol: rol,
          cargo: cargo?.trim().isEmpty ?? true ? null : cargo!.trim(),
          dependencia: dependencia?.trim().isEmpty ?? true
              ? null
              : dependencia!.trim(),
          telefono: telefono?.trim().isEmpty ?? true ? null : telefono!.trim(),
        ),
      );
    } on FirebaseException catch (error) {
      // Si Auth se creó pero Firestore falló, se revierte la cuenta para no
      // dejar un usuario huérfano sin perfil.
      await _borrarCuentaSecundaria(usuarioCreado);
      return Failure(mensajeFirebase(error));
    } catch (error) {
      await _borrarCuentaSecundaria(usuarioCreado);
      return Failure(mensajeFirebase(error));
    } finally {
      try {
        await authSecundaria?.signOut();
      } catch (_) {}
      try {
        await appSecundaria?.delete();
      } catch (_) {}
    }
  }

  Future<void> _borrarCuentaSecundaria(fb.User? usuario) async {
    try {
      await usuario?.delete();
    } catch (_) {
      // Si la eliminación falla, el perfil no se escribió; la cuenta queda
      // huérfana y el gate la trata como "completar perfil".
    }
  }

  @override
  Future<Result<void>> eliminarUsuario(Usuario usuario) async {
    if (usuario.rol == RolEnum.superadministrador) {
      return const Failure(
        'El superadministrador no se puede eliminar desde la app.',
      );
    }
    if (_auth.currentUser?.uid == usuario.uid) {
      return const Failure('No puedes eliminar tu propia cuenta.');
    }
    final bool esMantenimiento = usuario.rol == RolEnum.mantenimiento;
    try {
      // Un encargado desactivado ya no puede atender sus reportes: se liberan
      // en la misma escritura atómica para que otro encargado los pueda tomar.
      final List<DocumentReference<Map<String, dynamic>>> liberar =
          esMantenimiento
          ? await _reportesAbiertosAsignados(usuario.uid)
          : const <DocumentReference<Map<String, dynamic>>>[];
      if (liberar.length > _maxReportesPorBatch) {
        return const Failure(
          'El encargado tiene demasiados reportes asignados para liberarlos '
          'en una sola operación.',
        );
      }
      final WriteBatch batch = _firestore.batch();
      batch.update(_firestore.collection('users').doc(usuario.uid), {
        'activo': false,
        'eliminadoEn': FieldValue.serverTimestamp(),
        'actualizadoEn': FieldValue.serverTimestamp(),
      });
      for (final DocumentReference<Map<String, dynamic>> reporte in liberar) {
        batch.update(reporte, _datosLiberacion());
      }
      await batch.commit();
      if (esMantenimiento) await _liberarRezagados(usuario.uid);
      return const Success(null);
    } on FirebaseException catch (error) {
      return Failure(mensajeFirebase(error));
    }
  }

  @override
  Future<Result<void>> reactivarUsuario(Usuario usuario) async {
    if (usuario.rol == RolEnum.superadministrador) {
      return const Failure(
        'El superadministrador no se puede reactivar desde la app.',
      );
    }
    try {
      await _firestore.collection('users').doc(usuario.uid).update({
        'activo': true,
        'reactivadoEn': FieldValue.serverTimestamp(),
        'actualizadoEn': FieldValue.serverTimestamp(),
      });
      return const Success(null);
    } on FirebaseException catch (error) {
      return Failure(mensajeFirebase(error));
    }
  }

  /// Firestore admite hasta 500 escrituras por batch; se deja margen para el
  /// documento del usuario.
  static const int _maxReportesPorBatch = 450;

  @override
  Future<Result<int>> cambiarRol({
    required Usuario usuario,
    required RolEnum nuevoRol,
  }) async {
    if (usuario.rol == RolEnum.superadministrador ||
        !RolEnum.rolesGestionables.contains(nuevoRol)) {
      return const Failure(
        'Solo se puede cambiar entre estudiante, administrativo y '
        'mantenimiento.',
      );
    }
    if (usuario.rol == nuevoRol) {
      return const Failure('El usuario ya tiene ese rol.');
    }
    if (_auth.currentUser?.uid == usuario.uid) {
      return const Failure('No puedes cambiar tu propio rol.');
    }

    final bool dejaMantenimiento =
        usuario.rol == RolEnum.mantenimiento &&
        nuevoRol != RolEnum.mantenimiento;

    try {
      final List<DocumentReference<Map<String, dynamic>>> liberar =
          dejaMantenimiento
          ? await _reportesAbiertosAsignados(usuario.uid)
          : const <DocumentReference<Map<String, dynamic>>>[];
      if (liberar.length > _maxReportesPorBatch) {
        return const Failure(
          'El encargado tiene demasiados reportes asignados para liberarlos '
          'en una sola operación.',
        );
      }

      // Cambio de rol y liberación de reportes en una sola escritura atómica:
      // nunca queda un reporte asignado a alguien que ya no es mantenimiento.
      final WriteBatch batch = _firestore.batch();
      batch.update(_firestore.collection('users').doc(usuario.uid), {
        'rol': nuevoRol.nombreFirestore,
        'rolActualizadoEn': FieldValue.serverTimestamp(),
        'actualizadoEn': FieldValue.serverTimestamp(),
      });
      for (final DocumentReference<Map<String, dynamic>> reporte in liberar) {
        batch.update(reporte, _datosLiberacion());
      }
      await batch.commit();

      int liberados = liberar.length;
      if (dejaMantenimiento) {
        liberados += await _liberarRezagados(usuario.uid);
      }
      return Success(liberados);
    } on FirebaseException catch (error) {
      return Failure(mensajeFirebase(error));
    }
  }

  /// Libera los reportes que el encargado [uid] tomó entre la consulta y el
  /// commit (ya no es mantenimiento o está inactivo, así que no puede tomar
  /// más). Devuelve cuántos liberó.
  Future<int> _liberarRezagados(String uid) async {
    final List<DocumentReference<Map<String, dynamic>>> rezagados =
        await _reportesAbiertosAsignados(uid);
    if (rezagados.isEmpty) return 0;
    final WriteBatch extra = _firestore.batch();
    for (final DocumentReference<Map<String, dynamic>> reporte
        in rezagados.take(_maxReportesPorBatch)) {
      extra.update(reporte, _datosLiberacion());
    }
    await extra.commit();
    return rezagados.length;
  }

  /// Reportes tomados por [uid] que todavía no están solucionados.
  Future<List<DocumentReference<Map<String, dynamic>>>>
  _reportesAbiertosAsignados(String uid) async {
    final QuerySnapshot<Map<String, dynamic>> snapshot = await _firestore
        .collection('reports')
        .where('asignadoA', isEqualTo: uid)
        .get();
    return snapshot.docs
        .where((doc) => doc.data()['estado'] != 'Solucionado')
        .map((doc) => doc.reference)
        .toList();
  }

  Map<String, Object> _datosLiberacion() => <String, Object>{
    'asignadoA': FieldValue.delete(),
    'asignadoNombre': FieldValue.delete(),
    'asignadoEn': FieldValue.delete(),
    'actualizadoEn': FieldValue.serverTimestamp(),
  };

  Usuario _mapUsuario(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? const <String, dynamic>{};
    return Usuario(
      uid: doc.id,
      nombre: data['nombre'] as String? ?? '',
      correo: data['correo'] as String? ?? '',
      rol: RolEnum.desdeFirestore(data['rol'] as String?),
      cargo: data['cargo'] as String?,
      dependencia: data['dependencia'] as String?,
      telefono: data['telefono'] as String?,
      activo: data['activo'] as bool? ?? true,
      creadoEn: (data['creadoEn'] as Timestamp?)?.toDate(),
    );
  }
}
