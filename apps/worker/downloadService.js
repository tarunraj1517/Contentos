const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

const DOWNLOAD_DIR = path.join(__dirname, "downloads");

if (!fs.existsSync(DOWNLOAD_DIR)) {
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
}

// Basic sanity check so we don't hand garbage to yt-dlp
function isValidYoutubeUrl(url) {
  return /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(url);
}

function downloadYoutube(url) {
  return new Promise((resolve, reject) => {
    if (!isValidYoutubeUrl(url)) {
      return reject(new Error("Invalid YouTube URL"));
    }

    // Unique id per request avoids race conditions when multiple
    // downloads run at the same time (folder-scan approach was unsafe).
    const jobId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const outputTemplate = path.join(DOWNLOAD_DIR, `${jobId}.%(ext)s`);

    // execFile + args array (NOT exec + string) so the URL can never be
    // interpreted as shell syntax, no matter what characters it contains.
    const args = [
      "-f", "bestvideo[height<=1080]+bestaudio/best[height<=1080]",
      "--merge-output-format", "mp4",
      "--no-playlist",
      "-o", outputTemplate,
    ];

    // YouTube's bot-detection blocks plain requests ("Sign in to confirm
    // you're not a bot"). Passing real cookies fixes this. Export a
    // cookies.txt from a logged-in browser session and place it here.
    const cookiesPath = process.env.YTDLP_COOKIES_FILE || path.join(__dirname, "cookies.txt");
    if (fs.existsSync(cookiesPath)) {
      args.push("--cookies", cookiesPath);
    }

    args.push(url);

    execFile("yt-dlp", args, { maxBuffer: 1024 * 1024 * 50 }, (error, stdout, stderr) => {
      if (error) {
        return reject(new Error(stderr || error.message));
      }

      const expected = path.join(DOWNLOAD_DIR, `${jobId}.mp4`);
      if (!fs.existsSync(expected)) {
        return reject(new Error("Download finished but MP4 file not found"));
      }

      resolve(expected);
    });
  });
}

function getVideoTitle(url) {
  return new Promise((resolve) => {
    const cookiesPath = process.env.YTDLP_COOKIES_FILE || path.join(__dirname, "cookies.txt");
    const args = ["--skip-download", "--print", "%(title)s"];
    if (fs.existsSync(cookiesPath)) args.push("--cookies", cookiesPath);
    args.push(url);

    // Best-effort — if this fails for any reason, fall back to the URL
    // itself rather than blocking the whole pipeline over a missing title.
    execFile("yt-dlp", args, { maxBuffer: 1024 * 1024 * 5, timeout: 20000 }, (error, stdout) => {
      const title = (stdout || "").trim().split("\n")[0];
      resolve(error || !title ? null : title);
    });
  });
}

module.exports = { downloadYoutube, getVideoTitle };
