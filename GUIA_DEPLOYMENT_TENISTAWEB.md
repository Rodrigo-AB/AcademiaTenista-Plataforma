# 🚀 GUÍA DE DEPLOYMENT - TENISTAWEB

Esta guía explica cómo actualizar el sitio web en producción después de hacer cambios en `tenistaweb`.

---

## 📋 PROCESO DE DEPLOYMENT

El sitio `tenistaweb` se despliega en **Firebase Hosting** usando la carpeta `tenistahost/`.

### Flujo de Deployment:

```
tenistaweb/ (código fuente React)
    ↓ npm run build
tenistaweb/build/ (archivos estáticos generados)
    ↓ copiar archivos
tenistahost/public/ (directorio de hosting)
    ↓ firebase deploy
Firebase Hosting (producción)
```

---

## 🔧 PASOS PARA ACTUALIZAR EL SITIO

### Paso 1: Construir la aplicación React

```bash
# Navegar a la carpeta de la aplicación
cd tenistaweb

# Instalar dependencias (si es necesario)
npm install

# Construir la aplicación para producción
npm run build
```

Esto generará los archivos optimizados en la carpeta `tenistaweb/build/`.

**Verificación:**
- ✅ Debe crearse la carpeta `build/`
- ✅ Debe contener `index.html` y carpeta `static/`
- ✅ No debe haber errores en la consola

---

### Paso 2: Copiar archivos a tenistahost

**Opción A: Manual (Windows PowerShell)**

```powershell
# Desde la raíz del proyecto
# Eliminar contenido anterior de public
Remove-Item -Path "tenistahost\public\*" -Recurse -Force

# Copiar todo el contenido de build a public
Copy-Item -Path "tenistaweb\build\*" -Destination "tenistahost\public\" -Recurse -Force
```

**Opción B: Manual (Linux/Mac)**

```bash
# Desde la raíz del proyecto
# Eliminar contenido anterior
rm -rf tenistahost/public/*

# Copiar archivos
cp -r tenistaweb/build/* tenistahost/public/
```

**Opción C: Script automatizado (Recomendado)**

Puedes crear un script `deploy.ps1` (Windows) o `deploy.sh` (Linux/Mac) para automatizar esto.

---

### Paso 3: Verificar Firebase CLI

```bash
# Verificar que Firebase CLI está instalado
firebase --version

# Si no está instalado:
npm install -g firebase-tools

# Verificar que estás autenticado
firebase login

# Verificar proyecto
cd tenistahost
firebase projects:list
```

**Verificación:**
- ✅ Firebase CLI debe estar instalado
- ✅ Debes estar autenticado (`firebase login`)
- ✅ El proyecto debe ser `tenistapp2000`

---

### Paso 4: Hacer Deploy a Firebase Hosting

```bash
# Navegar a la carpeta de hosting
cd tenistahost

# Hacer deploy solo del hosting
firebase deploy --only hosting
```

**Durante el deploy:**
- Firebase mostrará el progreso
- Te pedirá confirmación (presiona `Y` o `Enter`)
- Mostrará la URL del sitio desplegado

**URLs esperadas:**
- Producción: `https://tenistapp2000.web.app`
- Alternativa: `https://tenistapp2000.firebaseapp.com`

---

## ✅ VERIFICACIÓN POST-DEPLOYMENT

### 1. Verificar que el sitio carga correctamente

1. Abre la URL de producción en el navegador
2. Verifica que no hay errores en la consola (F12)
3. Navega a la página de clases muestra: `/tenista/clasesmuestra`
4. Verifica que **solo aparece "TENISTA LINDAVISTA"** y **NO aparece "TENISTA TEPEYAC"**

### 2. Probar el funnel de clases muestra

1. Completa el formulario de clase muestra
2. Verifica que solo se muestran clases de Lindavista
3. Confirma que no aparece ninguna opción de Tepeyac

### 3. Verificar en Firebase Console

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona el proyecto `tenistapp2000`
3. Ve a **Hosting** en el menú lateral
4. Verifica que el deployment más reciente esté listado
5. Revisa los logs si hay algún problema

---

## 🔄 PROCESO COMPLETO (Script de una línea)

### Windows PowerShell:

```powershell
cd tenistaweb; npm run build; cd ..; Remove-Item -Path "tenistahost\public\*" -Recurse -Force; Copy-Item -Path "tenistaweb\build\*" -Destination "tenistahost\public\" -Recurse -Force; cd tenistahost; firebase deploy --only hosting
```

### Linux/Mac:

```bash
cd tenistaweb && npm run build && cd .. && rm -rf tenistahost/public/* && cp -r tenistaweb/build/* tenistahost/public/ && cd tenistahost && firebase deploy --only hosting
```

---

## 📝 NOTAS IMPORTANTES

### ⚠️ Antes de hacer deploy:

1. **Probar localmente primero:**
   ```bash
   cd tenistaweb
   npm start
   # Probar en http://localhost:3000
   ```

2. **Verificar que no hay errores:**
   - Revisar la consola del navegador (F12)
   - Verificar que todas las funcionalidades funcionan
   - Probar el flujo completo de clases muestra

3. **Revisar cambios:**
   - Asegúrate de que los cambios estén guardados
   - Verifica que el código comentado esté correcto

### 🔐 Seguridad:

- **NO** subas archivos `.env` o credenciales
- **NO** subas `node_modules/` (ya está en `.gitignore`)
- Verifica que `firebase.json` tenga la configuración correcta

### 🐛 Solución de problemas:

**Error: "Firebase: Error (auth/unauthorized)"**
```bash
firebase login
```

**Error: "No such file or directory"**
- Verifica que la carpeta `build/` existe
- Verifica que estás en el directorio correcto

**Error: "Hosting site not found"**
- Verifica que el proyecto Firebase esté configurado correctamente
- Revisa `.firebaserc` en `tenistahost/`

**El sitio no se actualiza:**
- Limpia la caché del navegador (Ctrl+Shift+R o Cmd+Shift+R)
- Verifica que el deployment se completó exitosamente
- Espera unos minutos (puede tomar hasta 5 minutos para propagarse)

---

## 🎯 RESUMEN RÁPIDO

```bash
# 1. Build
cd tenistaweb
npm run build

# 2. Copiar (Windows)
cd ..
Remove-Item -Path "tenistahost\public\*" -Recurse -Force
Copy-Item -Path "tenistaweb\build\*" -Destination "tenistahost\public\" -Recurse -Force

# 3. Deploy
cd tenistahost
firebase deploy --only hosting
```

---

## 📞 PRÓXIMOS PASOS

Después de hacer el deploy:

1. ✅ Verificar que el sitio funciona correctamente
2. ✅ Probar el funnel de clases muestra
3. ✅ Confirmar que Tenista Tepeyac no aparece
4. ✅ Documentar cualquier problema encontrado

---

**¡Listo para desplegar! 🚀**

Si tienes problemas, revisa los logs de Firebase o la consola del navegador para más detalles.

