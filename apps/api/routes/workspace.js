const express = require("express");
const { requireAuth } = require("../lib/auth");
const { getPlanLimits, hasFeature, normalizePlan } = require("../lib/plans");

function createWorkspaceRouter({ User, Project, ClipJob, BrandKit, JobQueue, Team }) {
  const router = express.Router();
  router.use(requireAuth(User));

  // GET /api/workspace/analytics — Creator production metrics from live DB
  router.get("/analytics", async (req, res, next) => {
    try {
      const user = req.authUser;
      const [projects, clipJobs, jobs] = await Promise.all([
        Project.find({ userId: user._id, deletedAt: null }).sort({ updatedAt: -1 }).lean(),
        ClipJob.find({ userEmail: user.email }).lean(),
        JobQueue.find({ userId: user._id }).lean(),
      ]);

      let totalClips = 0;
      for (const cj of clipJobs) {
        totalClips += (cj.clips || []).filter((c) => !c.deleted).length;
      }

      const completedJobs = jobs.filter((j) => j.status === "completed");
      const failedJobs = jobs.filter((j) => j.status === "failed").length;
      const totalProcMs = completedJobs.reduce((sum, j) => sum + Number(j.telemetry?.processingMs || 0), 0);
      const avgProcessingSec = completedJobs.length ? Math.round(totalProcMs / completedJobs.length / 1000) : 0;

      const mostActiveProjects = projects
        .map((p) => ({
          id: String(p._id),
          title: p.title,
          clipsGenerated: p.usage?.clipsGenerated || 0,
          exportsCount: p.exportHistory?.length || 0,
          status: p.status,
        }))
        .sort((a, b) => b.clipsGenerated - a.clipsGenerated)
        .slice(0, 5);

      return res.json({
        totalClipsCreated: totalClips,
        totalExportedVideos: projects.reduce((s, p) => s + (p.exportHistory?.length || 0), 0) + totalClips,
        monthlyProcessingMinutes: user.processingMinutesUsedMonth || 0,
        avgProcessingSec,
        failedJobs,
        mostActiveProjects,
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/workspace/media — Central Media Library across projects, clips, and brand kits
  router.get("/media", async (req, res, next) => {
    try {
      const user = req.authUser;
      const limits = getPlanLimits(user.plan);

      const [projects, clipJobs, brandKits] = await Promise.all([
        Project.find({ userId: user._id, deletedAt: null }).sort({ updatedAt: -1 }).lean(),
        ClipJob.find({ userEmail: user.email }).sort({ createdAt: -1 }).lean(),
        BrandKit.find({ userId: user._id }).lean(),
      ]);

      const items = [];
      let totalBytes = 0;

      for (const p of projects) {
        if (p.source?.s3Key || p.source?.originalFilename) {
          const size = Number(p.source.fileSizeBytes || 0);
          totalBytes += size;
          items.push({
            id: `src_${p._id}`,
            kind: "original_video",
            name: p.source.originalFilename || p.title,
            projectTitle: p.title,
            sizeBytes: size,
            createdAt: p.createdAt,
          });
        }
      }

      for (const cj of clipJobs) {
        (cj.clips || []).forEach((c, idx) => {
          if (c.deleted) return;
          items.push({
            id: `clip_${cj._id}_${idx}`,
            kind: "generated_clip",
            name: c.title || `Clip #${idx + 1}`,
            projectTitle: cj.ytTitle || "AI Studio",
            sizeBytes: 0,
            createdAt: cj.createdAt,
          });
        });
      }

      for (const bk of brandKits) {
        if (bk.logoUrl) {
          items.push({
            id: `logo_${bk._id}`,
            kind: "brand_asset",
            name: `${bk.brandName} Logo`,
            projectTitle: "Brand Studio",
            sizeBytes: 0,
            createdAt: bk.createdAt,
          });
        }
      }

      return res.json({
        storageUsedBytes: totalBytes,
        storageLimitGb: limits.storageGb,
        items,
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/workspace/platform-captions — Generate tailored IG / YT Shorts / TikTok captions
  router.post("/platform-captions", async (req, res) => {
    const title = String(req.body?.title || "").trim() || "Creator Short";
    const hook = String(req.body?.hook || "").trim();
    const tone = String(req.body?.tone || "Hinglish");

    const baseLine = hook || title;
    return res.json({
      instagram: `${baseLine}\n\nPoora breakdown dekho aur save kar lo baad ke liye.\n\nComment "NEXT" agar part 2 chahiye.\n\n#contentcreator #reelsindia #shorts #videoediting #contentos`,
      youtubeShorts: {
        title: `${title.slice(0, 85)} #shorts`,
        description: `${baseLine}\n\nSubscribe for daily creator breakdowns & editing workflows.\n#shorts #youtubeshorts #creators`,
      },
      tiktok: `${baseLine} — wait till the end. #fyp #creator #shortform`,
      hashtags: ["#reelsindia", "#youtubeshorts", "#contentcreator", "#shortform", "#editingworkflow"],
      cta: tone === "English" ? "Save this clip and comment PART 2 below." : "Is clip ko save karo aur comment mein PART 2 likho.",
    });
  });

  // GET /api/workspace/team & POST /api/workspace/team/invite
  router.get("/team", async (req, res, next) => {
    try {
      const plan = normalizePlan(req.authUser.plan);
      const limits = getPlanLimits(plan);
      const team = await Team.findOne({ ownerEmail: req.authUser.email }).lean();
      return res.json({
        plan,
        canUseTeam: hasFeature(plan, "team"),
        maxSeats: limits.teamSeats,
        team: team || {
          name: `${req.authUser.name}'s Workspace`,
          ownerEmail: req.authUser.email,
          members: [{ email: req.authUser.email, role: "owner", status: "active" }],
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/team/invite", async (req, res, next) => {
    try {
      const plan = normalizePlan(req.authUser.plan);
      if (!hasFeature(plan, "team")) {
        return res.status(403).json({ error: "Team & Workspace seats require Pro or Agency plan." });
      }
      const email = String(req.body?.email || "").trim().toLowerCase();
      const role = ["admin", "editor", "viewer"].includes(req.body?.role) ? req.body.role : "editor";
      if (!email || !email.includes("@")) return res.status(400).json({ error: "Valid member email is required." });

      let team = await Team.findOne({ ownerEmail: req.authUser.email });
      if (!team) {
        team = await Team.create({
          ownerEmail: req.authUser.email,
          name: `${req.authUser.name}'s Workspace`,
          members: [{ email, role, status: "invited" }],
        });
      } else {
        const exists = (team.members || []).some((m) => m.email === email);
        if (!exists) {
          team.members.push({ email, role, status: "invited" });
          await team.save();
        }
      }
      return res.status(201).json({ team });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createWorkspaceRouter;
