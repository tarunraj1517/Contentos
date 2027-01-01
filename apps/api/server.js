require("dotenv").config();
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const mongoose = require("mongoose");

const User = require("./models/User");
const Project = require("./models/Project");
const ClipJob = require("./models/Clip");
const BrandKit = require("./models/BrandKit");
const JobQueue = require("./models/JobQueue");
const ScheduledPost = require("./models/ScheduledPost");
const Team = require("./models/Team");
const Payment = require("./models/Payment");
const Subscription = require("./models/Subscription");
const AdminLog = require("./models/AdminLog");
const ErrorEvent = require("./models/ErrorEvent");

const { requireAuth } = require("./lib/auth");
const { getPlanLimits, normalizePlan } = require("./lib/plans");
const { reclaimExpiredLeases } = require("./lib/queue");
const { runRetentionCleanup } = require("./lib/retention");
const { sanitizeUserError, recordErrorEvent } = require("./lib/errorHandler");
const { sendOtpEmail } = require("./services/emailService");
const {
  getPresignedUploadUrl,
  getPresignedPreviewUrl,
  getPresignedDownloadUrl,
  deleteS3Object,
} = require("./services/presignService");

const createAuthRouter = require("./routes/auth");
const createProjectsRouter = require("./routes/projects");
const createJobsRouter = require("./routes/jobs");
const createClipsRouter = require("./routes/clips");
const createBrandKitsRouter = require("./routes/brandKits");
const createCalendarRouter = require("./routes/calendar");
const createWorkspaceRouter = require("./routes/workspace");
const createBillingRouter = require("./routes/billing");
const createAdminRouter = require("./routes/admin");

const app = express();
const PORT = Number(process.env.PORT || 4000);
const isProd = process.env.NODE_ENV === "production";

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Security response headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Lightweight in-memory sliding-window rate limiter (zero extra dependencies)
function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, arr] of hits.entries()) {
      const kept = arr.filter((t) => t > cutoff);
      if (kept.length === 0) hits.delete(key);
      else hits.set(key, kept);
    }
  }, Math.max(60_000, windowMs)).unref();
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const cutoff = now - windowMs;
    const arr = (hits.get(ip) || []).filter((t) => t > cutoff);
    if (arr.length >= max) {
      return res.status(429).json({ error: message || "Too many requests. Please try again shortly." });
    }
    arr.push(now);
    hits.set(ip, arr);
    return next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many authentication attempts. Please wait 15 minutes and try again.",
});

const errorReportLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: "Rate limit exceeded.",
});

const allowedOrigins = String(process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(clean)) return cb(null, true);
      return cb(new Error("CORS origin not allowed."));
    },
    credentials: true,
  })
);

app.use(
  session({
    secret: (() => {
      if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
      if (process.env.NODE_ENV === "production") {
        throw new Error("SESSION_SECRET environment variable is required in production.");
      }
      return "dev-only-local-session-secret";
    })(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: isProd ? "none" : "lax",
      secure: isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
    ...(process.env.MONGODB_URI
      ? { store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI, ttl: 7 * 24 * 60 * 60 }) }
      : {}),
  })
);

app.use(
  "/api/billing",
  createBillingRouter({
    User,
    Payment,
    Subscription,
    ErrorEvent,
  })
);

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    service: "contentos-api",
    status: "ok",
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
});

// Core ContentOS Routes
app.use("/api/auth", authRateLimiter, createAuthRouter({ User, sendOtpEmail }));
app.use("/api/projects", createProjectsRouter({ User, Project, ClipJob, JobQueue, BrandKit }));
app.use("/api/workspace/report-error", errorReportLimiter);
app.use("/api/jobs", createJobsRouter({ User, Project, ClipJob, JobQueue, ErrorEvent, getPresignedUploadUrl }));
app.use(
  "/api/clips",
  createClipsRouter({ User, ClipJob, Project, getPresignedDownloadUrl, getPresignedPreviewUrl, deleteS3Object })
);
app.use("/api/brand-kits", createBrandKitsRouter({ User, BrandKit }));
app.use("/api/calendar", createCalendarRouter({ User, ScheduledPost }));
app.use("/api/workspace", createWorkspaceRouter({ User, Project, ClipJob, BrandKit, JobQueue, Team, ErrorEvent }));
app.use("/api/admin", createAdminRouter({ User, Project, JobQueue, Payment, AdminLog, ErrorEvent }));

app.get("/api/overview", requireAuth(User), async (req, res, next) => {
  try {
    const user = req.authUser;
    const plan = normalizePlan(user.plan);
    const limits = getPlanLimits(plan);

    const [recentProjects, activeJobs, totalProjects, clipJobs] = await Promise.all([
      Project.find({ userId: user._id, deletedAt: null })
        .select("title status folder source.type source.originalFilename usage updatedAt createdAt")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      JobQueue.find({ userId: user._id, status: { $in: ["pending", "processing"] } })
        .select("jobId projectId type status progressPct stage createdAt updatedAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Project.countDocuments({ userId: user._id, deletedAt: null }),
      ClipJob.find({ userEmail: user.email }).select("clips.deleted").limit(200).lean(),
    ]);

    let totalClips = 0;
    for (const j of clipJobs) {
      totalClips += (j.clips || []).filter((c) => !c.deleted).length;
    }

    const usedMin = user.processingMinutesUsedMonth || 0;
    return res.json({
      plan,
      limits,
      metrics: {
        totalVideosProcessed: totalProjects,
        totalClipsGenerated: totalClips,
        monthlyUsageMinutes: usedMin,
        remainingMinutes: Math.max(0, limits.monthlyProcessingMin - usedMin),
      },
      recentProjects,
      activeJobs,
    });
  } catch (err) {
    return next(err);
  }
});

app.all("/transcript*", (_req, res) => {
  return res.status(410).json({
    error: "Standalone Transcript page has been retired in ContentOS. Use Auto Captions inside AI Clip Generator or Video Editor.",
  });
});

app.use((err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const userMessage = sanitizeUserError(err.message, "general");
  console.error("[contentos-api]", req.method, req.originalUrl, err.message);

  recordErrorEvent({
    ErrorEvent,
    source: "api",
    route: req.originalUrl || "",
    method: req.method || "",
    statusCode,
    userEmail: req.authUser?.email || "",
    technicalMessage: err.message || "Unhandled API error",
    userMessage,
    stack: err.stack || "",
  });

  return res.status(statusCode).json({ error: userMessage });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    console.warn("[contentos-api] MONGODB_URI not set. Starting HTTP server without DB connection.");
  } else {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("[contentos-api] Connected to MongoDB.");

    setInterval(() => {
      reclaimExpiredLeases({ JobQueue }).catch((e) => console.error("[queue-reclaim]", e.message));
    }, 60 * 1000).unref();

    // Auto-delete clips 24h after download or 72h if unused to keep S3 storage lean
    setInterval(() => {
      runRetentionCleanup({ ClipJob, deleteS3Object })
        .then((r) => {
          if (r.cleaned > 0) console.log(`[retention] Cleaned ${r.cleaned} expired clips from S3 & DB.`);
        })
        .catch((e) => console.error("[retention]", e.message));
    }, 30 * 60 * 1000).unref();
  }

  app.listen(PORT, () => {
    console.log(`[contentos-api] Listening on port ${PORT}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error("[contentos-api] Fatal startup error:", err);
    process.exit(1);
  });
}

module.exports = app;
