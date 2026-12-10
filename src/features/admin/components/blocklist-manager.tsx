"use client";

import { Ban, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { SearchIllustration, ShieldIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  BlocklistEntry,
  IdentityDocumentType,
  useBlocklist,
  useBlockDocument,
  useUnblockDocument,
} from "@/features/admin/api";
import { documentTypeLabel, shortId } from "@/features/admin/kyc-format";
import { flattenPages } from "@/features/admin/pagination";
import { formatDateTime } from "./admin-format";
import { TableCard } from "./admin-ui";
import { LoadMore } from "./load-more";
import { DocumentFields, DocumentForm, EMPTY_DOCUMENT } from "./document-fields";

function isCompleteDocument(
  doc: DocumentForm,
): doc is { countryIso2: string; type: IdentityDocumentType; number: string } {
  return (
    doc.countryIso2.trim().length === 2 && doc.type !== "" && doc.number.trim().length >= 3
  );
}

function BlockDocumentDialog() {
  const [open, setOpen] = useState(false);
  const [document, setDocument] = useState<DocumentForm>(EMPTY_DOCUMENT);
  const [reason, setReason] = useState("");
  const block = useBlockDocument();

  const trimmedReason = reason.trim();
  const disabled =
    block.isPending || !isCompleteDocument(document) || trimmedReason.length < 5 ||
    trimmedReason.length > 500;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setDocument(EMPTY_DOCUMENT);
          setReason("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Ban aria-hidden /> Bloquear documento
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bloquear documento</DialogTitle>
          <DialogDescription>
            Mientras esté bloqueado, el documento no puede usarse para enviar KYC ni para reclamar pedidos.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          <DocumentFields idPrefix="block" value={document} onChange={setDocument} numberClassName="sm:col-span-2" />
          <div className="min-w-0 space-y-2 sm:col-span-2">
            <Label htmlFor="block-reason">Motivo</Label>
            <Textarea
              id="block-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              aria-describedby="block-reason-hint"
            />
            <p id="block-reason-hint" className="caption text-body-text">
              Entre 5 y 500 caracteres.
            </p>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={disabled}
            onClick={() => {
              if (!isCompleteDocument(document)) return;
              block.mutate(
                { document, reason: trimmedReason },
                {
                  onSuccess: () => {
                    setOpen(false);
                    setDocument(EMPTY_DOCUMENT);
                    setReason("");
                  },
                },
              );
            }}
          >
            {block.isPending ? "Bloqueando…" : "Confirmar bloqueo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UnblockDialog({ entry }: { entry: BlocklistEntry }) {
  const [open, setOpen] = useState(false);
  const unblock = useUnblockDocument();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={unblock.isPending}>
          Desbloquear
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Desbloquear documento</DialogTitle>
          <DialogDescription>
            {entry.documentCountryIso2} · {documentTypeLabel(entry.documentType)}. El documento vuelve a
            poder usarse para enviar KYC y reclamar pedidos.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            disabled={unblock.isPending}
            onClick={() => unblock.mutate(entry.id, { onSuccess: () => setOpen(false) })}
          >
            {unblock.isPending ? "Desbloqueando…" : "Desbloquear"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BlocklistManager() {
  const [search, setSearch] = useState<DocumentForm>(EMPTY_DOCUMENT);

  const searchDocument = useMemo(
    () =>
      isCompleteDocument(search)
        ? {
            countryIso2: search.countryIso2.trim().toUpperCase(),
            type: search.type,
            number: search.number.trim(),
          }
        : undefined,
    [search],
  );
  const blocklist = useBlocklist(searchDocument);
  const rows = useMemo(() => flattenPages(blocklist.data?.pages), [blocklist.data]);
  const hasSearchInput = Boolean(search.countryIso2 || search.type || search.number);

  return (
    <PageContainer>
      <PageHeader
        title="Documentos bloqueados"
        description="Documentos de identidad sin acceso a KYC ni a la reclamación de pedidos."
        actions={<BlockDocumentDialog />}
      />

      <section
        aria-labelledby="blocklist-search-title"
        className="rounded-[24px] border border-hairline bg-card p-5 sm:p-6"
      >
        <div className="mb-5 space-y-1">
          <h2 id="blocklist-search-title" className="title-sm text-ink">
            Buscar documento
          </h2>
          <p className="body-sm text-body-text">Coincidencia exacta. Sin búsqueda se muestra el listado completo.</p>
        </div>
        <form
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch({ ...search });
          }}
        >
          <DocumentFields
            idPrefix="search"
            value={search}
            onChange={setSearch}
            numberClassName="sm:col-span-2 lg:col-span-1"
          />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
            <Button type="submit" size="lg" variant="secondary" disabled={!isCompleteDocument(search)} className="max-lg:flex-1">
              <Search aria-hidden /> Buscar
            </Button>
            {hasSearchInput && (
              <Button
                type="button"
                size="lg"
                variant="ghost"
                className="text-body-text max-lg:flex-1"
                onClick={() => setSearch(EMPTY_DOCUMENT)}
              >
                <X aria-hidden /> Limpiar
              </Button>
            )}
          </div>
        </form>
      </section>

      {blocklist.isPending ? (
        <ListSkeleton rows={3} />
      ) : blocklist.isError && !blocklist.data ? (
        <ErrorState title="No se pudieron cargar los documentos bloqueados" error={blocklist.error} onRetry={() => void blocklist.refetch()} />
      ) : rows.length === 0 ? (
        searchDocument ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Documento sin bloqueo"
            description="No hay un bloqueo activo para este documento."
            action={
              <Button variant="outline" onClick={() => setSearch(EMPTY_DOCUMENT)}>
                Limpiar búsqueda
              </Button>
            }
          />
        ) : (
          <EmptyState illustration={<ShieldIllustration />} title="Sin documentos bloqueados" />
        )
      ) : (
        <>
          <TableCard className="hidden lg:block">
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Documento</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Bloqueado por</TableHead>
                  <TableHead>Fecha de bloqueo</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap">
                      <p className="font-medium text-ink">
                        {entry.documentCountryIso2} · {documentTypeLabel(entry.documentType)}
                      </p>
                      <p className="number-display max-w-[180px] truncate text-xs text-body-text" title={entry.documentFingerprint}>
                        {entry.documentFingerprint}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[320px]">
                      <p className="line-clamp-2 text-ink">{entry.reason}</p>
                    </TableCell>
                    <TableCell>
                      <span className="number-display text-sm text-body-text">{shortId(entry.blockedByUserId)}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-text">{formatDateTime(entry.blockedAt)}</TableCell>
                    <TableCell className="text-right">
                      <UnblockDialog entry={entry} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
          <ListCard className="lg:hidden">
            {rows.map((entry) => (
              <ListRow
                key={entry.id}
                leading={<IconTile icon={Ban} tone="neutral" />}
                title={`${entry.documentCountryIso2} · ${documentTypeLabel(entry.documentType)}`}
                meta={
                  <>
                    <span className="line-clamp-2 block">{entry.reason}</span>
                    <span className="block">{formatDateTime(entry.blockedAt)}</span>
                  </>
                }
                trailing={<UnblockDialog entry={entry} />}
                className="items-start"
              />
            ))}
          </ListCard>
          <LoadMore query={blocklist} loaded={rows.length} noun={["documento cargado", "documentos cargados"]} />
        </>
      )}
    </PageContainer>
  );
}
