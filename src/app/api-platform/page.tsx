import type { Metadata } from "next";
import Link from "next/link";
import { API_PUBLIC_URL, getPlans, type Plan, type Plans } from "@/lib/juscad-api";
import { QuickstartTabs, type Snippet } from "./QuickstartTabs";

export const metadata: Metadata = {
  title: "API — JusCAD",
  description:
    "The JusCAD Intelligence & Catalogue API: engineering standards, regulations, components and CAD files over REST, OpenAPI and MCP. One key for any agent.",
  alternates: { canonical: "/api-platform" },
};

type Endpoint = {
  op: string;
  method: "GET" | "POST";
  path: string;
  mcp: string | null;
  scope: string;
  does: string;
};

const ENDPOINT_GROUPS: { title: string; blurb: string; items: Endpoint[] }[] = [
  {
    title: "Intelligence",
    blurb: "Standards, regulations and guidance, with citations back to the source.",
    items: [
      { op: "search_engineering_standards", method: "POST", path: "/v1/standards/search", mcp: "search_engineering_standards", scope: "intelligence:read", does: "Find standards by topic or exact designation (IS 2062, ISO 10218-1)." },
      { op: "search_engineering_regulations", method: "POST", path: "/v1/regulations/search", mcp: "search_engineering_regulations", scope: "intelligence:read", does: "Find laws and regulations that may apply to a product, by jurisdiction." },
      { op: "get_engineering_document", method: "GET", path: "/v1/documents/{document_id}", mcp: "get_engineering_document", scope: "intelligence:read", does: "One standard or regulation: metadata, permitted clauses, provenance." },
      { op: "intelligence_search", method: "POST", path: "/v1/intelligence/search", mcp: null, scope: "intelligence:read", does: "Search across all engineering knowledge in one call." },
    ],
  },
  {
    title: "Catalogue",
    blurb: "Commercial components with exact numeric filters, and CAD files you can download.",
    items: [
      { op: "search_components", method: "POST", path: "/v1/components/search", mcp: "search_components", scope: "catalogue:read", does: "Search by description or part number, with exact dimension filters." },
      { op: "get_component_details", method: "GET", path: "/v1/components/{component_id}", mcp: "get_component_details", scope: "catalogue:read", does: "Normalised specifications for one component." },
      { op: "get_component_cad", method: "POST", path: "/v1/components/{component_id}/cad-download", mcp: "get_component_cad", scope: "assets:download", does: "A signed, short-lived STEP / STL download link with a SHA-256 checksum." },
    ],
  },
  {
    title: "Account",
    blurb: "Check a key before you build on it.",
    items: [
      { op: "get_account", method: "GET", path: "/v1/me", mcp: null, scope: "any key", does: "Your tier, credits left, expiry, rate limit and today’s usage." },
    ],
  },
];

const ERRORS: { status: string; codes: string; meaning: string }[] = [
  { status: "401", codes: "MISSING_API_KEY · INVALID_API_KEY", meaning: "No key sent, or the key is wrong or revoked." },
  { status: "402", codes: "CREDITS_EXHAUSTED · QUOTA_EXCEEDED · CAD_DOWNLOAD_CAP", meaning: "Credits or the CAD allowance are used up, or the pack expired. Buy a pack to continue." },
  { status: "403", codes: "INSUFFICIENT_SCOPE", meaning: "The key does not carry the scope this endpoint needs." },
  { status: "422", codes: "INVALID_REQUEST", meaning: "The body failed validation. The error names the field and how to fix it." },
  { status: "429", codes: "RATE_LIMITED · DAILY_CAP_REACHED", meaning: "Too many requests. Wait for the Retry-After seconds, or until 00:00 UTC." },
];

const STEPS = [
  { n: "01", title: "Create an account", body: "Sign in with Google or email. The same JusCAD account you use for the beta." },
  { n: "02", title: "Get your free key", body: "One click on your API keys page. No payment, no card. Paid credit packs are coming soon." },
  { n: "03", title: "Copy your key", body: "You get the key once, with ready commands for Linux/macOS, Windows PowerShell and your agent’s MCP setup." },
  { n: "04", title: "Call it from anywhere", body: "REST from any language, OpenAPI for tool builders, MCP for Claude Code, Cursor and other agents. One key for all three." },
];

const money = (n: number, currency: string) =>
  new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: n % 1 ? 2 : 0,
  }).format(n);
const num = (n: number) => new Intl.NumberFormat("en-US").format(n);

