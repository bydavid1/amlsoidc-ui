"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { apiGet, apiGetWithMeta, apiPost, apiPut } from "@/lib/api/client";
import { OrderStatus } from "@/components/status/order-status";
import { ApiError } from "@/lib/api/types";
import {
  ADMIN_PAGE_SIZE,
  collectPages,
  CursorPage,
  EXPORT_PAGE_SIZE,
} from "./pagination";

// ---------- schemas ----------

export const adminOrderSchema = z.object({
  id: z.string(),
  status: z.string(),
  flowType: z.string(),
  flowStep: z.string(),
  fulfillmentStatus: z.string().nullable(),
  productName: z.string(),
  buyerEmail: z.string(),
  travelerName: z.string().nullable().optional().default(null),
  travelerEmail: z.string().nullable().optional().default(null),
  originCountryId: z.string(),
  destinationCountryId: z.string(),
  createdAt: z.string(),
  sizeCategory: z.string(),
  estimatedPriceAmount: z.coerce.number(),
  travelerRewardAmount: z.coerce.number(),
  platformFeeAmount: z.coerce.number(),
  buyerTotalAmount: z.coerce.number(),
  /**
   * Servicio pagado por el comprador (regla del gate de compra, 2026-12-10).
   * Opcional para tolerar una API anterior: `undefined` no bloquea la compra.
   */
  servicePaid: z.boolean().optional(),
});
export type AdminOrder = z.infer<typeof adminOrderSchema>;

export const adminTimelineEntrySchema = z.object({
  fromState: z.string().nullable(),
  toState: z.string(),
  actor: z.string().nullable(),
  occurredAt: z.string(),
});
export type AdminTimelineEntry = z.infer<typeof adminTimelineEntrySchema>;

export const adminOrderDetailSchema = adminOrderSchema.extend({
  timeline: z.array(adminTimelineEntrySchema),
});
export type AdminOrderDetail = z.infer<typeof adminOrderDetailSchema>;

export const payoutSchema = z.object({
  paymentId: z.string(),
  orderId: z.string(),
  productName: z.string(),
  travelerFirstName: z.string().nullable(),
  travelerPhone: z.string().nullable(),
  rewardAmount: z.coerce.number(),
  payoutStatus: z.enum(["NOT_DUE", "DUE", "PAID_OUT"]),
  paidAt: z.string().nullable(),
  payoutAt: z.string().nullable(),
});
export type Payout = z.infer<typeof payoutSchema>;

export const refundSchema = z.object({
  paymentId: z.string(),
  orderId: z.string(),
  amount: z.coerce.number(),
  currency: z.string(),
});
export type Refund = z.infer<typeof refundSchema>;

export const disputeSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "REJECTED"]),
  reason: z.string(),
  createdAt: z.string(),
});
export type Dispute = z.infer<typeof disputeSchema>;

