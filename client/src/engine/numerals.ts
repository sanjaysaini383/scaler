/**
 * Numbers the way people say them: Indic digit characters, Hindi and
 * English number words, and "double two" style digit runs.
 */

const INDIC_ZEROS = [0x0966, 0x09e6, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];

/** Replace Devanagari, Bengali, Gujarati, Oriya, Tamil, Telugu, Kannada and Malayalam digits with ASCII. */
export function normalizeDigits(input: string): string {
  let out = "";
  for (const ch of input) {
    const cp = ch.codePointAt(0) ?? 0;
    const zero = INDIC_ZEROS.find((z) => cp >= z && cp <= z + 9);
    out += zero !== undefined ? String(cp - zero) : ch;
  }
  return out;
}

/** Hindi number words 0..99 in Devanagari and common Latin spellings. */
const HINDI_UNITS: [number, string[]][] = [
  [0, ["शून्य", "शुन्य", "shunya", "sunya", "zero", "jiro"]],
  [1, ["एक", "ek", "ik"]],
  [2, ["दो", "do"]],
  [3, ["तीन", "teen", "tin"]],
  [4, ["चार", "char", "chaar"]],
  [5, ["पाँच", "पांच", "panch", "paanch", "pach"]],
  [6, ["छह", "छः", "छे", "chhah", "chhe", "che", "chah", "cheh"]],
  [7, ["सात", "saat", "sat"]],
  [8, ["आठ", "aath", "ath"]],
  [9, ["नौ", "nau", "no"]],
  [10, ["दस", "das", "dus"]],
  [11, ["ग्यारह", "gyarah", "gyaarah", "gyara"]],
  [12, ["बारह", "barah", "baarah", "bara"]],
  [13, ["तेरह", "terah", "tera"]],
  [14, ["चौदह", "chaudah", "chauda", "chodah"]],
  [15, ["पंद्रह", "पन्द्रह", "pandrah", "pandra", "pandhra"]],
  [16, ["सोलह", "solah", "sola"]],
  [17, ["सत्रह", "satrah", "satra"]],
  [18, ["अठारह", "atharah", "athara", "attharah"]],
  [19, ["उन्नीस", "unnis", "unnees", "unis"]],
  [20, ["बीस", "bees", "bis"]],
  [21, ["इक्कीस", "ikkis", "ikkees", "ekkis"]],
  [22, ["बाईस", "bais", "baees", "baaes"]],
  [23, ["तेईस", "teis", "teees", "tees"]],
  [24, ["चौबीस", "chaubis", "chaubees", "chobis"]],
  [25, ["पच्चीस", "pachis", "pachchis", "pachees"]],
  [26, ["छब्बीस", "chhabbis", "chabbis", "chhabbees"]],
  [27, ["सत्ताईस", "sattais", "sattaees"]],
  [28, ["अट्ठाईस", "atthais", "athais", "atthaees"]],
  [29, ["उनतीस", "untis", "untees", "unattis"]],
  [30, ["तीस", "tis", "tees"]],
  [31, ["इकतीस", "ikatis", "iktis", "ikattis"]],
  [32, ["बत्तीस", "battis", "battees"]],
  [33, ["तैंतीस", "taintis", "tentis"]],
  [34, ["चौंतीस", "chauntis", "chontis"]],
  [35, ["पैंतीस", "paintis", "pentis"]],
  [36, ["छत्तीस", "chhattis", "chattis"]],
  [37, ["सैंतीस", "saintis", "sentis"]],
  [38, ["अड़तीस", "adtis", "artis"]],
  [39, ["उनतालीस", "untalis", "untaalis"]],
  [40, ["चालीस", "chalis", "chaalis"]],
  [41, ["इकतालीस", "iktalis", "ektalis"]],
  [42, ["बयालीस", "bayalis", "byalis"]],
  [43, ["तैंतालीस", "taintalis", "tentalis"]],
  [44, ["चौवालीस", "chauvalis", "chowalis"]],
  [45, ["पैंतालीस", "paintalis", "pentalis"]],
  [46, ["छियालीस", "chhiyalis", "chiyalis"]],
  [47, ["सैंतालीस", "saintalis", "sentalis"]],
  [48, ["अड़तालीस", "adtalis", "artalis"]],
  [49, ["उनचास", "unchas", "unanchas"]],
  [50, ["पचास", "pachas", "pachaas"]],
  [51, ["इक्यावन", "ikyavan", "ikyaavan"]],
  [52, ["बावन", "bavan", "baavan"]],
  [53, ["तिरपन", "tirpan", "trepan"]],
  [54, ["चौवन", "chauvan", "chovan"]],
  [55, ["पचपन", "pachpan"]],
  [56, ["छप्पन", "chhappan", "chappan"]],
  [57, ["सत्तावन", "sattavan"]],
  [58, ["अट्ठावन", "atthavan", "athavan"]],
  [59, ["उनसठ", "unsath", "unsat"]],
  [60, ["साठ", "sath", "saath"]],
  [61, ["इकसठ", "iksath", "eksath"]],
  [62, ["बासठ", "basath", "baasath"]],
  [63, ["तिरसठ", "tirsath", "tresath"]],
  [64, ["चौंसठ", "chaunsath", "chonsath"]],
  [65, ["पैंसठ", "painsath", "pensath"]],
  [66, ["छियासठ", "chhiyasath", "chiyasath"]],
  [67, ["सड़सठ", "sadsath", "sarsath"]],
  [68, ["अड़सठ", "adsath", "arsath"]],
  [69, ["उनहत्तर", "unhattar"]],
  [70, ["सत्तर", "sattar"]],
  [71, ["इकहत्तर", "ikhattar", "ekhattar"]],
  [72, ["बहत्तर", "bahattar"]],
  [73, ["तिहत्तर", "tihattar"]],
  [74, ["चौहत्तर", "chauhattar", "chohattar"]],
  [75, ["पचहत्तर", "pachhattar", "pachattar"]],
  [76, ["छिहत्तर", "chhihattar", "chihattar"]],
  [77, ["सतहत्तर", "sathattar"]],
  [78, ["अठहत्तर", "athhattar", "athattar"]],
  [79, ["उनासी", "unasi", "unaasi"]],
  [80, ["अस्सी", "assi", "asi"]],
  [81, ["इक्यासी", "ikyasi", "ikyaasi"]],
  [82, ["बयासी", "bayasi", "byasi"]],
  [83, ["तिरासी", "tirasi", "tiraasi"]],
  [84, ["चौरासी", "chaurasi", "chorasi"]],
  [85, ["पचासी", "pachasi", "pachaasi"]],
  [86, ["छियासी", "chhiyasi", "chiyasi"]],
  [87, ["सत्तासी", "sattasi"]],
  [88, ["अट्ठासी", "atthasi", "athasi"]],
  [89, ["नवासी", "navasi", "nawasi"]],
  [90, ["नब्बे", "nabbe", "nabbey"]],
  [91, ["इक्यानवे", "ikyanve", "ikyanave"]],
  [92, ["बानवे", "banve", "baanave"]],
  [93, ["तिरानवे", "tiranve", "tiranave"]],
  [94, ["चौरानवे", "chauranve", "choranave"]],
  [95, ["पचानवे", "pachanve", "pachanave"]],
  [96, ["छियानवे", "chhiyanve", "chiyanave"]],
  [97, ["सत्तानवे", "sattanve", "sattanave"]],
  [98, ["अट्ठानवे", "atthanve", "athanave"]],
  [99, ["निन्यानवे", "ninyanve", "ninyanave"]],
];

