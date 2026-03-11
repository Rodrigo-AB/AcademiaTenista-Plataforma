# 🏗️ DIAGRAMA DE ARQUITECTURA - ACADEMIA TENISTA

## 📐 ARQUITECTURA ACTUAL

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USUARIOS FINALES                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Jugadores  │  │  Profesores  │  │ Administrad. │             │
│  │  (Estudiant.)│  │   (Coaches)  │  │   (Admins)   │             │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘             │
└─────────┼──────────────────┼──────────────────┼─────────────────────┘
          │                  │                  │
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼─────────────────────┐
│                    APLICACIONES CLIENTE                               │
│                                                                       │
│  ┌──────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │  tenistaapp/      │  │  tenistaweb/     │  │  admin/          │ │
│  │  (React Native)   │  │  (React Web)     │  │  (React Native)  │ │
│  │                   │  │                  │  │                  │ │
│  │  - Jugadores      │  │  - Jugadores     │  │  - Academias     │ │
│  │  - Clases         │  │  - Profesores    │  │  - Sistema       │ │
│  │  - Asistencia     │  │  - Clases        │  │  - Clases muestra│ │
│  │  - Suscripciones  │  │  - Inscripciones │  │                  │ │
│  │  - Registros      │  │  - Finanzas      │  │                  │ │
│  │                   │  │  - Coaches UI    │  │                  │ │
│  └─────────┬────────┘  └─────────┬────────┘  └────────┬─────────┘ │
└────────────┼─────────────────────┼─────────────────────┼────────────┘
             │                     │                     │
             │                     │                     │
             └─────────────────────┼─────────────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Firebase Authentication   │
                    │   (Autenticación Unificada)  │
                    └──────────────┬──────────────┘
                                   │
┌──────────────────────────────────▼──────────────────────────────────┐
│                    BACKEND - FIREBASE                               │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │         tenistaserver/functions/                              │ │
│  │         (Firebase Cloud Functions)                           │ │
│  │                                                               │ │
│  │  ┌─────────────────────────────────────────────────────────┐ │ │
│  │  │  Funciones Programadas (Cron Jobs)                      │ │ │
│  │  │  • numeroJugadores (cada 2 días)                       │ │ │
│  │  │  • numeroMuestras (cada 2 días)                         │ │ │
│  │  │  • funnelProximas (diario 21:00)                        │ │ │
│  │  │  • funnelNoAsistidas (diario 22:00)                     │ │ │
│  │  │  • funnelAsistidas (diario 22:30)                       │ │ │
│  │  │  • funnelProspectos (diario 23:00)                       │ │ │
│  │  │  • funnelCancelacion (diario 19:30)                      │ │ │
│  │  └─────────────────────────────────────────────────────────┘ │ │
│  │                                                               │ │
│  │  ┌─────────────────────────────────────────────────────────┐ │ │
│  │  │  Endpoints HTTP (onRequest)                             │ │ │
│  │  │  • /correo (POST) - Envío emails                        │ │ │
│  │  │  • /correoBienvenida (POST)                             │ │ │
│  │  │  • /smsTwilioTest (POST)                                │ │ │
│  │  │  • /twilioMessagesReciever (POST)                       │ │ │
│  │  │  • /twilioMessageErrorReciever (POST)                   │ │ │
│  │  └─────────────────────────────────────────────────────────┘ │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │         Firebase Firestore (NoSQL Database)                 │ │
│  │                                                               │ │
│  │  Collections:                                                 │ │
│  │  • Academias/                                                 │ │
│  │    - Clases/                                                 │ │
│  │    - Jugador/                                                │ │
│  │  • ClaseMuestra/                                             │ │
│  │  • Newsletter/                                               │ │
│  │  • Users/                                                    │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │         Firebase Storage                                      │ │
│  │  • Imágenes de perfil                                         │ │
│  │  • Documentos                                                │ │
│  │  • Archivos adjuntos                                          │ │
│  └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────┬──────────────────────────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Servicios Externos          │
                    │                              │
                    │  ┌────────────────────────┐ │
                    │  │  Nodemailer (Gmail SMTP) │ │
                    │  │  • Emails automatizados  │ │
                    │  └────────────────────────┘ │
                    │                              │
                    │  ┌────────────────────────┐ │
                    │  │  Twilio API            │ │
                    │  │  • SMS                 │ │
                    │  │  • Webhooks            │ │
                    │  └────────────────────────┘ │
                    └──────────────────────────────┘
```

---

## 🔄 FLUJO DE DATOS ACTUAL

### 1. **Autenticación**
```
Usuario → App (tenistaapp/admin/tenistaweb)
    ↓
Firebase Auth
    ↓
Token JWT
    ↓
Acceso a Firestore/Cloud Functions
```

### 2. **Lectura de Datos**
```
App → Firebase SDK
    ↓
Firestore (lectura directa)
    ↓
Datos en tiempo real
```

### 3. **Escritura de Datos**
```
App → Firebase SDK
    ↓
Firestore (escritura directa)
    ↓
Cloud Functions (triggers opcionales)
    ↓
Actualización en tiempo real
```

### 4. **Procesos Automatizados**
```
Cloud Scheduler
    ↓
Cloud Functions (cron jobs)
    ↓
Firestore (lectura/escritura)
    ↓