export const adminUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string().nullable(),
  phone: z.string().nullable(),
  roles: z.array(z.string()),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  travelerProfileId: z.string().nullable().optional().default(null),
  createdAt: z.string(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

export const userStatusAuditEntrySchema = z.object({
  id: z.string(),
  action: z.enum(["SUSPENDED", "REACTIVATED"]),
  reason: z.string().nullable(),
  changedByUserId: z.string(),
  createdAt: z.string(),
});
export type UserStatusAuditEntry = z.infer<typeof userStatusAuditEntrySchema>;

export const adminUserDetailSchema = adminUserSchema.extend({
  buyerProfileId: z.string().nullable().optional().default(null),
  statusHistory: z.array(userStatusAuditEntrySchema),
});
export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;

const identityDocumentTypeSchema = z.enum(["DUI", "PASSPORT", "DRIVER_LICENSE", "NATIONAL_ID"]);
export type IdentityDocumentType = z.infer<typeof identityDocumentTypeSchema>;

export const kycArtifactSchema = z.object({
  id: z.string(),
  caseId: z.string(),
  type: z.enum(["DOCUMENT_FRONT", "DOCUMENT_BACK", "SELFIE", "OTHER"]),
  storageKey: z.string(),
  mimeType: z.string(),
  sizeBytes: z.coerce.number(),
  checksumSha256: z.string().nullable(),
  uploadedAt: z.string(),
});
export type KycArtifact = z.infer<typeof kycArtifactSchema>;

export const kycDecisionSchema = z.object({
  id: z.string(),
  caseId: z.string(),
  decision: z.enum(["APPROVE", "REJECT", "REQUEST_RETRY"]),
  reason: z.string(),
  decidedByUserId: z.string(),
  decidedAt: z.string(),
});
export type KycDecision = z.infer<typeof kycDecisionSchema>;

export const kycCaseSchema = z.object({
  id: z.string(),
  travelerProfileId: z.string(),
  status: z.enum(["SUBMITTED", "IN_REVIEW", "APPROVED", "REJECTED", "RETRY_REQUESTED"]),
  documentCountryIso2: z.string(),
  documentType: identityDocumentTypeSchema,
  documentFingerprint: z.string(),
  submittedAt: z.string(),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
  travelerProfile: z.object({
    id: z.string(),
    user: z.object({
      id: z.string(),
      email: z.string(),
      firstName: z.string().nullable(),
    }),
  }),
  artifacts: z.array(kycArtifactSchema),
  manualDecisions: z.array(kycDecisionSchema),
});
export type KycCase = z.infer<typeof kycCaseSchema>;

export const blocklistEntrySchema = z.object({
  id: z.string(),
  documentCountryIso2: z.string(),
  documentType: identityDocumentTypeSchema,
  documentFingerprint: z.string(),
  reason: z.string(),
  blockedByUserId: z.string(),
  blockedAt: z.string(),
  unblockedByUserId: z.string().nullable(),
  unblockedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type BlocklistEntry = z.infer<typeof blocklistEntrySchema>;

export const travelerRiskProfileSchema = z.object({
  travelerProfileId: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string().nullable(),
    phone: z.string().nullable(),
  }),
  reputationScore: z.coerce.number(),
  reputationCount: z.coerce.number(),
  assignmentsTotal: z.coerce.number(),
  incidentsTotal: z.coerce.number(),
  successRate: z.coerce.number().nullable(),
  trips: z.array(
    z.object({
      assignmentId: z.string(),
      orderId: z.string(),
      productName: z.string(),
      orderStatus: z.string(),
      claimedAt: z.string(),
    }),
  ),
  limitOverride: z
    .object({
      id: z.string(),
      travelerProfileId: z.string(),
      maxOrderValueAmount: z.coerce.number(),
      currency: z.string(),
      reason: z.string(),
      changedByUserId: z.string(),
      createdAt: z.string(),
      updatedAt: z.string(),
    })
    .nullable(),
  limitAuditLogs: z.array(
    z.object({
      id: z.string(),
      travelerProfileId: z.string(),
      action: z.enum(["CREATED", "UPDATED", "REMOVED"]),
      fromAmount: z.coerce.number().nullable(),
      toAmount: z.coerce.number().nullable(),
      currency: z.string(),
      reason: z.string(),
      changedByUserId: z.string(),
      createdAt: z.string(),
    }),
  ),
});
export type TravelerRiskProfile = z.infer<typeof travelerRiskProfileSchema>;

export const artifactViewUrlSchema = z.object({
  url: z.string(),
  expiresAt: z.string(),
});
export type ArtifactViewUrl = z.infer<typeof artifactViewUrlSchema>;

export const activeFlowSettingSchema = z.object({
  activeFlowType: z.enum([
    "TRAVELER_PURCHASES_PRODUCT",
    "BRINGO_PURCHASES_DIRECT_DELIVERY",
    "BRINGO_PURCHASES_HUB_DELIVERY",
  ]),
});
export type ActiveFlowSetting = z.infer<typeof activeFlowSettingSchema>;

export const adminOrdersSummarySchema = z.object({
  byFlow: z.array(z.object({ flowType: z.string(), count: z.coerce.number() })),
  byStep: z.array(z.object({ step: z.string(), count: z.coerce.number() })),
  pendingActionCount: z.coerce.number(),
});
export type AdminOrdersSummary = z.infer<typeof adminOrdersSummarySchema>;

export const adminModerationSummarySchema = z.object({
  kycPendingCount: z.coerce.number(),
  blockedDocumentsCount: z.coerce.number(),
  travelersWithLimitOverrideCount: z.coerce.number(),
  suspendedUsersCount: z.coerce.number(),
});
export type AdminModerationSummary = z.infer<typeof adminModerationSummarySchema>;

// ---------- queries ----------

export function useAdminOrdersSummary(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "dashboard", "orders-summary"],
    queryFn: async () =>
      adminOrdersSummarySchema.parse(await apiGet("/admin/dashboard/orders-summary")),
    enabled,
    refetchInterval: 30_000,
  });
}

