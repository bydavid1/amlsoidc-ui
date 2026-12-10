import { z } from "zod";
import { hasAtMostTwoDecimals } from "./order-prefill";

/** Contrato de OrderResponseDto del backend. */
export const sizeCategorySchema = z.enum(["SMALL", "MEDIUM", "LARGE"]);
export type SizeCategory = z.infer<typeof sizeCategorySchema>;

/**
 * Tamaño del paquete: alimenta el pricing y el juicio del viajero («si cabe»).
 * `luggage` es la referencia de equipaje; `examples`, productos habituales.
 * También lo usa la curaduría de `/admin`.
 */
export const SIZE_UI: Record<SizeCategory, { label: string; luggage: string; examples: string }> = {
  SMALL: {
    label: "Pequeño",
    luggage: "Bolso de mano",
    examples: "Audífonos, perfume, reloj, cosméticos",
  },
  MEDIUM: {
    label: "Mediano",
    luggage: "Maleta de mano",
    examples: "Teléfono, tablet, laptop, zapatos",
  },
  LARGE: {
    label: "Grande",
    luggage: "Maleta facturada",
    examples: "Consola de videojuegos, freidora de aire, cafetera",
  },
};

/** Respuesta de `GET /pricing/quote`: solo el total, sin desglose. */
export const pricingQuoteSchema = z.object({ estimatedTotal: z.coerce.number() });
export type PricingQuote = z.infer<typeof pricingQuoteSchema>;

export const orderSchema = z.object({
  id: z.string(),
  status: z.string(),
  fulfillmentStatus: z.string().nullable(),
  fulfillmentType: z.string().nullable(),
  displayStatus: z.string(),
  productName: z.string(),
  productUrl: z.string(),
  estimatedPriceAmount: z.coerce.number(),
  estimatedPriceCurrency: z.string(),
  sizeCategory: sizeCategorySchema,
  // el Buyer solo ve el total aproximado; el split del servicio es dato interno
  estimatedTotalAmount: z.coerce.number(),
  originCountryId: z.string(),
  destinationCountryId: z.string(),
  destinationCityId: z.string(),
  neededBy: z.string().nullable(),
  createdAt: z.string(),
});
export type Order = z.infer<typeof orderSchema>;

export const timelineEntrySchema = z.object({
  fromState: z.string().nullable(),
  toState: z.string(),
  actor: z.string().nullable(),
  occurredAt: z.string(),
});

/** Percepción sin contacto: solo nombre de pila + reputación del viajero. */
export const travelerPublicSchema = z.object({
  firstName: z.string().nullable(),
  reputationScore: z.coerce.number(),
  reputationCount: z.coerce.number(),
});
export type TravelerPublic = z.infer<typeof travelerPublicSchema>;

export const orderDetailSchema = orderSchema.extend({
  timeline: z.array(timelineEntrySchema),
  traveler: travelerPublicSchema.nullable(),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;

/** Fila del listado (OrderListRow del backend). */
export const orderListRowSchema = z.object({
  id: z.string(),
  productName: z.string(),
  originCountryId: z.string(),
  destinationCountryId: z.string(),
  status: z.string(),
  fulfillmentStatus: z.string().nullable(),
  sizeCategory: z.string(),
  estimatedTotalAmount: z.coerce.number(),
  createdAt: z.string(),
});
export type OrderListRow = z.infer<typeof orderListRowSchema>;

/** Formulario de creación — mismas reglas que CreateOrderDto del backend. */
export const createOrderFormSchema = z.object({
  destinationCountryId: z.string().min(1, "Elige el país de entrega"),
  destinationCityId: z.string().min(1, "Elige la ciudad de entrega"),
  productName: z
    .string()
    .min(2, "Mínimo 2 caracteres")
    .max(200, "Máximo 200 caracteres"),
  productUrl: z
    .url("Introduce un enlace válido")
    .max(2000, "El enlace es demasiado largo"),
  estimatedPriceAmount: z
    .number("Ingresa el precio estimado")
    .min(0, "El precio no puede ser negativo")
    .max(1_000_000, "Precio fuera de rango")
    .refine(hasAtMostTwoDecimals, "Máximo 2 decimales"),
  sizeCategory: z.enum(["SMALL", "MEDIUM", "LARGE"], "Selecciona el tamaño del paquete"),
  neededBy: z
    .string()
    .optional()
    .refine((value) => {
      if (!value) return true;
      const parsed = new Date(`${value}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const maxDate = new Date(today);
      maxDate.setDate(maxDate.getDate() + 120);
      return parsed >= today && parsed <= maxDate;
    }, "Elige una fecha entre hoy y los próximos 120 días"),
});
export type CreateOrderFormValues = z.infer<typeof createOrderFormSchema>;
