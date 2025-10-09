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
const admin = require("firebase-admin");
const {onRequest} = require("firebase-functions/v2/https");
const nodemailer = require("nodemailer");
const cors = require("cors")({origin: true});

const accountSid = "REMOVED_TWILIO_SID";
const authToken = "REMOVED_TWILIO_TOKEN";
const twilioPhone = "REMOVED_TWILIO_PHONE";
const client = require("twilio")(accountSid, authToken);

// Inicializar Firebase Admin si no está inicializado
if (!admin.apps.length) {
  admin.initializeApp();
}

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465, // o usa 587 si prefieres STARTTLS
  secure: true, // true para 465, false para 587
  auth: {
    user: "REMOVED_GMAIL_USER",
    pass: "REMOVED_GMAIL_PASS",
  },
});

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
exports.correo = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
      }

      const data = req.body;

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
        from: "Tenista <REMOVED_GMAIL_USER>",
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
                📍 Ubicación: ${nombreAcademia}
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

      await transporter.sendMail(mailOptions)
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
exports.correoBienvenida = onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        return res.status(405).send("Método no permitido. Usa POST.");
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
        from: "Tenista <REMOVED_GMAIL_USER>",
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
                📍 Ubicación: ${data.academia ? nombreAcademia :
                  "Academia Tenista"}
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

      await transporter.sendMail(mailOptions)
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
              from: "Tenista <REMOVED_GMAIL_USER>",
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
                      📍 Ubicación: ${nombreAcademia}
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

            await transporter.sendMail(mailOptions)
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
            from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptions)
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
            from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptions)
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
            from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptions)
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
                from: "Tenista <REMOVED_GMAIL_USER>",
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
                from: "Tenista <REMOVED_GMAIL_USER>",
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
                from: "Tenista <REMOVED_GMAIL_USER>",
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
            await transporter.sendMail(mailOptions)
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
            from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptions)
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
            from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptions)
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
            from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptions)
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
                from: "Tenista <REMOVED_GMAIL_USER>",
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
                from: "Tenista <REMOVED_GMAIL_USER>",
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
                from: "Tenista <REMOVED_GMAIL_USER>",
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
            await transporter.sendMail(mailOptions)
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
        from: "Tenista <REMOVED_GMAIL_USER>",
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
        from: "Tenista <REMOVED_GMAIL_USER>",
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
        from: "Tenista <REMOVED_GMAIL_USER>",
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
          await transporter.sendMail(mailOptionsInmediato)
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
            await transporter.sendMail(mailOptionsInmediato)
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
            await transporter.sendMail(mailOptionsTresDias)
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
            await transporter.sendMail(mailOptionsSieteDias)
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
                await transporter.sendMail(mailOptionsInmediato)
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
                await transporter.sendMail(mailOptionsTresDias)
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
                await transporter.sendMail(mailOptionsSieteDias)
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
                  from: "Tenista <REMOVED_GMAIL_USER>",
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

                await transporter.sendMail(mailOptions)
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

// Funcion de prueba para los mensajes SMS con Twilio
exports.smsTwilioTest = onRequest(async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).send("Metodo no permitido");
  }

  await sendSMS(req.body).then((response) => {
    res.status(200).send(response);
  }).catch((error) => {
    logger.info("Error insesperado: ", error);
    res.status(405).send("Error inesperado. ", error);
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
    const sms = await client.messages.create({
      body: message,
      from: twilioPhone,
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
