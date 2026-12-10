"use client";

import { Gauge, History, ShieldAlert, UserCheck, UserRound, UserX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { useAdminUser, useReactivateUser, useSuspendUser } from "@/features/admin/api";
import { shortId } from "@/features/admin/kyc-format";
import { ApiError } from "@/lib/api/types";
import { formatDate, formatDateTime, personLabel } from "./admin-format";
import { PersonAvatar, RoleBadges, SectionCard, UserStatusBadge } from "./admin-ui";
import { CopyableValue } from "./copy-button";

const BACK = { href: "/admin/usuarios", label: "Usuarios" };

function SuspendDialog({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const suspend = useSuspendUser();

  const trimmed = reason.trim();
  const disabled = suspend.isPending || trimmed.length < 5 || trimmed.length > 500;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive">
          <UserX aria-hidden /> Suspender
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suspender usuario</DialogTitle>
          <DialogDescription>
            Bloqueo inmediato: no podrá iniciar sesión ni operar hasta que se reactive.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="suspend-reason">Motivo</Label>
          <Textarea
            id="suspend-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            aria-describedby="suspend-reason-hint"
          />
          <p id="suspend-reason-hint" className="caption flex justify-between gap-3 text-body-text">
            <span>Entre 5 y 500 caracteres. Queda en el historial.</span>
            <span className="number-display text-xs">{trimmed.length}/500</span>
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={disabled}
            onClick={() =>
              suspend.mutate({ userId, reason: trimmed }, { onSuccess: () => setOpen(false) })
            }
          >
            {suspend.isPending ? "Suspendiendo…" : "Confirmar suspensión"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReactivateDialog({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const reactivate = useReactivateUser();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserCheck aria-hidden /> Reactivar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reactivar usuario</DialogTitle>
          <DialogDescription>El usuario recupera el acceso de inmediato.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reactivate-reason">Motivo (opcional)</Label>
          <Textarea
            id="reactivate-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            aria-describedby="reactivate-reason-hint"
          />
          <p id="reactivate-reason-hint" className="caption text-body-text">
            Si se indica, queda en el historial.
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            disabled={reactivate.isPending}
            onClick={() =>
              reactivate.mutate(
                { userId, reason: reason.trim() || undefined },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {reactivate.isPending ? "Reactivando…" : "Confirmar reactivación"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function moderationActionLabel(action: string): string {
  return action === "SUSPENDED" ? "Suspendido" : "Reactivado";
}

function DetailSkeleton() {
  return (
    <PageContainer size="medium">
      <div aria-busy aria-label="Cargando" className="space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-2/3 max-w-sm" />
          <Skeleton className="h-5 w-56" />
        </div>
        <Skeleton className="h-48 w-full rounded-[24px]" />
        <Skeleton className="h-40 w-full rounded-[24px]" />
      </div>
    </PageContainer>
  );
}

export function UserProfile({ userId }: { userId: string }) {
  const query = useAdminUser(userId);
  const user = query.data;

  if (query.isLoading) {
    return <DetailSkeleton />;
  }

  if (query.isError || !user) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <PageContainer size="medium">
        <PageHeader back={BACK} title="Usuario" />
        {notFound || !query.isError ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Usuario no encontrado"
            description="El usuario no existe o fue eliminado."
            action={
              <Button asChild variant="outline">
                <Link href={BACK.href}>Ver usuarios</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState title="No se pudo cargar el usuario" error={query.error} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const name = personLabel(user.firstName, user.email);

  return (
    <PageContainer size="medium">
      <PageHeader
        back={BACK}
        title={
          <span className="flex items-center gap-3">
            <PersonAvatar name={name} className="size-11 text-base" />
            <span className="min-w-0 break-words">{name}</span>
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <UserStatusBadge status={user.status} />
            <span className="break-all">{user.email}</span>
          </span>
        }
        actions={
          user.status === "ACTIVE" ? <SuspendDialog userId={user.id} /> : <ReactivateDialog userId={user.id} />
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SectionCard title="Datos de la cuenta" icon={UserRound}>
          <DetailList>
            <DetailItem label="Correo">
              <CopyableValue value={user.email} label="correo del usuario" />
            </DetailItem>
            <DetailItem label="Teléfono">
              {user.phone ? <span className="number-display text-sm">{user.phone}</span> : "—"}
            </DetailItem>
            <DetailItem label="Roles">
              <RoleBadges roles={user.roles} />
            </DetailItem>
            <DetailItem label="Fecha de alta">{formatDate(user.createdAt)}</DetailItem>
          </DetailList>
          {user.travelerProfileId && (
            <Button asChild variant="outline" className="mt-4 w-full sm:w-auto">
              <Link href={`/admin/viajeros/${user.travelerProfileId}`}>
                <Gauge aria-hidden /> Perfil de riesgo del viajero
              </Link>
            </Button>
          )}
        </SectionCard>

        <SectionCard title="Historial de moderación" icon={History}>
          {user.statusHistory.length === 0 ? (
            <p className="body-sm text-body-text">Sin acciones de moderación.</p>
          ) : (
            <ul className="divide-y divide-hairline-soft">
              {user.statusHistory.map((entry) => (
                <li key={entry.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <IconTile
                    icon={entry.action === "SUSPENDED" ? UserX : UserCheck}
                    size="sm"
                    tone={entry.action === "SUSPENDED" ? "danger" : "success"}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="title-sm text-ink">{moderationActionLabel(entry.action)}</p>
                    {entry.reason && <p className="body-sm break-words text-body-text">{entry.reason}</p>}
                    <p className="caption text-muted-foreground">
                      Por <span className="number-display text-xs">{shortId(entry.changedByUserId)}</span> ·{" "}
                      {formatDateTime(entry.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <Alert variant="neutral">
        <ShieldAlert />
        <AlertTitle>Incidentes y disputas</AlertTitle>
        <AlertDescription>Sin vista por usuario. Las disputas se gestionan desde la sección Disputas.</AlertDescription>
      </Alert>
    </PageContainer>
  );
}