/** List price: USD when the API publishes it, else the INR price (older API releases). */
function listPrice(plan: Plan) {
  return plan.price_usd != null ? money(plan.price_usd, "USD") : money(plan.price_inr ?? 0, "INR");
}

function snippets(base: string): Snippet[] {
  return [
    {
      id: "curl",
      label: "Linux / macOS",
      note: "Save your key once, then check it and run a first search.",
      code: [
        `export JUSCAD_API_KEY="jc_live_..."`,
        ``,
        `curl -s ${base}/v1/me -H "Authorization: Bearer $JUSCAD_API_KEY"`,
        ``,
        `curl -s -X POST ${base}/v1/standards/search \\`,
        `  -H "Authorization: Bearer $JUSCAD_API_KEY" \\`,
        `  -H "Content-Type: application/json" \\`,
        `  -d '{"query": "safety requirements for industrial robot arms", "jurisdiction": ["INTL"], "limit": 3}'`,
      ].join("\n"),
    },
    {
      id: "powershell",
      label: "PowerShell",
      note: "Sets the key for this session and for future sessions of your Windows user.",
      code: [
        `$env:JUSCAD_API_KEY = "jc_live_..."`,
        `[Environment]::SetEnvironmentVariable("JUSCAD_API_KEY", $env:JUSCAD_API_KEY, "User")`,
        ``,
        `$h = @{ Authorization = "Bearer $env:JUSCAD_API_KEY" }`,
        `Invoke-RestMethod ${base}/v1/me -Headers $h`,
        ``,
        `$body = @{ query = "deep groove ball bearing"; filters = @{ bore_diameter_mm = 20 } } | ConvertTo-Json`,
        `Invoke-RestMethod ${base}/v1/components/search -Method Post -Headers $h -ContentType "application/json" -Body $body`,
      ].join("\n"),
    },
    {
      id: "claude",
      label: "Claude Code",
      note: "Adds JusCAD as an MCP server for every project. Your agent then sees six tools it can call on its own.",
      code: `claude mcp add --scope user --transport http juscad ${base}/mcp \\\n  --header "Authorization: Bearer $JUSCAD_API_KEY"`,
    },
    {
      id: "mcp",
      label: "Other MCP clients",
      note: "Any client that supports Streamable HTTP MCP servers with headers (Cursor, VS Code, custom agents).",
      code: JSON.stringify(
        { mcpServers: { juscad: { type: "http", url: `${base}/mcp`, headers: { Authorization: "Bearer ${JUSCAD_API_KEY}" } } } },
        null,
        2,
      ),
    },
    {
      id: "python",
      label: "Python",
      note: "Plain HTTP. No SDK needed; the OpenAPI spec can generate one in any language.",
      code: [
        `import os, httpx`,
        ``,
        `api = httpx.Client(base_url="${base}",`,
        `                   headers={"Authorization": f"Bearer {os.environ['JUSCAD_API_KEY']}"})`,
        ``,
        `hits = api.post("/v1/components/search", json={`,
        `    "query": "deep groove ball bearing",`,
        `    "filters": {"bore_diameter_mm": 20, "outer_diameter_mm": {"max": 45}},`,
        `}).json()["results"]`,
        ``,
        `cad = api.post(f"/v1/components/{hits[0]['component_id']}/cad-download", json={"format": "STEP"}).json()`,
        `print(cad["asset"]["download_url"])`,
      ].join("\n"),
    },
  ];
}

function limit(v: number | null, plan: Plan, unit = "") {
  if (v === null) return plan.contact_sales ? "Custom" : "No cap";
  return `${num(v)}${unit}`;
}

function supportLabel(plan: Plan) {
  const channel = plan.support.channel.replace(/_/g, " ");
  const label = channel.charAt(0).toUpperCase() + channel.slice(1);
  return plan.support.first_response_hours ? `${label}, ${plan.support.first_response_hours} h` : label;
}

