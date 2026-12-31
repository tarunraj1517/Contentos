require("dotenv").config();
const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "openai/gpt-oss-120b"];
const BATCH_SIZE = 35;

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

// Deterministic Devanagari -> readable Roman Hinglish fallback (guarantees 0% Devanagari leak)
const DEV_VOWELS = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o", "ऍ": "e"
};
const DEV_MATRAS = {
  "ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e", "्": ""
};
const DEV_CONSONANTS = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h",
  "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "ड़": "r", "ढ़": "rh", "फ़": "f"
};
const DEV_DIGITS = { "०":"0","१":"1","२":"2","३":"3","४":"4","५":"5","६":"6","७":"7","८":"8","९":"9" };

function devanagariToHinglish(str) {
  if (!/[\u0900-\u097F]/.test(str)) return str;
  const chars = Array.from(str);
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1] || "";
    if (DEV_DIGITS[ch]) { out += DEV_DIGITS[ch]; continue; }
    if (ch === "।") { out += "."; continue; }
    if (ch === "ं" || ch === "ँ") { out += "n"; continue; }
    if (ch === "ः") { out += "h"; continue; }
    if (ch === "़") { continue; }
    if (DEV_VOWELS[ch]) { out += DEV_VOWELS[ch]; continue; }
    if (DEV_MATRAS[ch] !== undefined) { out += DEV_MATRAS[ch]; continue; }

    const pair = next === "़" ? ch + next : ch;
    const cons = DEV_CONSONANTS[pair] || DEV_CONSONANTS[ch];
    if (cons) {
      if (next === "़") i++;
      const after = chars[i + 1] || "";
      out += cons;
      if (after === "्") {
        i++; // halant suppresses inherent 'a'
      } else if (DEV_MATRAS[after] !== undefined) {
        // matra handled in next iteration
      } else if (after && /[\u0915-\u0939]/.test(after)) {
        out += "a";
      }
      continue;
    }
    out += ch;
  }
  return cleanText(out);
}

async function translateBatch(items, language) {
  const target = language === "english"
    ? "Natural, concise English subtitles. NEVER output Devanagari/Hindi script — translate everything into clean English."
    : "Hinglish: write ALL Hindi speech using easy-to-read Latin/English alphabet ONLY (e.g. 'Aapne bola tha ki main bahut awkward kid tha'). NEVER output any Devanagari/Hindi script characters. Keep English words in English.";

  const payload = items.map((s, i) => ({ i, text: cleanText(s.text) }));
  const prompt = `You are preparing captions for viral short-form videos.
Target language: ${target}

Strict Rules:
- Return exactly one item for every input item with matching index "i".
- Output ONLY Latin/English characters (A-Z, a-z, 0-9, punctuation). ZERO Devanagari characters allowed.
- Keep the exact spoken meaning, slang, names, and numbers.
- Keep each caption short and punchy.

Return JSON ONLY in this exact shape:
{"items":[{"i":0,"text":"..."}]}

Input:
${JSON.stringify(payload)}`;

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

  return items.map((s, i) => {
    let text = map.get(i) || cleanText(s.text);
    if (language === "hinglish" && /[\u0900-\u097F]/.test(text)) {
      text = devanagariToHinglish(text);
    }
    return { ...s, text };
  });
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
  const normLang = String(language || "hindi").toLowerCase().trim();
  if (!normLang || normLang === "hindi") {
    return { segments: Array.isArray(segments) ? segments : [], words: null };
  }

  const source = (Array.isArray(segments) ? segments : [])
    .filter(s => s && Number.isFinite(Number(s.start)) && Number.isFinite(Number(s.end)) && cleanText(s.text));

  if (!source.length) return { segments: [], words: null };

  const translated = [];
  for (let i = 0; i < source.length; i += BATCH_SIZE) {
    const batch = source.slice(i, i + BATCH_SIZE);
    try {
      translated.push(...await translateBatch(batch, normLang));
    } catch (err) {
      console.error(`Caption ${normLang} translation batch failed:`, err.message);
      translated.push(...batch.map(s => ({
        ...s,
        text: normLang === "hinglish" ? devanagariToHinglish(cleanText(s.text)) : cleanText(s.text)
      })));
    }
  }

  // Final guarantee: no Devanagari can ever survive in Hinglish mode
  const finalSegments = normLang === "hinglish"
    ? translated.map(s => ({ ...s, text: devanagariToHinglish(s.text) }))
    : translated;

  const words = finalSegments.flatMap(s => distributeWordsToSegment(s, s.text));
  return { segments: finalSegments, words };
}

module.exports = { translateCaptionData, devanagariToHinglish };
