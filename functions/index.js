/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const {onSchedule} = require("firebase-functions/v2/scheduler");
const logger = require("firebase-functions/logger");
const {onRequest} = require("firebase-functions/v2/https");
const nodemailer = require("nodemailer");
const cors = require("cors")({origin: true});

// Firebase Admin y secretos desde config module
const {
  admin,
  TWILIO_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_PHONE,
  GMAIL_USER,
  GMAIL_PASS,
} = require("./config");

// Lazy helpers: defineSecret values solo disponibles dentro de handlers
function getTransporter() {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: GMAIL_USER.value(),
      pass: GMAIL_PASS.value(),
    },
  });
}

function getTwilioClient() {
  return require("twilio")(TWILIO_SID.value(), TWILIO_AUTH_TOKEN.value());
}

/**
 * Función helper para validar token de Firebase Auth
 * Verifica si el token fue revocado (checkRevoked: true)
 * @param {Object} req - Request object
 * @return {Promise<Object>} Decoded token si es válido
 * @throws {Error} Si el token es inválido o revocado
 */
async function validarTokenBackend(req) {
  logger.info("🔍 [LOGIN] Iniciando validación de token...");
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    logger.warn("⚠️ [LOGIN] Token no encontrado en header Authorization");
    throw new Error("Token de autenticación requerido");
  }

  const idToken = authHeader.split("Bearer ")[1];
  logger.info("🔍 [LOGIN] Token encontrado, verificando...");

  try {
    // Verificar token con checkRevoked: true para detectar tokens revocados
    const decodedToken = await admin.auth()
        .verifyIdToken(idToken, true);

    logger.info(
        `✅ [LOGIN] Token válido para usuario: ${decodedToken.email} ` +
        `(UID: ${decodedToken.uid})`,
    );

    // Verificar también si el usuario está deshabilitado
    const userRecord = await admin.auth().getUser(decodedToken.uid);

    if (userRecord.disabled) {
      logger.warn(
          `⚠️ [LOGIN] Usuario deshabilitado: ${decodedToken.email} ` +
          `(UID: ${decodedToken.uid})`,
      );
      throw new Error("Usuario deshabilitado");
    }

    logger.info(
        `✅ [LOGIN] Usuario activo: ${decodedToken.email} ` +
        `(UID: ${decodedToken.uid})`,
    );
    return decodedToken;
  } catch (error) {
    if (error.code === "auth/id-token-revoked") {
      logger.error(
          `❌ [LOGIN] Token revocado para usuario: ` +
          `${error.uid || "desconocido"}`,
      );
    } else if (error.code === "auth/argument-error") {
      logger.error("❌ [LOGIN] Token inválido o malformado");
    } else {
      logger.error(`❌ [LOGIN] Error al validar token: ${error.message}`);
    }
    throw error;
  }
}


// Función programada que se ejecuta todos los domingos a las 11:00PM
// Actualiza los jugadores de la clase de manera automatica
exports.numeroJugadores = onSchedule({
  schedule: "0 20 */2 * *",
  timeZone: "America/Mexico_City",
}, async (event) => {
  try {
    const academias = await admin.firestore().collection("Academias").get();

    if (academias.empty) {
      logger.info("No hay academias registrados. 6");
      return;
    }

    for (const academia of academias.docs) {
      console.log(academia.id + " ********************* ");

      const clases = await admin.firestore()
          .collection("Academias")
          .doc(academia.id)
          .collection("Clases")
          .get();

      if (clases.empty) {
        logger.info("No hay clases registradas. 6");
        continue;
      }

      for (const clase of clases.docs) {
        if (clase.id.split("-").length === 1) {
          const jugadores = await admin.firestore()
              .collection("Academias")
              .doc(academia.id)
              .collection("Jugador")
              .where("clases_jugador", "array-contains", clase.id)
              .get();

          if (jugadores.empty) {
            logger.info("No hay jugadores registrados en " + clase.id + ". 6");
            continue;
          }

          // Actualizamos la clase con el numero de jugadores real
          await admin.firestore()
              .collection("Academias")
              .doc(academia.id)
              .collection("Clases")
              .doc(clase.id)
              .update({
                numero_jugadores: jugadores.docs.length,
              }).then((success) => {
                console.log(clase.id + " - ACTUALIZADA");
              }).catch((error) => {
                console.log("ERROR EN - " + clase.id);
              });
        }
      }
    }
  } catch (error) {
    logger.error("Error al obtener los usuarios:", error);
  }
});

// Función programada que se ejecuta todos los domingos a las 11:00PM
// Actualiza las clases muestra de cada clase
exports.numeroMuestras = onSchedule({
  schedule: "0 19 */2 * *",
  timeZone: "America/Mexico_City",
}, async (event) => {
  try {
    const academias = await admin.firestore().collection("Academias").get();

    if (academias.empty) {
      logger.info("No hay academias registradas.");
      return;
    }

    for (const academia of academias.docs) {
      console.log(academia.id + " ********************* ");

      // Obtenemos las clases muestra que tiene cada acdemia
      const clasesMuestra = await admin.firestore().collection("ClaseMuestra")
          .where("academia", "==", academia.id)
          .where("asistio", "==", false)
          .where("checked", "==", false)
          .get();

      if (clasesMuestra.empty) {
        logger.info("No hay clases muestra registradas.");
        continue;
      }

      const jugadores = [];

      for (const clase of clasesMuestra.docs) {
        jugadores.push(clase.data());
      }

      const jugadoresAgrupados = jugadores.reduce((acc, item) => {
        const key = item.id_clase;

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(item);
        return acc;
      }, {});

      const arregloJugadores = Object.entries(jugadoresAgrupados)
          .map(([idClase, items]) => ({
            idClase,
            items,
          }));

      for (const jugador of arregloJugadores) {
        console.log(jugador.idClase + " -> " + jugador.items.length);
      }

      // Una vez obtenidas las clases muestra, reiniciamos todas a 0
      const clases = await admin.firestore().collection("Academias")
          .doc(academia.id)
          .collection("Clases")
          .get();

      if (clases.empty) {
        logger.info("No hay clases registradas.");
        continue;
      }

      for (const clase of clases.docs) {
        if (clase.id.split("-").length === 1) {
          await admin.firestore().collection("Academias")
              .doc(academia.id)
              .collection("Clases")
              .doc(clase.id)
              .update({
                clases_muestra: 0,
              }).then((success) => {
                console.log(clase.id + " -> SUCCESS");
              }).catch((error) => {
                logger.info("No hay clases registradas.");
              });
        }
      }

      console.log("* ACTUALIZACION DE LAS CLASES MUESTRA *");

      // Una vez reiniciadas, ahora actualizamos las clases reales
      for (const jugador of arregloJugadores) {
        await admin.firestore().collection("Academias")
            .doc(academia.id)
            .collection("Clases")
            .doc(jugador.idClase)
            .update({
              clases_muestra: jugador.items.length,
            }).then((success) => {
              console.log(jugador.idClase + " -> SUCCESS");
            }).catch((error) => {
              logger.info("Error al actualizar clase.");
            });
      }
    }
  } catch (error) {
    logger.error("Error al obtener las clases muestra:", error);
  }
});

/**
 * Convierte una fecha en formato "yyyy-mm-dd"
 * por ejemplo: "lunes 13 de mayo del 2025".
 *
 * @param {string} fechaISO - La fecha en formato "yyyy-mm-dd".
 * @return {string} La fecha en formato natural en español
 */
