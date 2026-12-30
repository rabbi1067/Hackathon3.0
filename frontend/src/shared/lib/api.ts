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
