import type { Command } from "./types";

/**
 * Voice commands the user can say instead of an answer. Matched only when
 * the whole utterance is short, so "nahi" as an answer is never mistaken
 * for a command.
 */
const COMMANDS: Record<Command, string[]> = {
  back: ["back", "go back", "previous", "peeche", "piche", "pichhe", "wapas", "vapas", "pichla", "पीछे", "वापस", "पिछला", "पिछला सवाल"],
  skip: [
    "skip", "skip it", "next", "chhodo", "chodo", "chhod do", "chod do", "aage", "aage badho", "agla", "pata nahi", "nahi pata", "malum nahi", "nahi malum",
    "छोड़ो", "छोड़ दो", "आगे", "आगे बढ़ो", "अगला", "पता नहीं", "नहीं पता", "मालूम नहीं", "नहीं मालूम",
  ],
  repeat: ["repeat", "say again", "again", "pardon", "dobara", "dubara", "phir se", "fir se", "dobara bolo", "phir se bolo", "sunai nahi diya", "दोबारा", "फिर से", "दोबारा बोलो", "फिर से बोलो", "सुनाई नहीं दिया"],
  help: ["help", "what does this mean", "what is this", "explain", "matlab", "iska matlab", "ye kya hai", "yeh kya hai", "yah kya hai", "samjhao", "samjhaiye", "मतलब", "इसका मतलब", "ये क्या है", "यह क्या है", "समझाओ", "समझाइए", "मदद"],
  done: ["done", "finish", "finished", "i am done", "ho gaya", "bas", "bas itna hi", "khatam", "हो गया", "बस", "बस इतना ही", "खत्म", "ख़त्म"],
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[।॥.,!?;:'"’]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const LOOKUP = new Map<string, Command>();
for (const [cmd, phrases] of Object.entries(COMMANDS) as [Command, string[]][]) {
  for (const p of phrases) LOOKUP.set(normalize(p), cmd);
}

/** Detect a command in a short utterance, or null when it looks like an answer. */
export function detectCommand(transcript: string): Command | null {
  const t = normalize(transcript);
  if (!t) return null;
  const direct = LOOKUP.get(t);
  if (direct) return direct;
  const words = t.split(" ");
  if (words.length > 4) return null;
  // Allow a filler before or after: "arzi, dobara bolo", "skip please".
  for (const [phrase, cmd] of LOOKUP) {
    if (phrase.includes(" ") || phrase.length >= 4) {
      if (t.includes(phrase)) return cmd;
    }
  }
  return null;
}