function PlanCard({ plan, plans }: { plan: Plan; plans: Plans }) {
  const isFree = (plan.price_usd ?? plan.price_inr) === 0;
  const tax = plans.tax.name && plans.tax.rate_percent ? `${plans.tax.rate_percent}% ${plans.tax.name}` : "tax";
  const rows: [string, string][] = [
    ["Rate limit", limit(plan.rate_limit_per_minute, plan, " / min")],
    ["Requests per day", limit(plan.daily_request_cap, plan)],
    ["CAD downloads", limit(plan.cad_downloads_included, plan)],
    ["Results per request", num(plan.max_results_per_request)],
    ["Active API keys", limit(plan.max_active_api_keys, plan)],
    ["MCP access", plan.mcp_access ? "Yes" : "No"],
    ["Commercial use", plan.commercial_use ? "Yes" : "No"],
    ["Support", supportLabel(plan)],
  ];
  const highlight = plan.id === "pro";

  return (
    <article className={`panel p-6 flex flex-col gap-5 ${highlight ? "border-blue" : ""}`} aria-label={`${plan.name} plan`}>
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="type-title text-fg">{plan.name}</h3>
          {highlight && <span className="type-tech-sm text-fg bg-blue-soft rounded-[3px] px-2 py-1">Recommended</span>}
        </div>
        {plan.contact_sales ? (
          <p className="type-small text-fg">Talk to us</p>
        ) : (
          <div>
            <p className="type-small text-fg">{listPrice(plan)}</p>
            <p className="type-tech text-muted mt-1 min-h-[2.8em]">
              {isFree
                ? "No payment, no card"
                : plan.price_includes_tax
                  ? "Tax included"
                  : plan.price_usd != null
                    ? `Excl. tax · in India, billed in INR + ${tax}`
                    : `+ ${tax} · ${money(plan.checkout_amount_inr ?? 0, "INR")} at checkout`}
            </p>
          </div>
        )}
        <p className="type-body text-fg">
          {plan.credits_included === null
            ? "Credits and validity by contract"
            : isFree
              ? `${num(plan.credits_included)} credits every month`
              : `${num(plan.credits_included)} credits, valid ${num(plan.credit_validity_days ?? 0)} days`}
        </p>
      </header>
      <dl className="flex flex-col border-t border-line pt-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3 py-1.5">
            <dt className="type-tech text-muted">{k}</dt>
            <dd className="text-sm text-fg text-right">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto pt-2">
        {isFree ? (
          <Link href="/api-platform/keys" className="btn btn-primary w-full">Get free API key</Link>
        ) : plan.contact_sales ? (
          <Link href="/contact" className="btn btn-secondary w-full">Contact sales</Link>
        ) : plans.checkout_enabled ? (
          <Link href="/api-platform/keys" className={`btn w-full ${highlight ? "btn-primary" : "btn-secondary"}`}>Buy {plan.name}</Link>
        ) : (
          <button type="button" disabled aria-disabled="true" className="btn btn-secondary w-full opacity-50 cursor-not-allowed">
            Coming soon
          </button>
        )}
      </div>
    </article>
  );
}

