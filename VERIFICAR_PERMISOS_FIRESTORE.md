# 🔍 GUÍA PARA VERIFICAR PERMISOS DE FIRESTORE

Esta guía te ayudará a verificar los permisos actuales de Firestore de varias formas.

---

## 📋 MÉTODO 1: Ver Reglas Locales (Archivo)

Las reglas locales están en: `tenistaserver/firestore.rules`

**Resumen de permisos actuales:**

### ✅ Colecciones con Acceso Público (Lectura):
- `Config/{configId}` → `allow read: if true`
- `Academias/{academiaId}` → `allow read: if true`

### 🔒 Colecciones que Requieren Autenticación:
- `ClaseMuestra/{claseId}` → `allow read, write: if isAuthenticated() && isTokenValidAfterInvalidation()`
- `Academias/{academiaId}/Clases/{claseId}` → `allow read, write: if isAuthenticated() && isTokenValidAfterInvalidation()`
- `Academias/{academiaId}/Jugador/{jugadorId}` → `allow read, write: if isAuthenticated() && isTokenValidAfterInvalidation()`
- `Newsletter/{newsletterId}` → `allow read, write: if isAuthenticated() && isTokenValidAfterInvalidation()`

### ⚠️ PROBLEMA IDENTIFICADO:
**`ClaseMuestra` requiere autenticación**, pero la página `sampleclass.js` es **pública** (no requiere login).

---

## 🌐 MÉTODO 2: Verificar en Firebase Console

1. Ve a: https://console.firebase.google.com/
2. Selecciona tu proyecto: `tenistapp2000`
3. Navega a: **Firestore Database** → **Reglas**
4. Ahí verás las reglas desplegadas actualmente

**Nota:** Las reglas en la consola pueden diferir de las locales si no se han desplegado recientemente.

---

## 🔧 MÉTODO 3: Verificar Reglas Desplegadas

**Nota:** Firebase CLI no tiene un comando directo para obtener reglas desplegadas.

**Opciones:**

### Opción A: Ver en Firebase Console (Más fácil)
1. Ve a: https://console.firebase.google.com/
2. Selecciona proyecto: `tenistapp2000`
3. **Firestore Database** → **Reglas**
4. Copia las reglas y compáralas con `tenistaserver/firestore.rules`

### Opción B: Desplegar y Verificar
```bash
cd tenistaserver

# Verificar sintaxis de reglas locales
firebase deploy --only firestore:rules --dry-run

# Si están correctas, desplegar
firebase deploy --only firestore:rules
```

---

## 🧪 MÉTODO 4: Probar Reglas con Emulador (Recomendado)

### Paso 1: Iniciar Emulador

```bash
cd tenistaserver
firebase emulators:start --only firestore
```

### Paso 2: Probar Acceso Público a ClaseMuestra

Abre otra terminal y ejecuta:

```bash
# Probar lectura sin autenticación (debería fallar)
curl -X GET "http://localhost:8080/v1/projects/tenistapp2000/databases/(default)/documents/ClaseMuestra/test@example.com"
```

**Resultado esperado:** Error 403 (Forbidden) porque requiere autenticación.

---

## 📊 MÉTODO 5: Verificar desde el Código (Runtime)

Puedes agregar este código temporalmente en `sampleclass.js` para verificar permisos:

```javascript
// Agregar después de la línea 218 (en savePlayer)
const testPermissions = async () => {
    try {
        // Intentar leer sin autenticación
        const testDoc = await getDoc(doc(db, "ClaseMuestra", "test@example.com"))
        console.log("✅ PERMISOS: Lectura permitida sin autenticación")
    } catch (e) {
        console.log("❌ PERMISOS: Lectura DENEGADA -", e.code, e.message)
        if (e.code === 'permission-denied') {
            console.log("   → Las reglas requieren autenticación")
        }
    }
}
testPermissions()
```

---

## 🔍 MÉTODO 6: Verificar Historial de Cambios

```bash
cd tenistaserver

# Ver historial de Git (si está en Git)
git log --oneline -- firestore.rules

# Ver diferencias con versión anterior
git diff HEAD~1 firestore.rules
```

---

## 📝 RESUMEN DE VERIFICACIÓN

### ✅ Verificado:
- [x] Reglas locales en `tenistaserver/firestore.rules`
- [x] `ClaseMuestra` requiere autenticación (líneas 68-73)
- [x] `Academias` permite lectura pública (línea 52)
- [x] `Config` permite lectura pública (línea 42)

### ⚠️ Problema Encontrado:
- **`ClaseMuestra` requiere autenticación** pero `sampleclass.js` es una página pública
- Esto causa el error: `Missing or insufficient permissions`

### 🔧 Solución Recomendada:
Modificar las reglas para permitir acceso público a `ClaseMuestra` con validaciones:

```javascript
match /ClaseMuestra/{claseId} {
  // Permitir lectura pública (para verificar si existe)
  allow read: if true;
  
  // Permitir escritura pública solo para crear/actualizar con validaciones
  allow create: if request.resource.data.keys().hasAll(['correo_jugador', 'nombre_jugador']);
  allow update: if request.resource.data.keys().hasAll(['isReserved', 'fecha_clase']);
  
  // Escritura completa solo para usuarios autenticados
  allow write: if isAuthenticated() && isTokenValidAfterInvalidation();
}
```

---

## 🚀 PRÓXIMOS PASOS

1. **Verificar reglas en Firebase Console:** 
   - Ve a: https://console.firebase.google.com/project/tenistapp2000/firestore/rules
   - Compara con `tenistaserver/firestore.rules`

2. **Probar con emulador:**
   ```bash
   cd tenistaserver
   firebase emulators:start --only firestore
   ```

3. **Verificar sintaxis antes de desplegar:**
   ```bash
   cd tenistaserver
   firebase deploy --only firestore:rules --dry-run
   ```

4. **Si necesitas actualizar reglas:**
   - Modifica `tenistaserver/firestore.rules`
   - Despliega: `firebase deploy --only firestore:rules`

---

## 📝 VERIFICACIÓN RÁPIDA DESDE EL NAVEGADOR

Abre la consola del navegador en `sampleclass.js` y ejecuta:

```javascript
// Verificar permisos actuales
import { getDoc, doc } from 'firebase/firestore';
import { db } from './assets/connections';

// Intentar leer ClaseMuestra sin autenticación
getDoc(doc(db, "ClaseMuestra", "test@example.com"))
  .then(() => console.log("✅ Lectura permitida"))
  .catch(e => {
    if (e.code === 'permission-denied') {
      console.log("❌ Permisos: Se requiere autenticación");
      console.log("   → Las reglas actuales bloquean acceso público");
    } else {
      console.log("❌ Error:", e.message);
    }
  });
```

**Resultado esperado:** Error `permission-denied` porque las reglas requieren autenticación.

