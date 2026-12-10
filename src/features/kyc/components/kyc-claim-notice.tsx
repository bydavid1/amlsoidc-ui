"use client";

import { FileClock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useMyAssignments } from "@/features/assignments/hooks";
import { useMyKycCase } from "../api";
import { kycClaimNotice } from "../claim-notice";

/**
 * Aviso de KYC antes del primer reclamo (`/viajar`, encargos de un viaje). Solo
 * se muestra con el expediente y los encargos ya cargados: mientras carga o si
 * falla una consulta no se afirma nada. No bloquea el reclamo.
 */
export function KycClaimNotice({ className }: { className?: string }) {
  const kyc = useMyKycCase();
  const assignments = useMyAssignments();

  if (!kyc.isSuccess || !assignments.isSuccess) return null;

  const notice = kycClaimNotice({
    kycStatus: kyc.data?.status ?? null,
    hasAcceptedAssignment: assignments.data.some((a) => a.status === "ACCEPTED"),
    hasMoreAssignments: assignments.hasNextPage,
  });
  if (!notice) return null;

  const Icon = notice.kind === "verify" ? ShieldCheck : FileClock;

  return (
    <Alert variant={notice.kind === "verify" ? "info" : "neutral"} className={className}>
      <Icon aria-hidden />
      <AlertTitle>{notice.title}</AlertTitle>
      <AlertDescription>{notice.description}</AlertDescription>
      {notice.action && (
        <div className="pt-2">
          <Button asChild size="sm">
            <Link href="/verificacion">Verificar identidad</Link>
          </Button>
        </div>
      )}
    </Alert>
  );
}
