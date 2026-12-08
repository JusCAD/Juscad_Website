import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { getConnectorRelease } from "@/lib/connector-release";
import { RELEASES } from "@/lib/releases";
import { DownloadOptions } from "./DownloadOptions";

export const metadata: Metadata = {
  title: "Downloads — JusCAD",
  description: "Download the JusCAD connector for Windows, or the beta for macOS and Ubuntu. The Windows installer needs no account. New accounts are approved automatically.",
};

export default async function DownloadPage() {
  const [viewer, connector] = await Promise.all([getViewer(), getConnectorRelease()]);

  return (
    <main className="relative z-10 min-h-[100dvh] bg-canvas pt-28 pb-24 md:pt-36">
      <div className="container-jc">
        <header className="mb-12 max-w-3xl">
          <p className="eyebrow mb-7">
            <span>Beta</span>
            <span>Live</span>
          </p>
          <h1 className="type-section text-fg mb-5">Download JusCAD</h1>
          <p className="type-lead text-muted">
            The JusCAD connector runs on your Windows computer and drives SOLIDWORKS and Fusion from the JusCAD cloud. The Windows installer downloads without an account. The macOS and Ubuntu beta, which runs inside FreeCAD, needs one; new accounts are approved automatically. Prompts and generated models are sent to the JusCAD cloud backend.
          </p>
        </header>
        <DownloadOptions releases={RELEASES} signedIn={Boolean(viewer)} connector={connector} />
      </div>
    </main>
  );
}
