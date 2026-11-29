import type { FieldOption, FieldType, FormCategory, FormField, Localized, RequiredDocument } from "./types";
import {
  CASTE_CATEGORY_OPTIONS,
  COMMON_DOCS,
  GENDER_OPTIONS,
  OCCUPATION_OPTIONS,
  RELATION_OPTIONS,
  YES_NO_OPTIONS,
  doc,
} from "./samples/common";

/**
 * Turn OCR lines from a photographed form into Arzi fields with no AI at
 * all. Printed labels are matched against a library of common Indian form
 * fields in English and Hindi; the blank to the right of each label becomes
 * the box the answer is written into.
 */

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrWord {
  text: string;
  bbox: Box;
}

export interface OcrLine {
  text: string;
  bbox: Box;
  words: OcrWord[];
}

export interface DetectedForm {
  title: string;
  category: FormCategory;
  fields: FormField[];
  documents: RequiredDocument[];
}

interface Template {
  key: string;
  patterns: RegExp[];
  label: string;
  type: FieldType;
  question: Localized;
  hint?: Localized;
  options?: FieldOption[];
  uppercase?: boolean;
  example?: string;
  required?: boolean;
}

const MARITAL_OPTIONS: FieldOption[] = [
  { value: "MARRIED", label: { en: "Married", hi: "विवाहित" }, aliases: ["married", "shadishuda", "shaadi", "vivahit", "विवाहित", "शादीशुदा"] },
  { value: "UNMARRIED", label: { en: "Unmarried", hi: "अविवाहित" }, aliases: ["unmarried", "single", "avivahit", "kunwara", "अविवाहित", "कुंवारा"] },
  { value: "WIDOWED", label: { en: "Widowed", hi: "विधवा / विधुर" }, aliases: ["widow", "widowed", "widower", "vidhwa", "vidhur", "विधवा", "विधुर"] },
  { value: "DIVORCED", label: { en: "Divorced", hi: "तलाकशुदा" }, aliases: ["divorced", "talaq", "talaqshuda", "तलाकशुदा"] },
];

