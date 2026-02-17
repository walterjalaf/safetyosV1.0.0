# Arquitectura del Dashboard — Plataforma Xamasafe

## Arquitectura Angular 21 y Cumplimiento ISO 27001:2022

La plataforma Xamasafe se fundamenta en Angular 21 con una arquitectura zoneless, Signal Forms y Clean Architecture, alineada con los controles tecnológicos de la norma ISO 27001:2022. La eliminación de `zone.js` reduce la superficie de ataque, mejora la trazabilidad de estados y optimiza el rendimiento. Cada decisión arquitectónica aquí documentada responde a un control ISO específico.

> **Este documento se actualiza con cada cambio arquitectónico del proyecto.** Ver `AUTH_IMPLEMENTATION.md` para detalles de implementación de seguridad y `CLAUDE.md` para guía de desarrollo.

---

## Resumen General

| Aspecto | Detalle |
|---------|---------|
| Framework | Angular 21.0.6 (Standalone Components) |
| Detección de cambios | **Zoneless** — `provideZonelessChangeDetection()` (ISO 8.27) |
| Formularios | **Signal Forms** — `signal()` + `computed()` (ISO 8.28) |
| Estilos | Tailwind CSS v4 |
| Template base | TailAdmin Angular |
| Build | Angular CLI 21 |
| TypeScript | 5.9.3 (Strict mode) |
| Autenticación | JWT access token en memoria (signal), refresh token en localStorage (ISO 8.5) |
| Guards | `authGuard` + `roleGuard` funcionales (ISO 8.5) |
| Interceptor | `authInterceptor` — Bearer + refresh automático en 401 |
| Estado backend | No hay backend integrado — datos hardcodeados en vistas existentes |

---

## Estructura de Carpetas

```
src/app/
├── app.component.ts              # Componente raíz (solo <router-outlet>)
├── app.config.ts                 # provideZonelessChangeDetection + HttpClient + authInterceptor
├── app.routes.ts                 # Rutas con authGuard en rutas protegidas
│
├── core/                         # ★ Capa Singleton (Clean Architecture)
│   ├── guards/
│   │   ├── auth.guard.ts         # CanActivateFn → isAuthenticated() signal
│   │   └── role.guard.ts         # CanActivateFn → route.data['roles']
│   ├── interceptors/
│   │   └── auth.interceptor.ts   # HttpInterceptorFn: Bearer token + refresh en 401
│   ├── models/
│   │   ├── auth.model.ts         # AuthTokens, LoginRequest, LoginResponse, UserInfo, JwtPayload
│   │   └── register-request.model.ts  # RegisterRequest (firstName, lastName, email, password)
│   └── services/
│       ├── auth.service.ts       # Signals: accessToken (memoria), currentUser, isAuthenticated
│       └── storage.service.ts    # localStorage: refreshToken + user (NO accessToken)
│
├── environments/
│   └── environment.ts            # { production, apiUrl }
│
├── pages/                        # Páginas (una por ruta)
│   ├── dashboard/ecommerce/      # Dashboard principal (ruta /)
│   ├── auth-pages/
│   │   ├── sign-in/              # Login (/signin) — sin layout
│   │   └── sign-up/              # Registro (/signup) — sin layout
│   ├── profile/                  # Perfil de usuario
│   ├── forms/form-elements/      # Formularios demo
│   ├── tables/basic-tables/      # Tablas demo
│   ├── charts/                   # Gráficos (line-chart, bar-chart)
│   ├── ui-elements/              # Componentes UI (alerts, badges, buttons...)
│   ├── invoices/                 # Facturas
│   ├── calender/                 # Calendario
│   └── other-page/not-found/     # 404
│
└── shared/
    ├── layout/                   # Layouts
    │   ├── app-layout/           # Layout principal (header + sidebar + content)
    │   ├── app-header/           # Barra superior
    │   ├── app-sidebar/          # Menú lateral
    │   ├── backdrop/             # Overlay mobile
    │   └── auth-page-layout/     # Layout para login/registro
    │
    ├── components/               # Componentes reutilizables (~100+)
    │   ├── auth/
    │   │   ├── signin-form/      # ★ Signal Forms + AuthService.login()
    │   │   └── signup-form/      # ★ Signal Forms + AuthService.register()
    │   ├── cards/                # Tarjetas (con ícono, imagen, link)
    │   ├── charts/               # Gráficos (ApexCharts)
    │   ├── common/               # Breadcrumb, theme-toggle, etc.
    │   ├── ecommerce/            # Métricas, ventas, órdenes, productos
    │   ├── form/                 # Inputs, selects, datepicker, etc.
    │   ├── header/               # Componentes del header
    │   ├── tables/               # Componentes de tablas
    │   ├── ui/                   # Button, Alert, Badge, Modal, Dropdown
    │   ├── invoice/              # Componentes de facturación
    │   ├── transactions/         # Transacciones
    │   └── user-profile/         # Perfil de usuario
    │
    ├── services/                 # Servicios de UI (3)
    │   ├── sidebar.service.ts    # Estado del sidebar (BehaviorSubject)
    │   ├── theme.service.ts      # Tema claro/oscuro (BehaviorSubject + localStorage)
    │   └── modal.service.ts      # Estado de modales (BehaviorSubject)
    │
    └── pipe/
        └── safe-html.pipe.ts     # Sanitizar HTML (para SVGs)
```

