# 01 — Estado actual: qué pantallas existen y qué falta

**Este es el documento de verdad operativa del frontend.** Cuando `PLAN.md` diga
otra cosa, manda esto (y el código).

Fecha de la foto: **2026-12-11**. Leyenda:

| Marca | Significado |
|-------|-------------|
| ✅ | Implementada y funcional |
| ⚠️ | Implementada con una brecha conocida |
| 🚧 | Parcial |
| ❌ | No existe |

---

## Cambios del 2026-12-10

| Id | Cambio |
|----|--------|
| R-02 | `/registro` pide el documento de identidad (país de emisión desde `GET /countries`, tipo y número) y mapea sus errores |
| R-01 | El checkout sandbox usa `POST /orders/:orderId/payment/sandbox-confirm` autenticado; `NEXT_PUBLIC_SANDBOX_SECRET` eliminada |
| R-29 | Retirada la confirmación de compra del comprador (`confirm-purchase`, `canConfirmPurchase`, botón) |
| R-30 | El detalle del pedido ya no muestra la dirección de recepción del viajero |
| R-19 | Búsqueda por documento en usuarios y blocklist por `POST …/search` con cuerpo |
| R-05 | `TRAVELER_LIMIT_EXCEEDED` mapeado en el reclamo |
| R-16, R-17 | KYC: artefactos con `storageKey` propio, metadatos opcionales, 1–6 artefactos, `KYC_ARTIFACT_NOT_FOUND` mapeado |
| R-18 | `KYC_CASE_ALREADY_RESOLVED` mapeado en la decisión de administración |
| R-35 | Notificación de pedido expirado y filtro `EXPIRED` en las listas |
| R-15 | El filtro de estado de `/admin/dinero` solo envía valores de `OrderStatus` |
| R-07 | Refresh serializado entre pestañas (Web Locks + BroadcastChannel) |
| R-40 | La landing usa `API_URL` (URL de servidor) y registra el fallo |
| R-27 | Copy de la landing, onboarding y toasts alineado con el modelo vigente |
| FE-E4 | `KYC_REQUIRED` mapeado con acceso directo a `/verificacion` |
| — | KYC: reenvío sobre el expediente en `RETRY_REQUESTED` con el motivo visible |
| — | Notificación `ASSIGNMENT_CANCELLED` para el viajero |
| — | `/admin/viajeros/*` gateada con `RIESGO_LEGAL` (antes `ADMIN` por omisión) |
| — | Estado de error en `/notificaciones` y `/verificacion` |
| R-38 | Vitest con pruebas unitarias, scripts `test` y `typecheck`, y CI |
| R-47 | Contraseña de 8 a 128 caracteres en registro y login (antes 72) |
| R-21 | Documentado: rotación condicional del refresh; la UI nunca reenvía un token consumido (relee dentro del lock) |
| R-06/R-45 | El backend pagina todos los listados y la UI carga más páginas en todos (ver la sección de experiencia de producto) |
| R-50 | El parámetro `next` de `/login` y `/onboarding` solo acepta rutas internas (`lib/safe-redirect.ts`) |
| — | Fechas de día (`arrivalDate`, `neededBy`) formateadas en UTC con `formatDay` (`lib/dates.ts`): antes mostraban el día anterior en zonas UTC−n |

### Rediseño de la interfaz (2026-12-10, rama `feat/rediseno-ui`)

Solo presentación y textos: rutas, hooks, esquemas y llamadas a la API sin cambios.
Medidas y reglas en [`06-design-system.md`](06-design-system.md) §6–§7.