/** Order matters: specific labels first so "father's name" never becomes "name". */
const LIBRARY: Template[] = [
  {
    key: "nominee_relation",
    patterns: [/relation(ship)?\s*(with|to)\s*(the\s*)?nominee/, /nominee'?s?\s*relation/, /नॉमिनी से संबंध|नामांकित से संबंध|नामिती से संबंध/],
    label: "Relationship with nominee",
    type: "choice",
    options: RELATION_OPTIONS,
    question: { en: "How is the nominee related to you?", hi: "नॉमिनी आपके क्या लगते हैं? जैसे पत्नी, पति, बेटा या बेटी।" },
  },
  {
    key: "nominee",
    patterns: [/nominee'?s?\s*name/, /name\s*of\s*(the\s*)?nominee/, /\bnominee\b/, /नॉमिनी|नामांकित|नामिती/],
    label: "Nominee name",
    type: "name",
    uppercase: true,
    question: { en: "Who would you like to make the nominee? Say their full name.", hi: "नॉमिनी किसे बनाना चाहते हैं? उनका पूरा नाम बताइए।" },
    hint: { en: "The nominee receives the money or benefit after you.", hi: "नॉमिनी वह व्यक्ति है जिसे आपके बाद पैसा या लाभ मिलेगा।" },
  },
  {
    key: "father",
    patterns: [
      /father'?s?\s*(\/\s*)?(husband'?s?|spouse'?s?)?\s*(\/\s*)?(guardian'?s?)?\s*name/,
      /name\s*of\s*(the\s*)?(father|husband|guardian)/,
      /father\s*\/\s*husband/,
      /(husband|spouse|guardian)'?s?\s*name/,
      /पिता|पति का नाम|पति\s*\/|अभिभावक/,
    ],
    label: "Father's / Husband's name",
    type: "name",
    uppercase: true,
    question: { en: "What is the full name of your father, or your husband if you are married?", hi: "आपके पिता या पति का पूरा नाम क्या है?" },
  },
  {
    key: "mother",
    patterns: [/mother'?s?\s*name/, /name\s*of\s*(the\s*)?mother/, /माता का नाम|माँ का नाम|माता/],
    label: "Mother's name",
    type: "name",
    uppercase: true,
    question: { en: "What is your mother's full name?", hi: "आपकी माता का पूरा नाम क्या है?" },
  },
  {
    key: "bank_name",
    patterns: [/name\s*of\s*(the\s*)?bank/, /bank\s*name/, /बैंक का नाम/],
    label: "Bank name",
    type: "text",
    uppercase: true,
    question: { en: "Which bank is your account in?", hi: "आपका खाता किस बैंक में है?" },
  },
  {
    key: "dob",
    patterns: [/date\s*of\s*birth/, /\bd\.?\s?o\.?\s?b\b/, /birth\s*date/, /जन्म\s*तिथि|जन्मतिथि|जन्म की तारीख|जन्म दिनांक/],
    label: "Date of birth",
    type: "date",
    example: "15/08/1985",
    question: { en: "What is your date of birth? Say the day, the month and the year.", hi: "आपकी जन्म तिथि क्या है? दिन, महीना और साल बताइए।" },
  },
  {
    key: "age",
    patterns: [/\bage\b/, /आयु|उम्र/],
    label: "Age",
    type: "number",
    question: { en: "How old are you, in years?", hi: "आपकी उम्र कितने साल है?" },
  },
  {
    key: "gender",
    patterns: [/\bgender\b/, /\bsex\b/, /लिंग/],
    label: "Gender",
    type: "choice",
    options: GENDER_OPTIONS,
    question: { en: "Are you male, female, or other?", hi: "आप पुरुष हैं, महिला हैं, या अन्य?" },
  },
  {
    key: "marital",
    patterns: [/marital\s*status/, /वैवाहिक/],
    label: "Marital status",
    type: "choice",
    options: MARITAL_OPTIONS,
    question: { en: "Are you married, unmarried, widowed or divorced?", hi: "आप विवाहित हैं, अविवाहित, विधवा/विधुर या तलाकशुदा?" },
  },
  {
    key: "aadhaar",
    patterns: [/a{1,2}dh?a{1,2}r/, /\buid\b/, /आधार/],
    label: "Aadhaar number",
    type: "aadhaar",
    question: { en: "What is your twelve-digit Aadhaar number?", hi: "आपका आधार नंबर बताइए, बारह अंक।" },
  },
  {
    key: "mobile",
    patterns: [/mobile/, /\bphone\b/, /contact\s*(no|number)/, /\bcell\b/, /मोबाइल|फ़ोन|फोन|दूरभाष/],
    label: "Mobile number",
    type: "phone",
    question: { en: "What is your mobile number? Say all ten digits one by one.", hi: "आपका मोबाइल नंबर बताइए, दस अंक एक-एक करके।" },
  },
  {
    key: "pan",
    patterns: [/\bpan\b(\s*(no|number|card))?/, /पैन/],
    label: "PAN",
    type: "text",
    uppercase: true,
    required: false,
    example: "ABCDE1234F",
    question: { en: "Do you have a PAN card? If yes, say the ten-character number. If not, just say no.", hi: "क्या आपके पास पैन कार्ड है? अगर है तो नंबर बताइए, नहीं तो बस नहीं कहिए।" },
  },
  {
    key: "email",
    patterns: [/e-?\s?mail/, /ईमेल/],
    label: "Email",
    type: "email",
    required: false,
    question: { en: "Do you have an email address? If yes, say it. If not, just say no.", hi: "क्या आपका ईमेल है? हो तो बताइए, नहीं तो बस नहीं कहिए।" },
  },
  {
    key: "account",
    patterns: [/account\s*(no|number|num)/, /a\s*\/\s*c\s*(no|number)/, /bank\s*account/, /खाता\s*(संख्या|नंबर|सं)/],
    label: "Bank account number",
    type: "number",
    question: { en: "What is the bank account number? Say it digit by digit.", hi: "बैंक खाता नंबर बताइए, एक-एक अंक करके।" },
  },
  {
    key: "ifsc",
    patterns: [/ifsc/, /आईएफएससी/],
    label: "IFSC code",
    type: "text",
    uppercase: true,
    example: "SBIN0001234",
    question: { en: "What is the IFSC code written on the bank passbook?", hi: "बैंक पासबुक पर लिखा आई.एफ.एस.सी. कोड बताइए।" },
    hint: { en: "An eleven-character code on the first page of the passbook.", hi: "पासबुक के पहले पन्ने पर ग्यारह अक्षरों का कोड।" },
  },
  {
    key: "pincode",
    patterns: [/pin\s*code/, /\bpin\b/, /postal\s*code/, /पिन\s*कोड|पिनकोड|पिन/],
    label: "PIN code",
    type: "pincode",
    question: { en: "What is the six-digit PIN code of your area?", hi: "आपके इलाके का पिन कोड क्या है? छह अंक।" },
  },
  {
    key: "district",
    patterns: [/district/, /\bdist\b/, /जिला|ज़िला|जनपद/],
    label: "District",
    type: "text",
    uppercase: true,
    question: { en: "Which district do you live in?", hi: "आप किस ज़िले में रहते हैं?" },
  },
  {
    key: "state",
    patterns: [/\bstate\b/, /राज्य/],
    label: "State",
    type: "text",
    uppercase: true,
    question: { en: "Which state do you live in?", hi: "आप किस राज्य में रहते हैं?" },
  },
  {
    key: "place",
    patterns: [/\b(village|town|city|tehsil|taluka|block)\b/, /गाँव|गांव|ग्राम|शहर|तहसील|प्रखंड/],
    label: "Village / Town",
    type: "text",
    uppercase: true,
    question: { en: "What is the name of your village or town?", hi: "आपके गाँव या शहर का नाम क्या है?" },
  },
  {
    key: "address",
    patterns: [/address/, /पता/],
    label: "Address",
    type: "address",
    uppercase: true,
    question: { en: "What is your full address? House number, street or locality, and the village or town.", hi: "आपका पूरा पता बताइए: मकान नंबर, गली या मोहल्ला, और गाँव या शहर।" },
  },
  {
    key: "occupation",
    patterns: [/occupation/, /profession/, /व्यवसाय|पेशा/],
    label: "Occupation",
    type: "choice",
    options: OCCUPATION_OPTIONS,
    question: { en: "What do you do for a living? For example farming, daily wage work, a shop, a job, or homemaker.", hi: "आप क्या काम करते हैं? जैसे खेती, मज़दूरी, दुकान, नौकरी, या गृहिणी।" },
  },
  {
    key: "income",
    patterns: [/income/, /आय|आमदनी/],
    label: "Annual income (₹)",
    type: "money",
    question: { en: "Roughly how much does the family earn in a year, in rupees?", hi: "परिवार की सालाना कमाई लगभग कितनी है, रुपयों में?" },
  },
  {
    key: "members",
    patterns: [/(no\.?|number)\s*of\s*(family\s*)?members/, /family\s*members/, /सदस्यों की संख्या|सदस्य/],
    label: "Number of family members",
    type: "number",
    question: { en: "How many members are there in the family, including you?", hi: "परिवार में कुल कितने सदस्य हैं, आपको मिलाकर?" },
  },
  {
    key: "category",
    patterns: [/caste/, /\bcategory\b/, /जाति|श्रेणी|वर्ग/],
    label: "Category",
    type: "choice",
    options: CASTE_CATEGORY_OPTIONS,
    question: { en: "Which category do you belong to: SC, ST, OBC, or General?", hi: "आपकी श्रेणी क्या है: अनुसूचित जाति, अनुसूचित जनजाति, अन्य पिछड़ा वर्ग, या सामान्य?" },
  },
  {
    key: "religion",
    patterns: [/religion/, /धर्म/],
    label: "Religion",
    type: "text",
    uppercase: true,
    required: false,
    question: { en: "What is your religion?", hi: "आपका धर्म क्या है?" },
  },
  {
    key: "nationality",
    patterns: [/nationality/, /राष्ट्रीयता/],
    label: "Nationality",
    type: "text",
    uppercase: true,
    question: { en: "What is your nationality? For most people this is Indian.", hi: "आपकी राष्ट्रीयता क्या है? ज़्यादातर लोगों के लिए यह भारतीय है।" },
  },
  {
    key: "institution",
    patterns: [/school|college|institution|university|institute/, /विद्यालय|महाविद्यालय|संस्थान|विश्वविद्यालय/],
    label: "Name of institution",
    type: "text",
    uppercase: true,
    question: { en: "Which school or college do you study in? Say its full name.", hi: "आप किस स्कूल या कॉलेज में पढ़ते हैं? उसका पूरा नाम बताइए।" },
  },
  {
    key: "course",
    patterns: [/\bcourse\b/, /\bclass\b/, /कक्षा|पाठ्यक्रम/],
    label: "Course / Class",
    type: "text",
    uppercase: true,
    question: { en: "Which course or class are you in?", hi: "आप कौन सा कोर्स या कक्षा कर रहे हैं?" },
  },
  {
    key: "qualification",
    patterns: [/qualification/, /education/, /शिक्षा|योग्यता/],
    label: "Educational qualification",
    type: "text",
    uppercase: true,
    question: { en: "What is your highest education? For example tenth, twelfth, or graduate.", hi: "आपकी सबसे ऊँची पढ़ाई क्या है? जैसे दसवीं, बारहवीं, या ग्रेजुएट।" },
  },
  {
    key: "disability",
    patterns: [/disab|divyang|handicap/, /दिव्यांग|विकलांग/],
    label: "Person with disability",
    type: "yesno",
    options: YES_NO_OPTIONS,
    question: { en: "Do you have a disability? Yes or no.", hi: "क्या आप दिव्यांग हैं? हाँ या नहीं।" },
  },
  {
    key: "name",
    patterns: [/full\s*name/, /applicant'?s?\s*name/, /name\s*of\s*(the\s*)?applicant/, /\bname\b/, /आवेदक का नाम|पूरा नाम|नाम/],
    label: "Full name of applicant",
    type: "name",
    uppercase: true,
    example: "RAM KUMAR",
    question: { en: "What is your full name, exactly as printed on your Aadhaar card?", hi: "आपका पूरा नाम बताइए, जैसा आधार कार्ड पर लिखा है।" },
  },
];

/** Lines that start the office-only part of a form; nothing after them is filled by the applicant. */
const STOP =
  /for\s*(office|official|bank)\s*use|office\s*use\s*only|कार्यालय (उपयोग|प्रयोग)|केवल कार्यालय|^\s*declaration\b|i\s*(hereby\s*)?(declare|certify)|^\s*घोषणा|मैं घोषणा|documents?\s*(to\s*(be\s*)?(attach|enclos|submit)|required|enclosed|attached)|संलग्न (किए|करने|दस्तावेज़|प्रपत्र)/;
/** Lines that are never a field for the applicant to speak. */
const SKIP = /signature|thumb\s*impression|हस्ताक्षर|अंगूठ|affix\s*(photo|photograph)|paste\s*(photo|photograph)|फोटो चिपकाएं/;

const DOC_RULES: [RegExp, RequiredDocument][] = [
  [/a{1,2}dh?a{1,2}r|आधार/, COMMON_DOCS.aadhaar],
  [/photo|photograph|फोटो|फ़ोटो/, COMMON_DOCS.photo],
  [/income\s*certificate|आय प्रमाण/, COMMON_DOCS.incomeCert],
  [/caste\s*certificate|जाति प्रमाण/, doc("caste_certificate", { en: "Caste certificate", hi: "जाति प्रमाण पत्र" })],
  [/address\s*proof|proof\s*of\s*address|residence\s*(proof|certificate)|पते का प्रमाण|निवास प्रमाण/, COMMON_DOCS.addressProof],
  [/passbook|bank\s*statement|cancelled\s*cheque|पासबुक/, COMMON_DOCS.bankPassbook],
  [/mark\s*sheet|marksheet|अंकपत्र|मार्कशीट/, doc("marksheet", { en: "Previous marksheet", hi: "पिछली मार्कशीट" })],
  [/birth\s*certificate|जन्म प्रमाण/, doc("birth_certificate", { en: "Birth certificate", hi: "जन्म प्रमाण पत्र" })],
];

const CATEGORY_WORDS: [FormCategory, RegExp][] = [
  ["welfare", /ration|nfsa|pension|welfare|scheme|yojana|widow|old age|राशन|पेंशन|योजना|कल्याण/g],
  ["education", /scholarship|student|college|school|admission|छात्रवृत्ति|विद्यार्थी|छात्र|प्रवेश/g],
  ["bank", /\bbank\b|savings|kyc|account opening|बैंक|बचत/g],
  ["health", /hospital|patient|health|medical|अस्पताल|मरीज|स्वास्थ्य/g],
  ["civic", /certificate|municipal|panchayat|grievance|complaint|प्रमाण पत्र|नगर|पंचायत|शिकायत/g],
];

/** The category whose keywords appear most often; earlier categories win ties. */
function guessCategory(text: string): FormCategory {
  let best: FormCategory = "other";
  let bestCount = 0;
  for (const [cat, re] of CATEGORY_WORDS) {
    const n = text.match(re)?.length ?? 0;
    if (n > bestCount) {
      best = cat;
      bestCount = n;
    }
  }
  return best;
}

function cleanLabel(text: string): string {
  let t = text
    .replace(/[_—–|[\]{}«»•]+/g, " ")
    .replace(/\.{2,}/g, " ")
    .replace(/^\s*(\d{1,2}|[a-z])[.)]\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  // Drop trailing separators and the next field's number ("Date of Birth : 4.").
  for (let i = 0; i < 4; i++) t = t.replace(/[\s:;/\-]+$/, "").replace(/\s\d{1,2}[.)]?$/, "");
  return t.slice(0, 60);
}

function titleOf(lines: OcrLine[], fallback: string): string {
  const head = lines.slice(0, 8).filter((l) => l.text.split(/\s+/).length >= 2 && !SKIP.test(l.text.toLowerCase()));
  const formish = head.find((l) => /form|application|आवेदन|प्रपत्र|फॉर्म|फ़ॉर्म/i.test(l.text));
  const tallest = [...head].sort((a, b) => b.bbox.y1 - b.bbox.y0 - (a.bbox.y1 - a.bbox.y0))[0];
  const pick = formish ?? tallest;
  const t = pick ? cleanLabel(pick.text) : "";
  return t.length >= 6 ? t : fallback;
}

interface Hit {
  template: Template;
  start: number;
  end: number;
}

function insideParens(text: string, index: number): boolean {
  let depth = 0;
  for (let i = 0; i < index; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") depth = Math.max(0, depth - 1);
  }
  return depth > 0;
}

/** Words of real prose (not blanks, codes or hints in brackets). */
function proseWords(text: string): number {
  return text
    .replace(/\([^)]*\)?/g, " ")
    .split(/\s+/)
    .filter((w) => /[a-zऀ-෿]{2,}/i.test(w)).length;
}

/** Find every template label in a lowercased line, specific templates first, no overlaps. */
function hitsIn(lower: string): Hit[] {
  const hits: Hit[] = [];
  for (const template of LIBRARY) {
    for (const re of template.patterns) {
      const g = new RegExp(re.source, "g");
      let m: RegExpExecArray | null;
      while ((m = g.exec(lower))) {
        if (!m[0]) {
          g.lastIndex++;
          continue;
        }
        const start = m.index;
        const end = start + m[0].length;
        if (insideParens(lower, start)) continue;
        if (!hits.some((h) => start < h.end && h.start < end)) hits.push({ template, start, end });
      }
    }
  }
  hits.sort((a, b) => a.start - b.start);

  // Bilingual labels ("Address / पता") are one field: merge neighbours of the same kind.
  const merged: Hit[] = [];
  for (const h of hits) {
    const prev = merged[merged.length - 1];
    if (prev && prev.template.key === h.template.key && proseWords(lower.slice(prev.end, h.start)) <= 3) prev.end = h.end;
    else merged.push({ ...h });
  }

  // A label is followed by a blank, not by a sentence ("Old Age Pension Application Form");
  // and a sentence does not end in a label.
  return merged.filter((h, i) => {
    const after = lower.slice(h.end, merged[i + 1]?.start);
    const hasBlank = /[:_]|\.{2,}/.test(after);
    if (proseWords(after) >= 3 && !hasBlank) return false;
    if (i === 0 && proseWords(lower.slice(0, h.start)) >= 5) return false;
    return true;
  });
}

/** x coordinate where a character offset falls, interpolated inside its word. */
function xAt(line: OcrLine, offsets: number[], charIndex: number): number {
  for (let i = 0; i < line.words.length; i++) {
    const w = line.words[i];
    const s = offsets[i];
    const e = s + w.text.length;
    if (charIndex <= e) {
      const frac = w.text.length ? Math.min(1, Math.max(0, (charIndex - s) / w.text.length)) : 1;
      return w.bbox.x0 + (w.bbox.x1 - w.bbox.x0) * frac;
    }
  }
  return line.bbox.x1;
}

export function detectFields(lines: OcrLine[], size: { width: number; height: number }, fallbackTitle: string): DetectedForm {
  const used = new Set<string>();
  const fields: FormField[] = [];
  const all = lines.map((l) => l.text).join("\n").toLowerCase();

  for (const line of lines) {
    const lower = line.words.length ? line.words.map((w) => w.text).join(" ").toLowerCase() : line.text.toLowerCase();
    if (STOP.test(lower)) break;
    if (SKIP.test(lower)) continue;

    const offsets: number[] = [];
    let pos = 0;
    for (const w of line.words) {
      offsets.push(pos);
      pos += w.text.length + 1;
    }

    const hits = hitsIn(lower);
    hits.forEach((hit, i) => {
      const t = hit.template;
      if (used.has(t.key)) return;
      used.add(t.key);

      const next = hits[i + 1];
      const original = line.words.length ? line.words.map((w) => w.text).join(" ") : line.text;
      // The first label on a line starts at the line start ("Annual Family Income", not "Income").
      const printed = cleanLabel(original.slice(i === 0 ? 0 : hit.start, next ? next.start : undefined));
      const label = printed.replace(/\s*[:\-–]\s*$/, "").length >= 3 ? printed : t.label;

      let bbox: FormField["bbox"];
      if (line.words.length && size.width > 0 && size.height > 0) {
        // Skip trailing label text (e.g. "(DD/MM/YYYY)") up to the first blank-looking char.
        const tail = lower.slice(hit.end, next ? next.start : undefined);
        const blankAt = tail.search(/[_.:]{1,}|\s{2,}/);
        const labelEndChar = hit.end + (blankAt >= 0 && blankAt < 24 ? blankAt : 0);
        const x0 = xAt(line, offsets, labelEndChar) + size.width * 0.006;
        const nextX = next ? xAt(line, offsets, next.start) - size.width * 0.01 : null;
        const lineRight = Math.max(line.bbox.x1, x0 + size.width * 0.12);
        let x1 = nextX ?? Math.min(size.width * 0.97, Math.max(lineRight, x0 + size.width * 0.4));
        if (x1 - x0 < size.width * 0.08) x1 = Math.min(size.width * 0.97, x0 + size.width * 0.18);
        const h = line.bbox.y1 - line.bbox.y0;
        const y0 = Math.max(0, line.bbox.y0 - h * 0.2);
        const y1 = Math.min(size.height, line.bbox.y1 + h * 0.2);
        bbox = {
          page: 1,
          x: +(x0 / size.width).toFixed(4),
          y: +(y0 / size.height).toFixed(4),
          w: +(Math.max(0.05, (x1 - x0) / size.width)).toFixed(4),
          h: +((y1 - y0) / size.height).toFixed(4),
        };
      }

      fields.push({
        id: t.key,
        label,
        type: t.type,
        required: t.required ?? true,
        question: t.question,
        hint: t.hint,
        options: t.options,
        uppercase: t.uppercase,
        example: t.example,
        bbox,
      });
    });
  }

  const docs: RequiredDocument[] = [];
  for (const [re, d] of DOC_RULES) if (re.test(all) && !docs.some((x) => x.id === d.id)) docs.push(d);
  if (!docs.length) docs.push(COMMON_DOCS.aadhaar, COMMON_DOCS.photo);

  return { title: titleOf(lines, fallbackTitle), category: guessCategory(all), fields, documents: docs };
}
