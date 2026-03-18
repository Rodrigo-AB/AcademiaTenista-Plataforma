# Instrucciones para Cerrar Sesiones SIN Desplegar

## 🎯 Objetivo
Cerrar todas las sesiones o revocar acceso de usuarios específicos **sin necesidad de desplegar funciones**.

## 📋 Requisitos

1. **Credenciales de Service Account** de Google Cloud
2. **Node.js** instalado
3. **Acceso al proyecto** (aunque sea Editor)

## 🔧 Configuración Paso a Paso

### Paso 1: Obtener Credenciales de Service Account

1. Ve a: https://console.cloud.google.com/iam-admin/serviceaccounts?project=tenistapp2000
2. Click en "CREATE SERVICE ACCOUNT" (o usa uno existente)
3. Dale un nombre (ej: "cerrar-sesiones-script")
4. Asigna el rol: **"Firebase Admin SDK Administrator Service Agent"**
5. Click en "DONE"
6. Click en el service account creado
7. Ve a la pestaña "KEYS"
8. Click en "ADD KEY" → "Create new key"
9. Selecciona "JSON"
10. Descarga el archivo JSON

### Paso 2: Configurar Credenciales

**Opción A: Variable de entorno (Recomendado)**

En PowerShell:
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="B:\ruta\completa\al\archivo-descargado.json"
```

En CMD:
```cmd
set GOOGLE_APPLICATION_CREDENTIALS=B:\ruta\completa\al\archivo-descargado.json
```

**Opción B: Modificar el script**

Edita `cerrar-sesiones-local.js` y descomenta/modifica:
```javascript
const serviceAccount = require("./tu-archivo-key.json");
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
```

### Paso 3: Instalar Dependencias (si no están)

```bash
cd functions
npm install firebase-admin
```

### Paso 4: Ejecutar el Script

**Para cerrar TODAS las sesiones:**
```bash
node cerrar-sesiones-local.js --todas
```

**Para revocar acceso de un usuario específico:**
```bash
node cerrar-sesiones-local.js --usuario email@del-ex-desarrollador.com
```

## ⚠️ ADVERTENCIAS IMPORTANTES

1. **Esto afecta la base de datos REAL** - No es una prueba
2. **Cerrar todas las sesiones** afectará a TODOS los usuarios
3. **Asegúrate de tener las credenciales correctas** del proyecto
4. **Guarda el archivo JSON de credenciales de forma segura**

## 🔒 Seguridad

- **NO subas el archivo JSON a Git** (ya está en .gitignore)
- **NO compartas las credenciales**
- **Elimina el service account después** si solo lo usaste para esto

## ✅ Verificación

Después de ejecutar, verifica en:
- Firebase Console → Authentication → Users
- Los usuarios deberán iniciar sesión nuevamente
- Si revocaste un usuario específico, debería aparecer como "DISABLED"

## 🆘 Solución de Problemas

**Error: "Permission denied"**
- Verifica que el service account tenga el rol correcto
- Verifica que las credenciales sean del proyecto correcto

**Error: "Cannot find module firebase-admin"**
- Ejecuta: `npm install firebase-admin` en la carpeta functions

**Error: "GOOGLE_APPLICATION_CREDENTIALS not set"**
- Configura la variable de entorno o modifica el script para usar el archivo directamente

