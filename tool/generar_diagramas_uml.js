#!/usr/bin/env node
/*
 * Genera diagramas UML propios de REPCAMPUSOFT como SVG + PNG.
 * No inventa campos: las entidades se contrastan con lib/, firestore.rules y functions/.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const OUT = path.join(__dirname, '..', 'docs', 'diagramas', 'uml');
const CHROME = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'google-chrome');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'uml-'));

fs.mkdirSync(OUT, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const t = (x, y, s, cls = 'label', anchor = 'start') =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect = (x, y, w, h, cls = 'box', rx = 10) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}"/>`;
const line = (x1, y1, x2, y2, cls = 'edge', marker = 'arrow') =>
  `<path d="M${x1},${y1} L${x2},${y2}" class="${cls}" marker-end="url(#${marker})"/>`;

function svgDoc(w, h, title, subtitle, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="#3F5D7A"/>
    </marker>
    <marker id="arrowOpen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10" fill="none" stroke="#6B7280" stroke-width="1.5"/>
    </marker>
    <marker id="diamond" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
      <path d="M0,6 L6,0 L12,6 L6,12 z" fill="#FFFFFF" stroke="#3F5D7A" stroke-width="1.5"/>
    </marker>
  </defs>
  <style>
    svg { font-family: 'Segoe UI', Arial, sans-serif; background: #FFFFFF; }
    .title { font-size: 28px; font-weight: 800; fill: #111111; }
    .subtitle { font-size: 16px; fill: #4B5563; }
    .label { font-size: 15px; fill: #1F2937; }
    .small { font-size: 13px; fill: #4B5563; }
    .head { font-size: 17px; font-weight: 700; fill: #111111; }
    .stereo { font-size: 13px; font-style: italic; fill: #6B7280; }
    .box { fill: #FFFFFF; stroke: #3F5D7A; stroke-width: 1.6; }
    .component { fill: #F3F4F6; stroke: #3F5D7A; stroke-width: 1.6; }
    .service { fill: #EDF2F7; stroke: #3F5D7A; stroke-width: 1.6; }
    .db { fill: #FFFBEB; stroke: #B45309; stroke-width: 1.6; }
    .firebase { fill: #FFF7ED; stroke: #B45309; stroke-width: 1.6; }
    .actor { fill: #FFFFFF; stroke: #111111; stroke-width: 1.6; }
    .enum { fill: #F9FAFB; stroke: #6B7280; stroke-width: 1.4; }
    .state { fill: #EDF2F7; stroke: #3F5D7A; stroke-width: 1.6; }
    .final { fill: #3F5D7A; stroke: #3F5D7A; stroke-width: 1.6; }
    .edge { fill: none; stroke: #3F5D7A; stroke-width: 1.7; }
    .edgeDashed { fill: none; stroke: #6B7280; stroke-width: 1.5; stroke-dasharray: 7 6; }
    .lifeline { fill: none; stroke: #9CA3AF; stroke-width: 1.2; stroke-dasharray: 5 5; }
    .note { fill: #F9FAFB; stroke: #D1D5DB; stroke-width: 1.2; }
    .sep { stroke: #D1D5DB; stroke-width: 1; }
  </style>
  <rect width="${w}" height="${h}" fill="#FFFFFF"/>
  ${t(32, 38, title, 'title')}
  ${subtitle ? t(32, 64, subtitle, 'subtitle') : ''}
  <line x1="32" y1="78" x2="${w - 32}" y2="78" class="sep"/>
  ${body}
</svg>`;
}

function classBox(x, y, w, name, stereo, attrs, methods = [], cls = 'box') {
  const headH = stereo ? 48 : 34;
  const attrH = Math.max(34, attrs.length * 19 + 12);
  const methodH = methods.length ? methods.length * 19 + 12 : 0;
  const h = headH + attrH + methodH;
  let out = rect(x, y, w, h, cls, 8);
  out += t(x + w / 2, y + 23, name, 'head', 'middle');
  if (stereo) out += t(x + w / 2, y + 41, stereo, 'stereo', 'middle');
  out += `<line x1="${x}" y1="${y + headH}" x2="${x + w}" y2="${y + headH}" class="sep"/>`;
  attrs.forEach((a, i) => { out += t(x + 10, y + headH + 20 + i * 19, a, 'small'); });
  if (methods.length) {
    const my = y + headH + attrH;
    out += `<line x1="${x}" y1="${my}" x2="${x + w}" y2="${my}" class="sep"/>`;
    methods.forEach((m, i) => { out += t(x + 10, my + 20 + i * 19, m, 'small'); });
  }
  return out;
}

// ---------- 1. Diagrama de componentes ----------
function diagramaComponentes() {
  const W = 1700, H = 1080;
  let b = '';
  b += rect(32, 100, 380, 150, 'actor') + t(222, 150, 'Persona / Administrativo /', 'head', 'middle') + t(222, 174, 'Mantenimiento / Superadministrador', 'head', 'middle') + t(222, 200, 'usuario del campus UTS', 'small', 'middle');
  b += rect(500, 100, 620, 150, 'component') + t(810, 145, 'REPCAMPUSOFT Flutter App', 'head', 'middle') + t(810, 168, '<<mobile application>>', 'stereo', 'middle');
  b += t(570, 215, 'lib/main.dart · lib/app.dart', 'small') + t(570, 236, 'core + features + shared', 'small');
  b += rect(1200, 100, 450, 150, 'service') + t(1425, 150, 'CI', 'head', 'middle') + t(1425, 178, 'GitHub Actions + Codemagic', 'small', 'middle') + t(1425, 202, 'IPA sin firma', 'small', 'middle');

  // núcleo
  const coreX = 60, coreY = 300, coreW = 460, coreH = 130;
  b += rect(coreX, coreY, coreW, coreH, 'component') + t(coreX + coreW / 2, coreY + 38, 'lib/core', 'head', 'middle') + t(coreX + coreW / 2, coreY + 62, 'rutas · sesión · tema · utils', 'small', 'middle') + t(coreX + coreW / 2, coreY + 86, 'app_router · session_provider', 'small', 'middle');
  // shared
  b += rect(coreX, coreY + 180, coreW, coreH, 'component') + t(coreX + coreW / 2, coreY + 180 + 38, 'lib/shared/widgets', 'head', 'middle') + t(coreX + coreW / 2, coreY + 180 + 68, 'widgets reutilizables', 'small', 'middle');

  // features
  const fx = 580, fy = 300, fw = 560, fh = 310;
  b += rect(fx, fy, fw, fh, 'component') + t(fx + fw / 2, fy + 34, 'lib/features', 'head', 'middle') + t(fx + fw / 2, fy + 58, '<<feature modules>>', 'stereo', 'middle');
  const feats = ['auth', 'home', 'reportes', 'admin', 'notificaciones', 'perfil', 'catalogos', 'fallas_app', 'usuarios'];
  feats.forEach((f, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = fx + 18 + col * 182, y = fy + 82 + row * 68;
    b += rect(x, y, 170, 52, 'box', 7) + t(x + 85, y + 32, f, 'small', 'middle');
  });

  // repositorios
  b += rect(fx, fy + fh + 30, fw, 170, 'service') + t(fx + fw / 2, fy + fh + 62, 'Repositorios Firebase', 'head', 'middle')
    + t(fx + fw / 2, fy + fh + 90, 'FirebaseAuthRepository · FirebaseReporteRepository', 'small', 'middle')
    + t(fx + fw / 2, fy + fh + 112, 'FirebaseNotificacionRepository · FirebaseUsuarioRepository', 'small', 'middle')
    + t(fx + fw / 2, fy + fh + 134, 'FirebaseCatalogoRepository · FirebaseFallasAppRepository', 'small', 'middle')
    + t(fx + fw / 2, fy + fh + 156, 'FirebaseAlmacenamientoImagen · PushNotificationService', 'small', 'middle');

  // Firebase backend
  const bx = 1230, by = 330, bw = 420;
  b += rect(bx, by, bw, 420, 'firebase') + t(bx + bw / 2, by + 34, 'Firebase', 'head', 'middle') + t(bx + bw / 2, by + 58, 'proyecto repcampusoft', 'small', 'middle');
  const services = [
    ['Firebase Authentication', 'correo + Google · verificación'],
    ['Cloud Firestore', 'users · reports · notifications'],
    ['Firebase Storage', 'foto.jpg · solucion.jpg'],
    ['Cloud Firestore + Storage', 'firestore.rules · storage.rules'],
    ['Cloud Functions (us-central1)', 'enviarPushNotificacion'],
    ['FCM / APNs', 'notificaciones_repcampusoft'],
  ];
  services.forEach(([name, sub], i) => {
    const y = by + 82 + i * 54;
    b += rect(bx + 16, y, bw - 32, 44, 'box', 7) + t(bx + 28, y + 19, name, 'small') + t(bx + 28, y + 35, sub, 'small');
  });

  // flechas
  b += line(412, 175, 500, 175);
  b += line(290, 430, 580, 430, 'edge');
  b += line(290, 610, 580, 560, 'edge');
  b += `<path d="M810,430 L810,510" class="edge" marker-end="url(#arrow)"/>`;
  b += line(1140, 480, bx, 480);
  b += `<path d="M1120,640 L1230,640" class="edge" marker-end="url(#arrow)"/>`;
  b += `<path d="M1435,750 L1435,790 L1350,790" class="edgeDashed" marker-end="url(#arrow)"/>`;
  b += `<path d="M1650,100 L1650,80 L810,80 L810,100" class="edgeDashed" marker-end="url(#arrow)"/>`;

  // notas
  b += rect(60, 820, 1580, 180, 'note', 12);
  b += t(80, 852, 'Reglas de seguridad', 'head') + t(80, 878, 'firestore.rules · storage.rules', 'small');
  b += t(80, 908, 'isActivo + isRol · correo verificado · canManageReports · canManageCatalogos · isSuperadministrador', 'label');
  b += t(80, 936, 'Lectura/escritura controlada por rol · allow delete = false · historial inmutable · media sin update/delete', 'label');
  b += t(80, 964, 'super_admins_permitidos no es legible ni escribible desde la app', 'label');
  return svgDoc(W, H, 'REPCAMPUSOFT — Diagrama de componentes', 'Flutter + Firebase BaaS · commit 210ba88', b);
}

// ---------- 2. Diagrama de clases/dominio ----------
function diagramaDominio() {
  const W = 1900, H = 1620;
  let b = '';
  // Usuario
  b += classBox(60, 120, 380, 'Usuario', '<<Dart + Firestore users/{uid}>>', [
    'uid: String', 'nombre: String', 'correo: String', 'rol: RolEnum',
    'cargo?: String', 'dependencia?: String', 'telefono?: String',
    'activo: bool = true', 'creadoEn?: DateTime', 'fcmToken?: String*'
  ], ['esSuperadministrador', 'copyWith(...)']);
  // RolEnum
  b += classBox(500, 120, 300, 'RolEnum', '<<enum>>', [
    'persona = Estudiante', 'administrativo = Administrativo',
    'mantenimiento = Mantenimiento', 'superadministrador = Superadministrador',
    'rolesGestionables: persona, administrativo, mantenimiento',
    'puedeGestionarReportes: solo mantenimiento'
  ], ['desdeFirestore', 'nombreFirestore', 'etiqueta']);
  // Reporte
  b += classBox(860, 120, 460, 'Reporte', '<<Dart + Firestore reports/{reportId}>>', [
    'reporteId, uid, correoAutor', 'tipoDano, tipoUbicacion: TipoEspacio',
    'tipoUbicacionNombre?, edificio?, piso?, espacio, referencia?',
    'ubicacionTexto, descripcion', 'estado: EstadoReporte',
    'tieneFoto: bool, creadoEn, actualizadoEn?', 'observacionAdmin?',
    'encargadoUid?, encargadoNombre?', 'asignadoA?, asignadoNombre?, asignadoEn?',
    'tieneEvidenciaSolucion: bool'
  ], ['sinAsignar', 'asignadoAUsuario(uid)', 'toFirestore()']);
  // Estado
  b += classBox(1400, 120, 420, 'EstadoReporte', '<<enum>>', [
    'pendiente = Pendiente', 'enRevision = En revision',
    'enProceso = En proceso', 'solucionado = Solucionado',
    'valorFirestore ASCII · nombre UI'
  ], ['fromValor', 'Pendiente → En revisión → En proceso → Solucionado']);
  // TipoEspacio
  b += classBox(60, 560, 380, 'TipoEspacio', '<<enum>>', [
    'aula, laboratorio, sala_computo, bano, pasillo, oficina',
    'auditorio, biblioteca, cafeteria, escaleras, ascensor',
    'zona_exterior, parqueadero, otro', 'acceso solo lectura histórica',
    'requiereEdificio · requierePiso', 'muestraReferencia · referenciaObligatoria'
  ], ['seleccionable', 'desdeSlug']);
  // Historial
  b += classBox(500, 560, 380, 'HistorialEntry', '<<Firestore historial>>', [
    'historialId', 'estadoAnterior: EstadoReporte',
    'estadoNuevo: EstadoReporte', 'observacion?', 'fecha',
    'adminUid?, adminNombre?'
  ], ['{reportId}_inicial · {reportId}_{estado}']);
  // Media
  b += classBox(940, 560, 420, 'MediaReporte', '<<Firestore media + Storage>>', [
    'mediaId: foto | solucion', 'storagePath? · downloadUrl?',
    'tamanoBytes <= 2097152', 'mimeType: image/jpeg | image/png',
    'creadoEn', 'base64? legacy <= 939520',
    'foto.jpg · solucion.jpg'
  ]);
  // Notificacion
  b += classBox(1420, 560, 440, 'Notificacion', '<<Firestore notifications>>', [
    'id, tipo: NotificacionTipo', 'titulo, mensaje', 'reportId?, fallaId?',
    'evento?: NotificacionEvento', 'estadoNuevo?', 'uidDestino?, destinoRol?',
    'autorUid?', 'creadoEn', 'leida', 'tipo reporte|administrativo|sistema',
    'evento creado|en_revision|en_proceso|solucionado'
  ]);
  // Leida
  b += classBox(60, 980, 380, 'NotificacionLeida', '<<users/{uid}/notificacionesLeidas>>', ['notifId', 'leida: bool', 'leidaEn'], ['por usuario · no se borra']);
  // FallaApp
  b += classBox(500, 980, 420, 'FallaApp', '<<Firestore fallas_app>>', [
    'id, uid, correo, mensaje', 'pantalla?', 'plataforma?',
    'sistemaOperativo?', 'dispositivo?', 'versionApp?', 'creadoEn',
    'sin estados · update/delete = false'
  ]);
  // Catálogos
  b += classBox(980, 980, 430, 'Catálogos', '<<Firestore catalogos_*>>', [
    'EdificioCatalogo: id,nombre,pisos,activo,orden',
    'SitioReporteCatalogo: id,nombre,slug,activo,orden',
    '  requiereEdificio/piso · muestraReferencia · referenciaObligatoria · tipoEspecial',
    'TipoDanoCatalogo: id,nombre,sitios,activo,orden',
    'ZonaExteriorCatalogo: id,nombre,activo,orden',
    'catalogos_edificios/sitios/danos/zonas'
  ]);
  // Repositorios
  b += classBox(1460, 980, 380, 'ReporteRepository', '<<interface>>', ['crear', 'watchMisReportes', 'watchReporteById', 'watchHistorial', 'watchTodosLosReportes', 'cambiarEstado', 'tomarReporte'], ['implementa FirebaseReporteRepository']);
  b += classBox(1460, 1230, 380, 'AuthRepository', '<<interface>>', ['authStateChanges', 'iniciarSesion', 'iniciarSesionConGoogle', 'crearPerfil', 'actualizarPerfil', 'cambiarContrasena', 'cerrarSesion'], ['implementa FirebaseAuthRepository']);

  // relaciones
  b += line(440, 190, 500, 190, 'edgeOpen');
  b += `<path d="M1320,190 L1360,190" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M1080,340 L1080,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M1000,380 L940,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M1180,380 L1250,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M1090,340 L1180,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M250,452 L250,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M690,380 L690,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M440,660 L500,660" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  return svgDoc(W, H, 'REPCAMPUSOFT — Diagrama de clases y dominio', 'Entidades Dart + documentos Firestore · nombres tomados del código', b);
}

// ---------- 3. Modelo de datos Firestore ----------
function modeloDatos() {
  const W = 1900, H = 1250;
  let b = '';
  b += classBox(60, 120, 420, 'users', '<<colección Firestore>>', [
    'id = uid Firebase Auth', 'nombre · correo · rol · activo',
    'cargo? · dependencia? · telefono?', 'creadoEn · actualizadoEn',
    'eliminadoEn? · reactivadoEn?', 'fcmToken?'
  ], ['rol inmutable · allow delete = false']);
  b += classBox(560, 120, 470, 'reports', '<<colección Firestore>>', [
    'id = reportId', 'uid · correoAutor', 'tipoDano · tipoUbicacion',
    'tipoUbicacionNombre? · edificio? · piso?', 'espacio · referencia? · ubicacionTexto',
    'descripcion · estado · tieneFoto', 'creadoEn · actualizadoEn?',
    'observacionAdmin?', 'encargadoUid? · encargadoNombre?',
    'asignadoA? · asignadoNombre? · asignadoEn?', 'tieneEvidenciaSolucion'
  ], ['estado Pendiente|En revision|En proceso|Solucionado']);
  b += classBox(1100, 120, 420, 'notifications', '<<colección Firestore>>', [
    'id determinista', 'tipo · titulo · mensaje', 'reportId? · evento? · estadoNuevo?',
    'uidDestino? · destinoRol?', 'autorUid? · fallaId?', 'creadoEn',
    'XOR uidDestino / destinoRol', 'update/delete = false'
  ]);
  b += classBox(1600, 120, 240, 'fallas_app', '<<colección>>', ['id', 'uid · correo', 'mensaje · pantalla?', 'plataforma?', 'sistemaOperativo?', 'dispositivo?', 'versionApp?', 'creadoEn']);

  b += classBox(60, 560, 420, 'reports/{id}/historial', '<<subcolección>>', [
    '{reportId}_inicial', '{reportId}_{estadoNuevo}',
    'estadoAnterior · estadoNuevo', 'observacion · creadoEn', 'adminUid · adminNombre',
    'no se edita · no se borra'
  ]);
  b += classBox(560, 560, 420, 'reports/{id}/media', '<<subcolección + Storage>>', [
    'foto', 'solucion', 'storagePath · downloadUrl',
    'tamanoBytes · mimeType', 'creadoEn', 'base64? legacy',
    'Storage: reports/{uid}/{reportId}/foto.jpg|solucion.jpg'
  ]);
  b += classBox(1100, 560, 420, 'users/{uid}/notificacionesLeidas', '<<subcolección>>', ['notifId', 'leida = true', 'leidaEn', 'por usuario', 'create/update · no delete']);
  b += classBox(1600, 560, 240, 'super_admins_permitidos', '<<lista blanca>>', ['id = correo minúscula', 'contenido no usado', 'read = false', 'write = false', 'solo bootstrap']);

  const cats = ['catalogos_edificios', 'catalogos_sitios', 'catalogos_danos', 'catalogos_zonas'];
  cats.forEach((c, i) => {
    b += rect(60 + i * 440, 900, 410, 120, 'db') + t(60 + i * 440 + 205, 942, c, 'head', 'middle') + t(60 + i * 440 + 205, 972, 'activo · orden', 'small', 'middle') + t(60 + i * 440 + 205, 998, 'canManageCatalogos', 'small', 'middle');
  });
  b += rect(60, 1070, 1780, 100, 'note', 12) + t(80, 1110, 'Seguridad', 'head') + t(80, 1142, 'isAuthenticated + isActivo + isRol · no se permite autoasignar rol · rol y correo inmutables · historial/media/notifications/fallas sin update/delete', 'label');

  b += `<path d="M990,380 L990,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M1030,380 L1030,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M270,380 L270,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M1320,380 L1320,560" class="edgeOpen" marker-end="url(#arrowOpen)"/>`;
  b += `<path d="M480,700 L560,700" class="edgeDashed" marker-end="url(#arrowOpen)"/>`;
  return svgDoc(W, H, 'REPCAMPUSOFT — Modelo de datos Firestore', 'Colecciones, subcolecciones, campos y restricciones', b);
}

// ---------- 4/5. Secuencias ----------
function seqDoc(w, h, title, actors, messages, note) {
  let b = '';
  const n = actors.length, colW = (w - 80) / n, top = 130, bottom = h - 60;
  actors.forEach((a, i) => {
    const x = 40 + i * colW + colW / 2;
    b += rect(x - colW / 2 + 12, top - 46, colW - 24, 42, 'service', 8) + t(x, top - 20, a, 'small', 'middle');
    b += `<path d="M${x},${top} L${x},${bottom}" class="lifeline"/>`;
  });
  messages.forEach((m, i) => {
    const y = top + 50 + i * 62;
    const x1 = 40 + m.from * colW + colW / 2, x2 = 40 + m.to * colW + colW / 2;
    const dash = m.dashed ? 'edgeDashed' : 'edge';
    b += `<path d="M${x1},${y} L${x2},${y}" class="${dash}" marker-end="url(#arrow)"/>`;
    const mid = (x1 + x2) / 2;
    b += t(mid, y - 8, m.label, 'small', 'middle');
    if (m.note) b += t(mid, y + 18, m.note, 'small', 'middle');
  });
  if (note) b += rect(40, bottom - 70, w - 80, 60, 'note', 10) + t(56, bottom - 38, note, 'small');
  return svgDoc(w, h, title, 'Secuencia UML', b);
}

function secuenciaCrearReporte() {
  const actors = ['Estudiante / Administrativo', 'ReportDamageScreen', 'Conectividad', 'Firebase Storage', 'Firestore', 'enviarPushNotificacion', 'FCM / APNs'];
  const msgs = [
    { from: 0, to: 1, label: 'completa formulario + foto obligatoria' },
    { from: 1, to: 2, label: 'verifica conexión', note: 'bloquea si no hay internet' },
    { from: 1, to: 3, label: 'sube foto.jpg', note: '<2 MB · image/*' },
    { from: 3, to: 1, label: 'storagePath + downloadUrl', dashed: true },
    { from: 1, to: 4, label: 'WriteBatch atómico', note: 'reports + historial _inicial + media/foto + notifications _creado' },
    { from: 4, to: 1, label: 'reportId · Reporte enviado', dashed: true },
    { from: 4, to: 5, label: 'onDocumentCreated', note: 'notifications/{notifId}' },
    { from: 5, to: 6, label: 'sendEachForMulticast', note: 'uidDestino/destinoRol · fcmToken' },
    { from: 6, to: 0, label: 'notificación del sistema', dashed: true },
  ];
  return seqDoc(1800, 980, 'REPCAMPUSOFT — Secuencia: crear reporte', actors, msgs,
    'Las reglas Firestore exigen uid==auth.uid, correoAutor==token.email, estado==Pendiente, tieneFoto y existsAfter(media/foto). El batch es atómico.');
}

function secuenciaCambiarEstado() {
  const actors = ['Mantenimiento', 'ManageReportScreen', 'FirebaseReporteRepository', 'Firebase Storage', 'Firestore', 'enviarPushNotificacion', 'FCM / APNs', 'Autor del reporte'];
  const msgs = [
    { from: 0, to: 1, label: 'abre reporte' },
    { from: 1, to: 2, label: 'tomarReporte', note: 'si sin asignar · no cambia estado' },
    { from: 2, to: 4, label: 'transacción asignadoA=uid', dashed: true },
    { from: 1, to: 2, label: 'cambiarEstado', note: 'siguiente estado + observación?' },
    { from: 2, to: 2, label: 'valida transicionesPermitidas', note: 'P→ER · ER→EP · EP→S' },
    { from: 2, to: 3, label: 'sube solucion.jpg si Solucionado', note: 'evidencia obligatoria' },
    { from: 3, to: 2, label: 'media/solucion', dashed: true },
    { from: 2, to: 4, label: 'transacción atómica', note: 'estado + historial + notificación + evidencia' },
    { from: 4, to: 5, label: 'onDocumentCreated', dashed: true },
    { from: 5, to: 6, label: 'push', dashed: true },
    { from: 6, to: 7, label: 'Reporte en revisión / proceso / solucionado', dashed: true },
  ];
  return seqDoc(1900, 1080, 'REPCAMPUSOFT — Secuencia: tomar y cambiar estado', actors, msgs,
    'Solo mantenimiento asignado puede cambiar; administrativo tiene reglas pero no interfaz; superadministrador es solo lectura.');
}

// ---------- 6. Estados ----------
function diagramaEstados() {
  const W = 1500, H = 820;
  let b = '';
  const states = [
    { x: 90, y: 260, name: 'Pendiente', sub: 'estado inicial' },
    { x: 460, y: 260, name: 'En revisión', sub: 'Firestore: En revision' },
    { x: 830, y: 260, name: 'En proceso', sub: 'reparación solicitada' },
    { x: 1200, y: 260, name: 'Solucionado', sub: 'final · evidencia' },
  ];
  b += `<circle cx="60" cy="330" r="14" fill="#111111"/>`;
  states.forEach((s) => {
    b += rect(s.x, s.y, 240, 140, 'state') + t(s.x + 120, s.y + 60, s.name, 'head', 'middle') + t(s.x + 120, s.y + 88, s.sub, 'small', 'middle');
  });
  b += line(74, 330, 90, 330);
  b += `<path d="M330,330 L460,330" class="edge" marker-end="url(#arrow)"/>` + t(395, 310, 'En revisión', 'small', 'middle');
  b += `<path d="M700,330 L830,330" class="edge" marker-end="url(#arrow)"/>` + t(765, 310, 'En proceso', 'small', 'middle');
  b += `<path d="M1070,330 L1200,330" class="edge" marker-end="url(#arrow)"/>` + t(1135, 300, 'Solucionado', 'small', 'middle') + t(1135, 320, '+ foto obligatoria', 'small', 'middle');
  b += rect(430, 560, 640, 130, 'note', 10) + t(450, 596, 'No hay retroceso, saltos ni reapertura.', 'label')
    + t(450, 624, 'Pendiente→Pendiente solo es historial inicial, no transición de estado.', 'small')
    + t(450, 652, 'Tomar reporte no cambia el estado; Solucionado es final.', 'small');
  b += rect(90, 560, 300, 130, 'note', 10) + t(108, 596, 'Observación opcional', 'small') + t(108, 622, 'observacionAdmin', 'small') + t(108, 648, 'historial.observacion', 'small');
  b += rect(1110, 560, 300, 130, 'note', 10) + t(1128, 596, 'media/solucion', 'small') + t(1128, 622, 'tieneEvidenciaSolucion', 'small') + t(1128, 648, 'encargado registrado', 'small');
  return svgDoc(W, H, 'REPCAMPUSOFT — Diagrama de estados del reporte', 'Matriz transicionesPermitidas + firestore.rules', b);
}

// ---------- 7. Notificaciones ----------
function diagramaNotificaciones() {
  const W = 1900, H = 1150;
  let b = '';
  b += rect(60, 130, 430, 260, 'box') + t(275, 170, 'Eventos', 'head', 'middle');
  const events = [
    ['creado', 'reporte nuevo', 'destinoRol=administrativo'],
    ['en_revision', 'En revisión', 'uidDestino=autor'],
    ['en_proceso', 'En proceso', 'uidDestino=autor'],
    ['solucionado', 'Solucionado', 'uidDestino=autor'],
    ['falla', 'Nueva falla de la app', 'destinoRol=superadministrador'],
  ];
  events.forEach(([e, title, dest], i) => {
    const y = 200 + i * 38;
    b += t(80, y, `${e} · ${title}`, 'small') + t(250, y, dest, 'small');
  });
  b += rect(570, 130, 420, 260, 'service') + t(780, 170, 'notifications/{id}', 'head', 'middle')
    + t(590, 210, 'tipo reporte|administrativo|sistema', 'small') + t(590, 236, 'titulo · mensaje', 'small')
    + t(590, 262, 'reportId? · fallaId? · evento?', 'small') + t(590, 288, 'uidDestino XOR destinoRol', 'small')
    + t(590, 314, 'autorUid · creadoEn', 'small') + t(590, 340, 'update/delete = false', 'small');
  b += rect(1070, 130, 430, 260, 'firebase') + t(1285, 170, 'enviarPushNotificacion', 'head', 'middle')
    + t(1090, 210, 'onDocumentCreated · Node 22', 'small') + t(1090, 236, 'región us-central1', 'small')
    + t(1090, 262, 'rolesDelDestino(administrativo)', 'small') + t(1090, 288, 'administrativo+mantenimiento+superadministrador', 'small')
    + t(1090, 314, 'sendEachForMulticast', 'small') + t(1090, 340, 'canal notificaciones_repcampusoft', 'small');
  b += rect(1580, 130, 260, 260, 'service') + t(1710, 170, 'Dispositivo', 'head', 'middle')
    + t(1600, 210, 'FCM Android', 'small') + t(1600, 236, 'APNs iOS', 'small')
    + t(1600, 262, '1º plano: local', 'small') + t(1600, 288, '2º plano/cerrada: sistema', 'small')
    + t(1600, 314, 'abre detalle/gestión/fallas', 'small') + t(1600, 340, 'token FCM en users', 'small');

  b += line(490, 260, 570, 260);
  b += line(990, 260, 1070, 260);
  b += line(1500, 260, 1580, 260);

  // bandeja
  b += rect(60, 480, 860, 300, 'box') + t(490, 520, 'Bandeja in-app', 'head', 'middle');
  b += t(90, 570, 'Estudiante: uidDestino == uid', 'label');
  b += t(90, 602, 'Mantenimiento/Administrativo: destinoRol=administrativo · tipo=reporte', 'label');
  b += t(90, 634, 'Superadministrador: administrativo + superadministrador · reporte + sistema', 'label');
  b += t(90, 666, 'No recibe administrativo para administrativo sin emisor app', 'small');
  b += t(90, 698, 'Mes actual + anteriores · month selector', 'small');
  b += t(90, 730, 'leída en users/{uid}/notificacionesLeidas/{notifId}', 'small');
  // recipients
  b += rect(1000, 480, 840, 300, 'note') + t(1030, 520, 'Quién recibe', 'head');
  const recips = [
    ['persona', 'cambios de estado de sus reportes'],
    ['administrativo', 'reportes nuevos por push · reglas · sin bandeja UI admin'],
    ['mantenimiento', 'reportes nuevos · bandeja administrativo'],
    ['superadministrador', 'reportes nuevos · fallas app · bandeja administrativo+superadministrador'],
  ];
  recips.forEach(([r, what], i) => { b += t(1030, 570 + i * 46, `${r}: ${what}`, 'label'); });
  b += t(1030, 760, 'No hay notificación al tomar reporte · no hay usuario/catálogo/perfil notifications.', 'small');

  b += rect(60, 840, 1780, 170, 'note') + t(80, 878, 'Reglas', 'head')
    + t(80, 910, 'canReadNotif: uidDestino == auth.uid OR (canManageReports && destinoRol=administrativo) OR (isSuperadministrador && destinoRol in [administrativo,superadministrador])', 'label')
    + t(80, 942, 'notificacionesLeidas propia · canReadNotif · no delete', 'label')
    + t(80, 974, 'Limpieza de tokens FCM inválidos en Cloud Function; token se borra al cerrar sesión.', 'label');
  return svgDoc(W, H, 'REPCAMPUSOFT — Diagrama de notificaciones', 'Eventos → Firestore → Cloud Function → FCM/APNs → bandeja', b);
}

// ---------- 8. Despliegue ----------
function diagramaDespliegue() {
  const W = 1800, H = 1000;
  let b = '';
  b += rect(60, 140, 460, 200, 'actor') + t(290, 185, 'Clientes', 'head', 'middle')
    + t(290, 220, 'Android 7.0+ (API 24)', 'small', 'middle') + t(290, 246, 'iOS 15.0+', 'small', 'middle') + t(290, 272, 'no web', 'small', 'middle');
  b += rect(620, 140, 520, 200, 'component') + t(880, 185, 'REPCAMPUSOFT', 'head', 'middle')
    + t(880, 220, 'Flutter 1.0.0+1', 'small', 'middle') + t(880, 246, 'applicationId/bundle co.edu.uts.repcampusoft', 'small', 'middle') + t(880, 272, 'Flutter 3.47.3 · Dart 3.13.3', 'small', 'middle');
  b += rect(1220, 140, 500, 200, 'firebase') + t(1470, 185, 'Firebase repcampusoft', 'head', 'middle')
    + t(1470, 220, 'Authentication · Firestore · Storage', 'small', 'middle') + t(1470, 246, 'Cloud Messaging', 'small', 'middle') + t(1470, 272, 'firestore.rules · storage.rules', 'small', 'middle');
  b += line(520, 240, 620, 240); b += line(1140, 240, 1220, 240);

  const nodes = [
    ['Firebase Authentication', 'correo/contraseña · Google'],
    ['Cloud Firestore', 'users/reports/notifications/...'],
    ['Firebase Storage', 'reports/{uid}/{id}/foto.jpg|solucion.jpg'],
    ['Cloud Functions', 'Node 22 · us-central1 · enviarPushNotificacion'],
    ['FCM / APNs', 'Android · iOS'],
  ];
  nodes.forEach(([name, sub], i) => {
    const x = 90 + i * 330, y = 460;
    b += rect(x, y, 300, 120, 'service') + t(x + 150, y + 42, name, 'head', 'middle') + t(x + 150, y + 72, sub, 'small', 'middle');
    b += `<path d="M${880},${340} L${880},${430} L${x + 150},${430} L${x + 150},${460}" class="edgeDashed"/>`;
  });

  b += rect(60, 660, 520, 220, 'note') + t(90, 700, 'CI / artefactos', 'head')
    + t(90, 740, '.github/workflows/ios-ipa-build.yml', 'label') + t(90, 774, 'GitHub Actions · Flutter 3.47.3 · no codesign', 'small')
    + t(90, 808, 'codemagic.yaml · workflow ios-unsigned', 'label') + t(90, 842, 'mac_mini_m2 · CocoaPods · SPM off', 'small')
    + t(90, 876, 'REPCAMPUSOFT-unsigned.ipa', 'label');
  b += rect(620, 660, 520, 220, 'note') + t(650, 700, 'No consta', 'head')
    + t(650, 740, 'Plan Firebase Spark/Blaze', 'label') + t(650, 774, 'Deploy real de rules/functions', 'small')
    + t(650, 808, 'APNs .p8 · key id · team id', 'label') + t(650, 842, 'Firma iOS / provisioning', 'small')
    + t(650, 876, 'Workflow Android CI', 'label');
  b += rect(1180, 660, 560, 220, 'note') + t(1210, 700, 'Seguridad', 'head')
    + t(1210, 740, 'No subir google-services / GoogleService-Info extra', 'label') + t(1210, 774, 'No subir .p8/.p12/.mobileprovision/firebase-adminsdk', 'small')
    + t(1210, 808, 'No subir .env · no datos personales', 'label') + t(1210, 842, 'firestore.rules + storage.rules obligatorios', 'small')
    + t(1210, 876, 'Release Android firmado debug key', 'label');
  return svgDoc(W, H, 'REPCAMPUSOFT — Diagrama de despliegue', 'Mobile · Firebase · CI', b);
}

// ---------- emitir ----------
const diagramas = {
  'componentes-repcampusoft': diagramaComponentes(),
  'diagrama-clases-repcampusoft': diagramaDominio(),
  'modelo-datos-firestore-repcampusoft': modeloDatos(),
  'secuencia-crear-reporte': secuenciaCrearReporte(),
  'secuencia-tomar-cambiar-estado': secuenciaCambiarEstado(),
  'diagrama-estados-reporte': diagramaEstados(),
  'diagrama-notificaciones': diagramaNotificaciones(),
  'diagrama-despliegue': diagramaDespliegue(),
};

function renderPng(name, svg, w, h) {
  const svgPath = path.join(OUT, name + '.svg');
  fs.writeFileSync(svgPath, svg, 'utf8');
  // Extraer dimensiones de viewBox si no se pasa.
  const m = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const W = w || Number(m[1]), H = h || Number(m[2]);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff}svg{display:block}</style></head><body>${svg}</body></html>`;
  const htmlPath = path.join(TMP, name + '.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  try {
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${W},${H}`,
      `--screenshot=${path.join(OUT, name + '.png')}`,
      'file:///' + htmlPath.replace(/\\/g, '/'),
    ], { stdio: 'ignore' });
  } catch (e) {
    console.error('No se pudo rasterizar PNG para ' + name + ': ' + e.message);
  }
}

for (const [name, svg] of Object.entries(diagramas)) renderPng(name, svg);
console.log('Generados ' + Object.keys(diagramas).length + ' diagramas en ' + OUT);