| Área | Cambio |
|------|--------|
| Primitivos | Inputs, selects y textareas a 48px con radio de 12px; botones a 44px. Corregidos los selects delgados (la altura por `data-[size]` ganaba en especificidad). Nuevos: `table`, `tabs`, `alert`, `sheet`, `password-input` |
| Composición | `PageContainer`, `PageHeader`, `FormSection`/`FormActions`, `ListCard`/`ListRow`, `StatCard`, `DetailList`, `EmptyState`, `ErrorState`, `ListSkeleton`, `IconTile` |
| Ilustraciones | 10 ilustraciones SVG con clases de tokens (`components/illustrations/spot.tsx`) para estados vacíos y activación de perfiles |
| Navegación | Iconos en la cabecera; barra inferior fija en móvil (Comprar, Viajar, Notificaciones, Cuenta); `/cuenta` incluye «Cerrar sesión» |
| Autenticación | Panel lateral con imagen, secciones con icono, mostrar/ocultar contraseña |
| Comprador | Lista en una tarjeta con icono por tamaño; nuevo pedido en 3 pasos; detalle a dos columnas; confirmación al cancelar |
| Viajero | Pestañas con icono, viajes con ruta y fecha, pasos del encargo, KYC por pasos |
| Operación | Barra lateral agrupada desde `xl` y menú lateral (`Sheet`) por debajo; tablas desde `lg` y lista con acción en móvil; secciones renombradas (Pedidos, Finanzas, Pagos y reembolsos, Disputas, Verificación KYC, Documentos bloqueados, Usuarios, Configuración, Productos recomendados, Equipo) |
| Textos | Microcopy funcional: «Listo para entrega» (antes «En poder de Bringo»), «Guía registrada» (antes «Tracking registrado»), «Pago al viajero» (antes «payout»), rol «Administrador» |
| Páginas de sistema | `not-found.tsx` y `error.tsx` propios |
| Consultas | Registrar compra, guía y despacho en `/admin` invalidan `["admin","orders"]` (lista, filtros y detalle) y el resumen |

### Experiencia de producto (2026-12-10)

Funciones nuevas por usuario. Decisiones y porqué en
[`08-decisiones-de-producto.md`](08-decisiones-de-producto.md).

| Usuario | Cambio |
|---------|--------|
| Comprador | Tamaño obligatorio con el total estimado de cada opción (PD-01); «Siguiente paso» en el detalle (PD-04); «Repetir pedido» (PD-03); estados de reembolso (PD-05) |
| Viajero | Resumen de pagos con «Pendiente de pago» y «Pagado», y estado del pago por encargo (PD-07, PD-19); aviso de verificación antes del primer reclamo (PD-06); orden de los disponibles (PD-08); paginación de «Mis encargos» y de notificaciones |
| Cuenta | Onboarding con uno o los dos perfiles (PD-09); errores de validación del perfil por campo (PD-20); verificación de identidad en `/cuenta` |
| Operación | Todas las colas paginadas (PD-10); confirmación en acciones de dinero (PD-11); bloque «Pendientes» (PD-12); exportación CSV (PD-13); copiar identificadores (PD-14); compra solo con el pago del comprador (PD-18) |
| Todos | Las pantallas de error de carga muestran la referencia de la petición (PD-21) |

---

## Mapa de rutas

### Marketing (`/`)

| Ruta | Estado | Nota |
|------|--------|------|
| `/` | ✅ | Landing (hero, cómo funciona, corredores reales, CTA). Copy alineado con el modelo vigente (R-27). Corredores consultados desde el servidor con `API_URL` (R-40) |

### Autenticación (`(auth)`)

| Ruta | Estado | Nota |
|------|--------|------|
| `/login` | ✅ | Con manejo de `INVALID_CREDENTIALS`, `USER_SUSPENDED`, `RATE_LIMITED` |
| `/registro` | ✅ | Correo, contraseña (8–128, R-47) y documento de identidad. Mapea `EMAIL_ALREADY_REGISTERED`, `DOCUMENT_ALREADY_REGISTERED`, `BLOCKED_DOCUMENT`, `DOCUMENT_INVALID` y `VALIDATION_ERROR` por campo (R-02) |

### App (`(app)`) — requiere sesión

