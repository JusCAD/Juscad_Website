"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { createKeyAction, revokeKeyAction, type CreateKeyState } from "./actions";

type KeyRow = { id: number; name: string; display_prefix: string; created_at: string | null; last_used_at: string | null; revoked: boolean };

const TRY_CALLS = {
  std: { label: "Search standards", method: "POST", path: "/v1/standards/search", body: { query: "safety requirements for industrial robot arms", limit: 3 } },
  reg: { label: "Search regulations", method: "POST", path: "/v1/regulations/search", body: { query: "electronics registration", jurisdiction: ["IN"], limit: 3 } },
  cmp: { label: "Search components", method: "POST", path: "/v1/components/search", body: { query: "deep groove ball bearing", filters: { bore_diameter_mm: 20 }, limit: 3 } },
  me: { label: "Check my key and credits", method: "GET", path: "/v1/me", body: null },
} as const;
type CallId = keyof typeof TRY_CALLS;

const COMMAND_TABS: [string, string][] = [
  ["test_search", "Test call (curl)"],
  ["linux_macos", "Linux / macOS"],
  ["windows_powershell", "Windows PowerShell"],
  ["setup_claude_code", "Claude Code (MCP)"],
];

const when = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : "Never";

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked: the text stays selectable */
        }
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

type Row = Record<string, unknown>;
function summary(r: Row): [string, string] {
  const id = (r.designation ?? r.manufacturer_part_number ?? r.regulation_id ?? r.citation_label ?? r.id ?? "") as string;
  const title = (r.title ?? r.name ?? r.description ?? r.summary ?? "") as string;
  return [String(id), String(title)];
}

