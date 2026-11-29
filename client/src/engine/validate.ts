import type { FieldOption, FormField, Localized } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { parseSpokenDate } from "./dates";
import { formatIndian, normalizeDigits, spokenDigits, wordsToNumber } from "./numerals";
import { hasDevanagari, hasNonLatin, transliterateDevanagari } from "./transliterate";
import type { ValidationResult } from "./types";

/** Messages Arzi speaks when an answer needs another try. */
const MSG = {
  digits: (heard: number, want: number): Localized => ({
    en: "I heard " + heard + " digits, but this needs " + want + ". Please say it again, slowly, one digit at a time.",
    hi: "मुझे " + heard + " अंक सुनाई दिए, लेकिन यहाँ " + want + " अंक चाहिए। कृपया धीरे-धीरे, एक-एक अंक करके दोबारा बोलिए।",
  }),
  mobileStart: (): Localized => ({
    en: "An Indian mobile number starts with 6, 7, 8 or 9. Please say it again.",
    hi: "भारतीय मोबाइल नंबर 6, 7, 8 या 9 से शुरू होता है। कृपया दोबारा बोलिए।",
  }),
  date: (): Localized => ({
    en: "I could not make out the date. Please say the day, the month and the year, for example fifteenth August nineteen eighty-five.",
    hi: "तारीख़ समझ नहीं आई। कृपया दिन, महीना और साल बोलिए, जैसे पंद्रह अगस्त उन्नीस सौ पचासी।",
  }),
  number: (): Localized => ({
    en: "I did not catch a number. Please say it again.",
    hi: "संख्या समझ नहीं आई। कृपया दोबारा बोलिए।",
  }),
  choice: (options: string): Localized => ({
    en: "Please choose one of: " + options + ".",
    hi: "कृपया इनमें से एक चुनिए: " + options + "।",
  }),
  tooShort: (): Localized => ({
    en: "That was very short. Could you say the full answer?",
    hi: "यह बहुत छोटा था। पूरा जवाब बोल सकते हैं?",
  }),
  email: (): Localized => ({
    en: "That does not look like an email address. Say it like: name at gmail dot com.",
    hi: "यह ईमेल पता नहीं लगता। ऐसे बोलिए: नाम ऐट जीमेल डॉट कॉम।",
  }),
};

const NEGATIVES = ["no", "nahi", "nahin", "nai", "nope", "nahi hai", "नहीं", "नही", "नहीं है", "ना"];

