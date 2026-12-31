const { S3Client, DeleteObjectCommand, GetObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const fs = require("fs");
const { pipeline } = require("stream/promises");

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const BUCKET = process.env.AWS_BUCKET_NAME;

async function uploadToS3(localFilePath, key, contentType = "video/mp4") {
  const upload = new Upload({
    client: s3,
    params: {
      Bucket: BUCKET,
      Key: key,
      Body: fs.createReadStream(localFilePath),
      ContentType: contentType
    }
  });

  await upload.done();

  // The bucket isn't public, so a plain https://bucket.s3.../key URL 404s/403s.
  // Generate a temporary signed URL instead (valid 24h, matching the
  // "auto-delete in 24h" promise shown in the UI).
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: 86400 });
}

// Streams an S3 object to a local file (used for uploaded source videos and clip masters).
async function downloadFromS3(key, destPath) {
  const out = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
  await pipeline(out.Body, fs.createWriteStream(destPath));
  return destPath;
}

// Small JSON sidecar next to a master clip (word timings so captions can be re-rendered without re-transcribing).
async function putJson(key, data) {
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: JSON.stringify(data), ContentType: "application/json" }));
}

async function getJson(key) {
  try {
    const out = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
    const chunks = [];
    for await (const c of out.Body) chunks.push(c);
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (e) {
    return null;
  }
}

async function deleteFromS3(key) {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key
    })
  );
}

module.exports = {
  uploadToS3,
  downloadFromS3,
  putJson,
  getJson,
  deleteFromS3
};