function fechaANatural(fechaISO) {
  const diasSemana = [
    "Domingo", "Lunes", "Martes", "Miércoles",
    "Jueves", "Viernes", "Sábado",
  ];
  const meses = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre",
    "Diciembre",
  ];

  const partes = fechaISO.split("-");
  if (partes.length !== 3) return "Fecha inválida";

  const [anio, mes, dia] = partes;
  const fechaNormalizada =
  `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
  const fecha = new Date(fechaNormalizada);

  if (isNaN(fecha.getTime())) return "Fecha inválida";

  const diaSemana = diasSemana[fecha.getDay()];
  const diaNumero = fecha.getDate();
  const mesNombre = meses[fecha.getMonth()];
  const anioNumero = fecha.getFullYear();

  return `${diaSemana} ${diaNumero} de ${mesNombre} del ${anioNumero}`;
}

// Funcion que envia el correo electronico
// También puede usarse para validar sesión si se llama con
// { validarSesion: true }
exports.correo = onRequest({secrets: [GMAIL_USER, GMAIL_PASS]}, async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      // Validar token (rechaza tokens revocados)
      let decodedToken;
      try {
        decodedToken = await validarTokenBackend(req);
      } catch (authError) {
        return res.status(401).json({
          success: false,
          sesionValida: false,
          debeCerrarSesion: true,
          message: "Sesión inválida o revocada. " +
              "Por favor, inicia sesión nuevamente",
          error: authError.message,
        });
      }

      const data = req.body;

      // Si solo se quiere validar la sesión, retornar éxito
      if (data.validarSesion === true) {
        return res.status(200).json({
          success: true,
          sesionValida: true,
          debeCerrarSesion: false,
          usuario: {
            uid: decodedToken.uid,
            email: decodedToken.email,
          },
        });
      }

      if (!data.correo) {
        return res.status(400)
            .send("Faltan campos obligatorios (email, mensaje).");
      }

      let nombreAcademia = "";

      try {
        await admin.firestore().collection("Academias")
            .where("administrador", "==", data.academia)
            .get().then((success) => {
              nombreAcademia = success.docs[0].data().nombre_academia;
            }).catch((error) => {
              logger.info("ERROR: ", error);
              nombreAcademia = "";
            });
      } catch (error) {
        logger.info("ERROR: ", error);
        nombreAcademia = "";
      }

      const mailOptions = {
        from: `Tenista <${GMAIL_USER.value()}>`,
        to: data.correo,
        subject: "CLASE MUESTRA",
        html: `
          <div style="
              font-family: Arial, sans-serif;
              text-align: center;
              background-color: #f9f9f9;
              padding: 40px;
            "
          >
            <div style="
                background-color: #ffffff;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                display: inline-block;
              "
            >
              <h2 style="
                  color: #333333;
                "
              >
                Hola ${data.nombre} 👋
              </h2>
              <hr style="
                  margin: 30px 0;
                  border: none;
                  border-top: 1px solid #eeeeee;
                "
              />
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                ¡Gracias por agendar tu clase muestra con nosotros! 🎉
                Estamos emocionados de que te animes a vivir la
                experiencia del tenis 🎾
                Prepárate para moverte, conectar y liberar toda tu energía ⚡
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Estamos emocionados de que te animes a vivir la
                experiencia del tenis 🎾
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Prepárate para moverte, conectar y liberar toda tu energía ⚡
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🗓️ <span style="font-weight: bold;">
                      Clase confirmada:
                    </span>
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                📅 Fecha: ${fechaANatural(data.fecha_clase)}
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🕒 Hora: ${data.dias_clase[0].de}:00 a ${data.dias_clase[0].a}:00
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                📍 Ubicación: ${data.nombre_sede || nombreAcademia}
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                👨‍🏫 Profesor: ${data.nombre_profesor}
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🔔 Recomendaciones:
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                👕 Ropa deportiva
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                👟 Tenis deportivos
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🧢 Gorra
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                💧 Agua
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🎾 Raqueta (si no tienes, te prestamos una)
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                ¡Nos vemos pronto en la cancha! 🙌🎾
              </p>
            </div>
          </div>
        `,
      };

      await getTransporter().sendMail(mailOptions)
          .then((success) => {
            logger.info("Correo enviado:", success.response);
            return res.status(200).send("Correo enviado con éxito");
          })
          .catch((error) => {
            logger.error("ERROR AL ENVIAR CORREO:", error);
            return res.status(500).send("Error al enviar correo");
          });
    } catch (error) {
      logger.error("Error inesperado:", error);
      return res.status(500).send("Error inesperado en el servidor");
    }
  });
});

// Funcion que envia el correo electronico de bienvenida, junto con los terminos
exports.correoBienvenida = onRequest({secrets: [GMAIL_USER, GMAIL_PASS]}, async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      // Validar token (rechaza tokens revocados)
      try {
        await validarTokenBackend(req);
      } catch (authError) {
        return res.status(401).json({
          success: false,
          message: "Sesión inválida o revocada. " +
              "Por favor, inicia sesión nuevamente",
          error: authError.message,
        });
      }

      const data = req.body;

      if (!data.correo) {
        return res.status(400)
            .send("Faltan campos obligatorios (email, mensaje).");
      }

      let nombreAcademia = "";

      if (data.academia) {
        try {
          await admin.firestore().collection("Academias")
              .where("administrador", "==", data.academia)
              .get().then((success) => {
                nombreAcademia = success.docs[0].data().nombre_academia;
              }).catch((error) => {
                logger.info("ERROR: ", error);
                nombreAcademia = "";
              });
        } catch (error) {
          logger.info("ERROR: ", error);
          nombreAcademia = "";
        }
      }

      const mailOptions = {
        from: `Tenista <${GMAIL_USER.value()}>`,
        to: data.correo,
        subject: "BIENVENIDA",
        html: `
          <div style="
              font-family: Arial, sans-serif;
              text-align: center;
              background-color: #f9f9f9;
              padding: 40px;
            "
          >
            <div style="
                background-color: #ffffff;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                display: inline-block;
              "
            >
              <h2 style="
                  color: #333333;
                "
              >
                Hola ${data.nombre} 👋
              </h2>
              <hr style="
                  margin: 30px 0;
                  border: none;
                  border-top: 1px solid #eeeeee;
                "
              />
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                ¡Gracias por unirte a Academia Tenista! 
                Prepárate para mejorar tu juego y divertirte al máximo 🙌
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                📍 Ubicación: ${data.nombre_sede || (data.academia ? nombreAcademia :
                  "Academia Tenista")}
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🔔 Recomendaciones:
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                👕 Ropa deportiva
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                👟 Tenis deportivos
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🧢 Gorra
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                💧 Agua
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                🎾 Raqueta (si no tienes, te prestamos una)
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                ¡Nos vemos pronto en la cancha! 🙌🎾
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                  font-weight: bold;
                "
              >
                Revisa los terminos y condiciones de ${data.academia ?
                  nombreAcademia : "Academia Tenista"}
                en: https://tenistapp2000.web.app/terms
              </p>
            </div>
          </div>
        `,
      };

      await getTransporter().sendMail(mailOptions)
          .then((success) => {
            logger.info("Correo enviado:", success.response);
            return res.status(200).send("Correo enviado con éxito");
          })
          .catch((error) => {
            logger.error("ERROR AL ENVIAR CORREO:", error);
            return res.status(500).send("Error al enviar correo");
          });
    } catch (error) {
      logger.error("Error inesperado:", error);
      return res.status(500).send("Error inesperado en el servidor");
    }
  });
});

/**
 * Calcula cuántos días han pasado desde una fecha hasta hoy.
 *
 * @param {string} fechaISO - Fecha en formato "yyyy-mm-dd".
 * @return {number} Días transcurridos desde la fecha proporcionada.
 */
function diasDesdeFecha(fechaISO) {
  const [year, month, day] = fechaISO.split("-").map(Number);

  // Crear fecha local sin ambigüedad de zona horaria
  const fechaInicial = new Date(year, month - 1, day); // Mes empieza en 0
  const hoy = new Date();

  // Resetear las horas para comparar solo fechas
  fechaInicial.setHours(0, 0, 0, 0);
  hoy.setHours(0, 0, 0, 0);

  const diferenciaMs = hoy - fechaInicial;
  const dias = Math.floor(diferenciaMs / (1000 * 60 * 60 * 24));

  return dias;
}

/**
 * Calcula cuántos días faltan desde hoy hasta una fecha futura.
 *
 * @param {string} fechaISO - Fecha en formato "yyyy-mm-dd".
 * @return {number} Días restantes hasta la fecha proporcionada
 * (Puede ser negativo si ya paso)
 */
function diasHastaFecha(fechaISO) {
  const [year, month, day] = fechaISO.split("-").map(Number);

  // Crear fecha destino y fecha actual sin horas
  const fechaObjetivo = new Date(year, month - 1, day);
  const hoy = new Date();

  fechaObjetivo.setHours(0, 0, 0, 0);
  hoy.setHours(0, 0, 0, 0);

  const diferenciaMs = fechaObjetivo - hoy;
  const dias = Math.floor(diferenciaMs / (1000 * 60 * 60 * 24));

  return dias;
}

/**
 * Obtiene la fecha ctual en formato "yyy-mm-dd"
 * @return {date} la fecha actual
 */
function getCurrentDate() {
  const options = {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  };
  const parts = new Intl.DateTimeFormat("en-CA", options)
      .formatToParts(new Date());

  const year = parts.find((p) => p.type === "year").value;
  const month = parts.find((p) => p.type === "month").value;
  const day = parts.find((p) => p.type === "day").value;

  return `${year}-${month}-${day}`;
}

exports.funnelProximas = onSchedule({
  schedule: "0 21 * * *",
  timeZone: "America/Mexico_City",
  secrets: [GMAIL_USER, GMAIL_PASS],
}, async (event) => {
  // Primero vamos a obtener las clases que estan agendadas
  // para mandarles un mensaje en caso de que falte un dia para su clase
  try {
    const muestras = await admin.firestore().collection("ClaseMuestra")
        .where("checked", "==", false)
        .where("asistio", "==", false)
        .get();

    if (muestras.empty) {
      logger.info("No hay clases muestra proximas.");
      return;
    }

    // Empezamos con las clases que estan por suceder
    for (const clase of muestras.docs) {
      setTimeout(async () => {
        const dias = diasHastaFecha(clase.data().fecha_clase)+1;

        if (dias > 0) {
          if (dias === 1) {
            let nombreAcademia = "";

            try {
              await admin.firestore().collection("Academias")
                  .where("administrador", "==", clase.data().academia)
                  .get().then((success) => {
                    nombreAcademia = success.docs[0].data().nombre_academia;
                  }).catch((error) => {
                    logger.info("ERROR: ", error);
                    nombreAcademia = "";
                  });
            } catch (error) {
              logger.info("ERROR: ", error);
              nombreAcademia = "";
            }

            logger.info(" ******************** ");
            logger.info(clase.id, clase.data().fecha_clase, dias);

            const mailOptions = {
              from: `Tenista <${GMAIL_USER.value()}>`,
              to: clase.data().correo,
              subject: "CLASE MUESTRA",
              html: `
                <div style="
                    font-family: Arial, sans-serif;
                    text-align: center;
                    background-color: #f9f9f9;
                    padding: 40px;
                  "
                >
                  <div style="
                      background-color: #ffffff;
                      padding: 30px;
                      border-radius: 10px;
                      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                      display: inline-block;
                    "
                  >
                    <h2 style="
                        color: #333333;
                      "
                    >
                      Hola ${clase.data().nombre} 👋
                      ¡Tu clase muestra es mañana! 🔔
                    </h2>
                    <hr style="
                        margin: 30px 0;
                        border: none;
                        border-top: 1px solid #eeeeee;
                      " 
                    />
                    <p style="
                        font-size: 14px;
                        color: #999999;
                      "
                    >
                      Solo te recordamos que ya tienes agendada tu
                      clase de tenis y estamos listos para recibirte
                      con toda la energía 😃
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                        font-weight: bold;
                      "
                    >
                      📅 Fecha: ${fechaANatural(clase.data().fecha_clase)}
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                        font-weight: bold;
                      "
                    >
                      🕒 Hora: ${clase.data().dias_clase[0].de}:00 a 
                      ${clase.data().dias_clase[0].a}:00
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                        font-weight: bold;
                      "
                    >
                      📍 Ubicación: ${clase.data().nombre_sede || nombreAcademia}
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                        font-weight: bold;
                      "
                    >
                      👨‍🏫 Profesor: ${clase.data().nombre_profesor}
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                      "
                    >
                      📌 Lleva ropa deportiva cómoda, agua, tenis
                      y muchas ganas de divertirte (Si no tienes
                      raqueta, te prestamos una)
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                      "
                    >
                      ¿No podrás asistir? No pasa nada
                    </p>
                    <p style="
                        font-size: 14px;
                        color: #999999;
                        font-weight: bold;
                      "
                    >
                      Reprograma aquí:
                    </p>
                    <a 
                      href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                      target="_blank"
                    >
                      👉 https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                    </a>
                  </div>
                </div>
              `,
            };

            await getTransporter().sendMail(mailOptions)
                .then((success) => {
                  logger.info("CORREO ENVIADO:", success.response);

                  admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .update({
                        estatus: getCurrentDate(),
                        tipo_estatus: "Mensaje de clase muestra proxima",
                      });
                })
                .catch((error) => {
                  logger.error("ERROR AL ENVIAR CORREO:", error);
                });
          }
        }
      }, 2000);
    }
  } catch (error) {
    logger.error(error);
    console.log("Un error ocurrio");
  }
});

exports.funnelNoAsistidas = onSchedule({
  schedule: "0 22 * * *",
  timeZone: "America/Mexico_City",
  secrets: [GMAIL_USER, GMAIL_PASS],
}, async (event) => {
  // Primero vamos a obtener las clases que estan agendadas
  // para mandarles un mensaje en caso de que falte un dia para su clase
  try {
    const muestras = await admin.firestore().collection("ClaseMuestra")
        .where("checked", "==", true)
        .where("asistio", "==", false)
        .get();

    if (muestras.empty) {
      logger.info("No hay clases muestra para mostrar en No Asistidas.");
      return;
    }

    // Empezamos con las clases que estan por suceder
    for (const clase of muestras.docs) {
      setTimeout(async () => {
        const dias = diasDesdeFecha(clase.data().fecha_clase);
        const numMensajes = parseInt(clase.data().mensajes);

        if (dias === 1) {
          const mailOptions = {
            from: `Tenista <${GMAIL_USER.value()}>`,
            to: clase.data().correo,
            subject: "CLASE MUESTRA",
            html: `
              <div style="
                  font-family: Arial, sans-serif;
                  text-align: center;
                  background-color: #f9f9f9;
                  padding: 40px;
                "
              >
                <div style="
                    background-color: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    display: inline-block;
                  "
                >
                  <h2 style="
                      color: #333333;
                    "
                  >
                    Hola ${clase.data().nombre} 👋
                  </h2>
                  <hr style="
                      margin: 30px 0;
                      border: none;
                      border-top: 1px solid #eeeeee;
                    "
                  />
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Ayer te esperábamos en tu clase muestra en
                    Academia Tenista 🎾

                    Sabemos que surgen imprevistos, ¡no pasa nada! 😌
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Todavía puedes reagendar tu clase totalmente gratis:
                  </p>
                  <a 
                    href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                    target="_blank"
                  >
                    👉 https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                  </a>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Escríbenos si necesitas ayuda 🙋‍♀️
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📱+52-55-4771-5700
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                      font-weight: bold;
                    "
                  >
                    ¡Nos encantaría verte pronto en la cancha! 🏟️
                  </p>
                </div>
              </div>
            `,
          };
          // Mandamos el primer mensaje de recordatorio
          await getTransporter().sendMail(mailOptions)
              .then((success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje de captura",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else if (dias === 5) {
          const mailOptions = {
            from: `Tenista <${GMAIL_USER.value()}>`,
            to: clase.data().correo,
            subject: "CLASE MUESTRA",
            html: `
              <div style="
                  font-family: Arial, sans-serif;
                  text-align: center;
                  background-color: #f9f9f9;
                  padding: 40px;
                "
              >
                <div style="
                    background-color: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    display: inline-block;
                  "
                >
                  <h2 style="
                      color: #333333;
                    "
                  >
                    Hola ${clase.data().nombre} 👋
                  </h2>
                  <hr style="
                      margin: 30px 0;
                      border: none;
                      border-top: 1px solid #eeeeee;
                    "
                  />
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Hace unos días tenías clase en Academia
                    Tenista y no pudimos verte 😢
                    ¿Sigues interesado/a en probar una clase gratis? 🎾
                    Nuestros profes 👨‍🏫 estarán encantados de recibirte
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Agenda nuevamente aquí:
                  </p>
                  <a 
                    href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                    target="_blank"
                  >
                    https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                  </a>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Escríbenos si necesitas ayuda 🙋‍♀️
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📱+52-55-4771-5700
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                      font-weight: bold;
                    "
                  >
                    ¡Nos encantaría verte pronto en la cancha! 🏟️
                  </p>
                </div>
              </div>
            `,
          };
          // Mandamos el segundo mensaje recordatorio
          await getTransporter().sendMail(mailOptions)
              .then((success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje de captura",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else if (dias === 10) {
          const mailOptions = {
            from: `Tenista <${GMAIL_USER.value()}>`,
            to: clase.data().correo,
            subject: "CLASE MUESTRA",
            html: `
              <div style="
                  font-family: Arial, sans-serif;
                  text-align: center;
                  background-color: #f9f9f9;
                  padding: 40px;
                "
              >
                <div style="
                    background-color: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    display: inline-block;
                  "
                >
                  <h2 style="
                      color: #333333;
                    "
                  >
                    Hola ${clase.data().nombre} 👋
                  </h2>
                  <hr style="
                      margin: 30px 0;
                      border: none;
                      border-top: 1px solid #eeeeee;
                    "
                  />
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Notamos que aún no has aprovechado tu clase
                    muestra gratuita 🎁
                    ¿Sigues interesado/a en probar una clase?
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    <strong>Estamos por cerrar registros</strong> 📆 
                    así que si quieres vivir la experiencia, ¡es el momento!
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Agenda nuevamente aquí:
                  </p>
                  <a 
                    href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                    target="_blank"
                  >
                    https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                  </a>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Escríbenos si necesitas ayuda 🙋‍♀️
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📱+52-55-4771-5700
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                      font-weight: bold;
                    "
                  >
                    ¡Siempre serás bienvenido/a cuando decidas volver! 😊
                  </p>
                </div>
              </div>
            `,
          };
          // Mandamos el tercer mensaje recordatorio
          await getTransporter().sendMail(mailOptions)
              .then((success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje de captura",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else if (dias > 11) {
          // Validamos si el usuario ya ha recibido mensajes
          if (numMensajes < 3) {
            let mailOptions = {};
            if (numMensajes === 0) {
              mailOptions = {
                from: `Tenista <${GMAIL_USER.value()}>`,
                to: clase.data().correo,
                subject: "CLASE MUESTRA",
                html: `
                  <div style="
                      font-family: Arial, sans-serif;
                      text-align: center;
                      background-color: #f9f9f9;
                      padding: 40px;
                    "
                  >
                    <div style="
                        background-color: #ffffff;
                        padding: 30px;
                        border-radius: 10px;
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                        display: inline-block;
                      "
                    >
                      <h2 style="
                          color: #333333;
                        "
                      >
                        Hola ${clase.data().nombre} 👋
                      </h2>
                      <hr style="
                          margin: 30px 0;
                          border: none;
                          border-top: 1px solid #eeeeee;
                        "
                      />
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Ayer te esperábamos en tu clase muestra en
                        Academia Tenista 🎾

                        Sabemos que surgen imprevistos, ¡no pasa nada! 😌
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Todavía puedes reagendar tu clase totalmente gratis:
                      </p>
                      <a 
                        href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                        target="_blank"
                      >
                        👉 https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                      </a>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Escríbenos si necesitas ayuda 🙋‍♀️
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📱+52-55-4771-5700
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                          font-weight: bold;
                        "
                      >
                        ¡Nos encantaría verte pronto en la cancha! 🏟️
                      </p>
                    </div>
                  </div>
                `,
              };
            } else if (numMensajes === 1) {
              mailOptions = {
                from: `Tenista <${GMAIL_USER.value()}>`,
                to: clase.data().correo,
                subject: "CLASE MUESTRA",
                html: `
                  <div style="
                      font-family: Arial, sans-serif;
                      text-align: center;
                      background-color: #f9f9f9;
                      padding: 40px;
                    "
                  >
                    <div style="
                        background-color: #ffffff;
                        padding: 30px;
                        border-radius: 10px;
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                        display: inline-block;
                      "
                    >
                      <h2 style="
                          color: #333333;
                        "
                      >
                        Hola ${clase.data().nombre} 👋
                      </h2>
                      <hr style="
                          margin: 30px 0;
                          border: none;
                          border-top: 1px solid #eeeeee;
                        "
                      />
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Hace unos días tenías clase en Academia
                        Tenista y no pudimos verte 😢
                        ¿Sigues interesado/a en probar una clase gratis? 🎾
                        Nuestros profes 👨‍🏫 estarán encantados de recibirte
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Agenda nuevamente aquí:
                      </p>
                      <a 
                        href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                        target="_blank"
                      >
                        https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                      </a>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Escríbenos si necesitas ayuda 🙋‍♀️
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📱+52-55-4771-5700
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                          font-weight: bold;
                        "
                      >
                        ¡Nos encantaría verte pronto en la cancha! 🏟️
                      </p>
                    </div>
                  </div>
                `,
              };
            } else if (numMensajes >= 2) {
              mailOptions = {
                from: `Tenista <${GMAIL_USER.value()}>`,
                to: clase.data().correo,
                subject: "CLASE MUESTRA",
                html: `
                  <div style="
                      font-family: Arial, sans-serif;
                      text-align: center;
                      background-color: #f9f9f9;
                      padding: 40px;
                    "
                  >
                    <div style="
                        background-color: #ffffff;
                        padding: 30px;
                        border-radius: 10px;
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                        display: inline-block;
                      "
                    >
                      <h2 style="
                          color: #333333;
                        "
                      >
                        Hola ${clase.data().nombre} 👋
                      </h2>
                      <hr style="
                          margin: 30px 0;
                          border: none;
                          border-top: 1px solid #eeeeee;
                        "
                      />
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Notamos que aún no has aprovechado tu clase
                        muestra gratuita 🎁
                        ¿Sigues interesado/a en probar una clase?
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        <strong>Estamos por cerrar registros</strong> 📆 
                        así que si quieres vivir la experiencia, ¡es el momento!
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Agenda nuevamente aquí:
                      </p>
                      <a 
                        href="https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar" 
                        target="_blank"
                      >
                        https://tenistapp2000.web.app/tenista/clasesmuestra/reagendar
                      </a>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Escríbenos si necesitas ayuda 🙋‍♀️
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📱+52-55-4771-5700
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                          font-weight: bold;
                        "
                      >
                        ¡Siempre serás bienvenido/a cuando decidas volver! 😊
                      </p>
                    </div>
                  </div>
                `,
              };
            }
            // Mandamos mensaje si no ha recibido al menos 3 mensajes
            await getTransporter().sendMail(mailOptions)
                .then((success) => {
                  logger.info("CORREO ENVIADO:", success.response, clase.id);

                  admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .update({
                        estatus: getCurrentDate(),
                        tipo_estatus: "Mensaje de captura",
                        mensajes: admin.firestore.FieldValue.increment(1),
                      });
                })
                .catch((error) => {
                  logger.error("ERROR AL ENVIAR CORREO:", error);
                });
          } else {
            // Mandamos al prospecto al newletter
            // Primero registramos al propsecto al newsletter
            await admin.firestore().collection("Newsletter")
                .add({
                  nombre: clase.data().nombre,
                  correo: clase.data().correo,
                  edad: clase.data().edad,
                  telefono: clase.data().telefono ?
                    clase.data().telefono :
                    "",
                })
                .then(async (success) => {
                  await admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .delete()
                      .then((delSuccess) => {
                        logger.info(clase.id, " FUE ENVIADO A NEWSLETTER");
                      })
                      .catch((delError) => {
                        logger.info("ERROR AL ELIMINAR CLASE: ", clase.id);
                      });
                }).catch((error) => {
                  logger.info("ERROR AL ENVIAR A NEWSLETTER: ", clase.id);
                });
          }
        }
      }, 2000);
    }
  } catch (error) {
    logger.error(error);
    console.log("Un error ocurrio");
  }
});

exports.funnelAsistidas = onSchedule({
  schedule: "30 22 * * *",
  timeZone: "America/Mexico_City",
  secrets: [GMAIL_USER, GMAIL_PASS],
}, async (event) => {
  // Primero vamos a obtener las clases que estan agendadas
  // para mandarles un mensaje en caso de que falte un dia para su clase
  try {
    const muestras = await admin.firestore().collection("ClaseMuestra")
        .where("checked", "==", true)
        .where("asistio", "==", true)
        .get();

    if (muestras.empty) {
      logger.info("No hay clases muestra para mostrar en Asistidas.");
      return;
    }

    // Empezamos con las clases que estan por suceder
    for (const clase of muestras.docs) {
      setTimeout(async () => {
        const dias = diasDesdeFecha(clase.data().fecha_clase);
        const numMensajes = parseInt(clase.data().mensajes);

        if (dias === 1) {
          const mailOptions = {
            from: `Tenista <${GMAIL_USER.value()}>`,
            to: clase.data().correo,
            subject: "CLASE MUESTRA",
            html: `
              <div style="
                  font-family: Arial, sans-serif;
                  text-align: center;
                  background-color: #f9f9f9;
                  padding: 40px;
                "
              >
                <div style="
                    background-color: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    display: inline-block;
                  "
                >
                  <h2 style="
                      color: #333333;
                    "
                  >
                    Hola ${clase.data().nombre} 👋
                  </h2>
                  <hr style="
                      margin: 30px 0;
                      border: none;
                      border-top: 1px solid #eeeeee;
                    "
                  />
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ¿Cómo te sentiste en tu clase muestra en Academia Tenista? 🎾
                    Esperamos que hayas disfrutado la experiencia 😃
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📚 Si quieres seguir aprendiendo:
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ✅ Clases grupales o particulares
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ✅ Horarios flexibles
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ✅ Entrenamiento a tu ritmo
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ✅ Ambiente divertido y motivador
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Escríbenos por aquí para ayudarte.
                    ¡Nos encantaría verte de nuevo en acción! 💪
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Para mas informacion ponte en contacto con nosotros
                    mediante nuestro Whatsapp.
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📱+52-55-4771-5700
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                      font-weight: bold;
                    "
                  >
                    No esperes mas. 
                    ¡Inscribete ya!
                  </p>
                </div>
              </div>
            `,
          };
          // Mandamos el primer mensaje de recordatorio
          await getTransporter().sendMail(mailOptions)
              .then((success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje de seguimiento",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else if (dias === 5) {
          const mailOptions = {
            from: `Tenista <${GMAIL_USER.value()}>`,
            to: clase.data().correo,
            subject: "CLASE MUESTRA",
            html: `
              <div style="
                  font-family: Arial, sans-serif;
                  text-align: center;
                  background-color: #f9f9f9;
                  padding: 40px;
                "
              >
                <div style="
                    background-color: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    display: inline-block;
                  "
                >
                  <h2 style="
                      color: #333333;
                    "
                  >
                    Hola ${clase.data().nombre} 👋
                  </h2>
                  <hr style="
                      margin: 30px 0;
                      border: none;
                      border-top: 1px solid #eeeeee;
                    "
                  />
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Han pasado unos días desde tu clase muestra…
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ¿Cómo te sentiste? 😊
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Nos encantó tenerte en la cancha y creemos que
                    podrías disfrutar mucho continuar 🙌
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    👉 Escríbenos para más info
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📱+52-55-4771-5700
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                      font-weight: bold;
                    "
                  >
                    No esperes mas. 
                    ¡Inscribete ya!
                  </p>
                </div>
              </div>
            `,
          };
          // Mandamos el segundo mensaje recordatorio
          await getTransporter().sendMail(mailOptions)
              .then((success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje de seguimiento",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else if (dias === 10) {
          const mailOptions = {
            from: `Tenista <${GMAIL_USER.value()}>`,
            to: clase.data().correo,
            subject: "CLASE MUESTRA",
            html: `
              <div style="
                  font-family: Arial, sans-serif;
                  text-align: center;
                  background-color: #f9f9f9;
                  padding: 40px;
                "
              >
                <div style="
                    background-color: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    display: inline-block;
                  "
                >
                  <h2 style="
                      color: #333333;
                    "
                  >
                    Hola ${clase.data().nombre} 👋
                  </h2>
                  <hr style="
                      margin: 30px 0;
                      border: none;
                      border-top: 1px solid #eeeeee;
                    "
                  />
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    Ya pasaron algunos días y seguimos pensando
                    que el tenis es para ti 🎾
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ¿Te gustaría seguir entrenando, mejorar tu
                    técnica y divertirte?
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    🎁 Si te inscribes esta semana,
                    te damos un bono de bienvenida
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ✅ Clases grupales o particulares
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    ✅ Comunidad motivadora
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    👉 Escríbenos para ayudarte
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                    "
                  >
                    📱+52-55-4771-5700
                  </p>
                  <p style="
                      font-size: 14px;
                      color: #999999;
                      font-weight: bold;
                    "
                  >
                    No esperes mas. 
                    ¡Inscribete ya!
                  </p>
                </div>
              </div>
            `,
          };
          // Mandamos el tercer mensaje recordatorio
          await getTransporter().sendMail(mailOptions)
              .then((success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje de seguimiento",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else if (dias > 11) {
          let mailOptions = {};
          // Validamos si el usuario ya ha recibido mensajes
          if (numMensajes < 3) {
            if (numMensajes === 0) {
              mailOptions = {
                from: `Tenista <${GMAIL_USER.value()}>`,
                to: clase.data().correo,
                subject: "CLASE MUESTRA",
                html: `
                  <div style="
                      font-family: Arial, sans-serif;
                      text-align: center;
                      background-color: #f9f9f9;
                      padding: 40px;
                    "
                  >
                    <div style="
                        background-color: #ffffff;
                        padding: 30px;
                        border-radius: 10px;
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                        display: inline-block;
                      "
                    >
                      <h2 style="
                          color: #333333;
                        "
                      >
                        Hola ${clase.data().nombre} 👋
                      </h2>
                      <hr style="
                          margin: 30px 0;
                          border: none;
                          border-top: 1px solid #eeeeee;
                        "
                      />
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ¿Cómo te sentiste en tu clase muestra en Academia
                        Tenista? 🎾
                        Esperamos que hayas disfrutado la experiencia 😃
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📚 Si quieres seguir aprendiendo:
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ✅ Clases grupales o particulares
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ✅ Horarios flexibles
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ✅ Entrenamiento a tu ritmo
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ✅ Ambiente divertido y motivador
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Escríbenos por aquí para ayudarte.
                        ¡Nos encantaría verte de nuevo en acción! 💪
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Para mas informacion ponte en contacto con nosotros
                        mediante nuestro Whatsapp.
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📱+52-55-4771-5700
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                          font-weight: bold;
                        "
                      >
                        No esperes mas. 
                        ¡Inscribete ya!
                      </p>
                    </div>
                  </div>
                `,
              };
            } else if (numMensajes === 1) {
              mailOptions = {
                from: `Tenista <${GMAIL_USER.value()}>`,
                to: clase.data().correo,
                subject: "CLASE MUESTRA",
                html: `
                  <div style="
                      font-family: Arial, sans-serif;
                      text-align: center;
                      background-color: #f9f9f9;
                      padding: 40px;
                    "
                  >
                    <div style="
                        background-color: #ffffff;
                        padding: 30px;
                        border-radius: 10px;
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                        display: inline-block;
                      "
                    >
                      <h2 style="
                          color: #333333;
                        "
                      >
                        Hola ${clase.data().nombre} 👋
                      </h2>
                      <hr style="
                          margin: 30px 0;
                          border: none;
                          border-top: 1px solid #eeeeee;
                        "
                      />
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Han pasado unos días desde tu clase muestra…
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ¿Cómo te sentiste? 😊
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Nos encantó tenerte en la cancha y creemos que
                        podrías disfrutar mucho continuar 🙌
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        👉 Escríbenos para más info
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📱+52-55-4771-5700
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                          font-weight: bold;
                        "
                      >
                        No esperes mas. 
                        ¡Inscribete ya!
                      </p>
                    </div>
                  </div>
                `,
              };
            } else if (numMensajes === 2) {
              mailOptions = {
                from: `Tenista <${GMAIL_USER.value()}>`,
                to: clase.data().correo,
                subject: "CLASE MUESTRA",
                html: `
                  <div style="
                      font-family: Arial, sans-serif;
                      text-align: center;
                      background-color: #f9f9f9;
                      padding: 40px;
                    "
                  >
                    <div style="
                        background-color: #ffffff;
                        padding: 30px;
                        border-radius: 10px;
                        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                        display: inline-block;
                      "
                    >
                      <h2 style="
                          color: #333333;
                        "
                      >
                        Hola ${clase.data().nombre} 👋
                      </h2>
                      <hr style="
                          margin: 30px 0;
                          border: none;
                          border-top: 1px solid #eeeeee;
                        "
                      />
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        Ya pasaron algunos días y seguimos pensando
                        que el tenis es para ti 🎾
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ¿Te gustaría seguir entrenando, mejorar tu
                        técnica y divertirte?
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        🎁 Si te inscribes esta semana,
                        te damos un bono de bienvenida
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ✅ Clases grupales o particulares
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        ✅ Comunidad motivadora
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        👉 Escríbenos para ayudarte
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                        "
                      >
                        📱+52-55-4771-5700
                      </p>
                      <p style="
                          font-size: 14px;
                          color: #999999;
                          font-weight: bold;
                        "
                      >
                        No esperes mas. 
                        ¡Inscribete ya!
                      </p>
                    </div>
                  </div>
                `,
              };
            }
            // Mandamos mensaje si no ha recibido al menos 3 mensajes
            await getTransporter().sendMail(mailOptions)
                .then((success) => {
                  logger.info("CORREO ENVIADO:", success.response, clase.id);

                  admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .update({
                        estatus: getCurrentDate(),
                        tipo_estatus: "Mensaje de seguimiento",
                        mensajes: admin.firestore.FieldValue.increment(1),
                      });
                })
                .catch((error) => {
                  logger.error("ERROR AL ENVIAR CORREO:", error);
                });
          } else {
            // Mandamos al prospecto al newletter
            // Primero registramos al propsecto al newsletter
            await admin.firestore().collection("Newsletter")
                .add({
                  nombre: clase.data().nombre,
                  correo: clase.data().correo,
                  edad: clase.data().edad,
                  telefono: clase.data().telefono ?
                    clase.data().telefono :
                    "",
                })
                .then(async (success) => {
                  await admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .delete()
                      .then((delSuccess) => {
                        logger.info(clase.id, " FUE ENVIADO A NEWSLETTER");
                      })
                      .catch((delError) => {
                        logger.info("ERROR AL ELIMINAR CLASE: ", clase.id);
                      });
                }).catch((error) => {
                  logger.info("ERROR AL ENVIAR A NEWSLETTER: ", clase.id);
                });
          }
        }
      }, 2000);
    }
  } catch (error) {
    logger.error(error);
    console.log("Un error ocurrio");
  }
});

// Funcion que obtiene a los prospectos que no
// han finalizado su registro para su clase muestra
exports.funnelProspectos = onSchedule({
  schedule: "0 23 * * *",
  timeZone: "America/Mexico_City",
  secrets: [GMAIL_USER, GMAIL_PASS],
}, async (event) => {
  try {
    const muestras = await admin.firestore().collection("ClaseMuestra")
        .where("isReserved", "==", false)
        .get();

    if (muestras.empty) {
      logger.info("No hay clases muestra para mostrar en Asistidas.");
      return;
    }

    for (const clase of muestras.docs) {
      const mailOptionsInmediato = {
        from: `Tenista <${GMAIL_USER.value()}>`,
        to: clase.data().correo,
        subject: "CLASE MUESTRA",
        html: `
          <div style="
              font-family: Arial, sans-serif;
              text-align: center;
              background-color: #f9f9f9;
              padding: 40px;
            "
          >
            <div style="
                background-color: #ffffff;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                display: inline-block;
              "
            >
              <h2 style="
                  color: #333333;
                "
              >                    
                ¡Hola! ${clase.data().nombre} 👋 
                Bienvenido a Academia Tenista 🎾
              </h2>
              <hr style="
                  margin: 30px 0;
                  border: none;
                  border-top: 1px solid #eeeeee;
                "
              />
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Qué gusto saludarte 😊 ¡Nos alegra mucho tenerte por aquí!
                Te compartimos la información de las clases, paquetes de
                pago y renta de canchas que tenemos para ti.
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Para que puedas conocer nuestra academia, profesores y vivir
                la experiencia en la cancha sin compromiso, hoy tienes la
                oportunidad de agendar tu clase muestra
                ¡totalmente gratuita!
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                📅 En el siguiente enlace, puedes elegir el día y horario
                que más te convenga:
              </p>
              <a 
                href="https://tenistapp2000.web.app/tenista/clasesmuestra/" 
                target="_blank"
              >
                👉 https://tenistapp2000.web.app/tenista/clasesmuestra/
              </a>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Da clic, aparta tu clase muestra GRATIS y disfruta del
                deporte más bonito del mundo 🎾    
                Estamos para apoyarte con cualquier duda.
                ¡Nos encantará conocerte! 😊
              </p>
            </div>
          </div>
        `,
      };
      const mailOptionsTresDias = {
        from: `Tenista <${GMAIL_USER.value()}>`,
        to: clase.data().correo,
        subject: "CLASE MUESTRA",
        html: `
          <div style="
              font-family: Arial, sans-serif;
              text-align: center;
              background-color: #f9f9f9;
              padding: 40px;
            "
          >
            <div style="
                background-color: #ffffff;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                display: inline-block;
              "
            >
              <h2 style="
                  color: #333333;
                "
              >                    
                ¡Hola de nuevo! ${clase.data().nombre} 👋 
                Somos Academia Tenista 🎾
              </h2>
              <hr style="
                  margin: 30px 0;
                  border: none;
                  border-top: 1px solid #eeeeee;
                "
              />
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Solo quería recordarte que todavía tienes disponible
                tu clase muestra gratuita para que vengas a probar
                una sesión con nosotros 😄
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Ya sea que estés empezando desde cero o quieras mejorar
                tu nivel, tenemos un espacio para ti 🧑‍🎓
                Hay horarios flexibles y grupos para todos los niveles,
                ¡seguro encontramos uno que se acomode a ti!
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                ¿Te gustaría revisar qué día te viene mejor
                para agendarla? 📅
              </p>
              <a 
                href="https://tenistapp2000.web.app/tenista/clasesmuestra/" 
                target="_blank"
              >
                👉 https://tenistapp2000.web.app/tenista/clasesmuestra/
              </a>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                ¡Nos encantará verte en la cancha! 💪🎾
              </p>
            </div>
          </div>
        `,
      };
      const mailOptionsSieteDias = {
        from: `Tenista <${GMAIL_USER.value()}>`,
        to: clase.data().correo,
        subject: "CLASE MUESTRA",
        html: `
          <div style="
              font-family: Arial, sans-serif;
              text-align: center;
              background-color: #f9f9f9;
              padding: 40px;
            "
          >
            <div style="
                background-color: #ffffff;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                display: inline-block;
              "
            >
              <h2 style="
                  color: #333333;
                "
              >                    
                ¡Hola! ${clase.data().nombre} Somos Academia Tenista 😃
                Somos Academia Tenista 🎾
              </h2>
              <hr style="
                  margin: 30px 0;
                  border: none;
                  border-top: 1px solid #eeeeee;
                "
              />
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Sabemos que a veces surgen dudas o no es fácil
                encontrar el momento, ¡pero estamos aquí para ayudarte! 💬
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Solo quería escribirte brevemente por si la semana
                pasada se te pasó o tuviste algún imprevisto 😅
                ¿Sabías que el tenis es uno de los deportes más 
                completos? 🎾
                Además de mejorar tu condición física, coordinación
                y reflejos, también reduce el estrés y mejora el
                estado de ánimo 🧘‍♂️😄
              </p>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Si te animas, todavía estás a tiempo de agendar
                tu clase muestra gratuita:
              </p>
              <a 
                href="https://tenistapp2000.web.app/tenista/clasesmuestra/" 
                target="_blank"
              >
                👉 https://tenistapp2000.web.app/tenista/clasesmuestra/
              </a>
              <p style="
                  font-size: 14px;
                  color: #999999;
                "
              >
                Con gusto te apoyo para que puedas venir a probar
                y disfrutar el deporte blanco 🤍🎾
              </p>
            </div>
          </div>
        `,
      };

      setTimeout(async () => {
        const estatus = clase.data().estatus;

        // Validamos si ya se han enviado mensajes de seguimiento
        if (estatus === "----/--/--") {
          // Enviamos el primer mensaje de confirmacion
          await getTransporter().sendMail(mailOptionsInmediato)
              .then(async (success) => {
                logger.info("CORREO ENVIADO:", success.response, clase.id);

                await admin.firestore().collection("ClaseMuestra")
                    .doc(clase.id)
                    .update({
                      estatus: getCurrentDate(),
                      tipo_estatus: "Mensaje para completar formulario",
                      mensajes: admin.firestore.FieldValue.increment(1),
                    });
              })
              .catch((error) => {
                logger.error("ERROR AL ENVIAR CORREO:", error);
              });
        } else {
          // En caso que el usuario ya haya recibido al menos un mensaje
          const dias = diasDesdeFecha(clase.data().estatus);

          if (dias === 0 || dias === 1) {
            await getTransporter().sendMail(mailOptionsInmediato)
                .then(async (success) => {
                  logger.info("CORREO ENVIADO:", success.response, clase.id);

                  await admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .update({
                        estatus: getCurrentDate(),
                        tipo_estatus: "Mensaje para completar formulario",
                        mensajes: admin.firestore.FieldValue.increment(1),
                      });
                })
                .catch((error) => {
                  logger.error("ERROR AL ENVIAR CORREO:", error);
                });
          } else if (dias === 3) {
            await getTransporter().sendMail(mailOptionsTresDias)
                .then(async (success) => {
                  logger.info("CORREO ENVIADO:", success.response, clase.id);

                  await admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .update({
                        estatus: getCurrentDate(),
                        tipo_estatus: "Mensaje para completar formulario",
                        mensajes: admin.firestore.FieldValue.increment(1),
                      });
                })
                .catch((error) => {
                  logger.error("ERROR AL ENVIAR CORREO:", error);
                });
          } else if (dias === 7) {
            await getTransporter().sendMail(mailOptionsSieteDias)
                .then(async (success) => {
                  logger.info("CORREO ENVIADO:", success.response, clase.id);

                  await admin.firestore().collection("ClaseMuestra")
                      .doc(clase.id)
                      .update({
                        estatus: getCurrentDate(),
                        tipo_estatus: "Mensaje para completar formulario",
                        mensajes: admin.firestore.FieldValue.increment(1),
                      });
                })
                .catch((error) => {
                  logger.error("ERROR AL ENVIAR CORREO:", error);
                });
          } else if (dias > 7) {
            const mensajes = parseInt(clase.data().mensajes);

            if (mensajes < 3) {
              if (mensajes === 0 || mensajes === 1) {
                await getTransporter().sendMail(mailOptionsInmediato)
                    .then(async (success) => {
                      logger.info("CORREO ENVIADO:",
                          success.response, clase.id);

                      await admin.firestore().collection("ClaseMuestra")
                          .doc(clase.id)
                          .update({
                            estatus: getCurrentDate(),
                            tipo_estatus: "Mensaje para completar formulario",
                            mensajes: admin.firestore.FieldValue.increment(1),
                          });
                    })
                    .catch((error) => {
                      logger.error("ERROR AL ENVIAR CORREO:", error);
                    });
              } else if (mensajes === 2) {
                await getTransporter().sendMail(mailOptionsTresDias)
                    .then(async (success) => {
                      logger.info("CORREO ENVIADO:",
                          success.response, clase.id);

                      await admin.firestore().collection("ClaseMuestra")
                          .doc(clase.id)
                          .update({
                            estatus: getCurrentDate(),
                            tipo_estatus: "Mensaje para completar formulario",
                            mensajes: admin.firestore.FieldValue.increment(1),
                          });
                    })
                    .catch((error) => {
                      logger.error("ERROR AL ENVIAR CORREO:", error);
                    });
              } else if (mensajes >= 3) {
                await getTransporter().sendMail(mailOptionsSieteDias)
                    .then(async (success) => {
                      logger.info("CORREO ENVIADO:",
                          success.response, clase.id);

                      await admin.firestore().collection("ClaseMuestra")
                          .doc(clase.id)
                          .update({
                            estatus: getCurrentDate(),
                            tipo_estatus: "Mensaje para completar formulario",
                            mensajes: admin.firestore.FieldValue.increment(1),
                          });
                    })
                    .catch((error) => {
                      logger.error("ERROR AL ENVIAR CORREO:", error);
                    });
              }
            } else {
              // Mandamos al prospecto al newletter
              // Primero registramos al propsecto al newsletter
              await admin.firestore().collection("Newsletter")
                  .add({
                    nombre: clase.data().nombre,
                    correo: clase.data().correo,
                    edad: clase.data().edad,
                    telefono: clase.data().telefono ?
                      clase.data().telefono :
                      "",
                  })
                  .then(async (success) => {
                    await admin.firestore().collection("ClaseMuestra")
                        .doc(clase.id)
                        .delete()
                        .then((delSuccess) => {
                          logger.info(clase.id, " FUE ENVIADO A NEWSLETTER");
                        })
                        .catch((delError) => {
                          logger.info("ERROR AL ELIMINAR CLASE: ", clase.id);
                        });
                  }).catch((error) => {
                    logger.info("ERROR AL ENVIAR A NEWSLETTER: ", clase.id);
                  });
            }
          }
        }
      }, 2000);
    }
  } catch (error) {
    logger.error("UN ERROR OCURRIO: ", error);
  }
});

// Funcion que detecta las clases muestras que sobran
exports.funnelCancelacion = onSchedule({
  schedule: "30 19 * * *",
  timeZone: "America/Mexico_City",
  secrets: [GMAIL_USER, GMAIL_PASS],
}, async (event) => {
  try {
    const academias = await admin.firestore().collection("Academias").get();

    if (academias.empty) {
      logger.info("No hay academias registradas.");
      return;
    }

    // Obtenemos las clases de cada acdemia
    for (const academia of academias.docs) {
      console.log("***********************");
      console.log(academia.id);
      console.log(" ------------------------ ");
      const clases = await admin.firestore().collection("Academias")
          .doc(academia.id)
          .collection("Clases")
          .where("isGroup", "==", true)
          .get();

      for (const clase of clases.docs) {
        if (clase.id.split("-").length === 1) {
          const totalJugadores = parseInt(clase.data().numero_jugadores) +
              parseInt(clase.data().clases_muestra);
          const sobrante = parseInt(clase.data().limite_jugadores) -
              totalJugadores;

          if (sobrante < 0) {
            // Si el sobrante es menor a 0 es que hay clases muestra de mas
            // Primero obtenemos las clases muestra de esa clase
            const muestras = await admin.firestore().collection("ClaseMuestra")
                .where("academia", "==", academia.id)
                .where("checked", "==", false)
                .where("id_clase", "==", clase.id)
                .get();

            for (const muestra of muestras.docs) {
              const dias = diasHastaFecha(muestra.data().fecha_clase) + 1;

              console.log(" -> ", muestra.id);
              if (dias <= 4) {
                console.log(muestra.data().fecha_clase);
                console.log("Eliminando clase");
                // Ahora que ya sabemos quienes son los sobrantes
                // hay que mandarles mensaje de cancelacion de su clase
                // y a su vez actualizar la clase a status cancelada
                await admin.firestore().collection("ClaseMuestra")
                    .doc(muestra.id)
                    .set({
                      correo: muestra.id,
                      edad: muestra.data().edad,
                      estatus: "----/--/--",
                      isReserved: false,
                      mensajes: 0,
                      nivel: muestra.data().nivel,
                      nombre: muestra.data().nombre,
                      telefono: muestra.data().telefono,
                      tipo_estatus: "",
                    });

                // Ahora mandamos el mensaje
                const mailOptions = {
                  from: `Tenista <${GMAIL_USER.value()}>`,
                  to: muestra.data().correo,
                  subject: "CLASE MUESTRA",
                  html: `
                    <div style="
                        font-family: Arial, sans-serif;
                        text-align: center;
                        background-color: #f9f9f9;
                        padding: 40px;
                      "
                    >
                      <div style="
                          background-color: #ffffff;
                          padding: 30px;
                          border-radius: 10px;
                          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                          display: inline-block;
                        "
                      >
                        <h2 style="
                            color: #333333;
                          "
                        >
                          Hola ${muestra.data().nombre} 👋
                          ¡Tenemos una malata noticia!
                        </h2>
                        <hr style="
                            margin: 30px 0;
                            border: none;
                            border-top: 1px solid #eeeeee;
                          " 
                        />
                        <p style="
                            font-size: 14px;
                            color: #999999;
                          "
                        >
                          Tu clase ha sido cancelada de manera automatica
                          dado que el grupo al que reservaste tu clase muestra
                          se ha llenado en estos ultimos dias.
                        </p>
                        <p style="
                            font-size: 14px;
                            color: #999999;
                            font-weight: bold;
                          "
                        >
                          Aun asi no te quedes fuera de esta gran oportunidad.
                          Nos gustaria verte por aca.
                        </p>
                        <p style="
                            font-size: 14px;
                            color: #999999;
                            font-weight: bold;
                          "
                        >
                          Puedes agendar tu clase muestra de nuevo
                          usando tu mismo correo en el siguiente link:
                        </p>
                        <a 
                          href="https://tenistapp2000.web.app/tenista/clasesmuestra" 
                          target="_blank"
                        >
                          👉 https://tenistapp2000.web.app/tenista/clasesmuestra
                        </a>
                        <p style="
                            font-size: 14px;
                            color: #999999;
                            font-weight: bold;
                          "
                        >
                          <strong>¡Nos vemos pronto!</strong>
                        </p>
                      </div>
                    </div>
                  `,
                };

                await getTransporter().sendMail(mailOptions)
                    .then((success) => {
                      logger.info("CORREO ENVIADO:", success.response);

                      admin.firestore().collection("Academias")
                          .doc(academia.id)
                          .collection("Clases")
                          .doc(clase.id)
                          .update({
                            clases_muestra:
                              admin.firestore.FieldValue.increment(-1),
                          });
                    })
                    .catch((error) => {
                      logger.error("ERROR AL ENVIAR CORREO:", error);
                    });
              } else {
                console.log("Faltan: ", (dias - 4),
                    " dias para eliminar la clase");
              }
            }
          }
        }
      }
      console.log("***********************");
    }
  } catch (error) {
    logger.error("Error al obtener las clases muestra:", error);
  }
});

// Funcion para generar PDF
exports.generatePDF = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      // Validar token (rechaza tokens revocados)
      try {
        await validarTokenBackend(req);
      } catch (authError) {
        return res.status(401).json({
          success: false,
          message: "Sesión inválida o revocada. " +
              "Por favor, inicia sesión nuevamente",
          error: authError.message,
        });
      }

      const data = req.body;

      // Usar pdfkit para generar PDF (requiere instalación)
      // Si no tienes pdfkit instalado, puedes usar otra librería
      try {
        const PDFDocument = require("pdfkit");
        const doc = new PDFDocument();

        // Configurar headers para descargar PDF
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${data.filename || "documento"}.pdf"`,
        );

        // Pipe PDF directamente a la respuesta
        doc.pipe(res);

        // Agregar contenido al PDF
        doc.fontSize(20).text(data.title || "Documento", {
          align: "center",
        });

        if (data.content) {
          doc.fontSize(12).text(data.content, {
            align: "left",
            margin: 50,
          });
        }

        // Finalizar PDF
        doc.end();
      } catch (pdfError) {
        logger.error("Error al generar PDF:", pdfError);
        return res.status(500).json({
          success: false,
          error: "Error al generar PDF",
          detalles: pdfError.message,
          nota: "Asegúrate de tener pdfkit instalado: " +
              "npm install pdfkit",
        });
      }
    } catch (error) {
      logger.error("Error inesperado:", error);
      return res.status(500).json({
        success: false,
        error: "Error inesperado en el servidor",
        detalles: error.message,
      });
    }
  });
});

