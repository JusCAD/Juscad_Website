import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { API_PUBLIC_URL } from "@/lib/juscad-api";
import { ConsoleError, getOverview, type Overview, type Usage } from "@/lib/juscad-console";
import { KeysWorkspace } from "./KeysWorkspace";

export const metadata: Metadata = { title: "API keys — JusCAD", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const num = (n: number) => new Intl.NumberFormat("en-IN").format(n);

function Meter({ label, u, note }: { label: string; u: Usage; note?: string }) {
  const pct = u.limit ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 0;
  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-6 mb-2">
        <span className="text-muted">{label}</span>
        <span className="font-[550] text-fg text-right">{num(u.used)} / {u.limit === null ? "No cap" : num(u.limit)}</span>
      </div>
      {u.limit !== null && (
        <div className="h-1.5 bg-line rounded-full overflow-hidden" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full ${pct >= 90 ? "bg-danger" : "bg-blue"}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      {note && <p className="type-tech text-muted mt-2">{note}</p>}
    </div>
  );
}

export default async function ApiKeysPage() {
  const viewer = await requireUser("/api-platform/keys");
  let overview: Overview | null = null;
  let problem: string | null = null;
  try {
    overview = await getOverview();
  } catch (e) {
    problem = e instanceof ConsoleError
      ? e.code === "EMAIL_NOT_VERIFIED"
        ? "Please confirm your email address first (check your inbox), then reload this page."
        : e.message
      : "Your API account could not be loaded. Please reload in a minute.";
  }

  return (
    <main className="relative z-10 min-h-[100dvh] bg-canvas pt-28 pb-24 md:pt-36">
      <div className="container-jc">
        <header className="mb-10 max-w-3xl">
          <p className="eyebrow mb-7"><span>API</span><span>{overview?.plan.tier_name ?? "Free"}</span></p>
          <h1 className="type-section text-fg mb-5">API keys</h1>
          <p className="type-body text-muted">
            Signed in as {viewer.user.email}. Create a key, then call the JusCAD API from your code, a terminal, or an AI
            agent over MCP. <Link href="/api-platform#quickstart" className="underline">Quickstart</Link> ·{" "}
            <a href={`${API_PUBLIC_URL}/docs`} className="underline" target="_blank" rel="noopener noreferrer">API reference</a>
          </p>
        </header>

        <div className="panel-flat mb-8 p-4 md:p-5 max-w-[52rem]">
          <p className="type-tech text-fg">Preview release</p>
          <p className="type-body text-muted">
            Answers come from JusCAD&rsquo;s engineering corpus, with a source link and licence on every result. Check
            the official source before relying on a result for engineering or compliance decisions.
          </p>
        </div>

        {problem || !overview ? (
          <p className="status border border-line bg-surface px-4 py-3" role="alert">{problem}</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="panel p-6 md:p-8 lg:col-span-2" aria-labelledby="usage">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
                <p id="usage" className="type-tech text-muted">Usage · {overview.plan.tier_name} plan</p>
                <Link href="/api-platform#pricing" className="type-tech text-muted underline">
                  {overview.checkout_enabled ? "Upgrade" : "Paid plans: coming soon"}
                </Link>
              </div>
              <div className="grid gap-x-10 md:grid-cols-3 divide-y md:divide-y-0 divide-line">
                <Meter label="Credits this month" u={overview.plan.credits} note={overview.plan.blocked ? "Credits used up: calls are paused until they renew." : "Renews every month on Free."} />
                <Meter label="Requests today" u={overview.plan.requests_today} />
                <Meter label="CAD downloads" u={overview.plan.cad_downloads} note={overview.plan.rate_limit_per_minute ? `Up to ${overview.plan.rate_limit_per_minute} requests a minute.` : undefined} />
              </div>
            </section>
            <KeysWorkspace keys={overview.keys} maxKeys={overview.plan.max_active_api_keys} apiBase={API_PUBLIC_URL} />
          </div>
        )}
      </div>
    </main>
  );
}