| Ruta | Estado | Nota |
|------|--------|------|
| `/onboarding` | ✅ | Dos pasos: completar perfil (nombre + teléfono) y seleccionar uno o los dos perfiles; los activos aparecen marcados. Vuelve a `next` |
| `/comprar` | ✅ | Lista de pedidos con filtro por estado (incluye `EXPIRED`) y paginación infinita real |
| `/comprar/nuevo` | ✅ | Formulario en 3 pasos con resolución de producto por URL y tamaño obligatorio: tres tarjetas con el total estimado de cada tamaño. Con `?product=<id>` (producto recomendado) los datos del producto salen del catálogo y no son editables; solo se eligen la entrega y la fecha límite (2026-12-11). Precarga los datos de «Repetir pedido» con aviso de verificar el precio |
| `/comprar/[orderId]` | ✅ | Detalle con «Siguiente paso» (acción y texto por estado y flujo), resumen en tres líneas, stepper, timeline, viajero (sin contacto ni dirección), estado del pago o del reembolso y «Repetir pedido» en pedidos terminados |
| `/comprar/[orderId]/pago-sandbox` | ✅ | Checkout simulado sobre `sandbox-confirm` autenticado (R-01) |
| `/viajar` | ✅ | Lista de viajes con paginación infinita real y aviso de verificación de identidad antes del primer reclamo |
| `/viajar/nuevo` | ✅ | Publicar viaje (corredor + ciudad + fecha). La fecha replica la regla de `Trip.create` (→ R-51) |
| `/viajar/[tripId]/encargos` | ✅ | Descubrimiento y reclamo de encargos del viaje, con orden (recientes, mayor pago, fecha límite) y aviso de verificación. La API devuelve como máximo 50 |
| `/viajar/encargos` | ✅ | «Mis encargos»: resumen de pagos (en curso / pendiente de pago / pagado, con `payoutStatus`), estado del pago en cada fila, pestañas En curso, Completados y Cancelados, y «Cargar más» (`meta.nextCursor`) |
| `/verificacion` | ✅ | KYC del viajero: estado del expediente, envío, reenvío tras `RETRY_REQUESTED` y nueva verificación tras `REJECTED`. Exige el perfil de viajero (`RequireRole`) |
| `/cuenta` | ✅ | Perfil editable con errores de validación por campo, verificación de identidad para viajeros y cierre de sesión (accesible en móvil) |
| `/notificaciones` | ✅ | Bandeja con los cuatro estados y «Cargar más». La campana cuenta las no leídas de lo cargado (no hay endpoint de conteo) |

### Consola de operación (`(admin)`) — requiere un rol de equipo

Cada sección exige su rol (`ADMIN` accede a todo). Detalle en
[`docs/modulos/admin.md`](../modulos/admin.md).

