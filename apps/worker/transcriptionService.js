require("dotenv").config();

const fs = require("fs");
const path = require("path");
const Groq = require("groq-sdk");
const { extractAudio, splitAudio, getAudioDuration } = require("./audioService");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// Groq free tier rejects files above ~25MB. We stay under that with margin.
const MAX_BYTES = 24 * 1024 * 1024;
const CHUNK_SECONDS = 480; // 8 min per chunk — confirmed 5min works, ~15.6min fails on Groq, staying safely under that
const DELAY_BETWEEN_CHUNKS_MS = 8000; // Whisper chunks were firing with zero gap and hitting Groq's rate limit
const MAX_RETRIES = 2; // Groq's own docs call 500 "Internal Server Error" transient — retry before giving up

async function transcribeFile(filePath, attempt = 1) {
  try {
    const result = await groq.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-large-v3",
      response_format: "verbose_json",
      timestamp_granularities: ["word", "segment"]
    });
    return result;
  } catch (err) {
    console.error(`Groq transcription error (attempt ${attempt}/${MAX_RETRIES + 1}):`, JSON.stringify(err.error || err.message || err));

    if (attempt <= MAX_RETRIES) {
      const backoffMs = attempt * 5000; // 5s, then 10s
      console.log(`Retrying in ${backoffMs / 1000}s...`);
      await new Promise(r => setTimeout(r, backoffMs));
      return transcribeFile(filePath, attempt + 1);
    }

    throw err;
  }
}

async function transcribeVideo(videoPath) {
  if (!fs.existsSync(videoPath)) {
    throw new Error("Video not found: " + videoPath);
  }

  const audioPath = path.join(
    path.dirname(videoPath),
    path.basename(videoPath, path.extname(videoPath)) + ".mp3"
  );

  console.log("Extracting audio...");
  await extractAudio(videoPath, audioPath);

  const { size } = fs.statSync(audioPath);
  const duration = await getAudioDuration(audioPath);

  // Short/normal video: transcribe directly, same as before.
  // Chunk on EITHER size or duration — a long low-bitrate file can be
  // small in bytes but still too long for Groq to handle reliably.
  if (size <= MAX_BYTES && duration <= CHUNK_SECONDS) {
    console.log(`Uploading audio to Groq... (${(size / 1024).toFixed(0)}KB, ${duration.toFixed(0)}s, ${audioPath})`);
    const result = await transcribeFile(audioPath);
    return {
      text: result.text,
      segments: result.segments || [],
      words: result.words || []
    };
  }

  console.log(`Audio is ${(size / 1024 / 1024).toFixed(1)}MB / ${duration.toFixed(0)}s — splitting into chunks...`);
  const chunkDir = path.join(path.dirname(videoPath), "chunks_" + Date.now());
  const chunks = await splitAudio(audioPath, chunkDir, CHUNK_SECONDS);

  let fullText = "";
  let allSegments = [];
  let allWords = [];

  for (let i = 0; i < chunks.length; i++) {
    console.log(`Transcribing chunk ${i + 1}/${chunks.length}...`);

    try {
      const chunkResult = await transcribeFile(chunks[i]);
      const offset = i * CHUNK_SECONDS;

      fullText += (fullText ? " " : "") + (chunkResult.text || "");

      if (Array.isArray(chunkResult.segments)) {
        allSegments.push(...chunkResult.segments.map(s => ({
          ...s,
          start: s.start + offset,
          end: s.end + offset
        })));
      }

      if (Array.isArray(chunkResult.words)) {
        allWords.push(...chunkResult.words.map(w => ({
          ...w,
          start: w.start + offset,
          end: w.end + offset
        })));
      }
    } catch (err) {
      // Even 2 retries failed for this chunk — don't kill the whole job,
      // the video still has usable content from the other chunks.
      console.error(`Chunk ${i + 1}/${chunks.length} transcription failed after retries:`, err.message);
    }

    if (i < chunks.length - 1) {
      await new Promise(r => setTimeout(r, DELAY_BETWEEN_CHUNKS_MS));
    }
  }

  if (!fullText.trim()) {
    fs.rmSync(chunkDir, { recursive: true, force: true });
    throw new Error("Transcription failed for all chunks — please try again.");
  }

  // Cleanup chunk files, keep them from piling up on disk
  fs.rmSync(chunkDir, { recursive: true, force: true });

  return { text: fullText, segments: allSegments, words: allWords };
}

module.exports = { transcribeVideo };
