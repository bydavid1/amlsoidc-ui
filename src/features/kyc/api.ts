"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { apiGet, apiPost } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";

import { IDENTITY_DOCUMENT_TYPES, IdentityDocumentType } from "./document-types";

export { DOCUMENT_TYPE_OPTIONS, IDENTITY_DOCUMENT_TYPES } from "./document-types";
export type { IdentityDocumentType } from "./document-types";

const identityDocumentTypeSchema = z.enum(IDENTITY_DOCUMENT_TYPES);

const kycArtifactSchema = z.object({
  id: z.string(),
  type: z.enum(["DOCUMENT_FRONT", "DOCUMENT_BACK", "SELFIE", "OTHER"]),
  mimeType: z.string(),
  sizeBytes: z.coerce.number(),
  uploadedAt: z.string(),
});

const kycDecisionSchema = z.object({
  id: z.string(),
  decision: z.enum(["APPROVE", "REJECT", "REQUEST_RETRY"]),
  reason: z.string(),
  decidedAt: z.string(),
});

export const myKycCaseSchema = z.object({
  id: z.string(),
  status: z.enum(["SUBMITTED", "IN_REVIEW", "APPROVED", "REJECTED", "RETRY_REQUESTED"]),
  documentCountryIso2: z.string(),
  documentType: identityDocumentTypeSchema,
  submittedAt: z.string(),
  reviewedAt: z.string().nullable(),
  artifacts: z.array(kycArtifactSchema),
  manualDecisions: z.array(kycDecisionSchema),
});
export type MyKycCase = z.infer<typeof myKycCaseSchema>;

const ACTIVE_STATUSES = new Set(["SUBMITTED", "IN_REVIEW", "RETRY_REQUESTED"]);

/** Mientras el caso siga activo, refresca solo para reflejar la decisión del admin apenas llegue. */
export function useMyKycCase() {
  return useQuery({
    queryKey: ["kyc", "me"],
    queryFn: async () => {
      const data = await apiGet<unknown>("/kyc/traveler/cases/me");
      return data ? myKycCaseSchema.parse(data) : null;
    },
    refetchInterval: (query) =>
      query.state.data && ACTIVE_STATUSES.has(query.state.data.status) ? 15_000 : false,
  });
}

/**
 * Artefacto del expediente. `storageKey` debe provenir de un `POST /uploads`
 * hecho por el mismo usuario (R-17); `mimeType`, `sizeBytes` y `checksumSha256`
 * son opcionales: la API usa los metadatos que guardó al subir el archivo.
 */
export interface SubmitKycArtifact {
  type: "DOCUMENT_FRONT" | "DOCUMENT_BACK" | "SELFIE" | "OTHER";
  storageKey: string;
  mimeType?: string;
  sizeBytes?: number;
  checksumSha256?: string;
}

/** La API admite de 1 a 6 artefactos por envío (R-16). */
export const KYC_MAX_ARTIFACTS = 6;

/** Códigos de error del envío de KYC → mensaje para el viajero. */
const SUBMIT_KYC_ERROR_MESSAGES: Record<string, string> = {
  ACTIVE_KYC_CASE_EXISTS: "Ya existe una verificación en curso.",
  KYC_ARTIFACT_NOT_FOUND:
    "Uno de los archivos no está disponible. Vuelve a subir el documento y la selfie.",
  KYC_ARTIFACTS_REQUIRED: "Se requieren la foto del documento y la selfie.",
  BLOCKED_DOCUMENT: "Este documento de identidad no está habilitado. Contacta a soporte.",
  DOCUMENT_INVALID: "Documento no válido. Verifica el país, el tipo y el número.",
  TRAVELER_PROFILE_REQUIRED: "Activa el perfil de viajero para enviar la verificación.",
};

/**
 * Alta del expediente. Si el expediente propio está en RETRY_REQUESTED, la misma
 * llamada lo reenvía: la API reutiliza el expediente y lo devuelve a SUBMITTED.
 */
export function useSubmitKycCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      document: { countryIso2: string; type: IdentityDocumentType; number: string };
      artifacts: SubmitKycArtifact[];
    }) => apiPost("/kyc/traveler/cases", vars),
    onSuccess: () => {
      toast.success("Verificación enviada para revisión.");
      void queryClient.invalidateQueries({ queryKey: ["kyc", "me"] });
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const message = SUBMIT_KYC_ERROR_MESSAGES[error.code];
        if (message) {
          toast.error(message);
          void queryClient.invalidateQueries({ queryKey: ["kyc", "me"] });
          return;
        }
        if (error.code === "VALIDATION_ERROR") {
          toast.error("Datos de verificación no válidos. Revisa el documento y los archivos.");
          return;
        }
      }
      toast.error("No se pudo enviar la verificación.");
    },
  });
}
