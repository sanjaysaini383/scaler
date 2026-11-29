/**
 * Devanagari -> Latin, tuned for Indian names and addresses as they are
 * usually spelled on forms (Ram Kumar, Sunita Devi, Varanasi). Uses the
 * common schwa-deletion rule so "कमला" becomes "Kamla", not "Kamala".
 */

const VOWELS: Record<string, string> = {
  अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri",
  ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऑ: "o", ऍ: "e",
};

const MATRAS: Record<string, string> = {
  "ा": "a", // ा
  "ि": "i", // ि
  "ी": "i", // ी
  "ु": "u", // ु
  "ू": "u", // ू
  "ृ": "ri", // ृ
  "े": "e", // े
  "ै": "ai", // ै
  "ो": "o", // ो
  "ौ": "au", // ौ
  "ॉ": "o", // ॉ
  "ॅ": "e", // ॅ
};

const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ng",
  च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "ny",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m",
  य: "y", र: "r", ल: "l", व: "v", श: "sh", ष: "sh", स: "s", ह: "h", ळ: "l",
  क़: "q", ख़: "kh", ग़: "g", ज़: "z", ड़: "d", ढ़: "rh", फ़: "f", य़: "y",
};

const NUKTA_FORMS: Record<string, string> = {
  क: "q", ख: "kh", ग: "g", ज: "z", ड: "d", ढ: "rh", फ: "f", य: "y",
};

const VIRAMA = "्";
const NUKTA = "़";
const ANUSVARA = "ं";
const CHANDRABINDU = "ँ";
const VISARGA = "ः";

const SPECIAL_WORDS: Record<string, string> = {
  // Places, spelled the way forms and maps spell them.
  वाराणसी: "Varanasi",
  नंबर: "Number",
  नम्बर: "Number",
  बनारस: "Banaras",
  लखनऊ: "Lucknow",
  कानपुर: "Kanpur",
  प्रयागराज: "Prayagraj",
  इलाहाबाद: "Allahabad",
  जौनपुर: "Jaunpur",
  गोरखपुर: "Gorakhpur",
  आगरा: "Agra",
  दिल्ली: "Delhi",
  मुंबई: "Mumbai",
  पुणे: "Pune",
  पटना: "Patna",
  जयपुर: "Jaipur",
  भोपाल: "Bhopal",
  इंदौर: "Indore",
  कोलकाता: "Kolkata",
  चेन्नई: "Chennai",
  बेंगलुरु: "Bengaluru",
  हैदराबाद: "Hyderabad",
  अहमदाबाद: "Ahmedabad",
  रांची: "Ranchi",
  राँची: "Ranchi",
  सिंह: "Singh",
  सिंग: "Singh",
  वर्मा: "Verma",
  गुप्ता: "Gupta",
  कुमार: "Kumar",
  देवी: "Devi",
  शर्मा: "Sharma",
  मिश्रा: "Mishra",
  श्रीवास्तव: "Srivastava",
  चौधरी: "Chaudhary",
  यादव: "Yadav",
  खान: "Khan",
  अहमद: "Ahmed",
  मोहम्मद: "Mohammad",
  नगर: "Nagar",
  गाँव: "Gaon",
  गांव: "Gaon",
  रोड: "Road",
  मार्ग: "Marg",
  कॉलोनी: "Colony",
  जिला: "Jila",
  ज़िला: "Zila",
  पोस्ट: "Post",
  तहसील: "Tehsil",
};

interface Unit {
  base: string;
  vowel: string | null; // explicit vowel sign, "" for virama, null for inherent a
  isConsonant: boolean;
}

function unitsOf(word: string): Unit[] {
  const units: Unit[] = [];
  const chars = Array.from(word);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch] !== undefined) {
      let base = CONSONANTS[ch];
      if (chars[i + 1] === NUKTA) {
        base = NUKTA_FORMS[ch] ?? base;
        i++;
      }
      units.push({ base, vowel: null, isConsonant: true });
      continue;
    }
    if (VOWELS[ch] !== undefined) {
      units.push({ base: VOWELS[ch], vowel: "", isConsonant: false });
      continue;
    }
    if (MATRAS[ch] !== undefined && units.length) {
      units[units.length - 1].vowel = MATRAS[ch];
      continue;
    }
    if (ch === VIRAMA && units.length) {
      units[units.length - 1].vowel = "";
      continue;
    }
    if (ch === ANUSVARA || ch === CHANDRABINDU) {
      units.push({ base: "n", vowel: "", isConsonant: false });
      continue;
    }
    if (ch === VISARGA) {
      units.push({ base: "h", vowel: "", isConsonant: false });
      continue;
    }
    // Anything else (digits, Latin, punctuation) passes through.
    units.push({ base: ch, vowel: "", isConsonant: false });
  }
  return units;
}

function transliterateWord(word: string): string {
  const special = SPECIAL_WORDS[word];
  if (special) return special;
  const units = unitsOf(word);
  let out = "";
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    out += u.base;
    if (!u.isConsonant) continue;
    if (u.vowel !== null) {
      out += u.vowel;
      continue;
    }
    // Inherent "a": drop at word end, and between a voiced unit and a
    // consonant that carries an explicit vowel (ka-m-la -> Kamla).
    const last = i === units.length - 1;
    const prev = units[i - 1];
    const next = units[i + 1];
    const prevHasVowel = prev && (!prev.isConsonant || prev.vowel === null || prev.vowel.length > 0);
    const nextHasMatra = next && next.isConsonant && next.vowel !== null && next.vowel.length > 0;
    if (last || (prevHasVowel && nextHasMatra)) continue;
    out += "a";
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}

export function hasDevanagari(text: string): boolean {
  return /[ऀ-ॿ]/.test(text);
}

export function hasNonLatin(text: string): boolean {
  return /[^\u0000-ɏ\s\d.,'’"\-/()&]/.test(text);
}

/** Transliterate any Devanagari words in the text; other words pass through. */
export function transliterateDevanagari(text: string): string {
  return text
    .split(/(\s+)/)
    .map((part) => {
      if (!hasDevanagari(part)) return part;
      // Keep punctuation around the word ("वाराणसी," -> "Varanasi,") so table lookups still hit.
      const m = /^([^ऀ-ॿ]*)([\s\S]*?)([^ऀ-ॿ]*)$/.exec(part.replace(/[।॥]/g, ""))!;
      return m[1] + transliterateWord(m[2]) + m[3];
    })
    .join("");
}
