/**
 * REPCAMPUSOFT - Notificaciones push.
 *
 * Trazabilidad (ver docs/arquitectura.md §8.2):
 * - Reporte nuevo (estudiante o administrativo) → `notifications/{id}_creado`
 *   con `destinoRol: "administrativo"` (nombre histórico del buzón de
 *   gestión) → push SOLO a mantenimiento y superadministrador.
 * - Cambio de estado (mantenimiento asignado) → `notifications/{id}_{evento}`
 *   con `uidDestino` = autor → push SOLO al autor del reporte.
 * - Falla de la app → `notifications/{fallaId}_falla` con
 *   `destinoRol: "superadministrador"` → push SOLO al superadministrador.
 *
 * El texto del push de reportes se arma aquí con `textos.js` (las mismas
 * plantillas de la app), así todos reciben el mismo mensaje correcto aunque el
 * documento lo haya creado una versión vieja de la app.
 */
const { onDocumentCreated, onDocumentWritten } = require("firebase-functions/v2/firestore");
const { setGlobalOptions } = require("firebase-functions/v2");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const textos = require("./textos");

initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 10 });

const CANAL_ANDROID = "notificaciones_repcampusoft";

/**
 * Roles que reciben el buzón de gestión (`destinoRol: "administrativo"`, nombre
 * histórico). El rol administrativo NO lo recibe: tiene los mismos permisos que
 * el estudiante y solo le llegan las notificaciones de sus propios reportes.
 */
function rolesDelDestino(destinoRol) {
  if (destinoRol === "administrativo") {
    return ["mantenimiento", "superadministrador"];
  }
  return [destinoRol];
}

/** Reúne los tokens FCM de los destinatarios de la notificación. */
async function tokensDestino(db, data) {
  const tokens = new Set();

  if (data.uidDestino) {
    // Cambio de estado: solo el autor del reporte (si su cuenta sigue activa).
    const snap = await db.doc(`users/${data.uidDestino}`).get();
    const token = snap.get("fcmToken");
    if (token && snap.get("activo") !== false) tokens.add(token);
    return tokens;
  }

  if (data.destinoRol) {
    const roles = rolesDelDestino(data.destinoRol);
    const snap = await db.collection("users").where("rol", "in", roles).get();
    snap.forEach((doc) => {
      // Nunca se notifica al propio autor del evento.
      if (doc.id === data.autorUid) return;
      if (doc.get("activo") === false) return;
      const token = doc.get("fcmToken");
      if (token) tokens.add(token);
    });

    // Defensa extra: si el token del autor quedó copiado en otro perfil (un
    // celular compartido), no se le envía al autor el aviso de gestión.
    if (data.autorUid) {
      const autor = await db.doc(`users/${data.autorUid}`).get();
      const tokenAutor = autor.get("fcmToken");
      if (tokenAutor) tokens.delete(tokenAutor);
    }
  }

  return tokens;
}

/** Ubicación legible del reporte (igual que `construirUbicacionTexto`). */
function ubicacionDe(reporte) {
  if (reporte.ubicacionTexto) return reporte.ubicacionTexto;
  const partes = [];
  if (reporte.tipoUbicacion === "zona_exterior") partes.push("Zona exterior");
  for (const campo of ["edificio", "piso"]) {
    const valor = String(reporte[campo] || "").trim();
    if (valor) partes.push(valor);
  }
  const espacio = String(
    reporte.espacio || (reporte.salon ? `Salón ${reporte.salon}` : "")
  ).trim();
  if (espacio) partes.push(espacio);
  return partes.join(" · ");
}

/**
 * Título y cuerpo del push. Para reportes se arma con las plantillas
 * oficiales; si falta información se usa el texto guardado, corregido.
 */
