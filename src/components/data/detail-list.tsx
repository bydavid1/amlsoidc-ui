import { cn } from "@/lib/utils";

/** Lista de pares etiqueta/valor para fichas de detalle. Apilada en móvil. */
export function DetailList({ className, children }: { className?: string; children: React.ReactNode }) {
  return <dl className={cn("divide-y divide-hairline-soft", className)}>{children}</dl>;
}

export function DetailItem({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1 py-3 sm:grid-cols-[minmax(140px,200px)_1fr] sm:gap-4", className)}>
      <dt className="body-sm text-body-text">{label}</dt>
      <dd className="body-sm min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}
