import type { FormSchema } from "../types";
import { COMMON_DOCS, GENDER_OPTIONS, YES_NO_OPTIONS, doc } from "./common";

export const RATION_CARD_FORM: FormSchema = {
  id: "sample-ration-card",
  title: "Application for New Ration Card (NFSA)",
  titleLocal: { hi: "नया राशन कार्ड बनवाने का आवेदन" },
  issuer: "Department of Food & Civil Supplies, State Government",
  category: "welfare",
  source: "sample",
  description: "Application for a household ration card under the National Food Security Act.",
  declaration:
    "I hereby declare that my family does not hold any other ration card and the details above are correct.",
  fields: [
    {
      id: "head_name",
      label: "Name of head of family",
      type: "name",
      required: true,
      uppercase: true,
      example: "SUNITA DEVI",
      question: {
        en: "What is the full name of the head of the family?",
        hi: "परिवार के मुखिया का पूरा नाम बताइए।",
      },
      hint: {
        en: "Under NFSA the eldest woman of the household is usually listed as head of family.",
        hi: "राशन कार्ड में आमतौर पर घर की सबसे बड़ी महिला को मुखिया लिखा जाता है।",
      },
    },
    {
      id: "father_or_husband",
      label: "Father's / Husband's name",
      type: "name",
      required: true,
      uppercase: true,
      question: {
        en: "What is the name of the head of family's father or husband?",
        hi: "मुखिया के पिता या पति का नाम क्या है?",
      },
    },
    {
      id: "dob",
      label: "Date of birth of head",
      type: "date",
      required: true,
      question: { en: "What is the head of family's date of birth?", hi: "मुखिया की जन्म तिथि क्या है?" },
    },
    {
      id: "gender",
      label: "Gender",
      type: "choice",
      required: true,
      options: GENDER_OPTIONS,
      question: { en: "Is the head of family male, female, or other?", hi: "मुखिया पुरुष हैं, महिला हैं, या अन्य?" },
    },
    {
      id: "mobile",
      label: "Mobile number",
      type: "phone",
      required: true,
      question: { en: "What is the mobile number? Say all ten digits.", hi: "मोबाइल नंबर बताइए, दस अंक।" },
    },
    {
      id: "aadhaar",
      label: "Aadhaar number of head",
      type: "aadhaar",
      required: true,
      question: { en: "What is the head of family's twelve-digit Aadhaar number?", hi: "मुखिया का आधार नंबर बताइए, बारह अंक।" },
    },
    {
      id: "address",
      label: "Residential address",
      type: "address",
      required: true,
      uppercase: true,
      question: {
        en: "What is your full address? House number, village or locality, and the tehsil or block.",
        hi: "आपका पूरा पता बताइए: मकान नंबर, गाँव या मोहल्ला, और तहसील।",
      },
    },
    {
      id: "district",
      label: "District",
      type: "text",
      required: true,
      uppercase: true,
      example: "VARANASI",
      question: { en: "Which district do you live in?", hi: "आप किस ज़िले में रहते हैं?" },
    },
    {
      id: "pincode",
      label: "PIN code",
      type: "pincode",
      required: true,
      question: { en: "What is the six-digit PIN code?", hi: "पिन कोड क्या है? छह अंक।" },
    },
    {
      id: "family_members",
      label: "Total family members",
      type: "number",
      required: true,
      example: "5",
      question: {
        en: "How many members are there in the family in total, including you?",
        hi: "परिवार में कुल कितने सदस्य हैं, आपको मिलाकर?",
      },
    },
    {
      id: "card_category",
      label: "Card category applied for",
      type: "choice",
      required: true,
      options: [
        { value: "AAY", label: { en: "Antyodaya (AAY)", hi: "अंत्योदय" }, aliases: ["antyodaya", "aay", "अंत्योदय", "अन्त्योदय"] },
        { value: "BPL", label: { en: "Below Poverty Line (BPL)", hi: "गरीबी रेखा से नीचे" }, aliases: ["bpl", "below poverty", "garibi rekha se neeche", "गरीबी रेखा से नीचे", "बीपीएल"] },
        { value: "APL", label: { en: "Above Poverty Line (APL)", hi: "गरीबी रेखा से ऊपर" }, aliases: ["apl", "above poverty", "garibi rekha se upar", "गरीबी रेखा से ऊपर", "एपीएल"] },
      ],
      question: {
        en: "Which category does your family fall in: Antyodaya, below poverty line, or above poverty line?",
        hi: "आपका परिवार किस श्रेणी में आता है: अंत्योदय, गरीबी रेखा से नीचे, या गरीबी रेखा से ऊपर?",
      },
      hint: {
        en: "If you are unsure, say below poverty line; the office will verify with your income certificate.",
        hi: "अगर पक्का नहीं पता तो गरीबी रेखा से नीचे कहिए; दफ़्तर आय प्रमाण पत्र से जाँच कर लेगा।",
      },
    },
    {
      id: "annual_income",
      label: "Total annual family income (₹)",
      type: "money",
      required: true,
      question: {
        en: "Roughly what is the family's total income in a year, in rupees?",
        hi: "परिवार की कुल सालाना आमदनी लगभग कितनी है?",
      },
    },
    {
      id: "gas_connection",
      label: "LPG gas connection",
      type: "yesno",
      required: true,
      options: YES_NO_OPTIONS,
      question: {
        en: "Does your household have an LPG gas connection? Yes or no.",
        hi: "क्या आपके घर में रसोई गैस का कनेक्शन है? हाँ या नहीं।",
      },
    },
  ],
  documents: [
    doc("aadhaar_all", { en: "Aadhaar cards of all family members (copies)", hi: "परिवार के सभी सदस्यों के आधार कार्ड की कॉपी" }),
    COMMON_DOCS.addressProof,
    COMMON_DOCS.incomeCert,
    doc("photo_head", { en: "Passport-size photo of head of family", hi: "मुखिया का पासपोर्ट साइज़ फोटो" }),
    doc("old_card", { en: "Surrender certificate of previous ration card, if any", hi: "पुराने राशन कार्ड का सरेंडर प्रमाण पत्र, यदि हो" }, true),
  ],
};
