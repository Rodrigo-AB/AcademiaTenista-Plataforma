# 🔒 ANÁLISIS DE VULNERABILIDADES - IMPLEMENTACIÓN STRIPE

**Fecha:** $(date)  
**Proyecto:** Academia Tenista - Sistema de Gestión  
**Contexto:** Análisis de seguridad para implementación de pagos con Stripe

---

## 📋 RESUMEN EJECUTIVO

Este documento identifica las vulnerabilidades de seguridad actuales del sistema y las nuevas vulnerabilidades que surgirían al implementar Stripe, además de los componentes faltantes para una implementación segura.

---

## 🚨 VULNERABILIDADES ACTUALES DEL SISTEMA

### 1. **CRÍTICO: Credenciales Hardcodeadas**

#### 1.1 Credenciales de Twilio Expuestas
**Ubicación:** `tenistaserver/functions/index.js` (líneas 17-20)

```17:20:tenistaserver/functions/index.js
const accountSid = "[REDACTED]";
const authToken = "[REDACTED]";
const twilioPhone = "+14452730791";
const client = require("twilio")(accountSid, authToken);
```

**Riesgo:** 
- Acceso no autorizado a cuenta de Twilio
- Envío de SMS no autorizados
- Costos no controlados

**Impacto al implementar Stripe:**
- Si se hardcodean las claves de Stripe, el riesgo es aún mayor (acceso a pagos reales)

---

#### 1.2 Credenciales de Email Expuestas
**Ubicación:** `tenistaserver/functions/index.js` (líneas 32-33)

```27:35:tenistaserver/functions/index.js
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465, // o usa 587 si prefieres STARTTLS
  secure: true, // true para 465, false para 587
  auth: {
    user: "tenistapp@gmail.com",
    pass: "[REDACTED]",
  },
});
```

**Riesgo:**
- Acceso no autorizado a cuenta de email
- Envío de emails fraudulentos
- Phishing desde cuenta oficial

---

### 2. **CRÍTICO: Pagos Sin Validación del Servidor**

#### 2.1 Escritura Directa de Pagos en Firestore
**Ubicación:** `tenistaweb/src/screens/players.js` y `tenistaweb/src/screens/playerinfo.js`

**Problema:** Los pagos se crean directamente desde el frontend sin validación del backend:

```587:608:tenistaweb/src/screens/players.js
    const addPaymentHistory = async (player_ref, allData, financeData, saveFinance) => {
        await addDoc(collection(doc(db, player_ref), "HistorialPagos"), {
            fecha_pago: allData.dataPayment.suscripciones_jugador[0].fecha_pago,
            cantidad_pago: allData.dataPayment.suscripciones_jugador[0].pagado,
            comentarios_pago: allData.comentarios,
            concepto_pago: allData.dataPayment.suscripciones_jugador[0].suscripcion,
            forma_pago: allData.forma_pago
        }).then(async r => {
            if(saveFinance === true){
                addNewFinance(financeData, allData.dataPayment.suscripciones_jugador[0].fecha_pago)
            }
        }).catch(e => {
            console.log(e.code + " " + e.message)
            setVariables(prev => ({
                ...prev,
                loading: false
            }))
            setTimeout(() => {
                showMessage("Error al obtener las suscripciones", "error")
            }, 100)
        })
    }
```

**Riesgos:**
- Manipulación de montos desde el cliente
- Creación de pagos falsos
- Modificación de historial de pagos
- Sin verificación de que el pago realmente ocurrió

**Impacto al implementar Stripe:**
- Un atacante podría crear registros de pago sin que realmente se procese el pago en Stripe
- Pérdida financiera directa

---

#### 2.2 Reglas de Firestore Permiten Escritura Directa
**Ubicación:** `tenistaserver/firestore.rules`

**Problema:** No hay reglas específicas para la colección `HistorialPagos`:

