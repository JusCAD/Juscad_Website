import assert from "node:assert/strict";
import { test } from "node:test";
import { clientAddressFromHeaders } from "../forms/client-address.ts";

const headers = (entries: Record<string, string>) => {
  const map = new Map(Object.entries(entries).map(([k, v]) => [k.toLowerCase(), v]));
  return { get: (name: string) => map.get(name.toLowerCase()) ?? null };
};

test("the platform x-real-ip wins over a client-sent X-Forwarded-For (WX-4)", () => {
  assert.equal(clientAddressFromHeaders(headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" })), "203.0.113.7");
});

test("without x-real-ip, the last X-Forwarded-For entry is used, not the client-chosen first one", () => {
  assert.equal(clientAddressFromHeaders(headers({ "x-forwarded-for": "1.1.1.1, 198.51.100.9" })), "198.51.100.9");
});

test("a spoofed first X-Forwarded-For value does not change the key", () => {
  const a = clientAddressFromHeaders(headers({ "x-forwarded-for": "9.9.9.9, 198.51.100.9" }));
  const b = clientAddressFromHeaders(headers({ "x-forwarded-for": "8.8.8.8, 198.51.100.9" }));
  assert.equal(a, b);
});

test("no address headers gives unknown", () => {
  assert.equal(clientAddressFromHeaders(headers({})), "unknown");
});
