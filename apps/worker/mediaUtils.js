const fs = require("fs");
const axios = require("axios");

// Downloads a small image (brand logo) from a public https URL.
// Guards: https only, no localhost / private-IP hosts, size and time limits.
function isSafeHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a, b] = h.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return false;
  }
  if (h.includes(":")) return false; // IPv6 literals are not expected for logos
  return true;
}

async function downloadImage(url, destPath, maxBytes = 5 * 1024 * 1024) {
  let u;
  try { u = new URL(String(url)); } catch (e) { throw new Error("Invalid logo URL"); }
  if (u.protocol !== "https:" || !isSafeHost(u.hostname)) throw new Error("Logo URL not allowed");
  const res = await axios.get(u.href, { responseType: "stream", timeout: 15000, maxRedirects: 3, maxContentLength: maxBytes, validateStatus: s => s === 200 });
  await new Promise((resolve, reject) => {
    let bytes = 0;
    const out = fs.createWriteStream(destPath);
    res.data.on("data", chunk => { bytes += chunk.length; if (bytes > maxBytes) { res.data.destroy(new Error("Logo too large")); } });
    res.data.on("error", reject);
    out.on("error", reject);
    out.on("finish", resolve);
    res.data.pipe(out);
  });
  return destPath;
}

module.exports = { downloadImage, isSafeHost };