```56:60:tenistaserver/firestore.rules
      // Subcolección Jugador
      match /Jugador/{jugadorId} {
        allow read, write: if isAuthenticated() &&
            isTokenValidAfterInvalidation();
      }
```

**Riesgo:**
- Cualquier usuario autenticado puede crear/modificar pagos
- Sin validación de montos
- Sin verificación de permisos específicos

---

### 3. **ALTO: Falta de Validación de Montos**

**Problema:** Los montos se validan solo en el frontend:

```654:680:tenistaweb/src/screens/playerinfo.js
    const saveSuscriptionsData = async (index) => {
        await updateDoc(doc(doc(db, ref), "Jugador", variables.player), {
            suscripciones_jugador: variables.suscripciones
        }).then(async r => {

            const saveFinance = window.confirm("¿Deseas guardar el pago en la lista de finanzas?")
            var newFinanceObject = {}

            if(saveFinance){
                let financeNumber = window.prompt("Cantidad a registrar en el libro de finanzas: ",
                    variables.newPayment.cantidad_pago
                )
        
                //Validamos si el numero recibido es un string vacio o null
                while(financeNumber === "" || financeNumber === null || parseInt(financeNumber) <= 0 || isNaN(financeNumber)){
                    financeNumber = window.prompt("Ingresa una cantidad valida mayor a 0: ",
                        variables.newPayment.cantidad_pago
                    )
                }
        
                newFinanceObject = {
                    cantidad: parseInt(financeNumber),
                    categoria: variables.newPayment.concepto_pago,
                    concepto: variables.newPayment.concepto_pago + " " + variables.data.nombre_jugador.split(" ").filter((v, i) => i <= 1).join(" ") 
                }
            }
```

**Riesgo:**
- Un atacante puede modificar el monto antes de enviarlo
- No hay verificación de que el monto coincida con el precio real del servicio

---

### 4. **MEDIO: Falta de Rate Limiting**

**Problema:** No hay límites en las Cloud Functions para prevenir abuso:

```44:95:tenistaserver/functions/index.js
async function validarTokenBackend(req) {
  logger.info("🔍 [LOGIN] Iniciando validación de token...");
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    logger.warn("⚠️ [LOGIN] Token no encontrado en header Authorization");
    throw new Error("Token de autenticación requerido");
  }

  const idToken = authHeader.split("Bearer ")[1];
  logger.info("🔍 [LOGIN] Token encontrado, verificando...");

  try {
    // Verificar token con checkRevoked: true para detectar tokens revocados
    const decodedToken = await admin.auth()
        .verifyIdToken(idToken, true);

    logger.info(
        `✅ [LOGIN] Token válido para usuario: ${decodedToken.email} ` +
        `(UID: ${decodedToken.uid})`,
    );

    // Verificar también si el usuario está deshabilitado
    const userRecord = await admin.auth().getUser(decodedToken.uid);

    if (userRecord.disabled) {
      logger.warn(
          `⚠️ [LOGIN] Usuario deshabilitado: ${decodedToken.email} ` +
          `(UID: ${decodedToken.uid})`,
      );
      throw new Error("Usuario deshabilitado");
    }

    logger.info(
        `✅ [LOGIN] Usuario activo: ${decodedToken.email} ` +
        `(UID: ${decodedToken.uid})`,
    );
    return decodedToken;
  } catch (error) {
    if (error.code === "auth/id-token-revoked") {
      logger.error(
          `❌ [LOGIN] Token revocado para usuario: ` +
          `${error.uid || "desconocido"}`,
      );
    } else if (error.code === "auth/argument-error") {
      logger.error("❌ [LOGIN] Token inválido o malformado");
    } else {
      logger.error(`❌ [LOGIN] Error al validar token: ${error.message}`);
    }
    throw error;
  }
}
```

**Riesgo:**
- Ataques de fuerza bruta
- DDoS en endpoints de pago
- Abuso de recursos

---

## 🔴 NUEVAS VULNERABILIDADES AL IMPLEMENTAR STRIPE

