"use client";

import { MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Único canal de contacto del modelo hub: cualquier consulta va con Bringo.
 * (Sin chat buyer↔traveler por decisión de negocio.)
 * No se muestra si `NEXT_PUBLIC_SUPPORT_WHATSAPP` no está configurada.
 */
export function SupportButton({ context, className }: { context?: string; className?: string }) {
  const phone = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;
  if (!phone) return null;

  const text = encodeURIComponent(
    context ? `Hola Bringo, necesito ayuda con: ${context}` : "Hola Bringo, necesito ayuda",
  );

  return (
    <Button asChild variant="outline" className={cn(className)}>
      <a
        href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${text}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircleQuestion aria-hidden /> Contactar soporte
        <span className="sr-only">(se abre en una pestaña nueva)</span>
      </a>
    </Button>
  );
}
