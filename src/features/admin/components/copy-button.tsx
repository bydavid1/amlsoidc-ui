"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Copia con la API del portapapeles y, si no está disponible (HTTP fuera de
 * localhost) o la rechaza, con el método clásico de selección + `copy`.
 */
async function writeToClipboard(value: string): Promise<void> {
  try {
    if (!navigator.clipboard) throw new Error("clipboard API no disponible");
    await navigator.clipboard.writeText(value);
    return;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw new Error("copy rechazado");
  }
}

/**
 * Botón de icono que copia un valor (id, correo, número de guía) al
 * portapapeles. `label` completa el nombre accesible: «Copiar correo del comprador».
 */
export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await writeToClipboard(value);
      setCopied(true);
      toast.success("Copiado");
    } catch {
      toast.error("No se pudo copiar. Selecciona el texto y cópialo manualmente.");
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={`Copiar ${label}`}
      title={`Copiar ${label}`}
      onClick={() => void copy()}
      className={cn("-my-1.5 shrink-0 text-body-text hover:text-ink", className)}
    >
      {copied ? <Check aria-hidden className="text-semantic-up" /> : <Copy aria-hidden />}
    </Button>
  );
}

/** Valor con su botón de copiar al lado, en línea. */
export function CopyableValue({
  value,
  label,
  mono = false,
  children,
}: {
  value: string;
  label: string;
  mono?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <span className={cn("min-w-0 break-all", mono && "number-display text-sm")}>{children ?? value}</span>
      <CopyButton value={value} label={label} />
    </span>
  );
}