// Funcion de prueba para los mensajes SMS con Twilio
exports.smsTwilioTest = onRequest({secrets: [TWILIO_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE]}, async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Metodo no permitido");
      }

      // Validar token (rechaza tokens revocados)
      try {
        await validarTokenBackend(req);
      } catch (authError) {
        return res.status(401).json({
          success: false,
          message: "Sesión inválida o revocada. " +
              "Por favor, inicia sesión nuevamente",
          error: authError.message,
        });
      }

      await sendSMS(req.body).then((response) => {
        res.status(200).send(response);
      }).catch((error) => {
        logger.info("Error insesperado: ", error);
        res.status(405).send("Error inesperado. ", error);
      });
    } catch (error) {
      logger.error("Error inesperado:", error);
      return res.status(500).json({
        success: false,
        error: "Error inesperado",
        detalles: error.message,
      });
    }
  });
});

/**
 * Funcion para el envio de SMS
 * @param {*} userData Datos del usuario
 * @return {Promise} Retorno de la promesa
 */
async function sendSMS(userData) {
  const {phoneNumber, message} = userData;

  try {
    const sms = await getTwilioClient().messages.create({
      body: message,
      from: TWILIO_PHONE.value(),
      to: phoneNumber,
    });

    return new Promise((resolve, reject) => {
      resolve({
        message: "Datos recibidos correctamente",
        received: userData,
        sms,
      });
    });
  } catch (error) {
    logger.error("Error enviando SMS a: " + phoneNumber + ": ", error);
    return Promise.reject(new Error("Error enviando SMS: " + error));
  }
}

