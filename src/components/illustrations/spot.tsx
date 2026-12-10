import { cn } from "@/lib/utils";

/**
 * Ilustraciones de apoyo (estados vacíos, secciones, onboarding).
 * Estilo plano coherente con las imágenes de `public/`: azul de acción,
 * neutros del sistema y tinta. Solo clases de tokens, nunca hex.
 * Lienzo común 160×120; se escalan con el contenedor.
 */

type IllustrationProps = { className?: string; title?: string };

function Frame({
  className,
  title,
  children,
}: IllustrationProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cn("h-full w-full", className)}
    >
      {children}
    </svg>
  );
}

function Backdrop() {
  return (
    <>
      <ellipse cx="80" cy="62" rx="62" ry="48" className="fill-primary-soft" />
      <ellipse cx="80" cy="104" rx="40" ry="4.5" className="fill-hairline" />
    </>
  );
}

/** Pedido / paquete cerrado. */
export function PackageIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <path d="M44 44 80 58v42L44 86z" className="fill-primary" />
      <path d="M80 58 116 44v42l-36 14z" className="fill-primary opacity-80" />
      <path d="M44 44 80 30l36 14-36 14z" className="fill-primary opacity-55" />
      <path d="M58.3 35.6 65.7 38.4 101.7 52.4 94.3 49.6z" className="fill-surface-strong" />
      <path d="m94.3 49.6 7.4 2.8v12l-7.4 2.9z" className="fill-surface-strong opacity-80" />
      <path d="m50 60 16 6.2v10.5L50 70.5z" className="fill-background opacity-90" />
      <path d="M53 64.5 62 68M53 68.5l6 2.3" className="stroke-primary" strokeWidth="1.6" strokeLinecap="round" />
    </Frame>
  );
}

/** Viaje / maleta. */
export function SuitcaseIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <path
        d="M68 38v-7a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v7"
        className="stroke-ink"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="48" y="38" width="64" height="60" rx="12" className="fill-primary" />
      <path d="M64 48v40M96 48v40" className="stroke-background opacity-40" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="68" r="10" className="fill-background" />
      <path
        d="m75.5 70.5 9-4.5-1.8 3.4 1.8 3.4z"
        className="fill-primary"
      />
      <circle cx="60" cy="101" r="4" className="fill-ink" />
      <circle cx="100" cy="101" r="4" className="fill-ink" />
      <path d="m104 34 10 6v12l-10-6z" className="fill-accent-yellow" />
      <path d="M92 38c4-3 8-4 12-4" className="stroke-ink" strokeWidth="1.6" strokeLinecap="round" />
    </Frame>
  );
}

/** Ruta entre dos países (corredor). */
export function RouteIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <rect x="10" y="12" width="140" height="96" rx="24" className="fill-primary-soft" />
      <path
        d="M36 84C54 30 106 26 124 66"
        className="stroke-primary"
        strokeWidth="2.5"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <path d="M36 94s-11-10-11-18a11 11 0 0 1 22 0c0 8-11 18-11 18z" className="fill-ink" />
      <circle cx="36" cy="76" r="4" className="fill-background" />
      <path d="M124 76s-11-10-11-18a11 11 0 0 1 22 0c0 8-11 18-11 18z" className="fill-primary" />
      <circle cx="124" cy="58" r="4" className="fill-background" />
      <g transform="translate(70 30) rotate(18 12 12)">
        <path
          d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"
          className="fill-background stroke-ink"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>
    </Frame>
  );
}

/** Verificación de identidad (KYC). */
export function IdentityIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <rect x="34" y="32" width="88" height="60" rx="10" className="fill-background stroke-hairline" strokeWidth="2" />
      <path d="M34 42a10 10 0 0 1 10-10h68a10 10 0 0 1 10 10v6H34z" className="fill-primary" />
      <circle cx="56" cy="68" r="11" className="fill-primary-soft" />
      <circle cx="56" cy="65" r="4.5" className="fill-primary" />
      <path d="M47.5 77a8.5 6.5 0 0 1 17 0z" className="fill-primary" />
      <rect x="75" y="58" width="36" height="5" rx="2.5" className="fill-surface-strong" />
      <rect x="75" y="68" width="28" height="5" rx="2.5" className="fill-surface-strong" />
      <rect x="75" y="78" width="20" height="5" rx="2.5" className="fill-surface-strong" />
      <path d="m120 70 15 5.5v9.5c0 9.5-6.5 15.5-15 18.5-8.5-3-15-9-15-18.5v-9.5z" className="fill-ink" />
      <path d="m113.5 86.5 4.5 4.5 8.5-8.5" className="stroke-background" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