export function useAdminModerationSummary(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "dashboard", "moderation-summary"],
    queryFn: async () =>
      adminModerationSummarySchema.parse(await apiGet("/admin/dashboard/moderation-summary")),
    enabled,
    refetchInterval: 30_000,
  });
}

// ---------- colas paginadas (R-06/R-45) ----------

/**
 * Una página de un listado con cursor: `data` es el array y `meta.nextCursor`
 * es null en la última página. Se parsea con Zod aquí, nunca en un componente.
 */
async function fetchCursorPage<T>(
  url: string,
  schema: z.ZodType<T>,
  params: Record<string, unknown>,
): Promise<CursorPage<T>> {
  const { data, meta } = await apiGetWithMeta<unknown>(url, params);
  return { items: z.array(schema).parse(data), nextCursor: meta.nextCursor ?? null };
}

interface PageArgs {
  cursor: string | null;
  limit?: number;
}

type PayoutFilter = "DUE" | "PAID_OUT";
type DisputeFilter = Dispute["status"];

/** Lectores de una página por cola. Los usan los hooks y las exportaciones CSV. */
export const adminPages = {
  /** `status` tipado con el enum del backbone: la API responde 400 ante un valor fuera del enum (R-15). */
  orders: ({ cursor, limit = ADMIN_PAGE_SIZE, status }: PageArgs & { status?: OrderStatus }) =>
    fetchCursorPage("/admin/orders", adminOrderSchema, { limit, cursor: cursor ?? undefined, status }),
  payouts: ({ cursor, limit = ADMIN_PAGE_SIZE, status }: PageArgs & { status?: PayoutFilter }) =>
    fetchCursorPage("/admin/payouts", payoutSchema, { limit, cursor: cursor ?? undefined, status }),
  refunds: ({ cursor, limit = ADMIN_PAGE_SIZE }: PageArgs) =>
    fetchCursorPage("/admin/refunds", refundSchema, { limit, cursor: cursor ?? undefined }),
  disputes: ({ cursor, limit = ADMIN_PAGE_SIZE, status }: PageArgs & { status?: DisputeFilter }) =>
    fetchCursorPage("/admin/disputes", disputeSchema, { limit, cursor: cursor ?? undefined, status }),
  /** FIFO por fecha de envío (el más antiguo primero). */
  kycCases: ({ cursor, limit = ADMIN_PAGE_SIZE }: PageArgs) =>
    fetchCursorPage("/admin/kyc/cases", kycCaseSchema, { limit, cursor: cursor ?? undefined }),
  blocklist: ({ cursor, limit = ADMIN_PAGE_SIZE }: PageArgs) =>
    fetchCursorPage("/admin/identity/blocklist", blocklistEntrySchema, { limit, cursor: cursor ?? undefined }),
  users: ({ cursor, limit = ADMIN_PAGE_SIZE, q }: PageArgs & { q?: string }) =>
    fetchCursorPage("/admin/users", adminUserSchema, {
      limit,
      cursor: cursor ?? undefined,
      ...(q ? { q } : {}),
    }),
};

/**
 * Cola con «Cargar más». La clave debe quedar bajo el prefijo que invalidan las
 * mutaciones (`["admin","orders"]`, `["admin","payouts"]`…). Al refrescar, TanStack
 * vuelve a pedir todas las páginas cargadas en orden.
 */
function useAdminList<T>(
  queryKey: readonly unknown[],
  fetchPage: (cursor: string | null) => Promise<CursorPage<T>>,
  options: { enabled?: boolean; refetchInterval?: number | false } = {},
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled: options.enabled,
    refetchInterval: options.refetchInterval,
  });
}

/** Solo la primera página: recuento de inicio («50+» si hay más). */
function useAdminQueueHead<T>(
  queryKey: readonly unknown[],
  fetchFirstPage: () => Promise<CursorPage<T>>,
  enabled: boolean,
) {
  return useQuery({ queryKey, queryFn: fetchFirstPage, enabled, refetchInterval: 30_000 });
}

export function useAdminOrders(status?: OrderStatus) {
  return useAdminList(
    ["admin", "orders", "list", status ?? "ALL"],
    (cursor) => adminPages.orders({ cursor, status }),
    { refetchInterval: 30_000 },
  );
}

