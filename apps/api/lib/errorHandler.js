// Centralized technical error sanitizer & Admin error logger.
// Regular users ONLY see polished English guidance; full technical traces go to Admin.

const TECHNICAL_PATTERNS = [
  /bucket/i,
  /aws|s3|amz|credential|accesskey/i,
  /mongo|mongoose|casterror|e11000|bson|objectid/i,
  /econn|enotfound|etimedout|epipe|socket|network|fetch failed/i,
  /typeerror|referenceerror|syntaxerror|cannot read propert|undefined/i,
  /yt-dlp|ffmpeg|ffprobe|deno|cookies|enoent|spawn|exit code/i,
  /razorpay_key|stripe_secret|env|render|vercel|internal server|cors/i,
  /whisper|groq|openai|rate_limit_exceeded|quota exceeded/i,
];

function isTechnicalError(message) {
  const text = String(message || "");
  if (!text) return true;
  return TECHNICAL_PATTERNS.some((re) => re.test(text));
}

function sanitizeUserError(rawMessage, context = "general") {
  const raw = String(rawMessage || "");
  if (/youtube|yt-dlp|sign in to confirm|not a bot|cookies/i.test(raw)) {
    return "YouTube blocked automated download for this link. Please upload the MP4 video directly or try another link.";
  }
  if (/no clips could be found|empty transcript/i.test(raw)) {
    return "No clear speech moments were found to cut into clips. Try a longer talking video with clear audio.";
  }
  const text = String(rawMessage || "").trim();

  if (context === "job") {
    if (!text || isTechnicalError(text)) {
      return "We couldn't finish processing this video right now. Please try uploading again or use a different file.";
    }
    return text;
  }

  if (context === "billing") {
    if (!text || isTechnicalError(text)) {
      return "Checkout is temporarily unavailable. Please try again shortly or reach out to support.";
    }
    return text;
  }

  if (context === "upload") {
    if (!text || isTechnicalError(text)) {
      return "Your video upload couldn't start right now. Please check your connection and try again.";
    }
    return text;
  }

  if (!text || isTechnicalError(text)) {
    return "Something went wrong on our side. Our team has been notified — please try again in a moment.";
  }

  return text;
}

async function recordErrorEvent({
  ErrorEvent,
  source = "api",
  route = "",
  method = "",
  statusCode = 500,
  userEmail = "",
  technicalMessage = "",
  userMessage = "",
  stack = "",
}) {
  if (!ErrorEvent) return;
  try {
    await ErrorEvent.create({
      source,
      route: String(route || "").slice(0, 240),
      method: String(method || "").slice(0, 16),
      statusCode: Number(statusCode || 500),
      userEmail: String(userEmail || "").toLowerCase().trim(),
      technicalMessage: String(technicalMessage || "Unknown error").slice(0, 4000),
      userMessage: String(userMessage || "").slice(0, 500),
      stack: String(stack || "").slice(0, 4000),
    });
  } catch (e) {
    console.error("[error-logger] Failed to persist ErrorEvent:", e.message);
  }
}

module.exports = {
  isTechnicalError,
  sanitizeUserError,
  recordErrorEvent,
};
