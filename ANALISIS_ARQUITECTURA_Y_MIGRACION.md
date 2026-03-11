# 🏗️ ANÁLISIS DE ARQUITECTURA Y PLAN DE UNIFICACIÓN

**Proyecto:** Academia Tenista - Sistema de Gestión  
**Fecha:** Diciembre 2025  
**Objetivo:** Unificar ecosistema en una aplicación escalable

---

## 📁 RESUMEN DE CARPETAS DEL PROYECTO

### 1. **tenistaweb/** - Aplicación Web React
**Tecnología:** React 18.2.0 + React Router  
**Propósito:** Plataforma web principal para múltiples roles

**Funcionalidades:**
- ✅ Gestión de jugadores (CRUD completo)
- ✅ Gestión de profesores/coaches
- ✅ Gestión de clases y academias
- ✅ Sistema de inscripciones y clases muestra
- ✅ Panel de control para administradores
- ✅ Interfaz completa para coaches/profesores
- ✅ Sistema de asistencia y registros
- ✅ Finanzas y suscripciones
- ✅ Generación de tickets/recibos (jsPDF, html2canvas)
- ✅ Exportación a Excel (xlsx)

**Dependencias clave:**
- Firebase 10.3.1
- React Router DOM 6.15.0
- Crypto-JS (encriptación)
- Date-fns (manejo de fechas)

**Estado:** ✅ Funcional, última modificación reciente

---

### 2. **tenistaapp/** - App Móvil para Jugadores
**Tecnología:** React Native + Expo Router  
**Propósito:** Aplicación móvil para estudiantes/jugadores

**Funcionalidades:**
- ✅ Visualización de clases y clínicas
- ✅ Información de jugadores y profesores
- ✅ Registro de asistencia
- ✅ Gestión de suscripciones
- ✅ Historial de registros
- ✅ Navegación por tabs (Home, Clínicas, Jugadores, Profesores)

**Estructura:**
- Expo Router (file-based routing)
- TypeScript
- Context API para estado global
- Firebase configurado

**Estado:** ✅ Funcional, app móvil nativa

---

### 3. **admin/** - App Móvil para Administradores
**Tecnología:** React Native + Expo  
**Propósito:** Aplicación móvil para administradores del sistema

**Funcionalidades:**
- ✅ Gestión de academias
- ✅ Administración del sistema
- ✅ Agregar academias
- ✅ Visualización de clases muestra

**Estructura:**
- React Navigation (Stack + Tabs)
- Firebase integrado
- Native Base UI

**Estado:** ✅ Funcional, app móvil nativa

---

### 4. **tenistaserver/** - Backend (Firebase Cloud Functions)
**Tecnología:** Node.js + Firebase Functions v2  
**Propósito:** Backend serverless con funciones automatizadas

**Servicios implementados:**

#### Funciones Programadas (Cron Jobs):
1. **numeroJugadores** - Actualiza contador de jugadores (cada 2 días, 20:00)
2. **numeroMuestras** - Actualiza clases muestra (cada 2 días, 19:00)
3. **funnelProximas** - Recordatorios de clases próximas (diario, 21:00)
4. **funnelNoAsistidas** - Seguimiento no asistidos (diario, 22:00)
5. **funnelAsistidas** - Seguimiento asistidos (diario, 22:30)
6. **funnelProspectos** - Seguimiento prospectos (diario, 23:00)
7. **funnelCancelacion** - Cancelación automática (diario, 19:30)

#### Endpoints HTTP:
1. **correo** - Envío de correos de confirmación
2. **correoBienvenida** - Correos de bienvenida
3. **smsTwilioTest** - Prueba de SMS
4. **twilioMessagesReciever** - Webhook SMS entrantes
5. **twilioMessageErrorReciever** - Webhook errores SMS

**Integraciones:**
- Nodemailer (Gmail SMTP)
- Twilio (SMS)
- Firebase Admin SDK
- CORS habilitado