| Ruta | Rol | Estado | Nota |
|------|-----|--------|------|
| `/admin` | Cualquiera de equipo | ✅ | Bloque «Pendientes» por rol (pagos, reembolsos, disputas, KYC, pedidos con acción) y métricas de pedidos y de moderación. Los conteos de colas muestran «50+» si hay más |
| `/admin/operacion` | `OPS_AGENT` | ✅ | Cola de pedidos con acciones operativas y confirmación, «Cargar más», filtros sobre lo cargado y `?accion=pendiente`. Sin pago del comprador muestra «Pago del comprador pendiente». Sin búsqueda (la API no la ofrece) |
| `/admin/operacion/[orderId]` | `OPS_AGENT` | ✅ | Expediente con timeline, acciones con confirmación y botones de copiar |
| `/admin/dinero` | `ADMIN` | ✅ | Pedidos con desglose completo, filtro por estado, «Cargar más» y exportación CSV |
| `/admin/payouts` | `ADMIN` | ✅ | Pagos al viajero (pendientes e historial) y reembolsos, con confirmación al marcar ejecutados, «Cargar más» y exportación CSV |
| `/admin/disputas` | `SOPORTE_DISPUTAS` | ⚠️ | Abiertas y resueltas, con «Cargar más», y resolución. Sin evidencia ni resultado estructurado (limitación del backend) |
| `/admin/kyc` | `RIESGO_LEGAL` | ✅ | Cola de expedientes (FIFO por envío) con «Cargar más» |
| `/admin/kyc/[caseId]` | `RIESGO_LEGAL` | ✅ | Expediente, visor de artefactos y decisión con motivo |
| `/admin/blocklist` | `RIESGO_LEGAL` | ✅ | Búsqueda por documento (cuerpo), bloqueo con motivo, desbloqueo |
| `/admin/usuarios` | `RIESGO_LEGAL` | ✅ | Búsqueda por texto o por documento (cuerpo) |
| `/admin/usuarios/[id]` | `RIESGO_LEGAL` | ✅ | Ficha: suspender con motivo obligatorio, reactivar, historial |
| `/admin/viajeros/[travelerProfileId]` | `RIESGO_LEGAL` | ✅ | Perfil de riesgo y ajuste de límite con motivo. Sin entrada en la barra lateral |
| `/admin/configuracion` | `ADMIN` | ✅ | Cambio del flujo de cumplimiento activo |
| `/admin/curaduria` | `ADMIN` | 🚧 | Alta y retiro de productos, con confirmación al retirar. **Sin edición, sin reactivación, sin ver inactivos** |
| `/admin/equipo` | `ADMIN` | ✅ | Roles de equipo |
| **Dashboard de KPI** | — | ❌ | El backend tampoco lo tiene |
| **Consulta de auditoría** | — | ❌ | El backend tampoco lo tiene |
| **Corredores** | — | ❌ | El backend tampoco lo tiene |

---

## Guards de navegación

| Guard | Qué hace | Dónde |
|-------|----------|-------|
| `RequireAuth` | Skeleton mientras rehidrata; a `/login?next=...` si es anónimo | `(app)/layout.tsx`, `(admin)/admin/layout.tsx` |
| `RequireRole` | Si falta `BUYER`/`TRAVELER`, ofrece **activar el perfil en el momento** | Espacios de comprar y viajar |
| Rol de equipo por sección | "Acceso restringido" si el rol no alcanza; muestra las secciones disponibles | `(admin)/admin/layout.tsx` |

**Recordatorio de seguridad:** estos guards son de **navegación**, no de
autorización. La autoridad es el backend, que valida rol y propiedad del recurso
en cada petición.

---

## Cobertura del contrato de la API

Endpoints consumidos por el código (inventario por `grep` de las llamadas a
`lib/api/client`, 2026-12-10):

| Grupo | Consumidos | Nota |
|-------|-----------|------|
| Público (catálogos, pricing) | 5 | `/corridors`, `/countries`, `/countries/:id/cities`, `/pricing/quote`, `/recommended-products`. `/health*` no se consume |
| Auth | 5 | `register`, `login`, `refresh`, `me`, `logout` |
| Usuario y perfiles | 3 | `PATCH /users/me`, activación de comprador y viajero |
| Pedidos (comprador) | 7 | Incluye `ratings` y `report-issue`; sin `confirm-purchase` (retirado, R-29) |
| Pagos (comprador) | 3 | `payment`, `checkout`, `sandbox-confirm` |
| Viajes y reclamos (viajero) | 8 | |
| Asignaciones (viajero) | 6 | |
| KYC y subida de archivos (viajero) | 3 | `GET /kyc/traveler/cases/me`, `POST /kyc/traveler/cases`, `POST /uploads` |
| Notificaciones | 2 | |
| Administración | 34 | Todos los que expone la API; ver [admin.md](../modulos/admin.md) |

---

## Manejo de errores por código

Códigos con tratamiento explícito:

