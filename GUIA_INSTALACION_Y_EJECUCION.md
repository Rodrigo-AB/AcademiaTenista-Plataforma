# 🚀 GUÍA DE INSTALACIÓN Y EJECUCIÓN - PROYECTO TENISTA

Esta guía te ayudará a configurar y ejecutar cada componente del sistema de gestión de academias de tenis.

---

## 📋 REQUISITOS PREVIOS DEL SISTEMA

### Software Necesario:

1. **Node.js** (versión 18 o superior)
   - Descargar desde: https://nodejs.org/
   - Verificar instalación: `node --version`
   - Verificar npm: `npm --version`

2. **Python** (versión 3.8 o superior) - Solo para scripts de DB
   - Descargar desde: https://www.python.org/
   - Verificar instalación: `python --version`

3. **Git** (opcional, para clonar repositorios)
   - Descargar desde: https://git-scm.com/

4. **Firebase CLI** (para Cloud Functions)
   ```bash
   npm install -g firebase-tools
   firebase login
   ```

5. **Expo CLI** (para aplicaciones móviles)
   ```bash
   npm install -g expo-cli
   ```

### Para Aplicaciones Móviles (Opcional):

- **Android Studio** (para Android)
- **Xcode** (para iOS - solo macOS)
- **Expo Go App** (alternativa más fácil):
  - Android: https://play.google.com/store/apps/details?id=host.exp.exponent
  - iOS: https://apps.apple.com/app/expo-go/id982107779

---

## 🗂️ ESTRUCTURA DEL PROYECTO

```
TenistaProject/
├── tenistaweb/          # Aplicación Web React
├── tenistaapp/          # App Móvil (React Native/Expo)
├── admin/               # App Admin (React Native/Expo)
├── tenistaserver/       # Firebase Cloud Functions
│   └── functions/
├── tenistahost/         # Configuración de Hosting
└── DB/                  # Scripts Python para base de datos
```

---

## 1️⃣ APLICACIÓN WEB (tenistaweb)

### Instalación:

```bash
cd tenistaweb
npm install
```

### Configuración:

La aplicación ya está configurada con Firebase. El archivo de configuración está en:
- `tenistaweb/src/assets/connections.js`

**Configuración actual:**
- Project ID: `tenistapp2000`
- API Key: Ya configurada

### Ejecución:

```bash
# Modo desarrollo
npm start

# La aplicación se abrirá en: http://localhost:3000
```

### Verificación:

✅ **Verificar que funciona:**
1. La aplicación debe abrirse en el navegador
2. Debe mostrar la pantalla de login o splash
3. No debe haber errores en la consola del navegador (F12)
4. Debe conectarse a Firebase sin errores

### Build para Producción:

```bash
npm run build
# Los archivos se generan en la carpeta build/
```

---

## 2️⃣ APLICACIÓN MÓVIL (tenistaapp)

### Instalación:

```bash
cd tenistaapp
npm install
```

### Configuración:

La configuración de Firebase está en:
- `tenistaapp/firebase/config.ts`

**Configuración actual:**
- Project ID: `tenistapp2000`
- API Key: Ya configurada

### Ejecución:

#### Opción 1: Usando Expo Go (Recomendado para desarrollo)

```bash
npm start
# O
expo start
```

Esto abrirá el Metro Bundler. Luego:
- Presiona `a` para abrir en Android
- Presiona `i` para abrir en iOS
- Presiona `w` para abrir en navegador web
- Escanea el código QR con Expo Go app

#### Opción 2: Emulador Android

```bash
npm run android
# Requiere Android Studio y emulador configurado
```

#### Opción 3: Simulador iOS (solo macOS)

```bash
npm run ios
# Requiere Xcode instalado
```

#### Opción 4: Navegador Web

```bash
npm run web
# O
expo start --web
```

### Verificación:

✅ **Verificar que funciona:**
1. La app debe cargar sin errores
2. Debe mostrar la pantalla inicial
3. No debe haber errores en la consola de Metro Bundler
4. Debe conectarse a Firebase correctamente

### Solución de Problemas:

- **Error de dependencias:** `npm install --legacy-peer-deps`
- **Error de Expo:** `npx expo install --fix`
- **Cache corrupto:** `expo start -c` (limpia cache)

---

## 3️⃣ APLICACIÓN ADMIN (admin)

### Instalación:

```bash
cd admin
npm install
```

### Configuración:

La configuración de Firebase está en:
- `admin/assets/extras/connections.js`

