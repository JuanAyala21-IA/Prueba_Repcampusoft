# 4.3.1 Configuración del entorno de desarrollo — Sprint 2 (F-DC-125)

> **Fuente de los datos.** La información se obtuvo del repositorio
> (`pubspec.yaml`, `pubspec.lock`, `android/`, `ios/`, `firebase.json`,
> `functions/`, `lib/`) y de los comandos `flutter --version`,
> `flutter doctor -v`, `git log` y las versiones instaladas en el equipo de
> desarrollo. Fecha de corte: **28 de noviembre de 2026**. No se transcribieron
> claves ni identificadores secretos.

## 4.3.1. Configuración del entorno de desarrollo

La configuración del entorno se documentó sobre el equipo con el que se
compiló y probó la aplicación: un equipo con **Windows 11 26H2**, el SDK de
Flutter en la ruta `C:\FLUTTER\flutter` y el SDK de Android en
`C:\Users\juana\AppData\Local\Android\Sdk`. El proyecto se desarrolló con
**Flutter 3.47.3** y **Dart 3.13.3**, y la aplicación se versionó como
**1.0.0+1**. La verificación se hizo con `flutter doctor -v`, `flutter analyze`
y `flutter test`, además de las compilaciones de Android y del flujo de iOS en
GitHub Actions.

### 4.3.1.1. Versiones de Flutter y Dart

| Elemento | Valor | Evidencia |
| :--- | :--- | :--- |
| Flutter | 3.47.3 (canal stable) | `flutter --version` |
| Revisión del framework | `e8113bf456` (4 de septiembre de 2026) | `flutter --version` |
| Motor (engine) | `06a2e2a110` | `flutter --version` |
| Dart | 3.13.3 | `flutter --version` |
| DevTools | 2.60.0 | `flutter --version` |
| Restricción de Dart | `sdk: ^3.13.3` (Dart ≥ 3.13.3 y < 4.0.0) | `pubspec.yaml` |
| Versión de la aplicación | `1.0.0+1` (`versionName` 1.0.0, `versionCode` 1) | `pubspec.yaml` |

La restricción `^3.13.3` garantizó que el proyecto se resolviera con la misma
familia de Dart del SDK instalado y evitó incompatibilidades con los paquetes
de Firebase, que en esta versión exigen Dart 3.

### 4.3.1.2. Resultado resumido de `flutter doctor -v`

| Componente | Estado | Detalle |
| :--- | :--- | :--- |
| Flutter | Correcto | 3.47.3 stable, en `C:\FLUTTER\flutter` |
| Sistema operativo | Correcto | Windows 11 (26H2, compilación 10.0.26300.9974), locale `es-CO` |
| SDK de Android | Correcto | SDK 37.0.0, plataforma `android-37.0`, build-tools 37.0.0, licencias aceptadas |
| Emulador de Android | Correcto | versión 37.1.11.0 |
| JDK | Correcto | OpenJDK 25.0.3, el incluido con Android Studio |
| Android Studio | Instalado | 2026.1.4 (`AI-261.26222.65.2614.16204760`); `flutter doctor` no lo listó como categoría, pero sí su JDK |
| VS Code | Instalado | 1.148.0; `flutter doctor` no lo listó en esta ejecución |
| Chrome | Correcto | 158.0.8127.37 (se usó para herramientas y diagramas, no como plataforma de la app) |
| Visual Studio | Ausente | No se requirió: el proyecto no tiene destino Windows |
| Dispositivos conectados | 3 | Windows (desktop), Chrome y Edge; ningún Android o iOS en el momento de la consulta |

`flutter doctor` reportó una única advertencia, la ausencia de Visual Studio,
que no afectó el proyecto porque las plataformas habilitadas son Android e iOS.
El SDK de Android se encontró en la ruta del usuario y el JDK utilizado fue el
que Android Studio incluye, sin una selección manual de la ruta del JDK.

### 4.3.1.3. Dependencias declaradas

Las versiones corresponden a las resueltas en `pubspec.lock` (las restricciones
del `pubspec.yaml` usan `^`, por lo que permiten actualizaciones compatibles).