export default async function ApiPage() {
  const plans = await getPlans();
  const base = API_PUBLIC_URL;
  const cost = (op: string) => plans?.credit_costs[op];

  return (
    <main className="relative z-10 min-h-[100dvh] pt-32 md:pt-40 pb-24 md:pb-32 bg-canvas">
      <div className="container-jc">
        <header className="mb-20 md:mb-28 max-w-[62rem]">
          <p className="eyebrow mb-8">
            <span>API</span>
            <span>{plans?.api_version ?? "jc_api_v0.1.0"}</span>
            <span>Preview</span>
          </p>
          <h1 className="type-hero text-fg mb-10">Engineering knowledge, callable by any agent.</h1>
          <p className="type-lead text-muted measure mb-10">
            The JusCAD Intelligence &amp; Catalogue API gives your software and your AI agents engineering standards,
            regulations, components and CAD files. Use it over REST, describe it with OpenAPI, or plug it into an agent
            over MCP. One key works everywhere.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/api-platform/keys" className="btn btn-primary">Get free API key</Link>
            <Link href="#pricing" className="btn btn-secondary">See plans</Link>
            <Link href="#quickstart" className="btn btn-ghost">Quickstart</Link>
            <a href={`${base}/docs`} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">API reference</a>
          </div>
          <div className="panel-flat mt-12 p-4 md:p-5 flex flex-col gap-1 max-w-[52rem]">
            <p className="type-tech text-fg">Preview release</p>
            <p className="type-body text-muted">
              The Free plan is open to everyone: sign in, get a key, call the API over REST or MCP. Paid credit packs are coming soon.
              Answers come from JusCAD&rsquo;s engineering corpus: US federal regulations and NASA, DOE and FAA standards, EU
              product laws, Indian rules and BIS standard metadata, and KiCad and FreeCAD CAD models. Every result cites its
              source and licence. Paid standards (ISO, IEC, full BIS text) are not included yet. Check the official source
              before relying on a result.
            </p>
          </div>
        </header>

        <section className="mb-24 md:mb-32 border-t border-line pt-12 md:pt-16" aria-labelledby="interfaces">
          <p className="eyebrow mb-8">
            <span>01</span><span>Three ways in</span>
          </p>
          <h2 id="interfaces" className="sr-only">Interfaces</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { k: "REST", path: `${base}/v1/...`, body: "JSON over HTTPS. Bearer key in the Authorization header, or X-API-Key." },
              { k: "OpenAPI 3.1", path: `${base}/openapi.json`, body: "Machine-readable spec for code generation, GPT Actions and tool builders." },
              { k: "MCP", path: `${base}/mcp`, body: "Streamable HTTP MCP server. Agents discover the tools and call them directly." },
            ].map((i) => (
              <article key={i.k} className="panel p-6 flex flex-col gap-3">
                <h3 className="type-title text-fg">{i.k}</h3>
                <p className="type-tech text-muted break-all">{i.path}</p>
                <p className="type-body text-muted">{i.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="pricing" className="mb-24 md:mb-32 border-t border-line pt-12 md:pt-16 scroll-mt-28" aria-labelledby="price">
          <p className="eyebrow mb-8">
            <span>02</span><span>Plans</span>
          </p>
          <h2 id="price" className="type-section text-fg mb-6 max-w-[20ch]">Pay for credits, not seats.</h2>
          <p className="type-lead text-muted measure mb-12">
            Start on Free today. Paid credit packs are coming soon: buy one when you need it, packs stack, and the best tier you hold sets your limits. When paid
            credits run out or expire, paid calls stop until you top up, so there are no surprise bills.
          </p>

          {plans ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                {plans.tiers.filter((p) => !p.contact_sales).map((p) => (
                  <PlanCard key={p.id} plan={p} plans={plans} />
                ))}
              </div>
              {plans.tiers.filter((p) => p.contact_sales).map((p) => (
                <article key={p.id} className="panel-flat mt-5 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5" aria-label={`${p.name} plan`}>
                  <div className="flex flex-col gap-2">
                    <h3 className="type-title text-fg">{p.name}</h3>
                    <p className="type-body text-muted measure">
                      Custom credit volumes, limits, support response times and contract terms, with invoicing for your
                      finance team.
                    </p>
                  </div>
                  <Link href="/contact" className="btn btn-secondary shrink-0">Contact sales</Link>
                </article>
              ))}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 lg:gap-16 mt-14">
                <div>
                  <h3 className="type-title text-fg mb-3">What a credit buys</h3>
                  <p className="type-body text-muted measure-narrow">
                    Successful calls use credits. Failed calls (any 4xx or 5xx) are free, and so is a search that returns no
                    results. Checking your account is always free.
                  </p>
                </div>
                <dl className="panel divide-y divide-line">
                  {Object.entries(plans.credit_costs).map(([op, c]) => (
                    <div key={op} className="flex items-center justify-between gap-4 px-5 py-3">
                      <dt className="type-tech text-fg break-all">{op}</dt>
                      <dd className="type-tech text-muted whitespace-nowrap">{c === 0 ? "free" : `${c} credit${c === 1 ? "" : "s"}`}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className="type-tech text-muted mt-10">
                Prices in {plans.currency}, excluding tax
                {plans.checkout_currency && plans.checkout_currency !== plans.currency && plans.tax.name
                  ? `. Buyers in India pay in ${plans.checkout_currency} plus ${plans.tax.rate_percent}% ${plans.tax.name} at checkout`
                  : ""}
                . Numbers version {plans.numbers_version}
                {plans.status.startsWith("draft") ? " · draft, may change before launch" : ""}.
              </p>
            </>
          ) : (
            <div className="panel-flat p-6 max-w-[52rem]" role="status">
              <p className="type-title text-fg mb-2">Plans are unavailable right now</p>
              <p className="type-body text-muted">
                Pricing loads live from the API and it did not answer. Try again shortly, or{" "}
                <Link href="/contact" className="text-fg underline underline-offset-4 decoration-line hover:decoration-fg">contact us</Link>.
              </p>
            </div>
          )}
        </section>

        <section className="mb-24 md:mb-32 border-t border-line pt-12 md:pt-16" aria-labelledby="endpoints">
          <p className="eyebrow mb-8">
            <span>03</span><span>Endpoints</span>
          </p>
          <h2 id="endpoints" className="type-section text-fg mb-12 max-w-[20ch]">Eight calls. Every one metered and scoped.</h2>
          <div className="flex flex-col gap-14">
            {ENDPOINT_GROUPS.map((g) => (
              <div key={g.title}>
                <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-2 mb-5">
                  <h3 className="type-small text-fg">{g.title}</h3>
                  <p className="type-body text-muted md:text-right measure-narrow">{g.blurb}</p>
                </div>
                <ul className="panel divide-y divide-line">
                  {g.items.map((e) => {
                    const c = cost(e.op);
                    return (
                      <li key={e.op} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_auto] gap-3 lg:gap-8 p-5">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
                          <span className="type-tech-sm text-fg bg-blue-soft rounded-[3px] px-1.5 py-0.5">{e.method}</span>
                          <code className="type-tech text-fg text-[0.8125rem] break-all">{e.path}</code>
                        </div>
                        <p className="type-body text-muted">{e.does}</p>
                        <div className="flex lg:flex-col lg:items-end gap-x-4 gap-y-1 type-tech text-muted whitespace-nowrap">
                          <span>{c === undefined ? "—" : c === 0 ? "Free" : `${c} credit${c === 1 ? "" : "s"}`}</span>
                          <span>{e.scope}</span>
                          {e.mcp && <span className="hidden lg:inline">MCP: {e.mcp}</span>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-24 md:mb-32 border-t border-line pt-12 md:pt-16" aria-labelledby="how">
          <p className="eyebrow mb-8">
            <span>04</span><span>Getting a key</span>
          </p>
          <h2 id="how" className="type-section text-fg mb-12 max-w-[20ch]">From sign-in to first call in minutes.</h2>
          <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <li key={s.n} className="panel p-6 flex flex-col gap-3">
                <span className="type-tech text-muted">{s.n}</span>
                <h3 className="type-title text-fg">{s.title}</h3>
                <p className="type-body text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="quickstart" className="mb-24 md:mb-32 border-t border-line pt-12 md:pt-16 scroll-mt-28" aria-labelledby="qs">
          <p className="eyebrow mb-8">
            <span>05</span><span>Quickstart</span>
          </p>
          <h2 id="qs" className="type-section text-fg mb-12 max-w-[20ch]">Paste, run, done.</h2>
          <QuickstartTabs snippets={snippets(base)} />
        </section>

        <section className="mb-24 md:mb-32 border-t border-line pt-12 md:pt-16" aria-labelledby="errors">
          <p className="eyebrow mb-8">
            <span>06</span><span>Errors agents can act on</span>
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 lg:gap-16">
            <div>
              <h2 id="errors" className="type-small text-fg mb-4 max-w-[24ch]">Every error says what happened and what to do next.</h2>
              <p className="type-body text-muted measure-narrow mb-6">
                One envelope for every failure, with a stable code, a hint and a request ID for support. An agent can
                read it and recover without a human.
              </p>
              <pre className="type-tech text-fg bg-surface border border-line rounded-[4px] p-4 overflow-x-auto whitespace-pre text-[0.8125rem] leading-relaxed">
                <code>{JSON.stringify({ error: { code: "CREDITS_EXHAUSTED", message: "Your paid credits are used up or expired.", hint: "Buy a credit pack at https://console.juscad.com/billing", field: null, request_id: "req_3f9c0a1b2c4d5e6f" } }, null, 2)}</code>
              </pre>
            </div>
            <dl className="panel divide-y divide-line self-start">
              {ERRORS.map((e) => (
                <div key={e.status} className="grid grid-cols-[3rem_1fr] gap-4 p-5">
                  <dt className="type-title text-fg">{e.status}</dt>
                  <dd className="flex flex-col gap-1 min-w-0">
                    <span className="type-tech text-fg break-words">{e.codes}</span>
                    <span className="type-body text-muted">{e.meaning}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="border-t border-line pt-12 md:pt-16">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
            <div>
              <p className="eyebrow mb-8">
                <span>07</span><span>Start building</span>
              </p>
              <p className="type-small text-fg max-w-[32ch]">
                Start on the free plan. Upgrade with a credit pack when your agent needs more.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-up?next=/api-platform" className="btn btn-primary">Create a free account</Link>
              <Link href="/contact" className="btn btn-secondary">Talk to us</Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
