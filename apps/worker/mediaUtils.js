const fs = require("fs");
const dns = require("dns").promises;
const net = require("net");
const axios = require("axios");

function isPrivateIp(ip) {
  const s = String(ip || "").trim().toLowerCase();
  if (!s) return true;
  if (net.isIPv4(s)) {
    const [a, b] = s.split(".").map(Number);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
    return false;
  }
  if (net.isIPv6(s)) {
    if (
      s === "::" ||
      s === "::1" ||
      s.startsWith("fc") ||
      s.startsWith("fd") ||
      s.startsWith("fe80:") ||
      s.startsWith("::ffff:127.") ||
      s.startsWith("::ffff:10.") ||
      s.startsWith("::ffff:192.168.") ||
      s.startsWith("::ffff:169.254.")
    ) {
      return true;
    }
    return false;
  }
  return true;
}

function isSafeHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (net.isIP(h)) return !isPrivateIp(h);
  if (h.includes(":")) return false;
  return true;
}

async function assertPublicDns(hostname) {
  if (!isSafeHost(hostname)) throw new Error("Logo URL host not allowed");
  if (net.isIP(hostname)) return;
  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) throw new Error("Logo host could not be resolved");
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error("Logo URL resolves to a private network address");
    }
  }
}

async function downloadImage(url, destPath, maxBytes = 5 * 1024 * 1024) {
  let u;
  try {
    u = new URL(String(url));
  } catch {
    throw new Error("Invalid logo URL");
  }
  if (u.protocol !== "https:") throw new Error("Logo URL must use HTTPS");
  await assertPublicDns(u.hostname);

  // Disable redirects (maxRedirects: 0) to prevent SSRF redirect to internal metadata/services
  const res = await axios.get(u.href, {
    responseType: "stream",
    timeout: 15000,
    maxRedirects: 0,
    maxContentLength: maxBytes,
    validateStatus: (s) => s === 200,
  });

  await new Promise((resolve, reject) => {
    let bytes = 0;
    const out = fs.createWriteStream(destPath);
    res.data.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        res.data.destroy(new Error("Logo too large"));
      }
    });
    res.data.on("error", reject);
    out.on("error", reject);
    out.on("finish", resolve);
    res.data.pipe(out);
  });
  return destPath;
}

module.exports = { downloadImage, isSafeHost, isPrivateIp, assertPublicDns };
