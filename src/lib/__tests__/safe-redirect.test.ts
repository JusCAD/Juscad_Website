import assert from "node:assert/strict";
import { test } from "node:test";
import { getSafeRedirectPath } from "../safe-redirect.ts";

const ORIGIN = "https://juscad.com";

test("cross-host redirects fall back to /settings (WX-1)", () => {
  const payloads = [
    "//evil.com",
    "/\\evil.com",
    "/%5Cevil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "/\t//evil.com",
    "https://evil.com",
    "/%2F%2Fevil.com",
    "\\evil.com",
    "javascript:alert(1)",
  ];
  for (const next of payloads) {
    const out = getSafeRedirectPath(next, ORIGIN);
    assert.equal(new URL(out, ORIGIN).origin, ORIGIN, `leaves the site: ${JSON.stringify(next)} -> ${out}`);
    // Percent-encoded forms are not decoded by the helper; they stay as same-site literal paths.
    if (!next.includes("%")) {
      assert.equal(out, "/settings", `expected fallback for ${JSON.stringify(next)}, got ${out}`);
    }
  }
});

test("missing or empty values use the fallback", () => {
  assert.equal(getSafeRedirectPath(null, ORIGIN), "/settings");
  assert.equal(getSafeRedirectPath(undefined, ORIGIN), "/settings");
  assert.equal(getSafeRedirectPath("", ORIGIN), "/settings");
  assert.equal(getSafeRedirectPath("/x", ORIGIN, "/sign-in"), "/x");
  assert.equal(getSafeRedirectPath("evil", ORIGIN, "/sign-in"), "/sign-in");
});

test("normal same-site paths survive", () => {
  assert.equal(getSafeRedirectPath("/settings?tab=api", ORIGIN), "/settings?tab=api");
  assert.equal(getSafeRedirectPath("/blog/a-post", ORIGIN), "/blog/a-post");
  assert.equal(getSafeRedirectPath("/blog/a-post#intro", ORIGIN), "/blog/a-post#intro");
});
