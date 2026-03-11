# 🏗️ PROMPT DE ARQUITECTURA - PLATAFORMA UNIFICADA

## 📋 CONTEXTO DEL PROYECTO

Necesito diseñar e implementar una arquitectura completa y escalable para **Academia Tenista**, una plataforma de gestión de academias de tenis que actualmente tiene múltiples aplicaciones separadas. El objetivo es unificar todo en un ecosistema coherente usando **Angular**, **NestJS**, **PostgreSQL**, en un servidor **Hetzner** gestionado con **Dokploy**.

---

## 🎯 OBJETIVOS DE LA ARQUITECTURA

1. **Unificar** todas las aplicaciones en un ecosistema coherente
2. **Escalabilidad** para crecer de 1,000 a 100,000+ usuarios
3. **Mantenibilidad** con código limpio y bien estructurado
4. **Performance** optimizada para carga rápida
5. **Seguridad** robusta con mejores prácticas
6. **Costos** predecibles y controlados
7. **SEO** optimizado para la página pública

---

## 📦 COMPONENTES A INTEGRAR

### 1. **Página Web Pública** (Actual: Astro + Sanity)
- Landing page con información de academias
- Blog con artículos
- Programas de entrenamiento
- Torneos
- SEO avanzado (Schema.org, sitemap)
- **62 componentes Astro** a migrar
- **18 schemas de contenido** en Sanity CMS

### 2. **Aplicación Web de Gestión** (Actual: React)
- Gestión de jugadores (CRUD completo)
- Gestión de profesores/coaches
- Gestión de clases y academias
- Sistema de inscripciones
- Panel de control para administradores
- Interfaz para coaches
- Finanzas y suscripciones
- Generación de tickets/recibos

### 3. **Aplicación Móvil Jugadores** (Actual: React Native + Expo)
- Visualización de clases
- Información de jugadores/profesores
- Registro de asistencia
- Suscripciones
- Historial de registros

### 4. **Aplicación Móvil Administradores** (Actual: React Native + Expo)
- Gestión de academias
- Administración del sistema
- Clases muestra

### 5. **Backend Serverless** (Actual: Firebase Cloud Functions)
- 7 funciones programadas (cron jobs)
- 5 endpoints HTTP
- Envío de emails automatizados
- Envío de SMS (Twilio)
- Funnels de marketing automatizados

---

## 🏗️ ARQUITECTURA PROPUESTA

### Stack Tecnológico

#### Frontend
- **Angular 18+** (Framework principal)
- **TypeScript 5.x** (Lenguaje)
- **Angular Universal** (SSR para SEO)
- **Angular Material** o **PrimeNG** (UI Components)
- **RxJS** (Programación reactiva)
- **NgRx** (State management, opcional para apps complejas)
- **Tailwind CSS** (Utility-first CSS, mantener estilo actual)

#### Backend
- **NestJS 10+** (Framework Node.js)
- **TypeScript 5.x** (Lenguaje)
- **PostgreSQL 16+** (Base de datos relacional)
- **TypeORM** o **Prisma** (ORM - recomendar cuál usar)
- **Redis 7+** (Caché y sesiones)
- **Bull/BullMQ** (Queue system para tareas asíncronas)
- **Passport.js** (Autenticación)
- **JWT** (JSON Web Tokens)
- **class-validator** (Validación de DTOs)
- **Swagger/OpenAPI** (Documentación automática)

#### Infraestructura
- **Hetzner Cloud** (Servidor VPS)
  - Configuración recomendada: 4-8 CPU, 8-16GB RAM, 100-200GB SSD
- **Dokploy** (Plataforma de deployment)
- **Docker** (Contenedores)
- **Docker Compose** (Orquestación local)
- **Nginx** (Reverse proxy y load balancer)
- **Let's Encrypt** (SSL/TLS automático)
- **Cloudflare** (CDN opcional, mantener si es posible)

#### Servicios Externos (Mantener)
- **Sanity CMS** (Headless CMS para contenido público)
- **Twilio** (SMS)
- **Nodemailer** (Email con SMTP)
- **MinIO** o **S3** (File storage para imágenes/documentos)

---

## 📐 ESTRUCTURA DEL PROYECTO (Monorepo)

