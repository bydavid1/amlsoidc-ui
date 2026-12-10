"use client";

import { Ban, FileClock, Info, Lock, PackageCheck, Plane } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PackageIllustration, SuitcaseIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AvailableOrders } from "@/features/assignments/components/available-orders";
import { EngagementCard } from "@/features/assignments/components/assignment-board";
import { loadedCountLabel } from "@/features/assignments/earnings";
import { useMyAssignments } from "@/features/assignments/hooks";
import { KycClaimNotice } from "@/features/kyc/components/kyc-claim-notice";
import { CloseTripDialog } from "@/features/trips/components/trip-action-dialogs";
import { TripSummary } from "@/features/trips/components/trip-summary";
import { useCloseTrip, useTrip } from "@/features/trips/hooks";
import { ApiError } from "@/lib/api/types";

function SectionTitle({ id, title, count }: { id: string; title: string; count?: string }) {
  return (
    <h2 id={id} className="flex items-center gap-2 title-md text-ink">
      {title}
      {count !== undefined && (
        <span className="caption rounded-full bg-surface-strong px-2.5 py-0.5 font-medium text-body-text">
          {count}
        </span>
      )}
    </h2>
  );
}

/**
 * Encargos de un viaje: los reclamados para este viaje y, si sigue publicado
 * (OPEN), los disponibles para reclamar. Al cerrar el viaje la pantalla queda
 * solo en modo seguimiento (cerrar ≠ cancelar).
 */
export default function TripOrdersHubPage() {
  const params = useParams<{ tripId: string }>();
  const trip = useTrip(params.tripId);
  const assignments = useMyAssignments();
  const close = useCloseTrip();
  const [confirmClose, setConfirmClose] = useState(false);

  const claimed = (assignments.data ?? []).filter(
    (a) => a.tripId === params.tripId && a.status === "ACCEPTED",
  );
  const notFound = trip.error instanceof ApiError && trip.error.status === 404;
  const status = trip.data?.status;

  return (
    <RequireRole role="TRAVELER">
      <PageContainer size="medium">
        <PageHeader
          back={{ href: "/viajar", label: "Mis viajes" }}
          title="Encargos del viaje"
          actions={
            status === "OPEN" ? (
              <Button variant="outline" disabled={close.isPending} onClick={() => setConfirmClose(true)}>
                <Lock aria-hidden /> Cerrar viaje
              </Button>
            ) : undefined
          }
        />

        {trip.isLoading ? (
          <ListSkeleton rows={1} />
        ) : trip.isError ? (
          notFound ? (
            <EmptyState
              illustration={<SuitcaseIllustration />}
              title="Viaje no encontrado"
              description="El viaje no existe o no pertenece a tu cuenta."
              action={
                <Button asChild variant="outline">
                  <Link href="/viajar">
                    <Plane aria-hidden /> Ver mis viajes
                  </Link>
                </Button>
              }
            />
          ) : (
            <ErrorState title="No se pudo cargar el viaje" error={trip.error} onRetry={() => void trip.refetch()} />
          )
        ) : trip.data ? (
          <>
            <TripSummary trip={trip.data} />

            {status === "OPEN" && <KycClaimNotice />}

            {status === "CLOSED" && (
              <Alert variant="neutral">
                <Lock aria-hidden />
                <AlertTitle>Viaje cerrado</AlertTitle>
                <AlertDescription>
                  No admite encargos nuevos. Los encargos reclamados continúan su curso.
                </AlertDescription>
              </Alert>
            )}
            {status === "DRAFT" && (
              <Alert variant="info">
                <FileClock aria-hidden />
                <AlertTitle>Viaje en borrador</AlertTitle>
                <AlertDescription>
                  Publica el viaje desde Mis viajes para ver los encargos disponibles.
                </AlertDescription>
              </Alert>
            )}
            {status === "CANCELLED" && (
              <Alert variant="error">
                <Ban aria-hidden />
                <AlertTitle>Viaje cancelado</AlertTitle>
                <AlertDescription>El viaje no admite encargos.</AlertDescription>
              </Alert>
            )}

            <section aria-labelledby="encargos-reclamados" className="space-y-4">
              <SectionTitle
                id="encargos-reclamados"
                title="Encargos reclamados"
                count={
                  assignments.isSuccess
                    ? loadedCountLabel(claimed.length, assignments.hasNextPage)
                    : undefined
                }
              />
              {assignments.isLoading ? (
                <ListSkeleton rows={1} />
              ) : assignments.isError ? (
                <ErrorState
                  title="No se pudieron cargar los encargos reclamados"
                  error={assignments.error}
                  onRetry={() => void assignments.refetch()}
                />
              ) : claimed.length === 0 && status === "OPEN" ? (
                // con el viaje publicado, la lista de disponibles es el contenido principal
                <div className="flex items-center gap-3 rounded-[24px] border border-dashed border-hairline px-4 py-4 sm:px-5">
                  <IconTile icon={PackageCheck} tone="neutral" size="sm" />
                  <div className="min-w-0">
                    <p className="title-sm text-ink">Sin encargos reclamados</p>
                    <p className="caption text-body-text">Reclama encargos de la lista de disponibles.</p>
                  </div>
                </div>
              ) : claimed.length === 0 ? (
                <EmptyState
                  compact
                  className="rounded-[24px] border border-dashed border-hairline"
                  illustration={<PackageIllustration />}
                  title="Sin encargos reclamados"
                />
              ) : (
                <div className="space-y-4">
                  {claimed.map((a) => (
                    <EngagementCard key={a.id} assignment={a} />
                  ))}
                </div>
              )}
              {/* la lista de encargos del viajero pagina: los de este viaje pueden estar en páginas siguientes */}
              {assignments.isSuccess && assignments.hasNextPage && (
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    disabled={assignments.isFetchingNextPage}
                    onClick={() => void assignments.fetchNextPage()}
                  >
                    {assignments.isFetchingNextPage ? "Cargando…" : "Cargar más"}
                  </Button>
                </div>
              )}
            </section>

            {/* disponibles: solo mientras el viaje siga abierto */}
            {status === "OPEN" && (
              <section aria-labelledby="encargos-disponibles" className="space-y-4">
                <div className="space-y-1">
                  <SectionTitle id="encargos-disponibles" title="Encargos disponibles" />
                  <p className="flex items-start gap-1.5 body-sm text-body-text">
                    <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                    El encargo se asigna al primer viajero que lo reclama. La lista se actualiza cada
                    30 segundos.
                  </p>
                </div>
                <AvailableOrders tripId={params.tripId} />
              </section>
            )}
          </>
        ) : null}

        <CloseTripDialog
          open={confirmClose}
          onOpenChange={setConfirmClose}
          pending={close.isPending}
          onConfirm={() => close.mutate(params.tripId, { onSettled: () => setConfirmClose(false) })}
        />
      </PageContainer>
    </RequireRole>
  );
}
