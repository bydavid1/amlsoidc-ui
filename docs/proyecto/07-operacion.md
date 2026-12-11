# 07 — Operación del frontend

---

## 1. Variables de entorno

Las `NEXT_PUBLIC_*` **se compilan dentro del bundle** y son visibles para
cualquier usuario: nunca un secreto. `API_URL` es solo de servidor.

| Variable | Obligatoria | Qué es |
|----------|-------------|--------|
| `NEXT_PUBLIC_API_URL` | Sí en práctica | Base de la API vista desde el navegador, con `/api/v1`. Sin ella, cae a `http://localhost:3006/api/v1` |
| `API_URL` | Sí en contenedores | Base de la API vista desde el servidor de Next (landing). Sin ella se usa `NEXT_PUBLIC_API_URL` (→ R-40) |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | No | Teléfono del botón de soporte; sin ella el botón no se muestra |
| `NEXT_PUBLIC_HUB_ADDRESS` | No | Dirección del hub que se muestra al viajero |

`NEXT_PUBLIC_SANDBOX_SECRET` se eliminó el 2026-12-10 (→ R-01). Si sigue
definida en algún entorno, hay que borrarla y rotar el secreto en el backend.

> **Ninguna variable se valida al arrancar.** Un `NEXT_PUBLIC_API_URL` mal escrito
> no falla en el build: falla en tiempo de ejecución, con errores de red que el
> usuario ve como "no pudimos completar la acción". Conviene añadir una
> comprobación en `providers.tsx` o en un módulo de configuración.

### Variables que faltan

- Un identificador de entorno (`NEXT_PUBLIC_ENV`) para no mostrar superficies de
  sandbox en producción.

## 2. Build

```bash
npm ci
npm run build     # next build
npm run start     # servir el build
```

**El build carga fuentes desde Google Fonts** (`next/font/google` en
`layout.tsx`). En un entorno sin salida a internet **falla**. Alternativas: usar
`next/font/local` con los ficheros de fuente en el repo, o permitir el acceso a
`fonts.googleapis.com` y `fonts.gstatic.com` en el build.

Para verificar cambios sin depender de red (es lo que ejecuta la CI):

```bash
npx tsc --noEmit && npm run lint && npm test
```

## 3. Despliegue

Desde el 2026-12-11 el repo tiene un `Dockerfile` y `next.config.ts` genera la
salida `standalone` (`output: "standalone"`, sin efecto en `next dev`).

### Imagen Docker

Multi-stage sobre Node 22 Alpine: `deps` (`npm ci`) → `build` (`next build`)
→ `runtime` (`.next/standalone` + `.next/static` + `public`, usuario `node`,
`CMD ["node", "server.js"]`, healthcheck sobre `/`).

| Parámetro | Cuándo | Valor |
|-----------|--------|-------|
| `NEXT_PUBLIC_API_URL` | Build arg | Por defecto `/api/v1`: ruta relativa, para UI y API bajo el mismo dominio detrás de un proxy |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP`, `NEXT_PUBLIC_HUB_ADDRESS` | Build arg | Opcionales; vacías por defecto |
| `API_URL` | Ejecución | URL de la API desde el servidor de Next, p. ej. `http://api:3000/api/v1` en la red de Docker (R-40) |

`.dockerignore` deja fuera `.env*` (salvo `.env.local.example`), `.next`,
`node_modules`, `docs` y la configuración de agentes: un `.env.local` del
equipo que construye nunca entra en la imagen.

El build necesita salida a internet (Google Fonts). Durante el build la landing
registra `[landing] GET /api/v1/corridors falló`: no hay API en ese momento, el
error se captura y la página se regenera con datos a los 5 minutos
(`revalidate: 300`).

### Despliegue de demostración

