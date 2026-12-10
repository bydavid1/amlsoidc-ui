"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useCountries } from "../api";

/**
 * Selector de país por código ISO-2, alimentado por `GET /countries`.
 * La lista nunca se hardcodea: sale del catálogo de la API.
 */
export function CountrySelect({
  id,
  value,
  onChange,
  className,
  placeholder = "Seleccionar país",
}: {
  id?: string;
  value: string;
  onChange: (iso2: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const countries = useCountries();

  if (countries.isLoading) {
    return <Skeleton className={cn("h-12 w-full rounded-[12px]", className)} />;
  }

  if (countries.isError) {
    return (
      <div
        className={cn(
          "flex h-12 items-center justify-between rounded-[12px] border border-hairline px-4",
          className,
        )}
      >
        <span className="body-sm text-semantic-down">Error al cargar países</span>
        <button
          type="button"
          className="body-sm font-semibold text-primary"
          onClick={() => void countries.refetch()}
        >
          Reintentar
        </button>
      </div>
    );
  }

  const items = [...(countries.data ?? [])].sort((a, b) => a.name.localeCompare(b.name, "es"));

  return (
    <Select value={value} onValueChange={onChange} disabled={items.length === 0}>
      <SelectTrigger id={id} className={cn("h-12 w-full rounded-[12px]", className)}>
        <SelectValue placeholder={items.length === 0 ? "Sin países disponibles" : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {items.map((country) => (
          <SelectItem key={country.id} value={country.iso2}>
            {country.name} ({country.iso2})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
