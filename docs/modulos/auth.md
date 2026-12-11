# Feature: `auth`

Registro, login, sesión y perfil del usuario. Espejo de los módulos `auth` +
`identity` del backend.

Ficheros: `src/features/auth/**`, `src/app/(auth)/**`.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `register`, `login`, `me`, `logout` — con parseo Zod |
| `schemas.ts` | `authUserSchema`, `authPayloadSchema`, `registerFormSchema` (incluye documento de identidad), `RegisterInput`, `toRegisterInput()`, `loginFormSchema` |
| `auth-provider.tsx` | Contexto de sesión: `status`, `user`, `login`, `register`, `logout`, `refreshUser`, `hasRole` |
| `components/login-form.tsx` | Formulario de login |
| `components/register-form.tsx` | Formulario de registro: correo, contraseña y documento de identidad (país de emisión, tipo, número) |
| `schemas.test.ts` | Pruebas unitarias de `registerFormSchema` y `toRegisterInput` |
| `roles.ts` (+ `.test.ts`) | `TEAM_ROLES`, `teamRoleLabel` y `roleLabel` (cliente y equipo). Antes en `features/admin/roles.ts`; se movió el 2026-12-11 porque también lo usan `/cuenta` y la cabecera |
| `components/profile-form.tsx` | Nombre + teléfono en un `FormSection` de dos columnas; prop `submitLabel` (en `/onboarding`: «Guardar y continuar»). Guarda con `profilesApi.updateMe` (respuesta parseada con `authUserSchema`) y mapea `VALIDATION_ERROR` a los campos con `mapProfileValidationErrors` (`features/profiles/validation.ts`) |

## Endpoints que consume

| Método | Ruta |
|--------|------|
| POST | `/auth/register` — cuerpo `{ email, password, identityDocument: { countryIso2, type, number } }` |
| POST | `/auth/login` |
| GET | `/auth/me` |
| POST | `/auth/logout` |
| PATCH | `/users/me` (desde `profile-form`, vía `profilesApi.updateMe`) |

`/cuenta` (2026-12-10): `PageHeader`, aviso de perfil incompleto, `ProfileForm` y
«Información de la cuenta» en `DetailList` (correo, perfiles con enlace a
`/onboarding` si falta alguno, estado). Incluye **Cerrar sesión**, que en móvil no
existía en ninguna otra parte (el menú de usuario del `AppShell` solo se ve desde `md`).

Desde la fase 2 (2026-12-10), con el rol `TRAVELER` la ficha añade la fila
**«Verificación de identidad»**: estado del expediente con `useMyKycCase`
(`GET /kyc/traveler/cases/me`, solo se monta con ese rol porque el endpoint lo
exige) y el enlace «Verificar identidad» mientras no esté aprobada. Etiquetas
propias en `features/profiles/kyc-status.ts` («Sin verificar», «Pendiente de
revisión», «En revisión», «Aprobada», «Rechazada», «Corrección solicitada»); no
reutiliza las de `/admin`. Carga con skeleton y error con «Reintentar».

El refresh (`POST /auth/refresh`) lo gestiona el cliente HTTP, no esta feature.
El selector de país del registro consume `GET /countries` a través de
`features/geography` (`CountrySelect`).

## `AuthProvider`: el ciclo de vida de la sesión

```
Montar
  → bootstrapSession()          rota el refresh persistido
     ├─ sin sesión  → status: "anonymous"
     └─ con sesión  → authApi.me() → status: "authenticated"
                       └─ si falla → clear() + "anonymous"

onSessionExpired  → user = null, status: "anonymous"
                    (RequireAuth reacciona y redirige a /login)
```

Tres estados: `loading` | `authenticated` | `anonymous`. `RequireAuth` muestra
skeleton mientras es `loading`, lo que evita el parpadeo clásico de "veo la app y
me echa a login".

El efecto de montaje usa una bandera `cancelled` para no escribir estado tras el
desmontaje. Correcto.

`refreshUser()` re-lee `/auth/me`: hace falta tras activar un perfil, porque los
**roles cambian** y el token de acceso todavía tiene los viejos.

`hasRole(role)` es la base de `RequireRole` y de la visibilidad del enlace a
administración.

## Errores manejados

### Login (`login-form.tsx`)

| `code` | Tratamiento |
|--------|-------------|
| `INVALID_CREDENTIALS` | Error en el formulario, mismo mensaje exista o no el correo |
| `USER_SUSPENDED` | Aviso de cuenta suspendida |
| `RATE_LIMITED` | "Demasiados intentos, espera unos minutos" |