La imagen se usa desde el compose del backend,
[`amlsoidc/deploy/demo/`](https://github.com/bydavid1/amlsoidc/blob/demo/deploy/demo/README.md),
que construye la UI desde este repo (clonado junto al del backend) y la sirve
detrás de Caddy en el mismo dominio que la API (`/api/*` → API, resto → UI).

Verificado el 2026-12-11 en local, sin Docker, con la misma topología: build
`standalone` con `NEXT_PUBLIC_API_URL=/api/v1`, `node server.js` y un proxy
con las reglas del Caddyfile. Funcionaron la landing, el inicio de sesión, la
restauración de sesión, `/comprar` y `/admin/operacion`.

> En Windows con Git Bash, exportar `NEXT_PUBLIC_API_URL=/api/v1` antes de
> `npm run build` la convierte en `C:/Program Files/Git/api/v1` y el cliente
> falla con `Unsupported protocol C:`. Usar `MSYS_NO_PATHCONV=1` o PowerShell.
> No afecta al build de Docker.

### Otras opciones

| Opción | Nota |
|--------|------|
| Plataforma gestionada de Next | Hay que fijar las variables `NEXT_PUBLIC_*` en tiempo de **build**, no de ejecución |
| Export estático | **No es viable**: hay rutas dinámicas y todo el estado de sesión es de cliente, pero la landing es un Server Component con `fetch` |

Recordatorio crítico: **las variables `NEXT_PUBLIC_*` se congelan en el build.**
Cambiar la URL de la API exige un build nuevo, no un reinicio.

`next.config.ts` solo define la salida `standalone` y la caché de desarrollo. Falta como mínimo:

- `images.remotePatterns` para las imágenes de productos que vienen de tiendas
  externas
- cabeceras de seguridad (CSP, `Referrer-Policy`, `X-Content-Type-Options`)

## 4. Dependencia del backend

La UI **no funciona sin la API**. Antes de desplegar hay que confirmar:

- [ ] La API responde en `NEXT_PUBLIC_API_URL`
- [ ] El origen del frontend está en `CORS_ORIGINS` del backend
- [ ] La API corre con `credentials: true` en CORS (ya lo hace)
- [ ] La versión de la API expone los endpoints que esta versión de la UI consume

Si el origen no está en `CORS_ORIGINS`, **todas** las peticiones fallan por CORS y
el usuario ve errores de red genéricos, sin ninguna pista del motivo real.

## 5. Comportamiento en fallo

| Fallo | Qué ve el usuario |
|-------|-------------------|
| API caída | Toast "No pudimos completar la acción"; los 5xx se reintentan dos veces |
| CORS mal configurado | Igual que API caída, sin pista del motivo |
| Refresh inválido o reusado | Sesión cerrada y redirección a `/login` |
| `fetch` de la landing falla | La sección de corredores muestra "Nuevas rutas"; el fallo queda en el log del servidor (`[landing]`) |
| Fuentes no disponibles | Fallback del sistema; el layout se degrada |

## 6. Observabilidad

**No hay ninguna.** Sin captura de errores de cliente, sin Core Web Vitals, sin
telemetría de embudo.

Consecuencia concreta: el registro estuvo caído para el 100% de los usuarios
(→ R-02, resuelto 2026-12-10) y nadie lo detectó por instrumentación.

Lo que ya está listo para aprovecharse: `ApiError` transporta el `requestId` del
backend. Enviarlo a una herramienta de errores permitiría saltar del error del
cliente al log del servidor en un clic.

## 7. Lista de verificación previa a producción

- [x] *2026-12-10* `NEXT_PUBLIC_SANDBOX_SECRET` eliminada; la confirmación
      sandbox es un endpoint autenticado (→ R-01)
- [ ] Indicador de entorno que impida servir `/comprar/[orderId]/pago-sandbox`
      en producción
- [x] *2026-12-10* Registro funcionando de punta a punta (→ R-02). Sin e2e
- [x] *2026-12-10* Copy de la landing acorde al modelo vigente (→ R-27)
- [ ] `API_URL` definida con la URL interna de la API
- [ ] `NEXT_PUBLIC_API_URL` apuntando a la API de producción por HTTPS
- [ ] Origen del frontend en `CORS_ORIGINS` del backend
- [ ] Auditoría de que ninguna `NEXT_PUBLIC_*` contenga algo sensible
- [ ] Cabeceras de seguridad e `images.remotePatterns` en `next.config.ts`
- [ ] Fuentes resueltas sin depender de red en el build
- [ ] Captura de errores de cliente con el `requestId`
- [x] Pantalla de KYC del viajero y mensaje de `KYC_REQUIRED` (→ FE-E4)
- [x] *2026-12-10* CI con lint, tipos y pruebas unitarias
- [ ] Al menos las pruebas e2e de los flujos principales (→ R-38)
