"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { AlertCircle, BadgeCheck, Clock, RotateCcw, XCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

function StatusBanner({
  icon: Icon,
  tone,
  title,
  description,
}: {
  icon: typeof Clock;
  tone: "progress" | "success" | "danger";
  title: string;
  description: string;
}) {
  const toneClass = {
    progress: "border-primary/25 bg-primary/5 text-primary",
    success: "border-semantic-up/25 bg-semantic-up/5 text-semantic-up",
    danger: "border-semantic-down/25 bg-semantic-down/5 text-semantic-down",
  }[tone];

  return (
    <Card className={`rounded-[24px] shadow-none ${toneClass}`}>
      <CardContent className="flex items-start gap-4 px-8 py-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background">
          <Icon className="size-5" />
        </span>
        <div>
          <p className="title-md text-ink">{title}</p>
          <p className="body-sm text-body-text">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

type SubmissionMode = "first" | "after-rejection" | "retry";

const SUBMISSION_TITLES: Record<SubmissionMode, string> = {
  first: "Verificación de identidad",
  "after-rejection": "Nueva verificación",
  retry: "Reenvío de verificación",
};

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
    <Card className="rounded-[24px] border-hairline shadow-none">
      <CardContent className="space-y-6 p-8">
        <div>
          <h2 className="title-md text-ink">{SUBMISSION_TITLES[mode]}</h2>
          <p className="body-sm text-body-text">
            Documento de identidad y selfie. Requerido para reclamar el primer encargo.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="kyc-country">País de emisión</Label>
            <CountrySelect
              id="kyc-country"
              value={countryIso2}
              onChange={setCountryIso2}
              className="h-11 rounded-full"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="kyc-type">Tipo de documento</Label>
            <Select value={type} onValueChange={(v) => setType(v as IdentityDocumentType)}>
              <SelectTrigger id="kyc-type" className="h-11 w-full rounded-full">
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
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="kyc-number">Número de documento</Label>
          <Input
            id="kyc-number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Número como aparece en el documento"
            maxLength={64}
            className="h-11 rounded-full"
          />
        </div>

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

        <Button
          className="h-12 w-full rounded-full font-semibold"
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
          {submit.isPending ? "Enviando…" : mode === "retry" ? "Reenviar verificación" : "Enviar verificación"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function KycVerification() {
  const query = useMyKycCase();

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64 rounded-full" />
        <Skeleton className="h-40 w-full rounded-[24px]" />
      </div>
    );
  }

  if (query.isError) {
    // sin estado del expediente no se ofrece el formulario: podría existir uno activo
    return (
      <div className="space-y-6">
        <h1 className="display-sm text-ink">Verificación de identidad</h1>
        <StatusBanner
          icon={AlertCircle}
          tone="danger"
          title="Estado no disponible"
          description="No se pudo cargar el estado de la verificación."
        />
        <Button variant="secondary" className="rounded-full" onClick={() => void query.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  }

  const kycCase = query.data ?? null;
  const lastDecision = kycCase?.manualDecisions[0] ?? null;

  return (
    <div className="space-y-6">
      <h1 className="display-sm text-ink">Verificación de identidad</h1>

      {kycCase?.status === "SUBMITTED" || kycCase?.status === "IN_REVIEW" ? (
        <StatusBanner
          icon={Clock}
          tone="progress"
          title="Verificación en revisión"
          description={`Enviada el ${format(new Date(kycCase.submittedAt), "d 'de' MMMM", { locale: es })}. Recibirás una notificación con el resultado.`}
        />
      ) : kycCase?.status === "APPROVED" ? (
        <StatusBanner
          icon={BadgeCheck}
          tone="success"
          title="Verificación aprobada"
          description="Tu cuenta está habilitada para reclamar encargos."
        />
      ) : kycCase?.status === "RETRY_REQUESTED" ? (
        // la API acepta el reenvío sobre el mismo expediente y lo devuelve a SUBMITTED
        <div className="space-y-4">
          <StatusBanner
            icon={RotateCcw}
            tone="danger"
            title="Reenvío solicitado"
            description={`Motivo: ${lastDecision?.reason ?? "documentación incompleta o ilegible."}`}
          />
          <SubmissionForm mode="retry" />
        </div>
      ) : (
        <>
          {kycCase?.status === "REJECTED" && (
            <StatusBanner
              icon={XCircle}
              tone="danger"
              title="Verificación rechazada"
              description={`Motivo: ${lastDecision?.reason ?? "no especificado."}`}
            />
          )}
          <SubmissionForm mode={kycCase?.status === "REJECTED" ? "after-rejection" : "first"} />
        </>
      )}
    </div>
  );
}
