# Auth Implementation — Arquitectura Angular 21 y Cumplimiento ISO 27001:2022

## Contexto

La evolución tecnológica de la ingeniería frontend alcanzó un punto de inflexión con Angular 21 (2026), consolidando una arquitectura basada exclusivamente en señales y un entorno libre de zonas que redefine la eficiencia y la seguridad en aplicaciones empresariales. Para la plataforma **Xamasafe**, la integración de estas innovaciones es un imperativo técnico para satisfacer las exigencias de integridad y confidencialidad dictadas por la norma **ISO 27001:2022**.

Este documento detalla la implementación técnica de autenticación, guards, Signal Forms y zoneless change detection. Cubre las Historias de Usuario:

- **HU 1.1** — Configuración de Entorno Zoneless Seguro
- **HU 1.2** — Interceptor de Seguridad Funcional + Guards
- **HU 2.2** — Formularios con Signal Forms

---

## 1. El Paradigma Zoneless (HU 1.1)

### Fundamento Técnico

La eliminación de `zone.js` remueve una dependencia que históricamente introdujo complejidad al interceptar las APIs asíncronas del navegador para gestionar detección de cambios. Angular 21 permite aplicaciones "zoneless" de forma nativa, lo que:

- **Reduce el bundle** hasta ~40% y mejora velocidad de renderizado inicial ~30%
- **Minimiza la superficie de ataque**: sin manipulación de objetos globales del navegador
- **Simplifica auditoría**: elimina trazas de pila contaminadas que dificultaban el rastreo de procesos críticos
- **Cumple ISO 27001 Control 8.27** (Arquitectura de Sistemas Segura)

### Cambios Realizados

| Archivo | Cambio | Control ISO |
|---|---|---|
| `app.config.ts` | `provideZonelessChangeDetection()` (API estable, NO "Experimental") | 8.27 |
| `angular.json` | Polyfills build: `[]` (sin zone.js) | 8.27 |
| `angular.json` | Polyfills test: `[]` (sin zone.js/testing) | 8.27, 8.29 |

### Compatibilidad

La reactividad de grano fino mediante Signals actualiza únicamente los nodos del DOM que dependen de un valor modificado. Componentes existentes que usan BehaviorSubject + `async` pipe siguen funcionando porque `async` pipe llama `markForCheck()` internamente.

Librerías de terceros (ApexCharts, FullCalendar, Flatpickr, Swiper) se cargan como scripts globales y renderizan directamente en el DOM — no dependen de Zone.js.

### Comparativa Técnica

| Característica | Angular 20 (Transición) | Angular 21 (Xamasafe) | Implicación ISO 27001 |
|---|---|---|---|
| Detección de Cambios | Zone.js (Implícito/Global) | Zoneless (Explícito/Señales) | Mayor determinismo y trazabilidad |
| Formularios | Reactive Forms (RxJS) | Signal Forms (signal/computed) | Validación centralizada y tipado fuerte |
| Pruebas | Karma/Jasmine | Vitest (target) | Pruebas paralelas en entornos aislados |
| Integración IA | Asistencia Genérica | CLI MCP Server | Auditoría de código en tiempo real |
| Carga de Datos | Observables manuales | Resource API (target) | Gestión nativa del ciclo de vida asíncrono |

---

## 2. Gestión de Tokens JWT — Seguridad en Memoria (Control 8.5)

### Principio de Diseño

El control 8.5 de ISO 27001 exige **Autenticación Segura**. La decisión arquitectónica clave es almacenar el access token exclusivamente en memoria (signal), nunca en almacenamiento persistente del navegador.

### Access Token (Prevención XSS)

```
signal<string | null>(null)  ←  AuthService.accessTokenSignal
```

El access token vive **SOLO** en un `signal()` dentro de `AuthService`. Nunca se escribe a `localStorage`, `sessionStorage` ni cookies. Esto previene que ataques XSS puedan extraer el token leyendo el storage del navegador.

### Refresh Token

El refresh token permanece en `localStorage` via `StorageService`. Es necesario para sobrevivir recargas de página. **En producción** se debe migrar a una cookie `httpOnly` configurada desde el backend (inaccesible a JavaScript).

### Flujo Completo

