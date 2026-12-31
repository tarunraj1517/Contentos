// Automatic storage retention cleanup:
// - Downloaded clips auto-delete from S3 and workspace 24 hours after download
// - Un-downloaded clips auto-delete from S3 and workspace 72 hours after creation

const HOURS_24_MS = 24 * 60 * 60 * 1000;
const HOURS_72_MS = 72 * 60 * 60 * 1000;

function computeClipExpiresAt(clip, jobCreatedAt) {
  if (clip.downloaded && clip.downloadedAt) {
    return new Date(new Date(clip.downloadedAt).getTime() + HOURS_24_MS);
  }
  const base = jobCreatedAt ? new Date(jobCreatedAt).getTime() : Date.now();
  return new Date(base + HOURS_72_MS);
}

async function runRetentionCleanup({ ClipJob, deleteS3Object }) {
  if (!ClipJob) return { cleaned: 0 };
  const now = Date.now();
  const jobs = await ClipJob.find({ "clips.deleted": { $ne: true } }).limit(200);
  let cleaned = 0;

  for (const job of jobs) {
    let dirty = false;
    for (const clip of job.clips || []) {
      if (clip.deleted) continue;
      const expiresAt = computeClipExpiresAt(clip, job.createdAt).getTime();
      if (now >= expiresAt) {
        if (clip.s3Key && typeof deleteS3Object === "function") {
          await deleteS3Object({ key: clip.s3Key });
        }
        clip.deleted = true;
        dirty = true;
        cleaned += 1;
      }
    }
    if (dirty) {
      await job.save();
    }
  }

  return { cleaned };
}

module.exports = {
  HOURS_24_MS,
  HOURS_72_MS,
  computeClipExpiresAt,
  runRetentionCleanup,
};