**Firebase y autenticación**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `firebase_core` | 4.15.2 | Inicialización de Firebase con `DefaultFirebaseOptions` |
| `firebase_auth` | 6.7.1 | Registro, inicio de sesión, verificación de correo y sesión |
| `cloud_firestore` | 6.10.2 | Base de datos documental: usuarios, reportes, historial, catálogos y notificaciones |
| `firebase_storage` | 13.6.1 | Carga y descarga de la foto del reporte y de la evidencia de solución |
| `firebase_messaging` | 16.7.1 | Token FCM, recepción de push y manejo en segundo plano |
| `google_sign_in` | 7.2.0 | Inicio de sesión con la cuenta de Google |

**Estado y navegación**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `flutter_riverpod` | 3.5.0 | Estado, inyección de dependencias y overrides de prueba |
| `go_router` | 18.1.4 | Rutas nombradas, redirección por sesión y por rol |

**Interfaz y tipografía**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `google_fonts` | 8.2.1 | Tipografía Inter empaquetada en `assets/google_fonts` (sin descarga en tiempo de ejecución) |
| `cupertino_icons` | 1.0.9 | Iconografía de estilo iOS |
| `flutter_localizations` | SDK de Flutter | Formatos de fecha y textos en español |

**Imágenes y archivos**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `image_picker` | 1.2.4 | Captura desde cámara o selección desde la galería |
| `flutter_image_compress` | 2.5.1 | Compresión de la evidencia (máximo 1280 px, JPEG) antes de subirla |
| `file_saver` | 0.7.0 | Guardar el CSV de reportes con el diálogo del sistema |

**Red y conectividad**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `connectivity_plus` | 7.3.1 | Comprobar la conexión antes de adjuntar la foto |
| `http` | 1.6.0 | Descargar la evidencia desde `downloadUrl` cuando el SDK de Storage no resuelve el token |

**Notificaciones y utilidades**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `flutter_local_notifications` | 18.0.1 | Alerta local con la app en primer plano y canal `notificaciones_repcampusoft` |
| `package_info_plus` | 10.2.2 | Versión de la app en el reporte de fallas |
| `device_info_plus` | 13.3.0 | Plataforma, sistema operativo y modelo en el reporte de fallas |

**Desarrollo y pruebas**

| Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `flutter_test` | SDK de Flutter | Pruebas unitarias y de widgets |
| `flutter_lints` | 6.0.0 | Reglas de análisis estático |
| `mockito` | 5.8.1 | Mocks en las pruebas |
| `fake_cloud_firestore` | 4.4.0 | Firestore simulado en pruebas |
| `firebase_auth_mocks` | 0.15.2 | Autenticación simulada en pruebas |
| `async` | 2.13.1 | Utilidades asíncronas en pruebas |

### 4.3.1.4. Servicios de nube configurados

El proyecto usó un único proyecto de Firebase, identificado como
`repcampusoft`, con configuración nativa por plataforma
(`android/app/google-services.json` e `ios/Runner/GoogleService-Info.plist`) y
un archivo generado `lib/firebase_options.dart`. La inicialización se hizo en
`lib/main.dart` con
`Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform)` y, de
inmediato, se registró `FirebaseMessaging.onBackgroundMessage` para recibir
push con la aplicación cerrada. No se transcribieron claves en este documento.

