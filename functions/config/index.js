/**
 * Configuracion central de Firebase Admin y secretos.
 * Todos los secretos se gestionan via Firebase Functions Secrets
 * (Google Cloud Secret Manager) - NUNCA hardcodear credenciales.
 */

const admin = require("firebase-admin");
const {defineSecret} = require("firebase-functions/params");

// Inicializar Firebase Admin si no esta inicializado
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// ============================================
// DEFINICION DE SECRETOS
// Estos se configuran con: firebase functions:secrets:set SECRET_NAME
// ============================================

const TWILIO_SID = defineSecret("TWILIO_SID");
const TWILIO_AUTH_TOKEN = defineSecret("TWILIO_AUTH_TOKEN");
const TWILIO_PHONE = defineSecret("TWILIO_PHONE");
const GMAIL_USER = defineSecret("GMAIL_USER");
const GMAIL_PASS = defineSecret("GMAIL_PASS");
const EMERGENCY_TOKEN = defineSecret("EMERGENCY_TOKEN");

// Stripe secrets (Phase 1)
const STRIPE_SECRET_KEY = defineSecret("STRIPE_SECRET_KEY");
const STRIPE_WEBHOOK_SECRET = defineSecret("STRIPE_WEBHOOK_SECRET");

// Dominios permitidos para CORS
const ALLOWED_ORIGINS = [
  "https://tenistapp2000.web.app",
  "https://tenistapp2000.firebaseapp.com",
];

// En desarrollo, permitir localhost
if (process.env.FUNCTIONS_EMULATOR === "true") {
  ALLOWED_ORIGINS.push("http://localhost:3000");
  ALLOWED_ORIGINS.push("http://localhost:5000");
  ALLOWED_ORIGINS.push("http://localhost:5173");
  ALLOWED_ORIGINS.push("http://127.0.0.1:3000");
}

module.exports = {
  admin,
  db,
  TWILIO_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_PHONE,
  GMAIL_USER,
  GMAIL_PASS,
  EMERGENCY_TOKEN,
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
  ALLOWED_ORIGINS,
};