| `code` | Dónde se maneja |
|--------|-----------------|
| `UNAUTHENTICATED` | Cliente HTTP: refresh *single-flight* serializado entre pestañas + reintento |
| `INVALID_CREDENTIALS`, `USER_SUSPENDED`, `RATE_LIMITED` | Formulario de login |
| `EMAIL_ALREADY_REGISTERED`, `DOCUMENT_ALREADY_REGISTERED`, `BLOCKED_DOCUMENT`, `DOCUMENT_INVALID`, `VALIDATION_ERROR` | Formulario de registro |
| `PROFILE_INCOMPLETE`, `BUYER_PROFILE_REQUIRED`, `CORRIDOR_NOT_ENABLED`, `CITY_NOT_IN_DESTINATION_COUNTRY` | Crear pedido |
| `PROFILE_INCOMPLETE`, `TRAVELER_PROFILE_REQUIRED`, `CORRIDOR_NOT_ENABLED`, `TRIP_ARRIVAL_IN_PAST` | Crear viaje |
| `KYC_REQUIRED`, `TRAVELER_LIMIT_EXCEEDED`, `BLOCKED_DOCUMENT`, `TRAVELER_PROFILE_REQUIRED`, `TRIP_NOT_OPEN`, `ORDER_ALREADY_TAKEN`, `ORDER_NOT_COMPATIBLE` | Reclamo de encargo |
| `PAYMENT_REQUIRED`, `RECEIVING_ADDRESS_MISSING` | Acciones del viajero sobre el encargo |
| `PAYMENT_REQUIRED` | Registrar compra en `/admin` (R-52) |
| `ORDER_NOT_PAYABLE` | Pago del pedido: avisa e invalida |
| `VALIDATION_ERROR` | Perfil (`/cuenta`, onboarding): por campo |
| `ALREADY_PAID`, `PAYMENT_NOT_STARTED` | Checkout y confirmación sandbox |
| `ACTIVE_KYC_CASE_EXISTS`, `KYC_ARTIFACT_NOT_FOUND`, `KYC_ARTIFACTS_REQUIRED` | Envío de KYC |
| `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE`, `FILE_REQUIRED` | Subida de archivos |
| `KYC_CASE_ALREADY_RESOLVED`, `REASON_REQUIRED` | Decisión KYC (administración) |
| `DISPUTE_ALREADY_OPEN` | Reporte de problema |
| `ALREADY_RATED`, `ORDER_NOT_RATEABLE` | Calificación |
| Cualquier `409` | Por feature: avisa y **refresca** |

---

## Pruebas

Vitest 3 (`npm test`), entorno `node`, `src/**/*.test.ts`. **178 pruebas
unitarias** en 24 ficheros (2026-12-11):

| Área | Ficheros (pruebas) |
|------|--------------------|
| Estados y formato | `components/status/order-status` (10), `orders/components/order-format` (6), `lib/dates` (1), `lib/safe-redirect` (3) |
| Comprador | `orders/next-step` (18), `orders/order-prefill` (11) |
| Viajero | `assignments/earnings` (12), `assignments/sort-available` (5), `assignments/components/traveler-steps` (4), `kyc/claim-notice` (6), `trips/arrival-date` (12), `uploads/limits` (10) |
| Cuenta | `auth/schemas` (8), `auth/roles` (3), `profiles/onboarding` (10), `profiles/kyc-status` (3), `notifications/describe` (8) |
| Operación | `admin/pagination` (11), `admin/csv` (10), `admin/access` (6), `admin/dashboard-cards` (6), `admin/operator-action` (5), `admin/exports` (3), `admin/components/admin-format` (7) |

No hay pruebas de componentes ni e2e. CI (`.github/workflows/ci.yml`) ejecuta
`npm run lint`, `npx tsc --noEmit` y `npm test` en cada push a `main` y en cada
pull request.

---

## Nomenclatura del producto en la UI

El nombre-clave heredado aparece en **~40 lugares de texto visible**: título y
plantilla de metadatos, wordmark de la cabecera y del panel de operación,
footer, copy de onboarding, mensajes de toast, etiquetas de flujo en la
configuración de administración y comentarios de `globals.css`.

Cuando se decida el nombre definitivo del producto, hay que barrer esos textos.
Registrado como pendiente; no es un bug.
