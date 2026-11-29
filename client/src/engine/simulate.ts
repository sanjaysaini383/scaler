import type { AnswerMap, FormField, FormSchema } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { demoAnswersFor } from "@/forms/samples/demo";
import { canonicalKeyOf, type CanonicalKey } from "./multi";

/**
 * Realistic, messy transcripts a judge can "say" without a microphone.
 * Every sample goes through the exact same pipeline as live speech.
 */
export interface Simulation {
  id: string;
  label: string;
  text: string;
  kind: "clean" | "messy" | "multi" | "tricky" | "command";
}

const DIGIT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const HINDI_DIGITS = ["shunya", "ek", "do", "teen", "char", "paanch", "chhe", "saat", "aath", "nau"];
const HINDI_DAYS: Record<number, string> = {
  1: "ek", 2: "do", 3: "teen", 4: "char", 5: "paanch", 6: "chhe", 7: "saat", 8: "aath", 9: "nau", 10: "das",
  11: "gyarah", 12: "barah", 13: "terah", 14: "chaudah", 15: "pandrah", 16: "solah", 17: "satrah", 18: "atharah", 19: "unnees", 20: "bees",
  21: "ikkis", 22: "bais", 23: "teis", 24: "chaubis", 25: "pachis", 26: "chhabbis", 27: "sattais", 28: "atthais", 29: "untis", 30: "tees", 31: "ikatis",
};
const HINDI_TENS: Record<number, string> = {
  0: "", 1: "ek", 2: "do", 3: "teen", 4: "char", 5: "paanch", 6: "chhe", 7: "saat", 8: "aath", 9: "nau", 10: "das",
  50: "pachas", 60: "saath", 70: "sattar", 80: "assi", 85: "pachasi", 90: "nabbe", 95: "pachanve", 98: "atthanve", 99: "ninyanve",
};
const MONTHS_HI = ["janvari", "farvari", "march", "april", "mai", "june", "julai", "agast", "sitambar", "aktubar", "navambar", "disambar"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "9876543210" -> "nine eight seven six five four three two one zero", using double/triple for runs. */
export function digitsToSpoken(digits: string, hindi = false): string {
  const words = hindi ? HINDI_DIGITS : DIGIT_WORDS;
  const out: string[] = [];
  const d = digits.replace(/\D/g, "");
  for (let i = 0; i < d.length; ) {
    const c = d[i];
    let run = 1;
    while (d[i + run] === c) run++;
    if (run === 2) {
      out.push("double " + words[Number(c)]);
      i += 2;
    } else if (run >= 3) {
      out.push("triple " + words[Number(c)]);
      i += 3;
    } else {
      out.push(words[Number(c)]);
      i += 1;
    }
  }
  return out.join(" ");
}

function dateToHindiWords(ddmmyyyy: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddmmyyyy);
  if (!m) return ddmmyyyy;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const dayW = HINDI_DAYS[day] ?? String(day);
  let yearW: string;
  if (year >= 1900 && year < 2000) {
    const rest = year - 1900;
    yearW = "unnees sau" + (rest ? " " + (HINDI_TENS[rest] ?? String(rest)) : "");
  } else if (year >= 2000 && year < 2100) {
    const rest = year - 2000;
    yearW = "do hazaar" + (rest ? " " + (HINDI_TENS[rest] ?? String(rest)) : "");
  } else {
    yearW = String(year);
  }
  return dayW + " " + MONTHS_HI[month - 1] + " " + yearW;
}

function dateToEnglish(ddmmyyyy: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddmmyyyy);
  if (!m) return ddmmyyyy;
  return Number(m[1]) + " " + MONTHS_EN[Number(m[2]) - 1] + " " + m[3];
}

function moneyToWords(value: string): string {
  const n = Number(value.replace(/[^\d]/g, ""));
  if (!n) return value;
  const lakh = Math.floor(n / 100_000);
  const thousand = Math.floor((n % 100_000) / 1000);
  const parts: string[] = [];
  if (lakh) parts.push((HINDI_TENS[lakh] ?? String(lakh)) + " lakh");
  if (thousand) parts.push((HINDI_TENS[thousand] ?? String(thousand)) + " hazaar");
  return parts.join(" ") || String(n);
}

