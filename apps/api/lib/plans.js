// ContentOS central plan matrix & server-side enforcement rules.
// Backward-compatible: maps legacy Reelscribe "starter" -> "creator".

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
    label: "Free",
    maxUploadMb: 250,
    maxVideoDurationMin: 15,
    monthlyProcessingMin: 30,
    dailyProcessingMin: 15,
    monthlyRenderedClips: 10,
    maxExportQuality: "720p",
    watermark: true,
    storageGb: 2,
    concurrentJobs: 1,
    teamSeats: 1,
    queuePriority: 9,
    aiActionsPerDay: 5,
    editActionsPerDay: 3,
  },
  creator: {
    label: "Creator",
    maxUploadMb: 1024,
    maxVideoDurationMin: 45,
    monthlyProcessingMin: 180,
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
    monthlyProcessingMin: 600,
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
    monthlyProcessingMin: 2000,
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
  autoCaptions: ["free", "creator", "pro", "agency"],
  editor: ["free", "creator", "pro", "agency"],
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
  const first = (FEATURE_PLANS[feature] || [])[0] || "agency";
  return (PLAN_LIMITS[first] && PLAN_LIMITS[first].label) || "Agency";
};

// Backward-compatible export shape for legacy Reelscribe routes
const AI_LIMITS = Object.fromEntries(
  Object.entries(PLAN_LIMITS).map(([k, v]) => [k, { ai: v.aiActionsPerDay, edit: v.editActionsPerDay }])
);
AI_LIMITS.starter = AI_LIMITS.creator;

const LANGUAGES = [
  "Hindi", "Hinglish", "English", "Bengali", "Tamil", "Telugu", "Marathi", "Gujarati",
  "Kannada", "Malayalam", "Punjabi", "Urdu", "Spanish", "French", "German", "Portuguese",
  "Italian", "Russian", "Turkish", "Arabic", "Indonesian", "Japanese", "Korean", "Chinese (Simplified)",
];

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
