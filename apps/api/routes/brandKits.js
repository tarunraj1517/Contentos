const express = require("express");
const { requireAuth } = require("../lib/auth");

function createBrandKitsRouter({ User, BrandKit }) {
  const router = express.Router();
  router.use(requireAuth(User));

  // GET /api/brand-kits
  router.get("/", async (req, res, next) => {
    try {
      const kits = await BrandKit.find({ userId: req.authUser._id })
        .sort({ isDefault: -1, updatedAt: -1 })
        .lean();
      return res.json({ brandKits: kits });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/brand-kits
  router.post("/", async (req, res, next) => {
    try {
      const brandName = String(req.body?.brandName || "").trim();
      if (!brandName) return res.status(400).json({ error: "Brand name is required." });

      const count = await BrandKit.countDocuments({ userId: req.authUser._id });
      const makeDefault = Boolean(req.body?.isDefault) || count === 0;
      if (makeDefault) {
        await BrandKit.updateMany({ userId: req.authUser._id }, { $set: { isDefault: false } });
      }

      const kit = await BrandKit.create({
        userId: req.authUser._id,
        ownerEmail: req.authUser.email,
        brandName: brandName.slice(0, 80),
        handle: String(req.body?.handle || "").trim().slice(0, 50),
        primaryColor: String(req.body?.primaryColor || "#1D4ED8"),
        secondaryColor: String(req.body?.secondaryColor || "#F59E0B"),
        fontName: String(req.body?.fontName || "Plus Jakarta Sans"),
        logoUrl: String(req.body?.logoUrl || "").trim(),
        logoPosition: req.body?.logoPosition || "top-right",
        logoEnabled: req.body?.logoEnabled !== false,
        defaultAspectRatio: req.body?.defaultAspectRatio || "9:16",
        captionPreset: req.body?.captionPreset || "bold-highlight",
        watermarkText: String(req.body?.watermarkText || "").trim().slice(0, 60),
        outroText: String(req.body?.outroText || "").trim().slice(0, 100),
        isDefault: makeDefault,
      });

      return res.status(201).json({ brandKit: kit });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/brand-kits/:id
  router.patch("/:id", async (req, res, next) => {
    try {
      const allowedFields = [
        "brandName", "handle", "primaryColor", "secondaryColor", "fontName",
        "logoUrl", "logoPosition", "logoEnabled", "defaultAspectRatio",
        "captionPreset", "watermarkText", "outroText", "isDefault",
      ];
      const update = {};
      for (const f of allowedFields) {
        if (req.body?.[f] !== undefined) update[f] = req.body[f];
      }

      if (update.isDefault === true) {
        await BrandKit.updateMany({ userId: req.authUser._id }, { $set: { isDefault: false } });
      }

      const kit = await BrandKit.findOneAndUpdate(
        { _id: req.params.id, userId: req.authUser._id },
        { $set: update },
        { new: true }
      );
      if (!kit) return res.status(404).json({ error: "Brand Kit not found." });
      return res.json({ brandKit: kit });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/brand-kits/:id
  router.delete("/:id", async (req, res, next) => {
    try {
      const deleted = await BrandKit.findOneAndDelete({ _id: req.params.id, userId: req.authUser._id });
      if (!deleted) return res.status(404).json({ error: "Brand Kit not found." });
      return res.json({ deleted: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createBrandKitsRouter;
