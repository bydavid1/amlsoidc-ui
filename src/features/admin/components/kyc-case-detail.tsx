"use client";

import {
  CircleCheck,
  CircleX,
  FileText,
  Gauge,
  Gavel,
  History,
  IdCard,
  Images,
  Info,
  RotateCcw,
  ScanFace,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile, type IconTileTone } from "@/components/feedback/icon-tile";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useDecideKycCase, useKycArtifactViewUrl, useKycCase } from "@/features/admin/api";
import {
  artifactTypeLabel,
  documentTypeLabel,
  formatBytes,
  kycDecisionLabel,
} from "@/features/admin/kyc-format";
import { ApiError } from "@/lib/api/types";
import { formatDateTime, personLabel } from "./admin-format";
import { KycStatusBadge, SectionCard } from "./admin-ui";
import { CopyableValue } from "./copy-button";

/** Estados que admiten decisión. APPROVED y REJECTED son finales: la API responde 409 (R-18). */
const ACTIVE_STATUSES = ["SUBMITTED", "IN_REVIEW", "RETRY_REQUESTED"];

const BACK = { href: "/admin/kyc", label: "Verificación KYC" };

const DECISION_ICONS: Record<string, { icon: LucideIcon; tone: IconTileTone }> = {
  APPROVE: { icon: CircleCheck, tone: "success" },
  REJECT: { icon: CircleX, tone: "danger" },
  REQUEST_RETRY: { icon: RotateCcw, tone: "warning" },
};

