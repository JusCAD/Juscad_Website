import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Checks an Authorization header against `Bearer <secret>`. Both sides are hashed
 * to fixed-length digests first so the comparison time does not depend on the
 * secret's length or content.
 */
export function bearerMatches(header: string | null, secret: string): boolean {
  const provided = createHash("sha256").update(header ?? "").digest();
  const expected = createHash("sha256").update(`Bearer ${secret}`).digest();
  return timingSafeEqual(provided, expected);
}