```
tenista-platform/
├── apps/
│   ├── web-public/              # Angular - Página pública (SSR)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── core/        # Servicios core, guards, interceptors
│   │   │   │   ├── shared/      # Componentes compartidos
│   │   │   │   ├── features/    # Módulos por feature
│   │   │   │   │   ├── home/
│   │   │   │   │   ├── academias/
│   │   │   │   │   ├── blog/
│   │   │   │   │   ├── programas/
│   │   │   │   │   └── torneos/
│   │   │   │   └── layout/      # Layouts
│   │   │   └── assets/
│   │   ├── angular.json
│   │   └── package.json
│   │
│   ├── web-admin/               # Angular - App de gestión
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── core/
│   │   │   │   ├── shared/
│   │   │   │   ├── features/
│   │   │   │   │   ├── auth/
│   │   │   │   │   ├── players/
│   │   │   │   │   ├── teachers/
│   │   │   │   │   ├── classes/
│   │   │   │   │   ├── academies/
│   │   │   │   │   ├── subscriptions/
│   │   │   │   │   ├── finances/
│   │   │   │   │   └── coach/
│   │   │   │   └── layout/
│   │   │   └── assets/
│   │   ├── angular.json
│   │   └── package.json
│   │
│   ├── mobile/                   # React Native + Expo (mantener)
│   │   ├── app/
│   │   ├── components/
│   │   └── services/            # Servicios para API REST
│   │
│   └── admin-mobile/            # React Native + Expo (mantener)
│       ├── app/
│       └── services/
│
├── packages/
│   ├── api-client/              # Cliente API compartido (TypeScript)
│   │   ├── src/
│   │   │   ├── services/
│   │   │   ├── models/
│   │   │   └── types/
│   │   └── package.json
│   │
│   ├── shared/                  # Código compartido
│   │   ├── src/
│   │   │   ├── utils/
│   │   │   ├── constants/
│   │   │   ├── validators/
│   │   │   └── types/
│   │   └── package.json
│   │
│   └── ui-components/           # Componentes UI compartidos (opcional)
│       └── package.json
│
├── services/
│   ├── api/                     # NestJS Backend
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── users/
│   │   │   │   ├── players/
│   │   │   │   ├── teachers/
│   │   │   │   ├── classes/
│   │   │   │   ├── academies/
│   │   │   │   ├── subscriptions/
│   │   │   │   ├── payments/
│   │   │   │   ├── emails/
│   │   │   │   ├── sms/
│   │   │   │   ├── notifications/
│   │   │   │   └── content/     # Integración con Sanity
│   │   │   ├── common/
│   │   │   │   ├── decorators/
│   │   │   │   ├── filters/
│   │   │   │   ├── guards/
│   │   │   │   ├── interceptors/
│   │   │   │   └── pipes/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   └── main.ts
│   │   ├── test/
│   │   ├── nest-cli.json
│   │   └── package.json
│   │
│   ├── email-service/           # Microservicio de emails (opcional)
│   ├── sms-service/             # Microservicio de SMS (opcional)
│   └── scheduler/               # Tareas programadas (Bull)
│
├── infrastructure/
│   ├── docker/
│   │   ├── Dockerfile.api
│   │   ├── Dockerfile.web-public
│   │   ├── Dockerfile.web-admin
│   │   └── docker-compose.yml
│   │
│   ├── nginx/
│   │   └── nginx.conf
│   │
│   ├── database/
│   │   ├── migrations/
│   │   └── seeds/
│   │
│   └── monitoring/
│       └── prometheus.yml
│
├── docs/
│   ├── architecture.md
│   ├── api-documentation.md
│   └── deployment.md
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
│
├── package.json                 # Root package.json (workspaces)
├── tsconfig.json               # TypeScript base config
├── .eslintrc.json
├── .prettierrc
└── README.md
```

---

## 🗄️ DISEÑO DE BASE DE DATOS (PostgreSQL)

### Esquema Principal