**Estado:** ✅ Funcional, 2,883 líneas de código

---

### 5. **tenistahost/** - Hosting Estático
**Tecnología:** Firebase Hosting  
**Propósito:** Hosting de aplicación web compilada

**Contenido:**
- Build estático de la aplicación
- Assets y recursos estáticos
- Configuración de Firebase Hosting

**Estado:** ✅ Configurado

---

### 6. **DB/** - Scripts Python
**Tecnología:** Python 3.x  
**Propósito:** Scripts de migración y procesamiento de datos

**Scripts:**
- `db.py`, `db2.py`, `db3.py`, `db4.py` - Varios scripts de DB
- `createXMLX.py` - Generación de archivos Excel
- `tenista_server.py` - ⚠️ Script personal (debe eliminarse)

**Estado:** ⚠️ Mezcla de scripts útiles y código personal

---

### 7. **credentials/** - Credenciales de Build
**Contenido:**
- Keystores Android para apps móviles
- Certificados de firma

**Estado:** ⚠️ Debe estar en .gitignore

---

## 🎯 QUÉ IMPLEMENTAR PARA UNIFICAR EL ECOSISTEMA

### Arquitectura Propuesta: Monorepo con Microservicios

```
tenista-unified/
├── apps/
│   ├── web/              # Aplicación web unificada (React)
│   ├── mobile/           # App móvil unificada (React Native)
│   └── admin/            # Panel admin (opcional, puede integrarse en web)
├── packages/
│   ├── api/              # API REST unificada (Node.js/Express)
│   ├── shared/           # Código compartido (TypeScript)
│   ├── database/         # Capa de acceso a datos
│   └── auth/             # Sistema de autenticación unificado
├── services/
│   ├── email-service/    # Servicio de emails
│   ├── sms-service/      # Servicio de SMS
│   ├── scheduler/        # Tareas programadas
│   └── notifications/    # Notificaciones push
└── infrastructure/
    ├── docker/           # Configuración Docker
    ├── kubernetes/       # Orquestación (opcional)
    └── monitoring/        # Logging y monitoreo
```

---

### 1. **Backend API Unificado**

**Implementar:**
- ✅ API REST con Express.js o Fastify
- ✅ GraphQL opcional para queries complejas
- ✅ Autenticación JWT unificada
- ✅ Middleware de validación (Zod/Yup)
- ✅ Rate limiting
- ✅ Logging estructurado (Winston/Pino)
- ✅ Documentación API (Swagger/OpenAPI)

**Estructura propuesta:**
```
api/
├── src/
│   ├── routes/
│   │   ├── auth.js
│   │   ├── players.js
│   │   ├── teachers.js
│   │   ├── classes.js
│   │   ├── academies.js
│   │   └── subscriptions.js
│   ├── controllers/
│   ├── services/
│   ├── models/
│   ├── middleware/
│   └── utils/
```

---

### 2. **Base de Datos Unificada**

**Opciones:**
- **Opción A:** Mantener Firestore + agregar PostgreSQL para datos relacionales
- **Opción B:** Migrar completamente a PostgreSQL/MySQL
- **Opción C:** Híbrido: Firestore (datos en tiempo real) + PostgreSQL (datos transaccionales)

**Recomendación:** Opción C (Híbrido)

**Implementar:**
- ✅ ORM (Prisma/TypeORM) para PostgreSQL
- ✅ Migraciones de base de datos
- ✅ Caché con Redis
- ✅ Backup automatizado

---

### 3. **Aplicación Móvil Unificada**

**Implementar:**
- ✅ Single app con roles (jugador/profesor/admin)
- ✅ Navegación condicional por rol
- ✅ Código compartido entre plataformas
- ✅ Expo Router con autenticación protegida
- ✅ Offline-first con sincronización

**Estructura:**
```
mobile/
├── app/
│   ├── (auth)/
│   ├── (player)/
│   ├── (teacher)/
│   └── (admin)/
├── components/
├── hooks/
└── services/
```