### 1. **CRÍTICO: Falta de Validación de Webhooks**

**Problema:** Sin implementar, pero crítico para Stripe

**Riesgo:**
- Ataques de replay (repetir webhooks)
- Webhooks falsificados
- Procesamiento de pagos que no ocurrieron realmente
- Doble procesamiento de pagos

**Ejemplo de ataque:**
```javascript
// Un atacante podría enviar un webhook falso:
POST /webhook/stripe
{
  "type": "payment_intent.succeeded",
  "data": {
    "object": {
      "id": "pi_fake123",
      "amount": 10000,
      "status": "succeeded"
    }
  }
}
```

---

### 2. **CRÍTICO: Falta de Idempotencia**

**Problema:** Sin implementar

**Riesgo:**
- Procesamiento múltiple del mismo pago
- Duplicación de registros en Firestore
- Problemas de conciliación contable
- Reembolsos incorrectos

**Escenario:**
- Usuario hace clic múltiples veces en "Pagar"
- Webhook llega múltiples veces
- Se crean múltiples registros de pago

---

### 3. **ALTO: Falta de Validación de Montos en el Servidor**

**Problema:** Los montos deben validarse en el backend antes de crear el PaymentIntent

**Riesgo:**
- Un atacante modifica el monto en el frontend
- Se crea un PaymentIntent con monto incorrecto
- Pérdida financiera

**Ejemplo:**
```javascript
// Frontend manipulado:
const amount = 100; // Usuario cambia a 1 centavo
// Backend debe validar contra precio real del servicio
```

---

### 4. **ALTO: Falta de Manejo de Estados de Pago**

**Problema:** Sin implementar estados consistentes

**Riesgo:**
- Pagos marcados como "completados" cuando fallaron
- Pagos marcados como "pendientes" cuando ya se completaron
- Inconsistencias entre Stripe y Firestore

**Estados necesarios:**
- `pending` - Pago iniciado
- `processing` - Procesando en Stripe
- `succeeded` - Pago exitoso
- `failed` - Pago fallido
- `canceled` - Pago cancelado
- `refunded` - Reembolsado

---

### 5. **MEDIO: Falta de Protección CSRF**

**Problema:** Sin tokens CSRF en formularios de pago

**Riesgo:**
- Ataques Cross-Site Request Forgery
- Procesamiento de pagos no autorizados

---

### 6. **MEDIO: Falta de Logging y Auditoría**

**Problema:** Sin registro detallado de transacciones

**Riesgo:**
- Imposible rastrear pagos fraudulentos
- Dificultad para debugging
- No cumplimiento de regulaciones (PCI DSS)

**Necesario registrar:**
- ID de transacción de Stripe
- Monto procesado
- Usuario que realizó el pago
- Timestamp
- Estado del pago
- IP del cliente
- User-Agent

---

### 7. **BAJO: Falta de Manejo de Reembolsos**

**Problema:** Sin implementar

**Riesgo:**
- Reembolsos manuales propensos a errores
- Falta de trazabilidad
- Problemas de conciliación

---

## ✅ COMPONENTES FALTANTES PARA IMPLEMENTACIÓN SEGURA

### 1. **Variables de Entorno para Secretos**

**Implementar:**
```javascript
// En lugar de hardcodear:
const stripe = require('stripe')('sk_live_...');

// Usar:
const stripe = require('stripe')(functions.config().stripe.secret_key);
// O mejor aún:
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
```

**Archivo `.env` (NO commitear):**
```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
GMAIL_USER=...
GMAIL_PASS=...
```

**Configurar en Firebase:**
```bash
firebase functions:config:set stripe.secret_key="sk_live_..."
firebase functions:config:set stripe.webhook_secret="whsec_..."
```

---

### 2. **Endpoint de Webhook de Stripe**

