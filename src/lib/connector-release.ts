/**
 * The Windows connector release, read from the update manifest the connector itself reads (juscad-v2 connector/src/machine/updater.ts).
 * The release tool writes that manifest on every publish, so this page follows each release without a website deploy.
 */

export const CONNECTOR_MANIFEST_URL = "https://downloads.juscad.com/connector/latest.json";

export type ConnectorRelease = {
  version: string;
  /** The installer address (https). */
  url: string;
  /** Lower-case hex SHA-256 of the installer. */
  sha256: string;
  /** Installer size in bytes, when the manifest gives it. */
  size: number | null;
  /** Release day (YYYY-MM-DD), when the manifest gives it. */
  released: string | null;
  /** One line about the release, when the manifest gives it. */
  notes: string | null;
};

const VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const SHA256_HEX = /^[0-9a-f]{64}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Reads a manifest. Anything missing or malformed gives null: the page then says the download is not available. */
export function parseConnectorRelease(json: unknown): ConnectorRelease | null {
  if (!json || typeof json !== "object") return null;
  const m = json as Record<string, unknown>;
  if (typeof m.version !== "string" || !VERSION.test(m.version)) return null;
  if (typeof m.url !== "string") return null;
  let url: URL;
  try {
    url = new URL(m.url);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (typeof m.sha256 !== "string" || !SHA256_HEX.test(m.sha256)) return null;
  const size = typeof m.size === "number" && Number.isSafeInteger(m.size) && m.size > 0 ? m.size : null;
  const released = typeof m.released === "string" && DAY.test(m.released) ? m.released : null;
  const notes = typeof m.notes === "string" && m.notes.trim() !== "" ? m.notes.trim() : null;
  return { version: m.version, url: url.toString(), sha256: m.sha256, size, released, notes };
}

/** The current release, or null when the manifest cannot be read. Cached for a minute, so a new release shows within a minute. */
export async function getConnectorRelease(): Promise<ConnectorRelease | null> {
  try {
    const response = await fetch(CONNECTOR_MANIFEST_URL, { next: { revalidate: 60 } });
    if (!response.ok) return null;
    return parseConnectorRelease(await response.json());
  } catch {
    return null;
  }
}

/** A short size for people: "22.8 MB". */
export function formatMegabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
