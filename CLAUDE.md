# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Angular 21 dashboard for **Industrias Xamanen** — plataforma **Xamasafe**. Producto SaaS multi-tenant de cumplimiento HSE (Health, Safety & Environment) alineado con la norma **ISO 27001:2022**. Construido sobre el template TailAdmin con una arquitectura zoneless, Signal Forms y Clean Architecture.

> **Principio rector:** Cada línea de código es un bastión de seguridad informática. La seguridad no es un añadido posterior sino una propiedad intrínseca del diseño arquitectónico — "Seguridad desde el Diseño y por Defecto" (ISO 27001 Control 8.25/8.28).

## Commands

```bash
npm start          # Dev server → http://localhost:4200
npm run build      # Production build (output: dist/ng-tailadmin)
npm run watch      # Dev build with watch
npm test           # Jasmine/Karma tests
```

**Windows setup** (required before first run):
```bash
npm install @rollup/rollup-win32-x64-msvc
npm install lightningcss-win32-x64-msvc
```

---

## Arquitectura Angular 21 y Cumplimiento ISO 27001:2022

### El Paradigma Zoneless

Xamasafe elimina `zone.js` completamente. Angular 21 permite aplicaciones "zoneless" de forma nativa mediante `provideZonelessChangeDetection()` (API estable, NO "Experimental"). Beneficios:

- **Reducción del bundle** hasta 40%, mejora de renderizado inicial ~30%
- **Menor superficie de ataque**: sin manipulación de objetos globales del navegador
- **Trazabilidad determinista**: eliminación de stack traces contaminados por Zone.js
- **Cumple ISO 27001 Control 8.27** (Arquitectura de Sistemas Segura)

| Característica | Angular 20 (Transición) | Angular 21 (Xamasafe) | Implicación ISO 27001 |
|---|---|---|---|
| Detección de Cambios | Zone.js (Implícito/Global) | Zoneless (Explícito/Señales) | Mayor determinismo y trazabilidad |
| Formularios | Reactive Forms (RxJS) | Signal Forms (signal/computed) | Validación centralizada y tipado fuerte |
| Pruebas | Karma/Jasmine | Vitest (target) | Pruebas paralelas en entornos aislados |
| Integración IA | Asistencia Genérica | CLI MCP Server | Auditoría de código en tiempo real |
| Carga de Datos | Observables manuales | Resource API (target) | Gestión nativa del ciclo de vida asíncrono |

### Reactividad de Grano Fino (Signals)

El sistema de señales actualiza únicamente los nodos del DOM que dependen de un valor modificado, en lugar de verificar todo el árbol de componentes. Esto cumple con el control de **"Restricción de Acceso a la Información"** de ISO 27001, asegurando flujo de datos determinista y rastreable desde servicios hasta UI.

### Component Model
- **Angular 21 Standalone Components** — no NgModules anywhere
- Every component uses `standalone: true` with explicit `imports` array
- Modern Angular control flow (`@if`, `@for`) instead of structural directives
- **Signal Forms** (`signal()`, `computed()`) para signin/signup — sin `FormsModule`
- Servicios legacy (sidebar, theme, modal) mantienen BehaviorSubject + `async` pipe (compatible con zoneless)

---

## Seguridad Implementada (Auth Layer)

### Tokens JWT en Memoria (Control 8.5 — Autenticación Segura)
- **Access token**: almacenado SOLO en `signal<string | null>` dentro de `AuthService` — nunca en localStorage (prevención XSS)
- **Refresh token**: en localStorage via `StorageService` (necesario para sobrevivir recargas; en producción migrar a httpOnly cookies)
- **Interceptor funcional** (`HttpInterceptorFn`): inyecta Bearer token, maneja 401 con refresh automático

### Guards (Control 8.5 — Autenticación Segura)
- **`authGuard`** — `CanActivateFn` que lee `isAuthenticated()` computed signal
- **`roleGuard`** — `CanActivateFn` parametrizado con `route.data['roles']`
- Aplicados en `app.routes.ts` al grupo de rutas protegidas

### Signal Forms (Control 8.28 — Codificación Segura)
- Validación reactiva via `computed()` — ejecutada automáticamente al cambiar señales
- Ninguna entrada procesada sin cumplir criterios de integridad
- Prohibición de contraseñas hardcodeadas y manipulación directa del DOM

---

## Estructura del Proyecto (Clean Architecture)

```
src/app/
├── core/                    # Singleton — servicios base, interceptores, guards
│   ├── guards/
│   │   ├── auth.guard.ts    # CanActivateFn → isAuthenticated()
│   │   └── role.guard.ts    # CanActivateFn → route.data['roles']
│   ├── interceptors/
│   │   └── auth.interceptor.ts  # JWT Bearer + refresh automático
│   ├── models/
│   │   ├── auth.model.ts        # AuthTokens, LoginRequest, UserInfo, etc.
│   │   └── register-request.model.ts  # RegisterRequest
│   └── services/
│       ├── auth.service.ts      # Signals: accessToken, currentUser, isAuthenticated
│       └── storage.service.ts   # localStorage: refreshToken + user
├── pages/                   # Página-level components
├── shared/
│   ├── components/          # ~100+ UI components reutilizables
│   │   └── auth/
│   │       ├── signin-form/ # Signal Forms + AuthService.login()
│   │       └── signup-form/ # Signal Forms + AuthService.register()
│   ├── layout/              # AppLayout, AuthPageLayout, Header, Sidebar
│   └── services/            # SidebarService, ThemeService, ModalService
├── environments/
│   └── environment.ts       # apiUrl config
├── app.config.ts            # provideZonelessChangeDetection + HttpClient + interceptor
├── app.routes.ts            # Flat routes, authGuard en rutas protegidas
└── app.component.ts
```