/** Notificaciones. */
export function BellIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <circle cx="80" cy="30" r="4" className="fill-ink" />
      <path d="M80 32c-13 0-22 10-22 23v14l-7 11h58l-7-11V55c0-13-9-23-22-23z" className="fill-primary" />
      <circle cx="80" cy="87" r="6.5" className="fill-ink" />
      <path d="M45 46c-4 5-6 11-6 18M115 46c4 5 6 11 6 18" className="stroke-primary opacity-50" strokeWidth="3" strokeLinecap="round" />
      <circle cx="101" cy="40" r="7" className="fill-accent-yellow stroke-background" strokeWidth="3" />
    </Frame>
  );
}

/** Pago. */
export function PaymentIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <rect x="38" y="38" width="76" height="48" rx="9" transform="rotate(-8 76 62)" className="fill-primary opacity-45" />
      <rect x="44" y="46" width="78" height="50" rx="9" className="fill-surface-dark" />
      <rect x="55" y="58" width="15" height="11" rx="2.5" className="fill-accent-yellow" />
      <rect x="55" y="80" width="30" height="4" rx="2" className="fill-on-dark opacity-50" />
      <rect x="90" y="80" width="18" height="4" rx="2" className="fill-on-dark opacity-50" />
      <circle cx="120" cy="90" r="14" className="fill-primary" />
      <rect x="114" y="88" width="12" height="9" rx="2" className="fill-background" />
      <path d="M116.5 88v-2.5a3.5 3.5 0 0 1 7 0V88" className="stroke-background" strokeWidth="2" />
    </Frame>
  );
}

/** Búsqueda sin resultados. */
export function SearchIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <rect x="54" y="48" width="22" height="5" rx="2.5" className="fill-primary opacity-40" />
      <rect x="54" y="58" width="32" height="5" rx="2.5" className="fill-primary opacity-40" />
      <rect x="54" y="68" width="16" height="5" rx="2.5" className="fill-primary opacity-40" />
      <circle cx="70" cy="60" r="24" className="stroke-ink" strokeWidth="5" />
      <path d="m88 78 18 18" className="stroke-ink" strokeWidth="9" strokeLinecap="round" />
      <path d="M58 44a18 18 0 0 1 10-4" className="stroke-primary" strokeWidth="3" strokeLinecap="round" />
    </Frame>
  );
}

/** Operación completada. */
export function SuccessIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <circle cx="80" cy="60" r="28" className="fill-primary" />
      <path d="m68 60 8 8 16-16" className="stroke-background" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="40" y="34" width="6" height="6" rx="1.5" transform="rotate(20 43 37)" className="fill-accent-yellow" />
      <rect x="116" y="30" width="6" height="6" rx="1.5" transform="rotate(-15 119 33)" className="fill-ink" />
      <circle cx="122" cy="80" r="3.5" className="fill-accent-yellow" />
      <circle cx="38" cy="78" r="3" className="fill-ink" />
    </Frame>
  );
}

/** Hub de operaciones / bodega. */
export function WarehouseIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <path d="M42 58 80 39l38 19v40H42z" className="fill-background stroke-hairline" strokeWidth="2" />
      <path d="M36 60 80 38l44 22" className="stroke-primary" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="66" y="66" width="28" height="32" className="fill-primary" />
      <path d="M66 74h28M66 82h28M66 90h28" className="stroke-background opacity-40" strokeWidth="2" />
      <rect x="100" y="84" width="14" height="14" rx="2" className="fill-primary opacity-55" />
      <rect x="46" y="84" width="14" height="14" rx="2" className="fill-ink" />
      <rect x="49" y="70" width="10" height="10" rx="2" className="fill-primary opacity-55" />
    </Frame>
  );
}

/** Acceso restringido / seguridad. */
export function ShieldIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <Backdrop />
      <path d="m80 26 30 11v19c0 19-13 31-30 37-17-6-30-18-30-37V37z" className="fill-primary" />
      <circle cx="80" cy="56" r="8" className="fill-background" />
      <path d="M77 62h6l2 14h-10z" className="fill-background" />
    </Frame>
  );
}