### Ejecución:

```bash
npm start
# O
expo start
```

Luego usa las mismas opciones que `tenistaapp`:
- `a` para Android
- `i` para iOS
- `w` para web
- Escanear QR con Expo Go

### Verificación:

✅ **Verificar que funciona:**
1. La app debe cargar correctamente
2. Debe mostrar la pantalla de login/admin
3. Sin errores en la consola

---

## 4️⃣ FIREBASE CLOUD FUNCTIONS (tenistaserver)

### Instalación:

```bash
cd tenistaserver
npm install

cd functions
npm install
```

### Configuración:

⚠️ **IMPORTANTE:** Necesitas configurar las credenciales como variables de entorno.

#### Opción 1: Usando Firebase Functions Config (Recomendado)

```bash
cd tenistaserver/functions

# Configurar credenciales de Twilio
firebase functions:config:set twilio.account_sid="TU_ACCOUNT_SID"
firebase functions:config:set twilio.auth_token="TU_AUTH_TOKEN"
firebase functions:config:set twilio.phone="TU_NUMERO_TWILIO"

# Configurar credenciales de Email
firebase functions:config:set email.user="tu_email@gmail.com"
firebase functions:config:set email.pass="tu_contraseña_app"
```

Luego actualiza `functions/index.js` para usar:
```javascript
const accountSid = functions.config().twilio.account_sid;
const authToken = functions.config().twilio.auth_token;
// etc...
```

#### Opción 2: Variables de Entorno (Alternativa)

Crea un archivo `.env` en `tenistaserver/functions/`:
```
TWILIO_ACCOUNT_SID=tu_account_sid
TWILIO_AUTH_TOKEN=tu_auth_token
TWILIO_PHONE=+14452730791
EMAIL_USER=tenistapp@gmail.com
EMAIL_PASS=tu_contraseña
```

### Ejecución Local (Emulador):

```bash
cd tenistaserver
firebase emulators:start --only functions
```

Esto iniciará el emulador en: `http://localhost:5001`

### Deploy a Producción:

```bash
cd tenistaserver
firebase deploy --only functions
```

### Verificación:

✅ **Verificar que funciona:**
1. Las funciones deben desplegarse sin errores
2. Puedes probar las funciones desde Firebase Console
3. Los logs deben mostrar ejecuciones correctas

### Funciones Disponibles:

- `correo` - Envía emails de confirmación de clase muestra
- `correoBienvenida` - Envía emails de bienvenida
- `numeroJugadores` - Actualiza número de jugadores (programada)
- `numeroMuestras` - Actualiza clases muestra (programada)
- `funnelProximas` - Envía recordatorios (programada)
- `funnelNoAsistidas` - Maneja clases no asistidas (programada)
- `funnelAsistidas` - Seguimiento de clases asistidas (programada)
- `funnelProspectos` - Maneja prospectos (programada)
- `funnelCancelacion` - Cancela clases automáticamente (programada)
- `smsTwilioTest` - Prueba de SMS
- `twilioMessagesReciever` - Recibe mensajes SMS

---

## 5️⃣ SCRIPTS DE BASE DE DATOS (DB)

### Instalación:

```bash
cd DB
pip install -r requirements.txt
```

Si no hay `requirements.txt`, instala manualmente:
```bash
pip install pandas firebase-admin openpyxl
```

### Configuración:

⚠️ **IMPORTANTE:** Necesitas el archivo `key.json` de Firebase Service Account.

1. Ve a Firebase Console → Project Settings → Service Accounts
2. Genera una nueva clave privada
3. Guarda el archivo como `DB/key.json`

### Scripts Disponibles:

#### `db.py` - Importar jugadores desde Excel
```bash
python db.py
# Requiere archivo: BDD TENISTAPP.xlsx en la misma carpeta
```

#### `db2.py` - Actualizar límite de jugadores
```bash
python db2.py
```

#### `db3.py` - Consultar clases muestra
```bash
python db3.py
```

#### `db4.py` - Análisis de clases muestra
```bash
python db4.py
```

#### `createXMLX.py` - Crear archivos Excel
```bash
python createXMLX.py
```

#### `tenista_server.py` - ⚠️ NO USAR EN PRODUCCIÓN
Este es un script personal que envía emails. Debe eliminarse o moverse.

### Verificación:

✅ **Verificar que funciona:**
1. Los scripts deben ejecutarse sin errores
2. Deben conectarse a Firebase correctamente
3. Los datos deben actualizarse en Firestore

