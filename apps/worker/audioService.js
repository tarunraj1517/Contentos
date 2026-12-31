const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("@ffmpeg-installer/ffmpeg").path;
const fs = require("fs");
const path = require("path");

ffmpeg.setFfmpegPath(ffmpegPath);

function extractAudio(input, output) {
  return new Promise((resolve, reject) => {
    ffmpeg(input)
      .noVideo()
      .audioCodec("libmp3lame")
      .audioChannels(1)
      .audioFrequency(16000)
      .audioBitrate("128k") // 48k was confirmed to cause Groq 500 errors on longer audio — 128k is reliable
      .save(output)
      .on("end", resolve)
      .on("error", reject);
  });
}

// Groq's free-tier audio limit is ~25MB. Split long audio into
// fixed-length chunks so long YouTube videos don't fail outright.
function splitAudio(input, outDir, chunkSeconds = 600) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

    const pattern = path.join(outDir, "chunk_%03d.mp3");

    ffmpeg(input)
      .outputOptions([
        "-f", "segment",
        "-segment_time", String(chunkSeconds),
        "-c", "copy"
      ])
      .output(pattern)
      .on("end", () => {
        const files = fs.readdirSync(outDir)
          .filter(f => f.startsWith("chunk_") && f.endsWith(".mp3"))
          .sort()
          .map(f => path.join(outDir, f));
        resolve(files);
      })
      .on("error", reject)
      .run();
  });
}

function getAudioDuration(input) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(input, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration || 0);
    });
  });
}

module.exports = { extractAudio, splitAudio, getAudioDuration };
