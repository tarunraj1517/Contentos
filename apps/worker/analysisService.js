require("dotenv").config();
const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// Groq ka openai/gpt-oss-120b model is account par 12,000 tokens/minute (TPM) tak limited hai.
// Poora lamba podcast transcript ek hi request mein bhejne se yeh limit cross ho jati thi
// (25,031 tokens requested vs 12,000 allowed) aur crash ho jata tha.
//
// Fix: transcript ko chhote, token-safe chunks mein todo (real timestamps ke saath),
// har chunk ko alag Groq call mein analyze karo, results merge karke best clips chuno.
//
// NOTE: 28000 chars still triggered 413s (12900-14500 tokens requested) on
// Hindi/mixed-script transcripts — that char/token ratio assumes English,
// but Devanagari and transliterated text tokenizes far less efficiently.
// Cut the chunk size down and space chunks out further so two chunks can't
// land in the same rolling 60s TPM window even in the worst case.
const MAX_CHUNK_CHARS = 14000; // ~halved — safe margin even for non-English tokenization
const MAX_CLIPS_PER_CHUNK = 5;
const MAX_CLIPS_TOTAL = 12;
const DELAY_BETWEEN_CHUNKS_MS = 15000; // was 3000 — too short to guarantee separate TPM windows

// Target clip-count range per plan — Pro and Agency share the same "5-12"
// promise on the pricing page, so Agency is biased toward the top of that
// shared range to still feel meaningfully better than Pro.
const PLAN_CLIP_RANGE = {
  free:    { min: 3, max: 5 },  // shouldn't reach here (clips gated off free), safe fallback
  starter: { min: 3, max: 5 },
  pro:     { min: 5, max: 9 },
  agency:  { min: 8, max: 12 },
};

// Segments (har ek {start, end, text}) ko chunks mein group karta hai,
// har chunk mein real timestamps bhi likhta hai taaki AI ko exact second pata ho —
// isse clip timing accuracy bhi better hoti hai (pehle sirf plain text jata tha, bina time ke).
function buildChunks(segments) {
  const chunks = [];
  let current = [];
  let currentChars = 0;

  for (const seg of segments) {
    const line = `[${seg.start.toFixed(1)}s-${seg.end.toFixed(1)}s] ${(seg.text || "").trim()}\n`;
    if (currentChars + line.length > MAX_CHUNK_CHARS && current.length > 0) {
      chunks.push(current.join(""));
      current = [];
      currentChars = 0;
    }
    current.push(line);
    currentChars += line.length;
  }
  if (current.length > 0) chunks.push(current.join(""));
  return chunks;
}

async function analyzeChunk(chunkText, chunkIndex, totalChunks) {
  const prompt = `
You are an expert viral short-form video editor.

Below is a timestamped transcript segment (chunk ${chunkIndex + 1} of ${totalChunks} from a longer video).
Each line is formatted as [start_seconds-end_seconds] spoken text.

Find the best moments in THIS segment for short vertical clips.

Rules:
- Find up to ${MAX_CLIPS_PER_CHUNK} good clips in this segment (fewer is fine if nothing stands out — return an empty list if truly nothing works).
- Each clip should be around 20-40 seconds — use the REAL timestamps shown in the transcript for "start" and "end", don't invent your own numbering.
- Respond with ONLY valid JSON, no extra text, no markdown fences.

Return exactly this shape:
{
  "clips":[
    { "title":"", "start":0, "end":30, "viralScore":98, "reason":"" }
  ]
}

Transcript:
${chunkText}
`;

  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    messages: [
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.2,
    response_format: { type: "json_object" }
  });

  const raw = response.choices[0].message.content;
  const content = raw.replace(/```json|```/g, "").trim();

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    console.error(`Chunk ${chunkIndex + 1}/${totalChunks}: Groq did not return valid JSON:`, raw);
    return [];
  }

  if (!parsed || !Array.isArray(parsed.clips)) return [];

  return parsed.clips.filter(c =>
    c && typeof c.start === "number" && typeof c.end === "number" && c.end > c.start
  );
}

async function analyzeTranscript(transcript, segments, plan) {
  if (!transcript || !transcript.trim()) {
    throw new Error("Empty transcript — nothing to analyze");
  }

  const range = PLAN_CLIP_RANGE[plan] || PLAN_CLIP_RANGE.starter;

  // Fallback: agar caller ne segments nahi bheje (purana call style), poore text ko
  // ek hi "chunk" ki tarah treat karo — chhote videos ke liye yeh safe rehta hai.
  if (!Array.isArray(segments) || segments.length === 0) {
    const clips = await analyzeChunk(transcript, 0, 1);
    if (clips.length === 0) {
      throw new Error("No clips could be found in this video. Try a longer or more talkative video.");
    }
    clips.sort((a, b) => (b.viralScore || 0) - (a.viralScore || 0));
    return { clips: clips.slice(0, range.max) };
  }

  const chunks = buildChunks(segments);
  console.log(`Analyzing transcript in ${chunks.length} chunk(s) to stay under Groq's token limit...`);

  let allClips = [];
  for (let i = 0; i < chunks.length; i++) {
    try {
      const clips = await analyzeChunk(chunks[i], i, chunks.length);
      allClips.push(...clips);
    } catch (err) {
      // Ek chunk fail ho jaye (network glitch, rare bad JSON, etc.) to poora job crash
      // mat hone do — baaki chunks se jo clips mile unhi se kaam chalao.
      console.error(`Chunk ${i + 1}/${chunks.length} analysis failed:`, err.message);
    }

    if (i < chunks.length - 1) {
      await new Promise(r => setTimeout(r, DELAY_BETWEEN_CHUNKS_MS));
    }
  }

  if (allClips.length === 0) {
    throw new Error("No clips could be found in this video. Try a longer or more talkative video.");
  }

  // Drop any malformed entries instead of silently crashing later in ffmpeg
  allClips = allClips.filter(c =>
    c && typeof c.start === "number" && typeof c.end === "number" && c.end > c.start
  );

  if (allClips.length === 0) {
    throw new Error("AI returned clips with invalid timestamps.");
  }

  // Best (highest viralScore) clips upar rakho — total ko plan ke target max
  // tak cap karo (Starter/Pro/Agency alag-alag range, PLAN_CLIP_RANGE se).
  allClips.sort((a, b) => (b.viralScore || 0) - (a.viralScore || 0));
  allClips = allClips.slice(0, range.max);

  return { clips: allClips };
}

module.exports = { analyzeTranscript };
