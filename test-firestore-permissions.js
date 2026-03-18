/**
 * Script para verificar permisos de Firestore
 * 
 * Este script intenta leer/escribir en diferentes colecciones
 * para verificar qué permisos están activos.
 * 
 * USO:
 * 1. Asegúrate de tener Firebase configurado
 * 2. Ejecuta: node test-firestore-permissions.js
 */

const admin = require('firebase-admin');

// Inicializar Firebase Admin (requiere credenciales)
// NOTA: Este script requiere un archivo de credenciales
// Si no tienes uno, usa el método de verificación en el navegador

async function testPermissions() {
    console.log('🔍 Verificando permisos de Firestore...\n');

    try {
        // Inicializar Firebase Admin
        // NOTA: Ajusta la ruta a tu archivo de credenciales
        const serviceAccount = require('./functions/key.json');
        
        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
        }

        const db = admin.firestore();

        // Test 1: Leer Config (debería funcionar - lectura pública)
        console.log('📖 Test 1: Leer Config (lectura pública esperada)...');
        try {
            const configDoc = await db.collection('Config').doc('sessionInvalidation').get();
            console.log('   ✅ Config: Lectura permitida');
        } catch (e) {
            console.log('   ❌ Config: Error -', e.message);
        }

        // Test 2: Leer Academias (debería funcionar - lectura pública)
        console.log('\n📖 Test 2: Leer Academias (lectura pública esperada)...');
        try {
            const academias = await db.collection('Academias').limit(1).get();
            console.log('   ✅ Academias: Lectura permitida');
        } catch (e) {
            console.log('   ❌ Academias: Error -', e.message);
        }

        // Test 3: Leer ClaseMuestra (requiere autenticación)
        console.log('\n📖 Test 3: Leer ClaseMuestra (requiere autenticación)...');
        try {
            const muestra = await db.collection('ClaseMuestra').limit(1).get();
            console.log('   ✅ ClaseMuestra: Lectura permitida (con Admin SDK)');
            console.log('   ⚠️  NOTA: Admin SDK siempre tiene permisos, esto no prueba reglas públicas');
        } catch (e) {
            console.log('   ❌ ClaseMuestra: Error -', e.message);
        }

        console.log('\n📋 RESUMEN:');
        console.log('   - Admin SDK siempre tiene permisos completos');
        console.log('   - Este script NO prueba reglas de seguridad para usuarios públicos');
        console.log('   - Para probar reglas públicas, usa el emulador o prueba desde el navegador');
        console.log('\n💡 Para probar reglas públicas:');
        console.log('   1. Usa Firebase Console → Firestore → Reglas');
        console.log('   2. O prueba desde sampleclass.js en el navegador');
        console.log('   3. O usa el emulador: firebase emulators:start --only firestore');

    } catch (error) {
        console.error('❌ Error al inicializar:', error.message);
        console.log('\n💡 Alternativa: Verifica las reglas en Firebase Console');
        console.log('   https://console.firebase.google.com/project/tenistapp2000/firestore/rules');
    }
}

// Ejecutar solo si se llama directamente
if (require.main === module) {
    testPermissions().then(() => {
        console.log('\n✅ Verificación completada');
        process.exit(0);
    }).catch((error) => {
        console.error('❌ Error:', error);
        process.exit(1);
    });
}

module.exports = { testPermissions };



