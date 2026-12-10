"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IdentityDocumentType, useAdminUsers } from "@/features/admin/api";
import { formatDate, personLabel, roleLabel } from "@/features/admin/components/admin-format";
import {
  PersonAvatar,
  RoleBadges,
  TableCard,
  UserStatusBadge,
} from "@/features/admin/components/admin-ui";
import {
  DocumentFields,
  type DocumentForm,
  EMPTY_DOCUMENT,
} from "@/features/admin/components/document-fields";
import { LoadMore } from "@/features/admin/components/load-more";
import { flattenPages } from "@/features/admin/pagination";
import { useDebouncedValue } from "@/features/admin/use-debounced-value";

type DocumentSearch = DocumentForm;

function isCompleteDocument(
  doc: DocumentSearch,
): doc is { countryIso2: string; type: IdentityDocumentType; number: string } {
  return doc.countryIso2.trim().length === 2 && doc.type !== "" && doc.number.trim().length >= 3;
}

export default function AdminUsersPage() {
  const [q, setQ] = useState("");
  const [document, setDocument] = useState<DocumentSearch>(EMPTY_DOCUMENT);

  const documentParams = useMemo(
    () => (isCompleteDocument(document) ? document : undefined),
    [document],
  );
  // La búsqueda por texto espera a que se deje de escribir: una petición por término, no por tecla.
  const debouncedQ = useDebouncedValue(q.trim(), 300);
  const users = useAdminUsers(documentParams ? "" : debouncedQ, documentParams);
  const rows = useMemo(() => flattenPages(users.data?.pages), [users.data]);
  const hasDocumentInput = Boolean(document.countryIso2 || document.type || document.number);

  function clearAll() {
    setQ("");
    setDocument(EMPTY_DOCUMENT);
  }

  return (
    <PageContainer>
      <PageHeader title="Usuarios" />

      <section aria-label="Búsqueda de usuarios" className="rounded-[24px] border border-hairline bg-card p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-8">
          <div className="space-y-2">
            <Label htmlFor="user-search">Nombre, correo o teléfono</Label>
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="user-search"
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setDocument(EMPTY_DOCUMENT);
                }}
                disabled={Boolean(documentParams)}
                className="pl-11"
              />
            </div>
          </div>

          <fieldset className="space-y-3 border-t border-hairline-soft pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <legend className="sr-only">Documento</legend>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-ink">Documento (coincidencia exacta)</p>
              {hasDocumentInput && (
                <Button variant="ghost" size="sm" className="text-body-text" onClick={() => setDocument(EMPTY_DOCUMENT)}>
                  <X aria-hidden /> Limpiar
                </Button>
              )}
            </div>
            <div className="grid gap-5 sm:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)]">
              <DocumentFields idPrefix="doc" value={document} onChange={setDocument} />
            </div>
          </fieldset>
        </div>
      </section>

      {users.isPending ? (
        <ListSkeleton rows={5} />
      ) : users.isError && !users.data ? (
        <ErrorState title="No se pudieron cargar los usuarios" error={users.error} onRetry={() => void users.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          illustration={<SearchIllustration />}
          title="Sin resultados"
          description="Ningún usuario coincide con la búsqueda."
          action={
            q || hasDocumentInput ? (
              <Button variant="outline" onClick={clearAll}>
                Limpiar búsqueda
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <TableCard className="hidden lg:block">
            <Table className="min-w-[880px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha de alta</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((u) => {
                  const name = personLabel(u.firstName, u.email);
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="max-w-[320px]">
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={name} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/usuarios/${u.id}`}
                              className="block truncate font-medium text-ink hover:text-primary hover:underline"
                            >
                              {u.firstName ?? "Sin nombre"}
                            </Link>
                            <p className="caption truncate text-body-text">{u.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {u.phone ? (
                          <span className="number-display text-sm text-body-text">{u.phone}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <RoleBadges roles={u.roles} />
                      </TableCell>
                      <TableCell>
                        <UserStatusBadge status={u.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-body-text">{formatDate(u.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/admin/usuarios/${u.id}`}>Ver ficha</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableCard>
          <ListCard className="lg:hidden">
            {rows.map((u) => {
              const name = personLabel(u.firstName, u.email);
              return (
                <ListRow
                  key={u.id}
                  href={`/admin/usuarios/${u.id}`}
                  leading={<PersonAvatar name={name} className="size-11" />}
                  title={u.firstName ?? "Sin nombre"}
                  meta={
                    <>
                      <span className="block truncate">{u.email}</span>
                      <span className="block">{u.roles.length > 0 ? u.roles.map(roleLabel).join(", ") : "Sin roles"}</span>
                    </>
                  }
                  trailing={<UserStatusBadge status={u.status} />}
                />
              );
            })}
          </ListCard>
          <LoadMore query={users} loaded={rows.length} noun={["usuario cargado", "usuarios cargados"]} />
        </>
      )}
    </PageContainer>
  );
}
