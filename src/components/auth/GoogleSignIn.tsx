"use client";

import { useEffect, useRef } from "react";

/**
 * Google's own sign-in button (Google Identity Services). Google then names juscad.com, the page's origin, in its
 * sign-in prompt, instead of the Supabase project address that the redirect flow shows. The ID token it returns is
 * handed to Supabase with signInWithIdToken, so accounts and sessions stay exactly as before.
 * Docs: https://developers.google.com/identity/gsi/web/guides/overview and
 * https://supabase.com/docs/guides/auth/social-login/auth-google (Google pre-built button).
 */
export const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

type CredentialResponse = { credential: string };
type GoogleId = {
  initialize(options: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
    nonce: string;
    use_fedcm_for_prompt?: boolean;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    const script = existing ?? Object.assign(document.createElement("script"), { src: SCRIPT_SRC, async: true });
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("Google sign-in could not load.")), { once: true });
    if (!existing) document.head.appendChild(script);
  });
}

/** A raw nonce for Supabase and its SHA-256 (hex) for Google, which puts the hash in the ID token. */
async function makeNonce(): Promise<{ raw: string; hashed: string }> {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

export function GoogleSignIn({
  onToken,
  onError,
}: {
  onToken: (idToken: string, rawNonce: string) => void;
  onError: (message: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  // The latest callbacks, so the button rendered once always calls the current ones.
  const handlers = useRef({ onToken, onError });
  useEffect(() => {
    handlers.current = { onToken, onError };
  }, [onToken, onError]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ raw, hashed }] = await Promise.all([makeNonce(), loadScript()]);
        const id = window.google?.accounts.id;
        if (cancelled || !id || !host.current) return;
        id.initialize({
          client_id: googleClientId,
          nonce: hashed,
          use_fedcm_for_prompt: true,
          callback: (response) => handlers.current.onToken(response.credential, raw),
        });
        id.renderButton(host.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: Math.min(host.current.clientWidth || 360, 400),
        });
      } catch (error) {
        handlers.current.onError(error instanceof Error ? error.message : "Google sign-in could not load.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return <div ref={host} className="flex min-h-[44px] w-full justify-center" />;
}
