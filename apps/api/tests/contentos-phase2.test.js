const test = require("node:test");
const assert = require("node:assert/strict");

const { sendOtpEmail } = require("../services/emailService");
const { getPresignedUploadUrl, getPresignedDownloadUrl } = require("../services/presignService");

test("emailService: gracefully skips sending when RESEND_API_KEY is unset", async () => {
  const prev = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  const res = await sendOtpEmail({ to: "creator@example.com", name: "Tarun", otpCode: "123456" });
  assert.equal(res.sent, false);
  assert.equal(res.reason, "RESEND_API_KEY_MISSING");
  if (prev) process.env.RESEND_API_KEY = prev;
});

test("presignService: returns null cleanly when AWS credentials are not configured", async () => {
  const prevKey = process.env.AWS_ACCESS_KEY_ID;
  delete process.env.AWS_ACCESS_KEY_ID;
  const up = await getPresignedUploadUrl({ key: "uploads/test.mp4", contentType: "video/mp4" });
  const down = await getPresignedDownloadUrl({ key: "clips/test.mp4", filename: "test.mp4" });
  assert.equal(up, null);
  assert.equal(down, null);
  if (prevKey) process.env.AWS_ACCESS_KEY_ID = prevKey;
});