Los ítems marcados con ★ son adiciones recientes sobre el template original.

---

## Capas de Dominio (Clean Architecture / DDD)

| Capa | Ubicación | Responsabilidad | Regla |
|------|-----------|-----------------|-------|
| **Core** | `src/app/core/` | Servicios de identidad, interceptores, guards, modelos base | Singleton. `providedIn: 'root'`. Nunca importado directamente por features. |
| **Features** | `src/app/pages/` (target: `src/app/features/`) | Funcionalidades de negocio encapsuladas | Cada feature con sus propios componentes, servicios y modelos. |
| **Shared** | `src/app/shared/` | Componentes UI reutilizables, pipes, layouts | Sin estado de negocio. Solo utilidades y presentación. |

---

## Rutas

```
RUTAS PROTEGIDAS (canActivate: [authGuard], layout: AppLayoutComponent)
├── /                  → EcommerceComponent (Dashboard principal)
├── /calendar          → CalenderComponent
├── /profile           → ProfileComponent
├── /form-elements     → FormElementsComponent
├── /basic-tables      → BasicTablesComponent
├── /invoice           → InvoicesComponent
├── /line-chart        → LineChartComponent
├── /bar-chart         → BarChartComponent
├── /alerts            → AlertsComponent
├── /avatars           → AvatarElementComponent
├── /badge             → BadgesComponent
├── /buttons           → ButtonsComponent
├── /images            → ImagesComponent
├── /videos            → VideosComponent
└── /blank             → BlankComponent

RUTAS PÚBLICAS (sin layout, sin guard)
├── /signin            → SignInComponent
├── /signup            → SignUpComponent
└── **                 → NotFoundComponent (404)
```

**Nota**: El `authGuard` protege todas las rutas bajo `AppLayoutComponent`. Si el usuario no está autenticado, redirige a `/signin`. El `roleGuard` está disponible para rutas específicas con `data: { roles: [...] }`.

---

## Patrones Clave

### Componentes Standalone
Todos los componentes usan `standalone: true`. No hay NgModules. Cada componente importa explícitamente lo que necesita.

### Control Flow (Angular 21)
```html
@if (condition) { ... }
@for (item of items; track item.id) { ... }
```

### Detección de Cambios — Zoneless (ISO 8.27)
- **Sin `zone.js`** en polyfills (build ni test)
- `provideZonelessChangeDetection()` en `app.config.ts`
- Signals (`signal()`, `computed()`) disparan actualizaciones automáticas
- Servicios legacy con BehaviorSubject + `async` pipe siguen funcionando (`markForCheck()`)

### Signal Forms (ISO 8.28)
Patrón para formularios reactivos sin `FormsModule`:
```typescript
email = signal('');
emailError = computed(() => {
  const val = this.email();
  if (!val) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? '' : 'Email inválido';
});
isFormValid = computed(() => !!this.email() && !this.emailError());
```
```html
<app-input-field
  [value]="email()"
  [error]="!!emailError()"
  [hint]="emailError()"
  (valueChange)="email.set($event.toString())"
/>
```

### Autenticación — JWT en Memoria (ISO 8.5)
- **Access token**: `signal<string | null>` en `AuthService` (nunca localStorage)
- **Refresh token**: `localStorage` via `StorageService`
- **Interceptor**: inyecta Bearer, refresca en 401, excluye rutas públicas
- **initializeAuth()**: al cargar la app, intenta refresh si hay refresh token

### Comunicación entre Componentes
- **Input/Output**: `@Input()` y `@Output()` con EventEmitter
- **Servicios UI**: BehaviorSubject + Observable para estado compartido (sidebar, theme, modal)
- **Servicios Core**: Signals para estado de autenticación

### Estado
- Sin NgRx/Redux
- 3 servicios UI con BehaviorSubject (sidebar, theme, modal)
- 1 servicio Core con Signals (auth)
- Tema persistido en localStorage

---

## Librerías de Visualización

| Librería | Uso |
|----------|-----|
| ApexCharts + ng-apexcharts | Gráficos (barras, líneas, donut) |
| amCharts 5 | Mapas geográficos |
| FullCalendar | Calendario interactivo |
| Flatpickr | Date/Time picker |
| Swiper | Carruseles |
| PrismJS | Resaltado de código |

---

## Mapeo ISO 27001:2022 → Arquitectura

