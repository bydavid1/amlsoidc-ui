# Feature: `trips`

Publicar y gestionar viajes. Espejo del módulo `trips` del backend.

Ficheros: `src/features/trips/**`, `src/app/(app)/viajar/**` (excepto los
encargos, que son de [`assignments`](assignments.md)).

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `create`, `list`, `get`, `publish`, `close`, `cancel` |
| `hooks.ts` | `useMyTrips`, `useTrip`, `usePublishTrip`, `useCloseTrip`, `useCancelTrip`, `useCreateTrip` |
| `schemas.ts` | Esquemas de respuesta y del formulario |
| `arrival-date.ts` (+ `.test.ts`) | Regla de la fecha de llegada (espejo de `Trip.create`): `isAcceptedArrivalDate`, `minArrivalDate`, `arrivalDateError`, `arrivalDateToIso`. Sin React |
| `components/create-trip-form.tsx` | Publicar viaje |
| `components/trip-list.tsx` | Lista con paginación infinita (`ListCard`, una fila por viaje) |
| `components/trip-summary.tsx`, `trip-route.tsx`, `trip-status-badge.tsx` | Ficha breve del viaje, ruta origen → destino con icono y estado (punto + texto) |
| `components/trip-action-dialogs.tsx` | Confirmación de **Cerrar viaje** y **Cancelar viaje** |
| `components/trip-format.ts` | `formatDay()`: fechas de día (llegada, fecha límite) formateadas con la fecha UTC, para no mostrar el día anterior en zonas de América |

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| POST | `/trips` | |
| GET | `/trips` | **Cursor real** |
| GET | `/trips/:id` | |
| POST | `/trips/:id/publish` | `DRAFT` → `OPEN` |
| POST | `/trips/:id/close` | `OPEN` → `CLOSED` |
| POST | `/trips/:id/cancel` | Cancela los claims activos |

Consume `geography` para el selector de corredor y ciudad.

## El modelo es mínimo a propósito

Un viaje es **ruta + fecha**. Nada más.

> **La capacidad numérica se eliminó del modelo** en el cambio al modelo de
> reclamo. "Si cabe o no" lo juzga el viajero encargo por encargo. Si ves copy o
> documentación que hable de "capacidad disponible", está desactualizado
> (→ R-27, corregido en la landing el 2026-12-10).

## Cerrar ≠ cancelar

La distinción es una decisión de dominio importante que la UI debe reflejar con
claridad:

| Acción | Qué pasa | Mensaje actual |
|--------|----------|----------------|
| **Cerrar** | Deja de recibir claims nuevos. **Los encargos activos siguen su curso** | "Viaje cerrado. No admite nuevos encargos; los encargos reclamados continúan." |
| **Cancelar** | Cancela los claims activos: los encargos vuelven a pendiente, o pasan a disputa si ya se compró | "Viaje cancelado. Encargos afectados: {n}." |

Hasta el 2026-12-10 el mensaje de cancelación decía que los pedidos "volverán a
asignarse automáticamente", lo que contradice el modelo (no hay asignación
automática), y el de publicación prometía un aviso de pedidos compatibles que no
existe. Ambos se corrigieron. La cancelación debería advertir del efecto sobre los
encargos ya reclamados **antes** de ejecutarla.

## Fecha de llegada (2026-12-10)

El campo es `yyyy-MM-dd` y la UI envía la **medianoche UTC** de ese día (igual
que la fecha límite del pedido; la compatibilidad compara ambos instantes).

La regla real del backend está en `Trip.create` (`trip.entity.ts`): rechaza con
`TRIP_ARRIVAL_IN_PAST` si `arrivalDate.getTime() <= now`; el DTO repite la regla
con `@MinDate` (mensaje en inglés, `VALIDATION_ERROR`). La UI la replica tal cual:

- Una fecha es válida si `Date.parse(fecha + "T00:00:00Z") > Date.now()`.
- El `min` del campo es la primera fecha que la cumple: el día UTC siguiente.
- «Hoy» nunca es válido. En El Salvador (UTC−6), desde las 18:00 locales
  «mañana» tampoco: su medianoche UTC ya pasó. En ese caso el mensaje indica la
  primera fecha admitida («La fecha de llegada debe ser el 12 dic 2026 o
  posterior.»); si no, «La fecha de llegada debe ser posterior a hoy.».
- `TRIP_ARRIVAL_IN_PAST` y el `VALIDATION_ERROR` de `arrivalDate` se muestran en
  el campo con el mismo mensaje en español.

Antes se comparaba `new Date(valor)` (medianoche UTC) contra `Date.now()` con el
mensaje «debe ser futura», mientras el `min` del campo era «mañana» local: por la
tarde en El Salvador el selector ofrecía una fecha que el formulario rechazaba
sin explicar por qué.

> La regla del backend mezcla una fecha de calendario con un instante: el día
> válido depende de la hora a la que se publica. Registrado para el coordinador
> como riesgo de backend.

## Manejo de errores

Cada hook mapea el `409` a un mensaje concreto del estado:

| Acción | Mensaje ante 409 |
|--------|------------------|
| `publish` | "El viaje ya no está en borrador" |
| `close` | "El viaje ya no está publicado" |

Es el nivel de detalle correcto: en vez de "algo falló", dice **qué** estado
impidió la acción.

`useCloseTrip` invalida `["trips"]` **y** `["assignments"]`, porque cerrar un
viaje cambia qué encargos se pueden descubrir. Bien visto.

## Deuda y riesgos

Sin riesgos con id propios. El formulario de creación mapea `PROFILE_INCOMPLETE`,
`TRAVELER_PROFILE_REQUIRED`, `CORRIDOR_NOT_ENABLED`, `TRIP_ARRIVAL_IN_PAST` y
`VALIDATION_ERROR`. Deuda de alcance:

- *2026-12-10*: cerrar y cancelar piden confirmación en un diálogo. El de cancelar
  explica el efecto y muestra los encargos reclamados del viaje, contados sobre las
  páginas cargadas de `/assignments` (50 por página); «N+» si quedan más.
- **No hay edición de viaje**: corregir una fecha obliga a cancelar y crear otro
  (el backend tampoco lo permite).
- `IN_PROGRESS` existe en el enum del backend y nada lo produce: si algún día se
  implementa, hay que añadir su traducción.
- La ciudad de destino se envía y el backend **no la valida** ni la usa en la
  compatibilidad (→ R-34). La UI la pide como si importara.
- Sin tope superior de fecha: se puede publicar un viaje a diez años vista.
- Pruebas solo de la regla de fecha (`arrival-date.test.ts`).

## Pendientes

- [x] *2026-12-10* Mapear los códigos de error del formulario de creación
- [x] *2026-12-10* Diálogo de confirmación al cancelar, con el número de encargos reclamados (páginas cargadas de `/assignments`, «N+» si quedan más)
- [x] *2026-12-10* Fecha de llegada con la misma regla que `Trip.create` (`arrival-date.ts`)
- [ ] Aclarar en la UI si la ciudad de destino importa (depende de → R-34)
- [ ] Edición de viaje *(requiere API)*
- [x] *2026-12-10* Corregir el copy de la landing que menciona capacidad (→ R-27)
- [x] *2026-12-10* Corregir los mensajes de publicación y cancelación que describían comportamiento inexistente
- [ ] e2e: publicar viaje → ver encargos disponibles → reclamar
