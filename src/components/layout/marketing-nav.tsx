"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";

const SECTIONS = [
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#seguridad", label: "Seguridad" },
  { href: "#corredores", label: "Rutas" },
];

/** top-nav-on-dark del design system, consciente de la sesión. */
export function MarketingNav() {
  const { status } = useAuth();

  return (
    <header className="absolute inset-x-0 top-0 z-40">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
        <div className="flex items-center gap-10">
          <Link href="/" className="title-md font-bold text-primary">
            bringo
          </Link>
          <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
            {SECTIONS.map((section) => (
              <a
                key={section.href}
                href={section.href}
                className="inline-flex h-10 items-center rounded-full px-4 text-sm font-medium text-on-dark-soft transition-colors hover:bg-on-dark/10 hover:text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {section.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          {status === "authenticated" ? (
            <Button asChild>
              <Link href="/comprar">Ir a la aplicación</Link>
            </Button>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                className="px-3 text-on-dark hover:bg-on-dark/10 hover:text-on-dark sm:px-5"
              >
                <Link href="/login">Iniciar sesión</Link>
              </Button>
              <Button asChild className="px-4 sm:px-5">
                <Link href="/registro">Crear cuenta</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