### Registro (`register-form.tsx`)

| `code` | Tratamiento |
|--------|-------------|
| `EMAIL_ALREADY_REGISTERED` | Error en el campo de correo |
| `DOCUMENT_ALREADY_REGISTERED`, `BLOCKED_DOCUMENT`, `DOCUMENT_INVALID` | Error en el campo de número de documento |
| `VALIDATION_ERROR` | Mapea `details` de `email`, `password` e `identityDocument` (y sus subcampos `identityDocument.countryIso2/type/number`) a su campo; si ninguno coincide, toast |
| `RATE_LIMITED` | Aviso |
| Cualquier otro | Toast genérico |

### Perfil (`profile-form.tsx`)

| `code` | Tratamiento |
|--------|-------------|
| `VALIDATION_ERROR` | `details[{field, errors}]` de `firstName` y `phone` → mensaje en español en su campo (la API responde en inglés) y foco en el primero; si ninguno coincide, toast «Datos del perfil no válidos…» |
| Cualquier otro | Toast genérico |

El nombre y el teléfono se envían recortados (`trim`). Probado en
`features/profiles/onboarding.test.ts` y en el navegador contra la API.

---

## Registro con documento de identidad (R-02, resuelto 2026-12-10)

Decisión aplicada: **opción A**, el documento se pide en `/registro`.

- `registerFormSchema` añade `documentCountryIso2` (ISO-2, `^[A-Z]{2}$`),
  `documentType` (`DUI`/`PASSPORT`/`DRIVER_LICENSE`/`NATIONAL_ID`, definidos en
  `features/kyc/document-types.ts`) y `documentNumber` (máx. 64; tras normalizar
  —mayúsculas, solo alfanuméricos— debe tener al menos 3 caracteres, igual que
  el backend).
- `toRegisterInput()` construye el cuerpo exacto del `RegisterDto`. La
  normalización definitiva la hace el backend; el cliente solo recorta espacios.
- El país sale del catálogo público `GET /countries` (`CountrySelect`), no de un
  campo de texto libre: el usuario elige por nombre y se envía el `iso2`.
- El VALIDATION_ERROR de un objeto anidado llega como `field: "identityDocument"`
  con `errors` vacío; se mapea al número de documento con un mensaje genérico
  del documento.
- Cubierto por `schemas.test.ts` (8 casos, incluido el límite de contraseña). No hay e2e.

## Otra deuda

| Id | Sev | Qué |
|----|-----|-----|
| R-02 | ~~P0~~ | Resuelto en la UI el 2026-12-10 (ver arriba) |
| R-07 | ~~P1~~ | Resuelto el 2026-12-10: el refresh se serializa entre pestañas (ver [lib-api-sesion.md](lib-api-sesion.md)) |

**Además, no cubierto por un id:**

- **No hay recuperación de contraseña**, ni verificación de correo, ni cambio de
  contraseña autenticado. El backend tampoco los tiene, así que es un hueco de
  producto compartido.
- El esquema de contraseña replica los límites del backend: 8–128 en registro y
  máximo 128 en login (R-47, 2026-12-10; antes 72). Constante
  `PASSWORD_MAX_LENGTH` en `schemas.ts`.
- `POST /auth/logout` envía el refresh propio; la API ignora uno que no sea del
  usuario autenticado y responde 204 igualmente (R-24). No requiere cambio en la UI.
- `authUserSchema` marca `firstName`, `phone` y `hasCompleteProfile` como
  opcionales con default. Es tolerante, pero significa que un cambio de contrato
  en esos campos **no fallaría ruidoso**, que es justo lo contrario del propósito
  de validar en la frontera.
- No se comprueba si el login consume `?next=` para volver al destino original
  tras autenticarse.
- Solo hay pruebas unitarias del esquema de registro; no hay e2e.

## Pendientes

- [x] *2026-12-10* Registro de punta a punta con documento de identidad (→ R-02)
- [x] *2026-12-10* Mapeo de los códigos de error del registro, incluido el documento
- [x] *2026-12-10* Serialización del refresh entre pestañas (→ R-07)
- [ ] Confirmar (o implementar) el uso de `?next=` tras el login
- [ ] Recuperación de contraseña y verificación de correo *(requiere API)*
- [x] *2026-12-10* Mostrar el estado del expediente KYC en `/cuenta` (fase 2)
- [x] *2026-12-10* Mapear el `VALIDATION_ERROR` de `ProfileForm` a sus campos (fase 2)
- [ ] e2e de registro y login (→ R-38)
