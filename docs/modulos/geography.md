# Feature: `geography`

Catálogos de países, ciudades y corredores habilitados. Espejo del módulo
`geography` del backend.

Ficheros: `src/features/geography/api.ts`,
`src/features/geography/components/country-select.tsx`.

---

## Endpoints que consume

| Método | Ruta | Acceso | Uso |
|--------|------|--------|-----|
| GET | `/corridors` | Público | Selector de ruta, sección de rutas de la landing |
| GET | `/countries` | Público | País de emisión del documento de identidad en `/registro` y `/verificacion` (`pageSize: 100`) |
| GET | `/countries/:id/cities` | Público | Selector de ciudad de entrega (`pageSize: 100`) |

Para los formularios de encargo y viaje, los países llegan resueltos dentro de
cada corredor (solo se ofrecen países con ruta habilitada). `GET /countries` se
usa únicamente para el documento de identidad, donde el país de emisión no tiene
por qué formar parte de un corredor.

## `CountrySelect`

`components/country-select.tsx`: selector de país sobre `useCountries()`
(`staleTime` 30 min). Envía el `iso2`, muestra el nombre, ordena por nombre y
cubre los cuatro estados (skeleton, error con **Reintentar**, "Sin países
disponibles", lista). Se usa en el registro y en la verificación KYC.

## La decisión que hay que respetar

> **La UI nunca hardcodea corredores.**

El sistema es multi-corredor **por datos**: habilitar España → El Salvador es
insertar una fila en el backend, no tocar código. Si la UI cableara "US → SV", ese
diseño se perdería.

Está bien aplicado: `useCorridors()` alimenta tanto el formulario de creación de
encargo como el de publicación de viaje y la sección de rutas de la landing.

## Esquemas

```ts
countrySchema  = { id, iso2, name }
citySchema     = { id, countryId, name }
corridorSchema = { origin: Country, destination: Country }
```

El corredor trae los países **anidados y resueltos**, no ids: la UI puede mostrar
"Estados Unidos → El Salvador" sin una segunda consulta.

## Uso desde otras features

| Quién | Para qué |
|-------|----------|
| `orders/components/create-order-form.tsx` | Corredor + ciudad de entrega |
| `trips/components/create-trip-form.tsx` | Corredor + ciudad de destino |
| `app/page.tsx` | Sección de rutas disponibles (desde el servidor con `API_URL`, → R-40) |
| `auth/components/register-form.tsx`, `kyc/components/kyc-verification.tsx` | País de emisión del documento (`CountrySelect`) |

## Deuda y riesgos

| Id | Sev | Qué |
|----|-----|-----|
| R-40 | ~~P2~~ | Resuelto el 2026-12-10: la landing usa `API_URL` (URL de servidor, respaldo `NEXT_PUBLIC_API_URL`), comprueba `res.ok` y registra el fallo en el log del servidor. Si falla, la sección muestra "Nuevas rutas" en lugar de romper la página |
| R-34 | P2 | La ciudad de destino se pide en el viaje, pero el backend no la valida ni la usa en la compatibilidad |

**Además, no cubierto por un id:**

- `listCountries` y `listCities` fijan `pageSize: 100` y **descartan la paginación**: un país con más
  de 100 ciudades (o un catálogo de más de 100 países) perdería los restantes en
  silencio. El selector de país del documento depende de que el catálogo esté
  sembrado con los países de emisión admitidos.
- Corredores y ciudades usan `staleTime` de 5 min y países de 30 min; son datos
  casi inmutables y podrían cachearse horas.
- No hay indicación de qué ciudades tienen cobertura real de entrega: se ofrecen
  todas las del país.
- Sin pruebas.

## Pendientes

- [ ] `staleTime` largo (horas) y `gcTime` amplio para los catálogos
- [ ] Paginar `listCities` de verdad, o documentar el tope como decisión
- [x] *2026-12-10* Mapear `CORRIDOR_NOT_ENABLED` (formularios de encargo y viaje)
- [x] *2026-12-10* `useCountries` + `CountrySelect` para el documento de identidad
- [x] *2026-12-10* URL interna de API para la consulta de la landing (→ R-40) y registro del fallo en el servidor
- [ ] Cuando el backend exponga CRUD de corredores, añadir la pantalla en
      administración