| Servicio | Uso en el proyecto | Configuración / inicialización |
| :--- | :--- | :--- |
| Firebase Authentication | Registro con correo y contraseña, verificación, inicio de sesión, Google Sign-In, sesión y cuentas administrativas creadas por el superadministrador | `lib/main.dart` y `lib/features/auth/data/firebase_auth_repository.dart`; la creación de usuarios usa una instancia secundaria (`FirebaseAuth.instanceFor`) |
| Cloud Firestore | Colecciones `users`, `reports` (con `historial` y `media`), `notifications`, `fallas_app` y los catálogos | `firebase.json` (reglas e índices), `firestore.rules`, `firestore.indexes.json`; acceso con `FirebaseFirestore.instance` |
| Firebase Storage | Fotos en `reports/{uid}/{reportId}/foto.jpg` y `solucion.jpg`; el bucket es `repcampusoft.firebasestorage.app` | `storage.rules`, `firebase.json` y `lib/features/reportes/data/firebase_almacenamiento_imagen.dart` |
| Firebase Cloud Messaging | Token en `users/{uid}.fcmToken`, recepción de push, apertura del detalle del reporte y alerta local en primer plano | `lib/features/notificaciones/data/push_notification_service.dart`; permisos y canal en `AndroidManifest.xml`; APNs en iOS |
| Cloud Functions | Función `enviarPushNotificacion`, disparada al crear un documento en `notifications`, que envía el push al usuario o al rol destinatario | `functions/index.js` (Node.js 22, región `us-central1`) y `firebase.json`; se despliega con `firebase deploy --only functions` |

No se configuraron Analytics, Crashlytics, Remote Config ni Hosting. La
persistencia sin conexión provino del SDK de Firestore y no de un servicio
adicional.

### 4.3.1.5. Plataformas habilitadas y versiones mínimas

El archivo `.metadata` registró únicamente las plataformas **android** e **ios**,
y el repositorio no contiene carpetas `web/`, `windows/`, `macos/` ni `linux/`.
La aplicación se pensó para Android e iOS, en coherencia con el alcance del
proyecto.

| Plataforma | Configuración | Valor |
| :--- | :--- | :--- |
| Android | `applicationId` / `namespace` | `co.edu.uts.repcampusoft` |
| Android | `minSdk` | 24 (Android 7.0) |
| Android | `targetSdk` | 36 |
| Android | `compileSdk` | 36 (`flutter.compileSdkVersion`) |
| Android | Java / Kotlin | Java 17; Kotlin 2.4.0 con JVM 17 |
| Android | Gradle / AGP | Gradle 9.3.1; Android Gradle Plugin 9.1.0 |
| Android | Permisos | `INTERNET` y `POST_NOTIFICATIONS` |
| iOS | `IPHONEOS_DEPLOYMENT_TARGET` | 15.0 |
| iOS | Bundle Identifier | `co.edu.uts.repcampusoft` |
| iOS | Capacidades | `aps-environment` en `Runner.entitlements`; `UIBackgroundModes = remote-notification` |
| iOS | Permisos | Cámara y fototeca (`NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`) |

La versión mínima de Android soportada fue **API 24 (Android 7.0)**, y en iOS
**15.0**. El `minSdk` y el `compileSdk` provinieron de los valores por defecto de
Flutter 3.47.3 (`flutter.minSdkVersion` y `flutter.compileSdkVersion`), sin
sobrescrituras en `android/app/build.gradle.kts`.

### 4.3.1.6. Estructura general de `lib/`

La organización siguió el patrón **por features**, con tres capas por módulo
(`data`, `domain` y `presentation`).

```text
lib/
├── core/                  Configuración transversal sin dependencia de la interfaz
│   ├── constants/         Catálogos estáticos de edificios y espacios
│   ├── routes/            GoRouter y proveedor de sesión
│   ├── theme/             Colores, tipografía y estilos del Design System
│   └── utils/             Validadores, filtros de texto y utilidades de fechas
├── features/              Módulos funcionales de la aplicación
│   ├── admin/             Lista de daños reportados, reportes asignados y gestión del reporte
│   ├── auth/              Bienvenida, login, registro, verificación y recuperación
│   ├── catalogos/         Catálogos dinámicos de edificios, sitios, daños y zonas
│   ├── fallas_app/        Buzón de fallas de la aplicación y metadatos del dispositivo
│   ├── home/              Paneles de inicio del estudiante y del administrativo
│   ├── notificaciones/    Bandeja, estado de lectura, push y notificaciones locales
│   ├── perfil/            Perfil, edición de datos y cambio de contraseña
│   ├── reportes/          Creación, listado, detalle, evidencias y exportación CSV
│   └── usuarios/          Gestión y creación de usuarios del superadministrador
└── shared/                Recursos reutilizables entre features
    └── widgets/           Botones, tarjetas, encabezados, insignias y selectores
```

