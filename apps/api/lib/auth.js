const crypto = require("crypto");

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;
const MAX_LOGIN_ATTEMPTS = 6;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function generateOtp() {
  const code = String(crypto.randomInt(100000, 1000000));
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  return { code, hash, expiresAt: new Date(Date.now() + OTP_TTL_MS) };
}

function verifyOtpHash(code, expectedHash) {
  if (!code || !expectedHash) return false;
  const actual = Buffer.from(crypto.createHash("sha256").update(String(code).trim()).digest("hex"), "hex");
  const expected = Buffer.from(String(expectedHash), "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function constantTimeCompare(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function rotateSession(req, userPayload) {
  return new Promise((resolve, reject) => {
    if (!req.session || typeof req.session.regenerate !== "function") {
      return resolve();
    }
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = String(userPayload._id || userPayload.id);
      req.session.userEmail = userPayload.email;
      req.session.role = userPayload.role || "user";
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

function requireAuth(UserModel) {
  return async (req, res, next) => {
    try {
      const userId = req.session?.userId || req.user?._id;
      if (!userId) return res.status(401).json({ error: "Authentication required." });
      const user = await UserModel.findById(userId);
      if (!user) return res.status(401).json({ error: "Session invalid." });
      if (user.isSuspended) return res.status(403).json({ error: "Account suspended. Contact support." });
      req.authUser = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

function requireAdmin(UserModel) {
  const authMiddleware = requireAuth(UserModel);
  return (req, res, next) => {
    authMiddleware(req, res, (err) => {
      if (err) return next(err);
      const adminEmails = String(process.env.ADMIN_EMAILS || "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      const isAdmin = req.authUser.role === "admin" || adminEmails.includes(req.authUser.email.toLowerCase());
      if (!isAdmin) return res.status(403).json({ error: "Admin access required." });
      return next();
    });
  };
}

function requireInternalWorker(req, res, next) {
  const secret = process.env.INTERNAL_SECRET || process.env.INTERNAL_KEY || "";
  if (!secret) return res.status(503).json({ error: "Worker authentication secret not configured." });
  const provided = req.headers["x-internal-secret"] || "";
  if (!constantTimeCompare(provided, secret)) {
    return res.status(401).json({ error: "Unauthorized worker." });
  }
  return next();
}

module.exports = {
  OTP_TTL_MS,
  MAX_OTP_ATTEMPTS,
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_MS,
  hashPassword,
  verifyPassword,
  generateOtp,
  verifyOtpHash,
  constantTimeCompare,
  rotateSession,
  requireAuth,
  requireAdmin,
  requireInternalWorker,
};
