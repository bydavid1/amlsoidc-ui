import { Boxes, Package, ShoppingBag, type LucideIcon } from "lucide-react";
import { SIZE_UI, type SizeCategory } from "@/features/orders/schemas";

/** Icono por tamaño del encargo (`sizeCategory`). */
const SIZE_ICON: Record<SizeCategory, LucideIcon> = {
  SMALL: ShoppingBag,
  MEDIUM: Package,
  LARGE: Boxes,
};

export function sizeIcon(size: string): LucideIcon {
  return SIZE_ICON[size as SizeCategory] ?? Package;
}

export function sizeLabel(size: string): string | undefined {
  return SIZE_UI[size as SizeCategory]?.label;
}
