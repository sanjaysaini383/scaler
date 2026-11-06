export type LanguageCode = "hi" | "en" | "kn" | "ta" | "bn" | "te" | "mr" | "gu";

export interface Language {
  code: LanguageCode;
  name: string;
  native: string;
  /** BCP-47 tag used by the Web Speech API for recognition and synthesis. */
  speech: string;
  /** Short greeting used in UI samples. */
  sample: string;
}

export const LANGUAGES: Language[] = [
  { code: "hi", name: "Hindi", native: "हिन्दी", speech: "hi-IN", sample: "बोलिए, अर्ज़ी तैयार।" },
  { code: "en", name: "English", native: "English", speech: "en-IN", sample: "Speak, and it is filled." },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", speech: "kn-IN", sample: "ಮಾತನಾಡಿ, ಅರ್ಜಿ ಸಿದ್ಧ." },
  { code: "ta", name: "Tamil", native: "தமிழ்", speech: "ta-IN", sample: "பேசுங்கள், விண்ணப்பம் தயார்." },
  { code: "bn", name: "Bengali", native: "বাংলা", speech: "bn-IN", sample: "বলুন, আবেদন প্রস্তুত।" },
  { code: "te", name: "Telugu", native: "తెలుగు", speech: "te-IN", sample: "మాట్లాడండి, దరఖాస్తు సిద్ధం." },
  { code: "mr", name: "Marathi", native: "मराठी", speech: "mr-IN", sample: "बोला, अर्ज तयार." },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", speech: "gu-IN", sample: "બોલો, અરજી તૈયાર." },
];

export const DEFAULT_LANGUAGE: LanguageCode = "hi";

export function getLanguage(code: LanguageCode): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