// Funcion que recibe el mensaje del prospecto
exports.twilioMessagesReciever = onRequest(async (req, res) => {
  try {
    // Twilio envía el body en formato x-www-form-urlencoded
    const from = req.body.From;
    const to = req.body.To;
    const message = req.body.Body;

    console.log("📩 SMS recibido");
    console.log("De:", from);
    console.log("Para:", to);
    console.log("Mensaje:", message);

    // Ejemplo: responder automáticamente al remitente
    // const twiml = new twilio.twiml.MessagingResponse();
    // twiml.message(`Gracias! Recibimos tu mensaje: "${message}"`);
    // res.type("text/xml").send(twiml.toString());
    res.send({
      recived: true,
    });
  } catch (error) {
    console.error("❌ Error en webhook:", error);
    res.status(500).send("Error interno");
  }
});

// Funcion que recibe el error al recibir mensaje
exports.twilioMessageErrorReciever = onRequest(async (req, res) => {
  try {
    logger.info(req.body);

    // Twilio envía el body en formato x-www-form-urlencoded
    res.send({
      recived: true,
      body: req.body,
    });
  } catch (error) {
    console.error("❌ Error en webhook de errores:", error);
    res.status(500).send("Error interno");
  }
});

// ============================================
// FUNCIONES DE EMERGENCIA - URGENTE
// ============================================

