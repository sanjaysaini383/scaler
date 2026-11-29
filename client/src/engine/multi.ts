import type { AnswerMap, FormField, FormSchema } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { matchOption, validateLocally } from "./validate";
import type { ValidationResult } from "./types";

/**
 * "One-breath" answers: a single utterance that carries several fields,
 * e.g. "mera naam Ram Kumar hai, date of birth 15 August 1985, mobile
 * 9876543210". Fields are recognised by spoken anchors ("naam", "mobile
 * number", "pin code"), the text between anchors is validated per field.
 */

export type CanonicalKey =
  | "name"
  | "father"
  | "mother"
  | "dob"
  | "gender"
  | "mobile"
  | "aadhaar"
  | "pan"
  | "pincode"
  | "address"
  | "district"
  | "income"
  | "occupation"
  | "nominee"
  | "nominee_relation"
  | "members"
  | "category"
  | "card_category"
  | "gas"
  | "institution"
  | "course"
  | "year"
  | "account"
  | "ifsc"
  | "email"
  | "other";

/** Map any field (sample or extracted) onto a canonical meaning. */
export function canonicalKeyOf(field: FormField): CanonicalKey {
  const id = field.id.toLowerCase();
  const label = field.label.toLowerCase();
  const both = id + " " + label;
  if (/nominee.*relation|relation/.test(id)) return "nominee_relation";
  if (/nominee/.test(both)) return "nominee";
  if (/father|spouse|husband/.test(both)) return "father";
  if (/mother/.test(both)) return "mother";
  if (/ifsc/.test(both)) return "ifsc";
  if (/account|khata/.test(both)) return "account";
  if (field.type === "date") return "dob";
  if (field.type === "phone") return "mobile";
  if (field.type === "aadhaar") return "aadhaar";
  if (field.type === "pincode") return "pincode";
  if (field.type === "address") return "address";
  if (field.type === "money") return "income";
  if (field.type === "email") return "email";
  if (/\bpan\b/.test(both)) return "pan";
  if (/district|zila/.test(both)) return "district";
  if (/occupation|profession/.test(both)) return "occupation";
  if (/gender|sex\b/.test(both)) return "gender";
  if (/members|family size/.test(both)) return "members";
  if (/card_category|card category/.test(both)) return "card_category";
  if (/category|caste/.test(both)) return "category";
  if (/gas|lpg/.test(both)) return "gas";
  if (/institution|college|school|university/.test(both)) return "institution";
  if (/course|class/.test(both)) return "course";
  if (/year/.test(both)) return "year";
  if (field.type === "name" || /name|naam/.test(both)) return "name";
  return "other";
}

const ANCHORS: Record<CanonicalKey, string[]> = {
  father: ["pita ka naam", "pitaji ka naam", "papa ka naam", "father's name", "fathers name", "father name", "father", "pita", "pitaji", "papa", "पिता का नाम", "पिताजी का नाम", "पिता", "पापा", "pati ka naam", "husband name", "husband's name", "husband", "pati", "पति का नाम", "पति"],
  mother: ["maa ka naam", "mata ka naam", "mother's name", "mothers name", "mother name", "mother", "mata", "maa", "mummy", "माता का नाम", "माँ का नाम", "माता", "माँ", "मम्मी"],
  nominee: ["nominee ka naam", "nominee name", "nominee", "नॉमिनी का नाम", "नॉमिनी"],
  nominee_relation: ["relation", "rishta", "रिश्ता"],
  name: ["mera naam", "my name", "naam", "name", "मेरा नाम", "नाम"],
  dob: ["date of birth", "birth date", "dob", "janm tithi", "janmtithi", "janam tithi", "janm din", "janmdin", "birthday", "जन्म तिथि", "जन्मतिथि", "जन्म दिन", "जन्म", "born on", "born"],
  mobile: ["mobile number", "mobile no", "phone number", "phone no", "mobile nambar", "mobile", "phone", "mobail", "fon", "मोबाइल नंबर", "मोबाइल", "फ़ोन नंबर", "फ़ोन", "फोन", "whatsapp"],
  aadhaar: ["aadhaar number", "aadhar number", "adhar number", "aadhaar no", "aadhar no", "aadhaar card", "aadhar card", "aadhaar", "aadhar", "adhar", "आधार नंबर", "आधार कार्ड", "आधार"],
  pan: ["pan number", "pan card", "pan no", "pan", "पैन नंबर", "पैन कार्ड", "पैन"],
  pincode: ["pin code", "pincode", "pin number", "pin", "पिन कोड", "पिनकोड", "पिन"],
  address: ["address", "ghar ka pata", "pata", "पता", "एड्रेस"],
  district: ["district", "zila", "jila", "ज़िला", "जिला"],
  income: ["annual income", "yearly income", "income", "salary", "saalana kamai", "kamai", "aamdani", "amdani", "आमदनी", "कमाई", "आय", "सालाना आय"],
  occupation: ["occupation", "profession", "kaam", "vyavsay", "काम", "पेशा", "व्यवसाय"],
  members: ["family members", "members", "sadasya", "सदस्य", "parivar mein"],
  category: ["category", "shreni", "jati", "caste", "श्रेणी", "जाति", "कैटेगरी"],
  card_category: ["card category", "ration category", "कार्ड श्रेणी"],
  gas: ["gas connection", "gas", "lpg", "गैस कनेक्शन", "गैस"],
  institution: ["college", "school", "institution", "university", "कॉलेज", "स्कूल", "संस्थान"],
  course: ["course", "class", "kaksha", "कोर्स", "कक्षा"],
  year: ["year of study", "year", "saal", "वर्ष", "साल"],
  account: ["account number", "bank account", "khata number", "account", "khata", "खाता नंबर", "बैंक खाता", "खाता"],
  ifsc: ["ifsc code", "ifsc", "आईएफएससी"],
  email: ["email id", "email", "e-mail", "ईमेल"],
  gender: [],
  other: [],
};

