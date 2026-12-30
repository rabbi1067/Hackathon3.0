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

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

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
  return (await res.json()) as T;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phoneMasked: string;
  role: "EXAMINEE" | "SCRIBE" | "AUTHORITY" | "ADMIN";
  verified: boolean;
  demoAccount: boolean;
  avatarUrl?: string;
}
