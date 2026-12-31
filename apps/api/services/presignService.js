function createS3Client() {
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !process.env.S3_BUCKET) {
    return null;
  }
  const { S3Client } = require("@aws-sdk/client-s3");
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-1",
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

async function getPresignedUploadUrl({ key, contentType, expiresIn = 900 }) {
  const client = createS3Client();
  if (!client) return null;
  const { PutObjectCommand } = require("@aws-sdk/client-s3");
  const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
  const cmd = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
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

module.exports = { getPresignedUploadUrl, getPresignedDownloadUrl };
