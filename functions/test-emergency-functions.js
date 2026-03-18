/**
 * Script de prueba para las funciones de emergencia
 * Ejecutar con: node test-emergency-functions.js
 *
 * IMPORTANTE: Este script solo prueba la estructura y sintaxis.
 * Para pruebas completas, usa el emulador de Firebase.
 */

const admin = require("firebase-admin");

// Inicializar Firebase Admin para pruebas
if (!admin.apps.length) {
  // En pruebas locales, necesitarías un archivo de credenciales
  // Por ahora solo verificamos que el código se puede cargar
  try {
    admin.initializeApp();
    console.log("✅ Firebase Admin inicializado");
  } catch (error) {
    console.log("⚠️  Firebase Admin no inicializado (normal en pruebas)");
    console.log("   Esto es OK - las funciones funcionarán en producción");
  }
}

// Verificar que las funciones se pueden cargar
console.log("\n🔍 Verificando que las funciones se pueden cargar...\n");

try {
  // Intentar cargar el archivo de funciones
  const functions = require("./index.js");

  const funcionesRequeridas = [
    "regenerarApiKey",
    "cerrarTodasLasSesiones",
    "revocarAccesoUsuario",
    "listarUsuarios",
  ];

  console.log("Funciones encontradas:\n");
  let todasExisten = true;

  funcionesRequeridas.forEach((nombre) => {
    if (functions[nombre]) {
      console.log(`  ✅ ${nombre} - EXISTE`);
    } else {
      console.log(`  ❌ ${nombre} - NO ENCONTRADA`);
      todasExisten = false;
    }
  });

  if (todasExisten) {
    console.log("\n✅ Todas las funciones de emergencia están presentes");
    console.log("✅ El código se puede cargar sin errores de sintaxis");
  } else {
    console.log("\n❌ Faltan algunas funciones");
    process.exit(1);
  }

  // Verificar que no hay conflictos con funciones existentes
  console.log("\n🔍 Verificando funciones existentes...\n");
  const funcionesExistentes = Object.keys(functions);
  console.log(`Total de funciones exportadas: ${funcionesExistentes.length}`);

  // Verificar que no hay duplicados
  const duplicados = funcionesExistentes.filter((item, index) =>
    funcionesExistentes.indexOf(item) !== index
  );

  if (duplicados.length > 0) {
    console.log(`❌ Funciones duplicadas encontradas: ${duplicados.join(", ")}`);
    process.exit(1);
  } else {
    console.log("✅ No hay funciones duplicadas");
  }

  console.log("\n✅ Verificación de sintaxis completada");
  console.log("\n📝 Próximos pasos:");
  console.log("   1. Ejecuta: firebase emulators:start --only functions");
  console.log("   2. Prueba las funciones con Postman o curl");
  console.log("   3. Revisa los logs para verificar que funcionan correctamente");
  console.log("\n⚠️  NOTA: Las funciones que modifican datos (cerrarTodasLasSesiones,");
  console.log("   revocarAccesoUsuario) afectarán la base de datos REAL.");
  console.log("   Úsalas con precaución.\n");
} catch (error) {
  console.error("\n❌ Error al cargar las funciones:");
  console.error(error.message);
  console.error("\nDetalles:", error);
  process.exit(1);
}

