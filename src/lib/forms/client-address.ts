/**
 * Client address used as a rate-limit key. The first X-Forwarded-For value is
 * chosen by the client, so it is never used. On Vercel x-real-ip is the connecting
 * client; the fallback is the last X-Forwarded-For entry, the one the nearest proxy appended.
 */
export function clientAddressFromHeaders(headers: { get(name: string): string | null }): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const chain = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  return chain.at(-1) ?? "unknown";
}
