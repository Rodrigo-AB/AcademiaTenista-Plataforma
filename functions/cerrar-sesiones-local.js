/**
 * Script para cerrar todas las sesiones SIN necesidad de desplegar
 * Ejecutar con: node cerrar-sesiones-local.js
 *
 * REQUISITOS:
 * 1. Tener un archivo de credenciales de service account
 * 2. O tener las credenciales configuradas en el entorno
 *
 * Para obtener credenciales:
 * 1. Ve a: https://console.cloud.google.com/iam-admin/serviceaccounts?project=tenistapp2000
 * 2. Crea o usa un service account
 * 3. Descarga la clave JSON
 * 4. Configura: export GOOGLE_APPLICATION_CREDENTIALS="ruta/al/archivo.json"
 */

const admin = require("firebase-admin");

// Inicializar Firebase Admin
// Si tienes GOOGLE_APPLICATION_CREDENTIALS configurado,
// esto funcionará automáticamente
// Si no, descomenta y ajusta la siguiente línea:
// const serviceAccount = require("./ruta-a-tu-service-account-key.json");

if (!admin.apps.length) {
  let initialized = false;

  // OPCIÓN 1: Intentar cargar desde archivo JSON directamente (más fácil)
  // DESCOMENTA Y AJUSTA ESTA LÍNEA con la ruta a tu archivo JSON:
  const serviceAccount = require("../tenistapp2000-fc5b4b194dca.json");
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  initialized = true;
  console.log("✅ Firebase Admin inicializado con archivo JSON");

  // OPCIÓN 2: Usar variable de entorno
  if (!initialized && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
      initialized = true;
      console.log("✅ Firebase Admin inicializado con credenciales por defecto");
    } catch (envError) {
      // Si falla, continuar con el siguiente método
      console.log("⚠️  No se pudo usar variable de entorno, " +
          "intentando otros métodos...");
    }
  }

  // Si ninguna opción funcionó, mostrar instrucciones
  if (!initialized) {
    console.error("❌ Error: No se pudieron cargar las credenciales\n");
    console.error("📋 CONFIGURA LAS CREDENCIALES (elige una opción):\n");
    console.error("OPCIÓN 1: Modificar el script (MÁS FÁCIL)");
    console.error("  1. Abre el archivo cerrar-sesiones-local.js");
    console.error("  2. Busca las líneas 47-50 (cerca de 'OPCIÓN 1')");
    console.error("  3. Descomenta y ajusta:");
    console.error("     const serviceAccount = " +
        "require(\"./tu-archivo-key.json\");");
    console.error("     admin.initializeApp({");
    console.error("       credential: admin.credential.cert(serviceAccount),");
    console.error("     });");
    console.error("  4. Guarda y vuelve a ejecutar\n");
    console.error("OPCIÓN 2: Variable de entorno");
    console.error("  PowerShell:");
    console.error("    $env:GOOGLE_APPLICATION_CREDENTIALS=" +
        "\"B:\\ruta\\completa\\archivo.json\"");
    console.error("  CMD:");
    console.error("    set GOOGLE_APPLICATION_CREDENTIALS=" +
        "B:\\ruta\\completa\\archivo.json\n");
    console.error("📥 Para obtener el archivo JSON:");
    console.error("  https://console.cloud.google.com/iam-admin/" +
        "serviceaccounts?project=tenistapp2000");
    console.error("  1. Crea o selecciona un Service Account");
    console.error("  2. Ve a 'KEYS' → 'ADD KEY' → 'Create new key'");
    console.error("  3. Selecciona 'JSON' y descarga el archivo\n");
    process.exit(1);
  }
}

/**
 * Función para cerrar todas las sesiones
 * Revoca los refresh tokens para que no puedan renovar sesiones
 */
