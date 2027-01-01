const express = require("express");
const {
  hashPassword,
  verifyPassword,
  generateOtp,
  verifyOtpHash,
  rotateSession,
  requireAuth,
  MAX_OTP_ATTEMPTS,
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_MS,
} = require("../lib/auth");
const { normalizePlan, getPlanLimits } = require("../lib/plans");

function createAuthRouter({ User, sendOtpEmail }) {
  const router = express.Router();

  const serializeUser = (user) => {
    const plan = normalizePlan(user.plan);
    return {
      id: String(user._id),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl || "",
      role: user.role || "user",
      plan,
      limits: getPlanLimits(plan),
      emailVerified: Boolean(user.emailVerified),
      authProviders: user.authProviders || [],
      currencyPreference: user.currencyPreference || "INR",
      usage: {
        clipsUsedMonth: user.clipsUsedMonth || 0,
        processingMinutesUsedMonth: user.processingMinutesUsedMonth || 0,
        storageBytesUsed: user.storageBytesUsed || 0,
      },
    };
  };

  // POST /api/auth/signup — Email + Password registration with 6-digit OTP verification
  router.post("/signup", async (req, res, next) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const name = String(req.body?.name || "").trim();
      const password = String(req.body?.password || "");

      if (!email || !email.includes("@")) {
        return res.status(400).json({ error: "Valid email is required." });
      }
      if (name.length < 2) {
        return res.status(400).json({ error: "Name must be at least 2 characters." });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters." });
      }

      const existing = await User.findOne({ email });
      if (existing && existing.emailVerified) {
        return res.status(409).json({ error: "An account with this email already exists. Please log in." });
      }

      const passwordHash = hashPassword(password);
      const otp = generateOtp();

      const user = existing
        ? Object.assign(existing, {
            name,
            passwordHash,
            otpHash: otp.hash,
            otpExpiresAt: otp.expiresAt,
            otpAttempts: 0,
            authProviders: Array.from(new Set([...(existing.authProviders || []), "password"])),
          })
        : new User({
            email,
            name,
            passwordHash,
            emailVerified: false,
            authProviders: ["password"],
            otpHash: otp.hash,
            otpExpiresAt: otp.expiresAt,
            otpAttempts: 0,
          });

      await user.save();

      if (typeof sendOtpEmail === "function") {
        await sendOtpEmail({ to: email, name, otpCode: otp.code });
      }

      return res.status(201).json({
        message: "Verification OTP sent to your email.",
        email,
        requiresVerification: true,
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/verify-otp
  router.post("/verify-otp", async (req, res, next) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const code = String(req.body?.code || "").trim();

      const user = await User.findOne({ email }).select("+otpHash +otpExpiresAt +otpAttempts");
      if (!user) return res.status(400).json({ error: "Invalid or expired OTP code." });
      if (user.emailVerified) {
        return res.status(400).json({ error: "This email is already verified. Please log in." });
      }

      if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
        return res.status(429).json({ error: "Too many OTP attempts. Request a new code." });
      }
      if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
        return res.status(400).json({ error: "OTP has expired. Request a new code." });
      }

      if (!verifyOtpHash(code, user.otpHash)) {
        user.otpAttempts += 1;
        await user.save();
        return res.status(400).json({ error: "Invalid OTP code." });
      }

      user.emailVerified = true;
      user.otpHash = null;
      user.otpExpiresAt = null;
      user.otpAttempts = 0;
      user.lastActiveAt = new Date();
      await user.save();

      await rotateSession(req, user);
      return res.json({ user: serializeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/login — Email + Password login with brute-force lockout & session rotation
  router.post("/login", async (req, res, next) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");

      const user = await User.findOne({ email }).select("+passwordHash +failedLoginAttempts +lockedUntil");
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: "Invalid email or password." });
      }
      if (user.isSuspended) {
        return res.status(403).json({ error: "Account suspended." });
      }
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        return res.status(429).json({ error: "Too many failed login attempts. Try again later." });
      }

      const valid = verifyPassword(password, user.passwordHash);
      if (!valid) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
          user.lockedUntil = new Date(Date.now() + LOCKOUT_MS);
          user.failedLoginAttempts = 0;
        }
        await user.save();
        return res.status(401).json({ error: "Invalid email or password." });
      }

      if (!user.emailVerified) {
        return res.status(403).json({ error: "Please verify your email OTP before logging in.", requiresVerification: true });
      }

      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
      user.lastActiveAt = new Date();
      await user.save();

      await rotateSession(req, user);
      return res.json({ user: serializeUser(user) });
    } catch (err) {
      return next(err);
    }
  });


  // POST /api/auth/google — Verify Google Identity Services ID token & create/sign in user
  router.post("/google", async (req, res, next) => {
    try {
      const credential = String(req.body?.credential || "").trim();
      const expectedClientId = String(process.env.GOOGLE_CLIENT_ID || "").trim();

      if (!expectedClientId) {
        return res.status(503).json({ error: "Google sign-in is not configured yet." });
      }
      if (!credential) {
        return res.status(400).json({ error: "Missing Google credential token." });
      }

      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      const payload = await verifyRes.json().catch(() => ({}));

      if (!verifyRes.ok || payload.aud !== expectedClientId) {
        return res.status(401).json({ error: "Invalid Google sign-in token." });
      }
      const emailVerified = payload.email_verified === true || payload.email_verified === "true";
      const email = String(payload.email || "").trim().toLowerCase();
      const googleId = String(payload.sub || "").trim();
      const name = String(payload.name || email.split("@")[0] || "Creator").trim().slice(0, 80);
      const avatarUrl = String(payload.picture || "").trim();

      if (!email || !googleId || !emailVerified) {
        return res.status(401).json({ error: "Your Google account email must be verified." });
      }

      let user = await User.findOne({ $or: [{ googleId }, { email }] });
      if (user && user.isSuspended) {
        return res.status(403).json({ error: "Account suspended." });
      }

      if (user) {
        user.googleId = user.googleId || googleId;
        user.emailVerified = true;
        if (!user.avatarUrl && avatarUrl) user.avatarUrl = avatarUrl;
        user.authProviders = Array.from(new Set([...(user.authProviders || []), "google"]));
        user.lastActiveAt = new Date();
        await user.save();
      } else {
        user = new User({
          email,
          name,
          googleId,
          avatarUrl,
          emailVerified: true,
          authProviders: ["google"],
          lastActiveAt: new Date(),
        });
        await user.save();
      }

      await rotateSession(req, user);
      return res.json({ user: serializeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/auth/me
  router.get("/me", requireAuth(User), (req, res) => {
    return res.json({ user: serializeUser(req.authUser) });
  });

  // PATCH /api/auth/profile — Update display name and preferred billing currency
  router.patch("/profile", requireAuth(User), async (req, res, next) => {
    try {
      const user = req.authUser;
      if (typeof req.body?.name === "string") {
        const cleanName = req.body.name.trim();
        if (cleanName.length < 2) {
          return res.status(400).json({ error: "Name must be at least 2 characters." });
        }
        user.name = cleanName.slice(0, 80);
      }
      if (req.body?.currencyPreference === "INR" || req.body?.currencyPreference === "USD") {
        user.currencyPreference = req.body.currencyPreference;
      }
      await user.save();
      return res.json({ user: serializeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/change-password — Scrypt-verified password update
  router.post("/change-password", requireAuth(User), async (req, res, next) => {
    try {
      const currentPassword = String(req.body?.currentPassword || "");
      const newPassword = String(req.body?.newPassword || "");
      if (newPassword.length < 8) {
        return res.status(400).json({ error: "New password must be at least 8 characters." });
      }

      const user = await User.findById(req.authUser._id).select("+passwordHash");
      if (!user) return res.status(404).json({ error: "Account not found." });

      if (user.passwordHash && !verifyPassword(currentPassword, user.passwordHash)) {
        return res.status(401).json({ error: "Current password is incorrect." });
      }

      user.passwordHash = hashPassword(newPassword);
      user.authProviders = Array.from(new Set([...(user.authProviders || []), "password"]));
      await user.save();
      await rotateSession(req, user);

      return res.json({ ok: true, message: "Password updated successfully." });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/logout
  router.post("/logout", (req, res) => {
    if (!req.session) return res.json({ ok: true });
    const isProd = process.env.NODE_ENV === "production";
    req.session.destroy(() => {
      res.clearCookie("connect.sid", {
        httpOnly: true,
        sameSite: isProd ? "none" : "lax",
        secure: isProd,
        path: "/",
      });
      return res.json({ ok: true });
    });
  });

  return router;
}

module.exports = createAuthRouter;
