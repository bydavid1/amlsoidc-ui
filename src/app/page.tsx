import {
  ArrowRight,
  History,
  LifeBuoy,
  Lock,
  Package,
  Plane,
  ShieldCheck,
  Star,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { IconTile } from "@/components/feedback/icon-tile";
import { RouteIllustration, ShieldIllustration } from "@/components/illustrations/spot";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { MarketingNav } from "@/components/layout/marketing-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface Corridor {
  origin: { iso2: string; name: string };
  destination: { iso2: string; name: string };
}

/**
 * Server Component: usa `API_URL` (URL de la API vista desde el servidor de Next).
 * `NEXT_PUBLIC_API_URL` es una URL de navegador y solo queda como respaldo (R-40).
 */
async function fetchCorridors(): Promise<Corridor[]> {
  const base =
    process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3006/api/v1";
  try {
    const res = await fetch(`${base}/corridors`, { next: { revalidate: 300 } });
    if (!res.ok) {
      // la landing no debe romperse, pero el fallo queda en el log del servidor
      console.error(`[landing] GET ${base}/corridors respondió ${res.status}`);
      return [];
    }
    const body = (await res.json()) as { success: boolean; data: Corridor[] };
    return body.success ? body.data : [];
  } catch (error) {
    console.error(`[landing] GET ${base}/corridors falló`, error);
    return [];
  }
}

const AUDIENCES: {
  title: string;
  icon: LucideIcon;
  image: string;
  imageAlt: string;
  imageClass: string;
  steps: string[];
}[] = [
  {
    title: "Para compradores",
    icon: Package,
    image: "/buyer.png",
    imageAlt: "Compradora con un paquete de Bringo en casa",
    imageClass: "object-[70%_center]",
    steps: [
      "Crea el pedido con el enlace del producto.",
      "Un viajero verificado con viaje a tu país reclama el pedido.",
      "Sigue el estado del pedido desde tu cuenta.",
      "Recibe el paquete y confirma la entrega.",
    ],
  },
  {
    title: "Para viajeros",
    icon: Plane,
    image: "/bringo-traveler.png",
    imageAlt: "Viajero con maleta y un paquete de Bringo en el aeropuerto",
    imageClass: "object-[30%_center]",
    steps: [
      "Verifica tu identidad con documento y selfie.",
      "Publica tu viaje: origen, destino y fecha.",
      "Reclama los pedidos disponibles en tu ruta.",
      "Entrega el paquete y recibe el pago indicado en el pedido.",
    ],
  },
];

const TRUST_POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: UserCheck,
    title: "Viajeros verificados",
    body: "Verificación de identidad con documento y selfie antes del primer pedido.",
  },
  {
    icon: Lock,
    title: "Pago retenido",
    body: "Bringo retiene el pago y el viajero cobra cuando el paquete se entrega en destino.",
  },
  {
    icon: ShieldCheck,
    title: "Datos de contacto protegidos",
    body: "Comprador y viajero no intercambian teléfono ni datos personales.",
  },
  {
    icon: History,
    title: "Seguimiento del pedido",
    body: "Historial de estados desde la compra hasta la entrega.",
  },
  {
    icon: Star,
    title: "Reputación del viajero",
    body: "Calificación de entregas anteriores, visible en el pedido.",
  },
  {
    icon: LifeBuoy,
    title: "Reporte de incidencias",
    body: "Reporte desde el pedido, con revisión del equipo de operación.",
  },
];

/** Pasos del mockup del producto (etiquetas cortas del flujo del comprador). */
const MOCK_PROGRESS = [
  { label: "Asignado", done: true },
  { label: "Comprado", done: true },
  { label: "En camino", done: true },
  { label: "Entregado", done: false },
];

const DARK_OUTLINE =
  "border-on-dark/30 bg-transparent text-on-dark hover:bg-on-dark/10 hover:text-on-dark";

function RouteCode({ origin, destination }: { origin: string; destination: string }) {
  return (
    <span className="inline-flex items-center gap-2 number-display">
      {origin}
      <ArrowRight aria-hidden className="size-4" />
      <span className="sr-only">a</span>
      {destination}
    </span>
  );
}