export function KeysWorkspace({ keys, maxKeys, apiBase }: { keys: KeyRow[]; maxKeys: number | null; apiBase: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<CreateKeyState, FormData>(createKeyAction, {});
  const [tab, setTab] = useState(COMMAND_TABS[0][0]);
  // Until the visitor types a key, "Try it now" uses the key they just created.
  const [typedKey, setTryKey] = useState<string | null>(null);
  const tryKey = typedKey ?? state.key?.api_key ?? "";
  const [call, setCall] = useState<CallId>("std");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ status: number; data: unknown } | null>(null);

  const active = keys.filter((k) => !k.revoked);
  const atLimit = maxKeys !== null && active.length >= maxKeys;

  async function runTry() {
    const c = TRY_CALLS[call];
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch(`${apiBase}${c.path}`, {
        method: c.method,
        headers: { Authorization: `Bearer ${tryKey.trim()}`, ...(c.body ? { "Content-Type": "application/json" } : {}) },
        body: c.body ? JSON.stringify(c.body) : undefined,
      });
      setResult({ status: res.status, data: await res.json().catch(() => null) });
      router.refresh(); // credits used
    } catch {
      setResult({ status: 0, data: { error: { message: "Could not reach the API. Check your connection and try again." } } });
    } finally {
      setRunning(false);
    }
  }

  const data = result?.data as { results?: Row[]; error?: { code?: string; message?: string; hint?: string }; meta?: { credits_charged?: number; placeholder_data?: boolean } } | null;

  return (
    <>
      {/* Create */}
      <section className="panel p-6 md:p-8" aria-labelledby="create-key">
        <p id="create-key" className="type-tech text-muted mb-3">{active.length === 0 ? "Get started" : "Create a key"}</p>
        {active.length === 0 && !state.key && (
          <p className="type-body text-fg mb-6">Your Free plan is ready. Create your API key to start calling the API. No payment or card needed.</p>
        )}
        {atLimit && !state.key ? (
          <p className="type-body text-muted">
            Your plan allows {maxKeys} active key{maxKeys === 1 ? "" : "s"}. Revoke one below to create a new key.
          </p>
        ) : (
          <form action={formAction} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="field grow">
              <label htmlFor="key-name" className="field-label">Key name</label>
              <input id="key-name" name="name" className="field-input" placeholder="e.g. My laptop" maxLength={60} defaultValue={active.length === 0 ? "My first key" : ""} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Creating…" : active.length === 0 ? "Get my free API key" : "Create key"}
            </button>
          </form>
        )}
        {state.error && <p className="status mt-5 border border-danger/40 px-4 py-3 text-danger" role="alert">{state.error}</p>}

        {state.key && (
          <div className="mt-6 border border-blue bg-blue-soft/30 p-5 flex flex-col gap-4" role="status">
            <div>
              <p className="type-tech text-fg mb-1">Your new API key</p>
              <p className="type-body text-muted">Copy it now and keep it secret. For your security we show it only once.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <code className="type-tech text-fg break-all select-all bg-canvas border border-line px-3 py-2 grow">{state.key.api_key}</code>
              <CopyButton text={state.key.api_key} label="Copy key" />
            </div>
            <div>
              <div className="flex flex-wrap gap-2 mb-3" role="tablist" aria-label="Setup commands">
                {COMMAND_TABS.map(([id, label]) => (
                  <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                    className={`btn btn-sm ${tab === id ? "btn-primary" : "btn-ghost"}`}>{label}</button>
                ))}
              </div>
              <pre className="type-tech text-fg bg-canvas border border-line p-4 overflow-x-auto whitespace-pre-wrap break-all">{state.key.commands[tab]}</pre>
              <div className="mt-3"><CopyButton text={state.key.commands[tab] ?? ""} label="Copy command" /></div>
            </div>
          </div>
        )}
      </section>

      {/* List */}
      <section className="panel p-6 md:p-8" aria-labelledby="your-keys">
        <p id="your-keys" className="type-tech text-muted mb-6">Your keys</p>
        {keys.length === 0 ? (
          <p className="type-body text-muted">No keys yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-line">
                  <th className="py-2 pr-4 font-normal">Name</th>
                  <th className="py-2 pr-4 font-normal">Key</th>
                  <th className="py-2 pr-4 font-normal">Created</th>
                  <th className="py-2 pr-4 font-normal">Last used</th>
                  <th className="py-2 font-normal"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} className={`border-b border-line last:border-0 ${k.revoked ? "text-muted" : "text-fg"}`}>
                    <td className="py-3 pr-4">{k.name}</td>
                    <td className="py-3 pr-4 type-tech">{k.display_prefix}…</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{when(k.created_at)}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{when(k.last_used_at)}</td>
                    <td className="py-3 text-right">
                      {k.revoked ? (
                        <span className="type-tech">Revoked</span>
                      ) : (
                        <form action={revokeKeyAction} onSubmit={(e) => { if (!confirm(`Revoke "${k.name}"? Apps using it will stop working.`)) e.preventDefault(); }}>
                          <input type="hidden" name="id" value={k.id} />
                          <button type="submit" className="btn btn-ghost btn-sm text-danger">Revoke</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Try it */}
      <section className="panel p-6 md:p-8 lg:col-span-2" aria-labelledby="try-it">
        <p id="try-it" className="type-tech text-muted mb-3">Try it now</p>
        <p className="type-body text-muted mb-6">Make a real call with your key, right here. Each call uses credits like any other.</p>
        <div className="grid gap-4 md:grid-cols-[1fr_auto_auto] md:items-end">
          <div className="field">
            <label htmlFor="try-key" className="field-label">API key</label>
            <input id="try-key" className="field-input type-tech" value={tryKey} onChange={(e) => setTryKey(e.target.value)} placeholder="jc_live_…" autoComplete="off" spellCheck={false} />
          </div>
          <div className="field">
            <label htmlFor="try-call" className="field-label">Call</label>
            <select id="try-call" className="field-input" value={call} onChange={(e) => setCall(e.target.value as CallId)}>
              {Object.entries(TRY_CALLS).map(([id, c]) => <option key={id} value={id}>{c.label}</option>)}
            </select>
          </div>
          <button type="button" className="btn btn-primary" onClick={runTry} disabled={running || tryKey.trim().length < 12}>
            {running ? "Running…" : "Run call"}
          </button>
        </div>
        <p className="type-tech text-muted mt-3 break-all">{TRY_CALLS[call].method} {apiBase}{TRY_CALLS[call].path}</p>

        {result && (
          <div className="mt-6 flex flex-col gap-4" aria-live="polite">
            {result.status >= 200 && result.status < 300 ? (
              <p className="type-body text-fg">
                Success · HTTP {result.status}
                {data?.meta?.credits_charged !== undefined && <> · {data.meta.credits_charged} credit{data.meta.credits_charged === 1 ? "" : "s"} used</>}
                {data?.meta?.placeholder_data && <> · <span className="text-muted">sample data</span></>}
              </p>
            ) : (
              <p className="status border border-danger/40 px-4 py-3 text-danger" role="alert">
                {result.status ? `HTTP ${result.status} · ` : ""}{data?.error?.message ?? "The call failed."} {data?.error?.hint ?? ""}
              </p>
            )}
            {Array.isArray(data?.results) && data.results.length > 0 && (
              <ul className="divide-y divide-line border border-line">
                {data.results.map((r, i) => {
                  const [id, title] = summary(r);
                  return <li key={i} className="px-4 py-3 flex flex-col sm:flex-row sm:gap-4"><span className="type-tech text-fg shrink-0">{id}</span><span className="text-sm text-muted">{title}</span></li>;
                })}
              </ul>
            )}
            <details>
              <summary className="type-tech text-muted cursor-pointer">Full JSON response</summary>
              <pre className="type-tech text-fg bg-canvas border border-line p-4 mt-3 overflow-x-auto max-h-[28rem]">{JSON.stringify(result.data, null, 2)}</pre>
            </details>
          </div>
        )}
      </section>
    </>
  );
}