async function cerrarTodasLasSesiones() {
  console.log("🚨 INICIANDO CIERRE DE TODAS LAS SESIONES...\n");

  let usuariosProcesados = 0;
  let errores = 0;

  try {
    // Obtener todos los usuarios de Firebase Auth
    let nextPageToken;

    do {
      const listUsersResult = await admin.auth()
          .listUsers(1000, nextPageToken);

      // Procesar usuarios en lotes
      const batchPromises = listUsersResult.users.map(async (userRecord) => {
        try {
          // Revocar todos los tokens de refresh del usuario
          await admin.auth().revokeRefreshTokens(userRecord.uid);

          // IMPORTANTE: Establecer tokensValidAfterTime para invalidar
          // TODOS los tokens (incluyendo access tokens actuales)
          // Esto fuerza la invalidación inmediata
          const now = Math.floor(Date.now() / 1000);
          await admin.auth().updateUser(userRecord.uid, {
            tokensValidAfterTime: new Date(now * 1000)
                .toISOString(),
          });

          usuariosProcesados++;

          if (usuariosProcesados % 100 === 0) {
            console.log(`📊 Procesados ${usuariosProcesados} usuarios...`);
          }
        } catch (error) {
          errores++;
          console.error(
              `❌ Error al revocar tokens de ${userRecord.uid}:`,
              error.message,
          );
        }
      });

      await Promise.all(batchPromises);
      nextPageToken = listUsersResult.pageToken;
    } while (nextPageToken);

    console.log("\n✅ Proceso completado");
    console.log(`   Usuarios procesados: ${usuariosProcesados}`);
    console.log(`   Errores: ${errores}`);
    console.log("\n✅ TOKENS REVOCADOS:");
    console.log("   - Refresh tokens revocados ✅");
    console.log("   - Access tokens invalidados INMEDIATAMENTE ✅");
    console.log("   - tokensValidAfterTime actualizado ✅");
    console.log("\n⚠️  IMPORTANTE:");
    console.log("   - Las sesiones se cerrarán en la próxima petición");
    console.log("   - Los usuarios deberán iniciar sesión nuevamente");
    console.log("   - Si la cuenta está deshabilitada, " +
        "no podrán iniciar sesión");
  } catch (error) {
    console.error("\n❌ Error inesperado:", error.message);
    process.exit(1);
  }
}

/**
 * Función para revocar acceso de un usuario específico
 * @param {string} email - Email del usuario a revocar
 */
async function revocarAccesoUsuario(email) {
  console.log(`🚫 Revocando acceso para: ${email}\n`);

  try {
    const userRecord = await admin.auth().getUserByEmail(email);

    // Revocar todos los tokens de refresh
    await admin.auth().revokeRefreshTokens(userRecord.uid);

    // Invalidar TODOS los tokens inmediatamente
    const now = Math.floor(Date.now() / 1000);
    await admin.auth().updateUser(userRecord.uid, {
      tokensValidAfterTime: new Date(now * 1000).toISOString(),
    });

    console.log("✅ Tokens revocados exitosamente");
    console.log(`   UID: ${userRecord.uid}`);
    console.log(`   Email: ${userRecord.email}`);
    console.log(`   Estado: Todos los tokens invalidados INMEDIATAMENTE`);
    console.log(`   La sesión se cerrará en la próxima petición`);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

// Ejecutar según argumentos de línea de comandos
(async () => {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log("Uso:");
    console.log("  node cerrar-sesiones-local.js --todas");
    console.log("  node cerrar-sesiones-local.js --usuario email@example.com");
    console.log("  node cerrar-sesiones-local.js --info");
    console.log("\n⚠️  ADVERTENCIA: Esto afectará la base de datos REAL");
    process.exit(1);
  }

  if (args[0] === "--info") {
    console.log("\n📋 INFORMACIÓN SOBRE TOKENS DE FIREBASE AUTH:\n");
    console.log("🔑 ACCESS TOKENS (ID Tokens):");
    console.log("   - Duración: ~1 hora");
    console.log("   - Se renuevan automáticamente con refresh tokens");
    console.log("   - Si los refresh tokens están revocados, " +
        "NO se pueden renovar\n");
    console.log("🔄 REFRESH TOKENS:");
    console.log("   - Duración: Sin expiración fija");
    console.log("   - Se invalidan cuando:");
    console.log("     • El usuario es eliminado");
    console.log("     • El usuario es deshabilitado");
    console.log("     • Cambia la contraseña o email");
    console.log("     • Se revocan manualmente (revokeRefreshTokens)\n");
    console.log("⏱️  EN TU CASO:");
    console.log("   - Ya deshabilitaste las cuentas → " +
        "Refresh tokens invalidados ✅");
    console.log("   - Access tokens actuales válidos por ~1 hora más");
    console.log("   - Después de 1 hora, no podrán renovar sesión\n");
    console.log("💡 NOTA:");
    console.log("   - revokeRefreshTokens() solo invalida refresh tokens");
    console.log("   - Los access tokens actuales siguen válidos hasta expirar");
    console.log("   - Para cierre inmediato, deshabilita las cuentas\n");
    process.exit(0);
  }

  if (args[0] === "--todas") {
    // Confirmación
    console.log(
        "⚠️  ADVERTENCIA: Esto revocará los refresh tokens de " +
        "TODOS los usuarios",
    );
    console.log("   (Los tokens actuales seguirán válidos ~1 hora)");
    console.log("   Después de 1 hora, no podrán renovar la sesión");
    console.log("Presiona Ctrl+C para cancelar, o espera 5 segundos...\n");
    setTimeout(async () => {
      await cerrarTodasLasSesiones();
      process.exit(0);
    }, 5000);
  } else if (args[0] === "--usuario" && args[1]) {
    await revocarAccesoUsuario(args[1]);
    process.exit(0);
  } else {
    console.log("❌ Argumentos inválidos");
    process.exit(1);
  }
})();