```sql
-- Usuarios y Autenticación
users
  - id (UUID, PK)
  - email (VARCHAR, UNIQUE)
  - password_hash (VARCHAR)
  - role (ENUM: 'player', 'teacher', 'coach', 'admin', 'academy_admin')
  - status (ENUM: 'active', 'inactive', 'suspended')
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Academias
academies
  - id (UUID, PK)
  - name (VARCHAR)
  - slug (VARCHAR, UNIQUE)
  - address (TEXT)
  - phone (VARCHAR)
  - email (VARCHAR)
  - admin_id (UUID, FK -> users)
  - settings (JSONB)
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Jugadores
players
  - id (UUID, PK)
  - user_id (UUID, FK -> users)
  - academy_id (UUID, FK -> academies)
  - first_name (VARCHAR)
  - last_name (VARCHAR)
  - birth_date (DATE)
  - phone (VARCHAR)
  - level (ENUM: 'beginner', 'intermediate', 'advanced')
  - status (ENUM: 'active', 'inactive', 'suspended')
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Profesores
teachers
  - id (UUID, PK)
  - user_id (UUID, FK -> users)
  - academy_id (UUID, FK -> academies)
  - first_name (VARCHAR)
  - last_name (VARCHAR)
  - phone (VARCHAR)
  - specialization (VARCHAR)
  - status (ENUM: 'active', 'inactive')
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Clases
classes
  - id (UUID, PK)
  - academy_id (UUID, FK -> academies)
  - teacher_id (UUID, FK -> teachers)
  - name (VARCHAR)
  - description (TEXT)
  - level (ENUM)
  - schedule (JSONB) -- {days: [], time: {}, duration: number}
  - max_players (INTEGER)
  - current_players (INTEGER)
  - price (DECIMAL)
  - is_group (BOOLEAN)
  - status (ENUM: 'active', 'inactive', 'cancelled')
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Inscripciones
enrollments
  - id (UUID, PK)
  - player_id (UUID, FK -> players)
  - class_id (UUID, FK -> classes)
  - status (ENUM: 'active', 'cancelled', 'completed')
  - enrolled_at (TIMESTAMP)
  - cancelled_at (TIMESTAMP)

-- Asistencias
attendances
  - id (UUID, PK)
  - enrollment_id (UUID, FK -> enrollments)
  - class_id (UUID, FK -> classes)
  - date (DATE)
  - status (ENUM: 'present', 'absent', 'late')
  - notes (TEXT)
  - recorded_by (UUID, FK -> users)
  - created_at (TIMESTAMP)

-- Suscripciones
subscriptions
  - id (UUID, PK)
  - player_id (UUID, FK -> players)
  - plan_type (ENUM: 'monthly', 'quarterly', 'yearly')
  - price (DECIMAL)
  - start_date (DATE)
  - end_date (DATE)
  - status (ENUM: 'active', 'cancelled', 'expired')
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Pagos
payments
  - id (UUID, PK)
  - subscription_id (UUID, FK -> subscriptions)
  - amount (DECIMAL)
  - method (ENUM: 'cash', 'card', 'transfer')
  - status (ENUM: 'pending', 'completed', 'failed', 'refunded')
  - transaction_id (VARCHAR)
  - paid_at (TIMESTAMP)
  - created_at (TIMESTAMP)

-- Clases Muestra
sample_classes
  - id (UUID, PK)
  - academy_id (UUID, FK -> academies)
  - class_id (UUID, FK -> classes)
  - player_name (VARCHAR)
  - player_email (VARCHAR)
  - player_phone (VARCHAR)
  - scheduled_date (DATE)
  - status (ENUM: 'scheduled', 'attended', 'no_show', 'cancelled')
  - notes (TEXT)
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)

-- Notificaciones
notifications
  - id (UUID, PK)
  - user_id (UUID, FK -> users)
  - type (VARCHAR)
  - title (VARCHAR)
  - message (TEXT)
  - read (BOOLEAN)
  - created_at (TIMESTAMP)

-- Jobs/Tareas Programadas
scheduled_jobs
  - id (UUID, PK)
  - name (VARCHAR)
  - type (VARCHAR)
  - schedule (VARCHAR) -- Cron expression
  - last_run (TIMESTAMP)
  - next_run (TIMESTAMP)
  - status (ENUM: 'active', 'paused', 'failed')
  - config (JSONB)
```

### Índices Recomendados
- `users.email` (UNIQUE)
- `players.user_id` (INDEX)
- `players.academy_id` (INDEX)
- `classes.academy_id` (INDEX)
- `enrollments.player_id` (INDEX)
- `enrollments.class_id` (INDEX)
- `attendances.class_id, date` (COMPOSITE INDEX)

---

## 🔐 AUTENTICACIÓN Y AUTORIZACIÓN

### Estrategia de Autenticación
- **JWT** (Access Token + Refresh Token)
- **Passport.js** con estrategia JWT
- **Refresh tokens** almacenados en Redis
- **Rate limiting** por IP y usuario

### Roles y Permisos
```typescript
enum UserRole {
  PLAYER = 'player',
  TEACHER = 'teacher',
  COACH = 'coach',
  ADMIN = 'admin',
  ACADEMY_ADMIN = 'academy_admin'
}

// Guards de NestJS
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.ACADEMY_ADMIN)
```

---

## 📡 API REST - Estructura de Endpoints