| Control | Objetivo | Estado | Implementación |
|---------|----------|--------|----------------|
| 8.5 | Autenticación Segura | ✅ Implementado | JWT en memoria, interceptor, guards |
| 8.12 | Prevención de Fugas de Datos | ⏳ Target | `asReadonly()` en fachadas, Resource API |
| 8.16 | Monitoreo de Actividades | ⏳ Target | `provideCheckNoChangesConfig`, ErrorHandler global |
| 8.25 | SSDLC | 🔶 Parcial | Prohibiciones de código aplicadas; SAST/DAST pendiente |
| 8.26 | Requisitos de Seguridad | 🔶 Parcial | Signal Forms (cliente); CSP y validación servidor pendiente |
| 8.27 | Arquitectura Segura | ✅ Implementado | Zoneless, standalone components |
| 8.28 | Codificación Segura | ✅ Implementado | Signal Forms, sanitización AOT, tipado fuerte |
| 8.29 | Pruebas de Seguridad | ⏳ Target | Migración a Vitest, pruebas de regresión |
| 8.31 | Separación de Entornos | ⏳ Target | CI/CD con Dev/Staging/Prod |
| 8.8 | Gestión de Vulnerabilidades | ⏳ Target | Inventario npm, `ng update` periódico |

---

## Lo que YA se implementó (sobre el template original)

| Componente | Archivo(s) | Descripción |
|------------|-----------|-------------|
| Zoneless | `app.config.ts`, `angular.json` | `provideZonelessChangeDetection()`, sin zone.js |
| HttpClient | `app.config.ts` | `provideHttpClient(withInterceptors([authInterceptor]))` |
| Auth Interceptor | `core/interceptors/auth.interceptor.ts` | Bearer token + refresh automático en 401 |
| Auth Service | `core/services/auth.service.ts` | Signals: accessToken, currentUser, isAuthenticated; login, register, refreshToken, logout |
| Storage Service | `core/services/storage.service.ts` | refreshToken + user en localStorage (sin accessToken) |
| Auth Guard | `core/guards/auth.guard.ts` | `CanActivateFn` → `isAuthenticated()` |
| Role Guard | `core/guards/role.guard.ts` | `CanActivateFn` → `route.data['roles']` |
| Models | `core/models/auth.model.ts` | AuthTokens, LoginRequest, LoginResponse, UserInfo, JwtPayload |
| Register Model | `core/models/register-request.model.ts` | RegisterRequest (firstName, lastName, email, password) |
| Environment | `environments/environment.ts` | `{ production, apiUrl }` |
| Signin Form | `shared/components/auth/signin-form/` | Signal Forms + AuthService.login() |
| Signup Form | `shared/components/auth/signup-form/` | Signal Forms + AuthService.register() |
| Route Guards | `app.routes.ts` | `canActivate: [authGuard]` en AppLayoutComponent |

---

## Lo que falta por implementar

| Pendiente | Prioridad | HU Relacionada |
|-----------|-----------|----------------|
| Resource API (`httpResource`) para datos reactivos | Alta | HU 2.1 |
| Fachadas con `asReadonly()` por dominio | Alta | HU 2.1 |
| Lazy loading por feature | Media | — |
| Migración de Karma a Vitest | Media | HU 3.1 |
| ErrorHandler global (sin exponer stack traces) | Media | HU 1.1 |
| CSP estricto con nonces | Media | ISO 8.26 |
| CI/CD con entornos separados (Dev/Staging/Prod) | Alta | ISO 8.31 |
| SCA + Secret Scanning en pipeline | Media | ISO 5.21, 8.4 |
| Conectar componentes existentes al backend (reemplazar datos hardcodeados) | Alta | — |
| Tests reales (guards, interceptor, servicios) | Media | HU 3.1 |

---

## Changelog Arquitectónico

| Fecha | Cambio | HU | Archivos |
|-------|--------|-----|----------|
| 2026-02-16 | Migración a Zoneless (`provideZonelessChangeDetection`) | HU 1.1 | `app.config.ts`, `angular.json` |
| 2026-02-16 | Auth layer: AuthService con signals, StorageService, authInterceptor | HU 1.2 | `core/services/`, `core/interceptors/` |
| 2026-02-16 | Guards funcionales: authGuard + roleGuard | HU 1.2 | `core/guards/` |
| 2026-02-16 | Signal Forms en signin/signup (sin FormsModule) | HU 2.2 | `shared/components/auth/` |
| 2026-02-16 | JWT access token en memoria (signal, no localStorage) | HU 1.2 | `core/services/auth.service.ts` |
| 2026-02-16 | Models: AuthTokens, LoginRequest, RegisterRequest, UserInfo | HU 1.2 | `core/models/` |
| 2026-02-16 | Environment config con apiUrl | HU 1.2 | `environments/environment.ts` |
| 2026-02-16 | authGuard aplicado a rutas protegidas | HU 1.2 | `app.routes.ts` |
