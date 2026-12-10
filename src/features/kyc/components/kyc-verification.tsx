"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BadgeCheck, Camera, Clock, IdCard, Plane, RotateCcw, Send, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { FormActions, FormSection } from "@/components/layout/form-section";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CountrySelect } from "@/features/geography/components/country-select";
import {
  DOCUMENT_TYPE_OPTIONS,
  IdentityDocumentType,
  useMyKycCase,
  useSubmitKycCase,
} from "@/features/kyc/api";
import { normalizeDocumentNumber } from "@/features/kyc/document-types";
import { UploadedFile } from "@/features/uploads/api";
import { DocumentUploadField } from "./document-upload-field";
import { KycStatusCard } from "./kyc-steps";

type SubmissionMode = "first" | "after-rejection" | "retry";

function SubmissionForm({ mode }: { mode: SubmissionMode }) {
  const [countryIso2, setCountryIso2] = useState("");
  const [type, setType] = useState<IdentityDocumentType | "">("");
  const [number, setNumber] = useState("");
  const [documentFront, setDocumentFront] = useState<UploadedFile | null>(null);
  const [selfie, setSelfie] = useState<UploadedFile | null>(null);
  const submit = useSubmitKycCase();

  const canSubmit =
    /^[A-Z]{2}$/.test(countryIso2) &&
    type !== "" &&
    normalizeDocumentNumber(number).length >= 3 &&
    number.trim().length <= 64 &&
    documentFront !== null &&
    selfie !== null;

  return (
    <div className="space-y-6">
      <FormSection title="Documento de identidad" icon={IdCard}>
        <div className="grid content-start gap-2">
          <Label htmlFor="kyc-country">País de emisión</Label>
          <CountrySelect id="kyc-country" value={countryIso2} onChange={setCountryIso2} />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor="kyc-type">Tipo de documento</Label>
          <Select value={type} onValueChange={(v) => setType(v as IdentityDocumentType)}>
            <SelectTrigger id="kyc-type">
              <SelectValue placeholder="Seleccionar tipo" />
            </SelectTrigger>
            <SelectContent>
              {DOCUMENT_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid content-start gap-2 sm:col-span-2">
          <Label htmlFor="kyc-number">Número de documento</Label>
          <Input
            id="kyc-number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            maxLength={64}
            autoComplete="off"
            aria-describedby="kyc-number-hint"
          />
          <p id="kyc-number-hint" className="caption text-muted-foreground">
            Tal como aparece en el documento.
          </p>
        </div>
      </FormSection>

      <FormSection title="Fotografías" icon={Camera}>
        <DocumentUploadField
          label="Foto del documento"
          hint="Cara frontal, con el número legible."
          capture="environment"
          value={documentFront}
          onChange={setDocumentFront}
        />
        <DocumentUploadField
          label="Selfie"
          hint="Rostro de frente, con buena iluminación."
          capture="user"
          value={selfie}
          onChange={setSelfie}
        />
      </FormSection>

      <FormActions>
        <Button
          size="lg"
          disabled={!canSubmit || submit.isPending}
          onClick={() => {
            if (!documentFront || !selfie || type === "") return;
            submit.mutate({
              document: { countryIso2, type, number: number.trim() },
              artifacts: [
                {
                  type: "DOCUMENT_FRONT",
                  storageKey: documentFront.storageKey,
                  mimeType: documentFront.mimeType,
                  sizeBytes: documentFront.sizeBytes,
                  checksumSha256: documentFront.checksumSha256,
                },
                {
                  type: "SELFIE",
                  storageKey: selfie.storageKey,
                  mimeType: selfie.mimeType,
                  sizeBytes: selfie.sizeBytes,
                  checksumSha256: selfie.checksumSha256,
                },
              ],
            });
          }}
        >
          <Send aria-hidden />
          {submit.isPending ? "Enviando…" : mode === "retry" ? "Reenviar verificación" : "Enviar verificación"}
        </Button>
      </FormActions>
    </div>
  );
}

export function KycVerification() {
  const query = useMyKycCase();

  if (query.isLoading) {
    return (
      <div aria-busy aria-label="Cargando" className="space-y-6">
        <Skeleton className="h-40 w-full rounded-[24px]" />
        <Skeleton className="h-64 w-full rounded-[24px]" />
      </div>
    );
  }

  if (query.isError) {
    // sin estado del expediente no se ofrece el formulario: podría existir uno activo
    return (
      <ErrorState
        title="No se pudo cargar el estado de la verificación"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const kycCase = query.data ?? null;
  const lastDecision = kycCase?.manualDecisions[0] ?? null;
  const status = kycCase?.status ?? "NONE";

  return (
    <div className="space-y-6">
      <KycStatusCard status={status} />

      {kycCase?.status === "SUBMITTED" || kycCase?.status === "IN_REVIEW" ? (
        <Alert variant="info">
          <Clock aria-hidden />
          <AlertTitle>Verificación en revisión</AlertTitle>
          <AlertDescription>
            Enviada el {format(new Date(kycCase.submittedAt), "d 'de' MMMM yyyy", { locale: es })}. Recibirás una
            notificación con el resultado.
          </AlertDescription>
        </Alert>
      ) : kycCase?.status === "APPROVED" ? (
        <>
          <Alert variant="success">
            <BadgeCheck aria-hidden />
            <AlertTitle>Verificación aprobada</AlertTitle>
            <AlertDescription>Tu cuenta está habilitada para reclamar encargos.</AlertDescription>
          </Alert>
          <Button asChild variant="outline">
            <Link href="/viajar">
              <Plane aria-hidden /> Ver mis viajes
            </Link>
          </Button>
        </>
      ) : kycCase?.status === "RETRY_REQUESTED" ? (
        // la API acepta el reenvío sobre el mismo expediente y lo devuelve a SUBMITTED
        <>
          <Alert variant="warning">
            <RotateCcw aria-hidden />
            <AlertTitle>Reenvío solicitado</AlertTitle>
            <AlertDescription>
              Motivo: {lastDecision?.reason ?? "documentación incompleta o ilegible."}
            </AlertDescription>
          </Alert>
          <SubmissionForm mode="retry" />
        </>
      ) : (
        <>
          {kycCase?.status === "REJECTED" && (
            <Alert variant="error">
              <XCircle aria-hidden />
              <AlertTitle>Verificación rechazada</AlertTitle>
              <AlertDescription>
                Motivo: {lastDecision?.reason ?? "no especificado."} Envía una nueva verificación con
                los datos corregidos.
              </AlertDescription>
            </Alert>
          )}
          <SubmissionForm mode={kycCase?.status === "REJECTED" ? "after-rejection" : "first"} />
        </>
      )}
    </div>
  );
}
