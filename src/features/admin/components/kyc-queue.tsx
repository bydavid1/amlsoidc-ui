"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { IdentityIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useKycCases } from "@/features/admin/api";
import { documentTypeLabel } from "@/features/admin/kyc-format";
import { flattenPages } from "@/features/admin/pagination";
import { formatDateTime, personLabel } from "./admin-format";
import { KycStatusBadge, PersonAvatar, TableCard } from "./admin-ui";
import { LoadMore } from "./load-more";

export function KycQueue() {
  const cases = useKycCases();
  const rows = useMemo(() => flattenPages(cases.data?.pages), [cases.data]);

  return (
    <PageContainer>
      <PageHeader
        title="Verificación KYC"
        description="Expedientes enviados, en revisión o con reintento solicitado. Orden de envío, el más antiguo primero."
      />

      {cases.isPending ? (
        <ListSkeleton rows={4} />
      ) : cases.isError && !cases.data ? (
        <ErrorState title="No se pudo cargar la cola de KYC" error={cases.error} onRetry={() => void cases.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState illustration={<IdentityIllustration />} title="Sin expedientes pendientes" />
      ) : (
        <>
          <TableCard className="hidden lg:block">
            <Table className="min-w-[860px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Viajero</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Fecha de envío</TableHead>
                  <TableHead className="text-right">Archivos</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((kycCase) => {
                  const user = kycCase.travelerProfile.user;
                  const name = personLabel(user.firstName, user.email);
                  return (
                    <TableRow key={kycCase.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={name} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{name}</p>
                            <p className="caption truncate text-body-text">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-body-text">
                        {kycCase.documentCountryIso2} · {documentTypeLabel(kycCase.documentType)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-body-text">
                        {formatDateTime(kycCase.submittedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="number-display text-sm">{kycCase.artifacts.length}</span>
                      </TableCell>
                      <TableCell>
                        <KycStatusBadge status={kycCase.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/admin/kyc/${kycCase.id}`}>Revisar</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableCard>
          <ListCard className="lg:hidden">
            {rows.map((kycCase) => {
              const user = kycCase.travelerProfile.user;
              const name = personLabel(user.firstName, user.email);
              return (
                <ListRow
                  key={kycCase.id}
                  href={`/admin/kyc/${kycCase.id}`}
                  leading={<PersonAvatar name={name} className="size-11" />}
                  title={name}
                  meta={
                    <>
                      <span className="block truncate">{user.email}</span>
                      <span className="block">
                        {kycCase.documentCountryIso2} · {documentTypeLabel(kycCase.documentType)} ·{" "}
                        {formatDateTime(kycCase.submittedAt)}
                      </span>
                    </>
                  }
                  trailing={<KycStatusBadge status={kycCase.status} />}
                />
              );
            })}
          </ListCard>
          <LoadMore query={cases} loaded={rows.length} noun={["expediente cargado", "expedientes cargados"]} />
        </>
      )}
    </PageContainer>
  );
}