function normalizeText(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFC")
    .replace(/[।॥.,!?;:'"’()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isNegative(t: string): boolean {
  const n = normalizeText(t);
  return NEGATIVES.includes(n) || n.split(" ").length <= 3 && NEGATIVES.some((x) => n === x || n.endsWith(" " + x));
}

/** Pick the option whose alias best matches the utterance. */
export function matchOption(options: FieldOption[], transcript: string, lang: LanguageCode): FieldOption | "ambiguous" | null {
  const t = normalizeText(transcript);
  if (!t) return null;
  const padded = " " + t + " ";
  let best: { option: FieldOption; score: number } | null = null;
  let ties = 0;
  for (const o of options) {
    const candidates = [o.value, o.label.en, o.label[lang] ?? "", ...(o.aliases ?? [])].map(normalizeText).filter(Boolean);
    let score = 0;
    for (const c of candidates) {
      if (t === c) score = Math.max(score, 1000 + c.length);
      else if (padded.includes(" " + c + " ")) score = Math.max(score, 100 + c.length);
      else if (c.length >= 4 && t.includes(c)) score = Math.max(score, 10 + c.length);
    }
    if (score === 0) continue;
    if (!best || score > best.score) {
      best = { option: o, score };
      ties = 0;
    } else if (score === best.score) {
      ties++;
    }
  }
  if (!best) return null;
  return ties > 0 ? "ambiguous" : best.option;
}

function latinize(text: string, uppercase?: boolean): { value: string; native?: string } {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (hasDevanagari(trimmed)) {
    const value = transliterateDevanagari(trimmed);
    return { value: uppercase ? value.toUpperCase() : value, native: trimmed };
  }
  if (hasNonLatin(trimmed)) {
    // Other Indic scripts: keep the native text; the AI model supplies the Latin form when available.
    return { value: trimmed, native: trimmed };
  }
  const value = uppercase ? trimmed.toUpperCase() : trimmed.replace(/\b\w/g, (c) => c.toUpperCase());
  return { value };
}

function digitsResult(digits: string, want: number, format?: (d: string) => string): ValidationResult {
  if (digits.length !== want) {
    return { status: "clarify", value: "", confidence: "low", message: MSG.digits(digits.length, want) };
  }
  return { status: "ok", value: format ? format(digits) : digits, confidence: "high" };
}

/**
 * Rule-based validation used when the API is unavailable, and as the first
 * pass before asking the AI model. Understands Hindi and English numbers, dates,
 * option aliases and Devanagari names.
 */
export function validateLocally(field: FormField, transcript: string, lang: LanguageCode): ValidationResult {
  const raw = normalizeDigits(transcript).trim();

  if (!field.required && isNegative(raw)) {
    return { status: "ok", value: "", confidence: "high", native: raw };
  }

  switch (field.type) {
    case "phone": {
      let d = spokenDigits(raw);
      if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
      if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
      if (d.length === 10 && !/^[6-9]/.test(d)) {
        return { status: "clarify", value: "", confidence: "low", message: MSG.mobileStart() };
      }
      return digitsResult(d, 10);
    }
    case "pincode":
      return digitsResult(spokenDigits(raw), 6);
    case "aadhaar":
      return digitsResult(spokenDigits(raw), 12, (d) => d.replace(/(\d{4})(?=\d)/g, "$1 "));
    case "date": {
      const parsed = parseSpokenDate(raw);
      if (!parsed) return { status: "clarify", value: "", confidence: "low", message: MSG.date() };
      return { status: "ok", value: parsed.display, confidence: "high" };
    }
    case "money": {
      const cleaned = raw.replace(/₹|rs\.?|rupees?|rupaye|rupay|रुपये|रुपए|रु\.?/gi, " ");
      const n = wordsToNumber(cleaned);
      if (n === null) return { status: "clarify", value: "", confidence: "low", message: MSG.number() };
      return { status: "ok", value: formatIndian(n), confidence: "high" };
    }
    case "number": {
      const run = spokenDigits(raw);
      if (run.length >= 6) return { status: "ok", value: run, confidence: "high" };
      const n = wordsToNumber(raw);
      if (n === null) return { status: "clarify", value: "", confidence: "low", message: MSG.number() };
      return { status: "ok", value: String(n), confidence: "high" };
    }
    case "choice":
    case "yesno": {
      const options = field.options ?? [];
      const m = matchOption(options, raw, lang);
      if (m && m !== "ambiguous") {
        return { status: "ok", value: m.value, native: m.label[lang] ?? m.label.en, confidence: "high" };
      }
      const list = options.map((o) => o.label[lang] ?? o.label.en).join(", ");
      return { status: "clarify", value: "", confidence: "low", message: MSG.choice(list) };
    }
    case "email": {
      const v = raw
        .toLowerCase()
        .replace(/\s+at\s+|\s*ऐट\s*|\s*एट\s*/g, "@")
        .replace(/\s+dot\s+|\s*डॉट\s*|\s*डाट\s*/g, ".")
        .replace(/\s+/g, "");
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(v)) {
        return { status: "clarify", value: "", confidence: "low", message: MSG.email() };
      }
      return { status: "ok", value: v, confidence: "medium" };
    }
    case "name":
    case "text":
    case "address":
    default: {
      if (raw.length < 2) return { status: "clarify", value: "", confidence: "low", message: MSG.tooShort() };
      const { value, native } = latinize(raw, field.uppercase);
      // Codes such as PAN or IFSC are spoken with spaces between characters.
      const code = value.replace(/\s+/g, "");
      if (field.type === "text" && field.example && /^[A-Z0-9]{8,12}$/.test(code) && /^[A-Z0-9]{8,12}$/.test(field.example.replace(/\s+/g, ""))) {
        return { status: "ok", value: code.toUpperCase(), confidence: "medium" };
      }
      return { status: "ok", value, native, confidence: native ? "medium" : "high" };
    }
  }
}