**Implementar:**
```javascript
exports.stripeWebhook = onRequest({
  cors: true,
  maxInstances: 10
}, async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = functions.config().stripe.webhook_secret;
  
  let event;
  
  try {
    // Validar firma del webhook
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    logger.error(`❌ Webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Manejar eventos
  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSuccess(event.data.object);
      break;
    case 'payment_intent.payment_failed':
      await handlePaymentFailure(event.data.object);
      break;
    // ... más eventos
  }
  
  res.json({received: true});
});
```

---

### 3. **Sistema de Idempotencia**

**Implementar:**
```javascript
async function processPaymentWithIdempotency(paymentIntentId, userId, amount) {
  const idempotencyKey = `payment_${paymentIntentId}_${userId}`;
  
  // Verificar si ya se procesó
  const existingPayment = await admin.firestore()
    .collection('Payments')
    .where('idempotency_key', '==', idempotencyKey)
    .limit(1)
    .get();
  
  if (!existingPayment.empty) {
    logger.warn(`⚠️ Payment already processed: ${idempotencyKey}`);
    return existingPayment.docs[0].data();
  }
  
  // Procesar pago con transacción atómica
  return await admin.firestore().runTransaction(async (transaction) => {
    const paymentRef = admin.firestore().collection('Payments').doc();
    
    transaction.set(paymentRef, {
      payment_intent_id: paymentIntentId,
      user_id: userId,
      amount: amount,
      status: 'succeeded',
      idempotency_key: idempotencyKey,
      created_at: admin.firestore.FieldValue.serverTimestamp(),
      processed_at: admin.firestore.FieldValue.serverTimestamp()
    });
    
    return paymentRef.id;
  });
}
```

---

### 4. **Validación de Montos en el Servidor**

**Implementar:**
```javascript
// Precios válidos (debe venir de base de datos o configuración)
const VALID_PRICES = {
  'mensualidad': 150000, // en centavos
  'inscripcion': 50000,
  'clase_individual': 25000
};

async function createPaymentIntent(userId, serviceType, quantity = 1) {
  // Validar que el servicio existe
  if (!VALID_PRICES[serviceType]) {
    throw new Error(`Invalid service type: ${serviceType}`);
  }
  
  // Calcular monto total
  const amount = VALID_PRICES[serviceType] * quantity;
  
  // Validar monto mínimo y máximo
  if (amount < 100 || amount > 10000000) {
    throw new Error('Invalid amount range');
  }
  
  // Crear PaymentIntent en Stripe
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amount,
    currency: 'mxn',
    metadata: {
      user_id: userId,
      service_type: serviceType,
      quantity: quantity.toString()
    }
  });
  
  return paymentIntent;
}
```

---

### 5. **Reglas de Firestore para Pagos**

**Implementar:**
```javascript
// Agregar a firestore.rules
match /Academias/{academiaId}/Jugador/{jugadorId}/HistorialPagos/{pagoId} {
  // Solo lectura para el usuario autenticado
  allow read: if isAuthenticated() && 
    isTokenValidAfterInvalidation() &&
    (request.auth.uid == resource.data.user_id || 
     hasRole('admin') || 
     hasRole('academy_admin'));
  
  // SOLO el backend puede crear pagos (vía Cloud Function)
  allow create: if false; // Bloquear creación desde cliente
  
  // Solo el backend puede actualizar
  allow update: if false; // Bloquear actualización desde cliente
  
  // No permitir eliminación
  allow delete: if false;
}