/** How a person would actually say this field's demo value, with filler. */
function messyFor(field: FormField, value: string, native: string | undefined, lang: LanguageCode): string {
  const key = canonicalKeyOf(field);
  const hindi = lang === "hi";
  const name = native ?? value;
  switch (key) {
    case "name":
      return hindi ? "ji mera naam " + name + " hai" : "yes, my name is " + value;
    case "father":
      return hindi ? "pitaji ka naam " + name + " hai" : "father's name is " + value;
    case "mother":
      return hindi ? "mata ka naam " + name + " hai" : "mother's name is " + value;
    case "nominee":
      return hindi ? "nominee mein " + name + " ko rakhiye" : "put " + value + " as the nominee";
    case "dob":
      return hindi ? "meri date of birth " + dateToHindiWords(value) + " hai" : "I was born on " + dateToEnglish(value);
    case "mobile":
      return "haan toh mera mobile number hai " + digitsToSpoken(value);
    case "aadhaar":
      return "aadhaar number likh lijiye " + digitsToSpoken(value.replace(/\s/g, ""), hindi);
    case "pincode":
      return hindi ? "pin code " + digitsToSpoken(value, true) + " hai" : "the pin code is " + digitsToSpoken(value);
    case "account":
      return "khata number hai " + digitsToSpoken(value);
    case "income":
      return hindi ? "saal ka lagbhag " + moneyToWords(value) + " rupaye" : "roughly " + value + " rupees a year";
    case "address":
      return hindi ? "pata hai " + (native ?? value).toLowerCase() : "address is " + value.toLowerCase();
    case "members":
      return hindi ? "hum " + (HINDI_TENS[Number(value)] ?? value) + " log hain ghar mein" : "there are " + value + " of us";
    default: {
      const opt = field.options?.find((o) => o.value === value);
      const spoken = opt?.aliases?.[hindi ? 2 : 0] ?? opt?.label.en ?? value;
      return hindi ? "ji, " + spoken : spoken;
    }
  }
}

const MULTI_TEMPLATE: Partial<Record<CanonicalKey, (v: string, native?: string) => string>> = {
  name: (v, n) => "mera naam " + (n ?? v) + " hai",
  father: (v, n) => "pita ka naam " + (n ?? v) + " hai",
  mother: (v, n) => "mata ka naam " + (n ?? v) + " hai",
  dob: (v) => "date of birth " + dateToEnglish(v),
  mobile: (v) => "mobile number " + v,
  aadhaar: (v) => "aadhaar number " + v.replace(/\s/g, ""),
  pincode: (v) => "pin code " + v,
  address: (v, n) => "address " + (n ?? v),
  district: (v, n) => "zila " + (n ?? v),
  income: (v) => "income " + moneyToWords(v),
  members: (v) => "family members " + v,
  nominee: (v, n) => "nominee " + (n ?? v),
  account: (v) => "account number " + v,
  ifsc: (v) => "ifsc " + v,
  institution: (v) => "college " + v,
  course: (v) => "course " + v,
};

export function simulationsFor(form: FormSchema, field: FormField, answers: AnswerMap, lang: LanguageCode): Simulation[] {
  const demo = demoAnswersFor(form);
  const mine = demo[field.id];
  const out: Simulation[] = [];
  const value = mine?.value ?? field.example ?? "";
  const native = mine?.native;

  if (value) {
    out.push({ id: "clean", label: "Just the answer", text: lang === "hi" && native ? native : value, kind: "clean" });
    out.push({ id: "messy", label: "Hinglish, with filler", text: messyFor(field, value, native, lang), kind: "messy" });
  }

  // One breath: this field plus the next two unanswered ones that have a template.
  const unanswered = form.fields.filter((f) => f.id === field.id || !answers[f.id] || answers[f.id].source === "skipped");
  const parts: string[] = [];
  const names: string[] = [];
  for (const f of unanswered) {
    const key = canonicalKeyOf(f);
    const t = MULTI_TEMPLATE[key];
    const d = demo[f.id];
    if (!t || !d?.value) continue;
    parts.push(t(d.value, d.native));
    names.push(key.replace("_", " "));
    if (parts.length === 3) break;
  }
  if (parts.length >= 2) {
    out.push({ id: "multi", label: "One breath: " + names.join(" + "), text: parts.join(", ") + "", kind: "multi" });
  }

  // Something that needs a second try.
  if (field.type === "phone") out.push({ id: "short", label: "Only nine digits", text: "mera number " + digitsToSpoken(value.slice(0, 9)), kind: "tricky" });
  else if (field.type === "aadhaar") out.push({ id: "short", label: "Only ten digits", text: digitsToSpoken(value.replace(/\s/g, "").slice(0, 10)), kind: "tricky" });
  else if (field.type === "date") out.push({ id: "vague", label: "Vague date", text: lang === "hi" ? "pata nahi, shayad August mein" : "sometime in August I think", kind: "tricky" });
  else if (field.type === "choice" || field.type === "yesno") out.push({ id: "offlist", label: "Not an option", text: lang === "hi" ? "kuch aur" : "something else", kind: "tricky" });
  else out.push({ id: "mumble", label: "Too short", text: "hmm", kind: "tricky" });

  out.push({ id: "help", label: "Ask what it means", text: lang === "hi" ? "iska matlab kya hai" : "what does this mean", kind: "command" });
  out.push({ id: "repeat", label: "Ask to repeat", text: lang === "hi" ? "dobara bolo" : "say that again", kind: "command" });
  out.push({ id: "skip", label: "Skip it", text: lang === "hi" ? "pata nahi" : "skip", kind: "command" });
  return out;
}
