# Features: `incidents` + `ratings`

Reportar un problema y calificar la experiencia. Espejo de los módulos
`incidents` y `reputation` del backend.

Ficheros: `src/features/incidents/report-issue-dialog.tsx`,
`src/features/ratings/rating-dialog.tsx`.

Ambas son features de un solo componente: un diálogo cada una, invocado desde el
detalle del encargo. Las llamadas viven en `features/orders/api.ts`
(`reportIssue`, `rate`), porque cuelgan de la ruta del pedido.

---

## `incidents` — reportar un problema

| Método | Ruta | Quién |
|--------|------|-------|
| POST | `/orders/:orderId/report-issue` | Comprador **o** viajero asignado |

El backend valida la participación y pone el pedido en `DISPUTED`. Estados desde
los que se puede disputar: `ASSIGNED`, `SOURCING`, `IN_TRANSIT`,
`READY_FOR_DELIVERY`, `DELIVERED`, `DELIVERY_FAILED`.

`buyerActions.canReportIssue` espeja esa lista (sin `DELIVERY_FAILED`, que en la
práctica es inalcanzable).

### Lo que el usuario no sabe

Abrir una disputa **saca el pedido del flujo normal**: se detiene hasta que
Operaciones lo resuelva, y solo puede volver al estado previo o quedar cancelado.

El diálogo pide un motivo y advierte: "El pedido se detiene y queda en disputa
hasta que Operaciones lo resuelva." (2026-12-10).

### Limitaciones que vienen del backend

- **Una disputa por pedido para toda su vida** (→ R-23). Tras una disputa
  resuelta, un problema nuevo devuelve `DISPUTE_ALREADY_OPEN` — un código que
  además miente sobre el motivo. La UI lo mapea a "Este pedido ya tiene una
  disputa abierta."
- **Sin evidencia adjunta**: solo texto libre. No se pueden subir fotos ni
  recibos, que es lo primero que una disputa real necesita.
- **Sin seguimiento**: el usuario no puede ver el estado de su disputa ni la
  resolución. Solo ve que su pedido está "En disputa".

---

## `ratings` — calificar la experiencia

| Método | Ruta | Quién |
|--------|------|-------|
| POST | `/orders/:orderId/ratings` | **Solo el comprador** |

Precondición: el pedido debe estar en `DELIVERED`.
`buyerActions.canRate(status)` lo espeja.

### Esta acción cierra el pedido

**La calificación del comprador es el único camino a `COMPLETED`** (→ R-36). Si el
comprador no califica, el pedido se queda en `DELIVERED` indefinidamente.

La respuesta del backend es `{ completed: true }`; la UI confirma "Calificación
registrada. Pedido completado." Falta **insistir en la calificación** pendiente,
porque de ella depende que el pedido se cierre.

### No hay calificación mutua

El comprador califica **su experiencia con la entrega**, no a una persona: nunca
conoce al viajero. El operador puntúa al viajero al recibir el paquete en el punto,
desde la administración.

Si ves copy que hable de "compradores y viajeros se califican mutuamente", está
desactualizado (→ R-27, corregido en la landing y en `rating-dialog.tsx` el
2026-12-10).

### Limitaciones

- El viajero **no puede calificar** al comprador ni ver las calificaciones que
  recibe.
- **No hay superficie de lectura** de calificaciones: los comentarios se guardan
  y nadie los ve. El comprador solo ve el `reputationScore` numérico del viajero
  asignado.
- `ALREADY_RATED` y `ORDER_NOT_RATEABLE` están mapeados.

---

## Deuda y riesgos

| Id | Sev | Qué |
|----|-----|-----|
| R-23 | P2 | Una disputa por pedido para siempre (backend); `DISPUTE_ALREADY_OPEN` mapeado |
| R-36 | P2 | El pedido no se cierra si el comprador no califica |
| R-27 | — | Resuelto el 2026-12-10 en la landing y en el diálogo de calificación |

**Además:**

- Sin adjuntar evidencia en la disputa (limitación del backend).
- Sin seguimiento del estado de la disputa para el usuario.
- Sin recordatorio de calificación pendiente, pese a que de ella depende el cierre
  del pedido.
- Sin pruebas.

## Pendientes

- [x] Mapear `DISPUTE_ALREADY_OPEN`, `ALREADY_RATED` y `ORDER_NOT_RATEABLE`
- [x] *2026-12-10* Advertir en el diálogo de disputa que el pedido se detiene
- [ ] Mostrar al usuario el estado y la resolución de su disputa
      *(requiere API)*
- [ ] Adjuntar evidencia a la disputa *(requiere API)*
- [ ] Recordatorio persistente de calificación pendiente en `DELIVERED`
- [ ] Superficie de lectura de calificaciones *(requiere API)*
- [x] *2026-12-10* Corregir el copy de calificación mutua (→ R-27)
