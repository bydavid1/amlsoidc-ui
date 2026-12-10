# 06 — Design system: cómo se aplica

La especificación completa es [`../DESIGN-coinbase.md`](../DESIGN-coinbase.md),
**vigente y normativa**. Este documento explica **dónde vive cada cosa en el
código** y qué reglas hay que respetar al escribir componentes.

---

## 1. La regla dura

> **Nunca un hex inline en un componente.** Todo color, tipografía, radio y
> espaciado sale de un token.

Los tokens viven en `src/app/globals.css` como CSS variables, expuestas a
Tailwind 4 con `@theme inline`.

`npm run lint` detecta los colores literales (valores arbitrarios de Tailwind como `bg-[#…]`, atributos `fill`/`stroke` de SVG y estilos en línea) desde el 2026-12-10 (`eslint.config.mjs`). El lint no detecta un token mal elegido: eso sigue dependiendo de la revisión.

## 2. Colores

### Un solo color de acción

`--primary: #0052ff`. Es el **único** color de acción de todo el producto: CTAs,
enlaces activos, estados en progreso, wordmark, foco.

No se inventan colores de acción secundarios. Lo secundario es una superficie
gris (`--secondary` = `--surface-strong`).

### Paleta

| Token Tailwind | Variable | Valor | Para qué |
|----------------|----------|-------|----------|
| `bg-background` | `--background` | `#ffffff` | Canvas |
| `text-ink` | `--ink` | `#0a0b0d` | Texto principal, titulares |
| `text-body-text` | `--body-text` | `#5b616e` | Texto de cuerpo |
| `text-muted-soft` | `--muted-soft` | `#a8acb3` | Texto terciario |
| `border-hairline` | `--hairline` | `#dee1e6` | Bordes de 1px |
| `border-hairline-soft` | `--hairline-soft` | `#eef0f3` | Separadores suaves |
| `bg-surface-soft` | `--surface-soft` | `#f7f7f7` | Bandas de sección |
| `bg-surface-strong` | `--surface-strong` | `#eef0f3` | Pills, chips, botón secundario |
| `bg-surface-dark` | `--surface-dark` | `#0a0b0d` | Bandas oscuras (hero, CTA) |
| `bg-surface-dark-elevated` | `--surface-dark-elevated` | `#16181c` | Cards sobre banda oscura |
| `text-on-dark` | `--on-dark` | `#ffffff` | Texto sobre oscuro |
| `text-on-dark-soft` | `--on-dark-soft` | `#a8acb3` | Texto secundario sobre oscuro |
| `text-primary` | `--primary` | `#0052ff` | **Único color de acción** |
| `bg-primary-soft` | `--primary-soft` | `#eef3ff` | Tinte del primario: fondo de iconos (`IconTile`), selección, avisos informativos. **No es un color de acción** (añadido 2026-12-10) |
| `text-semantic-up` | `--semantic-up` | `#05b169` | Positivo |
| `text-semantic-down` | `--semantic-down` | `#cf202f` | Negativo |
| `text-accent-yellow` | `--accent-yellow` | `#f4b000` | Advertencia, uso escaso |

### Colores semánticos: solo como texto

`semantic-up` y `semantic-down` se usan **como color de texto**, nunca como fondo
de bloque. Un estado de error es texto rojo sobre superficie neutra, no una caja
roja.

Está aplicado con disciplina en `components/status/order-status.ts`:
`statusTextClass()` devuelve **solo** clases `text-*`.

## 3. Tipografía

| Especificado | Sustituta en uso | Variable |
|--------------|------------------|----------|
| Display / Sans propietaria | **Inter** | `--font-sans` |
| Mono propietaria | **JetBrains Mono** | `--font-mono` |

Las sustitutas están documentadas en `src/app/layout.tsx:7-14`. Se cargan desde
Google Fonts, así que `npm run build` **falla sin salida a internet**: para
verificar cambios usa `npx tsc --noEmit` y `npm run lint`.

### Escala como utilidades de Tailwind

Definidas con `@utility` en `globals.css`. Se usan como clases, no como
combinaciones de `text-*`/`font-*` sueltas:

```
display-mega · display-xl · display-lg · display-md · display-sm
title-lg · title-md · title-sm
body-md · body-sm
caption · caption-strong
number-display        ← cifras, con la fuente mono
```

**Regla:** un titular usa `display-*` o `title-*`, nunca `text-4xl font-bold` a
mano. Si necesitas un tamaño que no existe en la escala, el problema es el
diseño, no la escala.

**Peso del display: 400.** Los titulares grandes no van en negrita — es una firma
visual del sistema. (Hay una excepción en `/comprar/nuevo` con
`font-extrabold`; conviene revisarla.)

