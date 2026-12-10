import { Container, Package, ShoppingBag } from "lucide-react";

/** Icono del tamaño del paquete en línea con texto (mismo criterio que `sizeIcon`). */
export function SizeIcon({ size, className }: { size: string; className?: string }) {
  switch (size) {
    case "SMALL":
      return <ShoppingBag aria-hidden className={className} />;
    case "LARGE":
      return <Container aria-hidden className={className} />;
    default:
      return <Package aria-hidden className={className} />;
  }
}