export function useAdminOrder(orderId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["admin", "orders", "detail", orderId],
    queryFn: async () =>
      adminOrderDetailSchema.parse(await apiGet(`/admin/orders/${orderId}`)),
    enabled: Boolean(orderId) && (options.enabled ?? true),
    refetchInterval: 30_000,
  });
}

export function usePayouts(status?: PayoutFilter) {
  return useAdminList(
    ["admin", "payouts", "list", status ?? "ALL"],
    (cursor) => adminPages.payouts({ cursor, status }),
    { refetchInterval: 30_000 },
  );
}

export function usePayoutsHead(status: PayoutFilter, enabled: boolean) {
  return useAdminQueueHead(
    ["admin", "payouts", "head", status],
    () => adminPages.payouts({ cursor: null, status }),
    enabled,
  );
}

export function useRefunds() {
  return useAdminList(["admin", "refunds", "list"], (cursor) => adminPages.refunds({ cursor }), {
    refetchInterval: 30_000,
  });
}

export function useRefundsHead(enabled: boolean) {
  return useAdminQueueHead(["admin", "refunds", "head"], () => adminPages.refunds({ cursor: null }), enabled);
}

export function useDisputes(status?: DisputeFilter) {
  return useAdminList(
    ["admin", "disputes", "list", status ?? "ALL"],
    (cursor) => adminPages.disputes({ cursor, status }),
    { refetchInterval: 30_000 },
  );
}

export function useDisputesHead(status: DisputeFilter, enabled: boolean) {
  return useAdminQueueHead(
    ["admin", "disputes", "head", status],
    () => adminPages.disputes({ cursor: null, status }),
    enabled,
  );
}

/** Documento completo para búsquedas exactas (la API calcula el fingerprint). */
export interface DocumentQuery {
  countryIso2: string;
  type: IdentityDocumentType;
  number: string;
}

/**
 * Búsqueda de usuarios. Con documento, el número viaja en el CUERPO de un POST
 * y nunca en la query string, que acaba en logs y en el historial (R-19). La
 * búsqueda por documento es exacta (a lo sumo un usuario activo) y su endpoint no
 * acepta cursor: se trata como una única página.
 */
export function useAdminUsers(q: string, document?: DocumentQuery) {
  return useAdminList(["admin", "users", "list", q, document ?? null], async (cursor) =>
    document
      ? {
          items: z.array(adminUserSchema).parse(await apiPost("/admin/users/search-by-document", { document })),
          nextCursor: null,
        }
      : adminPages.users({ cursor, q }),
  );
}

export function useAdminUser(userId: string | null) {
  return useQuery({
    queryKey: ["admin", "users", "detail", userId],
    queryFn: async () => adminUserDetailSchema.parse(await apiGet(`/admin/users/${userId}`)),
    enabled: Boolean(userId),
  });
}

export function useActiveFlowSetting() {
  return useQuery({
    queryKey: ["admin", "settings", "fulfillment-flow"],
    queryFn: async () =>
      activeFlowSettingSchema.parse(await apiGet("/admin/settings/fulfillment-flow")),
  });
}

export function useKycCases() {
  return useAdminList(["admin", "kyc", "queue"], (cursor) => adminPages.kycCases({ cursor }), {
    refetchInterval: 30_000,
  });
}

export function useKycCase(caseId: string | null) {
  return useQuery({
    queryKey: ["admin", "kyc", "cases", caseId],
    queryFn: async () => kycCaseSchema.parse(await apiGet(`/admin/kyc/cases/${caseId}`)),
    enabled: Boolean(caseId),
  });
}

/** Link firmado y temporal para ver un documento/selfie; se refresca antes de expirar mientras esté visible. */
export function useKycArtifactViewUrl(caseId: string, artifactId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "kyc", "cases", caseId, "artifacts", artifactId, "view-url"],
    queryFn: async () =>
      artifactViewUrlSchema.parse(
        await apiGet(`/admin/kyc/cases/${caseId}/artifacts/${artifactId}/view-url`),
      ),
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchInterval: enabled ? 240_000 : false,
  });
}

/**
 * Blocklist activa. Con documento, búsqueda exacta por POST (R-19: nunca en la
 * URL); ese endpoint no acepta cursor y devuelve a lo sumo el bloqueo activo del
 * documento: se trata como una única página.
 */