// Nueva colección de Pagos (solo backend)
match /Payments/{paymentId} {
  allow read: if isAuthenticated() && 
    isTokenValidAfterInvalidation() &&
    (request.auth.uid == resource.data.user_id || 
     hasRole('admin') || 
     hasRole('academy_admin'));
  
  allow write: if false; // Solo backend puede escribir
}
```

---

### 6. **Endpoint para Crear PaymentIntent**

**Implementar:**
```javascript
exports.createPaymentIntent = onRequest({
  cors: true,
  maxInstances: 10
}, async (req, res) => {
  try {
    // Validar autenticación
    const decodedToken = await validarTokenBackend(req);
    
    // Validar método
    if (req.method !== 'POST') {
      return res.status(405).json({error: 'Method not allowed'});
    }
    
    const {serviceType, quantity, playerId} = req.body;
    
    // Validar entrada
    if (!serviceType || !quantity || !playerId) {
      return res.status(400).json({error: 'Missing required fields'});
    }
    
    // Validar monto en servidor
    const paymentIntent = await createPaymentIntent(
      decodedToken.uid,
      serviceType,
      quantity
    );
    
    // Guardar intención de pago en Firestore (pendiente)
    await admin.firestore().collection('PaymentIntents').doc(paymentIntent.id).set({
      user_id: decodedToken.uid,
      player_id: playerId,
      service_type: serviceType,
      amount: paymentIntent.amount,
      status: 'pending',
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });
    
    // Retornar solo el client_secret (nunca la clave secreta)
    res.json({
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id
    });
    
  } catch (error) {
    logger.error(`❌ Error creating payment intent: ${error.message}`);
    res.status(500).json({error: 'Internal server error'});
  }
});
```

---

### 7. **Manejo de Estados de Pago**

**Implementar:**
```javascript
async function handlePaymentSuccess(paymentIntent) {
  const paymentIntentId = paymentIntent.id;
  const userId = paymentIntent.metadata.user_id;
  const amount = paymentIntent.amount;
  
  // Procesar con idempotencia
  await processPaymentWithIdempotency(paymentIntentId, userId, amount);
  
  // Actualizar estado en Firestore
  await admin.firestore().collection('PaymentIntents')
    .doc(paymentIntentId)
    .update({
      status: 'succeeded',
      succeeded_at: admin.firestore.FieldValue.serverTimestamp()
    });
  
  // Crear registro en HistorialPagos (solo backend)
  const playerId = paymentIntent.metadata.player_id;
  const playerRef = admin.firestore()
    .doc(`Academias/${academiaId}/Jugador/${playerId}`);
  
  await admin.firestore()
    .collection(playerRef.path)
    .collection('HistorialPagos')
    .add({
      fecha_pago: admin.firestore.Timestamp.now(),
      cantidad_pago: amount / 100, // Convertir de centavos
      concepto_pago: paymentIntent.metadata.service_type,
      forma_pago: 'stripe',
      transaction_id: paymentIntentId,
      status: 'completed',
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });
  
  // Actualizar suscripciones del jugador
  // ... lógica de actualización
}
```

---

### 8. **Rate Limiting**

**Implementar:**
```javascript
const rateLimit = require('express-rate-limit');

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 intentos por ventana
  message: 'Too many payment attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