### Autenticación
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout
GET    /api/auth/me
```

### Jugadores
```
GET    /api/players
GET    /api/players/:id
POST   /api/players
PUT    /api/players/:id
DELETE /api/players/:id
GET    /api/players/:id/enrollments
GET    /api/players/:id/attendances
```

### Profesores
```
GET    /api/teachers
GET    /api/teachers/:id
POST   /api/teachers
PUT    /api/teachers/:id
DELETE /api/teachers/:id
GET    /api/teachers/:id/classes
```

### Clases
```
GET    /api/classes
GET    /api/classes/:id
POST   /api/classes
PUT    /api/classes/:id
DELETE /api/classes/:id
GET    /api/classes/:id/players
POST   /api/classes/:id/enroll
POST   /api/classes/:id/unenroll
```

### Academias
```
GET    /api/academies
GET    /api/academies/:id
POST   /api/academies
PUT    /api/academies/:id
GET    /api/academies/:id/classes
GET    /api/academies/:id/players
GET    /api/academies/:id/teachers
```

### Suscripciones
```
GET    /api/subscriptions
GET    /api/subscriptions/:id
POST   /api/subscriptions
PUT    /api/subscriptions/:id
POST   /api/subscriptions/:id/cancel
```

### Clases Muestra
```
GET    /api/sample-classes
POST   /api/sample-classes
PUT    /api/sample-classes/:id
DELETE /api/sample-classes/:id
POST   /api/sample-classes/:id/confirm
```

### Notificaciones
```
GET    /api/notifications
GET    /api/notifications/:id
PUT    /api/notifications/:id/read
DELETE /api/notifications/:id
```

---

## 🔄 TAREAS PROGRAMADAS (Bull/BullMQ)

Migrar las 7 funciones programadas de Firebase:

1. **numeroJugadores** → Job: `update-player-counts`
2. **numeroMuestras** → Job: `update-sample-class-counts`
3. **funnelProximas** → Job: `send-upcoming-class-reminders`
4. **funnelNoAsistidas** → Job: `follow-up-no-shows`
5. **funnelAsistidas** → Job: `follow-up-attended`
6. **funnelProspectos** → Job: `follow-up-prospects`
7. **funnelCancelacion** → Job: `cancel-excess-sample-classes`

### Configuración Bull
```typescript
// scheduler.module.ts
@Module({
  imports: [
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT),
      },
    }),
    BullModule.registerQueue({
      name: 'email-queue',
      name: 'sms-queue',
      name: 'notification-queue',
    }),
  ],
})
```

---

## 📧 SERVICIOS DE COMUNICACIÓN

### Email Service
- **Nodemailer** con SMTP
- Templates con Handlebars o EJS
- Queue para envío asíncrono
- Retry logic para fallos

### SMS Service
- **Twilio** (mantener)
- Queue para envío asíncrono
- Webhooks para recibir SMS

### Notificaciones Push
- Firebase Cloud Messaging (FCM) para móviles
- Web Push para web (opcional)

---

## 🎨 FRONTEND ANGULAR - Mejores Prácticas

### Estructura de Módulos
```typescript
// Feature Module Example
@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    PlayersRoutingModule,
    SharedModule,
  ],
  declarations: [
    PlayerListComponent,
    PlayerDetailComponent,
    PlayerFormComponent,
  ],
  providers: [PlayerService],
})
export class PlayersModule {}
```

### Servicios
- **HttpClient** para llamadas API
- **Interceptors** para JWT, errores, loading
- **Guards** para rutas protegidas
- **Resolvers** para precargar datos

### State Management
- **Services con RxJS** (BehaviorSubject) para estado simple
- **NgRx** solo si es necesario (apps complejas)

### SEO (Angular Universal)
- **SSR** para página pública
- **Meta tags** dinámicos
- **Schema.org** estructurado
- **Sitemap** generado dinámicamente

---

## 🐳 DOCKER Y DEPLOYMENT

### Dockerfile Ejemplo (NestJS)
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
EXPOSE 3000
CMD ["node", "dist/main"]
```

### Docker Compose (Desarrollo)
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: tenista
      POSTGRES_USER: tenista
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  api:
    build: ./services/api
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://tenista:${DB_PASSWORD}@postgres:5432/tenista
      REDIS_HOST: redis
    depends_on:
      - postgres
      - redis

volumes:
  postgres_data:
```

---

## 🚀 DEPLOYMENT CON DOKPLOY

### Configuración Dokploy
1. **Conectar repositorio Git**
2. **Configurar variables de entorno**
3. **Configurar build commands**
4. **Configurar Docker**
5. **Configurar dominio y SSL**

### Variables de Entorno Requeridas
```env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/tenista
DB_HOST=localhost
DB_PORT=5432
DB_USER=tenista
DB_PASSWORD=***
DB_NAME=tenista

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=***
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=***
JWT_REFRESH_EXPIRES_IN=7d

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=***
SMTP_PASS=***

