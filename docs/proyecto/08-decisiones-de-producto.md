# 08 — Decisiones de producto y experiencia

Decisiones de producto que afectan a lo que ve y hace cada usuario: comprador, viajero y equipo de operación.

- Las decisiones técnicas del frontend están en [03-decisiones.md](03-decisiones.md).
- Las reglas de negocio están en [`docs/plataforma/00-plataforma.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/00-plataforma.md).

Este documento aplica las reglas de negocio; no las cambia. Hay una excepción: PD-17 completa una regla de dinero que el backend no cubría (R-53).

Criterio usado en cada decisión, por indicación del dueño del producto (2026-12-10):

1. ¿Qué es mejor para el negocio?
2. ¿Qué es más fácil para el usuario?
3. ¿Qué hace que el usuario sienta que la plataforma le ayuda de verdad, y no que solo pretende ayudar?

Estados de una decisión:

| Estado | Significado |
|--------|-------------|
| Implementada | En el código; la referencia apunta a dónde |
| Propuesta | Decidida, pero necesita backend o una confirmación del dueño del producto |
| Pendiente del dueño | Fuera del alcance técnico: dinero, legal o marca |

---

## Comprador

### PD-01 · El comprador elige el tamaño del paquete

**Estado:** Implementada (`features/orders/components/size-selector.tsx`, `create-order-form.tsx`)

**Antes:** el formulario enviaba y cotizaba siempre `MEDIUM`. Ignoraba incluso el tamaño de los productos recomendados.

**Por qué era un problema:**
- El tamaño entra en la fórmula del precio (`PRICING_SIZE_FEE_*`).
- El viajero usa el tamaño para juzgar si el paquete cabe en su equipaje.
- Un tamaño falso cobra de más o de menos, y un viajero puede reclamar un paquete que luego no le cabe.

**Decisión:**
- El tamaño es obligatorio («Selecciona el tamaño del paquete»).
- Se elige entre tres tarjetas (radiogroup accesible). Cada tarjeta muestra el equipaje equivalente («Bolso de mano», «Maleta de mano», «Maleta facturada»), ejemplos y el total estimado de esa opción (`GET /pricing/quote` por tamaño). Así el comprador ve el efecto en el precio antes de decidir.
- Si el enlace trae el tamaño (producto recomendado o «Repetir pedido»), llega preseleccionado.
- Sin ese dato no se preselecciona nada: así se evita repetir el error de un tamaño por defecto.

### PD-02 · El resumen muestra «Servicio de entrega»

**Estado:** Implementada (formulario y detalle del pedido)

**Regla de negocio:** el comprador ve solo el total. Nunca ve el reparto entre el pago al viajero y la comisión.

**Decisión:** el resumen muestra tres líneas: «Precio del producto», «Servicio de entrega» y «Total estimado».

**Por qué cumple la regla:**
- «Servicio de entrega» es el total menos el precio.
- El comprador ya lo puede calcular, porque él mismo escribe el precio.
- No revela el reparto viajero/plataforma, que es lo que la regla protege.

**Por qué ayuda:** responde a la primera pregunta de quien compra, que es cuánto paga además del producto. Ocultarlo no protege nada y resta confianza.

### PD-03 · «Repetir pedido» en pedidos terminados

**Estado:** Implementada (`features/orders/order-prefill.ts`, con pruebas)

**Problema:** un pedido que expira sin viajero, se cancela o se completa obligaba a reescribirlo entero.

**Decisión:**
- Los pedidos `COMPLETED`, `CANCELLED` y `EXPIRED` ofrecen «Repetir pedido».
- La acción abre el formulario con nombre, enlace, precio y tamaño precargados, y el aviso «Datos copiados del pedido anterior. Verifica el precio actual en la tienda antes de continuar.».

**Por qué ayuda:** convierte un pedido expirado en un segundo intento de un clic, en lugar de un abandono.

### PD-04 · Bloque «Siguiente paso» en el detalle del pedido

**Estado:** Implementada (`features/orders/next-step.ts`, 18 pruebas; `next-step-card.tsx`)

**Decisión:** arriba en la columna derecha del detalle, una o dos frases dicen qué ocurre ahora y si el comprador tiene que hacer algo. La tarjeta lleva la acción cuando la hay:
- «Pagar pedido» cuando un viajero lo reclamó y falta el pago;
- confirmar la entrega o calificar;
- «Repetir pedido» en pedidos terminados.

Sin acción, el texto dice quién actúa y qué se espera. Ejemplo para un pedido pendiente: «Si ningún viajero lo reclama antes del {fecha}, el pedido expira.». Cada texto está contrastado con el backend (estados pagables, flujos A, B y C, reembolsos).

**Por qué ayuda:** el estado solo («Buscando viajero») no dice si hay que esperar o actuar. Saber el siguiente paso reduce la incertidumbre, y quitar la incertidumbre es el valor central de la plataforma (00-plataforma §1).

### PD-05 · Estado del reembolso visible

**Estado:** Implementada (`payment-card.tsx`, `next-step.ts`)

**Antes:** `REFUND_DUE` se mostraba como «Pedido pagado».

**Decisión:**
- `PAID` se muestra como «Pedido pagado», con importe y fecha.
- `REFUND_DUE` se muestra como «Reembolso en proceso», y `REFUNDED` como «Reembolsado».
- No se prometen plazos: el reembolso lo ejecuta Operaciones a mano.

Un comprador al que se le debe dinero tiene que verlo.

### PD-17 · Reembolso completo cuando un pedido pagado vence

**Estado:** Implementada (backend `1ba63bf`, R-53)

**Problema:** el comprador paga cuando un viajero reclama el pedido. Si ese viajero cancela su viaje antes de la compra, el pedido vuelve a «Buscando viajero» con el pago hecho. Si después vence sin viajero, quedaba `EXPIRED` con el dinero cobrado, fuera de la cola de reembolsos y sin ninguna vía de devolución.

**Decisión:** reembolso completo, igual que una cancelación. El pago pasa a `REFUND_DUE` y aparece en «Reembolsos pendientes».

**Por qué:**
- El servicio no se prestó.
- La causa fue la cancelación del viajero, no del comprador.
- Retener el dinero en ese caso destruye la confianza del comprador, y el importe no compensa ese daño.

---

## Viajero

### PD-06 · Aviso de verificación antes del primer reclamo

**Estado:** Implementada (`features/kyc/claim-notice.ts`, con pruebas; `/viajar`, `/viajar/[tripId]/encargos`)

**Problema:** el viajero descubría que necesitaba verificar su identidad al fallar su primer reclamo (`KYC_REQUIRED`).

**Decisión:**
- Si el expediente no está aprobado y el viajero aún no tiene encargos, se muestra un aviso con la acción «Verificar identidad».
- Si el expediente está en revisión, el aviso solo informa del estado.
- El aviso no bloquea nada: la autoridad sigue siendo el backend.
- `/cuenta` muestra además la fila «Verificación de identidad» a todo usuario viajero.

### PD-07 · Resumen de pagos del viajero

**Estado:** Implementada (`features/assignments/earnings.ts`, con pruebas; `/viajar/encargos`)

**Decisión:** el resumen muestra tres tarjetas, con el número de encargos de cada una:
- «Pago por encargos en curso»;
- «Pendiente de pago»: encargos completados cuyo pago aún no se ejecutó;
- «Pagado»: pagos ya ejecutados.

**Qué cuenta como «completado por el viajero»:**
- En el Flujo C, el encargo está completado cuando el hub recibe el paquete; ahí el pago al viajero pasa a `DUE`.
- En los flujos A y B, cuando el paquete se entrega.

### PD-19 · El viajero ve si su pago ya se ejecutó

**Estado:** Implementada (backend `1ff53af`; UI `17949eb`). Era la propuesta P-01.

**Decisión:**
- `GET /assignments` devuelve `payoutStatus` y `payoutAt` del encargo vigente. Nunca devuelve la comisión.
- Cada encargo muestra bajo «Tu pago» «Pendiente de pago» o «Pagado el {fecha}».
- La señal de pago del comprador pasó a «Pago del comprador confirmado», para no confundirla con el pago al viajero.

**Por qué ayuda:** la pregunta que más repite un viajero es «¿ya me pagaron?». Contestarla en la pantalla evita un mensaje a soporte por cada encargo.

### PD-08 · Ordenar los encargos disponibles

**Estado:** Implementada (`features/assignments/sort-available.ts`, con pruebas)

**Decisión:** los encargos disponibles se pueden ordenar por «Más recientes», «Mayor pago» o «Fecha límite más próxima».

**Por qué:** el viajero elige qué llevar, y esos son sus tres criterios reales.

**Límite:** la ordenación es en cliente sobre los 50 encargos que devuelve la API. Ver la propuesta P-09.

---

## Onboarding y cuenta

### PD-09 · Activar uno o los dos perfiles a la vez

**Estado:** Implementada (`features/profiles/onboarding.ts`, con pruebas; `app/(app)/onboarding/page.tsx`)

**Antes:** se elegía un solo perfil, aunque un mismo usuario puede ser comprador y viajero (00-plataforma §2).

**Decisión:**
- Selección múltiple con un único «Continuar».
- La selección se precarga según la página de la que viene el usuario (`next`).
- Los perfiles ya activos aparecen marcados y deshabilitados.
- Al terminar, el usuario vuelve a esa página.
- Se retiró «Omitir»: sin perfil no hay ninguna pantalla útil.

### PD-20 · Errores de validación en el campo que los causa

**Estado:** Implementada (`features/profiles/validation.ts`)

**Decisión:** los `VALIDATION_ERROR` del perfil se muestran en el campo que los causa, con mensaje en español y foco en el primero, en lugar de un aviso genérico.

### PD-21 · Referencia de la petición en las pantallas de error

**Estado:** Implementada (`ErrorState`, `1f1aaf8`)

**Decisión:** las 28 pantallas de error de carga muestran «Referencia: {requestId}» cuando el error viene de la API.

**Por qué ayuda:** el usuario o el equipo la copia en el reporte, y soporte encuentra la petición exacta en el log sin pedir capturas ni horas aproximadas.

---

## Equipo de operación (`/admin`)

El equipo de operación también es usuario. Trabaja con colas todo el día. Lo que más le ayuda:
- ver todo el trabajo;
- no equivocarse con el dinero;
- saber qué atender primero;
- sacar datos para pagar y conciliar.

### PD-10 · Todas las colas cargan todas las páginas

**Estado:** Implementada (`features/admin/pagination.ts`, con pruebas)

**Antes:** todas las colas mostraban solo los primeros 50 registros, así que el trabajo de la página 2 era invisible.

**Decisión:** cada cola tiene «Cargar más», sobre la paginación por cursor que la API ya ofrecía (R-06/R-45), y muestra el recuento de filas cargadas.

En `/admin/operacion` los filtros se aplican a lo cargado. Por eso el recuento dice «N de M+ pedidos», y si un filtro no encuentra nada y quedan páginas, el aviso ofrece «Cargar más».

### PD-11 · Confirmación antes de acciones de dinero o irreversibles

**Estado:** Implementada (`components/feedback/confirm-dialog.tsx`)

**Acciones que ahora piden confirmación, y qué muestra cada diálogo:**

| Acción | Datos del diálogo |
|--------|-------------------|
| «Marcar como pagado» | Viajero, teléfono, pedido e importe |
| «Marcar como reembolsado» | Comprador, pedido e importe |
| «Registrar compra» | Producto, precio y comprador |
| «Confirmar recepción en hub» (también desde la cola) | Viajero, pago al viajero, efecto y calificación opcional |
| «Retirar» un producto recomendado | Variante destructiva |

El foco inicial va a «Cancelar», y el diálogo no se cierra mientras la acción está en curso. Un clic accidental en una cola de pagos es un pago mal registrado.

### PD-12 · Bloque «Pendientes» en el inicio

**Estado:** Implementada (`features/admin/dashboard-cards.ts`, `access.ts`, con pruebas)

**Decisión:** el inicio de `/admin` empieza por lo que hay que atender, con enlace a cada cola:
- pagos al viajero pendientes;
- reembolsos pendientes;
- disputas abiertas;
- expedientes KYC pendientes;
- pedidos con acción pendiente, que abre la cola ya filtrada (`?accion=pendiente`).

Solo aparecen las colas a las que el rol del usuario tiene acceso. Una sola regla (`ADMIN_SECTIONS`) decide la barra lateral, el guard y las tarjetas.

**Cómo se cuentan:** los conteos de pagos, reembolsos y disputas salen de la primera página, y muestran «50+» cuando hay más. Ver la propuesta P-02.

### PD-18 · «Registrar compra» solo cuando el comprador ya pagó

**Estado:** Implementada (backend `3054e02`; UI `features/admin/operator-action.ts`, con pruebas)

**Problema:** al corregir R-52, el backend empezó a rechazar con `409` la compra de un pedido sin pagar. Pero la cola seguía ofreciendo el botón y contaba esos pedidos como «acción pendiente». En los datos de revisión, 7 de las 19 acciones pendientes eran compras que Operaciones no podía hacer.

**Decisión:**
- Cada pedido de admin trae `servicePaid`, calculado con la misma regla del gate de compra.
- Sin pago, la cola y el expediente muestran «Pago del comprador pendiente», sin botón.
- Esos pedidos no cuentan en «Pedidos con acción pendiente», ni en el resumen del backend ni en el filtro de la cola.

**Por qué ayuda:** una cola de trabajo solo sirve si todo lo que muestra se puede hacer. Si una cifra de pendientes incluye trabajo bloqueado, el equipo deja de fiarse de ella.

### PD-13 · Exportar CSV

**Estado:** Implementada (`features/admin/csv.ts`, `exports.ts`, con pruebas)

**Decisión:** «Exportar CSV» está disponible en cada sección de «Pagos y reembolsos» y en «Finanzas», y respeta el filtro de estado. Sirve para pagar por banco y conciliar.

**Formato y protección:**
- Lleva BOM UTF-8 (Excel abre bien tildes y eñes) y usa punto decimal.
- Las celdas que empiezan por `=`, `+`, `-` o `@` se neutralizan, para que el fichero no ejecute fórmulas al abrirlo en una hoja de cálculo.
- Tope de 2000 filas, con aviso si se alcanza.

### PD-14 · Copiar identificadores

**Estado:** Implementada (`features/admin/components/copy-button.tsx`)

**Decisión:** el id del pedido y los correos del comprador y del viajero tienen un botón de copiar.

**Por qué:** el equipo los pega en la tienda, en la paquetería y en el soporte.

**Límite:** el número de guía no se puede copiar, porque la API de admin no lo devuelve. Ver la propuesta P-06.

---

## Dominio

### PD-15 · La ciudad no limita qué encargos puede reclamar un viajero (R-34)

**Estado:** Implementada (backend `c4d972a`)

**Decisión:** el viajero ve la ciudad de cada encargo y decide, igual que decide si el paquete cabe.

**Por qué:**
- En los flujos B y C (C es el activo por defecto), el viajero entrega en el hub o a Operaciones, no en la ciudad del comprador.
- Filtrar por ciudad reduciría los viajeros disponibles para cada encargo, y habría más encargos expirados.

**Validación que sí se aplica:** si el viaje indica ciudad, debe pertenecer al país de destino.

**Cuándo revisarla:** si el Flujo A pasa a ser el activo.

### PD-16 · Un solo flujo activo, sin umbral por monto

**Estado:** Implementada (es el comportamiento actual; la decisión cierra la ambigüedad)

**Decisión:** el `threshold` no está vigente.

**Por qué:**
- Un solo flujo por configuración global significa un único procedimiento para el equipo y un comportamiento predecible para el comprador.
- El riesgo de los encargos de alto valor ya lo cubre el límite por viajero (R-05).

**Cuándo revisarla:** cuando haya datos de pérdidas por tramo de valor.

---

## Errores encontrados y corregidos (2026-12-10)

R-34 venía de la auditoría. El resto se encontró al revisar las pantallas con datos reales.

| Id | Sev | Qué pasaba | Corrección |
|----|-----|------------|------------|
| R-52 | P1 | Operaciones podía registrar la compra (flujos B y C) de un pedido sin pagar: la Plataforma compraba con su dinero | `409 PAYMENT_REQUIRED` (backend `cc2319a`) y PD-18 |
| R-53 | P1 | Un pedido pagado que volvía a pendiente y vencía se quedaba con el dinero sin vía de reembolso | Reembolso al vencer (backend `1ba63bf`) y PD-17 |
| R-54 | P2 | «Pedidos por estado» contaba los cancelados y en disputa como «Compra pendiente» | `flowStepFor` devuelve el estado de excepción (backend `1ba63bf`) |
| R-34 | P2 | Un viaje podía declarar una ciudad de otro país | Validación al crear el viaje (backend `c4d972a`) |
| R-51 | P3 | Las fechas de calendario se comparan con un instante UTC: desde las 18:00 de El Salvador no se acepta «mañana» | **Abierto.** La UI replica la regla. Arreglo de fondo en el backend: comparar en la zona horaria del país de destino |
| — | — | El formulario cotizaba siempre `MEDIUM` | PD-01 |
| — | — | `REFUND_DUE` se mostraba como «Pedido pagado» | PD-05 |
| — | — | La consola mostraba los pedidos cancelados o en disputa como «Compra pendiente», y varios pasos sin traducir (`IN_TRANSIT_TO_HUB`…) | Corregido en la UI de admin |

---

## Pendientes del dueño del producto

| Tema | Por qué no lo decidí | Recomendación |
|------|----------------------|---------------|
| `DELIVERY_FAILED` (R-35) | Fija quién asume el coste cuando el comprador no recibe el producto: es una política de dinero | Canalizar la entrega fallida por la disputa existente, que ya resuelve con «cancelar» (reembolso) o «retomar», y retirar el estado del enum con su migración |
| Nombre del producto | Es una decisión de marca | Barrer los textos visibles cuando se decida. El nombre heredado aparece en el wordmark, en las ilustraciones y en estados como «Recibido en punto Bringo» |
| Dirección del hub | Dato operativo real | Configurar `NEXT_PUBLIC_HUB_ADDRESS` en cada entorno |
| Cómo se paga al viajero | Guardar datos bancarios es una decisión de cumplimiento (datos personales y financieros), y elegir el medio de pago es una decisión de negocio | Si es por transferencia, añadir la cuenta del viajero al perfil, cifrada y visible solo para `ADMIN`, e incluirla en la exportación de pagos (P-07) |

## Propuestas que necesitan backend

Ordenadas por impacto en el usuario.

| Id | Propuesta | Para quién | Qué haría falta |
|----|-----------|------------|-----------------|
| P-02 | Conteos exactos en «Pendientes» | Operación | Un endpoint de resumen con el total de pagos `DUE`, reembolsos `REFUND_DUE` y disputas abiertas, en lugar de «50+» |
| P-03 | Buscar en la cola de pedidos | Operación | `GET /admin/orders?q=` (producto, correo, id) con cursor |
| P-09 | Ver todos los encargos disponibles | Viajero | Orden y cursor en el descubrimiento de encargos; hoy la API devuelve un tope de 50 y el viajero ve siempre los mismos |
| P-13 | Soltar un encargo reclamado | Viajero | Una acción que devuelva un encargo a pendiente sin cancelar el viaje entero (hoy cancelar el viaje arrastra todos sus encargos) |
| P-08 | Notificaciones no leídas | Comprador y viajero | Recuento de no leídas y «Marcar todas como leídas» |
| P-04 | Comprador y producto en reembolsos | Operación | `buyerEmail` y `productName` en `RefundRow` |
| P-05 | Enlace del producto al registrar la compra | Operación | `productUrl` en los pedidos de admin |
| P-06 | Número de guía en el expediente | Operación | `trackingNumber` en el detalle de pedido de admin |
| P-07 | Exportación de pagos lista para el banco | Operación | Datos de pago del viajero en `PayoutRow` (depende de la decisión del dueño sobre cómo se paga) |
| P-10 | Límite de subida desde la API | Viajero | Exponer el tamaño máximo de fichero, para que la UI no tenga que copiarlo |
| P-11 | Fechas reales de reembolso y de calificación | Comprador | Exponer `refundedAt` y el plazo de calificación (`RATING_WINDOW_DAYS`) |
| P-12 | Errores de validación con código estable | Todos | Un código por regla en `VALIDATION_ERROR`, en lugar de mensajes de class-validator en inglés |
