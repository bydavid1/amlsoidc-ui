# Capa: App Router

Rutas, grupos, layouts y guards de navegación.

Ficheros: `src/app/**`.

---

## Grupos de rutas

Los grupos `(nombre)` de Next no aparecen en la URL: sirven para dar a cada
superficie su propio layout y su propio guard.

```
app/
├── layout.tsx              raíz: fuentes, metadatos, <Providers>
├── providers.tsx           QueryClient · ThemeProvider · AuthProvider · Toaster
├── globals.css             TOKENS del design system
├── page.tsx                landing (Server Component)
│
├── (auth)/                 público, layout centrado
│   ├── login/
│   └── registro/
│
├── (app)/                  requiere sesión → RequireAuth + AppShell
│   ├── onboarding/                       datos básicos + selección múltiple de perfiles
│   ├── comprar/                          espacio BUYER → RequireRole
│   │   ├── nuevo/
│   │   └── [orderId]/
│   │       └── pago-sandbox/
│   ├── viajar/                           espacio TRAVELER → RequireRole
│   │   ├── nuevo/
│   │   ├── encargos/
│   │   └── [tripId]/encargos/
│   ├── verificacion/                     KYC del viajero → RequireRole TRAVELER
│   ├── cuenta/                           perfil, perfiles y verificación de identidad
│   └── notificaciones/
│
└── (admin)/admin/          requiere un rol de equipo → RequireAuth + filtro por sección
    ├── page.tsx            Inicio (resumen)
    ├── operacion/[orderId]/              OPS_AGENT
    ├── dinero/                           ADMIN
    ├── payouts/                          ADMIN
    ├── disputas/                         SOPORTE_DISPUTAS
    ├── kyc/[caseId]/                     RIESGO_LEGAL
    ├── blocklist/                        RIESGO_LEGAL
    ├── usuarios/[id]/                    RIESGO_LEGAL
    ├── viajeros/[travelerProfileId]/     RIESGO_LEGAL (sin entrada en la barra lateral)
    ├── configuracion/                    ADMIN
    ├── curaduria/                        ADMIN
    └── equipo/                           ADMIN
```

## Layout raíz

`layout.tsx` fija `lang="es"`, carga Inter y JetBrains Mono con `next/font/google`
(sustitutas documentadas del design system) y envuelve todo en `<Providers>`.

`providers.tsx` monta, en este orden:

1. `QueryClientProvider` — `staleTime: 30s`, y **los 4xx no se reintentan**
   (`ApiError.status < 500` ⇒ `retry: false`); los 5xx, hasta dos veces.
2. `ThemeProvider` — `attribute="class"`, `defaultTheme="light"`,
   `enableSystem={false}`.
3. `AuthProvider` — rehidrata la sesión al montar y escucha el evento de sesión
   expirada.
4. `Toaster` de sonner, arriba y centrado, con `richColors`.

El `QueryClient` se crea con `useState(() => ...)` para que no se recree en cada
render. Es el patrón correcto en App Router.

## Guards

| Guard | Comportamiento | Dónde |
|-------|----------------|-------|
| `RequireAuth` | Skeleton mientras `status === "loading"`; redirige a `/login?next=<ruta>` si es anónimo | `(app)/layout.tsx`, `(admin)/admin/layout.tsx` |
| `RequireRole` | Si falta `BUYER`/`TRAVELER`, muestra una pantalla que **ofrece activar el perfil** en el momento | Espacios de comprar y viajar; `/verificacion` (TRAVELER, desde la fase 2: antes un comprador veía el formulario de KYC y el envío fallaba con `TRAVELER_PROFILE_REQUIRED`) |
| Rol de equipo (`ADMIN`, `OPS_AGENT`, `SOPORTE_DISPUTAS`, `RIESGO_LEGAL`) | Sin rol de equipo: "Acceso restringido" con enlace de vuelta. Con rol pero sin el de la sección: "Acceso restringido" con las secciones disponibles. `ADMIN` accede a todo | `(admin)/admin/layout.tsx` (`canAccessPath` sobre `ADMIN_SECTIONS` de `features/admin/access.ts`) |

`RequireAuth` preserva el destino en `?next=`, lo cual es correcto — pero conviene
verificar que el formulario de login lo consuma de verdad al redirigir después de
entrar.

`RequireRole` convierte un bloqueo en un botón, aprovechando que la activación de
perfil es idempotente en el backend. Es una de las mejores decisiones de UX de la
app.

## `/onboarding` (fase 2, 2026-12-10)

Paso 1: `ProfileForm` si falta nombre o teléfono. Paso 2: **selección múltiple**
(tarjetas con casilla y sus imágenes). Reglas puras en
`features/profiles/onboarding.ts`, con pruebas:

- Los perfiles activos salen marcados, deshabilitados y con la insignia «Activo».
- Preselección por `?next=` (saneado con `safeNextPath`): `/viajar*` o
  `/verificacion*` → viajero; `/comprar*` → comprador.