/**
 * Función para validar sesión al cargar la página
 * El frontend debe llamar esto al iniciar/cargar la aplicación
 * Si el token fue revocado, retorna error 401 y el frontend debe cerrar sesión
 *
 * Uso: GET o POST con header Authorization: Bearer <token>
 * O POST con body: { token: "..." }
 */
exports.validarSesion = onRequest(async (req, res) => {
  cors(req, res, async () => {
    logger.info(
        `🔍 [LOGIN] validarSesion llamada - Método: ${req.method}, ` +
        `IP: ${req.ip || req.headers["x-forwarded-for"] || "desconocida"}`,
    );
    try {
      let idToken = null;

      // Opción 1: Token en header Authorization
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        idToken = authHeader.split("Bearer ")[1];
        logger.info("🔍 [LOGIN] Token encontrado en header Authorization");
      }

      // Opción 2: Token en body (para POST)
      if (!idToken && req.body && req.body.token) {
        idToken = req.body.token;
        logger.info("🔍 [LOGIN] Token encontrado en body");
      }

      if (!idToken) {
        logger.warn("⚠️ [LOGIN] Token no proporcionado en la petición");
        return res.status(401).json({
          success: false,
          sesionValida: false,
          debeCerrarSesion: true,
          message: "Token no proporcionado",
        });
      }

      try {
        logger.info("🔍 [LOGIN] Verificando token con Firebase Auth...");
        // Verificar con checkRevoked: true para detectar tokens revocados
        const decodedToken = await admin.auth()
            .verifyIdToken(idToken, true);

        logger.info(
            `✅ [LOGIN] Token verificado exitosamente - ` +
            `Usuario: ${decodedToken.email} (UID: ${decodedToken.uid})`,
        );

        // Verificar también si el usuario está deshabilitado
        const userRecord = await admin.auth().getUser(decodedToken.uid);

        if (userRecord.disabled) {
          logger.warn(
              `⚠️ [LOGIN] Usuario deshabilitado: ` +
              `${decodedToken.email} (UID: ${decodedToken.uid})`,
          );
          return res.status(401).json({
            success: false,
            sesionValida: false,
            debeCerrarSesion: true,
            message: "Usuario deshabilitado",
            code: "USER_DISABLED",
          });
        }

        logger.info(
            `✅ [LOGIN] Sesión válida - Usuario: ${decodedToken.email} ` +
            `(UID: ${decodedToken.uid})`,
        );
        // Token válido y usuario activo
        return res.status(200).json({
          success: true,
          sesionValida: true,
          debeCerrarSesion: false,
          usuario: {
            uid: decodedToken.uid,
            email: decodedToken.email,
          },
        });
      } catch (error) {
        // Token revocado o inválido
        if (error.code === "auth/id-token-revoked") {
          logger.error(
              `❌ [LOGIN] Token revocado - ` +
              `Usuario: ${error.uid || "desconocido"}`,
          );
          return res.status(401).json({
            success: false,
            sesionValida: false,
            debeCerrarSesion: true,
            message: "Sesión revocada",
            code: "TOKEN_REVOKED",
          });
        }
        logger.error(
            `❌ [LOGIN] Error al verificar token: ${error.code} - ` +
            `${error.message}`,
        );
        throw error;
      }
    } catch (error) {
      logger.error(
          `❌ [LOGIN] Error inesperado al validar sesión: ` +
          `${error.message}`,
          error,
      );
      return res.status(401).json({
        success: false,
        sesionValida: false,
        debeCerrarSesion: true,
        message: "Sesión inválida",
        error: error.message,
      });
    }
  });
});

