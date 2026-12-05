import 'package:fake_cloud_firestore/fake_cloud_firestore.dart';
import 'package:firebase_auth_mocks/firebase_auth_mocks.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:repcampusoft/core/constants/limites_texto.dart';
import 'package:repcampusoft/core/utils/results.dart';
import 'package:repcampusoft/features/auth/domain/rol_enum.dart';
import 'package:repcampusoft/features/auth/domain/usuario.dart';
import 'package:repcampusoft/features/usuarios/data/firebase_usuario_repository.dart';

void main() {
  late FakeFirebaseFirestore firestore;
  late FirebaseUsuarioRepository repo;

  Usuario usuario(String uid, RolEnum rol) =>
      Usuario(uid: uid, nombre: uid, correo: '$uid@uts.edu.co', rol: rol);

  setUp(() async {
    firestore = FakeFirebaseFirestore();
    repo = FirebaseUsuarioRepository(
      firestore: firestore,
      auth: MockFirebaseAuth(
        signedIn: true,
        mockUser: MockUser(uid: 'super', email: 'super@uts.edu.co'),
      ),
    );
    for (final (String uid, RolEnum rol) in [
      ('mant', RolEnum.mantenimiento),
      ('mant2', RolEnum.mantenimiento),
      ('est', RolEnum.persona),
    ]) {
      await firestore.collection('users').doc(uid).set({
        'nombre': uid,
        'correo': '$uid@uts.edu.co',
        'rol': rol.nombreFirestore,
        'activo': true,
      });
    }
    // r1 abierto de mant, r2 solucionado de mant, r3 abierto de mant2.
    await firestore.collection('reports').doc('r1').set({
      'estado': 'En proceso',
      'asignadoA': 'mant',
      'asignadoNombre': 'mant',
    });
    await firestore.collection('reports').doc('r2').set({
      'estado': 'Solucionado',
      'asignadoA': 'mant',
      'asignadoNombre': 'mant',
    });
    await firestore.collection('reports').doc('r3').set({
      'estado': 'Pendiente',
      'asignadoA': 'mant2',
      'asignadoNombre': 'mant2',
    });
  });

  Future<Map<String, dynamic>> reporte(String id) async =>
      (await firestore.collection('reports').doc(id).get()).data()!;

  group('eliminarUsuario (deshabilitar)', () {
    test('un encargado deshabilitado libera sus reportes sin solucionar', () async {
      final resultado = await repo.eliminarUsuario(
        usuario('mant', RolEnum.mantenimiento),
      );

      expect(resultado, isA<Success<void>>());
      final perfil = await firestore.collection('users').doc('mant').get();
      expect(perfil.data()!['activo'], isFalse);
      expect((await reporte('r1')).containsKey('asignadoA'), isFalse);
      expect((await reporte('r1'))['estado'], 'En proceso');
      // El solucionado conserva su encargado y el de otro encargado no cambia.
      expect((await reporte('r2'))['asignadoA'], 'mant');
      expect((await reporte('r3'))['asignadoA'], 'mant2');
    });

    test('deshabilitar a un estudiante no toca reportes', () async {
      final resultado = await repo.eliminarUsuario(
        usuario('est', RolEnum.persona),
      );

      expect(resultado, isA<Success<void>>());
      expect((await reporte('r1'))['asignadoA'], 'mant');
    });
  });

  group('cambiarRol', () {
    test('al dejar mantenimiento se liberan sus reportes abiertos', () async {
      final resultado = await repo.cambiarRol(
        usuario: usuario('mant', RolEnum.mantenimiento),
        nuevoRol: RolEnum.persona,
      );

      expect(resultado, isA<Success<int>>());
      expect((resultado as Success<int>).value, 1);
      expect((await reporte('r1')).containsKey('asignadoA'), isFalse);
      expect((await reporte('r2'))['asignadoA'], 'mant');
    });
  });

  group('LimitesTexto.recortar', () {
    test('respeta el límite de nombres de las reglas', () {
      final String largo = 'a' * 300;
      expect(
        LimitesTexto.recortar(largo, LimitesTexto.nombreEncargado).length,
        LimitesTexto.nombreEncargado,
      );
      expect(LimitesTexto.recortar('Ana', LimitesTexto.nombreEncargado), 'Ana');
    });
  });
}
