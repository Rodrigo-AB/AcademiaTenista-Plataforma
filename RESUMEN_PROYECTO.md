# 📋 Resumen del Proyecto - Academia Tenista

## 🎯 Descripción General

**Academia Tenista** es una plataforma web para una academia de tenis en México (CDMX) que ofrece clases, programas, torneos y renta de canchas. El sitio está construido con tecnologías modernas y optimizado para SEO.

---

## 🛠️ Stack Tecnológico

### Frontend
- **Framework**: Astro 5.15.8 (SSG - Static Site Generation)
- **Estilos**: Tailwind CSS 3.4.1
- **Lenguaje**: TypeScript 5.7.2
- **Integraciones**:
  - `@astrojs/sitemap` - Generación automática de sitemap
  - `@astrojs/tailwind` - Integración de Tailwind
  - `astro-portabletext` - Renderizado de contenido Sanity

### Backend/CMS
- **CMS**: Sanity 3.57.4 (Headless CMS)
- **Cliente**: `@sanity/client` 7.12.1
- **Imágenes**: `@sanity/image-url` 1.2.0
- **Lenguaje de consulta**: GROQ

### Herramientas de Desarrollo
- **Linting**: ESLint 9.39.1 con plugins para Astro y TypeScript
- **Formateo**: Prettier 3.6.2
- **Git Hooks**: Husky 9.1.7 + lint-staged 15.5.2
- **Validación**: Zod 3.25.76

### Deployment
- **Plataforma**: Cloudflare Pages
- **Output**: Static (sitio estático)
- **URL de producción**: `https://tenista.mx`

---

## 📁 Estructura del Proyecto

### Directorio Principal: `academiaTenistaWeb/`

```
academiaTenistaWeb/
├── src/
│   ├── components/          # 62 componentes Astro organizados por dominio
│   │   ├── academias/       # Componentes específicos de academias (16 archivos)
│   │   ├── blog/            # Componentes de blog (5 archivos)
│   │   ├── home/            # Componentes del homepage (9 archivos)
│   │   ├── layout/          # Header y Footer
│   │   ├── programas/       # Componentes de programas
│   │   ├── torneos/         # Componentes de torneos
│   │   ├── seo/             # Componentes SEO (Schema.org, Breadcrumbs, FAQ)
│   │   └── ui/              # Componentes UI reutilizables (12 archivos)
│   │
│   ├── layouts/             # 3 layouts base
│   │   ├── BaseLayout.astro
│   │   ├── AcademiaLayout.astro
│   │   └── Layout.astro
│   │
│   ├── pages/               # Sistema de routing de Astro
│   │   ├── index.astro      # Homepage
│   │   ├── contacto.astro
│   │   ├── academiatenista/  # Páginas dinámicas de academias
│   │   ├── blog/            # Blog con posts dinámicos
│   │   ├── programas/       # Programas de tenis
│   │   ├── torneos/         # Torneos
│   │   └── sitemap.xml.ts   # Generación dinámica de sitemap
│   │
│   └── lib/                 # Utilidades y helpers
│       ├── sanity/          # Cliente Sanity, queries GROQ, tipos
│       ├── seo/             # Helpers para SEO
│       ├── constants.ts
│       ├── errors.ts
│       ├── logger.ts
│       ├── type-guards.ts
│       ├── utils.ts
│       └── validators.ts
│
├── sanity-studio/           # CMS Sanity Studio (aplicación separada)
│   ├── schemaTypes/         # 18 schemas de contenido
│   │   ├── academia.ts
│   │   ├── blogPost.ts
│   │   ├── programa.ts
│   │   ├── torneo.ts
│   │   ├── centro.ts
│   │   ├── seo.ts
│   │   ├── globalSeoSettings.ts
│   │   ├── pageSeoSettings.ts
│   │   └── ... (11 más)
│   │
│   ├── components/          # Componentes personalizados del CMS
│   ├── src/                 # Configuración y estructura del CMS
│   └── static/              # Assets estáticos del CMS
│
├── scripts/                 # Scripts de migración y utilidades
│   ├── check-academias-issues.ts
│   ├── find-duplicate-academias.ts
│   ├── list-all-academias.ts
│   ├── migrate-compete-stages.ts
│   ├── migrate-global-content.ts
│   └── verify-global-content.ts
│
├── public/                  # Assets estáticos
│   ├── favicon.svg
│   └── robots.txt
│
└── dist/                    # Build de producción (generado)
```

---

## 🗂️ Tipos de Contenido (Schemas Sanity)

El CMS Sanity gestiona 18 tipos de contenido diferentes:

