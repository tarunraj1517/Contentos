// ContentOS central plan matrix & server-side enforcement rules.
// Paid-only model: "free" represents an account with no active paid plan (0 processing minutes).

const PLAN_ALIASES = {
  free: "free",
  starter: "creator",
  creator: "creator",
  pro: "pro",
  agency: "agency",
};

const normalizePlan = (plan) => PLAN_ALIASES[String(plan || "free").toLowerCase()] || "free";

const PLAN_LIMITS = {
  free: {
    label: "No Active Plan",
    maxUploadMb: 0,
    maxVideoDurationMin: 0,
    monthlyProcessingMin: 0,
    dailyProcessingMin: 0,
    monthlyRenderedClips: 0,
    maxExportQuality: "720p",
    watermark: true,
    storageGb: 0,
    concurrentJobs: 0,
    teamSeats: 1,
    queuePriority: 9,
    aiActionsPerDay: 0,
    editActionsPerDay: 0,
  },
  creator: {
    label: "Creator",
    maxUploadMb: 1024,
    maxVideoDurationMin: 45,
    monthlyProcessingMin: 120,
    dailyProcessingMin: 60,
    monthlyRenderedClips: 60,
    maxExportQuality: "1080p",
    watermark: false,
    storageGb: 20,
    concurrentJobs: 2,
    teamSeats: 1,
    queuePriority: 6,
    aiActionsPerDay: 25,
    editActionsPerDay: 15,
  },
  pro: {
    label: "Pro",
    maxUploadMb: 2560,
    maxVideoDurationMin: 90,
    monthlyProcessingMin: 450,
    dailyProcessingMin: 180,
    monthlyRenderedClips: 200,
    maxExportQuality: "1080p",
    watermark: false,
    storageGb: 100,
    concurrentJobs: 4,
    teamSeats: 3,
    queuePriority: 3,
    aiActionsPerDay: 80,
    editActionsPerDay: 50,
  },
  agency: {
    label: "Agency",
    maxUploadMb: 5120,
    maxVideoDurationMin: 120,
    monthlyProcessingMin: 1500,
    dailyProcessingMin: 480,
    monthlyRenderedClips: 800,
    maxExportQuality: "1080p",
    watermark: false,
    storageGb: 500,
    concurrentJobs: 8,
    teamSeats: 15,
    queuePriority: 1,
    aiActionsPerDay: 250,
    editActionsPerDay: 150,
  },
};

const FEATURE_PLANS = {
  autoCaptions: ["creator", "pro", "agency"],
  editor: ["creator", "pro", "agency"],
  advancedTimeline: ["creator", "pro", "agency"],
  brandStudio: ["creator", "pro", "agency"],
  scheduler: ["creator", "pro", "agency"],
  platformCaptions: ["creator", "pro", "agency"],
  youtubeDirectUpload: ["pro", "agency"],
  team: ["pro", "agency"],
  api: ["agency"],
};

const getPlanLimits = (plan) => PLAN_LIMITS[normalizePlan(plan)] || PLAN_LIMITS.free;

const hasFeature = (plan, feature) => {
  const normalized = normalizePlan(plan);
  return (FEATURE_PLANS[feature] || []).includes(normalized);
};

const planNeeded = (feature) => {
  const first = (FEATURE_PLANS[feature] || [])[0] || "creator";
  return (PLAN_LIMITS[first] && PLAN_LIMITS[first].label) || "Creator";
};

const AI_LIMITS = Object.fromEntries(
  Object.entries(PLAN_LIMITS).map(([k, v]) => [k, { ai: v.aiActionsPerDay, edit: v.editActionsPerDay }])
);
AI_LIMITS.starter = AI_LIMITS.creator;

const LANGUAGES = ["English", "Hindi", "Hinglish"];

const langSlug = (l) => String(l).toLowerCase().replace(/[^a-z]/g, "");

module.exports = {
  PLAN_LIMITS,
  FEATURE_PLANS,
  AI_LIMITS,
  normalizePlan,
  getPlanLimits,
  hasFeature,
  planNeeded,
  LANGUAGES,
  langSlug,
};
