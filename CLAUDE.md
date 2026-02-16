# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Angular 21 dashboard for Industrias Xamanen, built on the TailAdmin template. Currently in **template state** with hardcoded data — no backend integration yet. The target product is SafeWork, a multi-tenant HSE compliance SaaS platform.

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

## Architecture

### Component Model
- **Angular 21 Standalone Components** — no NgModules anywhere
- Every component uses `standalone: true` with explicit `imports` array
- Modern Angular control flow (`@if`, `@for`) instead of structural directives
- Template-driven forms (`FormsModule`), not reactive forms

### Routing (`src/app/app.routes.ts`)
- Flat route definitions, no lazy loading
- Authenticated routes wrapped in `AppLayoutComponent` (header + sidebar + content)
- Auth routes (`/signin`, `/signup`) render without layout
- Wildcard `**` → NotFoundComponent

### Layout System (`src/app/shared/layout/`)
- `AppLayoutComponent` is the shell: injects sidebar/theme services, composes header + sidebar + content area
- `AppSidebarComponent` / `AppHeaderComponent` are standalone layout pieces
- `AuthPageLayoutComponent` wraps sign-in/sign-up with a different layout

### Services (`src/app/shared/services/`)
All three services use `providedIn: 'root'` + BehaviorSubject pattern:
- **SidebarService** — sidebar expanded/collapsed/hovered/mobile state
- **ThemeService** — light/dark theme, persisted to localStorage, toggles `.dark` class on DOM
- **ModalService** — global modal open/close state

### Styling
- **Tailwind CSS v4** via PostCSS plugin (`@tailwindcss/postcss`)
- Theme tokens defined inline in `src/styles.css` using `@theme` directive (no separate tailwind.config)
- Font: Outfit (Google Fonts)
- Dark mode via `.dark` class toggle
- Custom breakpoints: `2xsm`, `xsm`, `3xl`
- Third-party style overrides in `src/styles.css` for ApexCharts, Flatpickr, FullCalendar, Swiper

### Key Libraries
- **ApexCharts** + ng-apexcharts (charts, loaded as global script)
- **amCharts 5** (maps)
- **FullCalendar** (calendar view)
- **Flatpickr** (date picker)
- **Swiper** (carousels)

## What Does NOT Exist Yet

The codebase has no: HttpClient provider, API services, interceptors, guards, environment files, models/interfaces, or lazy-loaded routes. See `ARCHITECTURE.md` for the current state and `GUIA-COMUNICACION-CLAUDE.md` for the target architecture (core/features/shared pattern with multi-tenant support).

## Communication Convention

When requesting changes, the project uses context tags: `[CORE]`, `[FEATURE]`, `[COMPONENT]`, `[ENDPOINT]`, `[LAYOUT]`, `[FIX]`, `[REFACTOR]`, `[FORMIO]`, `[SECURITY]`, `[SUPER-ADMIN]`. See `GUIA-COMUNICACION-CLAUDE.md` for full format templates.