function DecisionDialog({
  caseId,
  decision,
  label,
  confirmLabel,
  triggerVariant,
}: {
  caseId: string;
  decision: "APPROVE" | "REJECT" | "REQUEST_RETRY";
  label: string;
  confirmLabel: string;
  triggerVariant: "default" | "destructive" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const decide = useDecideKycCase();

  const trimmed = reason.trim();
  const disabled = decide.isPending || trimmed.length < 5 || trimmed.length > 500;
  const fieldId = `kyc-reason-${decision}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant={triggerVariant}>{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{confirmLabel}</DialogTitle>
          <DialogDescription>El motivo queda registrado en el expediente.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor={fieldId}>Motivo</Label>
          <Textarea
            id={fieldId}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            aria-describedby={`${fieldId}-hint`}
          />
          <p id={`${fieldId}-hint`} className="caption flex justify-between gap-3 text-body-text">
            <span>Entre 5 y 500 caracteres.</span>
            <span className="number-display text-xs">{trimmed.length}/500</span>
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            variant={triggerVariant === "outline" ? "default" : triggerVariant}
            disabled={disabled}
            onClick={() =>
              decide.mutate(
                { caseId, decision, reason: trimmed },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {decide.isPending ? "Guardando…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ArtifactCard({
  caseId,
  artifact,
}: {
  caseId: string;
  artifact: {
    id: string;
    type: string;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
  };
}) {
  const [show, setShow] = useState(false);
  const viewUrl = useKycArtifactViewUrl(caseId, artifact.id, show);
  const label = artifactTypeLabel(artifact.type);

  return (
    <div className="flex flex-col gap-4 rounded-[16px] border border-hairline p-4">
      <div className="flex items-center gap-3">
        <IconTile icon={artifact.type === "SELFIE" ? ScanFace : FileText} size="sm" tone="neutral" />
        <div className="min-w-0">
          <p className="title-sm text-ink">{label}</p>
          <p className="caption text-body-text">
            {artifact.mimeType} · {formatBytes(artifact.sizeBytes)}
          </p>
        </div>
      </div>

      {show ? (
        viewUrl.isLoading ? (
          <Skeleton className="h-56 w-full rounded-[12px]" />
        ) : viewUrl.isError || !viewUrl.data ? (
          <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-[12px] bg-surface-soft px-4 text-center">
            <p className="body-sm text-body-text">No se pudo cargar la imagen.</p>
            <Button size="sm" variant="outline" onClick={() => void viewUrl.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="h-56 overflow-hidden rounded-[12px] border border-hairline bg-surface-soft">
            {/* eslint-disable-next-line @next/next/no-img-element -- link firmado de corta vida, no sirve como asset de next/image */}
            <img src={viewUrl.data.url} alt={label} className="h-full w-full object-contain" />
          </div>
        )
      ) : (
        <Button size="sm" variant="secondary" className="self-start" onClick={() => setShow(true)}>
          <Images aria-hidden /> Ver imagen
        </Button>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <PageContainer size="medium">
      <div aria-busy aria-label="Cargando" className="space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-9 w-2/3 max-w-sm" />
          <Skeleton className="h-5 w-56" />
        </div>
        <Skeleton className="h-32 w-full rounded-[24px]" />
        <Skeleton className="h-64 w-full rounded-[24px]" />
      </div>
    </PageContainer>
  );
}

export function KycCaseDetail({ caseId }: { caseId: string }) {
  const query = useKycCase(caseId);
  const kycCase = query.data;

  if (query.isLoading) {
    return <DetailSkeleton />;
  }

  if (query.isError || !kycCase) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <PageContainer size="medium">
        <PageHeader back={BACK} title="Expediente KYC" />
        {notFound || !query.isError ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Expediente no encontrado"
            description="El expediente no existe o fue eliminado."
            action={
              <Button asChild variant="outline">
                <Link href={BACK.href}>Ver cola de KYC</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState title="No se pudo cargar el expediente" error={query.error} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const canDecide = ACTIVE_STATUSES.includes(kycCase.status);
  const traveler = kycCase.travelerProfile.user;

  return (
    <PageContainer size="medium">
      <PageHeader
        back={BACK}
        title={personLabel(traveler.firstName, traveler.email)}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <KycStatusBadge status={kycCase.status} />
            <CopyableValue value={traveler.email} label="correo del viajero" />
          </span>
        }
        actions={
          <Button asChild variant="outline">
            <Link href={`/admin/viajeros/${kycCase.travelerProfileId}`}>
              <Gauge aria-hidden /> Perfil de riesgo
            </Link>
          </Button>
        }
      />

      {canDecide ? (
        <SectionCard title="Decisión" icon={Gavel}>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <DecisionDialog
              caseId={kycCase.id}
              decision="APPROVE"
              label="Aprobar"
              confirmLabel="Aprobar expediente"
              triggerVariant="default"
            />
            <DecisionDialog
              caseId={kycCase.id}
              decision="REQUEST_RETRY"
              label="Solicitar reintento"
              confirmLabel="Solicitar reintento"
              triggerVariant="outline"
            />
            <DecisionDialog
              caseId={kycCase.id}
              decision="REJECT"
              label="Rechazar"
              confirmLabel="Rechazar expediente"
              triggerVariant="destructive"
            />
          </div>
        </SectionCard>
      ) : (
        <Alert variant="neutral">
          <Info />
          <AlertDescription>Expediente con decisión final. No admite nuevas decisiones.</AlertDescription>
        </Alert>
      )}

      <SectionCard title="Archivos del expediente" icon={Images}>
        {kycCase.artifacts.length === 0 ? (
          <p className="body-sm text-body-text">Sin archivos adjuntos.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kycCase.artifacts.map((artifact) => (
              <ArtifactCard key={artifact.id} caseId={kycCase.id} artifact={artifact} />
            ))}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Documento" icon={IdCard}>
          <DetailList>
            <DetailItem label="País">{kycCase.documentCountryIso2}</DetailItem>
            <DetailItem label="Tipo de documento">{documentTypeLabel(kycCase.documentType)}</DetailItem>
            <DetailItem label="Huella del documento">
              <span className="number-display block truncate text-xs" title={kycCase.documentFingerprint}>
                {kycCase.documentFingerprint}
              </span>
            </DetailItem>
            <DetailItem label="Fecha de envío">{formatDateTime(kycCase.submittedAt)}</DetailItem>
            {kycCase.reviewedAt && (
              <DetailItem label="Última revisión">{formatDateTime(kycCase.reviewedAt)}</DetailItem>
            )}
          </DetailList>
        </SectionCard>

        <SectionCard title="Historial de decisiones" icon={History}>
          {kycCase.manualDecisions.length === 0 ? (
            <p className="body-sm text-body-text">Sin decisiones registradas.</p>
          ) : (
            <ul className="divide-y divide-hairline-soft">
              {kycCase.manualDecisions.map((decision) => {
                const meta = DECISION_ICONS[decision.decision] ?? { icon: Gavel, tone: "neutral" as const };
                return (
                  <li key={decision.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <IconTile icon={meta.icon} size="sm" tone={meta.tone} />
                    <div className="min-w-0 space-y-0.5">
                      <p className="title-sm text-ink">{kycDecisionLabel(decision.decision)}</p>
                      <p className="body-sm break-words text-body-text">{decision.reason}</p>
                      <p className="caption text-muted-foreground">{formatDateTime(decision.decidedAt)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>
    </PageContainer>
  );
}
