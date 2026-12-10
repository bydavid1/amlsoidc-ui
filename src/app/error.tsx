"use client";

import { RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ShieldIllustration } from "@/components/illustrations/spot";
import { Button } from "@/components/ui/button";

/**
 * Error boundary global (todas las rutas bajo el layout raíz). Sustituye a la
 * página y a los layouts anidados, por eso trae su propia cabecera mínima.
 * Next 16 entrega `unstable_retry` (vuelve a pedir y renderizar el segmento);
 * si no está, `reset` re-renderiza sin volver a pedir.
 */
export default function ErrorBoundary({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  unstable_retry?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const retry = unstable_retry ?? reset;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center px-4 sm:px-6 lg:px-8">
        <Link href="/" className="title-md font-bold text-primary">
          bringo
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pt-6 pb-24 sm:px-6">
        <div role="alert" className="flex w-full max-w-md flex-col items-center gap-6 text-center">
          <div className="h-32 w-44 sm:h-36 sm:w-48">
            <ShieldIllustration />
          </div>
          <div className="space-y-2">
            <h1 className="display-sm text-ink">Error inesperado</h1>
            <p className="body-md text-body-text">
              No se pudo mostrar la página. Vuelve a intentarlo o regresa al inicio.
            </p>
            {error.digest && (
              <p className="caption text-muted-foreground">
                Referencia: <span className="font-mono">{error.digest}</span>
              </p>
            )}
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button size="lg" onClick={() => retry()}>
              <RotateCw aria-hidden /> Reintentar
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/">Ir al inicio</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