Las cifras van con `number-display` (mono). Es lo que hace que los importes se
lean alineados y con aire de producto financiero.

## 4. Formas

| Elemento | Radio | Clase |
|----------|-------|-------|
| Inputs | 12px | `rounded-[12px]` o el default de `--radius` |
| Cards | **24px** | `rounded-[24px]` |
| CTAs | pill | `rounded-full` |
| Chips y badges | pill | `rounded-full` |

Los radios `xl`, `2xl`, `3xl` y `4xl` de la escala **todos valen 24px** a
propósito: es imposible equivocarse de radio en una card.

## 5. Elevación

Casi no hay sombras: la separación se consigue con **hairlines de 1px** y con
cambio de superficie. La mayoría de las cards llevan `shadow-none` explícito para
anular el default de shadcn.

## 6. Composiciones firmadas

Patrones que el design system define y que conviene reutilizar en vez de
reinventar:

| Patrón | Dónde verlo |
|--------|-------------|
| `hero-band-dark` | `app/page.tsx` §hero |
| `product-ui-card-dark` | `app/page.tsx` (mockup del producto) |
| `cta-band-dark` | `app/page.tsx` §CTA final |
| `top-nav-light` (64px, wordmark, switch de espacios) + navegación inferior en móvil | `components/layout/app-shell.tsx` |
| Acceso a dos columnas: formulario + banda oscura con imagen | `app/(auth)/layout.tsx`, `components/layout/auth-aside.tsx` |
| Banda de sección clara / gris suave | `app/page.tsx` §cómo funciona, §corredores |

## 7. Componentes

### 7.1 Primitivos (`src/components/ui/`)

Base shadcn/ui alineada con los tokens el 2026-12-10: `alert`, `avatar`,
`badge`, `button`, `card`, `dialog`, `dropdown-menu`, `form`, `input`,
`label`, `password-input`, `select`, `separator`, `sheet`, `skeleton`,
`sonner`, `table`, `tabs`, `textarea`.

Medidas que ya traen los primitivos (**no las repitas con `className`**):

| Componente | Medida |
|------------|--------|
| `Input`, `SelectTrigger`, `PasswordInput` | 48px de alto, radio 12px, texto 16px, ancho completo |
| `SelectTrigger size="sm"` | 40px, para filtros de listado |
| `Textarea` | mínimo 112px, mismo borde y foco que `Input` |
| `Label` | 14px, peso 500, color `ink` |
| `FormDescription` / `FormMessage` | 13px; el error lleva icono y `role="alert"` |
| `Button` | `default` 44px · `sm` 36px · `lg` 48px · `icon` 44px |
| `Card` | radio 24px, hairline, sin sombra, padding 20px (24px desde `sm`) |
| `Badge` | 24px, texto 12px, sin mayúsculas |

> Antes del 2026-12-10 los primitivos venían del preset compacto de shadcn
> (28px, texto 12px) y `SelectTrigger` fijaba la altura con
> `data-[size=default]:h-7`, que **ganaba en especificidad** a un `h-12` pasado
> por `className`: los selects se veían delgados junto a inputs altos. Si
> regeneras un primitivo con el CLI de shadcn, vuelve a aplicar estas medidas.

> **Campos sueltos con `Select` dentro de un `<form>`:** agrúpalos con
> `flex flex-col gap-2` o `grid gap-2` (como `FormItem`), nunca con `space-y-*`.
> Radix añade un `<select>` oculto como último hijo y, con `space-y-*` de
> Tailwind 4 (margen inferior a todos menos el último), el disparador queda 8px
> más separado que los inputs vecinos.

Reglas:

- Edítalos solo para alinearlos con un token.
- Para variantes, `class-variance-authority` o clases con `cn()`.
- Nada con conocimiento del dominio: va a `features/<modulo>/components/` o a
  `components/status/`.

Configuración de shadcn en `components.json`.

### 7.2 Composición

