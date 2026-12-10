"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IdentityDocumentType } from "@/features/admin/api";
import { DOCUMENT_TYPE_OPTIONS } from "@/features/admin/kyc-format";
import { cn } from "@/lib/utils";

/** Documento de identidad en edición (país ISO-2, tipo y número). */
export interface DocumentForm {
  countryIso2: string;
  type: IdentityDocumentType | "";
  number: string;
}

export const EMPTY_DOCUMENT: DocumentForm = { countryIso2: "", type: "", number: "" };

/**
 * Campos de país, tipo y número de documento. Devuelve tres celdas para que
 * el contenedor decida la rejilla. Solo presentación: la validación la hace
 * cada pantalla.
 */
export function DocumentFields({
  idPrefix,
  value,
  onChange,
  disabled,
  numberClassName,
}: {
  idPrefix: string;
  value: DocumentForm;
  onChange: (updater: (prev: DocumentForm) => DocumentForm) => void;
  disabled?: boolean;
  numberClassName?: string;
}) {
  return (
    <>
      <div className="min-w-0 space-y-2">
        <Label htmlFor={`${idPrefix}-country`}>País (ISO-2)</Label>
        <Input
          id={`${idPrefix}-country`}
          value={value.countryIso2}
          onChange={(event) =>
            onChange((prev) => ({
              ...prev,
              countryIso2: event.target.value.toUpperCase().slice(0, 2),
            }))
          }
          placeholder="SV"
          maxLength={2}
          autoComplete="off"
          disabled={disabled}
          className="uppercase"
        />
      </div>
      {/* flex + gap: dentro de un <form>, Radix añade un <select> oculto como
          último hijo y space-y-* daría margen inferior al disparador. */}
      <div className="flex min-w-0 flex-col gap-2">
        <Label htmlFor={`${idPrefix}-type`}>Tipo de documento</Label>
        <Select
          value={value.type}
          disabled={disabled}
          onValueChange={(next) => onChange((prev) => ({ ...prev, type: next as IdentityDocumentType }))}
        >
          <SelectTrigger id={`${idPrefix}-type`}>
            <SelectValue placeholder="Selecciona" />
          </SelectTrigger>
          <SelectContent>
            {DOCUMENT_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className={cn("min-w-0 space-y-2", numberClassName)}>
        <Label htmlFor={`${idPrefix}-number`}>Número</Label>
        <Input
          id={`${idPrefix}-number`}
          value={value.number}
          onChange={(event) => onChange((prev) => ({ ...prev, number: event.target.value }))}
          placeholder="01234567-8"
          autoComplete="off"
          disabled={disabled}
        />
      </div>
    </>
  );
}
