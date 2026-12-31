const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

const DOWNLOAD_DIR = path.join(__dirname, "downloads");

if (!fs.existsSync(DOWNLOAD_DIR)) {
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
}

function isValidYoutubeUrl(url) {
  return /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(url);
}

function runYtDlp(args, timeout = 5 * 60 * 1000) {
  return new Promise((resolve, reject) => {
    execFile("yt-dlp", args, { maxBuffer: 1024 * 1024 * 50, timeout }, (error, stdout, stderr) => {
      if (error) return reject(new Error(stderr || error.message));
      resolve(stdout || "");
    });
  });
}

function resolveCookiesPath() {
  const candidates = [
    process.env.YTDLP_COOKIES_FILE,
    path.join(__dirname, "cookies.txt"),
    path.join(process.env.HOME || "", "cookies.txt"),
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p) && fs.statSync(p).size > 20) return p;
  }
  return null;
}

async function downloadYoutube(url) {
  if (!isValidYoutubeUrl(url)) {
    throw new Error("Invalid YouTube URL");
  }

  const jobId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const outputTemplate = path.join(DOWNLOAD_DIR, `${jobId}.%(ext)s`);
  const expected = path.join(DOWNLOAD_DIR, `${jobId}.mp4`);
  const cookiesPath = resolveCookiesPath();

  const attempts = [];

  // When cookies.txt is present, run the proven ReelScribe web client FIRST
  // (android_vr/ios clients skip cookies in yt-dlp)
  if (cookiesPath) {
    console.log(`[yt-dlp] Using cookies file: ${cookiesPath}`);
    attempts.push([
      "--force-ipv4",
      "--cookies", cookiesPath,
      "-f", "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]/best",
      "--merge-output-format", "mp4",
      "--no-playlist",
      "-o", outputTemplate,
    ]);
    attempts.push([
      "--force-ipv4",
      "--cookies", cookiesPath,
      "-f", "best[height<=1080]/best",
      "--merge-output-format", "mp4",
      "--no-playlist",
      "-o", outputTemplate,
    ]);
  }

  // Cookie-less fallback clients
  attempts.push([
    "--force-ipv4",
    "--geo-bypass",
    "--extractor-args", "youtube:player_client=android_vr,tv_embedded,mweb,ios",
    "-f", "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best[height<=1080]/best",
    "--merge-output-format", "mp4",
    "--no-playlist",
    "-o", outputTemplate,
  ]);

  let lastErr = null;
  for (const baseArgs of attempts) {
    const args = [...baseArgs, url];
    try {
      await runYtDlp(args);
      if (fs.existsSync(expected)) return expected;
    } catch (err) {
      lastErr = err;
      console.warn("[yt-dlp] Attempt failed, trying fallback:", String(err.message || "").slice(0, 220));
    }
  }

  throw new Error(
    lastErr?.message ||
      "YouTube download blocked on server. Please place cookies.txt in apps/worker/cookies.txt on EC2 or upload the MP4 directly."
  );
}

function getVideoTitle(url) {
  return new Promise((resolve) => {
    const cookiesPath = resolveCookiesPath();
    const args = ["--force-ipv4", "--skip-download", "--print", "%(title)s"];
    if (cookiesPath) {
      args.push("--cookies", cookiesPath);
    } else {
      args.push("--extractor-args", "youtube:player_client=android_vr,tv_embedded,mweb,ios");
    }
    args.push(url);

    execFile("yt-dlp", args, { maxBuffer: 1024 * 1024 * 5, timeout: 20000 }, (error, stdout) => {
      const title = (stdout || "").trim().split("\n")[0];
      resolve(error || !title ? null : title);
    });
  });
}

module.exports = { downloadYoutube, getVideoTitle };