---

### 4. **Aplicación Web Unificada**

**Implementar:**
- ✅ Single Page Application con routing por roles
- ✅ SSR/SSG opcional (Next.js)
- ✅ Componentes compartidos con mobile
- ✅ PWA para funcionalidad offline
- ✅ Optimización de bundle (code splitting)

---

### 5. **Servicios Desacoplados**

**Implementar:**
- ✅ Email Service (microservicio independiente)
- ✅ SMS Service (microservicio independiente)
- ✅ Notification Service (push notifications)
- ✅ File Storage Service (S3/MinIO)
- ✅ Queue System (Bull/BullMQ para tareas asíncronas)

---

### 6. **DevOps y CI/CD**

**Implementar:**
- ✅ Docker containers para cada servicio
- ✅ Docker Compose para desarrollo local
- ✅ CI/CD pipeline (GitHub Actions/GitLab CI)
- ✅ Testing automatizado (Jest/Vitest)
- ✅ Linting y formatting (ESLint/Prettier)
- ✅ Monitoreo (Prometheus/Grafana)

---

## 🔥 FIREBASE PLAN SENCILLO (Spark/Blaze Pay-as-you-go)

### ✅ PROS

1. **Costo inicial bajo:**
   - Plan Spark (gratis) con límites generosos
   - Blaze: Pay-as-you-go, solo pagas lo que usas
   - Sin costos fijos de infraestructura

2. **Escalabilidad automática:**
   - Firebase escala automáticamente
   - No necesitas gestionar servidores
   - Manejo automático de picos de tráfico

3. **Servicios integrados:**
   - Firestore (NoSQL database)
   - Authentication (múltiples proveedores)
   - Cloud Functions (serverless)
   - Hosting (CDN global)
   - Storage (archivos)
   - Analytics

4. **Desarrollo rápido:**
   - SDKs oficiales para todas las plataformas
   - Documentación excelente
   - Comunidad grande

5. **Seguridad:**
   - SSL/TLS automático
   - Firestore Security Rules
   - Autenticación robusta

6. **Mantenimiento mínimo:**
   - Google gestiona la infraestructura
   - Actualizaciones automáticas
   - Backups automáticos

---

### ❌ CONTRAS

1. **Costos impredecibles:**
   - Pueden escalar rápidamente con el uso
   - Firestore: $0.06 por 100K lecturas, $0.18 por 100K escrituras
   - Cloud Functions: $0.40 por millón de invocaciones
   - Storage: $0.026 por GB/mes
   - **Ejemplo:** 1M lecturas/día = ~$18/mes solo en lecturas

2. **Vendor lock-in:**
   - Difícil migrar a otra plataforma
   - Código específico de Firebase
   - Dependencia total de Google

3. **Limitaciones técnicas:**
   - Firestore: No soporta queries complejas (JOINs)
   - Límites de documentos (1MB)
   - Límite de 1 escritura por segundo por documento
   - Cloud Functions: Timeout máximo 9 minutos (gen1) o 60 min (gen2)

4. **Control limitado:**
   - No puedes optimizar la infraestructura
   - Configuración limitada
   - Dependes de las decisiones de Google

5. **Debugging complejo:**
   - Logs distribuidos
   - Debugging de Cloud Functions puede ser complicado
   - Monitoreo requiere herramientas adicionales

6. **Plan Spark (Gratis) muy limitado:**
   - 50K lecturas/día
   - 20K escrituras/día
   - 1GB storage
   - **No suficiente para producción**

---

### 💰 Estimación de Costos Firebase (Escenario Medio)

**Asumiendo:**
- 1,000 usuarios activos
- 10,000 lecturas/día
- 5,000 escrituras/día
- 10GB storage
- 1M invocaciones Cloud Functions/mes