```
1. Login/Register
   └─→ Backend retorna { tokens, user }
       ├─→ accessToken → signal (memoria)
       ├─→ refreshToken → localStorage
       └─→ user → localStorage + signal

2. Peticiones API
   └─→ authInterceptor lee token via authService.getAccessToken()
       └─→ Retorna valor del signal (memoria)
       └─→ Agrega header: Authorization: Bearer <token>

3. Respuesta 401
   └─→ Interceptor ejecuta refreshToken()
       ├─→ Envía refreshToken al backend
       ├─→ Recibe nuevo accessToken → actualiza signal
       └─→ Reintenta petición original

4. Recarga de Página
   └─→ Constructor de AuthService ejecuta initializeAuth()
       ├─→ ¿Existe refreshToken en localStorage?
       ├─→ Sí: llama /auth/refresh → restaura accessToken en signal
       └─→ No: usuario queda sin autenticación

5. Logout
   └─→ Limpia signal + localStorage
   └─→ Redirige a /signin
```

### Archivos Involucrados

| Archivo | Responsabilidad | Control ISO |
|---|---|---|
| `core/services/auth.service.ts` | Signal de accessToken, login(), register(), refreshToken(), logout(), initializeAuth() | 8.5 |
| `core/services/storage.service.ts` | localStorage: refreshToken + user (NO accessToken) | 8.5 |
| `core/interceptors/auth.interceptor.ts` | Inyección Bearer, refresh en 401, rutas públicas excluidas | 8.5 |
| `core/models/auth.model.ts` | AuthTokens, LoginRequest, LoginResponse, UserInfo, JwtPayload | 8.28 |
| `core/models/register-request.model.ts` | RegisterRequest (firstName, lastName, email, password) | 8.28 |

---

## 3. Guards de Seguridad (HU 1.2 — Control 8.5)

### `authGuard` (`core/guards/auth.guard.ts`)

Guard funcional `CanActivateFn` que:
- Lee `authService.isAuthenticated()` (computed signal basado en existencia de token + no expirado)
- Si no autenticado → `router.createUrlTree(['/signin'])`
- Aplicado al grupo de rutas protegidas bajo `AppLayoutComponent`

```typescript
// Uso en app.routes.ts
{
  path: '',
  component: AppLayoutComponent,
  canActivate: [authGuard],  // ← Protege todos los children
  children: [...]
}
```

### `roleGuard` (`core/guards/role.guard.ts`)

Guard funcional parametrizado que:
- Lee `authService.currentUser()` signal
- Compara `user.role` contra `route.data['roles']` (array de roles permitidos)
- Si no tiene rol → `router.createUrlTree(['/'])` (dashboard)

```typescript
// Uso en rutas específicas
{
  path: 'admin-panel',
  component: AdminPanelComponent,
  canActivate: [authGuard, roleGuard],
  data: { roles: ['admin', 'super-admin'] }
}
```

---

## 4. Signal Forms — Codificación Segura (HU 2.2 — Control 8.28)

### Fundamento ISO 27001

El control 8.28 (Codificación Segura) exige que ninguna entrada de usuario sea procesada sin cumplir criterios de integridad. Signal Forms implementa validación basada en `computed()` que se ejecuta de forma reactiva y automática.

**Prohibiciones explícitas** (Control 8.25):
- No contraseñas hardcodeadas en código
- No manipulación directa del DOM que evada sanitización de Angular
- `DomSanitizer` restringido a casos auditados y justificados
- Preferir plantillas pre-compiladas AOT para prevenir XSS

### Patrón Implementado

```typescript
// Estado reactivo (reemplaza FormsModule + ngModel)
email = signal('');
password = signal('');
isSubmitting = signal(false);
serverError = signal('');

// Validación reactiva (se ejecuta automáticamente al cambiar señales)
emailError = computed(() => {
  const val = this.email();
  if (!val) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? '' : 'Enter a valid email';
});

passwordError = computed(() => {
  const val = this.password();
  if (!val) return '';
  return val.length >= 6 ? '' : 'Password must be at least 6 characters';
});

isFormValid = computed(
  () => !!this.email() && !!this.password() && !this.emailError() && !this.passwordError()
);
```

### Template Binding

```html
<app-input-field
  [value]="email()"
  [error]="!!emailError()"
  [hint]="emailError()"
  (valueChange)="email.set($event.toString())"
/>

<app-button
  [disabled]="!isFormValid() || isSubmitting()"
  (btnClick)="onSignIn()"
>
  @if (isSubmitting()) { Signing in... } @else { Sign in }
</app-button>
```