export default async function LandingPage() {
  const corridors = await fetchCorridors();

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />

      {/* ===== hero-band-dark (firma del design system) ===== */}
      <section className="bg-surface-dark px-4 pt-28 pb-16 text-on-dark sm:px-6 sm:pt-32 sm:pb-24 lg:pt-36">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
          <div className="space-y-6 sm:space-y-8">
            <h1 className="display-xl">Compras en Estados Unidos, entregadas por viajeros verificados</h1>
            <p className="body-md max-w-xl text-on-dark-soft">
              Crea un pedido con el enlace del producto. Un viajero verificado con viaje a tu país
              lo trae y el pago queda retenido hasta la entrega.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/registro">Crear pedido</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className={DARK_OUTLINE}>
                <Link href="/registro">Publicar viaje</Link>
              </Button>
            </div>
          </div>

          {/* product-ui-card-dark: mockup del producto real */}
          <div className="relative lg:pb-12">
            <Card className="gap-0 border-0 bg-surface-dark-elevated py-0 text-on-dark shadow-none">
              <CardContent className="space-y-6 p-5 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <IconTile icon={Package} tone="dark" />
                    <div className="min-w-0">
                      <p className="truncate title-md">iPhone 15 Pro</p>
                      <p className="caption text-on-dark-soft">Tienda en EE. UU.</p>
                    </div>
                  </div>
                  <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-surface-dark px-3 text-xs font-medium text-primary">
                    <span aria-hidden className="size-1.5 rounded-full bg-current" />
                    En camino
                  </span>
                </div>

                <dl className="divide-y divide-on-dark/10">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="body-sm text-on-dark-soft">Ruta</dt>
                    <dd>
                      <RouteCode origin="US" destination="SV" />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="body-sm text-on-dark-soft">Total estimado</dt>
                    <dd className="number-display">$1,162.40</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="body-sm text-on-dark-soft">Viajero</dt>
                    <dd className="flex items-center gap-1.5 number-display text-semantic-up">
                      <Star aria-hidden className="size-4 fill-current" />
                      4.9
                    </dd>
                  </div>
                </dl>

                <ol aria-label="Progreso del pedido" className="grid grid-cols-4 gap-2">
                  {MOCK_PROGRESS.map((step) => (
                    <li key={step.label} className="space-y-2">
                      <span
                        aria-hidden
                        className={step.done ? "block h-1 rounded-full bg-primary" : "block h-1 rounded-full bg-on-dark/15"}
                      />
                      <span className={step.done ? "caption text-on-dark" : "caption text-on-dark-soft"}>
                        {step.label}
                      </span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card className="absolute -bottom-3 -left-6 hidden w-72 -rotate-3 gap-0 border-0 bg-surface-dark-elevated py-0 text-on-dark shadow-none ring-1 ring-on-dark/10 lg:block">
              <CardContent className="flex items-center gap-3 p-5">
                <IconTile icon={ShieldCheck} tone="dark" className="text-primary" />
                <div>
                  <p className="title-sm">Viajero verificado</p>
                  <p className="caption text-on-dark-soft">Documento y selfie revisados</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ===== cómo funciona (banda blanca) ===== */}
      <section id="como-funciona" className="scroll-mt-4 bg-background px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-[1200px] space-y-10 sm:space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="display-lg text-ink">Cómo funciona</h2>
            <p className="body-md text-body-text">
              Precio fijo calculado al crear el pedido. Sin subastas ni negociación.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {AUDIENCES.map((audience, index) => (
              <Card key={audience.title} className="gap-0 overflow-hidden py-0">
                <div className="relative aspect-[16/9] w-full bg-surface-soft">
                  <Image
                    src={audience.image}
                    alt={audience.imageAlt}
                    fill
                    priority={index === 0}
                    sizes="(min-width: 1024px) 588px, 100vw"
                    className={`object-cover ${audience.imageClass}`}
                  />
                </div>
                <CardContent className="space-y-6 p-5 sm:p-8">
                  <div className="flex items-center gap-3">
                    <IconTile icon={audience.icon} />
                    <h3 className="display-sm text-ink">{audience.title}</h3>
                  </div>
                  <ol className="space-y-4">
                    {audience.steps.map((step, i) => (
                      <li key={step} className="flex gap-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft caption-strong text-primary">
                          {i + 1}
                        </span>
                        <span className="body-md pt-0.5 text-body-text">{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ===== confianza y seguridad (banda gris suave) ===== */}
      <section id="seguridad" className="scroll-mt-4 bg-surface-soft px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-[1200px] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <div className="space-y-6">
            <h2 className="display-lg text-ink">Confianza y seguridad</h2>
            <div className="h-24 w-32 sm:h-36 sm:w-48">
              <ShieldIllustration />
            </div>
          </div>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {TRUST_POINTS.map((point) => (
              <li key={point.title} className="flex gap-4">
                <IconTile icon={point.icon} />
                <div className="space-y-1">
                  <h3 className="title-sm text-ink">{point.title}</h3>
                  <p className="body-sm text-body-text">{point.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== corredores (banda blanca, datos reales) ===== */}
      <section id="corredores" className="scroll-mt-4 bg-background px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-[1200px] space-y-10">
          <div className="flex items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="display-lg text-ink">Rutas disponibles</h2>
              <p className="body-md text-body-text">Corredores habilitados para pedidos y viajes.</p>
            </div>
            <div className="hidden h-28 w-40 shrink-0 sm:block">
              <RouteIllustration />
            </div>
          </div>

          {corridors.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {corridors.map((c) => (
                <Card key={`${c.origin.iso2}-${c.destination.iso2}`} className="gap-0 py-0">
                  <CardContent className="space-y-3 p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink">
                        <RouteCode origin={c.origin.iso2} destination={c.destination.iso2} />
                      </span>
                      <Badge variant="secondary" className="text-semantic-up">
                        <span aria-hidden className="size-1.5 rounded-full bg-current" />
                        Activa
                      </Badge>
                    </div>
                    <p className="body-md text-body-text">
                      {c.origin.name} – {c.destination.name}
                    </p>
                  </CardContent>
                </Card>
              ))}
              <div className="flex flex-col justify-center gap-1 rounded-[24px] border border-dashed border-hairline p-5 sm:p-6">
                <p className="title-sm text-ink">Nuevas rutas</p>
                <p className="body-sm text-body-text">Se publican en esta lista al habilitarse.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-[24px] border border-dashed border-hairline p-6 text-center">
              <p className="body-md text-body-text">Rutas no disponibles en este momento.</p>
            </div>
          )}
        </div>
      </section>

      {/* ===== cta-band-dark ===== */}
      <section className="bg-surface-dark px-4 py-16 text-center text-on-dark sm:px-6 sm:py-24">
        <div className="mx-auto max-w-[720px] space-y-6 sm:space-y-8">
          <div className="space-y-3">
            <h2 className="display-lg">Crea tu cuenta</h2>
            <p className="body-md text-on-dark-soft">
              Activa el perfil de comprador, el de viajero o ambos.
            </p>
          </div>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/registro">Crear cuenta</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={DARK_OUTLINE}>
              <Link href="/login">Iniciar sesión</Link>
            </Button>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