// Aplicar a endpoints de pago
exports.createPaymentIntent = onRequest({
  cors: true,
  maxInstances: 10
}, paymentLimiter, async (req, res) => {
  // ... código del endpoint
});
```

---

### 9. **Logging y Auditoría**

**Implementar:**
```javascript
async function logPaymentEvent(eventType, paymentData, userId, ipAddress) {
  await admin.firestore().collection('PaymentLogs').add({
    event_type: eventType,
    payment_intent_id: paymentData.id,
    user_id: userId,
    amount: paymentData.amount,
    currency: paymentData.currency,
    status: paymentData.status,
    ip_address: ipAddress,
    user_agent: paymentData.metadata?.user_agent,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    metadata: paymentData.metadata
  });
}
```

---

### 10. **Manejo de Reembolsos**

**Implementar:**
```javascript
exports.processRefund = onRequest({
  cors: true
}, async (req, res) => {
  try {
    const decodedToken = await validarTokenBackend(req);
    
    // Verificar permisos (solo admin)
    if (!hasRole(decodedToken, 'admin')) {
      return res.status(403).json({error: 'Forbidden'});
    }
    
    const {paymentIntentId, amount, reason} = req.body;
    
    // Crear reembolso en Stripe
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: amount, // en centavos
      reason: reason || 'requested_by_customer'
    });
    
    // Actualizar estado en Firestore
    await admin.firestore().collection('Payments')
      .where('payment_intent_id', '==', paymentIntentId)
      .get()
      .then(snapshot => {
        snapshot.forEach(doc => {
          doc.ref.update({
            refund_status: 'processed',
            refund_amount: amount,
            refund_id: refund.id,
            refunded_at: admin.firestore.FieldValue.serverTimestamp()
          });
        });
      });
    
    res.json({refund_id: refund.id, status: refund.status});
    
  } catch (error) {
    logger.error(`❌ Error processing refund: ${error.message}`);
    res.status(500).json({error: 'Internal server error'});
  }
});
```

---

## 📋 CHECKLIST DE IMPLEMENTACIÓN

### Fase 1: Seguridad Básica (CRÍTICO)
- [ ] Mover todas las credenciales a variables de entorno
- [ ] Regenerar credenciales expuestas (Twilio, Gmail)
- [ ] Implementar validación de webhooks de Stripe
- [ ] Implementar sistema de idempotencia
- [ ] Agregar validación de montos en el servidor
- [ ] Actualizar reglas de Firestore para bloquear escritura directa de pagos

### Fase 2: Endpoints de Pago (ALTO)
- [ ] Crear endpoint `createPaymentIntent` con autenticación
- [ ] Crear endpoint `stripeWebhook` con validación de firma
- [ ] Implementar manejo de estados de pago
- [ ] Crear endpoint para consultar estado de pago

### Fase 3: Protecciones Adicionales (MEDIO)
- [ ] Implementar rate limiting en endpoints de pago
- [ ] Agregar logging y auditoría de transacciones
- [ ] Implementar manejo de reembolsos
- [ ] Agregar protección CSRF

### Fase 4: Mejoras y Optimización (BAJO)
- [ ] Implementar notificaciones de pago exitoso/fallido
- [ ] Crear dashboard de transacciones
- [ ] Implementar reportes financieros
- [ ] Agregar pruebas unitarias y de integración

---

## 🔐 MEJORES PRÁCTICAS ADICIONALES

### 1. **Nunca Exponer Claves Secretas**
- ✅ Usar `client_secret` solo en el backend
- ✅ Nunca enviar `secret_key` al frontend
- ✅ Usar `publishable_key` en el frontend

### 2. **Validar Todo en el Servidor**
- ✅ Validar montos contra precios reales
- ✅ Validar permisos del usuario
- ✅ Validar existencia del servicio/producto

### 3. **Manejar Errores Correctamente**
- ✅ No exponer detalles internos en errores
- ✅ Loggear errores detalladamente
- ✅ Notificar al usuario con mensajes genéricos

### 4. **Monitoreo Continuo**
- ✅ Alertas para pagos fallidos inusuales
- ✅ Monitoreo de webhooks
- ✅ Alertas para montos anómalos

### 5. **Cumplimiento PCI DSS**
- ✅ Nunca almacenar datos de tarjeta
- ✅ Usar Stripe Elements (no formularios propios)
- ✅ Validar que Stripe maneja todo el flujo de tarjetas

---

## 📚 RECURSOS ADICIONALES

- [Stripe Security Best Practices](https://stripe.com/docs/security/guide)
- [Stripe Webhook Security](https://stripe.com/docs/webhooks/signatures)
- [PCI DSS Compliance](https://stripe.com/docs/security/guide)
- [Firebase Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

---

## ⚠️ ADVERTENCIAS FINALES

1. **NUNCA** hardcodees claves de Stripe en el código
2. **SIEMPRE** valida webhooks de Stripe con la firma
3. **SIEMPRE** valida montos en el servidor
4. **SIEMPRE** implementa idempotencia
5. **SIEMPRE** bloquea escritura directa de pagos desde el cliente
6. **SIEMPRE** loggea todas las transacciones
7. **NUNCA** confíes en validaciones del frontend

---

**Última actualización:** $(date)  
**Próxima revisión:** Después de implementar Stripe

