import type { AnswerMap, FormSchema, Localized } from "@/forms/types";
import { canonicalKeyOf, type CanonicalKey } from "./multi";
import { transliterateDevanagari } from "./transliterate";

/**
 * Civic guidance that depends on what the applicant said: extra documents,
 * notes for the counter, and polite double-checks. Pure rules, so it works
 * offline; an AI model can add to this list later but never replaces it.
 */
export interface Nudge {
  id: string;
  kind: "document" | "note" | "check";
  text: Localized;
  /** The field that triggered it, for highlighting and re-asking. */
  fieldId?: string;
}

/** Postal zone (first two digits) to state. */
const PIN_STATES: [string, string, string, string][] = [
  // [prefix regex, state en, state hi, common cities]
  ["11", "Delhi", "दिल्ली", "delhi,new delhi"],
  ["12|13", "Haryana", "हरियाणा", "gurgaon,gurugram,faridabad,panipat,ambala"],
  ["14|15|16", "Punjab", "पंजाब", "ludhiana,amritsar,jalandhar,chandigarh,patiala"],
  ["17", "Himachal Pradesh", "हिमाचल प्रदेश", "shimla,dharamshala"],
  ["18|19", "Jammu and Kashmir", "जम्मू और कश्मीर", "srinagar,jammu"],
  ["20|21|22|23|24|25|26|27|28", "Uttar Pradesh", "उत्तर प्रदेश", "lucknow,kanpur,varanasi,banaras,jaunpur,prayagraj,allahabad,agra,gorakhpur,meerut,noida,ghaziabad,bareilly,aligarh,mathura,ayodhya,azamgarh,mirzapur,ballia,dehradun,haridwar,nainital"],
  ["30|31|32|33|34", "Rajasthan", "राजस्थान", "jaipur,jodhpur,udaipur,kota,ajmer,bikaner,alwar"],
  ["36|37|38|39", "Gujarat", "गुजरात", "ahmedabad,surat,vadodara,rajkot,gandhinagar"],
  ["40|41|42|43|44", "Maharashtra", "महाराष्ट्र", "mumbai,bombay,pune,nagpur,nashik,thane,aurangabad,solapur"],
  ["45|46|47|48", "Madhya Pradesh", "मध्य प्रदेश", "bhopal,indore,jabalpur,gwalior,ujjain"],
  ["49", "Chhattisgarh", "छत्तीसगढ़", "raipur,bilaspur,durg"],
  ["50|51|52|53", "Telangana / Andhra Pradesh", "तेलंगाना / आंध्र प्रदेश", "hyderabad,secunderabad,warangal,vijayawada,visakhapatnam,vizag,guntur,tirupati"],
  ["56|57|58|59", "Karnataka", "कर्नाटक", "bengaluru,bangalore,mysuru,mysore,hubli,mangaluru,mangalore,belagavi"],
  ["60|61|62|63|64", "Tamil Nadu", "तमिलनाडु", "chennai,madras,coimbatore,madurai,tiruchirappalli,trichy,salem"],
  ["67|68|69", "Kerala", "केरल", "kochi,ernakulam,thiruvananthapuram,trivandrum,kozhikode,calicut,thrissur"],
  ["70|71|72|73|74", "West Bengal", "पश्चिम बंगाल", "kolkata,calcutta,howrah,siliguri,durgapur"],
  ["75|76|77", "Odisha", "ओडिशा", "bhubaneswar,cuttack,rourkela"],
  ["78", "Assam", "असम", "guwahati,dibrugarh,silchar"],
  ["79", "North-East", "पूर्वोत्तर", "shillong,imphal,agartala,aizawl,itanagar,kohima,gangtok"],
  ["80|81|82|83|84|85", "Bihar / Jharkhand", "बिहार / झारखंड", "patna,gaya,muzaffarpur,bhagalpur,darbhanga,ranchi,jamshedpur,dhanbad,bokaro"],
];

export function stateOfPin(pin: string): { en: string; hi: string } | null {
  const p = pin.replace(/\D/g, "").slice(0, 2);
  for (const [re, en, hi] of PIN_STATES) if (new RegExp("^(" + re + ")$").test(p)) return { en, hi };
  return null;
}

export function stateOfPlace(text: string): { city: string; en: string; hi: string } | null {
  const t = transliterateDevanagari(text).toLowerCase();
  for (const [, en, hi, cities] of PIN_STATES) {
    for (const c of cities.split(",")) {
      if (new RegExp("\\b" + c + "\\b").test(t)) return { city: c.replace(/\b\w/g, (m) => m.toUpperCase()), en, hi };
    }
  }
  return null;
}

