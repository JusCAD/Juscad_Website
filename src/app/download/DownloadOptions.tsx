"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { AppleLogo, LinuxLogo, WindowsLogo } from "@phosphor-icons/react";
import { type ConnectorRelease, formatMegabytes } from "@/lib/connector-release";
import type { PlatformId, Release } from "@/lib/releases";

const ICONS = {
  macos: AppleLogo,
  ubuntu: LinuxLogo,
  windows: WindowsLogo,
} as const;

function detectPlatform(): PlatformId | null {
  const platform = navigator.platform ?? "";
  const agent = navigator.userAgent;
  if (/Win/.test(platform)) return "windows";
  if (/Mac/.test(platform)) return "macos";
  if (/Linux/.test(platform) || /Ubuntu/i.test(agent)) return "ubuntu";
  return null;
}

function subscribeToPlatform() {
  return () => {};
}

function serverPlatform(): PlatformId | null {
  return null;
}

export function DownloadOptions({
  releases,
  signedIn,
  connector,
}: {
  releases: Release[];
  signedIn: boolean;
  connector: ConnectorRelease | null;
}) {
  const current = useSyncExternalStore(subscribeToPlatform, detectPlatform, serverPlatform);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <ConnectorCard connector={connector} yours={current === "windows"} />
      {releases.map((release) => {
        const Icon = ICONS[release.id];
        const yours = current === release.id;
        const available = release.status === "ready" && release.href;
        return (
          <section
            key={release.id}
            className={`panel flex flex-col p-6 md:p-8 ${yours ? "border-fg" : ""}`}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <Icon size={28} weight="regular" aria-hidden="true" />
              <p className="status">
                {yours ? "This computer" : release.status === "ready" ? "Beta" : "Coming soon"}
              </p>
            </div>
            <h2 className="text-fg mb-2 text-2xl font-[550]">{release.name}</h2>
            <p className="type-body text-muted mb-6">
              Version {release.version}
              {release.arch ? ` · ${release.arch}` : ""}
              {release.requirement ? ` · ${release.requirement}` : ""}
            </p>
            {release.fileName && (
              <p className="type-tech text-muted mb-6 break-all">{release.fileName}</p>
            )}
            <ol className="type-body text-muted mb-8 flex list-decimal flex-col gap-3 pl-5">
              {release.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {release.status === "soon" ? (
              <button type="button" className="btn btn-primary mt-auto self-start" disabled>
                Coming soon
              </button>
            ) : !signedIn ? (
              <Link href="/sign-in?next=/download" className="btn btn-primary mt-auto self-start">
                Sign in to download
              </Link>
            ) : available ? (
              <a className="btn btn-primary mt-auto self-start" href={release.href ?? undefined}>
                Download for {release.name}
              </a>
            ) : (
              <button type="button" className="btn btn-primary mt-auto self-start" disabled>
                Download link coming
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** The Windows connector: the latest release from the update manifest. Downloading needs no account; using JusCAD does. */
function ConnectorCard({ connector, yours }: { connector: ConnectorRelease | null; yours: boolean }) {
  const Icon = ICONS.windows;
  const status = yours ? "This computer" : !connector ? "Unavailable" : connector.version.includes("-") ? "Preview" : "Available";
  const fileName = connector ? connector.url.slice(connector.url.lastIndexOf("/") + 1) : null;

  return (
    <section className={`panel flex flex-col p-6 md:p-8 ${yours ? "border-fg" : ""}`}>
      <div className="mb-6 flex items-start justify-between gap-4">
        <Icon size={28} weight="regular" aria-hidden="true" />
        <p className="status">{status}</p>
      </div>
      <h2 className="text-fg mb-2 text-2xl font-[550]">Windows</h2>
      <p className="type-body text-muted mb-2">
        {connector ? `JusCAD connector ${connector.version}` : "JusCAD connector"}
        {connector?.size ? ` · ${formatMegabytes(connector.size)}` : ""}
        {connector?.released ? ` · released ${connector.released}` : ""}
      </p>
      <p className="type-body text-muted mb-6">
        Windows 10 or 11, 64-bit. Works with SOLIDWORKS 2022 or newer, Autodesk Fusion 360, and KiCad 10 (boards), in any
        combination.
      </p>
      <div className="type-body text-muted mb-6 flex flex-col gap-3">
        <p>
          Windows shows &ldquo;Unknown publisher&rdquo; until the installer is code-signed; then choose More info, then Run anyway.
        </p>
        <p>
          <strong className="text-fg">What it does:</strong> installs JusCAD for your Windows account only, with no administrator
          password. It adds the JusCAD add-in to each CAD program it finds on this computer, and starts JusCAD when you sign in to
          Windows if that option stays ticked.
        </p>
        <p>
          <strong className="text-fg">If Windows warns you:</strong> the installer is not code-signed yet, so Windows can say it
          protected your PC. Choose More info, then Run anyway. To check the file first, compare its SHA-256 below with the value
          PowerShell gives for <code>Get-FileHash</code> on the downloaded file.
        </p>
      </div>
      {connector ? (
        <>
          <p className="type-tech text-muted mb-2 break-all">{fileName}</p>
          <p className="type-tech text-muted mb-6 break-all">SHA-256 (to check the file): {connector.sha256}</p>
          {connector.notes && <p className="type-body text-muted mb-6">{connector.notes}</p>}
        </>
      ) : (
        <p className="type-body text-muted mb-6">
          The download list could not be loaded just now. Try again in a few minutes.
        </p>
      )}
      <ol className="type-body text-muted mb-8 flex list-decimal flex-col gap-3 pl-5">
        <li>
          Close SOLIDWORKS and Fusion, then run the installer. It installs for your Windows account only, so no administrator
          password is needed. If Windows says it protected your PC, choose More info, then Run anyway (the installer is not
          code-signed yet).
        </li>
        <li>
          Your browser opens juscad.com with a sign-in code already filled in. Sign in with your JusCAD account and click{" "}
          <strong>Approve</strong>. Missed it? Open <strong>JusCAD</strong> from the Start menu: it reopens the page.
        </li>
        <li>
          Open SOLIDWORKS or Fusion. The JusCAD add-in loads by itself and its pane connects. Use the pane, or open{" "}
          <strong>JusCAD</strong> from the Start menu to work in the browser.
        </li>
        <li>
          Something not right? Right-click the JusCAD icon near the clock: it shows which account the computer uses, and{" "}
          <em>Save diagnostics to Desktop</em> collects the logs for support.
        </li>
      </ol>
      <details className="type-body text-muted mb-8">
        <summary className="cursor-pointer">Where JusCAD installs, and how to remove it</summary>
        <ul className="mt-3 flex list-disc flex-col gap-2 pl-5">
          <li>
            Program: <code>%LOCALAPPDATA%\Programs\JusCAD</code>
          </li>
          <li>
            Your sign-in, settings and logs: <code>%LOCALAPPDATA%\JusCAD</code>. It also keeps short-lived copies of designs
            saved before each change JusCAD makes (version history), in <code>version-staging</code>; the newest 50 and
            anything from the last 7 days are kept.
          </li>
          <li>
            Fusion add-in, if Fusion is installed: <code>%APPDATA%\Autodesk\Autodesk Fusion 360\API\AddIns\JusCADFusion</code>
          </li>
          <li>SOLIDWORKS add-in, if SOLIDWORKS is installed: registered for your Windows account only.</li>
          <li>Start menu: JusCAD, JusCAD files and logs, Uninstall JusCAD. Nothing else on your computer changes, and your CAD files stay where they are.</li>
          <li>To remove JusCAD: Settings, then Apps, then JusCAD, then Uninstall (or Uninstall JusCAD in the Start menu).</li>
        </ul>
      </details>
      {connector ? (
        <a className="btn btn-primary mt-auto self-start" href={connector.url}>
          Download the Windows installer
        </a>
      ) : (
        <button type="button" className="btn btn-primary mt-auto self-start" disabled>
          Download not available
        </button>
      )}
    </section>
  );
}
