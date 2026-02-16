# Arquitectura del Dashboard - Industrias Xamanen

## Resumen General

| Aspecto | Detalle |
|---------|---------|
| Framework | Angular 21.0.6 (Standalone Components) |
| Estilos | Tailwind CSS v4 |
| Template base | TailAdmin Angular |
| Build | Angular CLI 21 |
| TypeScript | 5.9.3 (Strict mode) |
| Estado | No hay backend integrado - datos hardcodeados |

---

## Estructura de Carpetas

```
src/app/
├── app.component.ts              # Componente raiz (solo <router-outlet>)
├── app.config.ts                 # Configuracion standalone (Router, Zone)
├── app.routes.ts                 # Todas las rutas de la app
│
├── pages/                        # Paginas (una por ruta)
│   ├── dashboard/ecommerce/      # Dashboard principal (ruta /)
│   ├── auth-pages/
│   │   ├── sign-in/              # Login (/signin)
│   │   └── sign-up/              # Registro (/signup)
│   ├── profile/                  # Perfil de usuario
│   ├── forms/form-elements/      # Formularios demo
│   ├── tables/basic-tables/      # Tablas demo
│   ├── charts/                   # Graficos (line-chart, bar-chart)
│   ├── ui-elements/              # Componentes UI (alerts, badges, buttons...)
│   ├── invoices/                 # Facturas
│   ├── calender/                 # Calendario
│   └── other-page/not-found/     # 404
│
└── shared/
    ├── layout/                   # Layouts
    │   ├── app-layout/           # Layout principal (header + sidebar + content)
    │   ├── app-header/           # Barra superior
    │   ├── app-sidebar/          # Menu lateral
    │   ├── backdrop/             # Overlay mobile
    │   └── auth-page-layout/     # Layout para login/registro
    │
    ├── components/               # Componentes reutilizables (~100+)
    │   ├── auth/                 # Formularios de login/registro
    │   ├── cards/                # Tarjetas (con icono, imagen, link)
    │   ├── charts/               # Graficos (ApexCharts)
    │   ├── common/               # Breadcrumb, theme-toggle, etc.
    │   ├── ecommerce/            # Metricas, ventas, ordenes, productos
    │   ├── form/                 # Inputs, selects, datepicker, etc.
    │   ├── header/               # Componentes del header
    │   ├── tables/               # Componentes de tablas
    │   ├── ui/                   # Button, Alert, Badge, Modal, Dropdown
    │   ├── invoice/              # Componentes de facturacion
    │   ├── transactions/         # Transacciones
    │   └── user-profile/         # Perfil de usuario
    │
    ├── services/                 # Servicios (3)
    │   ├── sidebar.service.ts    # Estado del sidebar (expandido/mobile)
    │   ├── theme.service.ts      # Tema claro/oscuro (localStorage)
    │   └── modal.service.ts      # Estado de modales
    │
    └── pipe/
        └── safe-html.pipe.ts     # Sanitizar HTML (para SVGs)
```

---

## Rutas

```
/                  → EcommerceComponent (Dashboard principal)
/calendar          → CalenderComponent
/profile           → ProfileComponent
/form-elements     → FormElementsComponent
/basic-tables      → BasicTablesComponent
/invoice           → InvoiceComponent
/line-chart        → LineChartComponent
/bar-chart         → BarChartComponent
/alerts            → AlertsPageComponent
/avatars           → AvatarsComponent
/badge             → BadgesPageComponent
/buttons           → ButtonsPageComponent
/images            → ImagesPageComponent
/videos            → VideosPageComponent
/blank             → BlankComponent
/signin            → SignInComponent (sin layout)
/signup            → SignUpComponent (sin layout)
**                 → NotFoundComponent (404)
```

**Nota**: Las rutas dentro de `AppLayoutComponent` comparten header y sidebar. Las rutas de auth no tienen layout.

---

## Patrones Clave

### Componentes Standalone
Todos los componentes usan `standalone: true`. No hay NgModules. Cada componente importa explicitamente lo que necesita.

### Control Flow (Angular 17+)
```html
@if (condition) { ... }
@for (item of items; track item.id) { ... }
```

### Comunicacion entre componentes
- **Input/Output**: `@Input()` y `@Output()` con EventEmitter
- **Servicios**: BehaviorSubject + Observable para estado compartido

### Estado
- Sin NgRx/Redux
- 3 servicios simples con BehaviorSubject
- Tema persistido en localStorage

---

## Librerias de Visualizacion

| Libreria | Uso |
|----------|-----|
| ApexCharts + ng-apexcharts | Graficos (barras, lineas, donut) |
| amCharts 5 | Mapas geograficos |
| FullCalendar | Calendario interactivo |
| Flatpickr | Date/Time picker |
| Swiper | Carruseles |
| PrismJS | Resaltado de codigo |

---

## Lo que NO existe aun

| Faltante | Impacto |
|----------|---------|
| HttpClient | No hay llamadas HTTP |
| Servicios API | No hay integracion con backend |
| Interceptors | No hay manejo de tokens/errores HTTP |
| Guards | No hay proteccion de rutas |
| Environments | No hay config de URLs por entorno |
| Modelos/Interfaces | Tipos inline, sin carpeta models/ |
| Validacion de formularios | Forms basicos sin ReactiveFormsModule |
| Tests | Karma configurado pero sin tests reales |

---

## Para Integrar Backend se necesita

1. **Crear `src/environments/`** con URLs del API
2. **Agregar `provideHttpClient()`** en `app.config.ts`
3. **Crear servicios API** en `shared/services/`
4. **Crear modelos/interfaces** en `shared/models/`
5. **Crear interceptor** para JWT/tokens
6. **Crear guard** para rutas protegidas
7. **Conectar componentes** reemplazando datos hardcodeados por observables del API
