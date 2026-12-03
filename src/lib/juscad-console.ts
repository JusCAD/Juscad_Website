import "server-only";

import { createClient } from "@/lib/supabase/server";
import { API_INTERNAL_URL } from "@/lib/juscad-api";

/**
 * Server-side calls to the JusCAD API's account endpoints (/console/api/*) on behalf of the signed-in website user.
 * The API verifies the user's Supabase access token itself; the website never sees raw keys after creation.
 */

export type Usage = { used: number; limit: number | null };

export type ApiKeyRow = {
  id: number;
  name: string;
  display_prefix: string;
  created_at: string | null;
  last_used_at: string | null;
  revoked: boolean;
};

export type Overview = {
  email: string;
  plan: {
    tier: string;
    tier_name: string;
    billing_source: string;
    blocked: boolean;
    credits: Usage;
    cad_downloads: Usage;
    requests_today: Usage;
    credits_expire_at: string | null;
    rate_limit_per_minute: number | null;
    max_active_api_keys: number | null;
  };
  keys: ApiKeyRow[];
  checkout_enabled: boolean;
  api_base_url: string;
};

export type NewKey = { api_key: string; id: number; display_prefix: string; commands: Record<string, string> };

export class ConsoleError extends Error {
  constructor(public status: number, public code: string, message: string, public hint?: string) {
    super(message);
  }
}

async function accessToken(): Promise<string> {
  const supabase = await createClient();
  if (!supabase) throw new ConsoleError(503, "NOT_CONFIGURED", "Sign-in is not configured on this site.");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new ConsoleError(401, "NOT_SIGNED_IN", "Please sign in again.");
  return session.access_token;
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  return request<T>(`/console/api${path}`, init);
}

/** Any API path, with the signed-in user's token (the console routes above, and the harness sign-in approval). */
async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await accessToken();
  let res: Response;
  try {
    res = await fetch(`${API_INTERNAL_URL}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${token}`, ...(init.body ? { "Content-Type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new ConsoleError(503, "API_UNREACHABLE", "The JusCAD API is not reachable right now. Try again in a minute.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ConsoleError(res.status, e.code ?? "ERROR", e.message ?? `Request failed (${res.status}).`, e.hint);
  }
  return data as T;
}

export const getOverview = () => call<Overview>("/overview");
export const createKey = (name: string) => call<NewKey>("/keys", { method: "POST", body: { name } });
export const revokeKey = (id: number) => call<{ ok: boolean }>(`/keys/${id}/revoke`, { method: "POST" });

// JusCAD harness sign-in (the code the harness shows, approved here with the juscad.com account)
export type HarnessMachine = { id: string; machine_name: string; created_at: string | null; last_check: string | null; expires_at: string | null; status: string };
export const answerHarnessCode = (userCode: string, decision: "approve" | "deny") =>
  request<{ status: string; machine_name: string }>("/v1/harness/device/approve", { method: "POST", body: { user_code: userCode, decision } });
export const listHarnessMachines = () => call<{ sessions: HarnessMachine[] }>("/harness-sessions");
export const signOutHarnessMachine = (id: string) => call<{ id: string; status: string }>(`/harness-sessions/${encodeURIComponent(id)}/revoke`, { method: "POST" });