### Capas de Dominio (DDD)
- **Core (Singleton)**: servicios de identidad, interceptores, guards. Inyectado via `providedIn: 'root'`. Nunca importado directamente por features.
- **Features (Dominio)**: cada funcionalidad encapsulada en su propio módulo standalone (target: file-storage, user-dashboard, etc.)
- **Shared (Utilidades)**: componentes UI reutilizables sin estado de negocio

---

## Routing (`src/app/app.routes.ts`)
- Flat route definitions, no lazy loading (target: lazy loading por feature)
- Authenticated routes wrapped in `AppLayoutComponent` + `canActivate: [authGuard]`
- Auth routes (`/signin`, `/signup`) render without layout
- Wildcard `**` → NotFoundComponent

## Layout System (`src/app/shared/layout/`)
- `AppLayoutComponent` — shell: sidebar + header + content area
- `AppSidebarComponent` / `AppHeaderComponent` — standalone layout pieces
- `AuthPageLayoutComponent` — wraps sign-in/sign-up

## Services (`src/app/shared/services/`)
`providedIn: 'root'` + BehaviorSubject pattern:
- **SidebarService** — sidebar expanded/collapsed/hovered/mobile state
- **ThemeService** — light/dark theme, localStorage, `.dark` class toggle
- **ModalService** — global modal open/close state

## Styling
- **Tailwind CSS v4** via PostCSS (`@tailwindcss/postcss`)
- Theme tokens in `src/styles.css` via `@theme` directive
- Font: Outfit (Google Fonts)
- Dark mode: `.dark` class toggle
- Custom breakpoints: `2xsm`, `xsm`, `3xl`
- Third-party overrides in `src/styles.css` for ApexCharts, Flatpickr, FullCalendar, Swiper

## Key Libraries
- **ApexCharts** + ng-apexcharts (charts, global script)
- **amCharts 5** (maps)
- **FullCalendar** (calendar)
- **Flatpickr** (date picker)
- **Swiper** (carousels)

---

## Mapeo ISO 27001:2022 → Implementaciones Técnicas

| Control ISO | Objetivo | Implementación en Xamasafe |
|---|---|---|
| 8.5 | Autenticación Segura | JWT en memoria (signal), interceptor funcional, guards |
| 8.12 | Prevención de Fugas de Datos | `asReadonly()` para proteger estado interno; Resource API (target) |
| 8.16 | Monitoreo de Actividades | `provideCheckNoChangesConfig` en dev; ErrorHandler global (target) |
| 8.25 | Ciclo de Vida de Desarrollo Seguro | SAST/DAST en pipeline con MCP (target) |
| 8.26 | Requisitos de Seguridad de Apps | Validación cliente + servidor; CSP estricto (target) |
| 8.27 | Arquitectura de Sistemas Segura | Zoneless, standalone, micro-frontends (target) |
| 8.28 | Codificación Segura | Signal Forms, sanitización AOT, no DOM directo |
| 8.29 | Pruebas de Seguridad | Vitest (target), pruebas de regresión por vulnerabilidad |
| 8.31 | Separación de Entornos | CI/CD con entornos aislados Dev/Staging/Prod (target) |

---

## Historias de Usuario (HU) — Estado

### Fase 1: Base de Seguridad e Infraestructura Central
- [x] **HU 1.1** — Configuración de Entorno Zoneless Seguro (`provideZonelessChangeDetection()`, sin zone.js en polyfills)
- [x] **HU 1.2** — Interceptor de Seguridad Funcional + Guards (`authInterceptor`, `authGuard`, `roleGuard`)

### Fase 2: Dominios de Negocio y Reactividad con Señales
- [ ] **HU 2.1** — Gestión de Archivos con Resource API (`httpResource`, `AbortSignal`, `asReadonly`)
- [x] **HU 2.2** — Formularios con Signal Forms (signin + signup con validación reactiva)

### Fase 3: Validación, Pruebas y Monitoreo Continuo
- [ ] **HU 3.1** — Automatización de Pruebas de Seguridad con Vitest

---

## Protocolo de Comunicación con Claude (MCP)

### Etiquetas de Contexto
`[CORE]`, `[FEATURE]`, `[COMPONENT]`, `[ENDPOINT]`, `[LAYOUT]`, `[FIX]`, `[REFACTOR]`, `[FORMIO]`, `[SECURITY]`, `[SUPER-ADMIN]`

### Reglas de Generación de Código
1. **Contextualización de Dominio**: definir dominio y límite de responsabilidad
2. **Mandato de Reactividad**: usar `signal()` y `computed()` para estado de UI — evitar `BehaviorSubject` en código nuevo
3. **Alineación ISO 27001**: incluir validaciones de seguridad en cada formulario y servicio
4. **Validación con Vitest** (target): cubrir casos de fallo de seguridad
5. **Prohibiciones**: no hardcodear secretos, no manipular DOM directamente, no usar APIs deprecated

### Mandatos de Seguridad
- No confiar nunca en el input del usuario — validar en cliente Y servidor
- Usar CSP estrictas y nonces para scripts/estilos incrustados
- Interceptores funcionales obligatorios para tokens y rotación de sesiones
- Revisiones "four-eyes" para fachadas que gestionen datos sensibles
- Mantener inventario actualizado de dependencias npm (Control 8.8)

---

## Reference Documents
- `AUTH_IMPLEMENTATION.md` — Detalle técnico del flujo auth, zoneless, Signal Forms, guards y tokens
- `ARCHITECTURE.md` — Estado actual de la arquitectura
- `GUIA-COMUNICACION-CLAUDE.md` — Protocolo de comunicación y templates de prompts