- Un único botón «Continuar», deshabilitado si no hay ningún perfil marcado.
  Activa en orden (comprador, viajero) los seleccionados que no estén activos,
  hace `refreshUser` y redirige con `router.replace` a `next` si el usuario ya
  tiene el perfil que esa ruta exige; si no, al inicio del primer perfil
  seleccionado (`/comprar` o `/viajar`). Si una activación falla, se conservan
  las anteriores y se avisa cuál falló.
- Con los dos perfiles activos redirige directamente.
- Se retiró «Omitir»: con un perfil activo, «Continuar» ya lleva al destino.

> **Recordatorio de seguridad:** estos guards son de **navegación**. La
> autorización real la aplica el backend en cada petición (rol por guard,
> propiedad del recurso por caso de uso). Un usuario que fuerce la URL de
> `/admin` no obtiene datos: la API responde 403.

## Shells

| Shell | Qué trae |
|-------|----------|
| `AppShell` | Cabecera de 64px, wordmark, switch de espacios (Comprar / Viajar), enlace a administración para roles de equipo, campana con contador de no leídas, menú de usuario |
| `AdminShell` | Barra lateral de 240px con 11 secciones filtradas por rol, wordmark de operación, logout |
| Marketing | `MarketingNav` + `MarketingFooter` en la landing |

`SupportButton` es un botón flotante de WhatsApp que solo se renderiza si
`NEXT_PUBLIC_SUPPORT_WHATSAPP` está definida.

## Rutas dinámicas

| Ruta | Parámetro |
|------|-----------|
| `/comprar/[orderId]` | Detalle del encargo del comprador |
| `/comprar/[orderId]/pago-sandbox` | Checkout simulado |
| `/viajar/[tripId]/encargos` | Descubrimiento y reclamo del viaje |
| `/admin/operacion/[orderId]` | Expediente administrativo |
| `/admin/kyc/[caseId]` | Expediente KYC |
| `/admin/usuarios/[id]` | Ficha de usuario |
| `/admin/viajeros/[travelerProfileId]` | Perfil de riesgo y límite del viajero |

## Server vs Client Components

La única página realmente de servidor es la **landing**. Todo lo demás es cliente,
porque depende del access token que vive en memoria del navegador.

**Landing y R-40 (resuelto 2026-12-10):** la landing consulta `/corridors` con
`API_URL`, una variable **solo de servidor** (la URL de la API vista desde el
proceso de Next, p. ej. el nombre del servicio en Docker). `NEXT_PUBLIC_API_URL`
queda como respaldo. Comprueba `res.ok`, registra el fallo con `console.error` en
el servidor y, sin datos, muestra "Rutas no disponibles en este momento." en lugar de romper.
El copy de la landing se alineó con el modelo vigente (R-27) y, el 2026-12-10, se
reescribió con títulos funcionales (sin eslóganes) y pasos cortos por perfil.

## Metadatos y SEO

`layout.tsx` define `title` con plantilla (`%s · <producto>`) y `description`.
**Ninguna página define sus propios metadatos**, así que todas heredan el título
por defecto. Para la landing y las páginas públicas conviene ponerlos.

No hay `sitemap.ts`, ni `robots.ts`, ni Open Graph, ni datos estructurados.

## Deuda y riesgos

| Id | Qué |
|----|-----|
| R-40 | Resuelto el 2026-12-10 (`API_URL`) |
| R-27 | Resuelto el 2026-12-10: copy de la landing alineado con el modelo vigente |

**Además:**

- Desde el 2026-12-10 hay `app/not-found.tsx` (404 global) y `app/error.tsx`
  (error boundary global, con `unstable_retry` y `reset` como respaldo); los
  grupos `(app)`, `(auth)` y `(admin)` no tienen los suyos, así que un error
  sustituye también al shell.
- No hay `loading.tsx`: cada página gestiona su propio skeleton.
- Sin metadatos por página.
- `next.config.ts` está prácticamente vacío: falta `images.remotePatterns` y
  cabeceras de seguridad.

## Pendientes

- [x] *2026-12-10* `error.tsx` y `not-found.tsx` globales en `app/`
- [ ] `error.tsx` y `not-found.tsx` por grupo de rutas (conservando el shell)
- [ ] Metadatos por página en las públicas; Open Graph
- [x] Ruta de verificación de identidad del viajero (`/verificacion`)
- [x] Rutas de administración de KYC, blocklist, usuarios, riesgo de viajero y equipo
- [x] *2026-12-10* `/admin/viajeros/*` gateada con `RIESGO_LEGAL`, el rol que exige el backend
- [ ] `images.remotePatterns` y cabeceras de seguridad en `next.config.ts`
- [ ] Confirmar que el login consume `?next=` al redirigir
- [x] *2026-12-10* URL interna de API para las llamadas de servidor (→ R-40)
