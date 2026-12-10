# Módulos del frontend

Una ficha por feature o capa. Plantilla común: responsabilidad · ficheros ·
endpoints que consume · estado y hooks · componentes · errores manejados ·
deuda y riesgos · pendientes.

## Capas transversales

| Módulo | Responsabilidad | Ficha |
|--------|-----------------|-------|
| App Router | Rutas, grupos, layouts, guards de navegación | [app-router.md](app-router.md) |
| `lib/api` + `lib/auth` | Cliente HTTP, envelope, errores, sesión, refresh | [lib-api-sesion.md](lib-api-sesion.md) |
| `components/ui` + tokens | Design system aplicado | [design-system.md](design-system.md) |
| `components/status` | Traducción de estados del dominio a UX | [components-status.md](components-status.md) |

## Features (espejo de los módulos del backend)

| Feature | Módulo del backend | Ficha |
|---------|--------------------|-------|
| `auth` | `auth` + `identity` | [auth.md](auth.md) |
| `profiles` | `orders` + `trips` (activación de perfil) | [profiles.md](profiles.md) |
| `orders` | `orders` | [orders.md](orders.md) |
| `trips` | `trips` | [trips.md](trips.md) |
| `assignments` | `matching` | [assignments.md](assignments.md) |
| `payments` | `payments` | [payments.md](payments.md) |
| `catalog` | `catalog` | [catalog.md](catalog.md) |
| `geography` | `geography` | [geography.md](geography.md) |
| `notifications` | `notifications` | [notifications.md](notifications.md) |
| `incidents` + `ratings` | `incidents` + `reputation` | [incidents-ratings.md](incidents-ratings.md) |
| `kyc` + `uploads` | `kyc` + `uploads` | [kyc.md](kyc.md) |
| `admin` | `admin` (+ los módulos que compone) | [admin.md](admin.md) |

Todos los módulos del backend con API tienen feature en el frontend
(actualizado 2026-12-10).

---

## Mapa de dependencias

```
                         app/  (rutas)
                           │
        ┌──────────────────┼──────────────────┐
        v                  v                  v
  components/layout   features/<modulo>   components/status
   (shell, guards)     (api + hooks +      (traducción de
        │               componentes)         estados a UX)
        │                  │
        └──────────┬───────┘
                   v
              lib/api/client  ──>  lib/auth/token-store
                   │
                   v
            components/ui  (shadcn) + tokens de globals.css
```

### Reglas de dependencia

1. **Ningún componente llama a la API directamente.** Toda llamada va en
   `features/<modulo>/api.ts` y se consume por un hook.
2. **Ningún `fetch` ni `axios` fuera de `lib/api/client`.** La única excepción es
   la consulta de corredores de la landing, que es un Server Component con ISR y
   usa `API_URL` (R-40). La página de checkout sandbox ya no es excepción (R-01,
   2026-12-10).
3. `components/ui/` no conoce el dominio. Si un componente sabe qué es un
   "encargo", va en `features/` o en `components/status/`.
4. `components/status/` es el **único** sitio donde un estado del backend se
   traduce a texto, color o posición del stepper.
5. Una feature puede importar de otra por su API pública (`features/x/api.ts`),
   nunca sus componentes internos. Ejemplos legítimos que ya existen:
   `orders` usa `catalog` y `geography`; `notifications` usa
   `components/status` para etiquetar estados; `auth` y `kyc` usan
   `geography/components/country-select` y `kyc/document-types`.

---

## Cobertura del backend, de un vistazo

| Módulo del backend | Feature | Cobertura |
|--------------------|---------|-----------|
| `identity`, `auth` | `auth` | ✅ registro con documento de identidad (R-02 resuelto) |
| `geography` | `geography` | ✅ |
| `orders` | `orders` | ✅ |
| `trips` | `trips` | ✅ |
| `matching` | `assignments` | ✅ |
| `payments` | `payments` | ✅ confirmación sandbox autenticada (R-01 resuelto) |
| `catalog` | `catalog` | ✅ lectura; alta y baja vía `admin` |
| `notifications` | `notifications` | ⚠️ solo primera página; la API pagina (R-06) |
| `reputation` | `ratings` | ✅ |
| `incidents` | `incidents` | ✅ versión mínima |
| `kyc`, `uploads` | `kyc`, `uploads` | ✅ envío, reenvío y estado del expediente |
| `admin` | `admin` | ✅ 34 endpoints; ⚠️ solo primera página; la API pagina (R-06) |
| `audit` | — | (no expone API) |

## Pruebas

Vitest (`npm test`), entorno `node`, ficheros `src/**/*.test.ts`:

| Fichero | Qué cubre |
|---------|-----------|
| `components/status/order-status.test.ts` | `happyPathIndex`, `buyerActions`, `statusLabel` |
| `features/auth/schemas.test.ts` | `registerFormSchema`, `loginFormSchema` (límite R-47), `toRegisterInput` |
| `features/notifications/describe.test.ts` | `describeNotification` |

No hay pruebas de componentes ni e2e.