**Costos mensuales estimados:**
- Firestore: ~$3-5/mes
- Cloud Functions: ~$0.40/mes
- Storage: ~$0.26/mes
- Hosting: Gratis (hasta 10GB)
- **Total: ~$4-6/mes** (muy económico)

**Escenario de crecimiento (10,000 usuarios):**
- Firestore: ~$50-100/mes
- Cloud Functions: ~$5/mes
- Storage: ~$5/mes
- **Total: ~$60-110/mes**

---

## 🖥️ SERVIDOR PROPIO CON DOKPLOY

### ✅ PROS

1. **Control total:**
   - Control completo de la infraestructura
   - Personalización ilimitada
   - Optimización específica para tu caso

2. **Costos predecibles:**
   - Costo fijo mensual
   - No pagas por uso
   - Puedes estimar costos exactos

3. **Sin vendor lock-in:**
   - Puedes migrar fácilmente
   - Código portable
   - Independencia de proveedores

4. **Flexibilidad técnica:**
   - Base de datos relacional (PostgreSQL)
   - Queries complejas sin limitaciones
   - Sin límites de tamaño de documentos
   - Control de recursos (CPU, RAM, Storage)

5. **Dokploy ventajas:**
   - Interfaz web intuitiva
   - Deploy fácil (Git push)
   - SSL automático con Let's Encrypt
   - Logs centralizados
   - Monitoreo integrado
   - Rollback fácil

6. **Privacidad:**
   - Datos en tu servidor
   - Cumplimiento de regulaciones (GDPR, etc.)
   - Control de ubicación de datos

7. **Escalabilidad controlada:**
   - Puedes escalar vertical u horizontalmente
   - Control sobre cuándo y cómo escalar

---

### ❌ CONTRAS

1. **Costo inicial más alto:**
   - Servidor VPS: $20-100/mes (depende del proveedor)
   - Necesitas conocimientos técnicos
   - Tiempo de configuración inicial

2. **Mantenimiento:**
   - Actualizaciones del sistema
   - Parches de seguridad
   - Backups manuales (aunque se pueden automatizar)
   - Monitoreo de recursos

3. **Escalabilidad manual:**
   - Debes gestionar el escalado
   - Necesitas planificar capacidad
   - Picos de tráfico pueden requerir intervención

4. **Infraestructura:**
   - Necesitas configurar: base de datos, caché, colas, etc.
   - Configuración de firewall
   - Gestión de DNS
   - SSL/TLS (aunque Dokploy lo facilita)

5. **Disponibilidad:**
   - Depende de tu servidor
   - Necesitas configurar alta disponibilidad (costoso)
   - Backups y disaster recovery son tu responsabilidad

6. **Curva de aprendizaje:**
   - Requiere conocimientos de DevOps
   - Docker, Docker Compose
   - Gestión de servidores Linux

---

### 💰 Estimación de Costos Servidor Propio

**Configuración básica:**
- VPS (4 CPU, 8GB RAM, 100GB SSD): ~$40-60/mes
- Dominio: ~$10/año
- Backup storage: ~$5/mes
- **Total: ~$45-65/mes**

**Configuración escalada:**
- VPS (8 CPU, 16GB RAM, 200GB SSD): ~$80-120/mes
- Load balancer: ~$20/mes
- Backup storage: ~$10/mes
- **Total: ~$110-150/mes**

**Con alta disponibilidad:**
- 2x VPS: ~$160-240/mes
- Load balancer: ~$20/mes
- Database cluster: ~$50/mes
- **Total: ~$230-310/mes**

---

## 📊 COMPARACIÓN DIRECTA

