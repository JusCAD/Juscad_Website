"use client";

import { useId, useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";

export type Snippet = { id: string; label: string; note: string; code: string };

export function QuickstartTabs({ snippets }: { snippets: Snippet[] }) {
  const [active, setActive] = useState(snippets[0]?.id);
  const [copied, setCopied] = useState(false);
  const baseId = useId();
  const current = snippets.find((s) => s.id === active) ?? snippets[0];

  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
        <div role="tablist" aria-label="Quickstart" className="segmented flex-wrap">
          {snippets.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${s.id}`}
              aria-selected={s.id === current.id}
              aria-controls={`${baseId}-panel`}
              onClick={() => setActive(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={copy} className="btn btn-ghost btn-sm" aria-live="polite">
          {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${current.id}`} className="p-4 md:p-6">
        <p className="type-body text-muted mb-4">{current.note}</p>
        <pre className="type-tech text-fg bg-canvas border border-line rounded-[4px] p-4 overflow-x-auto whitespace-pre text-[0.8125rem] leading-relaxed">
          <code>{current.code}</code>
        </pre>
      </div>
    </div>
  );
}
