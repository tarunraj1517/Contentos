const express = require("express");
const { requireAuth } = require("../lib/auth");
const { enqueueJob } = require("../lib/queue");

function createProjectsRouter({ User, Project, ClipJob, JobQueue, BrandKit }) {
  const router = express.Router();
  router.use(requireAuth(User));

  // GET /api/projects — List user's projects with folder, status, tag, and search filtering
  router.get("/", async (req, res, next) => {
    try {
      const { folder, status, tag, q, includeArchived } = req.query;
      const filter = { userId: req.authUser._id, deletedAt: null };

      if (folder) filter.folder = String(folder).trim();
      if (status) {
        filter.status = String(status).trim();
      } else if (includeArchived !== "true") {
        filter.status = { $ne: "archived" };
      }
      if (tag) filter.tags = String(tag).trim();
      if (q && String(q).trim()) {
        filter.title = { $regex: String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      }

      const projects = await Project.find(filter)
        .sort({ updatedAt: -1 })
        .limit(100)
        .lean();

      return res.json({ projects });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/projects — Create new project
  router.post("/", async (req, res, next) => {
    try {
      const title = String(req.body?.title || "").trim();
      if (!title) return res.status(400).json({ error: "Project title is required." });

      const project = await Project.create({
        userId: req.authUser._id,
        userEmail: req.authUser.email,
        title: title.slice(0, 140),
        description: String(req.body?.description || "").trim().slice(0, 1000),
        folder: String(req.body?.folder || "General").trim().slice(0, 60),
        tags: Array.isArray(req.body?.tags) ? req.body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) : [],
        brandKitId: await (async () => {
          if (!req.body?.brandKitId) return null;
          if (!BrandKit || typeof BrandKit.findOne !== "function") return null;
          const owned = await BrandKit.findOne({ _id: req.body.brandKitId, userId: req.authUser._id }).select("_id").lean();
          return owned ? owned._id : null;
        })(),
        source: {
          type: req.body?.sourceType === "youtube" ? "youtube" : "upload",
          youtubeUrl: req.body?.youtubeUrl ? String(req.body.youtubeUrl).trim() : "",
        },
      });

      return res.status(201).json({ project });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/projects/:id — Full project workspace details (clips + active queue job)
  router.get("/:id", async (req, res, next) => {
    try {
      const project = await Project.findOne({ _id: req.params.id, userId: req.authUser._id, deletedAt: null }).lean();
      if (!project) return res.status(404).json({ error: "Project not found." });

      const [clipJobs, activeJobs] = await Promise.all([
        ClipJob.find({ _id: { $in: project.clipJobIds || [] }, userEmail: req.authUser.email }).lean(),
        JobQueue.find({ projectId: project._id, userId: req.authUser._id }).sort({ createdAt: -1 }).limit(10).lean(),
      ]);

      return res.json({ project, clipJobs, activeJobs });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/projects/:id — Rename, move folder, update tags/brandKit/captionSettings/archive
  router.patch("/:id", async (req, res, next) => {
    try {
      const allowed = {};
      if (typeof req.body?.title === "string" && req.body.title.trim()) allowed.title = req.body.title.trim().slice(0, 140);
      if (typeof req.body?.description === "string") allowed.description = req.body.description.trim().slice(0, 1000);
      if (typeof req.body?.folder === "string" && req.body.folder.trim()) allowed.folder = req.body.folder.trim().slice(0, 60);
      if (Array.isArray(req.body?.tags)) allowed.tags = req.body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12);
      if (req.body?.brandKitId !== undefined) {
        if (!req.body.brandKitId) {
          allowed.brandKitId = null;
        } else if (BrandKit && typeof BrandKit.findOne === "function") {
          const owned = await BrandKit.findOne({ _id: req.body.brandKitId, userId: req.authUser._id }).select("_id").lean();
          if (!owned) return res.status(404).json({ error: "Brand Kit not found." });
          allowed.brandKitId = owned._id;
        }
      }
      if (req.body?.defaultCaptionSettings) allowed.defaultCaptionSettings = req.body.defaultCaptionSettings;
      if (req.body?.status === "archived" || req.body?.status === "ready" || req.body?.status === "draft") {
        allowed.status = req.body.status;
      }

      const project = await Project.findOneAndUpdate(
        { _id: req.params.id, userId: req.authUser._id, deletedAt: null },
        { $set: allowed },
        { new: true }
      );
      if (!project) return res.status(404).json({ error: "Project not found." });
      return res.json({ project });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/projects/:id/duplicate — Duplicate project settings & source reference
  router.post("/:id/duplicate", async (req, res, next) => {
    try {
      const original = await Project.findOne({ _id: req.params.id, userId: req.authUser._id, deletedAt: null }).lean();
      if (!original) return res.status(404).json({ error: "Project not found." });

      const copy = await Project.create({
        userId: req.authUser._id,
        userEmail: req.authUser.email,
        title: `${original.title} (Copy)`.slice(0, 140),
        description: original.description,
        folder: original.folder,
        tags: original.tags,
        brandKitId: original.brandKitId,
        defaultCaptionSettings: original.defaultCaptionSettings,
        source: original.source,
        status: "draft",
      });

      return res.status(201).json({ project: copy });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/projects/:id — Soft-delete + enqueue background S3 asset cleanup
  router.delete("/:id", async (req, res, next) => {
    try {
      if (req.query.confirm !== "true" && req.body?.confirm !== true) {
        return res.status(400).json({ error: "Deletion requires explicit confirmation (confirm=true)." });
      }

      const project = await Project.findOneAndUpdate(
        { _id: req.params.id, userId: req.authUser._id, deletedAt: null },
        { $set: { deletedAt: new Date(), status: "archived" } },
        { new: true }
      );
      if (!project) return res.status(404).json({ error: "Project not found." });

      // Queue background cleanup of associated S3 keys
      const s3Keys = [
        project.source?.s3Key,
        project.source?.thumbnailS3Key,
        project.internalSpeech?.wordTimingsS3Key,
        ...(project.exportHistory || []).map((e) => e.s3Key),
      ].filter(Boolean);

      if (s3Keys.length > 0) {
        await enqueueJob({
          JobQueue,
          user: req.authUser,
          projectId: project._id,
          type: "cleanup_project_assets",
          payload: { s3Keys },
        }).catch(() => {});
      }

      return res.json({ deleted: true, projectId: String(project._id), queuedAssetCleanupCount: s3Keys.length });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createProjectsRouter;
