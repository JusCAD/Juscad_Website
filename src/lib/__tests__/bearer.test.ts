import assert from "node:assert/strict";
import { test } from "node:test";
import { bearerMatches } from "../bearer.ts";

test("the right bearer matches", () => {
  assert.equal(bearerMatches("Bearer s3cret-value", "s3cret-value"), true);
});

test("a wrong bearer, a different length, a missing header and a bare secret do not match", () => {
  assert.equal(bearerMatches("Bearer wrong-value!", "s3cret-value"), false);
  assert.equal(bearerMatches("Bearer s3cret", "s3cret-value"), false);
  assert.equal(bearerMatches(null, "s3cret-value"), false);
  assert.equal(bearerMatches("s3cret-value", "s3cret-value"), false);
});
