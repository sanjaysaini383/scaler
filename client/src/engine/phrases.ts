import type { LanguageCode } from "@/lib/languages";

type Phrase = { en: string; hi: string };

/**
 * Short things Arzi says between questions. Hindi and English are hand
 * written; other languages fall back to English until localised.
 */
const PHRASES = {
  intro: {
    en: "Hello! Arzi will ask you {n} questions. Just answer out loud. Say back, skip, or repeat whenever you like.",
    hi: "नमस्ते! अर्ज़ी आपसे {n} सवाल पूछेगी। आप बस बोलकर जवाब दीजिए। जब चाहें पीछे, छोड़ो या दोबारा कह सकते हैं।",
  },
  ok: { en: "Got it.", hi: "ठीक है।" },
  okValue: { en: "Got it: {v}.", hi: "ठीक है: {v}।" },
  skipped: { en: "Okay, we will come back to that one.", hi: "ठीक है, इसे बाद में देख लेंगे।" },
  back: { en: "Okay, the previous question.", hi: "ठीक है, पिछला सवाल।" },
  first: { en: "This is the first question.", hi: "यह पहला ही सवाल है।" },
  noHint: { en: "There is nothing more to it. Just tell me what you know.", hi: "इसमें और कुछ नहीं है। बस जो पता है वो बोल दीजिए।" },
  didntHear: { en: "I did not hear that. Please say it again.", hi: "मुझे सुनाई नहीं दिया। कृपया दोबारा बोलिए।" },
  tapToAnswer: { en: "Tap the microphone when you are ready.", hi: "तैयार हों तो माइक दबाइए।" },
  finished: { en: "That is all the questions. Now let us check everything together.", hi: "बस, सारे सवाल हो गए। अब सब कुछ एक बार देख लेते हैं।" },
  resumed: { en: "Let us continue.", hi: "चलिए, आगे बढ़ते हैं।" },
  captured: { en: "Got your {list}.", hi: "आपका {list} मिल गया।" },
  capturedNext: { en: "Got your {list}. Next question.", hi: "आपका {list} मिल गया। अगला सवाल।" },
  checkOk: { en: "Okay, moving on.", hi: "ठीक है, आगे बढ़ते हैं।" },
  checkRetry: { en: "No problem, let us take that again.", hi: "कोई बात नहीं, इसे फिर से बताइए।" },
} satisfies Record<string, Phrase>;

export type PhraseKey = keyof typeof PHRASES;

export function phrase(key: PhraseKey, lang: LanguageCode, vars: Record<string, string | number> = {}): string {
  const p = PHRASES[key];
  let text = lang === "hi" ? p.hi : p.en;
  for (const [k, v] of Object.entries(vars)) text = text.replace("{" + k + "}", String(v));
  return text;
}

/** Language Arzi actually speaks phrases in (falls back to English). */
export function phraseLanguage(lang: LanguageCode): LanguageCode {
  return lang === "hi" ? "hi" : "en";
}
