require("dotenv").config();
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const mongoose = require("mongoose");

const User = require("./models/User");
const Project = require("./models/Project");
const ClipJob = require("./models/Clip");
const JobQueue = require("./models/JobQueue");
const Payment = require("./models/Payment");
const Subscription = require("./models/Subscription");
const AdminLog = require("./models/AdminLog");

const { requireAdmin } = require("./lib/auth");
const { reclaimExpiredLeases } = require("./lib/queue");
const createAuthRouter = require("./routes/auth");
const createProjectsRouter = require("./routes/projects");
const createJobsRouter = require("./routes/jobs");
const createBillingRouter = require("./routes/billing");

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.set("trust proxy", 1);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Billing webhooks require raw request bodies for HMAC verification (mounted before express.json)
app.use(
  "/api/billing",
  createBillingRouter({
    User,
    Payment,
    Subscription,
  })
);

app.use(express.json({ limit: "2mb" }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-change-me-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
    ...(process.env.MONGODB_URI
      ? { store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI, ttl: 7 * 24 * 60 * 60 }) }
      : {}),
  })
);

// Healthcheck
app.get("/api/health", (_req, res) => {
  res.json({
    service: "contentos-api",
    status: "ok",
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
});

// Core ContentOS Phase 1 API Routes
app.use("/api/auth", createAuthRouter({ User }));
app.use("/api/projects", createProjectsRouter({ User, Project, ClipJob, JobQueue }));
app.use("/api/jobs", createJobsRouter({ User, Project, JobQueue }));

// Separate Admin Control Centre API (strict RBAC; never exposes secrets or keys)
app.get("/api/admin/overview", requireAdmin(User), async (_req, res, next) => {
  try {
    const [totalUsers, activeProjects, queueStats, recentLogs] = await Promise.all([
      User.countDocuments({}),
      Project.countDocuments({ deletedAt: null }),
      JobQueue.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      AdminLog.find({}).sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    return res.json({
      totalUsers,
      activeProjects,
      queueStats,
      recentLogs,
    });
  } catch (err) {
    return next(err);
  }
});

// Explicit removal of legacy Reelscribe standalone Transcript route
app.all("/transcript*", (_req, res) => {
  return res.status(410).json({
    error: "Standalone Transcript page has been retired in ContentOS. Use Auto Captions inside AI Studio or Clip Editor.",
  });
});

// Central error handler (never leaks stack traces in production)
app.use((err, _req, res, _next) => {
  console.error("[contentos-api]", err.message);
  return res.status(err.statusCode || 500).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error." : err.message,
  });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    console.warn("[contentos-api] MONGODB_URI not set. Starting HTTP server without DB connection.");
  } else {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("[contentos-api] Connected to MongoDB.");

    // Reclaim stale EC2 worker leases every 60 seconds
    setInterval(() => {
      reclaimExpiredLeases({ JobQueue }).catch((e) => console.error("[queue-reclaim]", e.message));
    }, 60 * 1000).unref();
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
