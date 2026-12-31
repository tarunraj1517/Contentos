require("dotenv").config();
const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "openai/gpt-oss-120b"];
const BATCH_SIZE = 35;

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

async function translateBatch(items, language) {
  const target = language === "english"
    ? "English translation. Keep it natural, short, and subtitle-friendly."
    : "Hinglish: write Hindi speech using easy-to-read Latin/English letters. Do NOT translate the meaning into formal English. Keep common English words as English words."
;

  const payload = items.map((s, i) => ({ i, text: cleanText(s.text) }));
  const prompt = `You are preparing captions for short-form videos.\nTarget language: ${target}\n\nRules:\n- Return exactly one translated item for every input item, preserving the input index.\n- Do not add explanations.\n- Keep the same meaning and tone.\n- Keep names, numbers, slang and brand names natural.\n- Keep each caption concise; do not invent information.\n- If an input is already in the target language, lightly clean it instead of changing its meaning.\n\nReturn JSON only in this exact shape:\n{"items":[{"i":0,"text":"..."}]}\n\nInput:\n${JSON.stringify(payload)}`;

  let response;
  let lastErr;
  for (const model of MODELS) {
    try {
      response = await groq.chat.completions.create({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        response_format: { type: "json_object" }
      });
      break;
    } catch (err) {
      lastErr = err;
      console.warn(`[captionTranslation] ${model} failed (${err.message}), trying fallback...`);
    }
  }
  if (!response) throw lastErr || new Error("All translation models failed");

  const raw = response.choices?.[0]?.message?.content || "{}";
  const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
  const map = new Map((Array.isArray(parsed.items) ? parsed.items : []).map(x => [Number(x.i), cleanText(x.text)]));

  return items.map((s, i) => ({ ...s, text: map.get(i) || cleanText(s.text) }));
}

function distributeWordsToSegment(segment, text) {
  const words = cleanText(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const start = Number(segment.start) || 0;
  const end = Math.max(start + 0.08, Number(segment.end) || start + 0.08);
  const step = (end - start) / words.length;
  return words.map((word, i) => ({
    word,
    start: start + i * step,
    end: i === words.length - 1 ? end : start + (i + 1) * step
  }));
}

async function translateCaptionData(segments, language) {
  if (!language || language === "hindi") {
    return { segments: Array.isArray(segments) ? segments : [], words: null };
  }

  const source = (Array.isArray(segments) ? segments : [])
    .filter(s => s && Number.isFinite(Number(s.start)) && Number.isFinite(Number(s.end)) && cleanText(s.text));

  if (!source.length) return { segments: [], words: null };

  const translated = [];
  for (let i = 0; i < source.length; i += BATCH_SIZE) {
    const batch = source.slice(i, i + BATCH_SIZE);
    try {
      translated.push(...await translateBatch(batch, language));
    } catch (err) {
      console.error(`Caption ${language} translation batch failed:`, err.message);
      // Safe fallback: keep original segment text rather than losing captions.
      translated.push(...batch.map(s => ({ ...s, text: cleanText(s.text) })));
    }
  }

  // Keep the original timing, but create fresh word timings for the translated
  // words so Word Pop/Karaoke still have usable timing after translation.
  const words = translated.flatMap(s => distributeWordsToSegment(s, s.text));
  return { segments: translated, words };
}

module.exports = { translateCaptionData };
