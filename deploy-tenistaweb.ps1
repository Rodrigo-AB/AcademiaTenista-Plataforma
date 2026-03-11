# Script de Deployment para TenistaWeb
# Windows PowerShell

Write-Host "🚀 Iniciando deployment de TenistaWeb..." -ForegroundColor Cyan

# Paso 1: Build
Write-Host "`n📦 Paso 1: Construyendo la aplicación..." -ForegroundColor Yellow
Set-Location tenistaweb

if (Test-Path "build") {
    Remove-Item -Path "build" -Recurse -Force
    Write-Host "   ✓ Carpeta build anterior eliminada" -ForegroundColor Green
}

npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "   ❌ Error al construir la aplicación" -ForegroundColor Red
    Set-Location ..
    exit 1
}

if (-not (Test-Path "build")) {
    Write-Host "   ❌ La carpeta build no se creó" -ForegroundColor Red
    Set-Location ..
    exit 1
}

Write-Host "   ✓ Build completado exitosamente" -ForegroundColor Green
Set-Location ..

# Paso 2: Limpiar y copiar archivos
Write-Host "`n📋 Paso 2: Copiando archivos a tenistahost..." -ForegroundColor Yellow

if (Test-Path "tenistahost\public") {
    Remove-Item -Path "tenistahost\public\*" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "   ✓ Contenido anterior de public eliminado" -ForegroundColor Green
}

Copy-Item -Path "tenistaweb\build\*" -Destination "tenistahost\public\" -Recurse -Force

if ($LASTEXITCODE -ne 0) {
    Write-Host "   ❌ Error al copiar archivos" -ForegroundColor Red
    exit 1
}

Write-Host "   ✓ Archivos copiados exitosamente" -ForegroundColor Green

# Paso 3: Deploy a Firebase
Write-Host "`n🔥 Paso 3: Desplegando a Firebase Hosting..." -ForegroundColor Yellow
Set-Location tenistahost

firebase deploy --only hosting

if ($LASTEXITCODE -ne 0) {
    Write-Host "   ❌ Error al desplegar" -ForegroundColor Red
    Set-Location ..
    exit 1
}

Set-Location ..

Write-Host "`n✅ Deployment completado exitosamente!" -ForegroundColor Green
Write-Host "`n🌐 Verifica el sitio en:" -ForegroundColor Cyan
Write-Host "   https://tenistapp2000.web.app" -ForegroundColor White
Write-Host "   https://tenistapp2000.firebaseapp.com" -ForegroundColor White

Write-Host "`n📝 No olvides verificar:" -ForegroundColor Yellow
Write-Host "   - Que el sitio carga correctamente" -ForegroundColor White
Write-Host "   - Que solo aparece TENISTA LINDAVISTA" -ForegroundColor White
Write-Host "   - Que NO aparece TENISTA TEPEYAC" -ForegroundColor White

