@AGENTS.md

---

# Notas específicas para Claude Code

## Índice de documentación

- **Negocio y glosario:** [`docs/plataforma/00-plataforma.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/00-plataforma.md)
- **Contrato con la API:** [`docs/plataforma/01-integracion.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/01-integracion.md) — envelope, errores, endpoints, variables
- **Riesgos abiertos (ids `R-nn`):** [`docs/plataforma/02-riesgos.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/02-riesgos.md)
- **Historia y decisiones revertidas:** [`docs/plataforma/04-historia.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/04-historia.md)
- **Documentación de este repo:** [`docs/README.md`](docs/README.md)
- **Estado real, pantalla por pantalla:** [`docs/proyecto/01-estado-actual.md`](docs/proyecto/01-estado-actual.md)
- **Ficha del módulo que vas a tocar:** [`docs/modulos/`](docs/modulos/)
- **Design system:** [`docs/proyecto/06-design-system.md`](docs/proyecto/06-design-system.md) y [`docs/DESIGN-coinbase.md`](docs/DESIGN-coinbase.md)

## Equipo de agentes de este repo

Definidos en `.claude/agents/`, con sus skills en `.claude/skills/`. Tabla
completa y flujo de trabajo en [`.claude/README.md`](.claude/README.md).

| Situación | Agente |
|-----------|--------|
| Tarea ambigua, que cruza pantallas o toca varias features | `frontend-lead` |
| Implementar una pantalla, una feature, un hook | `nextjs-developer` |
| Colores, tipografía, radios, componentes, layout | `design-system-guardian` |
| Un endpoint nuevo, un esquema Zod, un código de error sin mapear | `api-contract-sync` |
| Accesibilidad, estados de pantalla, copy, flujo de usuario | `ux-a11y-reviewer` |
| Revisar un cambio ya escrito | `frontend-reviewer` |

## Reglas de trabajo en este repo

1. **Cero lógica de negocio en el cliente.** La máquina de estados vive en el
   backend. Un `409` no es un bug: es el estado que cambió.
2. **Lee la ficha del módulo antes de editarlo.** `docs/modulos/<modulo>.md`
   documenta endpoints, hooks, errores manejados y deuda conocida.
3. **Verifica antes de afirmar.** `npx tsc --noEmit && npm run lint && npm test`.
   `npm run build` falla sin salida a internet (fuentes remotas), así que no lo
   uses como comprobación. Si no puedes ejecutar nada, **dilo explícitamente**.
4. **Actualiza la documentación en el mismo cambio:** ficha del módulo y
   `01-estado-actual.md`.
5. **Los ids de riesgo son estables.** Si cierras uno, márcalo `Cerrado` con fecha
   en `../docs/02-riesgos.md`; no borres la entrada.
6. **No commitear ni empujar** sin que se te pida.

## Trampas concretas de este código

| Trampa | Detalle |
|--------|---------|
| Secreto en `NEXT_PUBLIC_*` | Acaba en el bundle. Ya pasó (→ R-01, resuelto 2026-12-10) |
| `fetch` o `axios` directo | Te saltas envelope, refresh y manejo de errores. Todo va por `lib/api/client` |
| Tratar un `409` como bug | Avisa e **invalida**; no reintentes |
| Dar por hecho que un listado de la UI muestra todo | El backend pagina con `meta.nextCursor` (R-06/R-45) y la UI carga más páginas en todos los listados desde el 2026-12-10. Excepción: el descubrimiento de encargos tiene un tope fijo de 50 en la API. Los filtros de cliente (p. ej. `/admin/operacion`) solo ven lo cargado |
| Reenviar un refresh token ya consumido | Rotación condicional (R-21): `401 REFRESH_TOKEN_REUSED` y sesión cerrada. Toda rotación pasa por `refreshOnce()` y el lock entre pestañas |
| Copiar límites de formulario "a ojo" | Deben ser los del DTO del backend |
| No mapear `details` de `VALIDATION_ERROR` | Es lo que hizo invisible R-02 |
| Hex inline | Rompe el design system. `npm run lint` lo detecta (valores arbitrarios, `fill`/`stroke`, estilos en línea), pero no detecta un token mal elegido |
| `NEXT_PUBLIC_API_URL` desde un Server Component | Es una URL de navegador; en el servidor usa `API_URL` (→ R-40) |
| Duplicar la máquina de estados | `order-status.ts` es un espejo, no la autoridad; si cambias un helper, cambia `order-status.test.ts` |
| Gatear una ruta de `/admin` sin registrarla | El rol de cada sección vive en `ADMIN_SECTIONS` (`features/admin/access.ts`): barra lateral, guard y tarjetas de Inicio leen de ahí. Usa el rol del `@Roles(...)` del backend |
| Seguir un texto de la UI como especificación | El copy se corrigió (R-27), pero la autoridad es `docs/plataforma/00-plataforma.md` |
| Seguir `docs/PLAN.md` como especificación | Parcialmente vigente; excluía el Admin, que existe |
| Editar un componente de `components/ui/` | Es código generado de shadcn, pero **alineado a mano con los tokens** el 2026-12-10 (alturas, radios, texto): si lo regeneras, reaplica las medidas de `06-design-system.md` §7.1 |
| Pasar `h-12`, `w-full` o `rounded-[12px]` a `Input`/`SelectTrigger` | Ya los traen. Una altura por `data-[size]` gana en especificidad a un `h-*` por `className`: así se vieron los selects delgados junto a inputs altos |
| Montar una pantalla sin los componentes de composición | `PageHeader`, `FormSection`, `ListCard`, `EmptyState`, `ErrorState` (ver `06-design-system.md` §7.2) |

## Huecos abiertos que hay que tener presentes

- **Descubrimiento de encargos.** La API devuelve un tope de 50 sin cursor ni
  orden; la UI ordena en cliente lo recibido (propuesta P-09 en
  `docs/proyecto/08-decisiones-de-producto.md`).
- **Sin e2e.** El registro (R-02) y el gate de KYC (FE-E4) se resolvieron el
  2026-12-10, pero ningún flujo principal tiene prueba de punta a punta.

## Estado de las pruebas

Vitest 3, entorno `node` (`vitest.config.mts`), ficheros `src/**/*.test.ts`:
173 pruebas en 23 ficheros (lista en `docs/proyecto/01-estado-actual.md` §Pruebas).
Solo funciones puras: si la lógica que cambias está en un componente, sácala a un
módulo sin React para poder probarla.

No hay Testing Library ni e2e. La CI (`.github/workflows/ci.yml`) ejecuta lint,
tipos y pruebas. Para el resto, la única forma de saber que no rompiste nada es
leer los consumidores.
