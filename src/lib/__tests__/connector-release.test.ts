import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMegabytes, parseConnectorRelease } from "../connector-release.ts";

const SHA = "a".repeat(64);

test("a manifest the connector would accept becomes a release for the page", () => {
  const release = parseConnectorRelease({
    version: "2.0.0-alpha.0",
    url: "https://downloads.juscad.com/connector/2.0.0-alpha.0/JusCAD-Setup-2.0.0-alpha.0.exe",
    sha256: SHA,
    size: 23914915,
    released: "2026-12-08",
    notes: "  First preview  ",
  });
  assert.deepEqual(release, {
    version: "2.0.0-alpha.0",
    url: "https://downloads.juscad.com/connector/2.0.0-alpha.0/JusCAD-Setup-2.0.0-alpha.0.exe",
    sha256: SHA,
    size: 23914915,
    released: "2026-12-08",
    notes: "First preview",
  });
});

test("the optional facts may be missing", () => {
  const release = parseConnectorRelease({ version: "2.0.1", url: "https://downloads.juscad.com/x.exe", sha256: SHA });
  assert.equal(release?.size, null);
  assert.equal(release?.released, null);
  assert.equal(release?.notes, null);
});

test("a manifest the connector would refuse gives no release", () => {
  assert.equal(parseConnectorRelease(null), null);
  assert.equal(parseConnectorRelease("latest"), null);
  assert.equal(parseConnectorRelease({ version: "v2", url: "https://downloads.juscad.com/x.exe", sha256: SHA }), null);
  assert.equal(parseConnectorRelease({ version: "2.0.1", url: "http://downloads.juscad.com/x.exe", sha256: SHA }), null);
  assert.equal(parseConnectorRelease({ version: "2.0.1", url: "not a url", sha256: SHA }), null);
  assert.equal(parseConnectorRelease({ version: "2.0.1", url: "https://downloads.juscad.com/x.exe", sha256: "ABC" }), null);
});

test("a bad optional fact is dropped, not the whole release", () => {
  const release = parseConnectorRelease({
    version: "2.0.1",
    url: "https://downloads.juscad.com/x.exe",
    sha256: SHA,
    size: -5,
    released: "8 Dec 2026",
    notes: "   ",
  });
  assert.equal(release?.version, "2.0.1");
  assert.equal(release?.size, null);
  assert.equal(release?.released, null);
  assert.equal(release?.notes, null);
});

test("sizes read as megabytes for people", () => {
  assert.equal(formatMegabytes(23914915), "23.9 MB");
});
