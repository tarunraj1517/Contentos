const express = require("express");
const { requireAuth } = require("../lib/auth");

function createCalendarRouter({ User, ScheduledPost }) {
  const router = express.Router();
  router.use(requireAuth(User));

  // GET /api/calendar
  router.get("/", async (req, res, next) => {
    try {
      const posts = await ScheduledPost.find({ userEmail: req.authUser.email })
        .sort({ scheduledFor: 1, createdAt: -1 })
        .limit(100)
        .lean();
      return res.json({ posts });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/calendar
  router.post("/", async (req, res, next) => {
    try {
      const title = String(req.body?.title || "").trim();
      if (!title) return res.status(400).json({ error: "Post title is required." });

      const scheduledFor = req.body?.scheduledFor ? new Date(req.body.scheduledFor) : new Date(Date.now() + 24 * 60 * 60 * 1000);
      const post = await ScheduledPost.create({
        userEmail: req.authUser.email,
        title: title.slice(0, 140),
        caption: String(req.body?.caption || "").trim().slice(0, 2200),
        platform: String(req.body?.platform || "instagram"),
        status: String(req.body?.status || "scheduled"),
        scheduledFor,
        remindEmail: req.body?.remindEmail !== false,
        clipUrl: String(req.body?.clipUrl || ""),
      });

      return res.status(201).json({ post });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/calendar/:id
  router.patch("/:id", async (req, res, next) => {
    try {
      const allowed = {};
      if (typeof req.body?.title === "string" && req.body.title.trim()) allowed.title = req.body.title.trim().slice(0, 140);
      if (typeof req.body?.caption === "string") allowed.caption = req.body.caption.trim().slice(0, 2200);
      if (typeof req.body?.platform === "string") allowed.platform = req.body.platform;
      if (typeof req.body?.status === "string") allowed.status = req.body.status;
      if (req.body?.scheduledFor) allowed.scheduledFor = new Date(req.body.scheduledFor);

      const post = await ScheduledPost.findOneAndUpdate(
        { _id: req.params.id, userEmail: req.authUser.email },
        { $set: allowed },
        { new: true }
      );
      if (!post) return res.status(404).json({ error: "Calendar item not found." });
      return res.json({ post });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/calendar/:id
  router.delete("/:id", async (req, res, next) => {
    try {
      const deleted = await ScheduledPost.findOneAndDelete({ _id: req.params.id, userEmail: req.authUser.email });
      if (!deleted) return res.status(404).json({ error: "Calendar item not found." });
      return res.json({ deleted: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createCalendarRouter;
