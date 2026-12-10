import type { Metadata } from "next";
import Link from "next/link";
import { SearchIllustration } from "@/components/illustrations/spot";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página no encontrada" };

/** 404 global: rutas inexistentes y `notFound()` sin `not-found.tsx` propio. */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center px-4 sm:px-6 lg:px-8">
        <Link href="/" className="title-md font-bold text-primary">
          bringo
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pt-6 pb-24 sm:px-6">
        <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
          <div className="h-32 w-44 sm:h-36 sm:w-48">
            <SearchIllustration />
          </div>
          <div className="space-y-2">
            <p className="caption-strong text-body-text">Error 404</p>
            <h1 className="display-sm text-ink">Página no encontrada</h1>
            <p className="body-md text-body-text">La dirección no existe o ya no está disponible.</p>
          </div>
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/">Ir al inicio</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
