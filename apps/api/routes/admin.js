const express = require("express");
const mongoose = require("mongoose");
const { requireAdmin } = require("../lib/auth");
const { normalizePlan } = require("../lib/plans");

function createAdminRouter({ User, Project, JobQueue, Payment, AdminLog, ErrorEvent }) {
  const router = express.Router();
  router.use(requireAdmin(User));

  // GET /api/admin/overview
  router.get("/overview", async (_req, res, next) => {
    try {
      const [totalUsers, paidUsers, activeProjects, unresolvedErrors, queueStats, recentLogs, recentPayments] =
        await Promise.all([
          User.countDocuments({}),
          User.countDocuments({ plan: { $in: ["creator", "starter", "pro", "agency"] } }),
          Project.countDocuments({ deletedAt: null }),
          ErrorEvent ? ErrorEvent.countDocuments({ resolved: false }) : 0,
          JobQueue.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
          AdminLog.find({}).sort({ createdAt: -1 }).limit(25).lean(),
          Payment.find({}).sort({ createdAt: -1 }).limit(15).lean(),
        ]);

      return res.json({
        totalUsers,
        paidUsers,
        activeProjects,
        unresolvedErrors,
        dbState: mongoose.connection.readyState,
        queueStats,
        recentLogs,
        recentPayments,
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/admin/errors — Full technical error feed (Admin only)
  router.get("/errors", async (req, res, next) => {
    try {
      if (!ErrorEvent) return res.json({ errors: [] });
      const onlyOpen = req.query?.status === "open";
      const filter = onlyOpen ? { resolved: false } : {};
      const errors = await ErrorEvent.find(filter).sort({ createdAt: -1 }).limit(60).lean();
      return res.json({ errors });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/admin/errors/:id/resolve — Mark an error event resolved
  router.patch("/errors/:id/resolve", async (req, res, next) => {
    try {
      if (!ErrorEvent) return res.status(404).json({ error: "Error log unavailable." });
      const updated = await ErrorEvent.findByIdAndUpdate(
        req.params.id,
        { $set: { resolved: true, resolvedAt: new Date() } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: "Error event not found." });
      return res.json({ errorEvent: updated });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/admin/users
  router.get("/users", async (req, res, next) => {
    try {
      const q = String(req.query?.q || "").trim().slice(0, 80);
      const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const filter = safeQ
        ? {
            $or: [
              { email: { $regex: safeQ, $options: "i" } },
              { name: { $regex: safeQ, $options: "i" } },
            ],
          }
        : {};

      const users = await User.find(filter)
        .select(
          "email name role plan isSuspended emailVerified processingMinutesUsedMonth clipsUsedMonth createdAt lastActiveAt"
        )
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      return res.json({ users });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/admin/users/:id — Change plan or suspend/unsuspend with AdminLog audit trail
  router.patch("/users/:id", async (req, res, next) => {
    try {
      const target = await User.findById(req.params.id);
      if (!target) return res.status(404).json({ error: "User not found." });

      const changes = [];
      if (typeof req.body?.plan === "string") {
        const nextPlan = normalizePlan(req.body.plan);
        if (nextPlan !== target.plan) {
          changes.push(`plan:${target.plan}->${nextPlan}`);
          target.plan = nextPlan;
        }
      }
      if (typeof req.body?.isSuspended === "boolean" && req.body.isSuspended !== Boolean(target.isSuspended)) {
        changes.push(`suspended:${Boolean(target.isSuspended)}->${req.body.isSuspended}`);
        target.isSuspended = req.body.isSuspended;
      }

      if (changes.length > 0) {
        await target.save();
        await AdminLog.create({
          adminEmail: req.authUser.email,
          action: "update_user",
          targetEmail: target.email,
          details: changes.join(", "),
        }).catch(() => {});
      }

      return res.json({
        user: {
          _id: target._id,
          email: target.email,
          name: target.name,
          role: target.role,
          plan: target.plan,
          isSuspended: Boolean(target.isSuspended),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/admin/jobs — Monitor processing queue
  router.get("/jobs", async (_req, res, next) => {
    try {
      const jobs = await JobQueue.find({}).sort({ createdAt: -1 }).limit(50).lean();
      return res.json({ jobs });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/admin/jobs/:id/retry — Re-queue a failed job
  router.post("/jobs/:id/retry", async (req, res, next) => {
    try {
      const job = await JobQueue.findById(req.params.id);
      if (!job) return res.status(404).json({ error: "Job not found." });

      job.status = "pending";
      job.error = "";
      job.attempts = 0;
      job.leaseExpiresAt = null;
      job.workerId = null;
      await job.save();

      await AdminLog.create({
        adminEmail: req.authUser.email,
        action: "retry_job",
        targetEmail: job.userEmail || "",
        details: `jobId:${job.jobId || job._id}`,
      }).catch(() => {});

      return res.json({ job });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createAdminRouter;