Cada feature de `features/` repitió la misma división: `domain` para entidades e
interfaces, `data` para las implementaciones de Firebase y `presentation` para
las pantallas y widgets. Los archivos `lib/main.dart` y `lib/app.dart`
quedaron en la raíz de `lib/` como punto de entrada y configuración de la
aplicación.

### 4.3.1.7. Control de versiones

| Aspecto | Valor |
| :--- | :--- |
| Sistema | Git 2.55.0 |
| Remoto | GitHub (`JuanAyala21-IA/Prueba_Repcampusoft`), sin credenciales en la URL |
| Rama principal | `main` |
| Número de commits | 45 hasta el 26 de noviembre de 2026 (el conteo no incluye la incorporación de esta sección) |
| Rango de fechas | 19 de septiembre de 2026 a 26 de noviembre de 2026 |
| Integración continua | `.github/workflows/ios-ipa-build.yml` (macOS, Flutter 3.47.3) |
| Artefactos | APK en `dist/REPCAMPUSOFT-1.0.0.apk` (61,93 MB); IPA sin firma en el artefacto y en la release `ios-ipa-2026-11-26` |

El flujo de trabajo de GitHub Actions compiló iOS sin firma
(`flutter build ios --release --no-codesign`), empaquetó el IPA y lo publicó
como artefacto y como adjunto de la release cuando la ejecución se disparó por
etiqueta. La rama `main` concentró la totalidad de los commits y no se
registraron ramas de larga duración.

### 4.3.1.8. Dispositivos y emuladores

**[NO ENCONTRADO]** El repositorio y la documentación no registraron el modelo,
la marca ni la versión del sistema operativo de los dispositivos de prueba. El
`README.md` conservó el texto genérico de la plantilla de Flutter y
`docs/plan_de_pruebas.md` mencionó pruebas manuales «en dispositivo» sin
identificarlo. `docs/arquitectura.md` aludió a una verificación «en dispositivo
físico Android», también sin modelo.

En la consulta de `flutter doctor -v` del 28 de noviembre de 2026 no había
dispositivos Android o iOS conectados: solo aparecieron Windows (desktop),
Chrome y Edge. El autor aportará los dispositivos y emuladores reales para
completar este apartado.

### Tabla [N]. Herramientas del entorno de desarrollo

| Herramienta | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| Windows | 11, 26H2 (10.0.26300.9974) | Sistema operativo del equipo de desarrollo |
| Flutter | 3.47.3 (stable) | SDK de la aplicación multiplataforma |
| Dart | 3.13.3 | Lenguaje de la aplicación |
| DevTools | 2.60.0 | Depuración e inspección de widgets |
| SDK de Android | 37.0.0 (plataforma android-37.0) | Compilación del APK |
| Build-tools de Android | 37.0.0 | Empaquetado y alineación del APK |
| Emulador de Android | 37.1.11.0 | Pruebas en un dispositivo virtual |
| Android Studio | 2026.1.4 (AI-261.26222.65.2614.16204760) | Edición del proyecto y SDK de Android |
| JDK | OpenJDK 25.0.3 | Compilación de Android (Gradle) |
| Gradle | 9.3.1 | Automatización de la compilación de Android |
| Android Gradle Plugin | 9.1.0 | Integración de Android con Gradle |
| Kotlin | 2.4.0 | Compilación del código nativo de Android |
| VS Code | 1.148.0 | Edición de archivos y documentación |
| Chrome | 158.0.8127.37 | Generación de las figuras y revisión de documentos |
| Git | 2.55.0 | Control de versiones |
| GitHub Actions | macOS (runner `macos-latest`) | Compilación del IPA sin firma |
| Firebase CLI | 15.33.0 | Despliegue de reglas, índices y funciones |
| Node.js (local) | 26.7.0 | Ejecución local de las Cloud Functions |
| Node.js (Functions) | 22 | Entorno declarado para `functions/` en `firebase.json` |
| npm | 11.19.0 | Dependencias de las Cloud Functions |