export function useBlocklist(document?: DocumentQuery) {
  return useAdminList(["admin", "identity", "blocklist", "list", document ?? null], async (cursor) =>
    document
      ? {
          items: z.array(blocklistEntrySchema).parse(await apiPost("/admin/identity/blocklist/search", { document })),
          nextCursor: null,
        }
      : adminPages.blocklist({ cursor }),
  );
}

export function useTravelerRiskProfile(travelerProfileId: string | null) {
  return useQuery({
    queryKey: ["admin", "travelers", travelerProfileId, "risk-profile"],
    queryFn: async () =>
      travelerRiskProfileSchema.parse(
        await apiGet(`/admin/travelers/${travelerProfileId}/risk-profile`),
      ),
    enabled: Boolean(travelerProfileId),
  });
}

// ---------- exportaciones CSV ----------

/**
 * Todas las páginas de una cola para exportar, con tope de `EXPORT_ROW_CAP`
 * filas (`truncated` avisa si la API tenía más).
 */
export const adminExports = {
  payouts: (status?: PayoutFilter) =>
    collectPages((cursor) => adminPages.payouts({ cursor, status, limit: EXPORT_PAGE_SIZE })),
  refunds: () => collectPages((cursor) => adminPages.refunds({ cursor, limit: EXPORT_PAGE_SIZE })),
  orders: (status?: OrderStatus) =>
    collectPages((cursor) => adminPages.orders({ cursor, status, limit: EXPORT_PAGE_SIZE })),
};

// ---------- mutations ----------

function adminMutation<TVars>(
  fn: (vars: TVars) => Promise<unknown>,
  successMessage: string,
  invalidate: string[][],
  errorMessages: Record<string, string> = {},
) {
  return function useAdminMutation() {
    const queryClient = useQueryClient();
    const refresh = () => {
      for (const key of invalidate) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    };
    return useMutation({
      mutationFn: fn,
      onSuccess: () => {
        toast.success(successMessage);
        refresh();
      },
      onError: (error) => {
        if (error instanceof ApiError) {
          const message = errorMessages[error.code];
          if (message) {
            toast.error(message);
            refresh();
            return;
          }
          // 409: el registro cambió de estado (otra persona actuó); no es un bug
          if (error.status === 409) {
            toast.error("El registro cambió de estado. Se actualizó la información.");
            refresh();
            return;
          }
        }
        toast.error("No se pudo completar la acción.");
      },
    });
  };
}

export const useConfirmHubReception = adminMutation(
  (vars: { orderId: string; travelerScore?: number; note?: string }) =>
    apiPost(`/admin/orders/${vars.orderId}/confirm-hub-reception`, {
      travelerScore: vars.travelerScore,
      note: vars.note,
    }),
  "Recepción en hub confirmada. Pago al viajero liberado.",
  [["admin"]],
);

export const useMarkPayoutPaid = adminMutation(
  (paymentId: string) => apiPost(`/admin/payouts/${paymentId}/mark-paid`),
  "Pago al viajero marcado como pagado.",
  [["admin", "payouts"]],
);

export const useMarkRefunded = adminMutation(
  (paymentId: string) => apiPost(`/admin/payments/${paymentId}/mark-refunded`),
  "Reembolso marcado como ejecutado.",
  [["admin", "refunds"]],
);

export const useResolveDispute = adminMutation(
  (vars: { disputeId: string; resolution: "RESOLVED" | "REJECTED"; orderOutcome: "CANCEL_ORDER" | "RESUME_ORDER" }) =>
    apiPost(`/admin/disputes/${vars.disputeId}/resolve`, {
      resolution: vars.resolution,
      orderOutcome: vars.orderOutcome,
    }),
  "Disputa resuelta.",
  [["admin"]],
);

export const useSuspendUser = adminMutation(
  (vars: { userId: string; reason: string }) =>
    apiPost(`/admin/users/${vars.userId}/suspend`, { reason: vars.reason }),
  "Usuario suspendido.",
  [["admin", "users"]],
);

export const useReactivateUser = adminMutation(
  (vars: { userId: string; reason?: string }) =>
    apiPost(`/admin/users/${vars.userId}/reactivate`, { reason: vars.reason }),
  "Usuario reactivado.",
  [["admin", "users"]],
);

