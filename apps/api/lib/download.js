const { pipeline } = require("stream/promises");

// Same-origin file response with "attachment" so every browser (including Android Chrome) saves the file,
// instead of redirecting to S3 where a cross-origin redirect can silently fail to start a download.
function safeName(name) {
  return String(name || "clip.mp4").replace(/[^\w.\- ]/g, "_").slice(0, 120);
}

async function sendDownload(res, object, filename) {
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName(filename)}"`);
  if (object.ContentLength) res.setHeader("Content-Length", String(object.ContentLength));
  res.setHeader("Cache-Control", "private, no-store");
  await pipeline(object.Body, res);
}

module.exports = { sendDownload, safeName };
