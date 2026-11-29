import type { Answer, AnswerMap, FormField, FormSchema } from "../types";

/**
 * Plausible answers for a sample form, so the Review and Print steps can be
 * shown without a microphone (judges, screenshots, offline demos).
 * Nothing here is a real person.
 */
const BY_ID: Record<string, [string, string?]> = {
  full_name: ["RAM KUMAR", "राम कुमार"],
  head_name: ["SUNITA DEVI", "सुनीता देवी"],
  student_name: ["PRIYA KUMARI", "प्रिया कुमारी"],
  father_or_spouse_name: ["SHYAM KUMAR", "श्याम कुमार"],
  father_or_husband: ["MAHESH YADAV", "महेश यादव"],
  father_name: ["RAJESH KUMAR", "राजेश कुमार"],
  mother_name: ["KAMLA DEVI", "कमला देवी"],
  dob: ["15/08/1985"],
  gender: ["FEMALE"],
  mobile: ["9988776655"],
  aadhaar: ["2345 6789 0123"],
  pan: [""],
  address: ["H.NO 12, GANDHI NAGAR, VARANASI", "मकान नं 12, गांधी नगर, वाराणसी"],
  district: ["VARANASI", "वाराणसी"],
  pincode: ["221001"],
  occupation: ["FARMER"],
  annual_income: ["1,20,000"],
  family_income: ["96,000"],
  nominee_name: ["SITA DEVI", "सीता देवी"],
  nominee_relation: ["WIFE"],
  family_members: ["5"],
  card_category: ["BPL"],
  gas_connection: ["YES"],
  category: ["OBC"],
  institution: ["GOVT DEGREE COLLEGE, JAUNPUR"],
  course: ["B.A. (SECOND YEAR)"],
  year_of_study: ["2ND YEAR"],
  bank_account: ["30123456789"],
  ifsc: ["SBIN0001234"],
  // Ids produced by the on-device photo reader (forms/detect.ts).
  name: ["RAM KUMAR", "राम कुमार"],
  father: ["SHYAM KUMAR", "श्याम कुमार"],
  mother: ["KAMLA DEVI", "कमला देवी"],
  nominee: ["SITA DEVI", "सीता देवी"],
  income: ["96,000"],
  account: ["30123456789"],
  members: ["5"],
  place: ["VARANASI", "वाराणसी"],
  state: ["UTTAR PRADESH", "उत्तर प्रदेश"],
  age: ["68"],
  marital: ["MARRIED"],
  bank_name: ["STATE BANK OF INDIA"],
  nationality: ["INDIAN"],
  qualification: ["10TH PASS"],
  disability: ["NO"],
};

function fallbackFor(field: FormField): string {
  switch (field.type) {
    case "date":
      return "01/01/1990";
    case "phone":
      return "9876543210";
    case "pincode":
      return "110001";
    case "aadhaar":
      return "2345 6789 0123";
    case "money":
      return "1,00,000";
    case "number":
      return "3";
    case "choice":
    case "yesno":
      return field.options?.[0]?.value ?? "";
    case "email":
      return "name@example.com";
    default:
      return (field.example ?? "SAMPLE").toUpperCase();
  }
}

export function demoAnswersFor(form: FormSchema): AnswerMap {
  const answers: AnswerMap = {};
  for (const f of form.fields) {
    let [value, native] = BY_ID[f.id] ?? [fallbackFor(f)];
    // The bank sample's applicant is Ram Kumar; the others are women.
    if (f.id === "gender" && form.category === "bank") value = "MALE";
    const answer: Answer = {
      fieldId: f.id,
      value,
      native,
      transcript: native ?? value,
      confidence: "high",
      source: value ? "voice" : "skipped",
    };
    answers[f.id] = answer;
  }
  return answers;
}