/**
 * Función de emergencia para regenerar el API Key
 * Genera un nuevo API key y lo actualiza en Firestore
 *
 * Uso: POST a la URL de la función con body:
 * { collection: "Config", docId: "apiKey" }
 * O simplemente llama la función y actualizará en la colección
 * "Config" documento "apiKey"
 */
exports.regenerarApiKey = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      // Generar un nuevo API key seguro
      const crypto = require("crypto");
      const nuevoApiKey = crypto.randomBytes(32).toString("hex");

      // Configuración por defecto (puedes cambiarla según tu estructura)
      const collection = req.body.collection || "Config";
      const docId = req.body.docId || "apiKey";

      logger.info(`🔄 Regenerando API Key en ${collection}/${docId}`);

      // Actualizar o crear el documento con el nuevo API key
      await admin.firestore()
          .collection(collection)
          .doc(docId)
          .set({
            apiKey: nuevoApiKey,
            fechaActualizacion: admin.firestore.FieldValue.serverTimestamp(),
            actualizadoPor: "sistema_emergencia",
          }, {merge: true})
          .then(() => {
            logger.info("✅ API Key regenerado exitosamente");
            return res.status(200).json({
              success: true,
              message: "API Key regenerado exitosamente",
              nuevoApiKey: nuevoApiKey,
              ubicacion: `${collection}/${docId}`,
              advertencia: "⚠️ IMPORTANTE: Guarda este API key de forma " +
                  "segura. No se volverá a mostrar.",
            });
          })
          .catch((error) => {
            logger.error("❌ Error al regenerar API Key:", error);
            return res.status(500).json({
              success: false,
              error: "Error al regenerar API Key",
              detalles: error.message,
            });
          });
    } catch (error) {
      logger.error("❌ Error inesperado:", error);
      return res.status(500).json({
        success: false,
        error: "Error inesperado en el servidor",
        detalles: error.message,
      });
    }
  });
});

