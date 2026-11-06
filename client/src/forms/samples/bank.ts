import type { FormSchema } from "../types";
import { COMMON_DOCS, GENDER_OPTIONS, OCCUPATION_OPTIONS, RELATION_OPTIONS, doc } from "./common";

export const BANK_ACCOUNT_FORM: FormSchema = {
  id: "sample-bank-savings",
  title: "Savings Bank Account Opening Form",
  titleLocal: { hi: "बचत खाता खोलने का फ़ॉर्म" },
  issuer: "Any scheduled commercial bank (Basic Savings / Jan Dhan)",
  category: "bank",
  source: "sample",
  description: "The standard KYC form a first-time customer fills at a branch to open a basic savings account.",
  declaration:
    "I declare that the information given above is true to the best of my knowledge and I agree to abide by the rules of the bank.",
  fields: [
    {
      id: "full_name",
      label: "Full name of applicant",
      type: "name",
      required: true,
      uppercase: true,
      example: "RAM KUMAR",
      question: {
        en: "What is your full name, exactly as printed on your Aadhaar card?",
        hi: "आपका पूरा नाम बताइए, जैसा आधार कार्ड पर लिखा है।",
      },
      hint: {
        en: "Say the name printed on your Aadhaar card, first name and surname.",
        hi: "वही नाम बोलिए जो आपके आधार कार्ड पर छपा है, नाम और उपनाम दोनों।",
      },
    },
    {
      id: "father_or_spouse_name",
      label: "Father's / Spouse's name",
      type: "name",
      required: true,
      uppercase: true,
      example: "SHYAM KUMAR",
      question: {
        en: "What is the full name of your father or your husband?",
        hi: "आपके पिता या पति का पूरा नाम क्या है?",
      },
    },
    {
      id: "dob",
      label: "Date of birth",
      type: "date",
      required: true,
      example: "15/08/1985",
      question: {
        en: "What is your date of birth? Say the day, the month and the year.",
        hi: "आपकी जन्म तिथि क्या है? दिन, महीना और साल बताइए।",
      },
      hint: {
        en: "For example: fifteenth August nineteen eighty-five.",
        hi: "जैसे: पंद्रह अगस्त उन्नीस सौ पचासी।",
      },
    },
    {
      id: "gender",
      label: "Gender",
      type: "choice",
      required: true,
      options: GENDER_OPTIONS,
      question: { en: "Are you male, female, or other?", hi: "आप पुरुष हैं, महिला हैं, या अन्य?" },
    },
    {
      id: "mobile",
      label: "Mobile number",
      type: "phone",
      required: true,
      example: "98XXXXXX21",
      question: {
        en: "What is your mobile number? Say all ten digits one by one.",
        hi: "आपका मोबाइल नंबर बताइए, दस अंक एक-एक करके।",
      },
    },
    {
      id: "aadhaar",
      label: "Aadhaar number",
      type: "aadhaar",
      required: true,
      example: "XXXX XXXX 1234",
      question: {
        en: "What is your twelve-digit Aadhaar number?",
        hi: "आपका आधार नंबर बताइए, बारह अंक।",
      },
      hint: {
        en: "Read the twelve digits printed on your Aadhaar card slowly.",
        hi: "आधार कार्ड पर छपे बारह अंक धीरे-धीरे बोलिए।",
      },
    },
    {
      id: "pan",
      label: "PAN (or Form 60 if none)",
      type: "text",
      required: false,
      uppercase: true,
      example: "ABCDE1234F",
      question: {
        en: "Do you have a PAN card? If yes, say the ten-character number. If not, just say no.",
        hi: "क्या आपके पास पैन कार्ड है? अगर है तो उसका नंबर बताइए, नहीं तो बस नहीं कहिए।",
      },
      hint: {
        en: "PAN is the income tax card. Without it the bank will attach Form 60 for you.",
        hi: "पैन आयकर विभाग का कार्ड है। न होने पर बैंक आपके लिए फ़ॉर्म 60 लगा देगा।",
      },
    },
    {
      id: "address",
      label: "Residential address",
      type: "address",
      required: true,
      uppercase: true,
      example: "H.NO 12, GANDHI NAGAR, VARANASI",
      question: {
        en: "What is your full address? House number, street or locality, and the village or town.",
        hi: "आपका पूरा पता बताइए: मकान नंबर, गली या मोहल्ला, और गाँव या शहर।",
      },
    },
    {
      id: "pincode",
      label: "PIN code",
      type: "pincode",
      required: true,
      example: "221001",
      question: { en: "What is the six-digit PIN code of your area?", hi: "आपके इलाके का पिन कोड क्या है? छह अंक।" },
    },
    {
      id: "occupation",
      label: "Occupation",
      type: "choice",
      required: true,
      options: OCCUPATION_OPTIONS,
      question: {
        en: "What do you do for a living? For example farming, daily wage work, a shop, a job, or homemaker.",
        hi: "आप क्या काम करते हैं? जैसे खेती, मज़दूरी, दुकान, नौकरी, या गृहिणी।",
      },
    },
    {
      id: "annual_income",
      label: "Annual income (₹)",
      type: "money",
      required: true,
      example: "1,20,000",
      question: {
        en: "Roughly how much do you earn in a year, in rupees?",
        hi: "आपकी सालाना कमाई लगभग कितनी है, रुपयों में?",
      },
    },
    {
      id: "nominee_name",
      label: "Nominee name",
      type: "name",
      required: true,
      uppercase: true,
      example: "SITA DEVI",
      question: {
        en: "Who would you like to make the nominee for this account? Say their full name.",
        hi: "खाते में नॉमिनी किसे बनाना चाहते हैं? उनका पूरा नाम बताइए।",
      },
      hint: {
        en: "The nominee is the person who receives the money in this account after you.",
        hi: "नॉमिनी वह व्यक्ति है जिसे आपके बाद इस खाते का पैसा मिलेगा।",
      },
    },
    {
      id: "nominee_relation",
      label: "Relationship with nominee",
      type: "choice",
      required: true,
      options: RELATION_OPTIONS,
      question: {
        en: "How is the nominee related to you? Wife, husband, son, daughter, mother or father?",
        hi: "नॉमिनी आपके क्या लगते हैं? जैसे पत्नी, पति, बेटा, बेटी, माता या पिता।",
      },
    },
  ],
  documents: [
    COMMON_DOCS.aadhaar,
    doc("pan_or_form60", { en: "PAN card copy, or Form 60 if you have no PAN", hi: "पैन कार्ड की कॉपी, या पैन न होने पर फ़ॉर्म 60" }),
    COMMON_DOCS.photo,
    COMMON_DOCS.addressProof,
  ],
};
