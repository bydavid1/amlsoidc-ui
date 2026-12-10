import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Cabecera de página: enlace de regreso opcional, título, descripción de una
 * línea y acciones. En móvil las acciones pasan debajo y ocupan el ancho.
 */
export function PageHeader({
  title,
  description,
  back,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn("flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between", className)}
    >
      <div className="min-w-0 space-y-2">
        {back && (
          <Link
            href={back.href}
            className="-ml-1 inline-flex h-9 items-center gap-1.5 rounded-full px-1 text-sm font-medium text-body-text transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {back.label}
          </Link>
        )}
        <h1 className="display-sm text-ink">{title}</h1>
        {description && <p className="body-md max-w-2xl text-body-text">{description}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0 max-sm:[&>*]:flex-1">
          {actions}
        </div>
      )}
    </header>
  );
}