export const useCreateRecommended = adminMutation(
  (vars: {
    name: string;
    productUrl: string;
    estimatedPriceAmount: number;
    sizeCategory: string;
    originCountryId: string;
  }) => apiPost("/admin/recommended-products", vars),
  "Producto recomendado publicado.",
  [["catalog"]],
);

export const useDeactivateRecommended = adminMutation(
  (id: string) => apiPost(`/admin/recommended-products/${id}/deactivate`),
  "Producto recomendado retirado.",
  [["catalog"]],
);

export const useSetActiveFlowSetting = adminMutation(
  (vars: {
    activeFlowType:
      | "TRAVELER_PURCHASES_PRODUCT"
      | "BRINGO_PURCHASES_DIRECT_DELIVERY"
      | "BRINGO_PURCHASES_HUB_DELIVERY";
    reason?: string;
  }) => apiPost("/admin/settings/fulfillment-flow", vars),
  "Flujo activo actualizado. Aplica a los pedidos nuevos.",
  [["admin", "settings", "fulfillment-flow"], ["admin", "orders"]],
);

export const useRegisterProcurement = adminMutation(
  (orderId: string) => apiPost(`/admin/orders/${orderId}/register-procurement`),
  "Compra registrada.",
  [["admin", "orders"], ["admin", "dashboard"]],
  {
    // R-52: la API exige el servicio pagado por el comprador. Los datos de pedido
    // de admin no traen el estado del pago, así que la UI no puede anticiparlo.
    PAYMENT_REQUIRED: "El comprador no ha pagado el servicio. Registra la compra cuando el pago esté confirmado.",
  },
);

export const useRegisterTracking = adminMutation(
  (vars: { orderId: string; trackingNumber: string }) =>
    apiPost(`/admin/orders/${vars.orderId}/register-tracking`, {
      trackingNumber: vars.trackingNumber,
    }),
  "Número de guía registrado.",
  [["admin", "orders"], ["admin", "dashboard"]],
);

export const useDispatchToBuyer = adminMutation(
  (orderId: string) => apiPost(`/admin/orders/${orderId}/dispatch-to-buyer`),
  "Despacho al comprador registrado.",
  [["admin", "orders"], ["admin", "dashboard"]],
);

export const useDecideKycCase = adminMutation(
  (vars: { caseId: string; decision: "APPROVE" | "REJECT" | "REQUEST_RETRY"; reason: string }) =>
    apiPost(`/admin/kyc/cases/${vars.caseId}/decision`, {
      decision: vars.decision,
      reason: vars.reason,
    }),
  "Decisión KYC registrada.",
  [["admin", "kyc"], ["admin", "dashboard"]],
  {
    // R-18: un expediente APPROVED o REJECTED no admite una nueva decisión
    KYC_CASE_ALREADY_RESOLVED: "El expediente ya tiene una decisión final.",
    KYC_ARTIFACTS_REQUIRED: "El expediente no tiene documento y selfie; no se puede aprobar.",
    REASON_REQUIRED: "El motivo debe tener entre 5 y 500 caracteres.",
  },
);

export const useBlockDocument = adminMutation(
  (vars: {
    document: { countryIso2: string; type: IdentityDocumentType; number: string };
    reason: string;
  }) => apiPost("/admin/identity/blocklist", vars),
  "Documento bloqueado.",
  [["admin", "identity", "blocklist"], ["admin", "dashboard"]],
);

export const useUnblockDocument = adminMutation(
  (id: string) => apiPost(`/admin/identity/blocklist/${id}/unblock`),
  "Documento desbloqueado.",
  [["admin", "identity", "blocklist"], ["admin", "dashboard"]],
);

export const useSetTeamRoles = adminMutation(
  (vars: { userId: string; roles: string[] }) =>
    apiPut(`/admin/users/${vars.userId}/roles`, { roles: vars.roles }),
  "Roles actualizados.",
  [["admin", "users"]],
);

export const useAdjustTravelerLimit = adminMutation(
  (vars: { travelerProfileId: string; maxOrderValueAmount: number; currency: string; reason: string }) =>
    apiPost(`/admin/travelers/${vars.travelerProfileId}/limit-override`, {
      maxOrderValueAmount: vars.maxOrderValueAmount,
      currency: vars.currency,
      reason: vars.reason,
    }),
  "Límite del viajero actualizado.",
  [["admin", "travelers"], ["admin", "users"]],
);
