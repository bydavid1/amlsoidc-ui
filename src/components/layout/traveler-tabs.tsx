"use client";

import { PackageCheck, Plane, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/viajar", label: "Mis viajes", icon: Plane },
  { href: "/viajar/encargos", label: "Encargos en curso", icon: PackageCheck },
  { href: "/verificacion", label: "Verificación", icon: ShieldCheck },
];

/**
 * Sub-navegación del espacio de viajero. Son enlaces (no tabs de Radix) con el
 * mismo estilo que `TabsList`: segmentado en pill que se desplaza en horizontal
 * si no cabe; la pestaña activa se mantiene visible en pantallas estrechas.
 */
export function TravelerTabs() {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);

  // mantiene visible la pestaña activa al cargar y al cambiar el ancho disponible
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>("[aria-current='page']");
    if (!list || !active) return;
    const reveal = () => {
      const listBox = list.getBoundingClientRect();
      const activeBox = active.getBoundingClientRect();
      if (activeBox.right > listBox.right) list.scrollLeft += activeBox.right - listBox.right + 4;
      else if (activeBox.left < listBox.left) list.scrollLeft -= listBox.left - activeBox.left + 4;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    observer.observe(active);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <nav aria-label="Espacio de viajero">
      <ul
        ref={listRef}
        className="inline-flex h-11 w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-strong p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  // la zona táctil se extiende al padding del contenedor: 44px de alto
                  "relative inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors outline-none after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:ring-4 focus-visible:ring-primary/20",
                  active
                    ? "bg-background text-ink shadow-sm"
                    : "text-body-text hover:text-ink",
                )}
              >
                <tab.icon aria-hidden className="size-4 shrink-0" />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
