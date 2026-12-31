export class ApiClientError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, code: string, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

const GET_CACHE_TTL_MS = 30_000;
const publicReads = new Set(["/api/v1/public/overview", "/api/v1/public/centres",
  "/api/v1/public/notices", "/api/v1/public/stories"]);
let cacheVersion = 0;
const getCache = new Map<string, { data: unknown; expiresAt: number }>();

export function clearApiCache(): void {
  cacheVersion++;
  getCache.clear();
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const cacheable = method === "GET" && publicReads.has(path) && options.cache !== "no-store";

  if (method !== "GET") {
    clearApiCache();
  }
  const version = cacheVersion;

  if (cacheable) {
    const hit = getCache.get(path);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data as T;
    }
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const send = () => fetch(path, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  let res = await send();
  // A rolling deploy can briefly disconnect the upstream. Never replay writes.
  if (method === "GET" && [502, 503, 504].includes(res.status) &&
      !res.headers.has("Retry-After") && !options.signal?.aborted) {
    await new Promise(resolve => setTimeout(resolve, 450 + Math.random() * 300));
    res = await send();
  }

  if (!res.ok) {
    let payload: { code?: string; message?: string; fieldErrors?: Record<string, string> } = {};
    try {
      payload = await res.json();
    } catch {
      // non-JSON fallback
    }
    // Session ended server-side (blocked/deleted/expired): go back to login.
    // Ordinary 403s (forbidden action, demo-account protection) stay in place.
    const sessionEnded =
      res.status === 401 ||
      (res.status === 403 && /BLOCKED|SESSION|UNAUTHORIZED|ACCOUNT_DISABLED/.test(payload.code ?? ""));
    if (
      sessionEnded &&
      typeof window !== "undefined" &&
      !path.includes("/auth/login") &&
      !path.includes("/auth/me") &&
      window.location.pathname !== "/login"
    ) {
      clearApiCache();
      window.location.assign("/login?session=ended");
    }
    throw new ApiClientError(
      res.status,
      payload.code ?? "REQUEST_FAILED",
      payload.message ?? `Request failed (${res.status})`,
      payload.fieldErrors
    );
  }

  if (res.status === 204) return undefined as T;
  const json = (await res.json()) as T;
  if (cacheable && version === cacheVersion) {
    getCache.set(path, { data: json, expiresAt: Date.now() + GET_CACHE_TTL_MS });
  }
  return json;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phoneMasked: string;
  role: "EXAMINEE" | "SCRIBE" | "AUTHORITY" | "ADMIN" | "SUPER_ADMIN";
  verified: boolean;
  demoAccount: boolean;
  avatarUrl?: string;
}
