const { S3Client, DeleteObjectCommand, PutObjectCommand, HeadObjectCommand } = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { GetObjectCommand } = require("@aws-sdk/client-s3");
const fs = require("fs");

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const BUCKET = process.env.AWS_BUCKET_NAME;

function publicUrl(key) {
  return `https://${BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}

async function uploadToS3(localFilePath, key, contentType = "video/mp4") {
  const upload = new Upload({
    client: s3,
    params: { Bucket: BUCKET, Key: key, Body: fs.createReadStream(localFilePath), ContentType: contentType }
  });
  await upload.done();
  return publicUrl(key);
}

// Small in-memory uploads (brand logos).
async function uploadBufferToS3(buffer, key, contentType) {
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType }));
  return publicUrl(key);
}

// Browser uploads straight to S3 (so large source videos never pass through the Render server).
// ContentLength is signed, so the upload must match the declared (already plan-checked) size.
async function presignUpload(key, contentType, contentLength, expiresIn = 900) {
  const cmd = new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType, ContentLength: contentLength });
  return getSignedUrl(s3, cmd, { expiresIn });
}

async function deleteFromS3(key) {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

// Cheap existence/permission check (no file is transferred).
async function headObject(key) {
  return s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
}

// Short-lived inline link used to play a clip master in the browser (no download header).
async function getViewUrl(key, expiresIn = 3600) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key, ResponseContentType: "video/mp4" }), { expiresIn });
}

// Raw object (Body is a stream) so the server can hand the file to the browser itself.
async function getObject(key) {
  return s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
}

async function getDownloadUrl(key, filename, expiresIn = 300) {
  const safeName = String(filename || "clip.mp4").replace(/[\r\n"\\]/g, "_").slice(0, 120);
  const cmd = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ResponseContentType: "video/mp4",
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
  });
  return getSignedUrl(s3, cmd, { expiresIn });
}

module.exports = { uploadToS3, uploadBufferToS3, presignUpload, deleteFromS3, publicUrl, getDownloadUrl, getObject, headObject, getViewUrl };
