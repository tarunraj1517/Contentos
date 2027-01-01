const crypto = require("crypto");
const { getPlanLimits } = require("./plans");

const DEFAULT_LEASE_MS = 5 * 60 * 1000; // 5 min worker heartbeat lease

function generateJobId(prefix = "job") {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(6).toString("hex")}`;
}

async function enqueueJob({
  JobQueue,
  User = null,
  user,
  projectId = null,
  type,
  payload = {},
  idempotencyKey = null,
  timeoutMs = 25 * 60 * 1000,
}) {
  if (idempotencyKey) {
    const existing = await JobQueue.findOne({ idempotencyKey, userId: user._id });
    if (existing) return { job: existing, deduplicated: true };
  }

  const limits = getPlanLimits(user.plan);
  let reservedSlot = false;
  if (User && typeof User.findOneAndUpdate === "function") {
    const slot = await User.findOneAndUpdate(
      {
        _id: user._id,
        $or: [
          { activeJobsCount: { $lt: limits.concurrentJobs } },
          { activeJobsCount: { $exists: false } },
        ],
      },
      { $inc: { activeJobsCount: 1 } },
      { new: true }
    );
    if (!slot) {
      const err = new Error(
        `Concurrent job limit reached (${limits.concurrentJobs} active jobs allowed on ${limits.label} plan).`
      );
      err.statusCode = 429;
      err.code = "CONCURRENCY_LIMIT";
      throw err;
    }
    reservedSlot = true;
  } else {
    const activeCount = await JobQueue.countDocuments({
      userId: user._id,
      status: { $in: ["pending", "processing"] },
    });
    if (activeCount >= limits.concurrentJobs) {
      const err = new Error(
        `Concurrent job limit reached (${limits.concurrentJobs} active jobs allowed on ${limits.label} plan).`
      );
      err.statusCode = 429;
      err.code = "CONCURRENCY_LIMIT";
      throw err;
    }
  }

  let job;
  try {
    job = await JobQueue.create({
    jobId: generateJobId(type.split("_")[0]),
    type,
    status: "pending",
    priority: limits.queuePriority,
    userId: user._id,
    userEmail: user.email,
    projectId,
    payload,
    stage: "queued",
    progressPct: 0,
    timeoutMs,
    idempotencyKey: idempotencyKey || undefined,
  });

  } catch (createErr) {
    if (reservedSlot && User && typeof User.updateOne === "function") {
      await User.updateOne({ _id: user._id, activeJobsCount: { $gt: 0 } }, { $inc: { activeJobsCount: -1 } }).catch(() => {});
    }
    throw createErr;
  }

  return { job, deduplicated: false };
}

async function claimNextJob({ JobQueue, workerId, allowedTypes = null, leaseMs = DEFAULT_LEASE_MS }) {
  const now = new Date();
  const query = {
    status: "pending",
    $or: [{ nextRetryAt: null }, { nextRetryAt: { $lte: now } }],
  };
  if (Array.isArray(allowedTypes) && allowedTypes.length > 0) {
    query.type = { $in: allowedTypes };
  }

  const leaseExpiresAt = new Date(now.getTime() + leaseMs);

  return JobQueue.findOneAndUpdate(
    query,
    {
      $set: {
        status: "processing",
        workerId,
        startedAt: now,
        leaseExpiresAt,
        stage: "starting",
      },
      $inc: { attempts: 1 },
    },
    {
      sort: { priority: 1, createdAt: 1 },
      new: true,
    }
  );
}

async function heartbeatJob({ JobQueue, jobId, workerId, stage, progressPct, completedClips, totalClips, leaseMs = DEFAULT_LEASE_MS }) {
  const update = {
    leaseExpiresAt: new Date(Date.now() + leaseMs),
  };
  if (stage !== undefined) update.stage = stage;
  if (typeof progressPct === "number") update.progressPct = Math.max(0, Math.min(100, progressPct));
  if (typeof completedClips === "number") update.completedClips = completedClips;
  if (typeof totalClips === "number") update.totalClips = totalClips;

  return JobQueue.findOneAndUpdate(
    { jobId, workerId, status: "processing" },
    { $set: update },
    { new: true }
  );
}

async function completeJob({ JobQueue, jobId, workerId, result = {}, telemetry = {} }) {
  const now = new Date();
  return JobQueue.findOneAndUpdate(
    { jobId, workerId, status: "processing" },
    {
      $set: {
        status: "completed",
        stage: "done",
        progressPct: 100,
        result,
        completedAt: now,
        leaseExpiresAt: null,
        telemetry,
      },
    },
    { new: true }
  );
}

async function failJob({ JobQueue, jobId, workerId, errorMessage, fatal = false }) {
  const job = await JobQueue.findOne({ jobId, workerId, status: "processing" });
  if (!job) return null;

  const canRetry = !fatal && job.attempts < job.maxAttempts;
  const backoffMs = Math.min(15 * 60 * 1000, 30 * 1000 * Math.pow(2, job.attempts));

  if (canRetry) {
    job.status = "pending";
    job.stage = "retrying";
    job.workerId = null;
    job.leaseExpiresAt = null;
    job.nextRetryAt = new Date(Date.now() + backoffMs);
    job.lastError = String(errorMessage || "Worker failure").slice(0, 1000);
  } else {
    job.status = "failed";
    job.stage = "failed";
    job.workerId = null;
    job.leaseExpiresAt = null;
    job.completedAt = new Date();
    job.lastError = String(errorMessage || "Max attempts reached").slice(0, 1000);
  }

  await job.save();
  return job;
}

async function reclaimExpiredLeases({ JobQueue }) {
  const now = new Date();
  const staleJobs = await JobQueue.find({
    status: "processing",
    leaseExpiresAt: { $lt: now },
  });

  let requeued = 0;
  let failed = 0;
  for (const job of staleJobs) {
    if (job.attempts < job.maxAttempts) {
      job.status = "pending";
      job.stage = "reclaimed";
      job.workerId = null;
      job.leaseExpiresAt = null;
      job.nextRetryAt = new Date(now.getTime() + 15 * 1000);
      job.lastError = "Worker lease expired; reclaimed by scheduler.";
      await job.save();
      requeued += 1;
    } else {
      job.status = "failed";
      job.stage = "timeout";
      job.workerId = null;
      job.leaseExpiresAt = null;
      job.completedAt = now;
      job.lastError = "Job timed out after maximum retry attempts.";
      await job.save();
      failed += 1;
    }
  }
  return { requeued, failed };
}

module.exports = {
  generateJobId,
  enqueueJob,
  claimNextJob,
  heartbeatJob,
  completeJob,
  failJob,
  reclaimExpiredLeases,
};