### Beneficios de Seguridad

| Beneficio | Detalle | Control ISO |
|---|---|---|
| Reactividad de grano fino | Solo nodos DOM afectados se actualizan | 8.27 |
| Sin dependencia de FormsModule | Menor superficie de código, menos vectores | 8.28 |
| Validación determinista | Computed signals se evalúan sincrónicamente | 8.28 |
| Compatible con zoneless | No requiere Zone.js para detectar cambios | 8.27 |
| Tipado fuerte | Interfaces TypeScript estrictas para todo modelo | 8.28 |

### Formularios Implementados

**Signin** (`shared/components/auth/signin-form/`):
- Signals: email, password, isSubmitting, serverError
- Validaciones: emailError, passwordError, isFormValid
- Conexión: `AuthService.login()` → navigate('/') on success

**Signup** (`shared/components/auth/signup-form/`):
- Signals: firstName, lastName, email, password, isSubmitting, serverError
- Validaciones: firstNameError, lastNameError, emailError, passwordError, isFormValid
- Conexión: `AuthService.register(RegisterRequest)` → navigate('/') on success

---

## 5. Clean Architecture y Capas de Dominio

### Estructura Implementada

```
src/app/
├── core/                          # Capa Singleton (ISO 8.27)
│   ├── guards/
│   │   ├── auth.guard.ts          # CanActivateFn → isAuthenticated()
│   │   └── role.guard.ts          # CanActivateFn → route.data['roles']
│   ├── interceptors/
│   │   └── auth.interceptor.ts    # JWT Bearer + refresh automático
│   ├── models/
│   │   ├── auth.model.ts          # AuthTokens, LoginRequest, UserInfo, JwtPayload
│   │   └── register-request.model.ts
│   └── services/
│       ├── auth.service.ts        # Signals: accessToken, currentUser, isAuthenticated
│       └── storage.service.ts     # localStorage: refreshToken + user
├── shared/components/auth/
│   ├── signin-form/               # Signal Forms + AuthService.login()
│   └── signup-form/               # Signal Forms + AuthService.register()
├── environments/
│   └── environment.ts             # { apiUrl }
├── app.config.ts                  # provideZonelessChangeDetection + HttpClient
├── app.routes.ts                  # authGuard en rutas protegidas
```

### Principios DDD

- **Core**: servicios de identidad, interceptores, guards. Inyectado via `providedIn: 'root'`. Nunca importado directamente por features.
- **Features** (target): cada funcionalidad encapsulada en su propio módulo standalone con servicios, modelos y componentes propios.
- **Shared**: componentes UI reutilizables sin estado de negocio.

### Patrón Facade (Target)

En fases futuras, las fachadas actuarán como mediadores entre componentes y fuentes de datos asíncronas via Resource API. Expondrán señales públicas `asReadonly()` (Control 8.12 — Prevención de Fugas de Datos) mientras ocultan la orquestación asíncrona.

---

## 6. Mapeo Completo ISO 27001:2022 → Implementaciones

| Control ISO | Objetivo | Implementación | Estado |
|---|---|---|---|
| 8.5 | Autenticación Segura | JWT en memoria (signal), interceptor funcional, guards | Implementado |
| 8.12 | Prevención de Fugas de Datos | `asReadonly()` en fachadas; Resource API | Target |
| 8.16 | Monitoreo de Actividades | `provideCheckNoChangesConfig` en dev; ErrorHandler global | Target |
| 8.25 | Ciclo de Vida de Desarrollo Seguro | SAST/DAST en pipeline con MCP; prohibiciones de código | Parcial |
| 8.26 | Requisitos de Seguridad de Apps | Validación cliente (Signal Forms) + servidor; CSP | Parcial |
| 8.27 | Arquitectura de Sistemas Segura | Zoneless, standalone, micro-frontends | Implementado |
| 8.28 | Codificación Segura | Signal Forms, sanitización AOT, tipado fuerte | Implementado |
| 8.29 | Pruebas de Seguridad | Vitest, pruebas de regresión por vulnerabilidad | Target |
| 8.31 | Separación de Entornos | CI/CD con entornos aislados Dev/Staging/Prod | Target |
| 8.8 | Gestión de Vulnerabilidades Técnicas | Inventario npm, `ng update` periódico | Target |

---

## 7. Herramientas de Auditoría e Integridad (Target)