async function textoDelPush(db, data) {
  const guardado = {
    title: textos.corregirTexto(data.titulo || "REPCAMPUSOFT"),
    body: textos.corregirTexto(data.mensaje || ""),
  };
  if (data.tipo !== "reporte" || !data.reportId) return guardado;

  const snap = await db.doc(`reports/${data.reportId}`).get();
  if (!snap.exists) return guardado;
  const reporte = snap.data() || {};
  const tipoDano = reporte.tipoDano;
  const ubicacion = ubicacionDe(reporte);
  if (!tipoDano || !ubicacion) return guardado;

  if (data.evento === "creado") {
    return {
      title: textos.TITULO_NUEVO_REPORTE,
      body: textos.mensajeNuevoReporte(tipoDano, ubicacion),
    };
  }
  if (data.estadoNuevo) {
    // La observación solo corresponde si el reporte sigue en ese estado.
    const observacion =
      reporte.estado === data.estadoNuevo ? reporte.observacionAdmin : "";
    return {
      title: textos.tituloCambioEstado(data.estadoNuevo),
      body: textos.mensajeCambioEstado(
        data.estadoNuevo,
        tipoDano,
        ubicacion,
        observacion
      ),
    };
  }
  return guardado;
}

/** Borra los tokens que FCM reportó como inválidos. */
async function limpiarTokensInvalidos(db, tokensInvalidos) {
  if (tokensInvalidos.length === 0) return;
  for (let i = 0; i < tokensInvalidos.length; i += 30) {
    const lote = tokensInvalidos.slice(i, i + 30);
    const snap = await db
      .collection("users")
      .where("fcmToken", "in", lote)
      .get();
    await Promise.all(snap.docs.map((doc) => doc.ref.update({ fcmToken: null })));
  }
}

exports.enviarPushNotificacion = onDocumentCreated(
  "notifications/{notifId}",
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const data = snap.data() || {};
    const db = getFirestore();
    const tokens = await tokensDestino(db, data);
    if (tokens.size === 0) {
      console.log(`Sin tokens para ${event.params.notifId}`);
      return;
    }

    const listaTokens = [...tokens];
    const mensaje = {
      tokens: listaTokens,
      notification: await textoDelPush(db, data),
      data: {
        notifId: String(event.params.notifId),
        tipo: String(data.tipo || ""),
        evento: String(data.evento || ""),
        reportId: String(data.reportId || ""),
        fallaId: String(data.fallaId || ""),
      },
      android: {
        priority: "high",
        notification: {
          channelId: CANAL_ANDROID,
          sound: "default",
        },
      },
      apns: {
        payload: { aps: { sound: "default" } },
      },
    };

    const respuesta = await getMessaging().sendEachForMulticast(mensaje);

    const invalidos = [];
    respuesta.responses.forEach((r, i) => {
      if (!r.success) {
        const codigo = (r.error && r.error.code) || "";
        if (
          codigo.includes("registration-token-not-registered") ||
          codigo.includes("invalid-argument") ||
          codigo.includes("invalid-registration-token")
        ) {
          invalidos.push(listaTokens[i]);
        }
      }
    });
    await limpiarTokensInvalidos(db, invalidos);

    console.log(
      `Push ${event.params.notifId}: ${respuesta.successCount} enviados, ` +
        `${respuesta.failureCount} fallidos`
    );
  }
);

/**
 * Un token FCM identifica UN celular y debe pertenecer a UNA sola cuenta.
 * Cuando un usuario guarda su token, se quita de cualquier otro perfil que lo
 * conserve (p. ej. otra cuenta que usó el mismo celular sin cerrar sesión, o
 * datos anteriores a la corrección del cierre de sesión). Así un estudiante
 * nunca recibe los push de mantenimiento ni al revés.
 */
exports.deduplicarTokenFcm = onDocumentWritten("users/{uid}", async (event) => {
  const antes = event.data && event.data.before.exists
    ? event.data.before.get("fcmToken")
    : null;
  const despues = event.data && event.data.after.exists
    ? event.data.after.get("fcmToken")
    : null;
  if (!despues || despues === antes) return;

  const db = getFirestore();
  const snap = await db
    .collection("users")
    .where("fcmToken", "==", despues)
    .get();
  const otros = snap.docs.filter((doc) => doc.id !== event.params.uid);
  await Promise.all(otros.map((doc) => doc.ref.update({ fcmToken: null })));
  if (otros.length > 0) {
    console.log(
      `Token de ${event.params.uid} retirado de ${otros.length} perfil(es)`
    );
  }
});
