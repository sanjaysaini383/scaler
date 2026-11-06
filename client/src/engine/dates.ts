import { normalizeDigits, tokenize, wordsToNumber } from "./numerals";

export interface ParsedDate {
  day: number;
  month: number;
  year: number;
  /** DD/MM/YYYY, the format Indian forms expect. */
  display: string;
  iso: string;
}

const MONTHS: string[][] = [
  ["january", "jan", "जनवरी", "janvari", "janavari"],
  ["february", "feb", "फ़रवरी", "फरवरी", "farvari", "farwari", "feburary"],
  ["march", "mar", "मार्च"],
  ["april", "apr", "अप्रैल", "aprail", "aprel"],
  ["may", "मई", "mai"],
  ["june", "jun", "जून"],
  ["july", "jul", "जुलाई", "julai", "julaai"],
  ["august", "aug", "अगस्त", "agast", "agust"],
  ["september", "sep", "sept", "सितंबर", "सितम्बर", "sitambar", "sitamber"],
  ["october", "oct", "अक्टूबर", "अक्तूबर", "aktubar", "october"],
  ["november", "nov", "नवंबर", "नवम्बर", "navambar", "navamber"],
  ["december", "dec", "दिसंबर", "दिसम्बर", "disambar", "disamber"],
];

function monthOf(token: string): number | null {
  const t = token.toLowerCase().replace(/[.,]/g, "");
  for (let i = 0; i < MONTHS.length; i++) {
    if (MONTHS[i].includes(t)) return i + 1;
  }
  return null;
}

function daysIn(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

function build(day: number, month: number, year: number): ParsedDate | null {
  if (year < 100) {
    const yy = new Date().getFullYear() % 100;
    year += year <= yy ? 2000 : 1900;
  }
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysIn(month, year)) return null;
  if (year < 1900 || year > new Date().getFullYear()) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    day,
    month,
    year,
    display: pad(day) + "/" + pad(month) + "/" + year,
    iso: year + "-" + pad(month) + "-" + pad(day),
  };
}

/**
 * Parse a spoken or typed date in English or Hindi:
 * "15/8/1985", "15 August 1985", "August 15 1985",
 * "पंद्रह अगस्त उन्नीस सौ पचासी", "15 अगस्त 85".
 */
export function parseSpokenDate(text: string): ParsedDate | null {
  const normalized = normalizeDigits(text);

  // 1. Purely numeric forms: d/m/y, d-m-y, d.m.y, d m y
  const numeric = /(\d{1,2})\s*[/\-.\s]\s*(\d{1,2})\s*[/\-.\s]\s*(\d{2,4})/.exec(normalized);
  if (numeric) {
    const r = build(Number(numeric[1]), Number(numeric[2]), Number(numeric[3]));
    if (r) return r;
  }

  // 2. Forms with a month name somewhere.
  const tokens = tokenize(normalized);
  const monthIdx = tokens.findIndex((t) => monthOf(t) !== null);
  if (monthIdx !== -1) {
    const month = monthOf(tokens[monthIdx])!;
    const before = tokens.slice(0, monthIdx);
    const after = tokens.slice(monthIdx + 1);

    // Day is the number nearest the month name; year is the remaining number words.
    let day: number | null = null;
    let yearTokens: string[] = [];
    if (before.length) {
      const d = wordsToNumber(before.slice(-1)[0]);
      if (d !== null && d >= 1 && d <= 31) {
        day = d;
        yearTokens = after;
      }
    }
    if (day === null && after.length) {
      const d = wordsToNumber(after[0]);
      if (d !== null && d >= 1 && d <= 31) {
        day = d;
        yearTokens = after.slice(1);
      }
    }
    if (day !== null) {
      const year = wordsToNumber(yearTokens.join(" "));
      if (year !== null) {
        const r = build(day, month, year);
        if (r) return r;
      }
    }
  }

  // 3. Three plain numbers in words: "pandrah aath unnees sau pachasi".
  const numbers: number[] = [];
  let buffer: string[] = [];
  const flush = () => {
    if (!buffer.length) return;
    const n = wordsToNumber(buffer.join(" "));
    if (n !== null) numbers.push(n);
    buffer = [];
  };
  for (const t of tokens) {
    const n = wordsToNumber(t);
    if (n === null) flush();
    else buffer.push(t);
    // Split on scale words so "unnees sau pachasi" stays one number but
    // "pandrah aath" become two.
    if (buffer.length >= 1 && n !== null && n < 100 && buffer.length > 1) {
      const prev = wordsToNumber(buffer[buffer.length - 2]);
      if (prev !== null && prev < 100 && !/sau|सौ|hundred|hazaar|हज़ार/.test(buffer[buffer.length - 2])) {
        buffer.pop();
        flush();
        buffer = [t];
      }
    }
  }
  flush();
  if (numbers.length === 3) {
    const r = build(numbers[0], numbers[1], numbers[2]);
    if (r) return r;
  }
  return null;
}