| Componente | Ruta | Para qué |
|------------|------|----------|
| `PageContainer` | `components/layout/page-container.tsx` | Ancho (`narrow` 720 · `medium` 960 · `wide` 1200), márgenes y ritmo vertical de la página |
| `PageHeader` | `components/layout/page-header.tsx` | Regreso opcional, título `display-sm`, descripción de una línea, acciones (en móvil pasan debajo, a ancho completo) |
| `FormSection` + `FormActions` | `components/layout/form-section.tsx` | Bloque de formulario con icono y rejilla 1 → 2 columnas; pie de acciones (móvil: ancho completo, principal arriba) |
| `ListCard` + `ListRow` | `components/data/list-card.tsx` | Listados: **una** card con separadores, filas con icono, título, metadatos y contenido final |
| `StatCard` | `components/data/stat-card.tsx` | Métrica con icono y cifra en mono |
| `DetailList` + `DetailItem` | `components/data/detail-list.tsx` | Pares etiqueta/valor en fichas de detalle |
| `EmptyState` | `components/feedback/empty-state.tsx` | Ilustración, título, una línea y la acción que lo resuelve |
| `ErrorState` | `components/feedback/error-state.tsx` | Error de carga con reintento; con `error` muestra «Referencia: {requestId}» |
| `ConfirmDialog` | `components/feedback/confirm-dialog.tsx` | Confirmación de acciones de dinero o irreversibles: resumen de datos, foco inicial en «Cancelar», bloqueo mientras la acción está pendiente, variante destructiva |
| `ListSkeleton` | `components/feedback/list-skeleton.tsx` | Carga de listados con la forma de `ListRow` |
| `IconTile` | `components/feedback/icon-tile.tsx` | Icono sobre cuadrado redondeado; tonos `primary`, `neutral`, `dark` y semánticos (solo tiñen el icono) |
| `OrderStatusBadge` | `components/status/order-status-badge.tsx` | Estado: punto + texto con color semántico sobre pill gris |

### 7.3 Iconos e ilustraciones

- **Iconos:** `lucide-react`, siempre con `aria-hidden` si acompañan texto.
  18–20px en filas y títulos de sección, 16px dentro de botones.
- **Ilustraciones:** `components/illustrations/spot.tsx` (paquete, maleta, ruta,
  identidad, notificaciones, pago, búsqueda, éxito, hub, seguridad). SVG planos
  con clases de tokens; funcionan en tema oscuro. Úsalas en estados vacíos,
  onboarding y cabeceras de sección, no como decoración repetida.
- **Imágenes:** `public/buyer.png` y `public/bringo-traveler.png` (ilustración
  plana en el azul de marca). Con `next/image`.

## 7.4 Textos de la interfaz

Microcopy profesional y convencional (regla de `~/.claude/CLAUDE.md`):

- Títulos, etiquetas y botones **nombran la función o el dato**: «Pedidos»,
  «Nuevo pedido», «Publicar viaje», «Fecha de llegada», «Estado».
- Nada conversacional ni metafórico: no «Bienvenido de vuelta», «Ideas para tu
  próximo pedido», «Pedirlo».
- Descripciones de una línea, solo si aportan información para actuar.
- El mismo verbo en todo el flujo: el botón «Publicar viaje» produce el aviso
  «Viaje publicado».
- Estados en minúscula inicial, sin mayúsculas sostenidas.

## 7.5 Responsive

- Móvil primero; rejillas de formulario a dos columnas desde `sm` (640px).
- Navegación: barra superior en escritorio, barra inferior fija en móvil
  (`AppShell`); en `/admin`, barra lateral en escritorio y panel lateral
  (`Sheet`) en móvil.
- Ninguna fila de acciones puede desbordar a 360px: usa `PageHeader`,
  `FormActions` o `flex-wrap`.
- Tablas: `Table` ya desplaza en horizontal; en móvil valora `ListCard`.

## 8. Tema oscuro

Hay una paleta oscura completa definida en `.dark` de `globals.css`, y
`next-themes` está montado en `providers.tsx`.

**Pero está inalcanzable:** `defaultTheme="light"`, `enableSystem={false}` y **no
hay ningún control que llame a `setTheme`** (el único `useTheme` del código está
en `sonner.tsx`, para que los toasts sigan el tema).

Decisión: es infraestructura lista, no una funcionalidad. Si se activa, hay que
auditar el contraste de la paleta oscura antes.

## 9. Lista de verificación de una pantalla nueva

- [ ] Cero hex inline
- [ ] Titulares con `display-*` / `title-*`, no con `text-*` a mano
- [ ] Cifras con `number-display`
- [ ] CTAs `rounded-full`, cards `rounded-[24px]`, inputs 12px
- [ ] Un solo color de acción (`primary`)
- [ ] Semánticos solo como texto
- [ ] `shadow-none` donde el default de shadcn mete sombra
- [ ] Los cuatro estados: loading (skeleton), empty (con acción), error (por
      `code`), success
- [ ] Contenedor `max-w-[1200px]` y `px-6` en las páginas de ancho completo
- [ ] Toques táctiles de al menos 44px en móvil
- [ ] Sin `className` que repita la altura de `Input` o `SelectTrigger`
- [ ] Cabecera con `PageHeader`; listados con `ListCard`; vacíos con `EmptyState`
- [ ] Revisada a 390px y a 1280px
- [ ] Textos según §7.4
