import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { type HarnessMachine, listHarnessMachines } from "@/lib/juscad-console";
import { answerHarnessSignIn, signOutHarnessMachineAction } from "./actions";

export const metadata: Metadata = { title: "Sign in the JusCAD harness — JusCAD", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  BAD_CODE: "Enter the code exactly as the harness shows it.",
  NO_PENDING_CODE: "No sign-in is waiting for that code. Codes last 10 minutes: start the sign-in again on your computer.",
  USER_CODE_THROTTLED: "Too many codes did not match. Wait a few minutes, then try again with the code on your screen.",
  EMAIL_NOT_VERIFIED: "Confirm your email address first (open the link JusCAD emailed you), then sign in again.",
  NOT_SIGNED_IN: "Your juscad.com session ended. Sign in again, then enter the code.",
  API_UNREACHABLE: "The JusCAD service did not answer. Try again in a minute.",
  NOT_CONFIGURED: "Sign-in is not configured on this site yet.",
  BAD_MACHINE: "That computer could not be found on your account.",
  NOT_FOUND: "That computer is not signed in on your account.",
};

type Search = { code?: string; result?: string; reason?: string; machine?: string; detail?: string; signedOut?: string };

/** The visitor's own signed-in computers (the API answers only this account's). Empty when the list cannot be read. */
async function myMachines(): Promise<HarnessMachine[]> {
  try {
    return (await listHarnessMachines()).sessions.filter((m) => m.status === "active");
  } catch {
    return [];
  }
}

export default async function VerifyPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const viewer = await requireUser(params.code ? `/verify?code=${encodeURIComponent(params.code)}` : "/verify");
  const machines = await myMachines();
  const done = params.result === "approved" || params.result === "denied";
  const error = params.result === "error" ? (params.reason === "MACHINE_LIMIT" ? params.detail || "This account is signed in on too many machines." : ERRORS[params.reason ?? ""] ?? "The sign-in could not be completed. Start it again on your computer.") : null;

  return (
    <main className="relative z-10 min-h-[100dvh] bg-canvas pt-28 pb-24 md:pt-36">
      <div className="container-jc max-w-2xl">
        <header className="mb-10">
          <p className="eyebrow mb-7"><span>JusCAD harness</span><span>Sign in</span></p>
          <h1 className="type-section text-fg mb-5">Connect your computer</h1>
          <p className="type-body text-muted">
            {params.code
              ? "JusCAD on your computer filled in its code below. Check it matches the code in the JusCAD icon near the clock, then click Approve."
              : "Enter the code JusCAD shows on your computer (right-click the JusCAD icon near the clock, or open JusCAD from the Start menu)."}{" "}
            That computer will then work under <strong className="text-fg">{viewer.user.email}</strong>.
          </p>
        </header>

        {done && params.result === "approved" && (
          <div className="status mb-8 border border-line bg-surface px-4 py-3" role="status">
            <p>
              Approved{params.machine ? ` for ${params.machine}` : ""}. The computer finishes signing in within a few seconds; you can close this page.
            </p>
            <p className="mt-2 text-muted">
              Next: open SOLIDWORKS, Fusion 360 or KiCad 10 on that computer and use JusCAD there. To check it is connected,{" "}
              <a className="underline" href="https://app.juscad.com/app/computers">open your computers in JusCAD</a>.
            </p>
          </div>
        )}
        {done && params.result === "denied" && (
          <p className="status mb-8 border border-line bg-surface px-4 py-3" role="status">Denied. That computer was not signed in.</p>
        )}
        {error && (
          <div className="status mb-8 border border-danger/40 bg-surface px-4 py-3" role="alert">
            <p>{error}</p>
            {params.reason === "MACHINE_LIMIT" && (
              <p className="mt-2 text-muted">
                Sign one computer out below (or run <code>juscad sign-out</code> on it), then approve the code again before it expires.
              </p>
            )}
          </div>
        )}

        {!done && (
          <section className="panel p-6 md:p-8">
            <form action={answerHarnessSignIn} className="flex flex-col gap-5">
              <div className="field">
                <label htmlFor="code" className="field-label">Code</label>
                <input id="code" name="code" className="field-input font-mono uppercase tracking-widest" defaultValue={params.code ?? ""} placeholder="ABCDE-FGHJK" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} minLength={8} maxLength={20} required />
              </div>
              <p className="type-body text-muted">Only approve a code you started yourself, on a computer you use.</p>
              <div className="flex gap-3">
                <button className="btn btn-primary" type="submit" name="decision" value="approve">Approve</button>
                <button className="btn btn-secondary" type="submit" name="decision" value="deny">Deny</button>
              </div>
            </form>
          </section>
        )}
        {params.signedOut && <p className="status mt-8 border border-line bg-surface px-4 py-3" role="status">Signed out. That computer must sign in again to use the harness.</p>}

        <section className="panel mt-8 p-6 md:p-8">
          <p className="type-tech text-muted mb-4">Your signed-in computers</p>
          {machines.length === 0 ? (
            <p className="type-body text-muted">None yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {machines.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-6 py-3 first:pt-0 last:pb-0">
                  <span>
                    <span className="font-[550] text-fg">{m.machine_name}</span>
                    <span className="block text-muted text-sm">signed in {m.created_at ? new Date(m.created_at).toLocaleDateString("en-GB") : "-"}{m.last_check ? `, last checked ${new Date(m.last_check).toLocaleDateString("en-GB")}` : ""}</span>
                  </span>
                  <form action={signOutHarnessMachineAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="code" value={params.code ?? ""} />
                    <button type="submit" className="btn btn-secondary">Sign out</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        {done && <Link href="/settings" className="btn btn-secondary mt-8">Back to settings</Link>}
      </div>
    </main>
  );
}
