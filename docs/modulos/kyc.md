# Feature: `kyc` (+ `uploads`)

Verificación de identidad del viajero. Espejo del módulo `kyc` del backend; la
subida de archivos usa `features/uploads`. La revisión por Operaciones vive en
[admin.md](admin.md) (`/admin/kyc`).

Ficheros: `src/features/kyc/**`, `src/features/uploads/**`,
`src/app/(app)/verificacion/page.tsx`.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `document-types.ts` | `IDENTITY_DOCUMENT_TYPES` (`DUI`, `PASSPORT`, `DRIVER_LICENSE`, `NATIONAL_ID`), `DOCUMENT_TYPE_OPTIONS`, `normalizeDocumentNumber()`. Sin React: lo usan el registro, KYC, administración y las pruebas |
| `api.ts` | `myKycCaseSchema`, `useMyKycCase`, `useSubmitKycCase`, `SubmitKycArtifact`, `KYC_MAX_ARTIFACTS` |
| `components/kyc-verification.tsx` | Pantalla `/verificacion`: estado del expediente y formulario de envío / reenvío |
| `components/document-upload-field.tsx` | Zona de carga (clic o arrastrar y soltar) sobre `useUploadFile`: formato y tamaño aceptados, vista previa local del archivo subido |
| `components/kyc-steps.tsx` | `KycStatusCard`: estado del expediente con ilustración y pasos Envío → Revisión → Resultado |
| `claim-notice.ts` (+ `.test.ts`) | `kycClaimNotice`: decide el aviso preventivo del gate del primer reclamo. Sin React |
| `components/kyc-claim-notice.tsx` | `KycClaimNotice`: `Alert` en `/viajar` y en los encargos de un viaje publicado |
| `features/uploads/api.ts` | `useUploadFile` → `POST /uploads` (`multipart/form-data` vía `apiUpload`) |
| `features/uploads/limits.ts` (+ `.test.ts`) | `UPLOAD_MAX_FILE_SIZE_BYTES` (espejo de `UPLOADS_MAX_FILE_SIZE_BYTES`), tipos admitidos, `validateUploadFile`, `formatFileSize` (unidades decimales), `uploadErrorMessage` |

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/kyc/traveler/cases/me` | Expediente propio o `null` |
| POST | `/kyc/traveler/cases` | Alta del expediente; con el expediente en `RETRY_REQUESTED`, lo reenvía (la API lo reutiliza y lo devuelve a `SUBMITTED`) |
| POST | `/uploads` | Devuelve `storageKey`, `mimeType`, `sizeBytes` |

Cuerpo del envío:

```ts
{
  document: { countryIso2, type, number },
  artifacts: [{ type: "DOCUMENT_FRONT" | "DOCUMENT_BACK" | "SELFIE" | "OTHER",
                storageKey, mimeType?, sizeBytes?, checksumSha256? }]   // 1–6
}
```

- `storageKey` tiene que venir de un `POST /uploads` del **mismo usuario**; si
  no, `422 KYC_ARTIFACT_NOT_FOUND` (R-17).
- `mimeType`, `sizeBytes` y `checksumSha256` son opcionales: la API usa los
  metadatos guardados al subir (R-16).
- De 1 a 6 artefactos (`KYC_MAX_ARTIFACTS`). La pantalla envía anverso del
  documento y selfie.

## Estados de la pantalla

| Estado del expediente | Qué ve el viajero |
|-----------------------|-------------------|
| Cargando | Skeleton |
| Error de carga | "No se pudo cargar el estado de la verificación" con **Reintentar**. No se ofrece el formulario, porque podría existir un expediente activo |
| Sin expediente | Formulario en dos secciones: "Documento de identidad" y "Fotografías" |
| `SUBMITTED`, `IN_REVIEW` | "Verificación en revisión" con fecha de envío (polling cada 15 s) |
| `APPROVED` | "Verificación aprobada" |
| `RETRY_REQUESTED` | "Reenvío solicitado" con el motivo de la última decisión y el formulario en modo reenvío ("Reenviar verificación") |
| `REJECTED` | "Verificación rechazada" con el motivo y el formulario para una nueva verificación |

El país de emisión se elige con `CountrySelect` (catálogo `GET /countries`); el
número se valida con `normalizeDocumentNumber` (al menos 3 caracteres
alfanuméricos), igual que el backend.

## Errores manejados

| `code` | Tratamiento |
|--------|-------------|
| `ACTIVE_KYC_CASE_EXISTS` | Ya existe una verificación en curso; invalida `["kyc", "me"]` |
| `KYC_ARTIFACT_NOT_FOUND` | Volver a subir el documento y la selfie |
| `KYC_ARTIFACTS_REQUIRED` | Se requieren foto del documento y selfie |
| `BLOCKED_DOCUMENT` | Documento no habilitado; contactar a soporte |
| `DOCUMENT_INVALID` | Verificar país, tipo y número |
| `TRAVELER_PROFILE_REQUIRED` | Activar el perfil de viajero |
| `VALIDATION_ERROR` | Toast de datos no válidos |
| `FILE_TOO_LARGE` (y `413` del límite duro de multer) | «El archivo pesa X MB y el máximo es 10 MB. Usa una imagen de menor resolución o comprímela.» |
| `UNSUPPORTED_FILE_TYPE`, `FILE_REQUIRED` | En la subida (`uploadErrorMessage`) |

Tras un envío correcto se invalida `["kyc", "me"]`.

## Límite de subida (2026-12-10)

`features/uploads/limits.ts` centraliza el límite: `UPLOAD_MAX_FILE_SIZE_BYTES =
10_000_000`, espejo de `UPLOADS_MAX_FILE_SIZE_BYTES` de la API (valor por defecto
en `env.validation.ts`, comprobación `size > max` en `UploadsService.upload`). La
zona de carga valida formato y tamaño **antes** de subir y muestra el texto
«JPEG, PNG o WEBP · Máx. 10 MB» generado desde la constante. Los tamaños se
muestran en unidades decimales, las mismas del límite. Si un entorno cambia la
variable, hay que cambiar la constante; la API sigue siendo la autoridad
(`422 FILE_TOO_LARGE`).

## Integración con el reclamo

`403 KYC_REQUIRED` al reclamar el primer encargo muestra un toast con la acción
**Verificar identidad** → `/verificacion` (ver [assignments.md](assignments.md)).
La pestaña **Verificación** del espacio de viajar da acceso permanente.

### Aviso preventivo (2026-12-10)

`KycClaimNotice` se muestra en `/viajar` y en `/viajar/[tripId]/encargos` (solo
con el viaje publicado) cuando se cumplen las dos condiciones del gate del
backend (`KycService.assertTravelerCanClaimFirstAssignment`): el expediente no
está `APPROVED` y el viajero no tiene ninguna asignación `ACCEPTED`.

| Expediente | Aviso |
|------------|-------|
| Sin expediente | «Verificación de identidad pendiente» + **Verificar identidad** |
| `RETRY_REQUESTED` | «Reenvío de verificación solicitado» + **Verificar identidad** |
| `REJECTED` | «Verificación de identidad rechazada» + **Verificar identidad** |
| `SUBMITTED`, `IN_REVIEW` | «Verificación en revisión», sin acción |

No bloquea nada y no aparece mientras carga, si falla una consulta o si quedan
páginas de `/assignments` sin cargar (no se puede afirmar que sea el primer
reclamo). El backend sigue respondiendo `403 KYC_REQUIRED`.

## Deuda

- El estado del expediente no se muestra en `/cuenta`.
- Solo se envían anverso y selfie; el reverso (`DOCUMENT_BACK`) no se pide.
- El límite de subida del cliente es una copia de `UPLOADS_MAX_FILE_SIZE_BYTES`:
  si un entorno lo cambia, hay que cambiar `UPLOAD_MAX_FILE_SIZE_BYTES`. Una
  alternativa sin copia sería exponer el límite en la API (propuesta).
- Sin pruebas de componentes ni e2e del envío.

## Pendientes

- [x] *2026-12-10* Reenvío sobre el expediente en `RETRY_REQUESTED` con el motivo visible
- [x] *2026-12-10* Artefactos con `storageKey` propio y metadatos opcionales (R-16, R-17)
- [x] *2026-12-10* Estado de error con reintento
- [ ] Estado del expediente en `/cuenta`
- [x] *2026-12-10* Aviso de KYC pendiente en el espacio de viajar (`KycClaimNotice`)
- [x] *2026-12-10* Límite de subida centralizado y validado antes de subir
- [ ] Decidir si se pide el reverso del documento
- [ ] e2e: envío del expediente y decisión desde administración