const ENGLISH_UNITS: [number, string[]][] = [
  [0, ["zero", "oh", "o", "nil"]],
  [1, ["one"]],
  [2, ["two", "to", "too"]],
  [3, ["three"]],
  [4, ["four", "for"]],
  [5, ["five"]],
  [6, ["six"]],
  [7, ["seven"]],
  [8, ["eight", "ate"]],
  [9, ["nine"]],
  [10, ["ten"]],
  [11, ["eleven"]],
  [12, ["twelve"]],
  [13, ["thirteen"]],
  [14, ["fourteen"]],
  [15, ["fifteen"]],
  [16, ["sixteen"]],
  [17, ["seventeen"]],
  [18, ["eighteen"]],
  [19, ["nineteen"]],
  [20, ["twenty"]],
  [30, ["thirty"]],
  [40, ["forty", "fourty"]],
  [50, ["fifty"]],
  [60, ["sixty"]],
  [70, ["seventy"]],
  [80, ["eighty"]],
  [90, ["ninety"]],
];

const SCALES: [number, string[]][] = [
  [100, ["सौ", "sau", "so", "hundred"]],
  [1000, ["हज़ार", "हजार", "hazaar", "hazar", "hajar", "thousand"]],
  [100000, ["लाख", "lakh", "lac", "laakh"]],
  [10000000, ["करोड़", "करोड", "crore", "karod", "karor"]],
  [1000000, ["million"]],
];

