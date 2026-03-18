# Comando para Cerrar Todas las Sesiones

## Desde Insomnia/Postman:

```
POST https://us-central1-tenistapp2000.cloudfunctions.net/cerrarTodasLasSesiones

Headers:
Content-Type: application/json

Body (JSON):
{
  "confirmar": "CONFIRMAR_CERRAR_TODAS_LAS_SESIONES"
}
```

## Desde cURL:

```bash
curl -X POST \
  https://us-central1-tenistapp2000.cloudfunctions.net/cerrarTodasLasSesiones \
  -H "Content-Type: application/json" \
  -d '{"confirmar":"CONFIRMAR_CERRAR_TODAS_LAS_SESIONES"}'
```

## IMPORTANTE:

Después de ejecutar esto, los tokens estarán invalidados. Sin embargo:

1. **Si el frontend usa Firestore directamente**: Los tokens seguirán funcionando hasta que el frontend intente validarlos. Necesitas Firestore Security Rules para validar tokens.

2. **Si el frontend usa Cloud Functions**: Las funciones rechazarán tokens inválidos automáticamente.

3. **Para forzar cierre inmediato**: El frontend DEBE validar tokens al recargar la página llamando a `validarSesion`.