---

## 6️⃣ HOSTING (tenistahost)

### Configuración:

El hosting está configurado en `tenistahost/firebase.json`

### Deploy:

```bash
cd tenistahost
firebase deploy --only hosting
```

---

## ✅ CHECKLIST DE VERIFICACIÓN COMPLETA

### 1. Aplicación Web
- [ ] `npm install` ejecutado sin errores
- [ ] `npm start` inicia correctamente
- [ ] Se abre en http://localhost:3000
- [ ] No hay errores en consola del navegador
- [ ] Se conecta a Firebase

### 2. Aplicación Móvil (tenistaapp)
- [ ] `npm install` ejecutado sin errores
- [ ] `npm start` inicia Metro Bundler
- [ ] Se puede abrir en Expo Go o emulador
- [ ] No hay errores en la consola
- [ ] Se conecta a Firebase

### 3. Aplicación Admin
- [ ] `npm install` ejecutado sin errores
- [ ] `npm start` inicia correctamente
- [ ] Se puede abrir en dispositivo/emulador
- [ ] Sin errores

### 4. Cloud Functions
- [ ] `npm install` en raíz y functions/
- [ ] Credenciales configuradas
- [ ] `firebase emulators:start` funciona
- [ ] Las funciones se pueden invocar

### 5. Scripts Python
- [ ] Python instalado
- [ ] Dependencias instaladas (`pip install`)
- [ ] `key.json` configurado
- [ ] Scripts ejecutan sin errores

---

## 🔧 SOLUCIÓN DE PROBLEMAS COMUNES

### Error: "Module not found"
```bash
# Eliminar node_modules y reinstalar
rm -rf node_modules package-lock.json
npm install
```

### Error: "Firebase permission denied"
- Verificar que `key.json` esté presente y sea válido
- Verificar permisos en Firebase Console

### Error: "Port already in use"
```bash
# Cambiar puerto para React
PORT=3001 npm start

# O matar el proceso
# Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac:
lsof -ti:3000 | xargs kill
```

### Error: "Expo connection failed"
- Verificar que el dispositivo/emulador esté en la misma red
- Probar con `expo start --tunnel`

### Error: "Firebase Functions timeout"
- Verificar que las credenciales estén correctas
- Revisar logs en Firebase Console

### Error: Python "No module named"
```bash
pip install <nombre_modulo>
# O
pip install -r requirements.txt
```

---

## 🔐 CONFIGURACIÓN DE SEGURIDAD

### ⚠️ ANTES DE EJECUTAR EN PRODUCCIÓN:

1. **Mover todas las credenciales a variables de entorno**
2. **Regenerar todas las claves expuestas**
3. **Agregar archivos sensibles a `.gitignore`**
4. **Configurar Firebase Security Rules**
5. **Habilitar autenticación en Firebase**

### Archivos que NO deben estar en el repositorio:

- `DB/key.json`
- `.env` (cualquier archivo .env)
- `credentials/` (carpeta completa)
- Cualquier archivo con contraseñas

---

## 📱 PRUEBAS EN DISPOSITIVOS REALES

### Android:
1. Conectar dispositivo por USB
2. Habilitar "Depuración USB" en opciones de desarrollador
3. Ejecutar: `npm run android`

### iOS:
1. Conectar dispositivo por USB
2. Abrir Xcode y confiar en el certificado
3. Ejecutar: `npm run ios`

### Expo Go (Más fácil):
1. Instalar Expo Go desde Play Store/App Store
2. Ejecutar: `npm start`
3. Escanear QR code con la app

---

## 🚀 COMANDOS RÁPIDOS DE REFERENCIA

```bash
# Web
cd tenistaweb && npm start

# App Móvil
cd tenistaapp && npm start

# Admin
cd admin && npm start

# Functions (local)
cd tenistaserver && firebase emulators:start --only functions

# Functions (deploy)
cd tenistaserver && firebase deploy --only functions

# Scripts Python
cd DB && python db.py
```

---

## 📞 PRÓXIMOS PASOS

1. ✅ Instalar todas las dependencias
2. ✅ Configurar credenciales de Firebase
3. ✅ Ejecutar cada proyecto individualmente
4. ✅ Verificar que todos funcionan
5. ✅ Configurar variables de entorno
6. ✅ Probar integración entre componentes

---

**¡Listo para desarrollar! 🎾**

Si encuentras algún problema, revisa la sección de "Solución de Problemas" o los logs de error para más detalles.

