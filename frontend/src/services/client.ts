export type Role = "COORD" | "VOL" | "POINT" | "SHELTER";
export type Member = {
  solo?: boolean;
  role: Role;
  scope: string;
  shift: string;
  subject?: string;
};
export type Session = {
  getAccessToken(): Promise<string | null>;
  signIn(): Promise<void>;
  signUp?(): Promise<void>;
  signOut(): Promise<void>;
};
export type Transport = {
  base: string;
  headers(): Promise<Record<string, string>>;
  session: Session;
  local: boolean;
  demo?: boolean;
};
export const hosted =
  import.meta.env.MODE === "aws" || import.meta.env.VITE_API_MODE === "aws";
export type Command = {
  key: string;
  body: Record<string, string | number | boolean>;
  path: string;
  shift: string;
};
export class Rejection extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export class ApiClient {
  constructor(public transport: Transport) {}
  async request<T>(path: string, shift: string, cmd?: Command) {
    if (cmd && cmd.shift !== shift)
      throw new Rejection(
        409,
        "SHIFT_CHANGED",
        "Shift changed. Review the new shift",
      );
    const headers = await this.transport.headers();
    if (path !== "me") headers["X-Shift-Id"] = shift;
    if (cmd) {
      headers["Content-Type"] = "application/json";
      headers["Idempotency-Key"] = cmd.key;
    }
    const res = await fetch(this.transport.base + "/" + path, {
      headers,
      credentials:
        this.transport.local && !this.transport.demo ? "include" : "omit",
      redirect: "error",
      cache: "no-store",
      method: cmd
        ? path.startsWith("needs/") || path === "volunteers/me"
          ? "PATCH"
          : "POST"
        : "GET",
      body: cmd ? JSON.stringify(cmd.body) : undefined,
      signal: AbortSignal.timeout(6500),
    });
    const json = await res.json().catch(() => null);
    if (res.status === 401 || res.status === 403) {
      throw new Rejection(
        res.status,
        json?.error?.code || "AUTH",
        json?.error?.message ||
          (res.status === 401
            ? "Session expired. Sign in again."
            : "Access denied for this account."),
      );
    }
    if (!res.ok) {
      if (
        res.status >= 500 ||
        res.status === 429 ||
        json?.error?.retryable ||
        !json?.error
      )
        throw Error("Outcome unknown");
      throw new Rejection(res.status, json.error.code, json.error.message);
    }
    if (!json?.data || !Number.isInteger(json.serverTime))
      throw Error("Invalid response");
    return { data: json.data as T, time: json.serverTime as number };
  }
}