Nodemailer/Twilio (notificaciones)
```

---

## 📦 COMPONENTES POR CARPETA

### **tenistaapp/** (App Móvil Jugadores)
```
tenistaapp/
├── app/                    # Expo Router (file-based)
│   ├── (tabs)/            # Navegación por tabs
│   │   ├── navhome.tsx
│   │   ├── navclinics.tsx
│   │   ├── navplayers.tsx
│   │   └── navteachers.tsx
│   ├── login.tsx
│   ├── addClass.tsx
│   ├── addPlayer.tsx
│   └── ...
├── components/             # Componentes reutilizables
├── context/               # Estado global (AppContext)
├── firebase/              # Config Firebase
└── constants/             # Constantes compartidas
```

### **tenistaweb/** (App Web)
```
tenistaweb/
├── src/
│   ├── screens/
│   │   ├── home.js
│   │   ├── login.js
│   │   ├── players.js
│   │   ├── teachers.js
│   │   ├── classes.js
│   │   ├── coach/         # Interfaz completa de coaches
│   │   │   ├── coach-home.js
│   │   │   ├── coach-login.js
│   │   │   ├── coach-add-class.js
│   │   │   └── ...
│   │   └── ...
│   ├── components/
│   ├── assets/
│   └── App.js
└── build/                 # Build de producción
```

### **admin/** (App Móvil Admin)
```
admin/
├── src/
│   ├── screens/
│   │   ├── addacademy.js
│   │   └── clasesmuestra.js
│   ├── navigation/
│   └── components/
└── App.js
```

### **tenistaserver/** (Backend)
```
tenistaserver/
└── functions/
    └── index.js             # 2,883 líneas
        ├── Scheduled Functions (7)
        ├── HTTP Endpoints (5)
        └── Helper Functions
```

---

## 🎯 ARQUITECTURA PROPUESTA (Unificada)

```
┌─────────────────────────────────────────────────────────────────┐
│                    CAPA DE PRESENTACIÓN                        │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │   Web App        │  │   Mobile App      │                 │
│  │   (Next.js/      │  │   (Expo Router)  │                 │
│  │    React)        │  │                   │                 │
│  │                  │  │                   │                 │
│  │  Roles:          │  │  Roles:           │                 │
│  │  • Jugador       │  │  • Jugador        │                 │
│  │  • Profesor      │  │  • Profesor       │                 │
│  │  • Admin         │  │  • Admin          │                 │
│  └────────┬─────────┘  └────────┬──────────┘                 │
└───────────┼─────────────────────┼────────────────────────────┘
            │                     │
            └──────────┬──────────┘
                       │
            ┌──────────▼──────────┐
            │   API Gateway       │
            │   (Express/Fastify)  │
            │   • Auth             │
            │   • Rate Limiting    │
            │   • Validation       │
            └──────────┬──────────┘
                       │
    ┌──────────────────┼──────────────────┐
    │                  │                  │
┌───▼────────┐  ┌──────▼──────┐  ┌───────▼────────┐
│ PostgreSQL │  │   Redis     │  │   Firebase     │
│            │  │   (Cache)    │  │   (Opcional)   │
│ • Users    │  │             │  │   • Auth       │
│ • Classes  │  │             │  │   • Realtime   │
│ • Payments │  │             │  │   • Storage    │
└─────────────┘  └────────────┘  └────────────────┘
                       │
    ┌──────────────────┼──────────────────┐
    │                  │                  │
┌───▼────────┐  ┌──────▼──────┐  ┌───────▼────────┐
│ Email      │  │ SMS         │  │ Queue          │
│ Service    │  │ Service      │  │ (Bull/BullMQ)  │
│            │  │              │  │                │
│ Nodemailer │  │ Twilio       │  │ Async Tasks    │
└────────────┘  └──────────────┘  └────────────────┘
```

---

## 📊 COMPARACIÓN: ACTUAL vs PROPUESTA

| Aspecto | Arquitectura Actual | Arquitectura Propuesta |
|---------|---------------------|------------------------|
| **Apps** | 3 apps separadas | 1-2 apps unificadas |
| **Backend** | Cloud Functions | API REST unificada |
| **Base de datos** | Solo Firestore | PostgreSQL + Firestore (híbrido) |
| **Código compartido** | Duplicado | Monorepo con packages |
| **Autenticación** | Firebase Auth | JWT unificado |
| **Servicios** | En Cloud Functions | Microservicios |
| **Escalabilidad** | Automática (Firebase) | Controlada (servidor) |
| **Costos** | Variables | Predecibles |

---

## 🔄 PLAN DE MIGRACIÓN

### Fase 1: Preparación
1. ✅ Auditoría completa (hecho)
2. ⏳ Crear monorepo
3. ⏳ Configurar CI/CD
4. ⏳ Documentar APIs actuales

### Fase 2: Backend Unificado
1. ⏳ Crear API REST
2. ⏳ Migrar Cloud Functions a endpoints
3. ⏳ Configurar PostgreSQL
4. ⏳ Migrar datos críticos

### Fase 3: Frontend Unificado
1. ⏳ Unificar apps móviles
2. ⏳ Refactorizar web app
3. ⏳ Compartir componentes
4. ⏳ Testing

### Fase 4: Servicios
1. ⏳ Email Service independiente
2. ⏳ SMS Service independiente
3. ⏳ Queue System
4. ⏳ Monitoring

---

## 📝 NOTAS PARA DIAGRAMA FINAL

**Pendiente de agregar:**
- [ ] Características específicas de la página web
- [ ] Flujos de negocio detallados
- [ ] Integraciones adicionales
- [ ] Diagrama de secuencia de operaciones críticas

---

**Este diagrama será actualizado con las características de la página web que proporciones.**

