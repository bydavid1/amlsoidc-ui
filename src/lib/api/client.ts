import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { tokenStore } from "@/lib/auth/token-store";
import { ApiError, ApiErrorEnvelope, ApiEnvelope, ApiMeta } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3006/api/v1";

/**
 * Cliente HTTP de Bringo:
 * 1) adjunta el Bearer token;
 * 2) des-envuelve el envelope { success, data, meta } UNA sola vez;
 * 3) ante 401 UNAUTHENTICATED hace UN refresh single-flight y reintenta.
 *
 * Single-flight es obligatorio: el backend ROTA el refresh token en cada uso
 * y detecta reuso (revoca la familia). Dos refresh concurrentes con el mismo
 * token = sesión muerta. Por eso todas las peticiones en vuelo esperan la
 * misma promesa de refresh.
 */
export const http: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

http.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// -------- refresh single-flight (por pestaña) + lock entre pestañas (R-07) --------
let refreshInFlight: Promise<boolean> | null = null;

export interface AuthPayload {
  user: { id: string; email: string; roles: string[]; status: string };
  accessToken: string;
  refreshToken: string;
}

/**
 * El refresh token vive en localStorage y lo comparten todas las pestañas.
 * La rotación del backend es condicional (R-21): si dos refresh llegan con el
 * MISMO token, el segundo recibe 401 REFRESH_TOKEN_REUSED y se revoca la
 * familia completa (sesión cerrada en todas las pestañas). Para evitarlo:
 * 1) la rotación se serializa entre pestañas con la Web Locks API;
 * 2) dentro del lock se RELEE el refresh token de localStorage (otra pestaña
 *    pudo rotarlo): nunca se reenvía un token ya consumido;
 * 3) la pestaña que rota difunde el access token nuevo por BroadcastChannel,
 *    y las demás lo adoptan sin volver a rotar.
 */
const REFRESH_LOCK_NAME = "bringo.auth.refresh";
const AUTH_CHANNEL_NAME = "bringo.auth";

interface RotatedMessage {
  type: "rotated";
  accessToken: string;
  refreshToken: string;
}

const authChannel: BroadcastChannel | null =
  typeof window !== "undefined" && typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel(AUTH_CHANNEL_NAME)
    : null;

authChannel?.addEventListener("message", (event: MessageEvent<RotatedMessage>) => {
  const message = event.data;
  // solo se adopta si el refresh persistido coincide (no es un mensaje viejo)
  if (message?.type === "rotated" && tokenStore.getRefresh() === message.refreshToken) {
    tokenStore.setAccess(message.accessToken);
  }
});

async function withRefreshLock(work: () => Promise<boolean>): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    // el lock se libera cuando la promesa de `work` termina
    return await navigator.locks.request(REFRESH_LOCK_NAME, work);
  }
  // sin Web Locks (navegadores antiguos): se mantiene el single-flight por pestaña
  return work();
}

async function refreshSession(): Promise<boolean> {
  const startingRefresh = tokenStore.getRefresh();
  const startingAccess = tokenStore.getAccess();
  if (!startingRefresh) return false;

  return withRefreshLock(async () => {
    const currentRefresh = tokenStore.getRefresh();
    if (!currentRefresh) return false; // otra pestaña cerró la sesión

    // otra pestaña rotó mientras esperábamos el lock y ya nos difundió su access token
    const currentAccess = tokenStore.getAccess();
    if (currentRefresh !== startingRefresh && currentAccess && currentAccess !== startingAccess) {
      return true;
    }

    try {
      // axios "crudo" (sin interceptores) para no recursar
      const res = await axios.post<ApiEnvelope<AuthPayload>>(`${BASE_URL}/auth/refresh`, {
        refreshToken: currentRefresh,
      });
      const { accessToken, refreshToken } = res.data.data;
      tokenStore.setSession(accessToken, refreshToken);
      authChannel?.postMessage({ type: "rotated", accessToken, refreshToken } satisfies RotatedMessage);
      return true;
    } catch {
      // refresh inválido/expirado/reusado → sesión terminada
      tokenStore.clear();
      notifySessionExpired();
      return false;
    }
  });
}

function refreshOnce(): Promise<boolean> {
  refreshInFlight ??= refreshSession().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/**
 * Rehidrata la sesión al montar la app: si hay refresh token persistido,
 * lo rota para obtener un access token fresco. Devuelve si hay sesión.
 */
export function bootstrapSession(): Promise<boolean> {
  if (!tokenStore.getRefresh()) return Promise.resolve(false);
  return refreshOnce();
}

/** La UI (auth provider) se suscribe para redirigir a /login al morir la sesión. */
type SessionListener = () => void;
const sessionListeners = new Set<SessionListener>();
export function onSessionExpired(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}
function notifySessionExpired(): void {
  sessionListeners.forEach((l) => l());
}

// -------- envelope + errores + retry --------
http.interceptors.response.use(
  // éxito: entregar el envelope completo (los helpers extraen data/meta)
  (response) => response,
  async (error: AxiosError<ApiErrorEnvelope>) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data?.error;
    const requestId = error.response?.data?.meta?.requestId;
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    // 401 → intentar refresh una vez y reintentar la petición original
    if (status === 401 && body?.code === "UNAUTHENTICATED" && original && !original._retried) {
      const refreshed = await refreshOnce();
      if (refreshed) {
        original._retried = true;
        delete original.headers.Authorization; // que el request interceptor ponga el nuevo
        return http.request(original);
      }
    }

    if (body) {
      throw new ApiError(body.code, body.message, status, body.details, requestId);
    }
    // error de red / sin envelope
    throw new ApiError("NETWORK_ERROR", error.message || "Network error", status);
  },
);

// -------- helpers tipados --------
export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await http.get<ApiEnvelope<T>>(url, { params });
  return res.data.data;
}

export async function apiGetWithMeta<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<{ data: T; meta: ApiMeta }> {
  const res = await http.get<ApiEnvelope<T>>(url, { params });
  return { data: res.data.data, meta: res.data.meta };
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.post<ApiEnvelope<T>>(url, body);
  return res.data?.data as T; // 204 (logout) no trae body
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.patch<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.put<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

/** Multipart: el default de la instancia es application/json, hay que dejar que el navegador ponga el boundary correcto. */
export async function apiUpload<T>(url: string, formData: FormData): Promise<T> {
  const res = await http.post<ApiEnvelope<T>>(url, formData, {
    headers: { "Content-Type": undefined },
  });
  return res.data.data;
}