# SMS
TWILIO_ACCOUNT_SID=***
TWILIO_AUTH_TOKEN=***
TWILIO_PHONE=***

# Sanity CMS
SANITY_PROJECT_ID=***
SANITY_DATASET=production

# File Storage
MINIO_ENDPOINT=***
MINIO_ACCESS_KEY=***
MINIO_SECRET_KEY=***
```

---

## ✅ CHECKLIST DE IMPLEMENTACIÓN

### Fase 1: Setup Inicial
- [ ] Crear monorepo con Nx o Turborepo
- [ ] Configurar TypeScript base
- [ ] Configurar ESLint y Prettier
- [ ] Configurar Git hooks (Husky)
- [ ] Configurar CI/CD básico

### Fase 2: Backend (NestJS)
- [ ] Crear proyecto NestJS
- [ ] Configurar PostgreSQL con TypeORM/Prisma
- [ ] Crear esquema de base de datos
- [ ] Implementar autenticación JWT
- [ ] Crear módulos base (users, players, teachers, etc.)
- [ ] Implementar validación con class-validator
- [ ] Configurar Swagger
- [ ] Implementar logging (Winston/Pino)
- [ ] Configurar Redis
- [ ] Configurar Bull para queues
- [ ] Migrar Cloud Functions a jobs
- [ ] Testing (Jest)

### Fase 3: Frontend Web Pública (Angular)
- [ ] Crear proyecto Angular con SSR
- [ ] Configurar routing
- [ ] Migrar componentes de Astro
- [ ] Integrar con Sanity CMS
- [ ] Implementar SEO (meta tags, schema.org)
- [ ] Configurar Tailwind CSS
- [ ] Testing

### Fase 4: Frontend Admin (Angular)
- [ ] Crear proyecto Angular
- [ ] Configurar autenticación
- [ ] Migrar componentes de React
- [ ] Implementar guards y interceptors
- [ ] Integrar con API REST
- [ ] Testing

### Fase 5: Apps Móviles
- [ ] Actualizar para usar nueva API
- [ ] Implementar autenticación JWT
- [ ] Actualizar servicios
- [ ] Testing

### Fase 6: Infraestructura
- [ ] Configurar servidor Hetzner
- [ ] Instalar Docker y Dokploy
- [ ] Configurar Nginx
- [ ] Configurar SSL (Let's Encrypt)
- [ ] Configurar backups de PostgreSQL
- [ ] Configurar monitoreo (opcional)

### Fase 7: Migración de Datos
- [ ] Script de migración Firestore → PostgreSQL
- [ ] Validación de datos migrados
- [ ] Testing en staging

### Fase 8: Testing y Deploy
- [ ] Testing end-to-end
- [ ] Performance testing
- [ ] Security audit
- [ ] Deploy a producción
- [ ] Monitoreo post-deploy

---

## 📚 DOCUMENTACIÓN REQUERIDA

1. **Arquitectura del sistema** (diagramas)
2. **API Documentation** (Swagger/OpenAPI)
3. **Guía de desarrollo** (setup, convenciones)
4. **Guía de deployment** (Dokploy, Hetzner)
5. **Guía de migración** (Firestore → PostgreSQL)
6. **Runbook** (operaciones, troubleshooting)

---

## 🎯 CRITERIOS DE ÉXITO

1. ✅ Todas las funcionalidades actuales migradas
2. ✅ Performance igual o mejor que actual
3. ✅ SEO mantenido o mejorado
4. ✅ Código con >80% coverage de tests
5. ✅ Documentación completa
6. ✅ Deploy automatizado
7. ✅ Monitoreo básico funcionando
8. ✅ Backups configurados

---

## ⚠️ CONSIDERACIONES IMPORTANTES

1. **Migración gradual:** Considerar migración por fases
2. **Downtime mínimo:** Planificar migración con mínimo downtime
3. **Rollback plan:** Tener plan de rollback si algo falla
4. **Testing exhaustivo:** Testing en staging antes de producción
5. **Monitoreo:** Configurar alertas y monitoreo desde día 1
6. **Backups:** Configurar backups antes de migrar datos
7. **Documentación:** Documentar todo el proceso

---

**Este prompt debe servir como guía completa para implementar la arquitectura propuesta. Ajustar según necesidades específicas del proyecto.**