| Aspecto | Firebase (Blaze) | Servidor Propio (Dokploy) |
|--------|------------------|---------------------------|
| **Costo inicial** | $0 | $40-60/mes |
| **Costo 1,000 usuarios** | $4-6/mes | $45-65/mes |
| **Costo 10,000 usuarios** | $60-110/mes | $80-120/mes |
| **Escalabilidad** | Automática | Manual |
| **Control** | Limitado | Total |
| **Vendor lock-in** | Alto | Bajo |
| **Mantenimiento** | Mínimo | Medio-Alto |
| **Curva aprendizaje** | Baja | Media |
| **Flexibilidad técnica** | Limitada | Total |
| **Backups** | Automático | Manual (automatizable) |
| **SSL/TLS** | Automático | Automático (Dokploy) |

---

## 🎯 RECOMENDACIÓN POR ETAPA

### **Fase 1: Inicio (0-1,000 usuarios)**
✅ **Firebase Blaze Plan**
- Costo bajo
- Desarrollo rápido
- Sin preocupaciones de infraestructura
- Enfoque en producto, no en DevOps

### **Fase 2: Crecimiento (1,000-5,000 usuarios)**
⚠️ **Evaluar migración**
- Si costos Firebase > $50/mes → Considerar servidor propio
- Si necesitas más control → Migrar a servidor propio
- Si vendor lock-in es preocupación → Migrar

### **Fase 3: Escala (5,000+ usuarios)**
✅ Servidor Propio (Dokploy)
- Costos más predecibles
- Control total
- Flexibilidad técnica
- Mejor ROI a largo plazo

---

## 🏗️ ARQUITECTURA HÍBRIDA RECOMENDADA

**Mejor de ambos mundos:**

```
┌─────────────────────────────────────────┐
│         Aplicaciones (Frontend)         │
│  - Web (React/Next.js)                  │
│  - Mobile (React Native/Expo)           │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      API Gateway (Servidor Propio)       │
│      - Express.js/Fastify                │
│      - Autenticación JWT                 │
│      - Rate Limiting                     │
└───────┬───────────────────────┬─────────┘
        │                       │
┌───────▼────────┐    ┌─────────▼──────────┐
│  PostgreSQL    │    │   Firebase          │
│  (Datos        │    │   - Firestore       │
│   relacionales)│    │     (Tiempo real)  │
│  - Usuarios    │    │   - Auth             │
│  - Clases      │    │   - Storage          │
│  - Pagos       │    │   - Analytics        │
└────────────────┘    └────────────────────┘
        │
┌───────▼──────────────────────────────────┐
│      Servicios (Servidor Propio)         │
│  - Email Service (Nodemailer)            │
│  - SMS Service (Twilio)                  │
│  - Queue System (Bull/BullMQ)           │
│  - Cache (Redis)                         │
└──────────────────────────────────────────┘
```

**Ventajas:**
- ✅ Datos críticos en PostgreSQL (control total)
- ✅ Tiempo real con Firestore (sin configurar WebSockets)
- ✅ Autenticación robusta de Firebase
- ✅ Costos controlados (servidor propio + Firebase mínimo)
- ✅ Flexibilidad técnica completa

---

## 📋 CHECKLIST DE MIGRACIÓN (Si decides migrar)

### Pre-migración
- [ ] Auditoría completa de datos
- [ ] Backup de Firestore
- [ ] Documentación de todas las dependencias
- [ ] Plan de rollback

### Durante migración
- [ ] Configurar servidor (Dokploy)
- [ ] Migrar base de datos
- [ ] Migrar Cloud Functions a API REST
- [ ] Configurar CI/CD
- [ ] Testing exhaustivo

### Post-migración
- [ ] Monitoreo activo
- [ ] Optimización de performance
- [ ] Documentación actualizada
- [ ] Plan de escalabilidad

---

## 📝 NOTAS FINALES

1. **Firebase es excelente para empezar** - Permite validar el producto rápidamente
2. **Servidor propio es mejor a largo plazo** - Más control y costos predecibles
3. **Híbrido es la mejor opción** - Combina lo mejor de ambos
4. **Dokploy facilita mucho** - Reduce la complejidad de gestión de servidores

---

**Próximos pasos:** Esperando características de la página web para incluirlas en el diagrama de arquitectura completo.

