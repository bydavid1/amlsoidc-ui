"use client";

import { Camera, CircleCheck, LoaderCircle, Upload } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { IconTile } from "@/components/feedback/icon-tile";
import { Button } from "@/components/ui/button";
import { UploadedFile, useUploadFile } from "@/features/uploads/api";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** Códigos de `POST /uploads` → mensaje. */
const UPLOAD_ERROR_MESSAGES: Record<string, string> = {
  FILE_TOO_LARGE: "El archivo supera el tamaño máximo permitido.",
  UNSUPPORTED_FILE_TYPE: "Formato no admitido. Usa JPEG, PNG o WEBP.",
  FILE_REQUIRED: "Selecciona un archivo.",
};

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Solo informativo: el límite lo aplica la API (`UPLOADS_MAX_FILE_SIZE_BYTES`,
 * 10 000 000 bytes por defecto) y responde `FILE_TOO_LARGE`.
 */
const ACCEPTED_FORMATS = "JPEG, PNG o WEBP · Máx. 10 MB";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatMime(mimeType: string): string {
  return mimeType.replace(/^image\//, "").toUpperCase();
}

export function DocumentUploadField({
  label,
  hint,
  capture,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  capture?: "user" | "environment";
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadFile();
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const id = useId();
  const labelId = `${id}-label`;
  const actionId = `${id}-action`;
  const hintId = `${id}-hint`;
  const formatsId = `${id}-formats`;

  // vista previa local del archivo subido; se libera al reemplazarla o desmontar
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      toast.error(UPLOAD_ERROR_MESSAGES.UNSUPPORTED_FILE_TYPE);
      return;
    }
    upload.mutate(file, {
      onSuccess: (uploaded) => {
        setPreview(URL.createObjectURL(file));
        onChange(uploaded);
      },
      onError: (error) =>
        toast.error(
          (error instanceof ApiError && UPLOAD_ERROR_MESSAGES[error.code]) ||
            "No se pudo subir el archivo. Inténtalo de nuevo.",
        ),
    });
  }

  const ZoneIcon = capture === "user" ? Camera : Upload;

  return (
    <div className="grid content-start gap-2">
      <p id={labelId} className="text-sm font-medium text-ink">
        {label}
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={capture}
        tabIndex={-1}
        aria-hidden
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          handleFile(file);
        }}
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-[16px] border border-hairline bg-card p-3 sm:p-4">
          {preview ? (
            <Image
              src={preview}
              alt={`Vista previa: ${label}`}
              width={56}
              height={56}
              unoptimized
              className="size-14 shrink-0 rounded-[12px] border border-hairline object-cover"
            />
          ) : (
            <IconTile icon={CircleCheck} tone="success" size="lg" />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 body-sm font-medium text-ink">
              <CircleCheck aria-hidden className="size-4 shrink-0 text-semantic-up" />
              Archivo cargado
            </p>
            <p className="caption text-body-text">
              {formatMime(value.mimeType)} · {formatBytes(value.sizeBytes)}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="max-sm:h-11"
            disabled={upload.isPending}
            aria-describedby={labelId}
            onClick={() => inputRef.current?.click()}
          >
            {upload.isPending ? "Subiendo…" : "Cambiar"}
          </Button>
        </div>
      ) : (
        <button
          type="button"
          aria-labelledby={`${labelId} ${actionId}`}
          aria-describedby={`${formatsId} ${hintId}`}
          disabled={upload.isPending}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            handleFile(event.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex w-full flex-col items-center gap-3 rounded-[16px] border border-dashed px-4 py-6 text-center transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-progress [&>*]:pointer-events-none",
            dragging
              ? "border-primary bg-primary-soft"
              : "border-hairline bg-surface-soft hover:border-primary hover:bg-primary-soft",
          )}
        >
          <IconTile
            icon={upload.isPending ? LoaderCircle : ZoneIcon}
            className={upload.isPending ? "[&_svg]:animate-spin" : undefined}
          />
          <span className="space-y-0.5">
            <span id={actionId} className="block body-sm font-semibold text-primary">
              {upload.isPending ? "Subiendo…" : "Seleccionar archivo"}
            </span>
            <span id={formatsId} className="block caption text-body-text">
              {ACCEPTED_FORMATS}
            </span>
          </span>
        </button>
      )}

      <p id={hintId} className="caption text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}
