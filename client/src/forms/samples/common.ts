import type { FieldOption, Localized, RequiredDocument } from "../types";

/** Option sets shared across sample forms, with spoken aliases for voice matching. */

export const GENDER_OPTIONS: FieldOption[] = [
  {
    value: "MALE",
    label: { en: "Male", hi: "पुरुष" },
    aliases: ["male", "man", "purush", "aadmi", "mard", "ladka", "पुरुष", "आदमी", "मर्द", "लड़का"],
  },
  {
    value: "FEMALE",
    label: { en: "Female", hi: "महिला" },
    aliases: ["female", "woman", "mahila", "aurat", "stree", "ladki", "महिला", "औरत", "स्त्री", "लड़की"],
  },
  {
    value: "OTHER",
    label: { en: "Other", hi: "अन्य" },
    aliases: ["other", "anya", "transgender", "अन्य", "ट्रांसजेंडर"],
  },
];

export const YES_NO_OPTIONS: FieldOption[] = [
  {
    value: "YES",
    label: { en: "Yes", hi: "हाँ" },
    aliases: ["yes", "haan", "han", "ha", "ji", "ji haan", "हाँ", "हां", "जी", "जी हाँ", "है"],
  },
  {
    value: "NO",
    label: { en: "No", hi: "नहीं" },
    aliases: ["no", "nahi", "nahin", "na", "ji nahi", "नहीं", "नही", "ना", "जी नहीं"],
  },
];

export const RELATION_OPTIONS: FieldOption[] = [
  { value: "WIFE", label: { en: "Wife", hi: "पत्नी" }, aliases: ["wife", "patni", "biwi", "पत्नी", "बीवी"] },
  { value: "HUSBAND", label: { en: "Husband", hi: "पति" }, aliases: ["husband", "pati", "पति"] },
  { value: "SON", label: { en: "Son", hi: "बेटा" }, aliases: ["son", "beta", "ladka", "बेटा", "पुत्र"] },
  { value: "DAUGHTER", label: { en: "Daughter", hi: "बेटी" }, aliases: ["daughter", "beti", "ladki", "बेटी", "पुत्री"] },
  { value: "MOTHER", label: { en: "Mother", hi: "माता" }, aliases: ["mother", "maa", "mata", "माँ", "माता"] },
  { value: "FATHER", label: { en: "Father", hi: "पिता" }, aliases: ["father", "pita", "papa", "पिता", "पापा"] },
  { value: "BROTHER", label: { en: "Brother", hi: "भाई" }, aliases: ["brother", "bhai", "भाई"] },
  { value: "SISTER", label: { en: "Sister", hi: "बहन" }, aliases: ["sister", "behen", "bahan", "बहन"] },
];

export const OCCUPATION_OPTIONS: FieldOption[] = [
  { value: "FARMER", label: { en: "Farmer", hi: "किसान / खेती" }, aliases: ["farmer", "kheti", "kisan", "खेती", "किसान", "खेती-बाड़ी"] },
  { value: "DAILY WAGE LABOUR", label: { en: "Daily wage labour", hi: "मज़दूरी" }, aliases: ["labour", "labor", "mazdoor", "mazdoori", "majdoori", "मज़दूरी", "मजदूरी", "मज़दूर"] },
  { value: "SELF EMPLOYED", label: { en: "Self-employed / shop", hi: "दुकान / व्यापार" }, aliases: ["shop", "dukaan", "dukan", "business", "vyapar", "दुकान", "व्यापार", "धंधा"] },
  { value: "SALARIED", label: { en: "Salaried", hi: "नौकरी" }, aliases: ["job", "naukri", "salary", "service", "नौकरी", "सर्विस"] },
  { value: "HOMEMAKER", label: { en: "Homemaker", hi: "गृहिणी" }, aliases: ["homemaker", "housewife", "grihini", "ghar", "गृहिणी", "घर का काम"] },
  { value: "STUDENT", label: { en: "Student", hi: "छात्र" }, aliases: ["student", "padhai", "chhatra", "छात्र", "पढ़ाई"] },
  { value: "RETIRED", label: { en: "Retired", hi: "सेवानिवृत्त" }, aliases: ["retired", "pension", "सेवानिवृत्त", "रिटायर"] },
  { value: "OTHER", label: { en: "Other", hi: "अन्य" }, aliases: ["other", "anya", "अन्य"] },
];

export const CASTE_CATEGORY_OPTIONS: FieldOption[] = [
  { value: "SC", label: { en: "Scheduled Caste (SC)", hi: "अनुसूचित जाति" }, aliases: ["sc", "scheduled caste", "anusuchit jati", "अनुसूचित जाति", "एससी"] },
  { value: "ST", label: { en: "Scheduled Tribe (ST)", hi: "अनुसूचित जनजाति" }, aliases: ["st", "scheduled tribe", "anusuchit janjati", "अनुसूचित जनजाति", "एसटी"] },
  { value: "OBC", label: { en: "Other Backward Class (OBC)", hi: "अन्य पिछड़ा वर्ग" }, aliases: ["obc", "backward", "pichda", "pichhda varg", "अन्य पिछड़ा वर्ग", "पिछड़ा", "ओबीसी"] },
  { value: "GENERAL", label: { en: "General", hi: "सामान्य" }, aliases: ["general", "samanya", "सामान्य", "जनरल"] },
];

export function doc(id: string, label: Localized, optional = false): RequiredDocument {
  return { id, label, optional };
}

export const COMMON_DOCS = {
  aadhaar: doc("aadhaar", { en: "Aadhaar card (copy)", hi: "आधार कार्ड की फोटोकॉपी" }),
  photo: doc("photo", { en: "Two passport-size photographs", hi: "दो पासपोर्ट साइज़ फोटो" }),
  addressProof: doc("address_proof", { en: "Address proof (ration card, electricity bill or voter ID)", hi: "पते का प्रमाण (राशन कार्ड, बिजली बिल या वोटर आईडी)" }),
  incomeCert: doc("income_certificate", { en: "Income certificate from Tehsildar", hi: "तहसीलदार से आय प्रमाण पत्र" }),
  bankPassbook: doc("bank_passbook", { en: "Bank passbook first page (copy)", hi: "बैंक पासबुक के पहले पन्ने की कॉपी" }),
};