function money(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number(value.replace(/[^\d]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function ageFrom(ddmmyyyy: string | undefined): number | null {
  if (!ddmmyyyy) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddmmyyyy);
  if (!m) return null;
  const dob = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now < new Date(now.getFullYear(), dob.getMonth(), dob.getDate())) age--;
  return age;
}

export function computeNudges(form: FormSchema, answers: AnswerMap): Nudge[] {
  const byKey = new Map<CanonicalKey, { fieldId: string; value: string }>();
  for (const f of form.fields) {
    const a = answers[f.id];
    const key = canonicalKeyOf(f);
    if (a && a.source !== "skipped" && !byKey.has(key)) byKey.set(key, { fieldId: f.id, value: a.value });
  }
  const get = (k: CanonicalKey) => byKey.get(k);
  const out: Nudge[] = [];
  const welfare = form.category === "welfare" || form.category === "civic";
  const education = form.category === "education";
  const bank = form.category === "bank";

  // Income thresholds
  const income = get("income");
  const inc = money(income?.value);
  if (inc !== null && income) {
    if ((welfare || education) && inc < 250_000) {
      out.push({
        id: "income-cert",
        kind: "document",
        fieldId: income.fieldId,
        text: {
          en: "Income certificate from the Tehsildar stating annual family income of about ₹" + income.value + ", issued within the last year.",
          hi: "तहसीलदार से आय प्रमाण पत्र, जिसमें सालाना आमदनी लगभग ₹" + income.value + " लिखी हो और जो एक साल के अंदर बना हो।",
        },
      });
    }
    if (education && inc >= 250_000) {
      out.push({
        id: "income-limit",
        kind: "note",
        fieldId: income.fieldId,
        text: {
          en: "Most post-matric scholarships require family income under ₹2.5 lakh a year. Check the scheme's limit before applying.",
          hi: "ज़्यादातर पोस्ट-मैट्रिक छात्रवृत्तियों में परिवार की सालाना आमदनी ₹2.5 लाख से कम होनी चाहिए। आवेदन से पहले योजना की सीमा देख लें।",
        },
      });
    }
    if (bank && inc >= 1_000_000 && !get("pan")?.value) {
      out.push({
        id: "pan-required",
        kind: "note",
        fieldId: income.fieldId,
        text: {
          en: "With income above ₹10 lakh the bank will usually insist on a PAN rather than Form 60.",
          hi: "₹10 लाख से ऊपर की आमदनी पर बैंक आमतौर पर फ़ॉर्म 60 की जगह पैन माँगता है।",
        },
      });
    }
  }

  // Age-based
  const dob = get("dob");
  const age = ageFrom(dob?.value);
  if (age !== null && dob) {
    if (age < 18) {
      out.push({
        id: "minor-guardian",
        kind: "document",
        fieldId: dob.fieldId,
        text: {
          en: "Applicant is under 18: a parent or guardian must sign the form, and attach the guardian's Aadhaar.",
          hi: "आवेदक 18 साल से कम है: माता-पिता या अभिभावक को फ़ॉर्म पर हस्ताक्षर करने होंगे, और उनका आधार लगाना होगा।",
        },
      });
    }
    if (age >= 60 && bank) {
      out.push({
        id: "senior",
        kind: "note",
        fieldId: dob.fieldId,
        text: {
          en: "Senior citizen (60+): mention it at the branch. Many banks offer a higher savings rate and a separate counter.",
          hi: "वरिष्ठ नागरिक (60+): बैंक में बताइए। कई बैंक ज़्यादा ब्याज और अलग काउंटर देते हैं।",
        },
      });
    }
    if (education && age > 35) {
      out.push({
        id: "age-limit",
        kind: "note",
        fieldId: dob.fieldId,
        text: {
          en: "Many scholarships have an upper age limit. Check the scheme's eligibility before applying.",
          hi: "कई छात्रवृत्तियों में ऊपरी आयु सीमा होती है। आवेदन से पहले पात्रता देख लें।",
        },
      });
    }
  }

  // PIN code vs address or district
  const pin = get("pincode");
  const pinState = pin ? stateOfPin(pin.value) : null;
  if (pin && pinState) {
    const place = stateOfPlace([get("district")?.value ?? "", get("address")?.value ?? ""].join(" "));
    if (place && place.en !== pinState.en) {
      out.push({
        id: "pin-mismatch",
        kind: "check",
        fieldId: pin.fieldId,
        text: {
          en: "PIN code " + pin.value + " is in " + pinState.en + ", but the address mentions " + place.city + " in " + place.en + ". Is the PIN code right?",
          hi: "पिन कोड " + pin.value + " " + pinState.hi + " का है, लेकिन पते में " + place.city + " (" + place.hi + ") है। क्या पिन कोड सही है?",
        },
      });
    }
  }

  // PAN missing on a bank form
  if (bank && form.fields.some((f) => canonicalKeyOf(f) === "pan") && !get("pan")?.value) {
    out.push({
      id: "form-60",
      kind: "document",
      text: {
        en: "No PAN: fill Form 60 at the branch (they will give it to you) and carry one more photo ID.",
        hi: "पैन नहीं है: बैंक में फ़ॉर्म 60 भरिए (वे देंगे) और एक और फोटो पहचान पत्र साथ रखिए।",
      },
    });
  }

  // Caste certificate in the student's own name
  const cat = get("category");
  if (education && cat && /^(SC|ST|OBC)$/.test(cat.value)) {
    out.push({
      id: "caste-own-name",
      kind: "note",
      fieldId: cat.fieldId,
      text: {
        en: "The caste certificate must be in the student's own name, not a parent's. This is a common reason for rejection.",
        hi: "जाति प्रमाण पत्र छात्र के अपने नाम का होना चाहिए, माता-पिता के नाम का नहीं। इसी वजह से कई आवेदन रद्द होते हैं।",
      },
    });
  }

  // Large family on a ration card
  const members = get("members");
  if (welfare && members && Number(members.value) > 6) {
    out.push({
      id: "members-aadhaar",
      kind: "note",
      fieldId: members.fieldId,
      text: {
        en: "With " + members.value + " members, every member's Aadhaar must be seeded; missing ones delay the card.",
        hi: members.value + " सदस्यों में हर एक का आधार जुड़ा होना चाहिए; किसी का छूटने पर कार्ड में देरी होती है।",
      },
    });
  }

  return out;
}

/** Only the double-checks that should be spoken during the conversation. */
export function checksFor(form: FormSchema, answers: AnswerMap, fieldId: string): Nudge[] {
  return computeNudges(form, answers).filter((n) => n.kind === "check" && n.fieldId === fieldId);
}