1. **academia** - Información de cada sede (Lindavista, Tepeyac, etc.)
2. **blogPost** - Artículos del blog
3. **programa** - Programas de entrenamiento
4. **torneo** - Torneos de tenis
5. **centro** - Centros deportivos
6. **author** - Autores del blog
7. **category** - Categorías del blog
8. **testimonial** - Testimonios de clientes
9. **seo** - Configuración SEO reutilizable
10. **globalSeoSettings** - Configuración SEO global
11. **pageSeoSettings** - Configuración SEO por página
12. **homeContent** - Contenido del homepage
13. **homeCarousel** - Carrusel principal
14. **homeStats** - Estadísticas del homepage
15. **systemMethodology** - Sistema y metodología
16. **circuitoStages** - Etapas del circuito de competencia
17. **globalAcademiaContent** - Contenido global de academias
18. **pageSeoSettings** - Configuración SEO por página

---

## 🎨 Características Principales

### SEO Optimizado
- Sistema de SEO jerárquico (página > global > fallback)
- Schema.org estructurado (LocalBusiness, Article, Event, etc.)
- Sitemap XML dinámico
- Breadcrumbs
- FAQ Schema
- Meta tags optimizados
- Open Graph y Twitter Cards

### Arquitectura de Componentes
- **62 componentes** organizados por dominio funcional
- Componentes reutilizables en `/ui`
- Componentes específicos por sección (academias, blog, home, etc.)
- Layouts base para diferentes tipos de páginas

### Sistema de Páginas
- **Homepage** (`/`) - Landing principal con múltiples secciones
- **Academias** (`/academiatenista/[slug]`) - Páginas dinámicas por sede
- **Blog** (`/blog/[slug]`) - Sistema de blog completo
- **Programas** (`/programas/[slug]`) - Programas de entrenamiento
- **Torneos** (`/torneos/[slug]`) - Torneos de tenis
- **Contacto** (`/contacto`) - Página de contacto

### Integración Sanity
- Cliente Sanity configurado con CDN en producción
- Queries GROQ optimizadas
- Sistema de caché
- Validación de tipos con TypeScript
- Helpers para imágenes de Sanity

### Gestión de Errores
- Páginas de error personalizadas (404, 500)
- Sistema de logging
- Manejo de errores en queries
- Validación de variables de entorno

---

## 🔧 Scripts Disponibles

```bash
# Desarrollo
npm run dev              # Servidor de desarrollo
npm run build            # Build de producción
npm run preview          # Preview del build

# Calidad de código
npm run lint             # Linter
npm run lint:fix         # Linter con auto-fix
npm run format           # Formatear código
npm run type-check       # Verificación de tipos

# Scripts de migración/utilidades
npm run migrate:stages           # Migrar etapas del circuito
npm run migrate:global-content   # Migrar contenido global
npm run find:duplicates          # Encontrar academias duplicadas
npm run list:academias           # Listar todas las academias
npm run verify:global            # Verificar contenido global
npm run check:academias          # Verificar issues en academias
```

---

## 🌐 Variables de Entorno

### Requeridas
- `PUBLIC_SANITY_PROJECT_ID` - ID del proyecto Sanity
- `PUBLIC_SANITY_DATASET` - Dataset de Sanity (default: 'production')

### Configuración
- El sitio usa CDN de Sanity solo en producción
- Variables validadas al inicio de la aplicación
- Mensajes de error claros si faltan variables

---

## 📊 Estadísticas del Proyecto

- **Componentes**: 62 archivos `.astro`
- **Páginas**: 14 archivos (incluyendo dinámicas)
- **Schemas Sanity**: 18 tipos de contenido
- **Scripts de utilidad**: 6 scripts TypeScript
- **Documentación**: 80+ archivos Markdown

---

## 🚀 Deployment

- **Plataforma**: Cloudflare Pages
- **Tipo**: Static Site Generation (SSG)
- **Build Command**: `npm run build`
- **Output Directory**: `dist/`
- **URL**: `https://tenista.mx`

### Sanity Studio
- Deploy separado en Sanity Cloud
- Accesible para editores de contenido
- Configuración independiente del sitio web

---

## 📚 Documentación

El proyecto incluye documentación extensa:

- **Guías de setup** y deployment
- **Documentación SEO** (implementaciones, mejoras, checklists)
- **Guías de Sanity** (cómo crear contenido, funcionamiento)
- **Mejores prácticas** y checklists
- **Resúmenes de actualizaciones** y cambios

---

## 🎯 Funcionalidades Clave

1. **Sistema de Academias**: Páginas dinámicas para cada sede con información completa
2. **Blog**: Sistema completo de blog con categorías, autores y búsqueda
3. **Programas**: Catálogo de programas de entrenamiento
4. **Torneos**: Gestión de torneos con filtros y detalles
5. **SEO Avanzado**: Sistema completo de SEO con fallbacks y schema.org
6. **CMS Headless**: Sanity para gestión de contenido sin código
7. **Responsive**: Diseño adaptativo con Tailwind CSS
8. **Performance**: Sitio estático optimizado para velocidad

---

## 🔐 Seguridad y Calidad

- TypeScript para type safety
- Validación con Zod
- ESLint y Prettier configurados
- Pre-commit hooks con Husky
- Manejo de errores robusto
- Validación de variables de entorno

---

**Última actualización**: Diciembre 2024  
**Versión del proyecto**: 0.0.1  
**Estado**: En producción