/** Gender is usually said as a bare word, not with an anchor. */
const GENDER_WORDS = ["male", "female", "purush", "mahila", "aurat", "aadmi", "stree", "mard", "ladka", "ladki", "पुरुष", "महिला", "औरत", "आदमी", "स्त्री", "लड़का", "लड़की"];

const FILLER = new Set([
  "mera", "meri", "mere", "hai", "hain", "h", "ka", "ki", "ke", "ko", "aur", "and", "is", "my", "the", "ji", "haan", "han", "toh", "to", "yeh", "ye", "wo", "bhi", "number", "nambar", "se", "me", "mein", "par", "lagbhag", "around", "about", "approximately", "roughly", "wala", "wali", "sir", "madam", "okay", "ok", "achha", "accha", "theek", "thik", "likh", "lijiye", "likhiye", "likho", "bataiye", "bolo",
  "मेरा", "मेरी", "मेरे", "है", "हैं", "का", "की", "के", "को", "और", "जी", "हाँ", "हां", "तो", "यह", "ये", "वो", "भी", "नंबर", "से", "में", "पर", "लगभग", "वाला", "वाली", "अच्छा", "ठीक", "लिख", "लीजिए", "लिखिए", "लिखो",
]);

function normalize(text: string): string {
  return (
    " " +
    text
      .toLowerCase()
      .normalize("NFC")
      .replace(/[।॥.,!?;:'"’()\-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() +
    " "
  );
}

/** Strip filler words from both ends of a segment. */
export function cleanSegment(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  let a = 0;
  let b = words.length;
  while (a < b && FILLER.has(words[a].toLowerCase())) a++;
  while (b > a && FILLER.has(words[b - 1].toLowerCase())) b--;
  return words.slice(a, b).join(" ");
}

interface Anchor {
  field: FormField;
  start: number;
  end: number;
}

export interface Captured {
  field: FormField;
  segment: string;
  result: ValidationResult;
}

export interface MultiParse {
  /** Fields recognised and validated from this utterance. */
  captured: Captured[];
  /** Text before the first anchor, cleaned; usually the answer to the current question. */
  leading: string;
  /** Segment for the current field when its own anchor was spoken. */
  currentSegment: string | null;
  anchorsFound: number;
}

/** Choose which field gets an anchor when several share a meaning (two date fields). */
function fieldForKey(fields: FormField[], key: CanonicalKey, answers: AnswerMap, current: FormField | undefined): FormField | undefined {
  const same = fields.filter((f) => canonicalKeyOf(f) === key);
  if (!same.length) return undefined;
  if (current && same.includes(current)) return current;
  return same.find((f) => !answers[f.id] || answers[f.id].source === "skipped") ?? same[0];
}

export function parseMultiField(
  form: FormSchema,
  answers: AnswerMap,
  current: FormField | undefined,
  transcript: string,
  lang: LanguageCode,
): MultiParse {
  const text = normalize(transcript);
  const keys = new Set(form.fields.map(canonicalKeyOf));
  const found: Anchor[] = [];

  for (const key of keys) {
    const field = fieldForKey(form.fields, key, answers, current);
    if (!field) continue;
    const anchors = [...ANCHORS[key]].sort((a, b) => b.length - a.length);
    for (const a of anchors) {
      const needle = " " + a + " ";
      let from = 0;
      while (true) {
        const i = text.indexOf(needle, from);
        if (i === -1) break;
        found.push({ field, start: i + 1, end: i + 1 + a.length });
        from = i + 1;
      }
    }
  }

  // Longest anchors win; drop anything overlapping an accepted span.
  found.sort((x, y) => x.start - y.start || y.end - y.start - (x.end - x.start));
  const accepted: Anchor[] = [];
  for (const a of found) {
    if (accepted.some((b) => a.start < b.end && b.start < a.end)) continue;
    // One anchor per field: keep the first mention.
    if (accepted.some((b) => b.field.id === a.field.id)) continue;
    accepted.push(a);
  }
  accepted.sort((x, y) => x.start - y.start);

  const captured: Captured[] = [];
  let currentSegment: string | null = null;
  const genderField = form.fields.find((f) => canonicalKeyOf(f) === "gender");
  // A bare gender word ("mahila") belongs to the gender field, never to a name.
  const dropGender = (s: string) => (genderField ? s.split(" ").filter((w) => !GENDER_WORDS.includes(w.toLowerCase())).join(" ").trim() : s);
  const leading = dropGender(accepted.length ? cleanSegment(text.slice(0, accepted[0].start)) : cleanSegment(text));

  accepted.forEach((a, i) => {
    const until = i + 1 < accepted.length ? accepted[i + 1].start : text.length;
    const raw = cleanSegment(text.slice(a.end, until));
    const segment = canonicalKeyOf(a.field) === "gender" ? raw : cleanSegment(dropGender(raw));
    if (current && a.field.id === current.id) currentSegment = segment;
    if (!segment) return;
    const result = validateLocally(a.field, segment, lang);
    if (result.status === "ok" && result.value) captured.push({ field: a.field, segment, result });
  });

  // Bare gender words ("mahila") when a gender field exists and has no anchor.
  if (genderField && genderField.options && !captured.some((c) => c.field.id === genderField.id)) {
    const words = text.trim().split(" ");
    const hit = words.find((w) => GENDER_WORDS.includes(w));
    if (hit && (accepted.length > 0 || words.length > 1)) {
      const m = matchOption(genderField.options, hit, lang);
      if (m && m !== "ambiguous") {
        captured.push({
          field: genderField,
          segment: hit,
          result: { status: "ok", value: m.value, native: m.label[lang] ?? m.label.en, confidence: "high" },
        });
      }
    }
  }

  return { captured, leading, currentSegment, anchorsFound: accepted.length };
}

/** Short spoken names for the "got your name, DOB and mobile" announcement. */
const SHORT: Record<CanonicalKey, { en: string; hi: string }> = {
  name: { en: "name", hi: "नाम" },
  father: { en: "father's name", hi: "पिता का नाम" },
  mother: { en: "mother's name", hi: "माता का नाम" },
  dob: { en: "date of birth", hi: "जन्म तिथि" },
  gender: { en: "gender", hi: "लिंग" },
  mobile: { en: "mobile number", hi: "मोबाइल नंबर" },
  aadhaar: { en: "Aadhaar number", hi: "आधार नंबर" },
  pan: { en: "PAN", hi: "पैन" },
  pincode: { en: "PIN code", hi: "पिन कोड" },
  address: { en: "address", hi: "पता" },
  district: { en: "district", hi: "ज़िला" },
  income: { en: "income", hi: "आमदनी" },
  occupation: { en: "occupation", hi: "काम" },
  nominee: { en: "nominee", hi: "नॉमिनी" },
  nominee_relation: { en: "relation", hi: "रिश्ता" },
  members: { en: "family size", hi: "परिवार के सदस्य" },
  category: { en: "category", hi: "श्रेणी" },
  card_category: { en: "card category", hi: "कार्ड श्रेणी" },
  gas: { en: "gas connection", hi: "गैस कनेक्शन" },
  institution: { en: "institution", hi: "संस्थान" },
  course: { en: "course", hi: "कोर्स" },
  year: { en: "year", hi: "साल" },
  account: { en: "account number", hi: "खाता नंबर" },
  ifsc: { en: "IFSC", hi: "आईएफएससी" },
  email: { en: "email", hi: "ईमेल" },
  other: { en: "", hi: "" },
};

export function shortLabel(field: FormField, lang: LanguageCode): string {
  const key = canonicalKeyOf(field);
  const s = SHORT[key];
  if (key === "other" || !s) return field.label.toLowerCase();
  return lang === "hi" ? s.hi : s.en;
}

export function joinNames(names: string[], lang: LanguageCode): string {
  if (names.length <= 1) return names[0] ?? "";
  const and = lang === "hi" ? " और " : " and ";
  return names.slice(0, -1).join(", ") + and + names[names.length - 1];
}
