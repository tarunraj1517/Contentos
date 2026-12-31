const fs = require("fs");

// PlayResY is fixed at 960 to match the dashboard's "margin from bottom"
// slider (0-960) 1:1 — libass auto-scales this reference resolution to
// whatever the real output video size is, so we never need to know the
// actual render dimensions when generating the .ass file.
const PLAY_RES_X = 540;
const PLAY_RES_Y = 960;

// hex "RRGGBB" -> ASS "&HAABBGGRR&" (ASS alpha: 00 = opaque, FF = fully transparent)
function hexToAss(hex, alpha = "00") {
  const r = hex.slice(0, 2), g = hex.slice(2, 4), b = hex.slice(4, 6);
  return `&H${alpha}${b}${g}${r}&`;
}

// All styles use "Noto Sans Devanagari" — confirmed installed on EC2 and
// covers both Devanagari (Hindi) and basic Latin glyphs, so styles differ
// by color/weight/outline/box, not font family. Plain "Noto Sans" (no
// script suffix) only covers Latin and was producing tofu boxes for Hindi
// captions — this is the fix for that.
const STYLE_DEFS = {
  // Professional short-form / podcast styles. These are intentionally
  // different at the WORD level, not just different base colours.
  // ContentOS V2 10 built-in viral caption presets (matches frontend style IDs 1:1)
  "podcast_gold_glow": { size: 54, bold: true, uppercase: true, twoTier: true, marginVOverride: 185, primary: hexToAss("FFD23F"), secondary: hexToAss("FF8C00"), outline: hexToAss("FF7A00"), back: hexToAss("000000"), outlineWidth: 3, borderStyle: 1, shadow: 2, kind: "podcast_gold", accentHex: "FFD23F" },
  "hormozi":         { size: 52, bold: true,  uppercase: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("FACC15"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 4, borderStyle: 1, shadow: 3, kind: "highlight", accentHex: "FACC15" },
  "viral_yellow":    { size: 50, bold: true,  uppercase: true,  primary: hexToAss("FEF08A"), secondary: hexToAss("FFFFFF"), outline: hexToAss("000000"), back: hexToAss("000000", "40"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "FFFFFF" },
  "clean_minimal":   { size: 42, bold: false, uppercase: false, primary: hexToAss("F3F4F6"), secondary: hexToAss("93C5FD"), outline: hexToAss("111318"), back: hexToAss("111318", "48"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "93C5FD" },
  "neon_cyan":       { size: 50, bold: true,  uppercase: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("22D3EE"), outline: hexToAss("002B36"), back: hexToAss("000000", "52"), outlineWidth: 3, borderStyle: 1, shadow: 5, kind: "neon", accentHex: "22D3EE" },
  "box_highlight":   { size: 46, bold: true,  uppercase: false, primary: hexToAss("FFFFFF"), secondary: hexToAss("FDE047"), outline: hexToAss("1D4ED8"), back: hexToAss("1D4ED8", "08"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "FDE047" },
  "karaoke_pop":     { size: 48, bold: true,  uppercase: true,  primary: hexToAss("E5E7EB"), secondary: hexToAss("4ADE80"), outline: hexToAss("000000"), back: hexToAss("000000", "33"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "4ADE80" },
  "editorial_serif": { size: 44, bold: false, uppercase: false, primary: hexToAss("FAF8F5"), secondary: hexToAss("F59E0B"), outline: hexToAss("000000"), back: hexToAss("000000", "52"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "F59E0B" },
  "high_contrast":   { size: 48, bold: true,  uppercase: true,  primary: hexToAss("111318"), secondary: hexToAss("1D4ED8"), outline: hexToAss("FFFFFF"), back: hexToAss("FFFFFF", "00"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "1D4ED8" },
  "creator_coral":   { size: 48, bold: true,  uppercase: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("FB7185"), outline: hexToAss("000000"), back: hexToAss("000000", "45"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "accent", accentHex: "FB7185" },
  "subtle_shadow":   { size: 44, bold: true,  uppercase: false, primary: hexToAss("F9FAFB"), secondary: hexToAss("60A5FA"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 3, kind: "accent", accentHex: "60A5FA" },
  "Podcast Pro":     { size: 48, bold: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("22D3EE"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 2, kind: "podcast" },
  "Kinetic Mix":     { size: 46, bold: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("22D3EE"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 2, kind: "kinetic" },
  "Bold Highlight":  { size: 50, bold: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("FFD400"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 3, borderStyle: 1, shadow: 2, kind: "highlight" },
  "Editorial Clean": { size: 42, bold: false, primary: hexToAss("FFFFFF"), secondary: hexToAss("22D3EE"), outline: hexToAss("111111"), back: hexToAss("000000"), outlineWidth: 1, borderStyle: 1, shadow: 1, kind: "editorial" },
  "Neon Punch":      { size: 50, bold: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("00F5FF"), outline: hexToAss("001F24"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 5, kind: "neon" },
  "Mono Focus":      { size: 44, bold: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("00D9FF"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 1, kind: "mono" },
  "Classic Bold":    { size: 50, bold: true,  primary: hexToAss("FFFFFF"), secondary: hexToAss("DDDDDD"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 4, borderStyle: 1, shadow: 2, kind: "classic" },
  "Minimal Pro":     { size: 40, bold: false, primary: hexToAss("FFFFFF"), secondary: hexToAss("CCCCCC"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 1, borderStyle: 1, shadow: 0, kind: "minimal" },
  // Backward-compatible names from the previous picker.
  "Bold Pop":        { size: 50, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("FF4D5A"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 3, borderStyle: 1, shadow: 2, kind: "highlight" },
  "Gradient":        { size: 48, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("EC4899"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 2, kind: "kinetic" },
  "Karaoke":         { size: 46, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("22D3EE"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 1, kind: "podcast" },
  "Outline":         { size: 48, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("FFFFFF"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 4, borderStyle: 1, shadow: 0, kind: "classic" },
  "Boxed":           { size: 44, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("DDDDDD"), outline: hexToAss("000000"), back: hexToAss("000000", "26"), outlineWidth: 0, borderStyle: 3, shadow: 0, kind: "classic" },
  "Highlight":       { size: 44, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("FFD400"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 0, kind: "highlight" },
  "Minimal":         { size: 38, bold: false, primary: hexToAss("FFFFFF"), secondary: hexToAss("CCCCCC"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 1, borderStyle: 1, shadow: 0, kind: "minimal" },
  "Cyan Glow":       { size: 48, bold: true, primary: hexToAss("22D3EE"), secondary: hexToAss("FFFFFF"), outline: hexToAss("0B4A57"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 4, kind: "neon" },
  "Gold Shine":      { size: 50, bold: true, primary: hexToAss("FFD700"), secondary: hexToAss("FFF3B0"), outline: hexToAss("4A3B00"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 2, kind: "highlight" },
  "Word Pop Mono":   { size: 42, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("CCCCCC"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 2, borderStyle: 1, shadow: 1, kind: "mono" },
  "White Clean":     { size: 40, bold: false, primary: hexToAss("FFFFFF"), secondary: hexToAss("EEEEEE"), outline: hexToAss("222222"), back: hexToAss("000000"), outlineWidth: 1, borderStyle: 1, shadow: 0, kind: "minimal" },
  // Rainbow-word style: every word gets its own colour, the emphasised word
  // gets a solid lime "box" background — matches the trending podcast-reel
  // look (SO / CONSTANTLY / aware of / MY HABITS boxed in green).
  "Rainbow Pop":     { size: 50, bold: true, primary: hexToAss("FFFFFF"), secondary: hexToAss("22D3EE"), outline: hexToAss("000000"), back: hexToAss("000000"), outlineWidth: 3, borderStyle: 1, shadow: 3, kind: "rainbow" },
};

function resolvePosition(position) {
  const type = typeof position === "string" ? position : (position?.type || "bottom");
  if (type === "top")    return { alignment: 8, marginV: 60 };
  if (type === "center") return { alignment: 5, marginV: 0 };
  if (type === "custom") {
    const m = Math.max(0, Math.min(PLAY_RES_Y, Number(position.marginFromBottom) || 60));
    return { alignment: 2, marginV: Math.round(m) };
  }
  return { alignment: 2, marginV: 60 }; // bottom default
}

function toAssTime(sec) {
  if (!(sec > 0)) sec = 0;
  const h  = Math.floor(sec / 3600);
  const m  = Math.floor((sec % 3600) / 60);
  const s  = Math.floor(sec % 60);
  const cs = Math.round((sec - Math.floor(sec)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

// Strip characters that ASS would otherwise interpret as override-tag syntax.
function escapeAss(text) {
  return String(text || "").replace(/\\/g, "").replace(/\{/g, "").replace(/\}/g, "").trim();
}

function buildHeader(style, alignment, marginV, playResX = PLAY_RES_X) {
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${playResX}
PlayResY: ${PLAY_RES_Y}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Noto Sans Devanagari,${style.size},${style.primary},${style.secondary},${style.outline},${style.back},${style.bold ? -1 : 0},0,0,0,100,100,0,0,${style.borderStyle},${style.outlineWidth},${style.shadow},${alignment},20,20,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
}

function groupWords(words, maxPerLine) {
  const lines = [];
  for (let i = 0; i < words.length; i += maxPerLine) {
    lines.push(words.slice(i, i + maxPerLine));
  }
  return lines;
}

/**
 * Generates a .ass subtitle file for one clip.
 * words/segments are in ABSOLUTE (full-video) time — this function clips
 * and re-bases them to the clip's own [0, clipEnd-clipStart] timeline.
 */
function assColor(hex) {
  return hexToAss(hex);
}

function wordTag(style, word, index, line) {
  const keyIndex = line.reduce((best, w, i) => {
    const a = String(w.word || '').replace(/[^\p{L}\p{N}]/gu, '').length;
    const b = String(line[best]?.word || '').replace(/[^\p{L}\p{N}]/gu, '').length;
    return a > b ? i : best;
  }, 0);

  const white = assColor('FFFFFF');
  const cyan = assColor('22D3EE');
  const yellow = assColor('FFD400');
  const orange = assColor('FF8A00');
  const pink = assColor('FF4D9D');
  const lime = assColor('39FF14');
  const darkGreen = assColor('0B3D0B');

  switch (style.kind) {
    case 'rainbow': {
      // Cycle a distinct colour per word (cyan/orange/pink/white), and
      // pop the most "important" word in the line with a lime highlight
      // + heavier outline (ASS has no native per-word background box,
      // so a bold lime fill + thick dark-green outline is the closest
      // visual stand-in for the boxed-word look).
      const palette = [cyan, orange, pink, white];
      if (index === keyIndex) {
        return `{\\fs${Math.round(style.size * 1.15)}\\c${lime}\\b1\\bord4\\3c${darkGreen}}${word}`;
      }
      return `{\\c${palette[index % palette.length]}\\b1}${word}`;
    }
    case 'podcast':
      if (index === 0) return `{\\fs${Math.round(style.size * 1.18)}\\c${cyan}\\b1}${word}`;
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.08)}\\c${yellow}\\b1}${word}`;
      return `{\\c${white}\\b1}${word}`;
    case 'kinetic':
      if (index % 4 === 0) return `{\\c${cyan}\\b1}${word}`;
      if (index % 4 === 2) return `{\\c${yellow}\\b1}${word}`;
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.12)}\\c${orange}\\b1}${word}`;
      return `{\\c${white}\\b1}${word}`;
    case 'highlight':
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.15)}\\c${yellow}\\b1\\bord3\\3c${assColor('3A2A00')}}${word}`;
      return `{\\c${white}\\b1}${word}`;
    case 'editorial':
      if (index === keyIndex) return `{\\c${cyan}\\i1\\fs${Math.round(style.size * 1.08)}}${word}`;
      return `{\\c${white}}${word}`;
    case 'neon':
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.16)}\\c${cyan}\\bord4\\shad4\\3c${assColor('00383D')}}${word}`;
      return `{\\c${white}\\b1}${word}`;
    case 'mono':
      if (index === 0) return `{\\c${cyan}\\b1}${word}`;
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.08)}\\c${white}\\b1\\u1}${word}`;
      return `{\\c${white}\\b1}${word}`;
    case 'classic':
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.08)}\\c${pink}\\b1}${word}`;
      return `{\\c${white}\\b1}${word}`;
    case 'accent': {
      const accent = assColor(style.accentHex || 'FACC15');
      const baseText = style.primary || white;
      if (index === keyIndex) return `{\\fs${Math.round(style.size * 1.12)}\\c${accent}\\b1}${word}`;
      return `{\\c${baseText}${style.bold ? '\\b1' : ''}}${word}`;
    }
    case 'minimal':
    default:
      return `{\\c${white}}${word}`;
  }
}

function animateText(text, animation, startY, centerX = PLAY_RES_X / 2) {
  if (animation === 'bounce') {
    return `{\\t(0,100,\\fscx112\\fscy112)\\t(100,220,\\fscx100\\fscy100)}${text}`;
  }
  if (animation === 'shake') {
    return `{\\t(0,70,\\frz2)\\t(70,140,\\frz-2)\\t(140,210,\\frz0)}${text}`;
  }
  if (animation === 'scalein') {
    return `{\\fscx86\\fscy86\\t(0,180,\\fscx108\\fscy108)\\t(180,320,\\fscx100\\fscy100)}${text}`;
  }
  if (animation === 'glowpulse') {
    return `{\\bord2\\t(0,220,\\bord5)\\t(220,440,\\bord2)}${text}`;
  }
  if (animation === 'slideup') {
    return `{\\move(${centerX},${startY + 35},${centerX},${startY},0,180)}${text}`;
  }
  return text;
}

function generateASS({ words, segments, clipStart, clipEnd, settings, outputPath, playResX = PLAY_RES_X }) {
  if (!settings || settings.captionsEnabled !== true || settings.enabled === false) return null;

  const baseStyle = STYLE_DEFS[settings?.style] || STYLE_DEFS['hormozi'] || STYLE_DEFS['Podcast Pro'];
  const sizeKey = String(settings?.size || settings?.captionSize || 'md').toLowerCase();
  const sizeScale = sizeKey === 'sm' ? 0.82 : sizeKey === 'lg' ? 1.22 : 1.0;
  const style = { ...baseStyle, size: Math.round(baseStyle.size * sizeScale) };
  const mode = settings?.captionMode || 'standard';
  const animation = String(settings?.animation || 'static').toLowerCase().replace(/\s+/g, '');
  const maxWords = Math.max(1, Math.min(7, Number(settings?.maxWordsPerLine) || 4));
  const posResolved = resolvePosition(settings?.position);
  const alignment = posResolved.alignment;
  const marginV = (alignment === 2 && style.marginVOverride) ? style.marginVOverride : posResolved.marginV;

  let clipWords = (Array.isArray(words) ? words : [])
    .filter(w => Number(w.end) > clipStart && Number(w.start) < clipEnd)
    .map(w => ({
      word: escapeAss(w.word),
      start: Math.max(0, Number(w.start) - clipStart),
      end: Math.min(clipEnd - clipStart, Number(w.end) - clipStart),
    }))
    .filter(w => w.word && w.end > w.start)
    .sort((a, b) => a.start - b.start);

  const header = buildHeader(style, alignment, marginV, playResX);

  if (clipWords.length === 0) {
    const segFallback = (Array.isArray(segments) ? segments : [])
      .filter(s => Number(s.end) > clipStart && Number(s.start) < clipEnd)
      .map(s => ({
        text: escapeAss(s.text),
        start: Math.max(0, Number(s.start) - clipStart),
        end: Math.min(clipEnd - clipStart, Number(s.end) - clipStart),
      }))
      .filter(s => s.text && s.end > s.start);

    let events = '';
    for (const s of segFallback) {
      const text = animateText(`{\\c${assColor('FFFFFF')}}${s.text}`, animation, 480, playResX / 2);
      events += `Dialogue: 0,${toAssTime(s.start)},${toAssTime(s.end)},Default,,0,0,0,,${text}\n`;
    }
    fs.writeFileSync(outputPath, header + events);
    return outputPath;
  }

  let events = '';

  // "Word Pop" now respects Max Words Per Line — it groups words into
  // chunks of that size and pops each chunk in together (still highlights
  // the key word within the chunk via wordTag), instead of always showing
  // a single word. Typewriter is a different, deliberately single-word
  // reveal effect and is unaffected by Max Words.
  if (mode === 'wordpop' || animation === 'wordpop') {
    const lines = groupWords(clipWords, maxWords);
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const nextLine = lines[li + 1];
      const lineStart = line[0].start;
      let lineEnd = line[line.length - 1].end;
      if (nextLine && nextLine[0].start <= lineEnd) {
        lineEnd = Math.max(lineStart + 0.08, nextLine[0].start - 0.02);
      }
      const text = line.map((w, i) => wordTag(style, w.word.toUpperCase(), i, line)).join(' ');
      // Quick scale-in "pop" on the whole chunk as it appears.
      const popped = `{\\fscx82\\fscy82\\t(0,90,\\fscx108\\fscy108)\\t(90,180,\\fscx100\\fscy100)}${text}`;
      events += `Dialogue: 0,${toAssTime(lineStart)},${toAssTime(lineEnd)},Default,,0,0,0,,${popped}\n`;
    }
  } else if (animation === 'typewriter') {
    for (let i = 0; i < clipWords.length; i++) {
      const w = clipWords[i];
      const dur = Math.max(w.end - w.start, 0.12);
      const fakeLine = [w];
      const text = `{\\alpha&H00&\\t(0,90,\\alpha&H00&)}` + wordTag(style, w.word.toUpperCase(), 0, fakeLine);
      events += `Dialogue: 0,${toAssTime(w.start)},${toAssTime(Math.min(clipEnd - clipStart, w.start + dur))},Default,,0,0,0,,${text}\n`;
    }
  } else {
    const lines = groupWords(clipWords, maxWords);
    for (const line of lines) {
      const lineStart = line[0].start;
      const lineEnd = line[line.length - 1].end;
      let text;

      if (style.twoTier && line.length >= 2) {
        const splitAt = Math.max(1, Math.floor(line.length / 2));
        const topWords = line.slice(0, splitAt).map(w => w.word.toUpperCase()).join(' ');
        const botWords = line.slice(splitAt).map(w => w.word.toUpperCase()).join(' ');
        const topSize = Math.max(24, Math.round(style.size * 0.62));
        const botSize = Math.round(style.size * 1.18);
        const topLine = `{\\fs${topSize}\\i1\\b1\\c${assColor('FBBF24')}\\bord2\\blur3\\3c${assColor('92400E')}}${topWords}`;
        const botLine = `{\\fs${botSize}\\i0\\b1\\c${assColor('FFD54F')}\\bord4\\blur8\\3c${assColor('FF6F00')}}${botWords}`;
        text = `{\\fscx92\\fscy92\\t(0,110,\\fscx103\\fscy103)\\t(110,190,\\fscx100\\fscy100)}${topLine}\\N${botLine}`;
      } else if (style.twoTier && line.length === 1) {
        const botSize = Math.round(style.size * 1.28);
        text = `{\\fscx90\\fscy90\\t(0,110,\\fscx105\\fscy105)\\t(110,190,\\fscx100\\fscy100)\\fs${botSize}\\b1\\c${assColor('FFD54F')}\\bord4\\blur8\\3c${assColor('FF6F00')}}${line[0].word.toUpperCase()}`;
      } else if (mode === 'karaoke') {
        text = line.map((w, i) => {
          const centiseconds = Math.max(1, Math.round((w.end - w.start) * 100));
          const styled = wordTag(style, style.uppercase ? w.word.toUpperCase() : w.word, i, line);
          return `{\\k${centiseconds}}${styled}`;
        }).join(' ');
      } else {
        text = line.map((w, i) => wordTag(style, style.uppercase ? w.word.toUpperCase() : w.word, i, line)).join(' ');
      }

      const animated = animateText(text, animation, 480, playResX / 2);
      events += `Dialogue: 0,${toAssTime(lineStart)},${toAssTime(lineEnd)},Default,,0,0,0,,${animated}\n`;
    }
  }

  fs.writeFileSync(outputPath, header + events);
  return outputPath;
}
module.exports = { generateASS };
