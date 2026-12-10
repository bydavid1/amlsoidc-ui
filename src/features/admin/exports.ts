import { statusLabel } from "@/components/status/order-status";
import type { AdminOrder, Payout, Refund } from "./api";
import { flowLabel } from "./components/admin-format";
import type { CsvColumn } from "./csv";

/**
 * Columnas de las exportaciones CSV de la consola. Solo campos que la API ya
 * devuelve: no se derivan datos nuevos. Fechas en ISO 8601 (UTC), tal como
 * llegan, para conciliar sin ambigüedad de zona horaria.
 */

const PAYOUT_STATUS_LABELS: Record<Payout["payoutStatus"], string> = {
  NOT_DUE: "No exigible",
  DUE: "Pendiente",
  PAID_OUT: "Pagado",
};

/** Pagos al viajero: para ejecutar la transferencia y conciliar. */
export const PAYOUT_COLUMNS: CsvColumn<Payout>[] = [
  { header: "ID de pago", value: (p) => p.paymentId },
  { header: "ID de pedido", value: (p) => p.orderId },
  { header: "Producto", value: (p) => p.productName },
  { header: "Viajero", value: (p) => p.travelerFirstName },
  { header: "Teléfono del viajero", value: (p) => p.travelerPhone },
  { header: "Importe", value: (p) => p.rewardAmount, decimals: 2 },
  { header: "Estado", value: (p) => PAYOUT_STATUS_LABELS[p.payoutStatus] },
  { header: "Fecha de cobro al comprador", value: (p) => p.paidAt },
  { header: "Fecha de pago al viajero", value: (p) => p.payoutAt },
];

/** Reembolsos pendientes al comprador. */
export const REFUND_COLUMNS: CsvColumn<Refund>[] = [
  { header: "ID de pago", value: (r) => r.paymentId },
  { header: "ID de pedido", value: (r) => r.orderId },
  { header: "Importe", value: (r) => r.amount, decimals: 2 },
  { header: "Moneda", value: (r) => r.currency },
];

/** Finanzas: desglose completo por pedido. */
export const ORDER_FINANCE_COLUMNS: CsvColumn<AdminOrder>[] = [
  { header: "ID de pedido", value: (o) => o.id },
  { header: "Fecha de creación", value: (o) => o.createdAt },
  { header: "Producto", value: (o) => o.productName },
  { header: "Comprador", value: (o) => o.buyerEmail },
  { header: "Viajero", value: (o) => o.travelerName ?? o.travelerEmail },
  { header: "Flujo", value: (o) => flowLabel(o.flowType) },
  { header: "Estado", value: (o) => statusLabel(o.status) },
  { header: "Precio", value: (o) => o.estimatedPriceAmount, decimals: 2 },
  { header: "Pago al viajero", value: (o) => o.travelerRewardAmount, decimals: 2 },
  { header: "Comisión", value: (o) => o.platformFeeAmount, decimals: 2 },
  { header: "Total del comprador", value: (o) => o.buyerTotalAmount, decimals: 2 },
];
