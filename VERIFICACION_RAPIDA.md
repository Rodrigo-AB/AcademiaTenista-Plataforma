# ⚡ VERIFICACIÓN RÁPIDA DEL SISTEMA

Guía rápida para verificar que todos los componentes funcionan correctamente.

---

## 🚀 INICIO RÁPIDO

### 1. Verificar Instalaciones Base

```bash
# Verificar Node.js
node --version
# Debe mostrar: v18.x.x o superior

# Verificar npm
npm --version
# Debe mostrar: 9.x.x o superior

# Verificar Python
python --version
# Debe mostrar: Python 3.8.x o superior

# Verificar Firebase CLI
firebase --version
# Si no está instalado: npm install -g firebase-tools

# Verificar Expo CLI
expo --version
# Si no está instalado: npm install -g expo-cli
```

---

## 📦 INSTALACIÓN RÁPIDA DE DEPENDENCIAS

### Ejecutar en orden:

```bash
# 1. Aplicación Web
cd tenistaweb
npm install
cd ..

# 2. Aplicación Móvil
cd tenistaapp
npm install
cd ..

# 3. Aplicación Admin
cd admin
npm install
cd ..

# 4. Cloud Functions
cd tenistaserver
npm install
cd functions
npm install
cd ../..

# 5. Scripts Python
cd DB
pip install -r requirements.txt
cd ..
```

---

## ✅ PRUEBAS RÁPIDAS

### Test 1: Aplicación Web
```bash
cd tenistaweb
npm start
```
**Esperado:** Se abre en http://localhost:3000 sin errores

### Test 2: Aplicación Móvil
```bash
cd tenistaapp
npm start
```
**Esperado:** Se abre Metro Bundler, puedes escanear QR o presionar 'w' para web

### Test 3: Aplicación Admin
```bash
cd admin
npm start
```
**Esperado:** Se abre Metro Bundler correctamente

### Test 4: Cloud Functions (Emulador)
```bash
cd tenistaserver
firebase emulators:start --only functions
```
**Esperado:** Emulador inicia en http://localhost:5001

### Test 5: Scripts Python
```bash
cd DB
python -c "import firebase_admin; print('OK')"
```
**Esperado:** Muestra "OK" sin errores

---

## 🔍 VERIFICACIÓN DE CONFIGURACIÓN

### Firebase Config
Todos los proyectos deben tener la misma configuración:

- **Project ID:** `tenistapp2000`
- **API Key:** `AIzaSyBmNRy7pqEBuztNpghtsaWd5FmEVh5-S50`

**Verificar en:**
- ✅ `tenistaweb/src/assets/connections.js`
- ✅ `tenistaapp/firebase/config.ts`
- ✅ `admin/assets/extras/connections.js`

### Archivos Requeridos

- [ ] `DB/key.json` (Firebase Service Account Key)
- [ ] Credenciales de Twilio configuradas (para Functions)
- [ ] Credenciales de Email configuradas (para Functions)

---

## 🐛 DIAGNÓSTICO RÁPIDO

### Problema: "Cannot find module"
```bash
# Solución: Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Problema: "Firebase permission denied"
```bash
# Verificar que key.json existe
ls DB/key.json

# Verificar que estás logueado en Firebase
firebase login
```

### Problema: "Port 3000 already in use"
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill
```

### Problema: "Expo connection failed"
```bash
# Probar con tunnel
expo start --tunnel

# O limpiar cache
expo start -c
```

---

## 📊 CHECKLIST COMPLETO

### Instalación
- [ ] Node.js instalado (v18+)
- [ ] Python instalado (v3.8+)
- [ ] Firebase CLI instalado
- [ ] Expo CLI instalado
- [ ] Todas las dependencias instaladas

### Configuración
- [ ] Firebase configurado en todos los proyectos
- [ ] `DB/key.json` presente
- [ ] Credenciales de Twilio configuradas
- [ ] Credenciales de Email configuradas

### Funcionamiento
- [ ] Aplicación Web inicia correctamente
- [ ] Aplicación Móvil inicia correctamente
- [ ] Aplicación Admin inicia correctamente
- [ ] Cloud Functions emulador funciona
- [ ] Scripts Python ejecutan sin errores

---

## 🎯 PRUEBAS DE INTEGRACIÓN

### 1. Login en Web
1. Abrir http://localhost:3000
2. Intentar hacer login
3. Verificar conexión a Firebase

### 2. App Móvil
1. Abrir con Expo Go
2. Verificar que carga la pantalla inicial
3. Verificar conexión a Firebase

### 3. Cloud Functions
1. Iniciar emulador
2. Probar endpoint de correo
3. Verificar logs

---

## 📝 NOTAS IMPORTANTES

⚠️ **ANTES DE PRODUCCIÓN:**
- Mover todas las credenciales a variables de entorno
- Regenerar todas las claves expuestas
- Configurar Firebase Security Rules
- Habilitar autenticación

✅ **PARA DESARROLLO:**
- Todas las configuraciones actuales funcionan
- Puedes empezar a desarrollar inmediatamente
- Usa Expo Go para probar apps móviles fácilmente

---

**Tiempo estimado de verificación completa: 15-20 minutos**