/**
 * Función de emergencia para cerrar TODAS las sesiones activas INMEDIATAMENTE
 * Revoca todos los tokens de refresh e invalida todos los tokens actuales
 * Esto hace que cualquier usuario que recargue la página tenga que volver
 * a iniciar sesión
 *
 * Uso: POST a la URL de la función
 * ADVERTENCIA: Esto cerrará todas las sesiones de todos los usuarios
 * INMEDIATAMENTE
 */
exports.cerrarTodasLasSesiones = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      // Confirmación de seguridad (opcional - puedes requerir un token)
      const confirmacion = req.body.confirmar;
      if (confirmacion !== "CONFIRMAR_CERRAR_TODAS_LAS_SESIONES") {
        return res.status(400).json({
          success: false,
          message: "Se requiere confirmación explícita",
          instrucciones: "Envía { confirmar: " +
              "'CONFIRMAR_CERRAR_TODAS_LAS_SESIONES' } en el body",
        });
      }

      logger.info("🚨 INICIANDO CIERRE INMEDIATO DE TODAS LAS SESIONES...");

      // Crear/actualizar documento de invalidación en Firestore
      // Esto fuerza que las reglas verifiquen tokens en cada petición
      // Almacenamos el timestamp como número (segundos) para comparación fácil
      const tiempoActual = Math.floor(Date.now() / 1000);

      try {
        await admin.firestore()
            .collection("Config")
            .doc("sessionInvalidation")
            .set({
              invalidatedAt: tiempoActual, // Timestamp en segundos (número)
              invalidatedAtISO: new Date(tiempoActual * 1000).toISOString(),
              timestamp: admin.firestore.FieldValue.serverTimestamp(),
              motivo: "Cierre forzado de todas las sesiones",
            }, {merge: true});

        logger.info(
            `✅ Documento de invalidación actualizado: ` +
            `timestamp=${tiempoActual}`,
        );
      } catch (error) {
        logger.error(
            "⚠️ Error al actualizar documento de invalidación:",
            error.message,
        );
        // Continuar aunque falle, no es crítico
      }

      let usuariosProcesados = 0;
      let errores = 0;

      // Función helper para procesar un usuario con retry
      const procesarUsuario = async (userRecord, intentos = 3) => {
        for (let i = 0; i < intentos; i++) {
          try {
            // Revocar todos los tokens de refresh del usuario
            await admin.auth().revokeRefreshTokens(userRecord.uid);

            // Invalidar TODOS los tokens inmediatamente usando tiempo actual
            // Esto hace que CUALQUIER token emitido antes de ahora sea inválido
            // Usamos tiempoActual + 1 segundo para asegurar que todos los
            // tokens emitidos antes de este momento sean inválidos
            const tiempoInvalido = new Date((tiempoActual + 1) * 1000)
                .toISOString();
            await admin.auth().updateUser(userRecord.uid, {
              tokensValidAfterTime: tiempoInvalido,
            });

            // Log para verificar que se actualizó correctamente
            logger.info(
                `✅ Tokens invalidados para ${userRecord.email} ` +
                `(tokensValidAfterTime: ${tiempoInvalido})`,
            );

            return true;
          } catch (error) {
            // Si es error de rate limiting, esperar antes de reintentar
            if (error.code === "auth/too-many-requests" && i < intentos - 1) {
              const delay = (i + 1) * 1000; // Delay incremental: 1s, 2s, 3s
              logger.warn(
                  `⚠️ Rate limit alcanzado para ${userRecord.uid}, ` +
                  `esperando ${delay}ms antes de reintentar...`,
              );
              await new Promise((resolve) => setTimeout(resolve, delay));
              continue;
            }
            throw error;
          }
        }
        return false;
      };

      // Obtener todos los usuarios de Firebase Auth
      let nextPageToken;
      do {
        const listUsersResult = await admin.auth()
            .listUsers(1000, nextPageToken);

        // Procesar usuarios en lotes pequeños para evitar rate limiting
        const TAMANO_LOTE = 10; // Procesar 10 usuarios a la vez
        const usuarios = listUsersResult.users;

        for (let i = 0; i < usuarios.length; i += TAMANO_LOTE) {
          const lote = usuarios.slice(i, i + TAMANO_LOTE);

          // Procesar lote en paralelo
          const resultadosLote = await Promise.allSettled(
              lote.map((userRecord) => procesarUsuario(userRecord)),
          );

          // Contar resultados
          resultadosLote.forEach((resultado, index) => {
            if (resultado.status === "fulfilled" && resultado.value) {
              usuariosProcesados++;
            } else {
              errores++;
              const userRecord = lote[index];
              logger.error(
                  `❌ Error al revocar tokens de ${userRecord.uid}:`,
                  resultado.reason || resultado.status,
              );
            }
          });

          // Log de progreso
          if (usuariosProcesados % 50 === 0) {
            logger.info(
                `📊 Procesados ${usuariosProcesados} usuarios, ` +
                `${errores} errores...`,
            );
          }

          // Delay entre lotes para evitar rate limiting
          // (excepto en el último lote de la página)
          if (i + TAMANO_LOTE < usuarios.length) {
            await new Promise((resolve) => setTimeout(resolve, 200));
          }
        }

        nextPageToken = listUsersResult.pageToken;

        // Delay entre páginas para evitar rate limiting
        if (nextPageToken) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      } while (nextPageToken);

      logger.info(
          `✅ Proceso completado. Usuarios procesados: ` +
          `${usuariosProcesados}, Errores: ${errores}`,
      );

      return res.status(200).json({
        success: true,
        message: "Todas las sesiones han sido cerradas INMEDIATAMENTE",
        usuariosProcesados: usuariosProcesados,
        errores: errores,
        fecha: new Date().toISOString(),
        advertencia: "⚠️ Todos los usuarios deberán iniciar sesión nuevamente",
        nota: "✅ Cualquier usuario que recargue la página será " +
            "desconectado automáticamente",
      });
    } catch (error) {
      logger.error("❌ Error inesperado al cerrar sesiones:", error);
      return res.status(500).json({
        success: false,
        error: "Error inesperado al cerrar sesiones",
        detalles: error.message,
      });
    }
  });
});

/**
 * Función de emergencia para cerrar sesiones de un usuario específico
 * Revoca tokens de refresh e invalida todos los tokens (NO elimina usuarios)
 *
 * Uso: POST con { uid: "userId" } o { email: "email@example.com" }
 */
