const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

// Allow running worker unit tests without external network/env
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "axios") return { get: async () => {}, post: async () => ({ data: {} }) };
  if (request === "dotenv") return { config: () => {} };
  return origLoad.apply(this, arguments);
};

const { isPrivateIp, isSafeHost } = require("../mediaUtils");
const { buildEditClipPayload } = require("../queuePoller");

test("worker SSRF guard blocks AWS metadata, loopback, and RFC1918 private IPs", () => {
  for (const ip of ["169.254.169.254", "127.0.0.1", "10.0.0.1", "172.16.5.10", "192.168.1.1", "100.64.0.1", "::1", "fe80::1"]) {
    assert.equal(isPrivateIp(ip), true, `Expected ${ip} to be blocked`);
  }
  assert.equal(isPrivateIp("8.8.8.8"), false);
  assert.equal(isSafeHost("localhost"), false);
  assert.equal(isSafeHost("internal.local"), false);
  assert.equal(isSafeHost("cdn.contentos.in"), true);
});

test("buildEditClipPayload maps rerender (master) and trim (clip) modes accurately", () => {
  const rerender = buildEditClipPayload({
    sourceKey: "masters/abc.mp4",
    s3Key: "clips/abc.mp4",
    trimStart: 3,
    trimEnd: 27,
    aspectRatio: "9:16",
    focusPoint: { x: 45, y: 50 },
    captions: { enabled: true, language: "hinglish", style: "podcast_gold_glow", position: "bottom", size: "medium" },
  });
  assert.equal(rerender.inputKey, "masters/abc.mp4");
  assert.equal(rerender.mode, "rerender");
  assert.equal(rerender.startSec, 3);
  assert.equal(rerender.endSec, 27);
  assert.equal(rerender.focusX, 45);
  assert.equal(rerender.captionSettings.style, "podcast_gold_glow");
  assert.equal(rerender.captionSettings.language, "hinglish");

  const trim = buildEditClipPayload({
    sourceKey: "",
    s3Key: "clips/xyz.mp4",
    trimStart: 1,
    trimEnd: 15,
  });
  assert.equal(trim.inputKey, "clips/xyz.mp4");
  assert.equal(trim.mode, "trim");
  assert.equal(trim.startSec, 1);
  assert.equal(trim.endSec, 15);
});
