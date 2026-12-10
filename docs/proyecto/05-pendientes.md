# 05 — Pendientes del frontend

Backlog de este repo. El consolidado de los dos proyectos, con el orden de
prioridad global, está en
[`docs/plataforma/03-pendientes.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/03-pendientes.md).

Convención: `[ ]` abierto · `[~]` en curso · `[x]` cerrado con fecha.

---

## 1 · Desbloquear

- [x] *2026-12-10* **Arreglar el registro** (→ R-02). Opción A: documento en
      `/registro` — país de emisión (catálogo `GET /countries`), tipo
      (`DUI`/`PASSPORT`/`DRIVER_LICENSE`/`NATIONAL_ID`) y número; mapeo de
      `DOCUMENT_INVALID`, `DOCUMENT_ALREADY_REGISTERED` y `BLOCKED_DOCUMENT`.
- [x] *2026-12-10* **Eliminar `NEXT_PUBLIC_SANDBOX_SECRET`** y la llamada al
      webhook desde el navegador (→ R-01). La confirmación sandbox es
      `POST /orders/:orderId/payment/sandbox-confirm`, autenticada.
- [x] *2026-12-10* Mapear `KYC_REQUIRED` con acceso a `/verificacion` (→ FE-E4).
- [x] Alinear `NEXT_PUBLIC_API_URL` del ejemplo con el `PORT` real del backend
      (→ R-09): ambos usan `3006`.

## 2 · Pantallas que faltan

### Viajero

- [x] **Verificación de identidad (KYC)** en `/verificacion`: documento y selfie,
      estado del expediente. *2026-12-10*: reenvío tras `RETRY_REQUESTED` con el
      motivo visible, `storageKey` de `POST /uploads` propio (→ R-17).
- [ ] Estado del expediente KYC visible en `/cuenta`.
- [ ] Aviso claro en el espacio de viajar cuando falta KYC, antes de que intente
      reclamar.

### Administración

- [x] **Cola de revisión KYC** (`/admin/kyc`, `/admin/kyc/[caseId]`) con visor de
      artefactos y decisión con motivo. *2026-12-10*: `KYC_CASE_ALREADY_RESOLVED`
      mapeado (→ R-18).
- [x] **Blocklist de documentos** (`/admin/blocklist`). *2026-12-10*: búsqueda por
      cuerpo (→ R-19).
- [x] **Perfil de riesgo del viajero** (`/admin/viajeros/[travelerProfileId]`).
      *2026-12-10*: gate corregido a `RIESGO_LEGAL`.
- [x] **Ajuste de límite del viajero** con motivo obligatorio. El backend aplica
      el límite (→ R-05) y la UI mapea `TRAVELER_LIMIT_EXCEEDED`.
- [x] Búsqueda de usuarios por documento por cuerpo (→ R-19), ficha de usuario y
      roles de equipo (`/admin/equipo`).
- [ ] Dashboard de KPI *(el backend no lo tiene todavía)*.
- [ ] Consulta de auditoría *(el backend no lo tiene todavía)*.
- [ ] Gestión de corredores *(el backend no lo tiene todavía)*.
- [ ] Curaduría: edición, reactivación y listado de inactivos *(el backend no lo
      tiene todavía)*.
- [x] Motivo obligatorio al suspender (reactivar: opcional).

## 3 · Contrato y errores

- [x] *2026-12-10* Mapear los códigos que caían en el mensaje genérico:
      `KYC_REQUIRED`, `PROFILE_INCOMPLETE`, `BUYER_PROFILE_REQUIRED`,
      `CORRIDOR_NOT_ENABLED`, `BLOCKED_DOCUMENT`, `DOCUMENT_ALREADY_REGISTERED`,
      `TRAVELER_PROFILE_REQUIRED`, `ORDER_NOT_COMPATIBLE`,
      `DISPUTE_ALREADY_OPEN`, `ALREADY_RATED`, además de
      `TRAVELER_LIMIT_EXCEEDED`, `KYC_ARTIFACT_NOT_FOUND` y
      `KYC_CASE_ALREADY_RESOLVED`.
- [x] *2026-12-10* Mostrar el `requestId` en las pantallas de error irrecuperable:
      `ErrorState` acepta `error` y muestra «Referencia: …» si es un `ApiError`.
      Los 28 `ErrorState` de carga pasan `error={query.error}` (el de «Viaje no
      publicado» no: es un estado de negocio).
- [x] *2026-12-10* Paginación en la UI de los listados que la API ya pagina con
      `meta.nextCursor` (→ R-06/R-45): encargos del viajero, notificaciones y
      todas las colas de administración. Queda el descubrimiento de encargos,
      con tope fijo de 50 en la API (propuesta P-09 en 08).
- [ ] Decidir y ejecutar la generación de tipos desde el OpenAPI de la API
      (→ FE-14 en [03-decisiones.md](03-decisiones.md)).

## 4 · Sesión y seguridad

- [x] *2026-12-10* Serializar el refresh **entre pestañas** con `navigator.locks`
      y propagar el token nuevo con `BroadcastChannel` (→ R-07).
- [ ] Revisar si el refresh debe pasar a cookie `HttpOnly` (implica CSRF y cambio
      del modelo de sesión; decisión conjunta con el backend).
- [~] Auditar que ninguna variable `NEXT_PUBLIC_*` contenga algo sensible.
      *2026-12-10*: revisado `.env.local.example` (solo URL de API, WhatsApp de
      soporte y dirección del hub); falta dejarlo en la lista previa a despliegue.

## 5 · Producto y contenido

- [x] *2026-12-10* **Reescribir el copy de la landing** según el modelo vigente
      (→ R-27); también onboarding, nuevo pedido, toasts de viaje y calificación.
- [x] *2026-12-10* La dirección de recepción no se muestra al comprador (→ R-30);
      solo la ve Operaciones.
- [ ] Resolver el nombre del producto y barrer los ~40 textos visibles
      (→ FE-E7).
- [ ] Decidir si se internacionaliza; si sí, extraer el copy a ficheros de
      mensajes antes de que crezca más.

## 6 · Calidad

- [x] *2026-12-10* **Infraestructura de pruebas unitarias**: Vitest 3
      (`vitest.config.mts`, entorno `node`) (→ R-38, FE-E1). Pendiente: Testing
      Library para componentes y Playwright para e2e.
- [ ] e2e: registro y login.
- [ ] e2e: crear encargo y verlo en la lista.
- [ ] e2e: publicar viaje, ver encargos disponibles, reclamar.
- [x] *2026-12-10* unit: `order-status.ts` (`happyPathIndex` y `buyerActions`)
      (→ FE-E2).
- [x] *2026-12-10* unit: esquema de registro (`registerFormSchema`,
      `toRegisterInput`).
- [x] *2026-12-10* unit: `describeNotification`.
- [ ] unit: cliente HTTP — refresh *single-flight*, reintento único, mapeo de
      `ApiError`.
- [ ] Pruebas de los componentes con lógica condicional por rol o por flujo.
- [x] *2026-12-10* Scripts `typecheck`, `test` y `test:watch` en `package.json`.
- [x] *2026-12-10* Pipeline de CI (`.github/workflows/ci.yml`): `lint` +
      `tsc --noEmit` + pruebas. Sin `build` (necesita salida a internet por las
      fuentes remotas).
- [x] *2026-12-10* Regla de lint que prohíba hex inline (→ FE-02): `no-restricted-syntax` en
      `eslint.config.mjs` (valores arbitrarios, atributos SVG, estilos en línea).

## 7 · Accesibilidad y rendimiento

- [ ] Auditoría de contraste de los tokens del design system (→ FE-E5).
- [ ] Navegación por teclado en diálogos, menús y selects.
- [x] *2026-12-10* `aria-live` en los toasts: verificado, sonner monta su región con
      `aria-live="polite"`.
- [ ] Revisar `alt` en imágenes de productos.
- [ ] Proxy o `next/image` con dominios permitidos para las imágenes externas
      (→ FE-E8).
- [x] *2026-12-10* Pausar el polling cuando la pestaña está en segundo plano (→ FE-E9):
      verificado, es el comportamiento por defecto de TanStack Query 5.
- [ ] Presupuesto de bundle y revisión de lo que se carga en la primera pantalla.

## 8 · Observabilidad

- [ ] Captura de errores de cliente, enviando el `requestId` de `ApiError`
      (→ FE-E6).
- [ ] Métricas de Core Web Vitals.
- [ ] Telemetría de embudo: registro → perfil → primer encargo / primer viaje.
      Sin esto no hay forma de saber que un flujo está caído.

## 9 · Higiene

- [ ] Revisar `next.config.ts`: hoy es prácticamente vacío; falta configuración de
      imágenes y cabeceras de seguridad.
- [ ] Decidir si `LocalProductResolver` (resolución de producto por URL con
      heurística de dominio) se mantiene en cliente o pasa al backend, donde
      podría enriquecerse de verdad.

---

## Cerrados

- [x] *2026-12-10* Contraseña 8–128 en registro y login (→ R-47).
- [x] *2026-12-10* Correcciones de la revisión de plataforma en la UI: R-01,
      R-02, R-07, R-27, R-29, R-30, R-40; adaptación a R-05, R-15, R-16, R-17,
      R-18, R-19, R-35 y a la notificación `ASSIGNMENT_CANCELLED`.
- [x] *2026-12-10* Gate de `/admin/viajeros/*` alineado con `RIESGO_LEGAL`.
- [x] *2026-12-10* Estados de error en `/notificaciones` y `/verificacion`.
- [x] *2026-12-10* Documentación de módulos: ficha nueva [kyc.md](../modulos/kyc.md)
      y fichas actualizadas.

- [x] *2026-08-27* Documentación reestructurada: índice, proyecto y ficha por
      módulo.
- [x] *2026-08-27* `AGENTS.md` reescrito para describir el modelo y la estructura
      reales (→ R-28).
- [x] *2026-08-27* Banners de vigencia en `PLAN.md` y `DESIGN-coinbase.md`.
- [x] *2026-08-27* Corregidas las referencias a `../amlscs` en `docs/PLAN.md` y
      `README.md` (→ R-43).
- [x] *2026-08-27* Alta de `.claude/` con agentes y skills de frontend (no
      existían).
