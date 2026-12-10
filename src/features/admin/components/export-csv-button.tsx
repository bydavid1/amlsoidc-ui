"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CsvColumn, csvFileName, toCsv } from "@/features/admin/csv";
import { CollectedRows, EXPORT_ROW_CAP } from "@/features/admin/pagination";

/** Descarga un texto como fichero en el navegador. */
function download(fileName: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * «Exportar CSV»: recorre todas las páginas de la cola (tope de
 * `EXPORT_ROW_CAP` filas), construye el CSV y lo descarga. Avisa si se alcanzó
 * el tope.
 */
export function ExportCsvButton<T>({
  load,
  columns,
  fileBase,
  label = "Exportar CSV",
  size = "sm",
  className,
}: {
  load: () => Promise<CollectedRows<T>>;
  columns: CsvColumn<T>[];
  /** Base del nombre del fichero: `pagos-al-viajero` → `pagos-al-viajero-2026-12-10.csv`. */
  fileBase: string;
  label?: string;
  size?: "sm" | "default";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      const { rows, truncated } = await load();
      if (rows.length === 0) {
        toast.info("Sin registros para exportar.");
        return;
      }
      const fileName = csvFileName(fileBase, new Date());
      download(fileName, toCsv(rows, columns));
      if (truncated) {
        toast.warning(
          `Exportación limitada a ${EXPORT_ROW_CAP.toLocaleString("en-US")} filas. El listado tiene más registros.`,
        );
      } else {
        toast.success(`CSV exportado: ${rows.length} ${rows.length === 1 ? "fila" : "filas"}.`);
      }
    } catch {
      toast.error("No se pudo exportar el CSV. Vuelve a intentarlo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" size={size} disabled={busy} onClick={() => void run()} className={className}>
      <Download aria-hidden /> {busy ? "Exportando…" : label}
    </Button>
  );
}
