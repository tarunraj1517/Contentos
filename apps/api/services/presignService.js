function createS3Client() {
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !process.env.S3_BUCKET) {
    return null;
  }
  const { S3Client } = require("@aws-sdk/client-s3");
  return new S3Client({
    region: process.env.AWS_REGION || "eu-north-1",
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

async function getPresignedUploadUrl({ key, contentType, maxBytes, contentLength, expiresIn = 900 }) {
  const client = createS3Client();
  if (!client) return null;
  const { PutObjectCommand } = require("@aws-sdk/client-s3");
  const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

  const declaredSize = Number(contentLength);
  if (Number.isFinite(maxBytes) && maxBytes > 0 && Number.isFinite(declaredSize) && declaredSize > maxBytes) {
    throw new Error(`Upload exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  }

  const params = {
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
  };
  // Signing ContentLength guarantees S3 rejects any upload whose actual byte size differs
  if (Number.isFinite(declaredSize) && declaredSize > 0) {
    params.ContentLength = declaredSize;
  }

  const cmd = new PutObjectCommand(params);
  return getSignedUrl(client, cmd, { expiresIn });
}

async function getPresignedPreviewUrl({ key, expiresIn = 3600 }) {
  const client = createS3Client();
  if (!client || !key) return null;
  const { GetObjectCommand } = require("@aws-sdk/client-s3");
  const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
  const cmd = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ResponseContentType: "video/mp4",
  });
  return getSignedUrl(client, cmd, { expiresIn });
}

async function getPresignedDownloadUrl({ key, filename = "clip.mp4", expiresIn = 900 }) {
  const client = createS3Client();
  if (!client || !key) return null;
  const { GetObjectCommand } = require("@aws-sdk/client-s3");
  const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
  const safeFile = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
  const cmd = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${safeFile}"`,
  });
  return getSignedUrl(client, cmd, { expiresIn });
}

async function deleteS3Object({ key }) {
  const client = createS3Client();
  if (!client || !key) return false;
  const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
  try {
    await client.send(
      new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
      })
    );
    return true;
  } catch (err) {
    console.error("[s3-delete] Failed to delete", key, err.message);
    return false;
  }
}

module.exports = {
  getPresignedUploadUrl,
  getPresignedPreviewUrl,
  getPresignedDownloadUrl,
  deleteS3Object,
};