const REPEATERS: [number, string[]][] = [
  [2, ["double", "डबल", "dabal"]],
  [3, ["triple", "ट्रिपल", "tripal"]],
];

/** Loosen Latin spellings so "paanch", "panch" and "pānch" all collide. */
function loosen(word: string): string {
  return word
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/aa/g, "a")
    .replace(/ee/g, "i")
    .replace(/ii/g, "i")
    .replace(/oo/g, "u")
    .replace(/uu/g, "u")
    .replace(/[^a-zऀ-෿]/g, "");
}

function buildMap(tables: [number, string[]][][]): Map<string, number> {
  const map = new Map<string, number>();
  for (const table of tables) {
    for (const [n, words] of table) {
      for (const w of words) {
        map.set(loosen(w), n);
        map.set(w.toLowerCase(), n);
      }
    }
  }
  return map;
}

const UNIT_MAP = buildMap([HINDI_UNITS, ENGLISH_UNITS]);
const SCALE_MAP = buildMap([SCALES]);
const REPEAT_MAP = buildMap([REPEATERS]);

export function tokenize(text: string): string[] {
  return normalizeDigits(text)
    .replace(/[,।॥.!?;:()\-/]+/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function unitOf(token: string): number | undefined {
  if (/^\d+$/.test(token)) return Number(token);
  return UNIT_MAP.get(token.toLowerCase()) ?? UNIT_MAP.get(loosen(token));
}

function scaleOf(token: string): number | undefined {
  return SCALE_MAP.get(token.toLowerCase()) ?? SCALE_MAP.get(loosen(token));
}

function repeatOf(token: string): number | undefined {
  return REPEAT_MAP.get(token.toLowerCase()) ?? REPEAT_MAP.get(loosen(token));
}

/**
 * Read a spoken digit run: "do do ek ek shunya ek", "22 11 01",
 * "double nine eight ...". Returns only digits.
 */
export function spokenDigits(text: string): string {
  const tokens = tokenize(text);
  let out = "";
  let repeat = 1;
  for (const t of tokens) {
    if (/^\d+$/.test(t)) {
      out += t.repeat(repeat);
      repeat = 1;
      continue;
    }
    const r = repeatOf(t);
    if (r) {
      repeat = r;
      continue;
    }
    const n = unitOf(t);
    if (n !== undefined && n <= 99) {
      out += String(n).repeat(repeat);
      repeat = 1;
      continue;
    }
    // Any other word (e.g. "mera number hai") is ignored.
    repeat = 1;
  }
  return out;
}

/**
 * Read a quantity said in words or digits with Indian grouping:
 * "ek lakh bees hazaar" -> 120000, "unnees sau pachasi" -> 1985,
 * "1,20,000" -> 120000. Returns null when no number was heard.
 */
export function wordsToNumber(text: string): number | null {
  // "1,20,000" is one number, not three.
  const tokens = tokenize(normalizeDigits(text).replace(/(\d),(?=\d)/g, "$1"));
  let total = 0;
  let current = 0;
  let heard = false;
  for (const t of tokens) {
    const unit = unitOf(t);
    if (unit !== undefined) {
      if (/^\d+$/.test(t) && current === 0 && total === 0 && unit >= 100) {
        current = unit;
      } else {
        current += unit;
      }
      heard = true;
      continue;
    }
    const scale = scaleOf(t);
    if (scale !== undefined) {
      heard = true;
      if (scale === 100) {
        current = (current || 1) * 100;
      } else {
        total += (current || 1) * scale;
        current = 0;
      }
    }
  }
  if (!heard) return null;
  return total + current;
}

/** 120000 -> "1,20,000" */
export function formatIndian(n: number): string {
  const s = Math.round(n).toString();
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return rest + "," + last3;
}