| Herramienta | Función | Control ISO |
|---|---|---|
| Vitest | Corredor de pruebas nativo y paralelo | 8.29 |
| Angular DevTools | Visualización del gráfico de señales | 8.12 |
| SCA (Software Composition Analysis) | Vulnerabilidades en dependencias npm | 5.21 |
| Secret Scanning (TruffleHog) | Detección de claves expuestas | 8.4 |
| Trusted Types | Políticas de sanitización a nivel DOM | 8.28 |

---

## 8. Historias de Usuario — Estado de Implementación

### Fase 1: Base de Seguridad e Infraestructura Central
- [x] **HU 1.1** — Configuración de Entorno Zoneless Seguro
  - `angular.json` sin zone.js en polyfills
  - `provideZonelessChangeDetection()` en app.config.ts
  - ErrorHandler global: target
- [x] **HU 1.2** — Interceptor de Seguridad Funcional + Guards
  - `HttpInterceptorFn` con Bearer + refresh automático
  - `authGuard` y `roleGuard` funcionales
  - Rutas protegidas con `canActivate: [authGuard]`

### Fase 2: Dominios de Negocio y Reactividad con Señales
- [ ] **HU 2.1** — Gestión de Archivos con Resource API
  - `httpResource` para señales reactivas
  - `AbortSignal` para cancelación
  - `asReadonly()` en fachadas
- [x] **HU 2.2** — Formularios con Signal Forms
  - Signin: signal + computed validations + AuthService.login()
  - Signup: signal + computed validations + AuthService.register()
  - Eliminación de FormsModule

### Fase 3: Validación, Pruebas y Monitoreo Continuo
- [ ] **HU 3.1** — Automatización de Pruebas de Seguridad con Vitest
  - Migración Karma → Vitest
  - Pruebas zoneless con `fixture.whenStable()`
  - Pruebas de regresión por vulnerabilidad

---

## 9. Protocolo de Comunicación con Claude (MCP)

### Reglas de Generación de Código para Xamasafe

1. **Contextualización de Dominio**: siempre definir dominio y límite de responsabilidad
2. **Mandato de Reactividad**: usar `signal()` y `computed()` para estado de UI — evitar `BehaviorSubject` en código nuevo
3. **Alineación ISO 27001**: incluir validaciones de seguridad en cada formulario y servicio
4. **Validación con Vitest**: cubrir casos de fallo de seguridad
5. **Prohibiciones**: no hardcodear secretos, no manipular DOM directamente, no usar APIs deprecated

### Mandatos de Seguridad

- No confiar nunca en el input del usuario — validar en cliente Y servidor
- Usar CSP estrictas y nonces para scripts/estilos incrustados
- Interceptores funcionales obligatorios para tokens y rotación de sesiones
- Revisiones "four-eyes" mandatarias para fachadas que gestionen datos sensibles
- Mantener inventario actualizado de dependencias npm (Control 8.8)
- No permitir `zone.js` en ningún módulo nuevo
- Todos los formularios deben usar Signal Forms con validación por esquema
- Escaneos de seguridad automáticos antes de cada Pull Request via MCP

---

## 10. Archivos Creados y Modificados

### Creados
| Archivo | Descripción |
|---|---|
| `core/guards/auth.guard.ts` | Guard funcional de autenticación |
| `core/guards/role.guard.ts` | Guard funcional de autorización por rol |
| `core/models/register-request.model.ts` | Interface RegisterRequest |
| `AUTH_IMPLEMENTATION.md` | Este documento |

### Modificados
| Archivo | Cambio |
|---|---|
| `app.config.ts` | `provideZonelessChangeDetection()` reemplaza `provideZoneChangeDetection()` |
| `angular.json` | zone.js eliminado de polyfills (build + test) |
| `core/services/auth.service.ts` | BehaviorSubject → signals; accessToken solo en memoria; register(RegisterRequest); initializeAuth() |
| `core/services/storage.service.ts` | Eliminados getAccessToken/setAccessToken; renombrado hasTokens → hasRefreshToken |
| `core/interceptors/auth.interceptor.ts` | Sin cambios de código (ya compatible con signal-based getAccessToken) |
| `shared/components/auth/signin-form/` | Signal Forms + computed validations + AuthService.login() |
| `shared/components/auth/signup-form/` | Signal Forms + computed validations + AuthService.register() |
| `app.routes.ts` | `canActivate: [authGuard]` en ruta AppLayoutComponent |
