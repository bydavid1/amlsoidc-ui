# 04 — Riesgos del frontend

El **detalle completo** de cada hallazgo está en el registro consolidado del
workspace: [`docs/plataforma/02-riesgos.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/02-riesgos.md). Los ids
`R-nn` son estables y compartidos entre los dos proyectos.

Este documento es la **vista del frontend**.

---

## Riesgos con id que afectan a este repo

Estado desde el lado del frontend a **2026-12-10**. El cierre formal de cada id
(y la parte de backend) se registra en el registro consolidado.

| Id | Sev | Qué | Estado en la UI |
|----|-----|-----|-----------------|
| R-01 | **P0** | El secreto del webhook de pagos estaba en el bundle (`NEXT_PUBLIC_SANDBOX_SECRET`) | **Resuelto 2026-12-10.** Variable eliminada; la página sandbox usa `POST /orders/:orderId/payment/sandbox-confirm` autenticado por `lib/api/client` |
| R-02 | **P0** | El registro no enviaba el documento de identidad | **Resuelto 2026-12-10.** Opción A: documento en `/registro` (país desde `GET /countries`, tipo, número), errores mapeados por campo, pruebas del esquema |
| R-07 | P1 | Dos pestañas abiertas mataban la sesión | **Resuelto 2026-12-10.** Rotación serializada con Web Locks; token difundido por `BroadcastChannel` |
| R-27 | P1 | Copy que describía un modelo de asignación retirado | **Resuelto 2026-12-10.** Landing, onboarding, nuevo pedido, toasts de viaje y calificación alineados con el modelo vigente |
| R-28 | P1 | El `AGENTS.md` contradecía el flujo activo | Corregido (2026-08-27) |
| R-29 | P1 | El botón de confirmar compra del comprador podía aparecer y fallar | **Resuelto 2026-12-10.** Endpoint retirado en la API; eliminados `confirmPurchase`, `useConfirmPurchase`, `canConfirmPurchase` y el botón |
| R-30 | P1 | Se mostraba al comprador la dirección física del viajero | **Resuelto 2026-12-10.** La API dejó de enviarla; eliminada del esquema y del detalle |
| R-40 | P2 | La landing llamaba a la API con una URL de cliente desde el servidor | **Resuelto 2026-12-10.** `API_URL` (solo servidor), `res.ok` comprobado y fallo registrado |
| R-05 | P1 | El límite del viajero no se aplicaba | Backend aplicado; la UI mapea `TRAVELER_LIMIT_EXCEEDED` |
| R-15 | P2 | Filtro `status` de pedidos de administración sin validar | Backend valida; la UI envía solo valores de `OrderStatus` |
| R-16, R-17 | — | Artefactos KYC sin verificación de propiedad ni metadatos fiables | La UI envía `storageKey` de `POST /uploads` propio; mapea `KYC_ARTIFACT_NOT_FOUND` |
| R-18 | — | Decisión sobre un expediente KYC ya resuelto | La UI mapea `KYC_CASE_ALREADY_RESOLVED` y oculta el formulario |
| R-19 | — | Número de documento en la query string | La UI usa `POST /admin/users/search-by-document` y `POST /admin/identity/blocklist/search` |
| R-06 / R-45 | P1 | Listados sin paginación real | **Backend resuelto 2026-12-10** (todos los listados con `meta.nextCursor`). **Deuda de UI abierta:** `features/assignments/hooks.ts`, `features/notifications/api.ts` y `features/admin/api.ts` solo piden la primera página |
| R-21 | — | Rotación condicional del refresh: el segundo refresh con el mismo token recibe `401 REFRESH_TOKEN_REUSED` y quema la familia | La UI serializa la rotación (single-flight + Web Locks) y relee el token dentro del lock. Sin Web Locks (navegadores anteriores a 2022) queda solo el single-flight por pestaña |
| R-24 | — | `POST /auth/logout` con un refresh ajeno | Sin cambio en la UI: envía su propio refresh y la API responde 204 |
| R-47 | — | Límite de contraseña 72 heredado de bcrypt | La UI admite 8–128 en registro y login (`PASSWORD_MAX_LENGTH`) |
| R-38 | P1 | No había infraestructura de pruebas | **Mitigado 2026-12-10.** Vitest con 26 pruebas unitarias y CI; faltan e2e |
| R-43 | P3 | Referencias al repo hermano como `../amlscs` | Corregido (2026-08-27) |

---

## Riesgos estructurales sin id (deuda propia del frontend)

### FE-E1 · Red de seguridad parcial (actualizado 2026-12-10)

Vitest 3 con 26 pruebas unitarias (`order-status`, esquemas de registro y login,
`describeNotification`), scripts `test` y `typecheck`, y CI con lint + tipos +
pruebas. **Faltan** pruebas de componentes y e2e.

Lo que falta por valor: (1) e2e de registro y login, (2) e2e de crear encargo y
verlo en la lista, (3) e2e de reclamar un encargo, (4) unitarias del cliente HTTP
(refresh *single-flight* y lock entre pestañas).

### FE-E2 · El espejo de invariantes (mitigado 2026-12-10)

`components/status/order-status.ts` duplica reglas del backend:
`buyerActions.canCancel`, `canConfirmDelivery`, `canRate`, `canReportIssue`, y
las posiciones de `happyPathIndex`. `canConfirmPurchase` se eliminó (R-29).

`order-status.test.ts` fija los casos de `order.entity.ts`. Sigue siendo un
espejo manual: si el backend cambia una precondición, la prueba del cliente no
falla sola; hay que actualizar prueba y helper en el mismo cambio.

### FE-E3 · Endpoints de administración sin superficie (resuelto)

Existen `/verificacion` (envío del viajero), `/admin/kyc`, `/admin/kyc/[caseId]`,
`/admin/blocklist`, `/admin/usuarios/[id]`, `/admin/viajeros/[travelerProfileId]`
y `/admin/equipo`. La UI consume los 34 endpoints de administración. El 2026-12-10
se corrigió el gate de `/admin/viajeros/*`, que exigía `ADMIN` cuando el backend
exige `RIESGO_LEGAL`.

### FE-E4 · `KYC_REQUIRED` sin mensaje (resuelto 2026-12-10)

`403 KYC_REQUIRED` muestra "Verificación de identidad requerida para reclamar el
primer encargo." con la acción **Verificar identidad** → `/verificacion`.
Pendiente: avisar en el espacio de viajar **antes** de que el viajero intente
reclamar.

### FE-E5 · Sin accesibilidad revisada

Se hereda lo que traen Radix y shadcn (que es bastante), pero no hay auditoría:
sin comprobación de contraste sobre los tokens, sin revisión de navegación por
teclado en los diálogos y menús, sin `aria-live` en los toasts, sin `alt`
verificado en imágenes de productos (que vienen de URLs externas).

### FE-E6 · Sin observabilidad de cliente

No hay captura de errores (Sentry o equivalente), ni métricas de Core Web Vitals,
ni telemetría de embudo. `ApiError` transporta el `requestId` del backend, que es
exactamente lo que haría útil una herramienta de errores — y no se está
aprovechando.

Si un flujo principal falla para todos los usuarios (como pasó con el registro,
R-02), **nadie se entera** hasta que alguien se queje.

### FE-E7 · Copy y branding dispersos en el código

~40 textos visibles con el nombre-clave del producto, en metadatos, wordmarks,
footer, onboarding, toasts y etiquetas de administración. Sin capa de i18n ni
fichero de textos: cambiar el nombre del producto es un barrido manual.

### FE-E8 · Imágenes externas sin control

`recommended_products.imageUrl` apunta a la tienda original. Sin proxy, sin
caché, sin `next/image` con dominios permitidos: la vitrina depende de que la
tienda no bloquee el hotlinking, y cada imagen es una petición a un tercero desde
el navegador del usuario.

### FE-E9 · Polling constante

> **Mitigado 2026-12-10.** Verificado: TanStack Query 5 no ejecuta
> `refetchInterval` con la pestaña oculta (`refetchIntervalInBackground` es
> `false` por defecto y ningún hook lo activa). Queda la carga con la pestaña
> visible; si crece, la alternativa es eventos del servidor.

Cinco consultas a 30 s por usuario activo. Con volumen es carga permanente sobre
la API y batería del dispositivo.
