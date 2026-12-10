"use client";

import { Lock, ShieldCheck, UserCheck } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";

const FEATURES = [
  { icon: UserCheck, text: "Viajeros con identidad verificada" },
  { icon: Lock, text: "Pago retenido hasta la entrega" },
  { icon: ShieldCheck, text: "Datos de contacto protegidos" },
];

/** Panel lateral de las pantallas de acceso (solo escritorio). */
export function AuthAside() {
  const pathname = usePathname();
  const isRegister = pathname.startsWith("/registro");

  return (
    <aside className="sticky top-3 hidden h-[calc(100vh-1.5rem)] flex-col gap-10 overflow-hidden rounded-[24px] bg-surface-dark p-10 text-on-dark lg:flex">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[24px] bg-background">
        <Image
          src={isRegister ? "/buyer.png" : "/bringo-traveler.png"}
          alt={isRegister ? "Compradora recibiendo un paquete" : "Viajero con una maleta y un paquete"}
          fill
          priority
          sizes="50vw"
          className={isRegister ? "object-cover object-[70%_center]" : "object-cover object-[30%_center]"}
        />
      </div>
      <div className="space-y-6">
        <h2 className="display-sm">
          Compras en Estados Unidos, entregadas por viajeros verificados.
        </h2>
        <ul className="space-y-3">
          {FEATURES.map((f) => (
            <li key={f.text} className="flex items-center gap-3 body-md text-on-dark-soft">
              <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-surface-dark-elevated text-on-dark">
                <f.icon className="size-[18px]" aria-hidden />
              </span>
              {f.text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
