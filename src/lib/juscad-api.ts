import "server-only";

/**
 * Data for the /api-platform page. Prices, limits and credit costs are founder-decided and live in the API's
 * founder_numbers.json; the page reads them from the public GET /v1/plans endpoint instead of hard-coding them.
 */

export type Plan = {
  id: string;
  name: string;
  contact_sales: boolean;
  /** List price in USD (shown everywhere). */
  price_usd?: number | null;
  /** What checkout charges buyers in India (Razorpay, before GST unless price_includes_tax). */
  price_inr: number | null;
  price_includes_tax: boolean;
  checkout_amount_inr: number | null;
  credits_included: number | null;
  credit_validity_days: number | null;
  rate_limit_per_minute: number | null;
  daily_request_cap: number | null;
  cad_downloads_included: number | null;
  max_results_per_request: number;
  max_active_api_keys: number | null;
  scopes: string[];
  mcp_access: boolean;
  commercial_use: boolean;
  support: { channel: string; first_response_hours: number | null };
};

export type Plans = {
  product: string;
  api_version: string;
  numbers_version: string;
  status: string;
  /** Currency of list prices (USD). */
  currency: string;
  /** Currency checkout charges in (INR via Razorpay). */
  checkout_currency?: string;
  tax: { name: string | null; rate_percent: number | null };
  billing_model: string;
  credit_costs: Record<string, number>;
  tiers: Plan[];
  /** false = paid packs are shown as "Coming soon". */
  checkout_enabled?: boolean;
};

/** Server-side address of the API (pricing and the API keys page). Set JUSCAD_API_URL=http://127.0.0.1:8000 for local dev. */
export const API_INTERNAL_URL =(process.env.JUSCAD_API_URL || "https://api.juscad.com").replace(/\/$/, "");

/** Public address shown to developers in examples. */
export const API_PUBLIC_URL = (process.env.NEXT_PUBLIC_JUSCAD_API_URL ?? "https://api.juscad.com").replace(/\/$/, "");

export async function getPlans(): Promise<Plans | null> {
  try {
    const res = await fetch(`${API_INTERNAL_URL}/v1/plans`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as Plans;
  } catch {
    return null;
  }
}
