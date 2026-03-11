#!/bin/bash
# Script de Deployment para TenistaWeb
# Linux/Mac

echo "🚀 Iniciando deployment de TenistaWeb..."

# Paso 1: Build
echo ""
echo "📦 Paso 1: Construyendo la aplicación..."
cd tenistaweb

if [ -d "build" ]; then
    rm -rf build
    echo "   ✓ Carpeta build anterior eliminada"
fi

npm run build

if [ $? -ne 0 ]; then
    echo "   ❌ Error al construir la aplicación"
    cd ..
    exit 1
fi

if [ ! -d "build" ]; then
    echo "   ❌ La carpeta build no se creó"
    cd ..
    exit 1
fi

echo "   ✓ Build completado exitosamente"
cd ..

# Paso 2: Limpiar y copiar archivos
echo ""
echo "📋 Paso 2: Copiando archivos a tenistahost..."

if [ -d "tenistahost/public" ]; then
    rm -rf tenistahost/public/*
    echo "   ✓ Contenido anterior de public eliminado"
fi

cp -r tenistaweb/build/* tenistahost/public/

if [ $? -ne 0 ]; then
    echo "   ❌ Error al copiar archivos"
    exit 1
fi

echo "   ✓ Archivos copiados exitosamente"

# Paso 3: Deploy a Firebase
echo ""
echo "🔥 Paso 3: Desplegando a Firebase Hosting..."
cd tenistahost

firebase deploy --only hosting

if [ $? -ne 0 ]; then
    echo "   ❌ Error al desplegar"
    cd ..
    exit 1
fi

cd ..

echo ""
echo "✅ Deployment completado exitosamente!"
echo ""
echo "🌐 Verifica el sitio en:"
echo "   https://tenistapp2000.web.app"
echo "   https://tenistapp2000.firebaseapp.com"
echo ""
echo "📝 No olvides verificar:"
echo "   - Que el sitio carga correctamente"
echo "   - Que solo aparece TENISTA LINDAVISTA"
echo "   - Que NO aparece TENISTA TEPEYAC"

