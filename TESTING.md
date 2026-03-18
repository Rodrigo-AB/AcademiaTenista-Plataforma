# Guía de Pruebas - Funciones de Emergencia

## ✅ Verificación Pre-Despliegue

### Paso 1: Verificar Sintaxis y Estructura

```bash
cd functions
node test-emergency-functions.js
```

Este script verifica:
- ✅ Que todas las funciones se pueden cargar
- ✅ Que no hay errores de sintaxis
- ✅ Que no hay funciones duplicadas
- ✅ Que no hay conflictos con funciones existentes

### Paso 2: Verificar con Linter

```bash
cd functions
npm run lint
```

### Paso 3: Probar Localmente con Emulador (OPCIONAL)

**⚠️ IMPORTANTE:** El emulador NO puede probar completamente las funciones de Auth y Firestore reales, pero puedes verificar que se ejecutan sin errores.

```bash
# Instalar emulador si no lo tienes
npm install -g firebase-tools

# Iniciar emulador
firebase emulators:start --only functions

# En otra terminal, probar una función
curl -X POST http://localhost:5001/tenistapp2000/us-central1/listarUsuarios \
  -H "Content-Type: application/json" \
  -d '{"tokenSeguridad": "EMERGENCIA_SEGURIDAD_2024"}'
```

### Paso 4: Verificar que No Interfieren con Funciones Existentes

Las nuevas funciones:
- ✅ Usan el mismo patrón que las existentes (`onRequest` con `cors`)
- ✅ No modifican código existente
- ✅ Solo agregan nuevas exportaciones
- ✅ No afectan funciones programadas (`onSchedule`)

**Verificación manual:**
1. Revisa que las funciones existentes (`correo`, `correoBienvenida`, etc.) siguen funcionando
2. Las funciones programadas (`numeroJugadores`, `numeroMuestras`, etc.) no se ven afectadas

## 🧪 Pruebas de Funciones Específicas

### 1. `regenerarApiKey` - SEGURA para probar

**Qué hace:** Crea/actualiza un documento en Firestore

**Riesgo:** Bajo - Solo escribe en Firestore, no afecta usuarios

**Prueba:**
```bash
curl -X POST https://[region]-tenistapp2000.cloudfunctions.net/regenerarApiKey \
  -H "Content-Type: application/json" \
  -d '{"collection": "Config", "docId": "apiKey"}'
```

**Verificar:**
- Revisa en Firestore Console que se creó/actualizó `Config/apiKey`
- El API key debe ser una cadena hexadecimal de 64 caracteres

### 2. `listarUsuarios` - SEGURA para probar

**Qué hace:** Solo lee información de usuarios, no modifica nada

**Riesgo:** Muy bajo - Solo lectura

**Prueba:**
```bash
curl -X POST https://[region]-tenistapp2000.cloudfunctions.net/listarUsuarios \
  -H "Content-Type: application/json" \
  -d '{"tokenSeguridad": "EMERGENCIA_SEGURIDAD_2024"}'
```

**Verificar:**
- Debe retornar una lista de usuarios con sus datos
- No debe modificar ningún usuario

### 3. `revocarAccesoUsuario` - ⚠️ CUIDADO

**Qué hace:** Deshabilita un usuario y revoca sus tokens

**Riesgo:** ALTO - Afecta usuarios reales

**Prueba SOLO con un usuario de prueba:**
```bash
# Crear un usuario de prueba primero en Firebase Console
# Luego probar:
curl -X POST https://[region]-tenistapp2000.cloudfunctions.net/revocarAccesoUsuario \
  -H "Content-Type: application/json" \
  -d '{"email": "usuario-prueba@test.com"}'
```

**Verificar:**
- El usuario debe aparecer como deshabilitado en Firebase Console
- El usuario no podrá iniciar sesión

### 4. `cerrarTodasLasSesiones` - ⚠️ MUY CUIDADO

**Qué hace:** Cierra TODAS las sesiones de TODOS los usuarios

**Riesgo:** MUY ALTO - Afecta a todos los usuarios

**⚠️ NO PROBAR EN PRODUCCIÓN A MENOS QUE SEA NECESARIO**

**Si necesitas probarla:**
```bash
curl -X POST https://[region]-tenistapp2000.cloudfunctions.net/cerrarTodasLasSesiones \
  -H "Content-Type: application/json" \
  -d '{"confirmar": "CONFIRMAR_CERRAR_TODAS_LAS_SESIONES"}'
```

**Verificar:**
- Todos los usuarios deberán iniciar sesión nuevamente
- Revisa los logs para ver cuántos usuarios se procesaron

## 📋 Checklist Pre-Despliegue

- [ ] Ejecutado `node test-emergency-functions.js` sin errores
- [ ] Ejecutado `npm run lint` sin errores
- [ ] Revisado que no hay conflictos con funciones existentes
- [ ] Entendido qué hace cada función
- [ ] Tener plan de rollback si algo sale mal
- [ ] Tener acceso a Firebase Console para monitorear

## 🚀 Despliegue Seguro

### Opción 1: Desplegar solo funciones nuevas (RECOMENDADO)

```bash
firebase deploy --only functions:regenerarApiKey,functions:listarUsuarios
```

Esto despliega solo las funciones seguras primero. Luego puedes desplegar las otras cuando las necesites.

### Opción 2: Desplegar todas

```bash
firebase deploy --only functions
```

## 🔄 Rollback (Si algo sale mal)

Si necesitas revertir:

```bash
# Ver versiones anteriores
firebase functions:log

# O simplemente eliminar las funciones problemáticas del código
# y volver a desplegar
```

## 📞 Monitoreo Post-Despliegue

1. Revisa los logs: `firebase functions:log`
2. Monitorea Firebase Console → Functions
3. Verifica que las funciones existentes siguen funcionando
4. Prueba una función nueva con un caso simple primero