exports.revocarAccesoUsuario = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      const {uid, email} = req.body;

      if (!uid && !email) {
        return res.status(400).json({
          success: false,
          message: "Se requiere uid o email del usuario",
        });
      }

      let userRecord;
      try {
        if (uid) {
          userRecord = await admin.auth().getUser(uid);
        } else {
          userRecord = await admin.auth().getUserByEmail(email);
        }
      } catch (error) {
        return res.status(404).json({
          success: false,
          message: "Usuario no encontrado",
          error: error.message,
        });
      }

      // Revocar todos los tokens de refresh
      await admin.auth().revokeRefreshTokens(userRecord.uid);

      // Invalidar TODOS los tokens inmediatamente (incluyendo access tokens)
      const now = Math.floor(Date.now() / 1000);
      await admin.auth().updateUser(userRecord.uid, {
        tokensValidAfterTime: new Date(now * 1000).toISOString(),
      });

      logger.info(`🚫 Sesiones cerradas para usuario: ${userRecord.email}`);

      return res.status(200).json({
        success: true,
        message: "Sesiones cerradas exitosamente",
        usuario: {
          uid: userRecord.uid,
          email: userRecord.email,
          sesionesCerradas: true,
          nota: "El usuario deberá iniciar sesión nuevamente",
        },
      });
    } catch (error) {
      logger.error("❌ Error al revocar acceso:", error);
      return res.status(500).json({
        success: false,
        error: "Error al revocar acceso",
        detalles: error.message,
      });
    }
  });
});

/**
 * Función para verificar y habilitar un usuario
 * Útil para verificar si un usuario está deshabilitado y habilitarlo
 *
 * Uso: POST con { email: "email@example.com" } o { uid: "userId" }
 */
exports.verificarYHabilitarUsuario = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      const {uid, email} = req.body;

      if (!uid && !email) {
        return res.status(400).json({
          success: false,
          message: "Se requiere uid o email del usuario",
        });
      }

      let userRecord;
      try {
        if (uid) {
          userRecord = await admin.auth().getUser(uid);
        } else {
          userRecord = await admin.auth().getUserByEmail(email);
        }
      } catch (error) {
        return res.status(404).json({
          success: false,
          message: "Usuario no encontrado",
          error: error.message,
        });
      }

      // Si el usuario está deshabilitado, habilitarlo
      if (userRecord.disabled) {
        await admin.auth().updateUser(userRecord.uid, {
          disabled: false,
        });

        logger.info(`✅ Usuario habilitado: ${userRecord.email}`);

        return res.status(200).json({
          success: true,
          message: "Usuario estaba deshabilitado y ha sido habilitado",
          usuario: {
            uid: userRecord.uid,
            email: userRecord.email,
            estabaDeshabilitado: true,
            ahoraHabilitado: true,
          },
        });
      }

      // Usuario ya está habilitado
      return res.status(200).json({
        success: true,
        message: "Usuario está habilitado",
        usuario: {
          uid: userRecord.uid,
          email: userRecord.email,
          deshabilitado: false,
        },
      });
    } catch (error) {
      logger.error("❌ Error al verificar usuario:", error);
      return res.status(500).json({
        success: false,
        error: "Error al verificar usuario",
        detalles: error.message,
      });
    }
  });
});

/**
 * Función de diagnóstico para verificar qué usa el frontend
 * Esta función ayuda a identificar si el frontend usa Firestore
 * directamente o Cloud Functions
 */
exports.diagnosticoFrontend = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      // Intentar obtener token del header
      const authHeader = req.headers.authorization;

      if (authHeader && authHeader.startsWith("Bearer ")) {
        const idToken = authHeader.split("Bearer ")[1];

        try {
          // Intentar verificar el token
          const decodedToken = await admin.auth()
              .verifyIdToken(idToken, true);

          // Obtener información del usuario
          const userRecord = await admin.auth().getUser(decodedToken.uid);

          return res.status(200).json({
            success: true,
            diagnostico: {
              tieneToken: true,
              tokenValido: true,
              tokenRevocado: false,
              usuario: {
                uid: decodedToken.uid,
                email: decodedToken.email,
                disabled: userRecord.disabled,
              },
              recomendaciones: [
                "✅ El frontend puede usar Cloud Functions",
                "✅ Las funciones validan tokens correctamente",
                "⚠️ Si el frontend usa Firestore directamente, " +
                    "necesitas Firestore Security Rules",
              ],
            },
          });
        } catch (error) {
          const tokenRevocado = error.code === "auth/id-token-revoked";
          return res.status(401).json({
            success: false,
            diagnostico: {
              tieneToken: true,
              tokenValido: false,
              tokenRevocado: tokenRevocado,
              error: error.message,
              recomendaciones: [
                "❌ Token inválido o revocado",
                "✅ Esto confirma que las funciones validan tokens",
                "⚠️ Si el frontend sigue funcionando, " +
                    "probablemente usa Firestore directamente",
              ],
            },
          });
        }
      }

      // Si no hay token
      return res.status(200).json({
        success: true,
        diagnostico: {
          tieneToken: false,
          tokenValido: false,
          tokenRevocado: false,
          recomendaciones: [
            "⚠️ No se proporcionó token",
            "ℹ️ Para probar, envía: Authorization: Bearer <token>",
            "ℹ️ Si el frontend funciona sin token, " +
                "probablemente usa Firestore directamente",
          ],
        },
      });
    } catch (error) {
      logger.error("Error en diagnóstico:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });
});

/**
 * Función de diagnóstico específica para el proceso de login
 * Registra todos los intentos de login y acceso durante la autenticación
 */
exports.diagnosticoLogin = onRequest(async (req, res) => {
  cors(req, res, async () => {
    logger.info(
        `🔍 [LOGIN-DIAGNOSTICO] Iniciado - Método: ${req.method}, ` +
        `IP: ${req.ip || req.headers["x-forwarded-for"] || "desconocida"}`,
    );

    const diagnostico = {
      timestamp: new Date().toISOString(),
      metodo: req.method,
      ip: req.ip || req.headers["x-forwarded-for"] || "desconocida",
      headers: {
        authorization: req.headers.authorization ? "presente" : "ausente",
        contentType: req.headers["content-type"] || "no especificado",
      },
      body: req.body ? "presente" : "ausente",
      tokenInfo: null,
      firestoreAccess: null,
      errores: [],
    };

    try {
      // Intentar obtener token del header
      const authHeader = req.headers.authorization;

      if (authHeader && authHeader.startsWith("Bearer ")) {
        const idToken = authHeader.split("Bearer ")[1];
        diagnostico.tokenInfo = {
          presente: true,
          longitud: idToken.length,
          formato: "Bearer token",
        };

        logger.info("🔍 [LOGIN-DIAGNOSTICO] Token encontrado, verificando...");

        try {
          // Intentar verificar el token
          const decodedToken = await admin.auth()
              .verifyIdToken(idToken, true);

          logger.info(
              `✅ [LOGIN-DIAGNOSTICO] Token válido - ` +
              `Usuario: ${decodedToken.email} (UID: ${decodedToken.uid})`,
          );

          // Obtener información del usuario
          const userRecord = await admin.auth().getUser(decodedToken.uid);

          // Intentar acceder a Firestore para verificar permisos
          try {
            const configDoc = await admin.firestore()
                .collection("Config")
                .limit(1)
                .get();
            diagnostico.firestoreAccess = {
              puedeLeerConfig: true,
              documentosEncontrados: configDoc.size,
            };
            logger.info(
                "✅ [LOGIN-DIAGNOSTICO] Acceso a Firestore Config exitoso",
            );
          } catch (firestoreError) {
            diagnostico.firestoreAccess = {
              puedeLeerConfig: false,
              error: firestoreError.message,
            };
            diagnostico.errores.push({
              tipo: "firestore",
              mensaje: firestoreError.message,
            });
            logger.error(
                `❌ [LOGIN-DIAGNOSTICO] Error al acceder a Firestore: ` +
                `${firestoreError.message}`,
            );
          }

          diagnostico.tokenInfo = {
            ...diagnostico.tokenInfo,
            valido: true,
            revocado: false,
            usuario: {
              uid: decodedToken.uid,
              email: decodedToken.email,
              disabled: userRecord.disabled,
            },
          };

          return res.status(200).json({
            success: true,
            diagnostico: diagnostico,
            recomendaciones: [
              "✅ Token válido y usuario activo",
              "✅ El frontend puede usar Cloud Functions",
              "✅ Las funciones validan tokens correctamente",
            ],
          });
        } catch (error) {
          const tokenRevocado = error.code === "auth/id-token-revoked";
          diagnostico.tokenInfo = {
            ...diagnostico.tokenInfo,
            valido: false,
            revocado: tokenRevocado,
            error: error.message,
            codigoError: error.code,
          };
          diagnostico.errores.push({
            tipo: "token",
            mensaje: error.message,
            codigo: error.code,
          });

          logger.error(
              `❌ [LOGIN-DIAGNOSTICO] Error al verificar token: ` +
              `${error.code} - ${error.message}`,
          );

          return res.status(401).json({
            success: false,
            diagnostico: diagnostico,
            recomendaciones: [
              "❌ Token inválido o revocado",
              "✅ Esto confirma que las funciones validan tokens",
              "⚠️ Si el frontend sigue funcionando, " +
                  "probablemente usa Firestore directamente",
            ],
          });
        }
      }

      // Si no hay token
      diagnostico.tokenInfo = {
        presente: false,
        valido: false,
        revocado: false,
      };

      logger.warn("⚠️ [LOGIN-DIAGNOSTICO] No se proporcionó token");

      return res.status(200).json({
        success: true,
        diagnostico: diagnostico,
        recomendaciones: [
          "⚠️ No se proporcionó token",
          "ℹ️ Para probar, envía: Authorization: Bearer <token>",
          "ℹ️ Si el frontend funciona sin token, " +
              "probablemente usa Firestore directamente",
        ],
      });
    } catch (error) {
      logger.error(
          `❌ [LOGIN-DIAGNOSTICO] Error inesperado: ${error.message}`,
          error,
      );
      diagnostico.errores.push({
        tipo: "inesperado",
        mensaje: error.message,
      });
      return res.status(500).json({
        success: false,
        diagnostico: diagnostico,
        error: error.message,
      });
    }
  });
});

exports.listarUsuarios = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      // Requiere token de seguridad
      const tokenSeguridad = req.body.tokenSeguridad;
      if (tokenSeguridad !== "EMERGENCIA_SEGURIDAD_2024") {
        return res.status(401).json({
          success: false,
          message: "Token de seguridad requerido",
        });
      }

      const usuarios = [];
      let nextPageToken;

      do {
        const listUsersResult = await admin.auth()
            .listUsers(1000, nextPageToken);

        for (const userRecord of listUsersResult.users) {
          usuarios.push({
            uid: userRecord.uid,
            email: userRecord.email,
            deshabilitado: userRecord.disabled || false,
            fechaCreacion: userRecord.metadata.creationTime,
            ultimoAcceso: userRecord.metadata.lastSignInTime,
            proveedores: userRecord.providerData.map((p) => p.providerId),
          });
        }

        nextPageToken = listUsersResult.pageToken;
      } while (nextPageToken);

      return res.status(200).json({
        success: true,
        totalUsuarios: usuarios.length,
        usuarios: usuarios,
      });
    } catch (error) {
      logger.error("❌ Error al listar usuarios:", error);
      return res.status(500).json({
        success: false,
        error: "Error al listar usuarios",
        detalles: error.message,
      });
    }
  });
});
